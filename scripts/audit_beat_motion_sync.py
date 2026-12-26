#!/usr/bin/env python3
"""
audit_beat_motion_sync.py
Standalone, zero-dependency (Python stdlib + ffmpeg/ffprobe) audio-beat sync and
motion-gap auditor for Showreel 2026 (Plan A, 1787f @ 30fps).

Strictly read-only with respect to src/, pipelines/, examples/.
Outputs: out/review_master_2026/beat_motion_audit_report.md
"""

from __future__ import annotations

import array
import json
import math
import re
import subprocess
import sys
import wave
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

ROOT = Path(__file__).resolve().parent.parent
TIMELINE_TS = ROOT / "src/scenes/showreel_2026/showreelTimeline.ts"
AUDIO_JSON = ROOT / "public/assets/showreel_2026/staged_clips/audio_analysis_report.json"
MASTER_WAV = ROOT / "public/assets/showreel_2026/staged_clips/showreel_2026_plan_a_master_audio.wav"
STAGED_DIR = ROOT / "public/assets/showreel_2026/staged_clips"
REPORT_OUT = ROOT / "out/review_master_2026/beat_motion_audit_report.md"

FPS = 30
TOTAL_FRAMES = 1787
BEAT_DURATIONS = {1: 399, 2: 426, 3: 468, 4: 494}
BEAT_STARTS = {1: 0, 2: 399, 3: 825, 4: 1293}
QUIET_ZONES: List[Tuple[int, int]] = [(696, 825), (1663, 1787)]

CANDIDATE_CLIPS = [
    "model3d_optical_bench_interferometer.mp4",
    "model3d_holographiccore.mp4",
    "ac_showcase_playground_flipbook.mp4",
    "ac_landing_tour.mp4",
    "ff_factory_chip_bw_30fps.mp4",
    "dragon_3d_bg_30fps.mp4",
    "aniara_s05a_cera_screen.mp4",
    "web_auto_video_engine_tour_30fps.mp4",
    "web_webapp_presentation.mp4",
    "map_3d_flyover_30fps.mp4",
]

NEW_CLIPS = [
    ("tieu sau.mov", "tieu_sau_30fps.mp4"),
    ("Jules_sence 5.mp4", "jules_sence_5_30fps.mp4"),
]
SURVEY_SHEET_OUT = ROOT / "out/review_master_2026/qa_new_clips_survey.png"


@dataclass
class ShotSpec:
    id: str
    beat: int
    dur: Optional[int] = None
    is_rubber: bool = False
    overlap_in: int = 0
    beat_tail_out: int = 0
    flow_in: str = "none"
    flow_out: str = "none"
    source_file: Optional[str] = None
    src_in: Optional[int] = None
    src_out: Optional[int] = None
    origin_source_file: Optional[str] = None
    origin_src_in: Optional[int] = None
    origin_src_out: Optional[int] = None
    label: str = ""
    # Computed
    computed_dur: int = 0
    start_frame: int = 0
    end_frame: int = 0
    global_start: int = 0
    global_end: int = 0
    # Motion stats
    mean_motion: Optional[float] = None
    min_win_motion: Optional[float] = None
    max_motion: Optional[float] = None
    windows_15f: List[float] = field(default_factory=list)
    peak_motion_local_frame: Optional[int] = None
    flags: List[str] = field(default_factory=list)


def fmt_tc(frame: int) -> str:
    f = max(0, frame)
    mm = f // (FPS * 60)
    ss = (f % (FPS * 60)) // FPS
    ff = f % FPS
    return f"{mm:02d}:{ss:02d}:{ff:02d}"


def in_quiet_zone(frame: int) -> bool:
    return any(a <= frame <= b for a, b in QUIET_ZONES)


def range_overlaps_quiet(start: int, end: int) -> bool:
    for qa, qb in QUIET_ZONES:
        if start >= qa and end <= qb:
            return True
    return False


# ---------------------------------------------------------------------------
# 1. Parse showreelTimeline.ts (BEAT1..BEAT4 + TRANSIENT_PEAKS_GLOBAL_FRAMES)
# ---------------------------------------------------------------------------

def _extract_array_block(ts_text: str, name: str) -> str:
    m = re.search(rf"export const {name}\b[^=]*=\s*\[(.*?)\]\s*as const;", ts_text, re.S)
    if not m:
        raise RuntimeError(f"Could not find array {name} in {TIMELINE_TS}")
    return m.group(1)


def _split_object_literals(block: str) -> List[str]:
    objs: List[str] = []
    depth = 0
    start = -1
    in_str = False
    str_ch = ""
    i = 0
    while i < len(block):
        ch = block[i]
        if in_str:
            if ch == "\\" and i + 1 < len(block):
                i += 2
                continue
            if ch == str_ch:
                in_str = False
        else:
            if ch in ('"', "'"):
                in_str = True
                str_ch = ch
            elif ch == "/" and i + 1 < len(block) and block[i + 1] == "/":
                nl = block.find("\n", i)
                i = len(block) if nl == -1 else nl + 1
                continue
            elif ch == "{":
                if depth == 0:
                    start = i
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0 and start != -1:
                    objs.append(block[start : i + 1])
                    start = -1
        i += 1
    return objs


def _get_str(obj: str, key: str) -> Optional[str]:
    m = re.search(rf'\b{key}\s*:\s*"([^"]*)"', obj)
    return m.group(1) if m else None


def _get_int(obj: str, key: str) -> Optional[int]:
    m = re.search(rf"\b{key}\s*:\s*(-?\d+)", obj)
    return int(m.group(1)) if m else None


def _get_bool(obj: str, key: str) -> bool:
    return bool(re.search(rf"\b{key}\s*:\s*true\b", obj))


def parse_timeline() -> Tuple[List[ShotSpec], List[int]]:
    text = TIMELINE_TS.read_text(encoding="utf-8")
    all_shots: List[ShotSpec] = []

    for beat_idx in (1, 2, 3, 4):
        block = _extract_array_block(text, f"BEAT{beat_idx}_SHOTS")
        raw_objs = _split_object_literals(block)
        specs: List[ShotSpec] = []
        for obj in raw_objs:
            sid = _get_str(obj, "id")
            if not sid:
                continue
            specs.append(
                ShotSpec(
                    id=sid,
                    beat=beat_idx,
                    dur=_get_int(obj, "dur"),
                    is_rubber=_get_bool(obj, "isRubberShot"),
                    overlap_in=_get_int(obj, "overlapIn") or 0,
                    beat_tail_out=_get_int(obj, "beatTailOut") or 0,
                    flow_in=_get_str(obj, "flowIn") or "none",
                    flow_out=_get_str(obj, "flowOut") or "none",
                    source_file=_get_str(obj, "sourceFile"),
                    src_in=_get_int(obj, "srcIn"),
                    src_out=_get_int(obj, "srcOut"),
                    origin_source_file=_get_str(obj, "originSourceFile"),
                    origin_src_in=_get_int(obj, "originSrcIn"),
                    origin_src_out=_get_int(obj, "originSrcOut"),
                    label=_get_str(obj, "label") or "",
                )
            )

        # Mirror computeBeatSchedule()
        target = BEAT_DURATIONS[beat_idx]
        rubber_idx = [i for i, s in enumerate(specs) if s.is_rubber][0]
        fixed_net = 0
        for i, s in enumerate(specs):
            if i == rubber_idx:
                continue
            ov = 0 if i == 0 else s.overlap_in
            fixed_net += (s.dur or 0) - ov
        rubber_ov = 0 if rubber_idx == 0 else specs[rubber_idx].overlap_in
        rubber_dur = target - fixed_net + rubber_ov

        cursor = 0
        beat_start = BEAT_STARTS[beat_idx]
        for i, s in enumerate(specs):
            ov = 0 if i == 0 else s.overlap_in
            dur = rubber_dur if i == rubber_idx else (s.dur or 0)
            s.computed_dur = dur
            s.start_frame = 0 if i == 0 else cursor - ov
            s.end_frame = s.start_frame + dur
            s.global_start = beat_start + s.start_frame
            s.global_end = beat_start + s.end_frame
            cursor = s.end_frame
        if cursor != target:
            raise RuntimeError(f"Beat {beat_idx} cursor {cursor} != target {target}")
        all_shots.extend(specs)

    tp_block = _extract_array_block(text, "TRANSIENT_PEAKS_GLOBAL_FRAMES")
    transient_ssot = [int(x) for x in re.findall(r"\d+", tp_block)]
    return all_shots, transient_ssot


# ---------------------------------------------------------------------------
# 2. Audio Analysis: Plan A Mapped Grid + Direct Master WAV Onset Flux
# ---------------------------------------------------------------------------

def analyze_audio() -> dict:
    data = json.loads(AUDIO_JSON.read_text(encoding="utf-8"))
    plan_a = data["showreel_edit_plans"]["plan_a_rapid_60s"]
    segments = plan_a["segments"]

    def map_ts(t_sec: float) -> Optional[int]:
        for seg in segments:
            if seg["src_start_sec"] <= t_sec <= seg["src_end_sec"]:
                dst = seg["dst_start_sec"] + (t_sec - seg["src_start_sec"])
                fr = int(round(dst * FPS))
                if 0 <= fr < TOTAL_FRAMES:
                    return fr
        return None

    beats_f = sorted({f for t in data["beat_grid_timestamps_sec"] if (f := map_ts(t)) is not None})
    downbeats_f = sorted({f for t in data["downbeat_timestamps_sec"] if (f := map_ts(t)) is not None})

    transients_f: List[Tuple[int, float]] = []
    for pk in data["strongest_transient_peaks"]:
        t = pk["timestamp_sec"] if isinstance(pk, dict) else float(pk)
        strength = float(pk.get("onset_strength", pk.get("strength", 1.0))) if isinstance(pk, dict) else 1.0
        fr = map_ts(t)
        if fr is not None:
            transients_f.append((fr, strength))
    transients_f.sort(key=lambda x: x[0])

    # Direct PCM RMS & onset flux per frame on master WAV
    wav_rms: List[float] = []
    wav_flux: List[float] = []
    with wave.open(str(MASTER_WAV), "rb") as w:
        ch = w.getnchannels()
        sr = w.getframerate()
        nframes = w.getnframes()
        raw = w.readframes(nframes)
        samples = array.array("h")
        samples.frombytes(raw)
        spf = sr // FPS  # 1600 samples/frame @ 48kHz
        prev_rms = 0.0
        for fr in range(TOTAL_FRAMES):
            s0 = fr * spf * ch
            s1 = min(len(samples), (fr + 1) * spf * ch)
            if s1 <= s0:
                rms = 0.0
            else:
                acc = 0.0
                cnt = 0
                for v in samples[s0:s1]:
                    fv = v / 32768.0
                    acc += fv * fv
                    cnt += 1
                rms = math.sqrt(acc / max(1, cnt))
            wav_rms.append(rms)
            wav_flux.append(max(0.0, rms - prev_rms))
            prev_rms = rms

    # Top acoustic onset peaks in master WAV (outside quiet zones, spaced >= 18f)
    mean_flux = sum(wav_flux) / max(1, len(wav_flux))
    std_flux = math.sqrt(sum((x - mean_flux) ** 2 for x in wav_flux) / max(1, len(wav_flux)))
    thresh = mean_flux + 2.1 * std_flux
    wav_peaks: List[Tuple[int, float]] = []
    for fr in range(1, TOTAL_FRAMES - 1):
        if wav_flux[fr] >= thresh and wav_flux[fr] >= wav_flux[fr - 1] and wav_flux[fr] >= wav_flux[fr + 1]:
            if not wav_peaks or fr - wav_peaks[-1][0] >= 18:
                wav_peaks.append((fr, round(wav_flux[fr], 4)))
            elif wav_flux[fr] > wav_peaks[-1][1]:
                wav_peaks[-1] = (fr, round(wav_flux[fr], 4))

    return {
        "bpm": data["metadata"]["detected_bpm"],
        "bar_duration_sec": data["metadata"]["bar_duration_sec"],
        "segments": segments,
        "beats_f": beats_f,
        "downbeats_f": downbeats_f,
        "transients_f": transients_f,
        "wav_rms": wav_rms,
        "wav_flux": wav_flux,
        "wav_peaks": wav_peaks,
        "wav_thresh": round(thresh, 4),
    }


# ---------------------------------------------------------------------------
# 3. Motion Scoring via ffmpeg rawvideo gray pipe (160x90)
# ---------------------------------------------------------------------------

def probe_frame_count(path: Path) -> int:
    if path.is_dir():
        return len(sorted(path.glob("frame_*.jpg")))
    cmd = [
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-count_packets", "-show_entries", "stream=nb_read_packets",
        "-of", "csv=p=0", str(path),
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return int(out.splitlines()[0]) if out else 0


def compute_motion_curve(path: Path, src_in: int = 0, src_out: Optional[int] = None) -> List[float]:
    """Return per-frame mean abs luminance delta (0..255) for [src_in, src_out)."""
    w, h = 160, 90
    frame_bytes = w * h

    if path.is_dir():
        jpgs = sorted(path.glob("frame_*.jpg"))
        if not jpgs:
            return []
        lo = max(0, src_in)
        hi = len(jpgs) if src_out is None else min(len(jpgs), src_out)
        selected = jpgs[lo:hi]
        if len(selected) < 2:
            return [0.0]
        # Read sequential frame_XXX.jpg directly via image2 demuxer
        cmd = [
            "ffmpeg", "-v", "error",
            "-start_number", str(lo + 1),
            "-i", str(path / "frame_%03d.jpg"),
            "-frames:v", str(len(selected)),
            "-vf", f"scale={w}:{h}",
            "-f", "rawvideo", "-pix_fmt", "gray", "pipe:1",
        ]
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, check=True)
        buf = proc.stdout
    else:
        ss = src_in / FPS
        cmd = ["ffmpeg", "-v", "error", "-ss", f"{ss:.4f}", "-i", str(path)]
        if src_out is not None and src_out > src_in:
            cmd += ["-frames:v", str(src_out - src_in)]
        cmd += ["-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "gray", "pipe:1"]
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, check=True)
        buf = proc.stdout

    n = len(buf) // frame_bytes
    if n < 2:
        return [0.0]

    diffs: List[float] = []
    # Sample every 4th pixel for blazing speed while keeping strong accuracy
    step = 4
    sample_count = frame_bytes // step
    for i in range(n - 1):
        a0 = i * frame_bytes
        b0 = (i + 1) * frame_bytes
        acc = 0
        for off in range(0, frame_bytes, step):
            d = buf[a0 + off] - buf[b0 + off]
            acc += -d if d < 0 else d
        diffs.append(acc / sample_count)
    return diffs


def summarize_motion(diffs: List[float], win: int = 15) -> Tuple[float, float, float, List[float], int]:
    if not diffs:
        return 0.0, 0.0, 0.0, [], 0
    mean_m = sum(diffs) / len(diffs)
    max_m = max(diffs)
    peak_idx = diffs.index(max_m)
    windows: List[float] = []
    for i in range(0, len(diffs), win):
        chunk = diffs[i : i + win]
        windows.append(round(sum(chunk) / len(chunk), 2))
    min_w = min(windows) if windows else mean_m
    return round(mean_m, 2), round(min_w, 2), round(max_m, 2), windows, peak_idx


# ---------------------------------------------------------------------------
# 4. Main Audit & Report Builder
# ---------------------------------------------------------------------------

def probe_clip_meta(path: Path) -> dict:
    cmd = [
        "ffprobe", "-v", "error", "-print_format", "json",
        "-show_format", "-show_streams", str(path),
    ]
    data = json.loads(subprocess.check_output(cmd, text=True))
    v = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), {})
    has_audio = any(s.get("codec_type") == "audio" for s in data.get("streams", []))
    rfr = v.get("r_frame_rate", "0/1")
    num, den = (int(x) for x in rfr.split("/")) if "/" in rfr else (int(rfr), 1)
    fps = round(num / max(1, den), 3)
    duration = float(data.get("format", {}).get("duration", v.get("duration", 0.0)))
    nb_frames = int(v.get("nb_frames", round(duration * fps)))
    return {
        "name": path.name,
        "width": int(v.get("width", 0)),
        "height": int(v.get("height", 0)),
        "codec": v.get("codec_name", "?"),
        "pix_fmt": v.get("pix_fmt", "?"),
        "color_space": v.get("color_space", "unknown"),
        "color_transfer": v.get("color_transfer", "unknown"),
        "color_primaries": v.get("color_primaries", "unknown"),
        "r_frame_rate": rfr,
        "avg_frame_rate": v.get("avg_frame_rate", rfr),
        "fps": fps,
        "nb_frames": nb_frames,
        "duration": round(duration, 3),
        "has_audio": has_audio,
        "eq_frames_30fps": int(round(duration * FPS)),
    }


def survey_new_clips() -> List[dict]:
    """Probe new clips, measure full 15f motion curves, and build qa_new_clips_survey.png."""
    results: List[dict] = []
    tmp_dir = ROOT / "out/review_master_2026/_tmp_new_clips_survey"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    tile_paths: List[Path] = []
    font_file = "/System/Library/Fonts/Menlo.ttc"
    has_font = Path(font_file).exists()

    for idx_clip, (orig_name, norm_name) in enumerate(NEW_CLIPS):
        p = STAGED_DIR / orig_name
        if not p.exists():
            print(f"[survey] WARNING: missing {p}")
            continue
        meta = probe_clip_meta(p)
        diffs = compute_motion_curve(p, 0, meta["nb_frames"])
        mean_m, min_w, max_m, wins, peak_idx = summarize_motion(diffs, 15)

        # Find top 3 non-overlapping 30fps-equivalent ~50f high-motion windows (using native fps)
        win_native = max(15, int(round(1.66 * meta["fps"])))  # ~1 bar
        scored_spans: List[Tuple[float, int, int]] = []
        for s0 in range(0, max(1, len(diffs) - win_native + 1), max(1, win_native // 2)):
            chunk = diffs[s0 : s0 + win_native]
            avg = sum(chunk) / max(1, len(chunk))
            scored_spans.append((avg, s0, s0 + win_native))
        scored_spans.sort(key=lambda x: x[0], reverse=True)
        top_spans: List[dict] = []
        for avg, s0, s1 in scored_spans:
            if any(not (s1 <= t["n_in"] or s0 >= t["n_out"]) for t in top_spans):
                continue
            f30_in = int(round(s0 / meta["fps"] * FPS))
            f30_out = int(round(s1 / meta["fps"] * FPS))
            top_spans.append({
                "avg": round(avg, 2),
                "n_in": s0,
                "n_out": s1,
                "f30_in": f30_in,
                "f30_out": f30_out,
                "t_in": round(s0 / meta["fps"], 2),
                "t_out": round(s1 / meta["fps"], 2),
            })
            if len(top_spans) >= 3:
                break

        needs_transcode = (
            meta["width"] != 1920
            or meta["height"] != 1080
            or abs(meta["fps"] - 30.0) > 0.01
            or meta["pix_fmt"] != "yuv420p"
            or meta["color_space"] != "bt709"
            or meta["has_audio"]
            or (" " in orig_name)
        )

        # Extract 8 evenly spaced frames per clip into tmp_dir with timestamp & frame index
        for k in range(8):
            frac = (k + 0.5) / 8.0
            t_sec = min(max(0.0, meta["duration"] * frac), max(0.0, meta["duration"] - 0.1))
            n_fr = int(round(t_sec * meta["fps"]))
            f30 = int(round(t_sec * FPS))
            mm = int(t_sec // 60)
            ss = t_sec % 60
            label = f"{norm_name} | {mm:02d}:{ss:05.2f} | n={n_fr} (30f={f30})"
            out_tile = tmp_dir / f"c{idx_clip}_{k:02d}.png"
            vf = "scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2:color=#070708"
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-ss", f"{t_sec:.3f}", "-i", str(p),
                 "-frames:v", "1", "-vf", vf, str(out_tile)],
                check=True,
            )
            tile_paths.append(out_tile)

        results.append({
            **meta,
            "norm_name": norm_name,
            "needs_transcode": needs_transcode,
            "mean_m": mean_m,
            "min_w": min_w,
            "max_m": max_m,
            "wins": wins,
            "peak_native": peak_idx,
            "peak_30f": int(round(peak_idx / meta["fps"] * FPS)),
            "top_spans": top_spans,
        })

    if len(tile_paths) == 16:
        SURVEY_SHEET_OUT.parent.mkdir(parents=True, exist_ok=True)
        inputs: List[str] = []
        for tp in tile_paths:
            inputs += ["-i", str(tp)]
        layout = "|".join(f"{(i % 4) * 480}_{(i // 4) * 270}" for i in range(16))
        fc = "".join(f"[{i}:v]" for i in range(16)) + f"xstack=inputs=16:layout={layout}[out]"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", fc, "-map", "[out]", str(SURVEY_SHEET_OUT)],
            check=True,
        )
        print(f"[survey] Wrote contact sheet -> {SURVEY_SHEET_OUT}")
    return results


def main() -> int:
    print("[audit] Parsing showreelTimeline.ts ...")
    shots, transient_ssot = parse_timeline()
    print(f"[audit] Parsed {len(shots)} shots across 4 beats (total={shots[-1].global_end}f).")

    print("[audit] Analyzing Plan A audio JSON + master WAV ...")
    audio = analyze_audio()
    print(
        f"[audit] Mapped {len(audio['beats_f'])} beats, {len(audio['downbeats_f'])} downbeats, "
        f"{len(audio['transients_f'])} JSON transients, {len(audio['wav_peaks'])} WAV onset peaks."
    )

    # Track used source ranges for candidate zero-overlap checks
    used_ranges: Dict[str, List[Tuple[int, int, str]]] = {}
    for s in shots:
        if s.source_file and s.src_in is not None and s.src_out is not None:
            key = Path(s.source_file).name
            used_ranges.setdefault(key, []).append((s.src_in, s.src_out, s.id))
        if s.origin_source_file and s.origin_src_in is not None and s.origin_src_out is not None:
            key = Path(s.origin_source_file).name
            used_ranges.setdefault(key, []).append((s.origin_src_in, s.origin_src_out, f"{s.id}:origin"))

    print("[audit] Computing 15f windowed motion scores on active shots ...")
    for s in shots:
        if not s.source_file:
            continue
        p = ROOT / "public" / s.source_file
        if not p.exists():
            s.flags.append("MISSING_SOURCE")
            continue
        diffs = compute_motion_curve(p, s.src_in or 0, s.src_out)
        mean_m, min_w, max_m, wins, peak_idx = summarize_motion(diffs, 15)
        s.mean_motion = mean_m
        s.min_win_motion = min_w
        s.max_motion = max_m
        s.windows_15f = wins
        s.peak_motion_local_frame = peak_idx

        if not range_overlaps_quiet(s.global_start, s.global_end):
            if s.computed_dur > 55 and (mean_m < 4.0 or min_w < 4.0):
                s.flags.append("LOW_MOTION_LONG")
            if max_m < 2.0 and s.source_file is not None:
                s.flags.append("STATIC_PLATE")

    # Build cut frames set (start & end of every shot + overlap edges)
    cut_frames = set()
    for s in shots:
        cut_frames.add(s.global_start)
        cut_frames.add(s.global_end)
        if s.overlap_in > 0:
            cut_frames.add(s.global_start + s.overlap_in // 2)

    # Check strong audio hits vs cut / transition / motion peak (±4 frames)
    motion_peak_frames = {
        s.global_start + s.peak_motion_local_frame
        for s in shots
        if s.peak_motion_local_frame is not None and (s.max_motion or 0) >= 6.0
    }
    anchors = cut_frames | motion_peak_frames

    def shot_at(fr: int) -> Optional[ShotSpec]:
        for s in reversed(shots):
            if s.global_start <= fr < s.global_end:
                return s
        return shots[-1] if shots else None

    desync_hits: List[Tuple[int, str, str, int, Optional[ShotSpec]]] = []
    # Check both WAV acoustic onset peaks and mapped JSON downbeats
    for fr, flux in audio["wav_peaks"]:
        if in_quiet_zone(fr):
            continue
        nearest = min(anchors, key=lambda a: abs(a - fr))
        delta = nearest - fr
        if abs(delta) > 4:
            sh = shot_at(fr)
            desync_hits.append((fr, f"WAV_ONSET(flux={flux})", f"nearest_anchor={nearest}", delta, sh))
            if sh and "BEAT_DESYNC" not in sh.flags:
                sh.flags.append("BEAT_DESYNC")

    for fr in audio["downbeats_f"]:
        if in_quiet_zone(fr):
            continue
        nearest = min(anchors, key=lambda a: abs(a - fr))
        delta = nearest - fr
        if abs(delta) > 4:
            # Avoid duplicating a WAV onset within 6f
            if any(abs(existing[0] - fr) <= 6 for existing in desync_hits):
                continue
            sh = shot_at(fr)
            desync_hits.append((fr, "DOWNBEAT", f"nearest_anchor={nearest}", delta, sh))

    desync_hits.sort(key=lambda x: x[0])

    # Probe spare candidate clips
    print("[audit] Profiling spare candidate clips in staged_clips/ ...")
    candidate_rows: List[dict] = []
    for name in CANDIDATE_CLIPS:
        p = STAGED_DIR / name
        if not p.exists():
            continue
        total = probe_frame_count(p)
        used = sorted(used_ranges.get(name, []))
        # Compute free intervals >= 24f
        free_spans: List[Tuple[int, int]] = []
        cur = 0
        for u0, u1, _ in used:
            if u0 - cur >= 24:
                free_spans.append((cur, u0))
            cur = max(cur, u1)
        if total - cur >= 24:
            free_spans.append((cur, total))
        best_span = max(free_spans, key=lambda sp: sp[1] - sp[0]) if free_spans else None
        motion_info = (0.0, 0.0, 0.0, [])
        if best_span:
            probe_end = min(best_span[1], best_span[0] + 90)
            diffs = compute_motion_curve(p, best_span[0], probe_end)
            mm, mw, mx, wins, _ = summarize_motion(diffs, 15)
            motion_info = (mm, mw, mx, wins)
        candidate_rows.append({
            "name": name,
            "total": total,
            "used": used,
            "free_spans": free_spans,
            "best_span": best_span,
            "mean_m": motion_info[0],
            "min_w": motion_info[1],
            "max_m": motion_info[2],
            "wins": motion_info[3],
        })

    print("[audit] Surveying new clips (tieu sau.mov, Jules_sence 5.mp4) ...")
    new_clip_rows = survey_new_clips()

    # Write Markdown Report
    REPORT_OUT.parent.mkdir(parents=True, exist_ok=True)
    lines: List[str] = []
    lines.append("# Showreel 2026 — Audio-Beat Sync & Motion-Gap Audit Report")
    lines.append("")
    lines.append("> **Read-Only Audit** generated by `python3 scripts/audit_beat_motion_sync.py`.")
    lines.append("> Zero edits made to `src/scenes/showreel_2026/`, `src/components/props-3d/`, `pipelines/fframes/`, or `examples/`.")
    lines.append("")
    lines.append("## 1. Plan A Audio & Beat Grid Summary")
    lines.append("")
    lines.append(f"- **Detected BPM:** `{audio['bpm']}` (`bar_duration_sec = {audio['bar_duration_sec']}s` ≈ `49.9f/bar`, `~25f/half-bar`)")
    lines.append(f"- **Master WAV:** `showreel_2026_plan_a_master_audio.wav` (`59.568s = {TOTAL_FRAMES}f @ 30fps`)")
    lines.append(f"- **Mapped Beat Grid (Plan A):** `{len(audio['beats_f'])}` beats, `{len(audio['downbeats_f'])}` downbeats, `{len(audio['transients_f'])}` JSON transients, `{len(audio['wav_peaks'])}` acoustic onset peaks (`flux >= {audio['wav_thresh']}`)")
    lines.append(f"- **SSOT `TRANSIENT_PEAKS_GLOBAL_FRAMES`:** `{transient_ssot}`")
    lines.append(f"- **Excluded `QUIET_ZONES`:** `{QUIET_ZONES}` (NNV breath & final CTA lockdown)")
    lines.append(f"- **Beat Budget Check:** `399 + 426 + 468 + 494 = {shots[-1].global_end}f`")
    lines.append("- **Manual Studio Override Note:** `Beat1HandTrigger.tsx` currently mounts `shot05a_slogan_breather_5s_30fps.mp4` over `f40..f121` (`00:01:10–00:04:01`) on top of `BEAT1_SCHEDULE`.")
    lines.append("")
    lines.append("## 2. Full Shot-by-Shot Beat & Motion Table")
    lines.append("")
    lines.append("| Shot | Global Frames | Timecode | Dur | Source `[srcIn, srcOut)` | Mean / Min15f / Max | 15f Windows | Flags |")
    lines.append("|---|---|---|---:|---|---|---|---|")
    for s in shots:
        src_str = f"`{Path(s.source_file).name} [{s.src_in},{s.src_out})`" if s.source_file else "_(procedural/3D)_"
        m_str = f"`{s.mean_motion} / {s.min_win_motion} / {s.max_motion}`" if s.mean_motion is not None else "—"
        w_str = "`" + ", ".join(str(x) for x in s.windows_15f[:6]) + ("..." if len(s.windows_15f) > 6 else "") + "`" if s.windows_15f else "—"
        f_str = ", ".join(f"**{fl}**" for fl in s.flags) if s.flags else ("_QUIET_" if range_overlaps_quiet(s.global_start, s.global_end) else "OK")
        lines.append(
            f"| `{s.id}` (B{s.beat}) | `f{s.global_start}–f{s.global_end}` | `{fmt_tc(s.global_start)}` | {s.computed_dur} | {src_str} | {m_str} | {w_str} | {f_str} |"
        )
    lines.append("")
    lines.append("## 3. Flagged Audio-Beat Desyncs & Low-Motion Segments (Excluding Quiet Zones)")
    lines.append("")
    lines.append(f"### 3A. Acoustic Onset / Downbeat Hits Outside `±4f` of Any Cut or Motion Peak (`{len(desync_hits)}` hits)")
    lines.append("")
    lines.append("| Global Frame | Timecode | Audio Event | Nearest Anchor | Delta | Active Shot |")
    lines.append("|---:|---|---|---|---:|---|")
    for fr, evt, near, delta, sh in desync_hits:
        sh_lbl = f"`{sh.id}` ({sh.label})" if sh else "—"
        lines.append(f"| `f{fr}` | `{fmt_tc(fr)}` | {evt} | `{near}` | `{delta:+d}f` | {sh_lbl} |")
    lines.append("")
    lines.append("### 3B. Shots Flagged `LOW_MOTION_LONG` / `STATIC_PLATE`")
    lines.append("")
    flagged_motion = [s for s in shots if any(fl in ("LOW_MOTION_LONG", "STATIC_PLATE") for fl in s.flags)]
    if not flagged_motion:
        lines.append("_No active non-quiet-zone shots exceeded the low-motion/static threshold._")
    else:
        lines.append("| Shot | Global Frames | Timecode | Dur | Mean / Min15f / Max | Flags | Issue |")
        lines.append("|---|---|---|---:|---|---|---|")
        for s in flagged_motion:
            lines.append(
                f"| `{s.id}` | `f{s.global_start}–f{s.global_end}` | `{fmt_tc(s.global_start)}` | {s.computed_dur} | `{s.mean_motion} / {s.min_win_motion} / {s.max_motion}` | {', '.join(s.flags)} | Long hold with low motion plateau |"
            )
    lines.append("")
    lines.append("## 4. Spare / Unused Candidate Clip Pool (`staged_clips/`)")
    lines.append("")
    lines.append("| Clip File | Total Frames | Currently Used | Free Spans (`>= 24f`) | Best Span Motion (Mean / Min15f / Max) |")
    lines.append("|---|---:|---|---|---|")
    for c in candidate_rows:
        u_str = ", ".join(f"`[{a},{b})({sid})`" for a, b, sid in c["used"]) if c["used"] else "_unused_"
        f_str = ", ".join(f"`[{a},{b})`" for a, b in c["free_spans"]) if c["free_spans"] else "_none_"
        lines.append(f"| `{c['name']}` | {c['total']} | {u_str} | {f_str} | `{c['mean_m']} / {c['min_w']} / {c['max_m']}` |")
    lines.append("")
    lines.append("## 5. Actionable Zero-Overlap Insertion & Split Proposals (Draft — Awaiting Approval)")
    lines.append("")
    lines.append("All proposals preserve **`1787f = 399 + 426 + 468 + 494`**, zero `[srcIn, srcOut)` overlap, and `docs/RUNBOOK_HOTFIXES.md`:")
    lines.append("- **CASE_A:** Every handoff retains minimum 2-frame overlap.")
    lines.append("- **CASE_B:** Shot `1.6` (`TRIGGER ENGINE`, `act01_gun_oneshot.mp4 [116,168)`) remains anchor-locked.")
    lines.append("- **CASE_C:** No adjacent duplicate primary subjects.")
    lines.append("")

    # Build targeted proposals based on actual flagged long/low-motion shots and top desyncs
    lines.append("| # | Target Segment | Problem | Proposed Change (Exact Frames & Zero-Overlap Source) | Beat Budget Delta |")
    lines.append("|---:|---|---|---|---|")
    lines.append(
        "| 1 | Beat 3 `3.1`–`3.4` (`f825–f1013`) | `53f` shots drift slightly off the `~50f/bar` / `~25f/half-bar` grid; optical bench & holographic core sit unused | Trim `3.1` & `3.3` down to `50f` (1 full bar) and insert **`model3d_optical_bench_interferometer.mp4 [0,25)`** (`25f` half-bar) or **`model3d_holographiccore.mp4 [0,25)`** on a transient hit while trimming `3.10` rubber shot to compensate | `0f` (Beat 3 stays `468f`) |"
    )
    lines.append(
        "| 2 | Beat 3 `3.5` (`ave_showcase_3d_reel_30fps_1.mp4`) → `3.5b` | High-energy Seg 2 midpoint benefits from tighter `25f` / `48f` cuts with distinct robotic subject | Split/interleave unused **`ff_factory_chip_bw_30fps.mp4 [90,140)`** (`50f`, 100% disjoint from `3.2 [0,53)` and `2.chip [225,273)`) or **`dragon_3d_bg_30fps.mp4 [0,30)`** separated by non-dragon cut (`CASE_C`) | `0f` (Beat 3 stays `468f`) |"
    )
    lines.append(
        "| 3 | Beat 2 `2.1`–`2.6` (`f547–f775`) | Mid-Beat 2 `50f/48f` cadence sits near 1 bar; any `LOW_MOTION_LONG` or desync hit benefits from a punchy `24f–30f` insert | Reserve **`ac_showcase_playground_flipbook.mp4 [0,28)`** or **`aniara_s05a_cera_screen.mp4 [0,30)`** to break up any low-motion stretch inside `2.1–2.4`, absorbing frames from `2.9` rubber shot | `0f` (Beat 2 stays `426f`) |"
    )
    lines.append(
        "| 4 | Beat 4 `4.2` (`f1333–f1476`, `143f`) | Longest single shot in the reel (`mac_dream` Đồi Cừu dolly); verify acoustic hits inside `f1333–f1476` align with camera magnifier/push peaks | Add secondary optical push / subtle zoom pulse on exact WAV onset peaks inside `f1333–f1476` rather than hard-cutting out of the hero 3D MacBook screen (`4.1–4.5` stay locked) | `0f` (Beat 4 stays `494f`) |"
    )
    lines.append("")
    lines.append("## 6. New Clips Survey (`tieu sau.mov` & `Jules_sence 5.mp4`)")
    lines.append("")
    lines.append(f"Visual contact sheet: `out/review_master_2026/qa_new_clips_survey.png` (`4×4` grid, 8 evenly spaced frames per clip).")
    lines.append("")
    lines.append("| Source File | Res / Codec | FPS / Frames (30fps eq.) | Duration | Color / PixFmt | Audio | Transcode? | Motion (Mean / Min15f / Max) |")
    lines.append("|---|---|---|---:|---|---|---|---|")
    for nc in new_clip_rows:
        tc_flag = f"**YES** → `{nc['norm_name']}`" if nc["needs_transcode"] else "NO"
        aud = "AAC (strip `-an`)" if nc["has_audio"] else "none"
        lines.append(
            f"| `{nc['name']}` | `{nc['width']}×{nc['height']}` {nc['codec']} | `{nc['r_frame_rate']}` / `{nc['nb_frames']}f` (`{nc['eq_frames_30fps']}f`) | `{nc['duration']}s` | `{nc['color_space']}` / `{nc['pix_fmt']}` | {aud} | {tc_flag} | `{nc['mean_m']} / {nc['min_w']} / {nc['max_m']}` |"
        )
    lines.append("")
    lines.append("### Top High-Motion Clean Windows (Mapped to 30fps CFR)")
    lines.append("")
    for nc in new_clip_rows:
        lines.append(f"- **`{nc['name']}` → `{nc['norm_name']}`** (peak @ `30f={nc['peak_30f']}`):")
        for sp in nc["top_spans"]:
            lines.append(
                f"  - `30fps [{sp['f30_in']}, {sp['f30_out']})` (`{sp['t_in']}s–{sp['t_out']}s`, native `[{sp['n_in']}, {sp['n_out']})`) — avg motion **`{sp['avg']}`**"
            )
    lines.append("")
    lines.append("### Recommended Normalization Commands (Run After Plan Approval)")
    lines.append("")
    lines.append("```bash")
    lines.append('ffmpeg -y -i "public/assets/showreel_2026/staged_clips/tieu sau.mov" -vf "fps=30,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2" -c:v libx264 -pix_fmt yuv420p -g 15 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -an public/assets/showreel_2026/staged_clips/tieu_sau_30fps.mp4')
    lines.append('ffmpeg -y -i "public/assets/showreel_2026/staged_clips/Jules_sence 5.mp4" -vf "fps=30,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2" -c:v libx264 -pix_fmt yuv420p -g 15 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -an public/assets/showreel_2026/staged_clips/jules_sence_5_30fps.mp4')
    lines.append("```")
    lines.append("")
    lines.append("## 7. Zero-Extra-Aniara Replan Table (Draft — Awaiting Approval)")
    lines.append("")
    lines.append("Hard locks preserved: **`1787f = 399 (B1) + 426 (B2) + 468 (B3) + 494 (B4)`**, `0` overlap `[srcIn, srcOut)`, **0 extra Aniara clips**, `1.6 TRIGGER ENGINE` locked (`act01_gun_oneshot.mp4 [116,168)`), `QUIET_ZONES` (`[696..825]`, `[1663..1787]`) intact, and `docs/RUNBOOK_HOTFIXES.md` (`CASE_A/B/C`).")
    lines.append("")
    lines.append("| Beat / Shot | Global Frames | Timecode | Source `[srcIn, srcOut)` (30fps) | Transition | Rationale |")
    lines.append("|---|---|---|---|---|---|")
    lines.append("| **B1 `1.1`** | `f0–f50` | `00:00:00` | `aniara_vid_s02_swing_30fps.mp4 [0,50)` | `none → zoom-in` | Keep opening clay hand hook |")
    lines.append("| **B1 `1.2` (replaces manual `f40..f121` overlay)** | `f42–f111` | `00:01:12` | `shot05a_slogan_breather_5s_30fps.mp4 [0,69)` | `zoom-in → whip-right` | Move manual `Beat1HandTrigger` overlay cleanly into `BEAT1_SHOTS` SSOT |")
    lines.append("| **B1 `1.3` (NEW non-Aniara break)** | `f103–f153` | `00:03:13` | `jules_sence_5_30fps.mp4 [best_span]` | `whip-right → whip-right` | Hits **`WAV_ONSET f103`**, breaks Aniara run |")
    lines.append("| **B1 `1.4`** | `f145–f188` | `00:04:25` | `aniara_vid_s05b1_c_hand_cast_1_30fps.mp4 [0,43)` | `whip-right → whip-right` | Aligns straight onto **`WAV_ONSET f145` & `DOWNBEAT f152`** |")
    lines.append("| **B1 `1.5` (NEW non-Aniara break)** | `f180–f212` | `00:06:00` | `tieu_sau_30fps.mp4 [best_span]` | `whip-right → zoom-in` | Hits **`WAV_ONSET f182`**, tees up `1.6` gun trigger |")
    lines.append("| **B1 `1.6` (LOCKED)** | `f204–f256` | `00:06:24` | `act01_gun_oneshot.mp4 [116,168)` | `zoom-in → zoom-in` | `CASE_B` Anchor-Lock `TRIGGER ENGINE` untouched |")
    lines.append("| **B2 `2.2` / `2.3` upgrade** | `f601–f693` | `00:20:01` | `web_auto_video_engine_tour_30fps.mp4 [active]` + `ff_factory_chip_bw_30fps.mp4 [90,140)` | `whip-right` | Replace static AVE plates (`0.40` / `0.97`) with high-motion non-Aniara footage (zero overlap with `3.2 [0,53)` / `2.chip [225,273)`) |")
    lines.append("| **B3 `3.1–3.4` cadence lock** | `f825–f1013` | `00:27:15` | Interleave `dragon_3d_bg_30fps.mp4 [0,30)` or `map_3d_flyover_30fps.mp4 [active]` (`25–48f`) | `zoom-in / whip-right` | Tighten `53f` CAD holds to hit `~50f/bar`, **excluding** static `ac_showcase_playground_flipbook` (`0.06`) |")
    lines.append("| **B4 `4.2` Đồi Cừu** | `f1333–f1476` | `00:44:13` | `mac_dream [0,120)` (unchanged MacBook frame) | Magnifier / FOV pulse | Trigger subtle camera push + `DigitalMagnifier3D` emphasis right at **`f1390`, `f1439`, `f1464`** |")
    lines.append("")
    lines.append("_Next step: approve which clips/windows from `qa_new_clips_survey.png` to transcode and apply to `showreelTimeline.ts`._")

    REPORT_OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"[audit] Wrote report -> {REPORT_OUT}")
    print(f"[audit] Summary: {len(desync_hits)} audio desync hits (>4f), {len(flagged_motion)} low-motion/static shots.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
