#!/usr/bin/env python3
"""Composited Seam & Handoff QA Gate for Showreel 2026.

Closes the blind spot of `audit_showreel_sources.py` (which only audits raw source
clips) by rendering actual composited frames from `Showreel2026Master` at Beat/Shot
boundaries and high-risk 3D/2D internal handoffs, then detecting sudden black-frame
drops (`mean_luma < 6.0` or `dark_pct > 94.0%`).

Usage:
  python3 scripts/audit_seam_handoffs.py --mode=fast
  python3 scripts/audit_seam_handoffs.py --mode=full
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Set, Tuple

import cv2
import numpy as np

# Reuse repo's labelled contact-sheet builder
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_framesheet import build_framesheet  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent
PROBE_DIR = REPO_ROOT / "out" / "review_master_2026" / "_seam_probe"
SHEET_OUT = REPO_ROOT / "out" / "review_master_2026" / "qa_seams_gate.png"

COMPOSITION_ID = "Showreel2026Master"
ENTRY_FILE = "src/index.ts"

# High-risk internal 3D/2D handoffs (Beat 4 break-out, vortex, screen-catch, bezel pulse)
INTERNAL_HANDOFF_FRAMES: List[int] = [1564, 1584, 1615, 1618, 1624, 1632]

# Frames that are intentionally near-black (e.g., final fade-to-black tail)
DARK_INTENT_WHITELIST: Set[int] = set(range(1760, 1788)) | {204, 214}

MEAN_LUMA_FAIL = 6.0
DARK_PCT_FAIL = 94.0
DARK_LUMA_THRESHOLD = 18


def load_timeline_boundaries() -> Dict[str, Any]:
    """Read Beat & Shot boundaries dynamically from showreelTimeline.ts via Node."""
    node_script = (
        "import { ALL_BEAT_SCHEDULES, BEAT_STARTS, BEAT_DURATIONS, SHOWREEL_TOTAL_FRAMES } "
        "from './src/scenes/showreel_2026/showreelTimeline.ts';"
        "console.log(JSON.stringify({"
        "schedules: ALL_BEAT_SCHEDULES,"
        "beatStarts: BEAT_STARTS,"
        "beatDurations: BEAT_DURATIONS,"
        "totalFrames: SHOWREEL_TOTAL_FRAMES"
        "}));"
    )
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", node_script],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        print("ERROR: Failed to read showreelTimeline.ts:", file=sys.stderr)
        print(proc.stderr or proc.stdout, file=sys.stderr)
        sys.exit(1)
    lines = [ln.strip() for ln in proc.stdout.splitlines() if ln.strip()]
    return json.loads(lines[-1])


def collect_target_frames(
    timeline: Dict[str, Any], mode: str
) -> Tuple[List[int], Dict[int, str]]:
    """Build ordered unique frame list and human-readable tags for each frame."""
    total = int(timeline["totalFrames"])
    beat_starts = timeline["beatStarts"]
    schedules = timeline["schedules"]

    tags: Dict[int, str] = {}

    def add(f: int, label: str) -> None:
        if 0 <= f < total:
            if f in tags:
                if label not in tags[f]:
                    tags[f] = f"{tags[f]}+{label}"
            else:
                tags[f] = label

    # Internal high-risk handoffs always included
    for f in INTERNAL_HANDOFF_FRAMES:
        add(f, "B4_HANDOFF")

    # Beat boundaries (start of Beats 2, 3, 4)
    for b_key, b_start in beat_starts.items():
        if b_start > 0:
            if mode == "full":
                for delta in (-2, 0, 2):
                    add(b_start + delta, f"{b_key.upper()}_{delta:+d}")
            else:
                add(b_start, f"{b_key.upper()}_START")

    # In full mode, add -2f, 0f, +2f around every shot boundary across all Beats
    if mode == "full":
        for beat_num in (1, 2, 3, 4):
            for shot in schedules[f"beat{beat_num}"]:
                gf = int(shot["globalStartFrame"])
                sid = shot["id"]
                if gf == 0:
                    continue
                for delta in (-2, 0, 2):
                    add(gf + delta, f"S{sid}_{delta:+d}")
    else:
        # In fast mode, also sample key internal handoff neighbors (-2/+2 on f1618)
        for delta in (-2, 2):
            add(1618 + delta, f"F1618_{delta:+d}")

    return sorted(tags.keys()), tags


def render_still_frame(frame: int, out_path: Path) -> bool:
    """Render a single composited frame using the exact Remotion CLI command."""
    cmd = [
        "npx",
        "remotion",
        "still",
        ENTRY_FILE,
        COMPOSITION_ID,
        str(out_path),
        f"--frame={frame}",
        "--concurrency=1",
        "--gl=angle",
        "--overwrite",
    ]
    proc = subprocess.run(
        cmd,
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0 or not out_path.exists():
        print(f"  [RENDER ERR] f{frame}: {proc.stderr[-300:] if proc.stderr else 'unknown'}", file=sys.stderr)
        return False
    return True


def measure_frame(img_path: Path) -> Tuple[float, float]:
    """Return (mean_luma, dark_pct) for the rendered still."""
    im = cv2.imread(str(img_path))
    if im is None:
        return 0.0, 100.0
    gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    mean_luma = float(np.mean(gray))
    dark_pct = float(np.mean(gray < DARK_LUMA_THRESHOLD) * 100.0)
    return mean_luma, dark_pct


def is_dark(metrics: Tuple[float, float]) -> bool:
    mean_luma, dark_pct = metrics
    return mean_luma < MEAN_LUMA_FAIL or dark_pct > DARK_PCT_FAIL


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Composited Seam & Handoff QA Gate for Showreel 2026."
    )
    parser.add_argument(
        "--mode",
        choices=("fast", "full"),
        default="fast",
        help="fast: Beat boundaries + high-risk Beat 4 handoffs; full: -2f/0f/+2f at every seam.",
    )
    parser.add_argument(
        "--keep-probe",
        action="store_true",
        help="Keep existing probe images instead of clearing _seam_probe first.",
    )
    args = parser.parse_args()

    timeline = load_timeline_boundaries()
    frames, tags = collect_target_frames(timeline, args.mode)

    PROBE_DIR.mkdir(parents=True, exist_ok=True)
    if not args.keep_probe:
        for old in PROBE_DIR.glob("*.png"):
            old.unlink()

    print(f"=== SEAM HANDOFF QA GATE ({args.mode.upper()} MODE) ===")
    print(f"Target composition: {COMPOSITION_ID} | Frames to probe: {len(frames)}")
    print(f"Probe dir: {PROBE_DIR.relative_to(REPO_ROOT)}")

    rendered: Dict[int, Path] = {}
    metrics: Dict[int, Tuple[float, float]] = {}

    for f in frames:
        out_path = PROBE_DIR / f"seam_f{f:04d}.png"
        ok = render_still_frame(f, out_path)
        if not ok:
            metrics[f] = (0.0, 100.0)
            continue
        rendered[f] = out_path
        metrics[f] = measure_frame(out_path)

    print(f"\n{'Frame':<7} {'Tag':<28} {'Mean':>6} {'Dark%':>7}  {'Status'}")
    print("-" * 64)

    failures: List[int] = []
    failed_paths: List[Path] = []

    for f in frames:
        mean_luma, dark_pct = metrics[f]
        tag = tags[f]
        if f not in rendered:
            status = "FAIL(RENDER_ERROR)"
            failures.append(f)
        elif f in DARK_INTENT_WHITELIST:
            status = "PASS(WHITELIST)"
        elif is_dark((mean_luma, dark_pct)):
            # Check if neighboring -2f/+2f frames are lit (sudden black drop)
            prev_lit = (f - 2) in metrics and not is_dark(metrics[f - 2])
            next_lit = (f + 2) in metrics and not is_dark(metrics[f + 2])
            if prev_lit and next_lit:
                status = "FAIL(SUDDEN_BLACK_DROP)"
            else:
                status = "FAIL(BLACK_FRAME)"
            failures.append(f)
            failed_paths.append(rendered[f])
        else:
            status = "PASS"

        print(f"f{f:<6} {tag:<28} {mean_luma:>6.1f} {dark_pct:>6.1f}%  {status}")

    # Build contact sheet prioritizing failed frames (or all probed frames if PASS)
    sheet_inputs = failed_paths if failed_paths else [rendered[f] for f in frames if f in rendered]
    if sheet_inputs:
        SHEET_OUT.parent.mkdir(parents=True, exist_ok=True)
        build_framesheet(
            image_paths=sheet_inputs,
            output_path=SHEET_OUT,
            cell_width=640,
            cell_height=360,
        )
        print(f"\nContact sheet written: {SHEET_OUT.relative_to(REPO_ROOT)} ({len(sheet_inputs)} stills)")

    print("-" * 64)
    print(f"PROBED: {len(frames)} | FAILURES: {len(failures)}")
    if failures:
        print(f"FAILED FRAMES: {', '.join(f'f{f}' for f in failures)}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
