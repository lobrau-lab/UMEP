import psutil
import time
import sounddevice as sd
import sys
import os
from datetime import datetime
from collections import deque

# --- TargetEnvironment: { SecurityLevel: High, Role: Watchdog } ---
# Design goals:
# - More protective: deeper baselines, stronger heuristics, safer alerts.
# - More secure: rate limiting, stable CPU measurement, minimized false positives.
# - "Without breaking stuff": read-only monitoring, no process killing, graceful fallbacks.

# ----------------------------
# Configuration
# ----------------------------

AUTHORIZED_APPS = {
    # user apps
    "chrome.exe", "python.exe", "vrchat.exe", "discord.exe",
    "steam.exe", "steamvr.exe", "vrmonitor.exe",

    # windows core
    "system", "system idle process", "svchost.exe", "audiodg.exe",
    "wininit.exe", "winlogon.exe", "services.exe", "lsass.exe",
    "explorer.exe", "csrss.exe", "dwm.exe", "conhost.exe",
    "taskhostw.exe", "runtimebroker.exe", "sihost.exe",
    "searchhost.exe", "startmenuexperiencehost.exe"
}

# Process keywords often associated with audio hooks / virtual routing / voice tools.
SUSPICIOUS_NAME_KEYWORDS = {
    "rvc", "voicemod", "clownfish", "voicechanger", "voice_changer",
    "virtualcable", "vb-audio", "vbcable", "virtual audio", "audio router",
    "obs", "streamlabs", "reaper", "cantabile", "banana", "potato"
}

# Device name keywords to flag as "virtual/routing" (informational, not definitive).
SUSPICIOUS_DEVICE_KEYWORDS = {
    "vb-audio", "vbcable", "virtual cable", "virtual audio", "voicemod",
    "cable input", "cable output", "loopback", "blackhole", "soundflower",
    "jack", "virtual", "router"
}

# Thresholds (tuned to avoid spam / false positives)
SCAN_INTERVAL_SEC = 2.0
CPU_HIGH_TOTAL = 92.0            # system CPU warning
PROC_CPU_SUSPICIOUS = 12.0       # per-process CPU if not allowlisted
PROC_RSS_MB_SUSPICIOUS = 900     # memory heuristic for model servers (high, reduces false positives)

# Alert rate limits
ALERT_COOLDOWN_SEC = 10.0        # per alert key
SUMMARY_EVERY_SEC = 60.0         # periodic summary line

# Safety: if AccessDenied happens frequently, we degrade gracefully.
MAX_ACCESS_DENIED_PER_SCAN = 25

# ----------------------------
# Helpers
# ----------------------------

def now_ts():
    return datetime.now().strftime("%H:%M:%S")

def safe_lower(x):
    return (x or "").strip().lower()

def mb(nbytes):
    return nbytes / (1024 * 1024)

def is_tty():
    return sys.stdout.isatty()

CSI = "\x1b["
def c(code: str) -> str:
    return f"{CSI}{code}m" if is_tty() else ""

RESET = c("0")
BOLD = c("1")
DIM = c("2")
RED = c("31")
YEL = c("33")
GRN = c("32")
CYN = c("36")

def print_header():
    print("=" * 52)
    print(" OMNISCRIPTOR GEM: AUDIO SENTRY (HARDENED WATCHDOG)")
    print("=" * 52)

class AlertLimiter:
    def __init__(self, cooldown_sec: float):
        self.cooldown = cooldown_sec
        self.last = {}

    def allow(self, key: str) -> bool:
        t = time.time()
        prev = self.last.get(key, 0.0)
        if t - prev >= self.cooldown:
            self.last[key] = t
            return True
        return False

limiter = AlertLimiter(ALERT_COOLDOWN_SEC)

def safe_query_devices():
    try:
        return sd.query_devices()
    except Exception as e:
        return e  # return exception object

def fingerprint_devices(devices):
    """
    Create a stable fingerprint that is harder to spoof than just "device count".
    Uses: name, hostapi, max inputs/outputs, default samplerate.
    """
    fp = []
    for d in devices:
        name = safe_lower(d.get("name", ""))
        hostapi = str(d.get("hostapi", ""))
        mi = int(d.get("max_input_channels", 0))
        mo = int(d.get("max_output_channels", 0))
        sr = int(d.get("default_samplerate", 0))
        fp.append(f"{name}|ha:{hostapi}|in:{mi}|out:{mo}|sr:{sr}")
    fp.sort()
    return fp

def find_suspicious_devices(devices_fp):
    hits = []
    for entry in devices_fp:
        name = entry.split("|", 1)[0]
        if any(k in name for k in SUSPICIOUS_DEVICE_KEYWORDS):
            hits.append(name)
    # de-dupe
    return sorted(set(hits))

def prime_process_cpu():
    """
    Prime per-process cpu_percent to make subsequent reads meaningful.
    psutil requires two calls to cpu_percent(None) to measure.
    """
    for p in psutil.process_iter(["pid"]):
        try:
            p.cpu_percent(None)
        except Exception:
            continue

def snapshot_processes():
    """
    Read-only process snapshot with safe exception handling.
    Returns: list of dicts + count of AccessDenied.
    """
    procs = []
    denied = 0
    for p in psutil.process_iter(["pid", "name", "username", "exe", "cpu_percent", "memory_info"]):
        try:
            info = p.info
            name = safe_lower(info.get("name", ""))
            cpu = float(info.get("cpu_percent") or 0.0)
            mem = mb(info["memory_info"].rss) if info.get("memory_info") else 0.0
            procs.append({
                "pid": info.get("pid"),
                "name": name,
                "cpu": cpu,
                "mem_mb": mem,
                "username": info.get("username"),
                "exe": info.get("exe")
            })
        except psutil.AccessDenied:
            denied += 1
        except (psutil.NoSuchProcess, psutil.ZombieProcess):
            continue
        except Exception:
            continue
    return procs, denied

def score_process(p):
    """
    Assign a suspicion score using multiple weak signals.
    Keep conservative to avoid false positives.
    """
    name = p["name"]
    if not name:
        return 0, []

    reasons = []
    score = 0

    allowlisted = (name in AUTHORIZED_APPS)

    # Keyword-based signal (moderate)
    if any(k in name for k in SUSPICIOUS_NAME_KEYWORDS) and not allowlisted:
        score += 3
        reasons.append("name keyword")

    # High CPU signal (light unless combined)
    if p["cpu"] >= PROC_CPU_SUSPICIOUS and not allowlisted:
        score += 2
        reasons.append(f"cpu {p['cpu']:.1f}%")

    # Very large RSS (light; avoid false positives, only for non-allowlisted)
    if p["mem_mb"] >= PROC_RSS_MB_SUSPICIOUS and not allowlisted:
        score += 1
        reasons.append(f"rss {p['mem_mb']:.0f}MB")

    # Unknown process with both CPU + memory elevated gets more weight
    if (p["cpu"] >= PROC_CPU_SUSPICIOUS and p["mem_mb"] >= 300 and not allowlisted):
        score += 1
        reasons.append("cpu+mem pattern")

    # If allowlisted, cap score hard (avoid noise)
    if allowlisted:
        score = min(score, 1)

    return score, reasons

def print_alert(level, msg):
    t = now_ts()
    if level == "CRITICAL":
        color = RED + BOLD
    elif level == "WARN":
        color = YEL + BOLD
    else:
        color = CYN
    print(f"{color}[{t}] [{level}]{RESET} {msg}")

# ----------------------------
# Baseline
# ----------------------------

print_header()

devices = safe_query_devices()
if isinstance(devices, Exception):
    print_alert("CRITICAL", f"Unable to query audio devices: {devices}")
    print("Exiting to avoid false positives.")
    sys.exit(1)

baseline_fp = fingerprint_devices(devices)
baseline_count = len(baseline_fp)
baseline_suspicious = find_suspicious_devices(baseline_fp)

print(f"{GRN}[*]{RESET} Baseline captured: {baseline_count} audio endpoints")
if baseline_suspicious:
    print_alert("WARN", "Baseline includes virtual/routing-like device names:")
    for d in baseline_suspicious:
        print(f"    - {d}")

print(f"{GRN}[*]{RESET} Priming CPU counters...")
prime_process_cpu()
time.sleep(0.2)
print(f"{GRN}[*]{RESET} Monitoring for anomalies every {SCAN_INTERVAL_SEC:.1f}s. Ctrl+C to exit.\n")

# ----------------------------
# Monitoring loop
# ----------------------------

last_summary = time.time()
recent_events = deque(maxlen=50)

try:
    while True:
        t0 = time.time()

        # A) Audio device topology integrity
        devices = safe_query_devices()
        if isinstance(devices, Exception):
            # Don't spam: rate limit this alert
            if limiter.allow("audio_query_fail"):
                print_alert("WARN", f"Audio device query failed (transient?): {devices}")
        else:
            current_fp = fingerprint_devices(devices)

            if current_fp != baseline_fp:
                # Determine differences for more informative alerting
                set_base = set(baseline_fp)
                set_cur = set(current_fp)
                added = sorted(set_cur - set_base)
                removed = sorted(set_base - set_cur)

                if limiter.allow("audio_topology_changed"):
                    print_alert("CRITICAL", "Audio topology changed (fingerprint mismatch).")
                    if added:
                        print(f"    + Added ({len(added)}):")
                        for x in added[:10]:
                            print(f"        {x}")
                        if len(added) > 10:
                            print(f"        ... +{len(added)-10} more")
                    if removed:
                        print(f"    - Removed ({len(removed)}):")
                        for x in removed[:10]:
                            print(f"        {x}")
                        if len(removed) > 10:
                            print(f"        ... +{len(removed)-10} more")

                # Also flag suspicious device names specifically
                susp = find_suspicious_devices(current_fp)
                new_susp = sorted(set(susp) - set(baseline_suspicious))
                if new_susp and limiter.allow("new_virtual_like_devices"):
                    print_alert("WARN", "New device names look like virtual/routing endpoints:")
                    for d in new_susp:
                        print(f"    - {d}")

                # Update baseline to avoid repeated spam, but keep a record
                baseline_fp = current_fp
                baseline_count = len(current_fp)
                baseline_suspicious = susp
                recent_events.append((time.time(), "audio_topology_changed"))

        # B) Process scan (safer, less noisy)
        procs, denied = snapshot_processes()
        if denied > MAX_ACCESS_DENIED_PER_SCAN and limiter.allow("access_denied_spike"):
            print_alert("INFO", f"Limited visibility: {denied} process entries denied by OS permissions.")

        # Rank suspicious processes by score
        suspects = []
        for p in procs:
            score, reasons = score_process(p)
            if score >= 4:
                suspects.append((score, p, reasons))

        suspects.sort(key=lambda x: (-x[0], -x[1]["cpu"], -x[1]["mem_mb"]))

        if suspects and limiter.allow("process_anomaly"):
            print_alert("WARN", f"Potential audio-hook / voice-routing processes detected ({len(suspects)}):")
            for score, p, reasons in suspects[:6]:
                pid = p["pid"]
                name = p["name"]
                cpu = p["cpu"]
                mem = p["mem_mb"]
                why = ", ".join(reasons)
                print(f"    - score {score} | {name} (pid {pid}) cpu {cpu:.1f}% rss {mem:.0f}MB | {why}")
            if len(suspects) > 6:
                print(f"    ... +{len(suspects)-6} more")
            recent_events.append((time.time(), "process_anomaly"))

        # C) System health (latency proxy, but measured stably)
        # Use a short interval to avoid 0% artifacts; keep it light.
        sys_cpu = psutil.cpu_percent(interval=0.15)
        if sys_cpu >= CPU_HIGH_TOTAL and limiter.allow("cpu_high"):
            print_alert("WARN", f"System CPU high: {sys_cpu:.1f}% (audio glitch risk).")
            recent_events.append((time.time(), "cpu_high"))

        # Periodic summary (low noise)
        now = time.time()
        if now - last_summary >= SUMMARY_EVERY_SEC:
            last_summary = now
            # Clean old events > 10 min for simple count
            cutoff = now - 600
            recent = [e for e in recent_events if e[0] >= cutoff]
            counts = {}
            for _, k in recent:
                counts[k] = counts.get(k, 0) + 1
            summary = ", ".join([f"{k}:{v}" for k, v in sorted(counts.items())]) or "no notable events"
            print_alert("INFO", f"Status: audio_endpoints={baseline_count}, recent={summary}")

        # Maintain scan interval without busy-wait
        elapsed = time.time() - t0
        sleep_for = max(0.0, SCAN_INTERVAL_SEC - elapsed)
        time.sleep(sleep_for)

except KeyboardInterrupt:
    print("\n[-] Sentry stood down.")