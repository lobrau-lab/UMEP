import sounddevice as sd
import numpy as np
import sys
from collections import deque
from scipy.signal import butter, sosfilt, sosfilt_zi

# ==============================
# CONFIG
# ==============================
FS = 48000
BLOCK = 512
DTYPE = "float32"

# Mix
MUSIC_VOL   = 0.7
VOCAL_VOL   = 0.6
MASTER_VOL  = 0.9
MONITOR_VOL = 1.0

# Single music delay (keeps your original loopback+delay behavior)
MUSIC_DELAY_MS = 50
DELAY_BLOCKS = int((FS * MUSIC_DELAY_MS / 1000) / BLOCK)

# Mic cleanup (filter + gate)
HPF_CUTOFF_HZ   = 80.0     # high-pass to remove rumble/hum
HPF_ORDER       = 5
GATE_THRESHOLD  = 0.02     # RMS threshold; raise to gate more, lower to gate less

print("=" * 58)
print("  OMNISCRIPTOR: KARAOKE (DELAY + HPF + NOISE GATE)")
print("=" * 58)

# ==============================
# DEVICE FINDER
# ==============================
def find_device(name, is_input):
    for i, dev in enumerate(sd.query_devices()):
        if name.lower() in dev["name"].lower():
            if is_input and dev["max_input_channels"] > 0:
                return i, dev["max_input_channels"]
            if (not is_input) and dev["max_output_channels"] > 0:
                return i, dev["max_output_channels"]
    return None, None

# Match your existing names
browser_id, _   = find_device("CABLE-C", True)     # music in
mic_id, _       = find_device("Scarlet 2", True)   # mic in
audience_id, _  = find_device("CABLE-D", False)    # mixed out
monitor_id, _   = find_device("Scarlet 1", False)  # music-only monitor out

if None in [browser_id, mic_id, audience_id, monitor_id]:
    print("ERROR: Missing device. Check names in sd.query_devices().")
    sys.exit(1)

# ==============================
# HIGH-PASS FILTER (SOS) + STATE
# ==============================
def create_highpass_sos(cutoff_hz, fs, order=5):
    nyq = 0.5 * fs
    normal = cutoff_hz / nyq
    return butter(order, normal, btype="highpass", output="sos")

hp_sos = create_highpass_sos(HPF_CUTOFF_HZ, FS, HPF_ORDER)

# State for continuous filtering across blocks (mono)
hp_zi = sosfilt_zi(hp_sos)  # shape: (n_sections, 2)

# ==============================
# DELAY BUFFER (MUSIC)
# ==============================
music_buffer = deque(maxlen=DELAY_BLOCKS + 1)

try:
    with sd.InputStream(device=browser_id, channels=2,
                        samplerate=FS, blocksize=BLOCK,
                        dtype=DTYPE) as music_stream, \
         sd.InputStream(device=mic_id, channels=1,
                        samplerate=FS, blocksize=BLOCK,
                        dtype=DTYPE) as mic_stream, \
         sd.OutputStream(device=audience_id, channels=2,
                         samplerate=FS, blocksize=BLOCK,
                         dtype=DTYPE) as audience_stream, \
         sd.OutputStream(device=monitor_id, channels=2,
                         samplerate=FS, blocksize=BLOCK,
                         dtype=DTYPE) as monitor_stream:

        print("\nKaraoke running.")
        print(f"- Music delay: {MUSIC_DELAY_MS} ms ({DELAY_BLOCKS} blocks @ {BLOCK})")
        print(f"- Mic HPF: {HPF_CUTOFF_HZ} Hz (order {HPF_ORDER})")
        print(f"- Noise gate RMS threshold: {GATE_THRESHOLD}\n")
        print("Press Ctrl+C to stop.\n")

        while True:
            # 1) READ INPUTS
            music, _ = music_stream.read(BLOCK)  # (BLOCK,2)
            mic, _   = mic_stream.read(BLOCK)    # (BLOCK,1)

            music = music[:, :2]                 # ensure stereo
            mic_mono = mic[:, 0].astype(np.float32, copy=False)  # 1D view

            # 2) PROCESS MIC: HPF + NOISE GATE (mono)
            filtered_mic, hp_zi = sosfilt(hp_sos, mic_mono, zi=hp_zi)
            rms = float(np.sqrt(np.mean(filtered_mic * filtered_mic) + 1e-12))
            if rms < GATE_THRESHOLD:
                filtered_mic[:] = 0.0

            mic_stereo = np.column_stack((filtered_mic, filtered_mic)).astype(np.float32, copy=False)

            # 3) DELAY MUSIC (MASTER SYNC)
            music_buffer.append(music.copy())
            if len(music_buffer) > DELAY_BLOCKS:
                delayed_music = music_buffer.popleft()
            else:
                delayed_music = np.zeros_like(music)

            # 4) MONITOR (PRE-MIX, MUSIC ONLY)
            monitor_signal = np.clip(delayed_music * MONITOR_VOL, -1.0, 1.0)

            # 5) AUDIENCE MIX (MUSIC + CLEAN MIC)
            audience_mix = (delayed_music * MUSIC_VOL) + (mic_stereo * VOCAL_VOL)
            audience_mix = np.clip(audience_mix * MASTER_VOL, -1.0, 1.0)

            # 6) OUTPUT
            monitor_stream.write(monitor_signal)
            audience_stream.write(audience_mix)

except KeyboardInterrupt:
    print("\nShow ended cleanly.")
except Exception as e:
    print(f"\nERROR: {e}")
