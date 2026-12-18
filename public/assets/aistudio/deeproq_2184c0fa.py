#!/usr/bin/env python3
"""
Fixed Karaoke Mixer – Panty Dropper Turbo
"""

import customtkinter as ctk
import sounddevice as sd
import numpy as np
import scipy.signal as signal
import threading
import queue
import math
import sys
import os
from dataclasses import dataclass

# Try to set high priority, but don't crash if psutil missing
try:
    import psutil
    def set_high_priority():
        try:
            p = psutil.Process(os.getpid())
            if sys.platform == 'win32':
                p.nice(psutil.HIGH_PRIORITY_CLASS)
            else:
                p.nice(-10)
        except Exception:
            pass
except ImportError:
    def set_high_priority():
        pass  # no priority adjustment

# ==============================
# AUDIO ENGINE CONFIGURATION
# ==============================
SAMPLE_RATE = 48000
BLOCK_SIZE = 1024
DTYPE = "float32"

VOL_MUSIC = 0.7
VOL_MIC = 0.8
VOL_MASTER = 0.95
VOL_MONITOR = 1.0
DEFAULT_DELAY_MS = 80

HPF_CUTOFF_HZ = 80.0
HPF_ORDER = 5
GATE_THRESHOLD = 0.005
LIMIT_THRESHOLD = 0.95
LIMIT_KNEE = 0.15

# ==============================
# DSP UTILITIES
# ==============================
def to_stereo(x: np.ndarray) -> np.ndarray:
    if x.ndim == 1:
        x = x[:, None]
    if x.shape[1] == 1:
        return np.repeat(x, 2, axis=1)
    return x[:, :2]

def soft_limiter(x: np.ndarray, thr=LIMIT_THRESHOLD, knee=LIMIT_KNEE) -> np.ndarray:
    """Soft‑knee limiter with proper indexing."""
    mag = np.abs(x)
    over = mag > (thr - knee)
    if not np.any(over):
        return x

    y = x.copy()
    t0, t1 = thr - knee, thr

    # Work on the samples that exceed the knee start
    mag_over = mag[over]
    # Pre‑allocate gain factors (all ones means no change)
    gain = np.ones_like(mag_over)

    # Samples inside the knee region
    within = (mag_over >= t0) & (mag_over <= t1)
    if np.any(within):
        w = (mag_over[within] - t0) / (t1 - t0 + 1e-12)
        # Gain reduction: 1 - w² * (knee / magnitude)
        gain[within] = 1.0 - (w * w) * (knee / (mag_over[within] + 1e-12))

    # Samples above threshold (harder limiting)
    above = mag_over > t1
    if np.any(above):
        # Compress with 5:1 ratio after the threshold
        gain[above] = (t1 + (mag_over[above] - t1) * 0.2) / (mag_over[above] + 1e-12)

    # Apply gain to the original over‑threshold samples
    y[over] = np.sign(y[over]) * mag_over * gain
    return np.clip(y, -1.0, 1.0)

def block_rms(x: np.ndarray) -> float:
    return float(np.sqrt(np.mean(x * x) + 1e-12))

@dataclass
class RingDelay:
    blocks: int
    block_size: int
    channels: int

    def __post_init__(self):
        self.blocks = max(0, int(self.blocks))
        self.idx = 0
        if self.blocks == 0:
            self.buf = None
        else:
            self.buf = np.zeros((self.blocks, self.block_size, self.channels), dtype=DTYPE)

    def process(self, x: np.ndarray) -> np.ndarray:
        if self.blocks == 0 or self.buf is None:
            return x
        out = self.buf[self.idx].copy()
        self.buf[self.idx] = x
        self.idx = (self.idx + 1) % self.blocks
        return out

# ==============================
# AUDIO MIXER ENGINE
# ==============================
class VRCKaraokeEngine:
    def __init__(self, dev_browser, dev_mic, dev_aud, dev_mon):
        self.ids = [dev_browser, dev_mic, dev_aud, dev_mon]
        self.stop_event = threading.Event()
        self.thread = None
        self.error_queue = queue.Queue()  # for passing exceptions to GUI

        # Audio queues (small to keep latency low)
        self.music_q = queue.Queue(maxsize=8)
        self.mic_q = queue.Queue(maxsize=8)
        self.meter_q = queue.Queue(maxsize=2)

        self.volumes = {"music": VOL_MUSIC, "mic": VOL_MIC,
                        "master": VOL_MASTER, "monitor": VOL_MONITOR}
        self.vol_lock = threading.Lock()

        # DSP Setup
        nyq = 0.5 * SAMPLE_RATE
        self.hp_sos = signal.butter(HPF_ORDER, HPF_CUTOFF_HZ / nyq,
                                    btype="highpass", output="sos")
        self.hp_zi = signal.sosfilt_zi(self.hp_sos)
        self.current_gate_gain = 1.0

        self.delay_obj = RingDelay(0, BLOCK_SIZE, 2)
        self.set_delay_ms(DEFAULT_DELAY_MS)

    def _cb_music(self, indata, frames, time, status):
        try:
            self.music_q.put_nowait(indata.copy())
        except queue.Full:
            pass

    def _cb_mic(self, indata, frames, time, status):
        try:
            self.mic_q.put_nowait(indata.copy())
        except queue.Full:
            pass

    def start(self):
        self.stop_event.clear()
        # Create streams with error handling
        try:
            self.streams = [
                sd.InputStream(device=self.ids[0], channels=2,
                               samplerate=SAMPLE_RATE, blocksize=BLOCK_SIZE,
                               dtype=DTYPE, callback=self._cb_music),
                sd.InputStream(device=self.ids[1], channels=1,
                               samplerate=SAMPLE_RATE, blocksize=BLOCK_SIZE,
                               dtype=DTYPE, callback=self._cb_mic),
                sd.OutputStream(device=self.ids[2], channels=2,
                                samplerate=SAMPLE_RATE, blocksize=BLOCK_SIZE,
                                dtype=DTYPE),
                sd.OutputStream(device=self.ids[3], channels=2,
                                samplerate=SAMPLE_RATE, blocksize=BLOCK_SIZE,
                                dtype=DTYPE)
            ]
            for s in self.streams:
                s.start()
        except Exception as e:
            self.error_queue.put(e)
            return

        self.thread = threading.Thread(target=self._run_dsp_loop, daemon=True)
        self.thread.start()

    def stop(self):
        self.stop_event.set()
        if self.thread:
            self.thread.join(timeout=1.0)
        for s in getattr(self, 'streams', []):
            try:
                s.stop()
                s.close()
            except:
                pass

    def set_delay_ms(self, ms: float):
        blocks = max(0, int(round((SAMPLE_RATE * ms / 1000.0) / BLOCK_SIZE)))
        new_delay = RingDelay(blocks, BLOCK_SIZE, 2)
        with self.vol_lock:
            self.delay_obj = new_delay

    def set_vol(self, key: str, val: float):
        with self.vol_lock:
            self.volumes[key] = val

    def _get_latest(self, q, default):
        """Return the most recent item from the queue, discarding older ones."""
        result = default
        while True:
            try:
                result = q.get_nowait()
            except queue.Empty:
                break
        return result

    def _run_dsp_loop(self):
        out_aud, out_mon = self.streams[2], self.streams[3]
        zero_st = np.zeros((BLOCK_SIZE, 2), dtype=DTYPE)
        zero_mo = np.zeros((BLOCK_SIZE, 1), dtype=DTYPE)

        while not self.stop_event.is_set():
            try:
                # 1. Get latest audio blocks (low‑latency mode)
                raw_music = self._get_latest(self.music_q, zero_st)
                raw_mic   = self._get_latest(self.mic_q, zero_mo)

                # 2. Mic processing
                mic_mono = raw_mic[:, 0]
                mic_filtered, self.hp_zi = signal.sosfilt(
                    self.hp_sos, mic_mono, zi=self.hp_zi
                )
                mic_rms = block_rms(mic_filtered)

                # Gate with smooth transition
                target_gain = 1.0 if mic_rms >= GATE_THRESHOLD else 0.0
                if self.current_gate_gain != target_gain:
                    gain_curve = np.linspace(self.current_gate_gain,
                                             target_gain, BLOCK_SIZE, dtype=DTYPE)
                    mic_filtered *= gain_curve
                    self.current_gate_gain = target_gain
                else:
                    mic_filtered *= self.current_gate_gain

                mic_stereo = np.column_stack((mic_filtered, mic_filtered))
                music_stereo = to_stereo(raw_music)

                # 3. Mixing (thread‑safe)
                with self.vol_lock:
                    delayed_music = self.delay_obj.process(music_stereo)
                    v_mus = self.volumes["music"]
                    v_mic = self.volumes["mic"]
                    v_mas = self.volumes["master"]
                    v_mon = self.volumes["monitor"]

                # Audience mix
                mix_aud = (delayed_music * v_mus) + (mic_stereo * v_mic)
                mix_aud = soft_limiter(mix_aud * v_mas)

                # Monitor mix (no mic)
                mix_mon = np.clip(delayed_music * v_mon, -1.0, 1.0)

                # 4. Output
                out_aud.write(mix_aud)
                out_mon.write(mix_mon)

                # 5. Metering
                aud_rms = block_rms(mix_aud[:, 0])
                try:
                    self.meter_q.put_nowait((mic_rms, aud_rms))
                except queue.Full:
                    pass

            except Exception as e:
                # Push any DSP error to the GUI
                self.error_queue.put(e)
                break

# ==============================
# GUI
# ==============================
class KaraokeGUI(ctk.CTk):
    def __init__(self):
        super().__init__()
        self.title("Panty Dropper Turbo")
        self.geometry("600x700")
        self.resizable(False, False)
        set_high_priority()

        self.engine = None
        self.dev_map_in = {}
        self.dev_map_out = {}

        self._build_ui()
        self.refresh_devices()
        self.after(30, self._update_meters)
        self.after(100, self._check_engine_errors)

    def _build_ui(self):
        self.grid_columnconfigure(0, weight=1)
        main = ctk.CTkFrame(self)
        main.pack(fill="both", expand=True, padx=15, pady=15)

        # -- Routing --
        fr_route = ctk.CTkFrame(main)
        fr_route.pack(fill="x", pady=5, padx=5)
        ctk.CTkLabel(fr_route, text="ROUTING (WASAPI Preferred)",
                     font=("Arial", 12, "bold")).pack(pady=5)

        def make_row(parent, label_text):
            r = ctk.CTkFrame(parent, fg_color="transparent")
            r.pack(fill="x", pady=2)
            ctk.CTkLabel(r, text=label_text, width=120, anchor="e").pack(side="left", padx=5)
            cb = ctk.CTkComboBox(r, width=400)
            cb.pack(side="left", padx=5)
            return cb

        self.cb_music = make_row(fr_route, "Music/Browser In:")
        self.cb_mic   = make_row(fr_route, "Microphone In:")
        self.cb_aud   = make_row(fr_route, "Audience Out:")
        self.cb_mon   = make_row(fr_route, "Monitor (Headphones):")

        ctk.CTkButton(fr_route, text="Refresh Devices",
                      command=self.refresh_devices).pack(pady=10)

        # -- Mixing --
        fr_mix = ctk.CTkFrame(main)
        fr_mix.pack(fill="x", pady=5, padx=5)
        ctk.CTkLabel(fr_mix, text="MIXING & DELAY",
                     font=("Arial", 12, "bold")).pack(pady=5)

        def make_slider(parent, label, default_val, key, max_val=1.0):
            r = ctk.CTkFrame(parent, fg_color="transparent")
            r.pack(fill="x", pady=5)
            ctk.CTkLabel(r, text=label, width=100, anchor="e").pack(side="left")
            slider = ctk.CTkSlider(r, from_=0, to=max_val,
                                   command=lambda v: self._on_slider(key, v))
            slider.set(default_val)
            slider.pack(side="left", fill="x", expand=True, padx=10)
            lbl = ctk.CTkLabel(r, text=f"{default_val:.2f}", width=50)
            lbl.pack(side="left")
            return slider, lbl

        self.sl_mus, self.lbl_mus = make_slider(fr_mix, "Music Vol", VOL_MUSIC, "music")
        self.sl_mic, self.lbl_mic = make_slider(fr_mix, "Mic Vol", VOL_MIC, "mic")
        self.sl_mas, self.lbl_mas = make_slider(fr_mix, "Master Vol", VOL_MASTER, "master")
        self.sl_mon, self.lbl_mon = make_slider(fr_mix, "Monitor Vol", VOL_MONITOR, "monitor")
        self.sl_del, self.lbl_del = make_slider(fr_mix, "Music Delay (ms)",
                                                DEFAULT_DELAY_MS, "delay", max_val=300)

        # -- Meters --
        fr_meter = ctk.CTkFrame(main)
        fr_meter.pack(fill="x", pady=5, padx=5)

        r1 = ctk.CTkFrame(fr_meter, fg_color="transparent")
        r1.pack(fill="x", pady=2)
        ctk.CTkLabel(r1, text="Mic Activity", width=100).pack(side="left")
        self.meter_mic = ctk.CTkProgressBar(r1, progress_color="#3498db")
        self.meter_mic.set(0)
        self.meter_mic.pack(side="left", fill="x", expand=True, padx=10)

        r2 = ctk.CTkFrame(fr_meter, fg_color="transparent")
        r2.pack(fill="x", pady=2)
        ctk.CTkLabel(r2, text="Audience Out", width=100).pack(side="left")
        self.meter_aud = ctk.CTkProgressBar(r2, progress_color="#2ecc71")
        self.meter_aud.set(0)
        self.meter_aud.pack(side="left", fill="x", expand=True, padx=10)

        # -- Engine Control --
        self.btn_power = ctk.CTkButton(main, text="START MIXER",
                                        fg_color="#27ae60", hover_color="#2ecc71",
                                        height=50, font=("Arial", 16, "bold"),
                                        command=self.toggle_engine)
        self.btn_power.pack(fill="x", padx=20, pady=20)

    def refresh_devices(self):
        self.dev_map_in.clear()
        self.dev_map_out.clear()
        try:
            apis = sd.query_hostapis()
            # Prefer WASAPI on Windows, otherwise use default host API
            wasapi_idx = next((a['index'] for a in apis if 'WASAPI' in a['name']), 0)

            in_list, out_list = [], []
            for i, d in enumerate(sd.query_devices()):
                if d['hostapi'] == wasapi_idx:
                    name = d['name']
                    if d['max_input_channels'] > 0:
                        self.dev_map_in[name] = i
                        in_list.append(name)
                    if d['max_output_channels'] > 0:
                        self.dev_map_out[name] = i
                        out_list.append(name)

            for cb, lst in [(self.cb_music, in_list), (self.cb_mic, in_list),
                            (self.cb_aud, out_list), (self.cb_mon, out_list)]:
                cb.configure(values=lst)
                if lst:
                    cb.set(lst[0])
        except Exception as e:
            print(f"Device enumeration error: {e}")

    def _on_slider(self, key, val):
        if key == "delay":
            self.lbl_del.configure(text=f"{int(val)} ms")
            if self.engine:
                self.engine.set_delay_ms(val)
        else:
            getattr(self, f"lbl_{key[:3]}").configure(text=f"{val:.2f}")
            if self.engine:
                self.engine.set_vol(key, val)

    def toggle_engine(self):
        if self.engine is None:
            id_mus = self.dev_map_in.get(self.cb_music.get())
            id_mic = self.dev_map_in.get(self.cb_mic.get())
            id_aud = self.dev_map_out.get(self.cb_aud.get())
            id_mon = self.dev_map_out.get(self.cb_mon.get())

            if None in [id_mus, id_mic, id_aud, id_mon]:
                # Show error popup
                ctk.CTkMessagebox(title="Error", message="Please select all devices.")
                return

            self.engine = VRCKaraokeEngine(id_mus, id_mic, id_aud, id_mon)
            self.engine.set_delay_ms(self.sl_del.get())
            self.engine.start()

            # Check if engine started with error
            if not self.engine.error_queue.empty():
                err = self.engine.error_queue.get_nowait()
                ctk.CTkMessagebox(title="Device Error",
                                  message=f"Could not open audio devices:\n{err}")
                self.engine = None
                return

            self.btn_power.configure(text="STOP MIXER", fg_color="#c0392b",
                                     hover_color="#e74c3c")
        else:
            self.engine.stop()
            self.engine = None
            self.btn_power.configure(text="START MIXER", fg_color="#27ae60",
                                     hover_color="#2ecc71")
            self.meter_mic.set(0)
            self.meter_aud.set(0)

    def _update_meters(self):
        if self.engine:
            try:
                mic_r, aud_r = None, None
                while not self.engine.meter_q.empty():
                    mic_r, aud_r = self.engine.meter_q.get_nowait()

                if mic_r is not None:
                    # Convert RMS to 0..1 for progress bars
                    m_val = min(1.0, max(0.0, (math.log10(mic_r + 1e-5) + 3) / 3))
                    a_val = min(1.0, max(0.0, (math.log10(aud_r + 1e-5) + 3) / 3))
                    self.meter_mic.set(m_val)
                    self.meter_aud.set(a_val)
            except queue.Empty:
                pass
        self.after(30, self._update_meters)

    def _check_engine_errors(self):
        if self.engine and not self.engine.error_queue.empty():
            err = self.engine.error_queue.get_nowait()
            ctk.CTkMessagebox(title="Engine Error", message=f"Audio error:\n{err}")
            # Force stop
            self.toggle_engine()  # this will stop if running
        self.after(100, self._check_engine_errors)


if __name__ == "__main__":
    # Small hack to allow CTkMessagebox if not already imported
    try:
        from ctk_messagebox import CTkMessagebox
    except ImportError:
        # Fallback to simple tkinter messagebox
        import tkinter.messagebox as tkmsg
        ctk.CTkMessagebox = tkmsg.showinfo  # not ideal but works for errors

    app = KaraokeGUI()
    app.mainloop()