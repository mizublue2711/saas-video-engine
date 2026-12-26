#!/usr/bin/env python3
"""Survey motion cues in motion_folio_arm_hook_bw_30fps.mp4 and synthesize
a 4-layer, 48kHz stereo, EBU R128-matched SFX master WAV for Showreel2026FullWithHook.

Usage:
  /usr/local/bin/python3 scripts/design_hook_audio.py --survey
  /usr/local/bin/python3 scripts/design_hook_audio.py --build
  /usr/local/bin/python3 scripts/design_hook_audio.py --all
"""

from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
import wave
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import signal

REPO_ROOT = Path(__file__).resolve().parent.parent
HOOK_VIDEO = (
    REPO_ROOT
    / "public/assets/showreel_2026/staged_clips/motion_folio_arm_hook_bw_30fps.mp4"
)
PLAN_A_WAV = (
    REPO_ROOT
    / "public/assets/showreel_2026/staged_clips/showreel_2026_plan_a_master_audio.wav"
)
OUTPUT_WAV = (
    REPO_ROOT
    / "public/assets/showreel_2026/staged_clips/hook_arm_sfx_master.wav"
)
CUE_MAP_MD = REPO_ROOT / "out/review_master_2026/hook_audio_cue_map.md"
CONTACT_SHEET_PNG = REPO_ROOT / "out/review_master_2026/qa_hook_audio_cues.png"
SURVEY_CACHE_JSON = REPO_ROOT / "out/review_master_2026/_hook_motion_survey.json"

POOL_DIR = REPO_ROOT / "public/audio"
POOL_FILES = {
    "wind": POOL_DIR / "ambience/rifling_spiral_wind.wav",
    "snap": POOL_DIR / "ambience/magnetic_snap.wav",
    "riser": POOL_DIR / "ambience/riser_trigger.wav",
    "whoosh": POOL_DIR / "ambience/transition_whoosh.wav",
    "slam": POOL_DIR / "sfx/sub_bass_slam.wav",
}

FPS = 30
HOOK_FRAMES = 597
SR = 48000
TOTAL_SAMPLES = int(round((HOOK_FRAMES / FPS) * SR))  # 955,200 exact samples (19.900s)
OVERLAP_START_FRAME = 585  # 597 - 12

FONT_CANDIDATES = (
    "/System/Library/Fonts/Menlo.ttc",
    "/System/Library/Fonts/SFNSMono.ttf",
    "/System/Library/Fonts/Supplemental/Courier New Bold.ttf",
)


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in FONT_CANDIDATES:
        if Path(path).is_file():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def db_to_lin(db: float) -> float:
    return 10.0 ** (db / 20.0)


def frame_to_sample(frame: float) -> int:
    return int(round((frame / FPS) * SR))


def frame_to_sec(frame: float) -> float:
    return frame / FPS


def load_wav_mono_48k(path: Path) -> np.ndarray:
    """Load PCM16 WAV, mix to mono float64 in [-1, 1], resample to 48kHz."""
    with wave.open(str(path), "rb") as wf:
        sr = wf.getframerate()
        n_ch = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        raw = wf.readframes(wf.getnframes())
    if sampwidth != 2:
        raise ValueError(f"Expected 16-bit PCM WAV for {path}, got {sampwidth * 8}-bit")
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
    if n_ch > 1:
        data = data.reshape(-1, n_ch).mean(axis=1)
    if sr != SR:
        g = math.gcd(SR, sr)
        data = signal.resample_poly(data, SR // g, sr // g)
    return data


def save_wav_stereo_16bit(path: Path, stereo: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    clipped = np.clip(stereo, -1.0, 1.0)
    pcm = np.round(clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def butter_filter(
    audio: np.ndarray,
    kind: str,
    cutoff: float | Tuple[float, float],
    order: int = 4,
) -> np.ndarray:
    sos = signal.butter(order, cutoff, btype=kind, fs=SR, output="sos")
    return signal.sosfiltfilt(sos, audio)


def measure_loudnorm(wav_path: Path, duration_sec: Optional[float] = None) -> Dict[str, str]:
    cmd = ["ffmpeg", "-hide_banner"]
    if duration_sec is not None:
        cmd += ["-t", f"{duration_sec:.3f}"]
    cmd += [
        "-i",
        str(wav_path),
        "-af",
        "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json",
        "-f",
        "null",
        "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
    text = proc.stderr
    start = text.rfind("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return {}
    try:
        return json.loads(text[start : end + 1])
    except json.JSONDecodeError:
        return {}


def pan_mono_to_stereo(mono: np.ndarray, pan: float = 0.0) -> np.ndarray:
    """Equal-power pan: pan in [-1.0 (left), +1.0 (right)]."""
    pan = max(-1.0, min(1.0, pan))
    angle = (pan + 1.0) * (math.pi / 4.0)
    return np.column_stack([mono * math.cos(angle), mono * math.sin(angle)])


def add_stereo(buf: np.ndarray, start_sample: int, clip: np.ndarray, gain: float = 1.0) -> None:
    if start_sample >= buf.shape[0] or clip.shape[0] == 0:
        return
    src_start = 0
    if start_sample < 0:
        src_start = -start_sample
        start_sample = 0
    if src_start >= clip.shape[0]:
        return
    n = min(buf.shape[0] - start_sample, clip.shape[0] - src_start)
    buf[start_sample : start_sample + n] += clip[src_start : src_start + n] * gain


# ---------------------------------------------------------------------------
# Stage A: Frame-by-frame motion energy survey + contact sheet
# ---------------------------------------------------------------------------


def survey_hook_video() -> Dict[str, object]:
    cap = cv2.VideoCapture(str(HOOK_VIDEO))
    if not cap.isOpened():
        raise RuntimeError(f"Failed to open {HOOK_VIDEO}")

    total_reported = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    mad_scores: List[float] = []
    spike_scores: List[float] = []
    bright_scores: List[float] = []
    edge_diff_scores: List[float] = []
    prev_small: Optional[np.ndarray] = None
    prev_edge: Optional[np.ndarray] = None

    idx = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        small = cv2.resize(gray, (320, 180), interpolation=cv2.INTER_AREA).astype(np.float32)
        edges = cv2.Canny(cv2.resize(gray, (320, 180), interpolation=cv2.INTER_AREA), 60, 150).astype(np.float32) / 255.0

        bright_scores.append(float(np.mean(small > 220)))
        if prev_small is None:
            mad_scores.append(0.0)
            spike_scores.append(0.0)
            edge_diff_scores.append(0.0)
        else:
            diff = np.abs(small - prev_small)
            mad_scores.append(float(np.mean(diff)))
            spike_scores.append(float(np.percentile(diff, 99.0)))
            edge_diff_scores.append(float(np.mean(np.abs(edges - prev_edge))))
        prev_small = small
        prev_edge = edges
        idx += 1

    cap.release()

    mad_arr = np.array(mad_scores)
    spike_arr = np.array(spike_scores)
    edge_arr = np.array(edge_diff_scores)
    bright_arr = np.array(bright_scores)

    # Detect local motion peaks (min distance 10 frames)
    peaks_mad, _ = signal.find_peaks(mad_arr, distance=10, prominence=1.2)
    peaks_spike, _ = signal.find_peaks(spike_arr, distance=10, prominence=18.0)

    # Detect hard shot cuts (very large mad jump relative to local median)
    med = np.median(mad_arr)
    cuts = [int(i) for i in range(1, len(mad_arr)) if mad_arr[i] > max(14.0, med * 4.5)]

    result = {
        "video": str(HOOK_VIDEO.relative_to(REPO_ROOT)),
        "frame_count": idx,
        "reported_frame_count": total_reported,
        "fps": FPS,
        "mad_mean": float(np.mean(mad_arr)),
        "mad_max": float(np.max(mad_arr)),
        "cuts": cuts,
        "peaks_mad": [int(p) for p in peaks_mad],
        "peaks_spike": [int(p) for p in peaks_spike],
        "mad": [round(float(x), 3) for x in mad_arr],
        "spike": [round(float(x), 3) for x in spike_arr],
        "edge_diff": [round(float(x), 4) for x in edge_arr],
        "bright_frac": [round(float(x), 4) for x in bright_arr],
    }
    SURVEY_CACHE_JSON.parent.mkdir(parents=True, exist_ok=True)
    SURVEY_CACHE_JSON.write_text(json.dumps(result, indent=2), encoding="utf-8")

    # Select representative + peak frames for an initial survey contact sheet (24 tiles, 6x4)
    chosen = set(cuts)
    for p in sorted(peaks_mad, key=lambda k: -mad_arr[k])[:14]:
        chosen.add(int(p))
    for fixed in [0, 30, 60, 120, 180, 222, 254, 273, 300, 360, 417, 480, 540, 561, 585, 595]:
        if fixed < idx:
            chosen.add(fixed)
    ordered = sorted(chosen)
    # Trim cleanly to 24 frames spaced across the timeline while keeping cuts/important frames
    if len(ordered) > 24:
        must = [f for f in [0, 222, 254, 273, 300, 417, 561, 585, 595] if f < idx]
        rest = [f for f in ordered if f not in must]
        step = max(1, len(rest) / (24 - len(must)))
        picked = list(must)
        for i in range(24 - len(must)):
            picked.append(rest[min(len(rest) - 1, int(round(i * step)))])
        ordered = sorted(set(picked))[:24]

    render_contact_sheet(
        ordered,
        labels={f: f"f{f:03d} ({frame_to_sec(f):.2f}s) MAD={mad_arr[f]:.1f}" for f in ordered},
        mad_arr=mad_arr,
        out_path=CONTACT_SHEET_PNG,
        cols=4,
        title="HOOK MOTION ENERGY SURVEY — motion_folio_arm_hook_bw_30fps.mp4 (597f @ 30fps)",
        phase_markers=cuts,
    )
    print(f"[survey] frames={idx}, cuts={cuts}")
    print(f"[survey] top MAD peaks: {[(int(p), round(float(mad_arr[p]), 2)) for p in sorted(peaks_mad, key=lambda k: -mad_arr[k])[:16]]}")
    print(f"[survey] top Spike peaks: {[(int(p), round(float(spike_arr[p]), 1)) for p in sorted(peaks_spike, key=lambda k: -spike_arr[k])[:12]]}")
    print(f"[survey] wrote {CONTACT_SHEET_PNG} and {SURVEY_CACHE_JSON}")
    return result


def render_contact_sheet(
    frames: Sequence[int],
    labels: Dict[int, str],
    mad_arr: np.ndarray,
    out_path: Path,
    cols: int = 4,
    title: str = "",
    phase_markers: Optional[Sequence[int]] = None,
    cue_frames: Optional[Sequence[int]] = None,
) -> None:
    cap = cv2.VideoCapture(str(HOOK_VIDEO))
    tile_w, tile_h = 460, 259
    pad = 12
    header_h = 56
    chart_h = 110
    rows = math.ceil(len(frames) / cols)
    canvas_w = cols * tile_w + (cols + 1) * pad
    canvas_h = header_h + chart_h + pad + rows * tile_h + (rows + 1) * pad

    img = Image.new("RGB", (canvas_w, canvas_h), (10, 10, 13))
    draw = ImageDraw.Draw(img)
    f_title = load_font(20)
    f_label = load_font(13)
    f_small = load_font(11)

    draw.text((pad, 16), title, fill=(242, 244, 248), font=f_title)

    # Draw motion energy waveform chart
    cx0, cy0 = pad, header_h
    cw, ch = canvas_w - 2 * pad, chart_h - 14
    draw.rectangle([cx0, cy0, cx0 + cw, cy0 + ch], fill=(18, 19, 24), outline=(55, 58, 68))
    max_mad = max(float(np.max(mad_arr)), 1.0)
    n_f = len(mad_arr)
    for i in range(n_f):
        x = cx0 + int((i / max(1, n_f - 1)) * (cw - 2)) + 1
        h = int((mad_arr[i] / max_mad) * (ch - 8))
        col = (95, 175, 255) if i < OVERLAP_START_FRAME else (255, 190, 75)
        draw.line([(x, cy0 + ch - 2), (x, cy0 + ch - 2 - h)], fill=col, width=1)
    if phase_markers:
        for mf in phase_markers:
            x = cx0 + int((mf / max(1, n_f - 1)) * (cw - 2)) + 1
            draw.line([(x, cy0), (x, cy0 + ch)], fill=(255, 95, 95), width=1)
    if cue_frames:
        for cf in cue_frames:
            x = cx0 + int((cf / max(1, n_f - 1)) * (cw - 2)) + 1
            draw.line([(x, cy0), (x, cy0 + 10)], fill=(120, 255, 160), width=2)
    for tick in range(0, n_f, 50):
        x = cx0 + int((tick / max(1, n_f - 1)) * (cw - 2)) + 1
        draw.text((x + 2, cy0 + ch + 1), f"f{tick}", fill=(160, 165, 175), font=f_small)

    # Render tiles
    base_y = header_h + chart_h + pad
    for idx, fno in enumerate(frames):
        cap.set(cv2.CAP_PROP_POS_FRAMES, fno)
        ok, bgr = cap.read()
        if not ok:
            continue
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        tile = Image.fromarray(rgb).resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        r = idx // cols
        c = idx % cols
        x0 = pad + c * (tile_w + pad)
        y0 = base_y + r * (tile_h + pad)
        img.paste(tile, (x0, y0))
        draw.rectangle([x0, y0, x0 + tile_w, y0 + 24], fill=(8, 10, 14))
        text = labels.get(fno, f"f{fno:03d}")
        draw.text((x0 + 6, y0 + 5), text, fill=(130, 240, 255), font=f_label)
        draw.rectangle([x0, y0, x0 + tile_w, y0 + tile_h], outline=(62, 66, 76), width=1)

    cap.release()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(str(out_path))


# ---------------------------------------------------------------------------
# Stage B: Procedural Foley + Pool Layering (placeholder cues updated after survey)
# ---------------------------------------------------------------------------


def synth_servo_glide(
    duration_s: float,
    f_start: float,
    f_end: float,
    amp: float = 0.25,
    rng: Optional[np.random.Generator] = None,
) -> np.ndarray:
    """Smooth filtered pitch-glide servo motor sweep with subtle stepper texture."""
    n = max(64, int(round(duration_s * SR)))
    t = np.linspace(0.0, duration_s, n, endpoint=False)
    # Ease-in-out velocity profile for realistic robotic arm motion
    vel = np.sin(math.pi * (t / duration_s)) ** 0.75
    freq = f_start + (f_end - f_start) * (0.5 - 0.5 * np.cos(math.pi * t / duration_s))
    phase = 2.0 * math.pi * np.cumsum(freq) / SR
    core = (
        0.58 * np.sin(phase)
        + 0.26 * np.sin(2.0 * phase + 0.3)
        + 0.12 * signal.sawtooth(phase * 0.5, width=0.5)
    )
    if rng is not None:
        whir = rng.normal(0.0, 0.08, n)
        whir = butter_filter(whir, "bandpass", (320.0, 2400.0), order=2)
        core += whir
    core = butter_filter(core, "bandpass", (160.0, 2800.0), order=3)
    env = vel * np.minimum(1.0, t / 0.03) * np.minimum(1.0, (duration_s - t) / 0.04)
    return core * env * amp


def synth_metal_click(freq: float = 1650.0, decay_s: float = 0.045, amp: float = 0.45) -> np.ndarray:
    n = max(64, int(round(decay_s * SR)))
    t = np.linspace(0.0, decay_s, n, endpoint=False)
    body = (
        np.sin(2.0 * math.pi * freq * t) * np.exp(-t * 95.0)
        + 0.65 * np.sin(2.0 * math.pi * (freq * 1.63) * t) * np.exp(-t * 140.0)
        + 0.4 * np.sin(2.0 * math.pi * 280.0 * t) * np.exp(-t * 65.0)
    )
    attack = np.minimum(1.0, t / 0.0012)
    return body * attack * amp


def synth_grip_slip(duration_s: float = 0.26, amp: float = 0.55, rng: Optional[np.random.Generator] = None) -> np.ndarray:
    """Short comedic spring/glitch mechanical slip + metallic skitter."""
    n = max(128, int(round(duration_s * SR)))
    t = np.linspace(0.0, duration_s, n, endpoint=False)
    # Rapid descending warble (clutch slip)
    warble_f = 920.0 * np.exp(-t * 6.5) + 180.0 + 130.0 * np.sin(2.0 * math.pi * 42.0 * t)
    ph = 2.0 * math.pi * np.cumsum(warble_f) / SR
    slip = np.sin(ph) * 0.55 + signal.square(ph) * 0.14
    if rng is not None:
        scrape = butter_filter(rng.normal(0.0, 0.35, n), "bandpass", (900.0, 4800.0), order=3)
        slip += scrape * np.exp(-t * 10.0)
    env = np.minimum(1.0, t / 0.004) * np.exp(-t * 6.8)
    # Tiny secondary catch/boing tick
    catch = np.zeros(n)
    c0 = int(0.095 * SR)
    if c0 < n:
        tc = np.linspace(0.0, (n - c0) / SR, n - c0, endpoint=False)
        catch[c0:] = np.sin(2.0 * math.pi * (460.0 + 210.0 * np.exp(-tc * 18.0)) * tc) * np.exp(-tc * 22.0) * 0.45
    return butter_filter((slip * env + catch), "bandpass", (120.0, 6200.0), order=2) * amp


def synth_blink_chirp(freq_hi: float = 2150.0, duration_s: float = 0.055, amp: float = 0.28) -> np.ndarray:
    """Cute, ultra-subtle mechanical shutter blink chirp."""
    n = max(64, int(round(duration_s * SR)))
    t = np.linspace(0.0, duration_s, n, endpoint=False)
    f = freq_hi * (1.0 - 0.18 * (t / duration_s))
    ph = 2.0 * math.pi * np.cumsum(f) / SR
    tone = 0.75 * np.sin(ph) + 0.25 * np.sin(2.0 * ph)
    click = np.sin(2.0 * math.pi * 3400.0 * t) * np.exp(-t * 220.0) * 0.45
    env = np.sin(math.pi * t / duration_s) ** 0.7
    return (tone * env + click) * amp


def build_room_tone_bed(wind_mono: np.ndarray, total_samples: int, pause_windows: List[Tuple[int, int]]) -> np.ndarray:
    """Seamless crossfaded loop of rifling_spiral_wind.wav filtered to soft lab room tone."""
    # Filter to calm studio/lab air bed
    bed_src = butter_filter(wind_mono, "bandpass", (55.0, 880.0), order=3)
    peak = max(float(np.max(np.abs(bed_src))), 1e-6)
    bed_src = bed_src / peak

    xfade = int(0.45 * SR)
    step = len(bed_src) - xfade
    mono_l = np.zeros(total_samples + len(bed_src), dtype=np.float64)
    mono_r = np.zeros(total_samples + len(bed_src), dtype=np.float64)
    win = np.ones(len(bed_src), dtype=np.float64)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0.0, math.pi, xfade))
    win[:xfade] = ramp
    win[-xfade:] = ramp[::-1]

    # Left channel forward loop
    pos = 0
    while pos < total_samples:
        mono_l[pos : pos + len(bed_src)] += bed_src * win
        pos += step
    # Right channel offset for gentle stereo width
    pos = -step // 2
    offset_src = np.roll(bed_src, len(bed_src) // 3)
    while pos < total_samples:
        s0 = max(0, pos)
        src0 = s0 - pos
        n = min(len(offset_src) - src0, mono_r.shape[0] - s0)
        if n > 0:
            mono_r[s0 : s0 + n] += offset_src[src0 : src0 + n] * win[src0 : src0 + n]
        pos += step

    stereo = np.column_stack([mono_l[:total_samples], mono_r[:total_samples]])

    # Envelope: fade in f0..f10, subtle duck during comedic pause, gentle fade out f585..f597
    env = np.ones(total_samples, dtype=np.float64)
    fade_in = frame_to_sample(10)
    env[:fade_in] = np.linspace(0.0, 1.0, fade_in)
    for pf0, pf1 in pause_windows:
        s0, s1 = frame_to_sample(pf0), frame_to_sample(pf1)
        dip_in = min(frame_to_sample(2), max(1, (s1 - s0) // 4))
        env[s0 : s0 + dip_in] = np.linspace(1.0, 0.25, dip_in)
        env[s0 + dip_in : s1 - dip_in] = 0.25
        env[s1 - dip_in : s1] = np.linspace(0.25, 1.0, dip_in)
    out_s0 = frame_to_sample(OVERLAP_START_FRAME)
    env[out_s0:] = np.linspace(1.0, 0.0, total_samples - out_s0)

    stereo *= env[:, None]
    # Scale to approximately -26 LUFS target bed after master normalization
    rms = math.sqrt(float(np.mean(stereo ** 2))) + 1e-9
    target_rms = db_to_lin(-31.5)  # lands ~ -26 LUFS after final gain stage
    stereo *= target_rms / rms
    return stereo


# ---------------------------------------------------------------------------
# Locked Motion Cue Table (verified frame-by-frame against hook video)
# ---------------------------------------------------------------------------


@dataclass(frozen=True)
class CueSpec:
    frame: int
    end_frame: int
    phase: str
    visual_event: str
    sfx_layer: str
    sfx_desc: str
    pan: float = 0.0
    gain_db: float = 0.0


LOCKED_CUES: Tuple[CueSpec, ...] = (
    # (a) Startup & assembling '2026' / 'MOTION FOLIO'
    CueSpec(0, 52, "(a) Assembly", "Hook open: arm rises over 2026 / MOTION", "L2 Foley", "Soft servo sweep up (180->390 Hz)", -0.15, -7.0),
    CueSpec(24, 26, "(a) Assembly", "Arm reaches apex above rack (MAD=9.0)", "L2 Foley", "Light relay click + latch", 0.05, -10.5),
    CueSpec(55, 62, "(a) Assembly", "Hard cut to wide overhead view", "L2 Foley", "Soft camera-shift air tick", 0.0, -12.0),
    CueSpec(60, 88, "(a) Assembly", "Arm swings left to grab 'F'", "L2 Foley", "Servo glide left (340->220 Hz)", -0.45, -7.5),
    CueSpec(88, 91, "(a) Assembly", "Gripper clamps 'F' on left rack", "L2 Foley", "Metal click + damped snap", -0.45, -5.5),
    CueSpec(90, 112, "(a) Assembly", "Arm carries 'F' to output bay", "L2 Foley", "Loaded servo sweep (-L to center)", -0.25, -6.5),
    CueSpec(112, 124, "(a) Assembly", "'F' snaps into 'MOTION F'", "L2 Foley", "magnetic_snap.wav + metal clack", -0.10, -2.5),
    CueSpec(122, 144, "(a) Assembly", "Arm swings right toward 'O'", "L2 Foley", "Servo glide right (240->410 Hz)", 0.35, -7.0),
    CueSpec(144, 147, "(a) Assembly", "Gripper picks up 'O'", "L2 Foley", "Metal click", 0.35, -6.5),
    CueSpec(153, 165, "(a) Assembly", "Cut to side view; 'O' locks into 'MOTION FO'", "L2 Foley", "magnetic_snap.wav (pitch -2st) + subtle whoosh", 0.15, -2.5),
    CueSpec(166, 198, "(a) Assembly", "Arm reaches rear rack for 'L'", "L2 Foley", "Servo sweep up/back (260->480 Hz)", 0.25, -7.5),
    CueSpec(198, 202, "(a) Assembly", "Gripper latches 'L'", "L2 Foley", "Metal pickup click", 0.22, -6.0),
    CueSpec(202, 220, "(a) Assembly", "Arm swings 'L' toward right shelf edge", "L2 Foley", "Servo sweep forward (440->260 Hz)", 0.30, -6.5),
    # (b) Comedic '! GRIP SLIP / EYE CONTACT !'
    CueSpec(222, 232, "(b) Grip Slip", "'L' SLIPS from gripper; sparks burst (peak f224)", "L3 Comedic", "Spring/glitch clutch slip + metallic skitter", 0.35, -0.5),
    CueSpec(227, 234, "(b) Grip Slip", "Secondary bounce of fallen 'L' (MAD=9.4)", "L3 Comedic", "Short dull metal clatter", 0.38, -4.5),
    CueSpec(259, 269, "(b) Eye Contact", "Hard cut close-up: head whips to camera", "L3 Comedic", "Tight servo snap-turn + brief whoosh", 0.0, -3.5),
    CueSpec(270, 275, "(b) Eye Contact", "Comedic freeze / deadpan pause (5f)", "L1/L3 Pause", "Silence gap (room tone ducked -14 dB)", 0.0, -14.0),
    CueSpec(275, 278, "(b) Eye Contact", "Deadpan blink #1 (LED bar tick)", "L3 Comedic", "Subtle mechanical blink chirp #1 (2180 Hz)", 0.0, -5.0),
    CueSpec(290, 299, "(b) Eye Contact", "Glances sheepishly down at fallen 'L'", "L3 Comedic", "Soft nervous servo tilt down", 0.22, -7.0),
    CueSpec(301, 309, "(b) Eye Contact", "Double-take head snap back to camera", "L3 Comedic", "Quick servo snap-back", 0.0, -5.5),
    CueSpec(312, 315, "(b) Eye Contact", "Deadpan blink #2 before retry", "L3 Comedic", "Subtle mechanical blink chirp #2 (1960 Hz)", 0.0, -5.0),
    CueSpec(318, 327, "(b) Eye Contact", "Arm pulls back / camera retreats", "L2 Foley", "Soft receding servo hum", 0.0, -8.5),
    # (c) Gentle retry & complete 'MOTION FOLIO' lock
    CueSpec(328, 336, "(c) Retry & Lock", "Cut back to wide view ('RETRY L GENTLY')", "L2 Foley", "Soft camera-shift air tick", 0.10, -11.5),
    CueSpec(336, 375, "(c) Retry & Lock", "Careful slow descent toward fallen 'L'", "L2 Foley", "Low gentle servo glide (210->165 Hz)", 0.28, -7.5),
    CueSpec(376, 380, "(c) Retry & Lock", "Gentle pickup of fallen 'L'", "L2 Foley", "Soft precision click + mini snap", 0.25, -5.0),
    CueSpec(380, 422, "(c) Retry & Lock", "Careful transport sweep across frame", "L2 Foley", "Smooth loaded servo glide", 0.0, -7.0),
    CueSpec(424, 431, "(c) Retry & Lock", "'L' gently placed into 'MOTION FOL'", "L2 Foley", "Soft magnetic_snap.wav + delicate click", -0.08, -2.5),
    CueSpec(432, 438, "(c) Retry & Lock", "Hard cut to wide establishing view", "L2 Foley", "Soft transition air tick", 0.0, -11.0),
    CueSpec(438, 458, "(c) Retry & Lock", "Arm reaches right for 'I'", "L2 Foley", "Servo glide right (250->390 Hz)", 0.30, -8.0),
    CueSpec(458, 461, "(c) Retry & Lock", "Gripper picks 'I'", "L2 Foley", "Crisp metal click", 0.28, -6.5),
    CueSpec(473, 483, "(c) Retry & Lock", "'I' locks into 'MOTION FOLI' (MAD=3.7)", "L2 Foley", "magnetic_snap.wav + crisp click", 0.12, -2.5),
    CueSpec(484, 500, "(c) Retry & Lock", "Arm reaches right for final 'O'", "L2 Foley", "Servo glide right (270->430 Hz)", 0.32, -8.0),
    CueSpec(500, 503, "(c) Retry & Lock", "Gripper picks final 'O'", "L2 Foley", "Crisp metal click", 0.30, -6.5),
    CueSpec(508, 520, "(c) Retry & Lock", "Final 'O' locks into 'MOTION FOLIO'!", "L2 Foley", "Resonant magnetic_snap.wav + double latch", 0.18, -1.0),
    CueSpec(522, 537, "(c) Retry & Lock", "Arm retracts to center home", "L2 Foley", "Smooth retract servo (360->190 Hz)", 0.0, -8.5),
    CueSpec(538, 548, "(c) Retry & Lock", "Cut to centered hero lock shot", "L2 Foley", "Subtle low confirmation thud + click", 0.0, -4.5),
    # (d) Bridge into Showreel2026Master Beat 1 (f565..f597)
    CueSpec(565, 585, "(d) Bridge->B1", "Iris-snap build toward Master f0 (f585)", "L4 Bridge", "riser_trigger.wav (ends cleanly @ f585)", 0.0, -1.5),
    CueSpec(585, 597, "(d) Bridge->B1", "IrisHairlineSnapBridge open (12f overlap)", "L4 Bridge", "sub_bass_slam.wav + transition_whoosh.wav (f585..f592)", 0.0, 0.0),
)


def pitch_shift_simple(audio: np.ndarray, semitones: float) -> np.ndarray:
    """Fast resampling pitch shift (changes duration slightly — great for crisp SFX)."""
    ratio = 2.0 ** (semitones / 12.0)
    new_len = max(32, int(round(len(audio) / ratio)))
    return signal.resample(audio, new_len)


def build_hook_master_wav() -> None:
    rng = np.random.default_rng(20260597)  # Strictly deterministic seed

    # Load existing audio pool (resampled to 48kHz mono)
    pool = {k: load_wav_mono_48k(p) for k, p in POOL_FILES.items()}
    # Normalize each pool element peak gently to 0.90 for predictable gain staging
    for k, arr in pool.items():
        pk = max(float(np.max(np.abs(arr))), 1e-6)
        pool[k] = arr * (0.90 / pk)

    # Layer 1: Lab Room Tone Bed (f0..f585, fade out f585..f597, ducked f270..f280)
    bed = build_room_tone_bed(
        pool["wind"],
        TOTAL_SAMPLES,
        pause_windows=[(270, 276), (309, 313)],
    )

    # Separate stem buffers for clean balance verification
    foley = np.zeros((TOTAL_SAMPLES, 2), dtype=np.float64)
    comedy = np.zeros((TOTAL_SAMPLES, 2), dtype=np.float64)
    bridge = np.zeros((TOTAL_SAMPLES, 2), dtype=np.float64)

    # Layer 2 — Mechanical Assembly Foley
    servo_events = [
        (0, 52, 180.0, 390.0, -0.15, 0.22),
        (60, 88, 340.0, 220.0, -0.45, 0.20),
        (90, 112, 230.0, 310.0, -0.25, 0.22),
        (122, 144, 240.0, 410.0, 0.35, 0.21),
        (166, 198, 260.0, 480.0, 0.25, 0.20),
        (202, 220, 440.0, 260.0, 0.30, 0.22),
        (318, 327, 260.0, 180.0, 0.00, 0.16),
        (336, 375, 210.0, 165.0, 0.28, 0.18),
        (380, 422, 195.0, 305.0, 0.00, 0.20),
        (438, 458, 250.0, 390.0, 0.30, 0.19),
        (484, 500, 270.0, 430.0, 0.32, 0.19),
        (522, 537, 360.0, 190.0, 0.00, 0.17),
    ]
    for f0, f1, fs, fe, pan, amp in servo_events:
        s = synth_servo_glide(frame_to_sec(f1 - f0), fs, fe, amp=amp, rng=rng)
        add_stereo(foley, frame_to_sample(f0), pan_mono_to_stereo(s, pan))

    # Pickup & camera cut ticks
    clicks = [
        (24, 1480.0, 0.050, 0.20, 0.05),
        (55, 1100.0, 0.032, 0.12, 0.00),
        (88, 1820.0, 0.042, 0.30, -0.45),
        (144, 1900.0, 0.040, 0.28, 0.35),
        (198, 1740.0, 0.045, 0.30, 0.22),
        (328, 1050.0, 0.035, 0.13, 0.10),
        (376, 1600.0, 0.042, 0.26, 0.25),
        (432, 1080.0, 0.036, 0.14, 0.00),
        (458, 1960.0, 0.038, 0.26, 0.28),
        (500, 2040.0, 0.040, 0.26, 0.30),
    ]
    for fno, freq, dec, amp, pan in clicks:
        c = synth_metal_click(freq=freq, decay_s=dec, amp=amp)
        add_stereo(foley, frame_to_sample(fno), pan_mono_to_stereo(c, pan))

    # Magnetic snaps on glyph locks (using magnetic_snap.wav with subtle pitch shifts)
    snaps = [
        (112, 0.0, -0.10, 0.56),   # 'F'
        (153, -1.8, 0.15, 0.54),   # 'O'
        (424, -0.8, -0.08, 0.56),  # 'L' (gentle retry)
        (473, 1.5, 0.12, 0.54),    # 'I'
        (508, 0.5, 0.18, 0.68),    # final 'O' (hero lock!)
    ]
    for fno, semi, pan, gain in snaps:
        sn = pitch_shift_simple(pool["snap"], semi)
        cl = synth_metal_click(freq=1320.0 + semi * 90.0, decay_s=0.055, amp=0.35)
        add_stereo(foley, frame_to_sample(fno), pan_mono_to_stereo(sn, pan), gain=gain)
        add_stereo(foley, frame_to_sample(fno), pan_mono_to_stereo(cl, pan), gain=0.85)

    # Secondary gentle confirmation thud at centered hero shot f538
    thud_t = np.linspace(0.0, 0.22, int(0.22 * SR), endpoint=False)
    thud = np.sin(2.0 * math.pi * (120.0 * np.exp(-thud_t * 14.0) + 48.0) * thud_t) * np.exp(-thud_t * 16.0) * 0.42
    add_stereo(foley, frame_to_sample(538), pan_mono_to_stereo(thud, 0.0))
    add_stereo(foley, frame_to_sample(538), pan_mono_to_stereo(synth_metal_click(1400.0, 0.04, 0.22), 0.0))

    # Layer 3 — Comedic '! GRIP SLIP / EYE CONTACT !'
    slip = synth_grip_slip(duration_s=0.28, amp=0.72, rng=rng)
    add_stereo(comedy, frame_to_sample(222), pan_mono_to_stereo(slip, 0.35))
    # Sparkle metallic hiss aligned to spark peak f224
    sp_n = int(0.16 * SR)
    sp_t = np.linspace(0.0, 0.16, sp_n, endpoint=False)
    sparks = butter_filter(rng.normal(0.0, 0.45, sp_n), "bandpass", (2400.0, 9500.0), order=3) * np.exp(-sp_t * 18.0)
    add_stereo(comedy, frame_to_sample(224), pan_mono_to_stereo(sparks, 0.38))
    # Secondary bounce clatter f227
    bounce = synth_metal_click(freq=720.0, decay_s=0.09, amp=0.42)
    add_stereo(comedy, frame_to_sample(227), pan_mono_to_stereo(bounce, 0.36))

    # Head snap to camera at f259 (tight servo + crisp mini whoosh)
    head_snap = synth_servo_glide(frame_to_sec(10), 220.0, 610.0, amp=0.38, rng=rng)
    add_stereo(comedy, frame_to_sample(259), pan_mono_to_stereo(head_snap, 0.0))
    mini_whoosh = pitch_shift_simple(pool["whoosh"], 5.0)
    mini_whoosh = mini_whoosh[: frame_to_sample(11)]
    mini_env = np.sin(np.linspace(0.0, math.pi, len(mini_whoosh))) ** 1.1
    add_stereo(comedy, frame_to_sample(259), pan_mono_to_stereo(mini_whoosh * mini_env, 0.0), gain=0.28)

    # Deadpan comedic pause happens f270..f275 (room tone ducked, zero foley)
    # Two subtle mechanical blink chirps synced to eye-contact moments
    blink1 = synth_blink_chirp(freq_hi=2180.0, duration_s=0.055, amp=0.34)
    blink2 = synth_blink_chirp(freq_hi=1960.0, duration_s=0.055, amp=0.32)
    add_stereo(comedy, frame_to_sample(275), pan_mono_to_stereo(blink1, 0.0))
    add_stereo(comedy, frame_to_sample(312), pan_mono_to_stereo(blink2, 0.0))

    # Sheepish glance down at fallen 'L' (f290..f299) & quick double-take back (f301..f309)
    add_stereo(comedy, frame_to_sample(290), pan_mono_to_stereo(synth_servo_glide(frame_to_sec(9), 380.0, 210.0, amp=0.24, rng=rng), 0.22))
    add_stereo(comedy, frame_to_sample(301), pan_mono_to_stereo(synth_servo_glide(frame_to_sec(8), 240.0, 520.0, amp=0.30, rng=rng), 0.0))

    # Layer 4 — Bridge into Beat 1 (f565..f597)
    # Riser stretched cleanly from f565..f585 (20 frames = 0.667s)
    riser_target_len = frame_to_sample(585 - 565)
    riser = signal.resample(pool["riser"], riser_target_len)
    riser_env = (np.linspace(0.0, 1.0, riser_target_len) ** 1.35)
    riser_fade_tail = min(frame_to_sample(1.5), riser_target_len // 6)
    riser_env[-riser_fade_tail:] *= np.linspace(1.0, 0.15, riser_fade_tail)
    add_stereo(bridge, frame_to_sample(565), pan_mono_to_stereo(riser * riser_env, 0.0), gain=0.68)

    # Transition whoosh sweeping across the 12f IrisHairlineSnapBridge (f583..f597)
    whoosh_len = min(len(pool["whoosh"]), frame_to_sample(14))
    whoosh_clip = signal.resample(pool["whoosh"], whoosh_len)
    w_env = np.sin(np.linspace(0.0, math.pi, whoosh_len)) ** 0.8
    # Slight stereo sweep L -> R for dynamism
    pan_curve = np.linspace(-0.35, 0.35, whoosh_len)
    angles = (pan_curve + 1.0) * (math.pi / 4.0)
    whoosh_st = np.column_stack([whoosh_clip * w_env * np.cos(angles), whoosh_clip * w_env * np.sin(angles)])
    add_stereo(bridge, frame_to_sample(583), whoosh_st, gain=0.64)

    # Sub-bass slam right at f585 (IrisHairlineSnapBridge open -> Master f0!)
    slam = pool["slam"]
    slam_max = TOTAL_SAMPLES - frame_to_sample(585)
    slam_clip = slam[:slam_max].copy()
    slam_env = np.ones(len(slam_clip), dtype=np.float64)
    tail_fade = min(frame_to_sample(3), len(slam_clip) // 3)
    slam_env[-tail_fade:] = np.linspace(1.0, 0.0, tail_fade)
    add_stereo(bridge, frame_to_sample(585), pan_mono_to_stereo(slam_clip * slam_env, 0.0), gain=0.82)

    # Sum all 4 layers
    mix = bed + foley + comedy + bridge

    # Gentle high-pass (28 Hz) to remove any DC/sub-rumble mud
    mix[:, 0] = butter_filter(mix[:, 0], "highpass", 28.0, order=2)
    mix[:, 1] = butter_filter(mix[:, 1], "highpass", 28.0, order=2)

    # Soft limiter & EBU R128 calibration toward ~ -18.0 LUFS integrated (peak <= -1.5 dBTP)
    # First write uncalibrated temp wav and measure with ffmpeg loudnorm
    tmp_wav = REPO_ROOT / "out/review_master_2026/_tmp_hook_unnorm.wav"
    pre_peak = max(float(np.max(np.abs(mix))), 1e-6)
    save_wav_stereo_16bit(tmp_wav, mix / max(pre_peak / 0.85, 1.0))

    raw_stats = measure_loudnorm(tmp_wav)
    input_i = float(raw_stats.get("input_i", "-22.0"))
    target_i = -18.2
    gain_db = max(-6.0, min(10.0, target_i - input_i))
    mix_norm = (mix / max(pre_peak / 0.85, 1.0)) * db_to_lin(gain_db)

    # Smooth tanh soft-clip ceiling at -1.5 dBTP (0.841)
    ceil = db_to_lin(-1.5)
    mix_norm = ceil * np.tanh(mix_norm / ceil)

    # Exact fade-out on final 16 samples to prevent any trailing click
    mix_norm[-16:] *= np.linspace(1.0, 0.0, 16)[:, None]

    save_wav_stereo_16bit(OUTPUT_WAV, mix_norm)
    tmp_wav.unlink(missing_ok=True)

    # Measure final EBU R128 stats for hook master & Plan A master WAV
    hook_stats = measure_loudnorm(OUTPUT_WAV)
    bed_tmp = REPO_ROOT / "out/review_master_2026/_tmp_bed.wav"
    save_wav_stereo_16bit(bed_tmp, bed * db_to_lin(gain_db) / max(pre_peak / 0.85, 1.0))
    bed_stats = measure_loudnorm(bed_tmp)
    bed_tmp.unlink(missing_ok=True)

    plan_a_full = measure_loudnorm(PLAN_A_WAV)
    plan_a_intro = measure_loudnorm(PLAN_A_WAV, duration_sec=4.0)

    # Render final annotated contact sheet with locked cues
    survey = json.loads(SURVEY_CACHE_JSON.read_text(encoding="utf-8"))
    mad_arr = np.array(survey["mad"], dtype=np.float64)
    sheet_frames = [
        0, 24, 55, 88,
        112, 144, 153, 198,
        222, 224, 227, 259,
        275, 290, 301, 312,
        328, 376, 424, 432,
        473, 508, 538, 585,
    ]
    cue_by_frame = {c.frame: c for c in LOCKED_CUES}
    labels = {}
    for fno in sheet_frames:
        c = cue_by_frame.get(fno)
        if c:
            short_desc = c.sfx_desc[:28]
            labels[fno] = f"f{fno:03d} ({frame_to_sec(fno):.2f}s) | {short_desc}"
        elif fno == 224:
            labels[fno] = f"f224 (7.47s) | Spark peak (slip burst)"
        else:
            labels[fno] = f"f{fno:03d} ({frame_to_sec(fno):.2f}s) | MAD={mad_arr[fno]:.1f}"

    render_contact_sheet(
        sheet_frames,
        labels=labels,
        mad_arr=mad_arr,
        out_path=CONTACT_SHEET_PNG,
        cols=4,
        title="LOCKED HOOK AUDIO CUE SHEET — 597f @ 30fps (Green=Audio Cue, Red=Cut, Gold=Overlap f585-596)",
        phase_markers=[55, 153, 259, 328, 432, 538, 585],
        cue_frames=[c.frame for c in LOCKED_CUES],
    )

    # Write cue map markdown report
    lines = [
        "# Hook Arm Audio & SFX Cue Map",
        "",
        f"- **Hook Video**: `{HOOK_VIDEO.relative_to(REPO_ROOT)}` (`597f @ 30fps`, `19.900s`)",
        f"- **Output Audio**: `{OUTPUT_WAV.relative_to(REPO_ROOT)}` (`48000 Hz`, stereo, 16-bit PCM, `{TOTAL_SAMPLES}` samples / `19.900s`)",
        f"- **Overlap Bridge**: `f585..f596` (`12f` `IrisHairlineSnapBridge` crossfading into `Showreel2026Master` `audioFadeInFrames=12`)",
        "",
        "## EBU R128 Loudness Comparison",
        "",
        "| Track | Integrated (LUFS) | True Peak (dBTP) | LRA (LU) | Role |",
        "|---|---:|---:|---:|---|",
        f"| `hook_arm_sfx_master.wav` (Layer 1 bed only) | `{bed_stats.get('input_i', 'n/a')}` | `{bed_stats.get('input_tp', 'n/a')}` | `{bed_stats.get('input_lra', 'n/a')}` | Quiet lab room tone bed (`f0..f585`) |",
        f"| `hook_arm_sfx_master.wav` (Full 4-layer mix) | `{hook_stats.get('input_i', 'n/a')}` | `{hook_stats.get('input_tp', 'n/a')}` | `{hook_stats.get('input_lra', 'n/a')}` | Full hook SFX master (`f0..f596`) |",
        f"| `showreel_2026_plan_a_master_audio.wav` (First 4s) | `{plan_a_intro.get('input_i', 'n/a')}` | `{plan_a_intro.get('input_tp', 'n/a')}` | `{plan_a_intro.get('input_lra', 'n/a')}` | Beat 1 intro handoff |",
        f"| `showreel_2026_plan_a_master_audio.wav` (Full 59.57s) | `{plan_a_full.get('input_i', 'n/a')}` | `{plan_a_full.get('input_tp', 'n/a')}` | `{plan_a_full.get('input_lra', 'n/a')}` | Master showreel target |",
        "",
        "## Frame-Locked SFX Cue Table",
        "",
        "| Frames | Time (s) | Phase | Visual Event | Layer | SFX Design | Pan |",
        "|---|---|---|---|---|---|---:|",
    ]
    for c in LOCKED_CUES:
        t0, t1 = frame_to_sec(c.frame), frame_to_sec(c.end_frame)
        lines.append(
            f"| `f{c.frame:03d}–f{c.end_frame:03d}` | `{t0:.2f}–{t1:.2f}s` | {c.phase} | {c.visual_event} | {c.sfx_layer} | {c.sfx_desc} | `{c.pan:+.2f}` |"
        )
    lines += [
        "",
        "## Contact Sheet",
        "",
        f"- Annotated cue sheet: `{CONTACT_SHEET_PNG.relative_to(REPO_ROOT)}`",
        "",
    ]
    CUE_MAP_MD.parent.mkdir(parents=True, exist_ok=True)
    CUE_MAP_MD.write_text("\n".join(lines), encoding="utf-8")

    print(f"[build] wrote {OUTPUT_WAV} ({TOTAL_SAMPLES} samples @ {SR}Hz stereo)")
    print(f"[build] hook loudness: I={hook_stats.get('input_i')} LUFS, TP={hook_stats.get('input_tp')} dBTP, LRA={hook_stats.get('input_lra')} LU")
    print(f"[build] bed  loudness: I={bed_stats.get('input_i')} LUFS")
    print(f"[build] planA intro:   I={plan_a_intro.get('input_i')} LUFS | full: I={plan_a_full.get('input_i')} LUFS")
    print(f"[build] wrote {CUE_MAP_MD} and updated {CONTACT_SHEET_PNG}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--survey", action="store_true", help="Run motion energy survey + contact sheet")
    parser.add_argument("--build", action="store_true", help="Build hook_arm_sfx_master.wav + cue map")
    parser.add_argument("--all", action="store_true", help="Run survey and build")
    args = parser.parse_args()

    if not (args.survey or args.build or args.all):
        args.all = True

    if args.survey or args.all:
        survey_hook_video()

    if args.build or args.all:
        build_hook_master_wav()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
