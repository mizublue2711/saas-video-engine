#!/usr/bin/env python3
"""prep_beat4_textures.py

Extracts and color-grades Beat 4 MacBook screen texture sequences:
  - `mac_dream`:         `transcoded_puffy_cinematic_tour_360.mp4` [0..120)
  - `mac_select_screen`: `ave_showcase_3d_reel_30fps.mp4` [10..135) ("SELECT YOUR screening")
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

REPO_ROOT = Path(__file__).resolve().parent.parent
MEADOW_SRC = (
    REPO_ROOT
    / "public/assets/showreel_2026/staged_clips/transcoded_puffy_cinematic_tour_360.mp4"
)
AVE_SRC = (
    REPO_ROOT
    / "public/assets/showreel_2026/staged_clips/ave_showcase_3d_reel_30fps.mp4"
)
OUT_ROOT = REPO_ROOT / "public/assets/showreel_2026/beat4_textures"

MEADOW_GRADE = "eq=brightness=-0.10:gamma=0.82:contrast=1.10:saturation=1.05"
SELECT_SCREEN_GRADE = "eq=brightness=0.02:gamma=1.05:contrast=1.06:saturation=1.04"


def extract_sequence(
    src_video: Path,
    name: str,
    start_f: int,
    end_f_exclusive: int,
    grade_filter: str,
) -> Path:
    out_dir = OUT_ROOT / name
    out_dir.mkdir(parents=True, exist_ok=True)
    for old in out_dir.glob("frame_*.jpg"):
        old.unlink()

    vf = (
        f"select='gte(n,{start_f})*lt(n,{end_f_exclusive})',"
        f"setpts=PTS-STARTPTS,{grade_filter},scale=960:504"
    )
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(src_video),
        "-vf",
        vf,
        "-fps_mode",
        "passthrough",
        "-q:v",
        "3",
        str(out_dir / "frame_%03d.jpg"),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        print(f"ERROR extracting {name}:\n{proc.stderr}", file=sys.stderr)
        sys.exit(1)
    return out_dir


def report_stats(name: str, out_dir: Path, sample_idx: int) -> None:
    frames = sorted(out_dir.glob("frame_*.jpg"))
    sample_path = frames[min(sample_idx, len(frames) - 1)]
    im = cv2.imread(str(sample_path))
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    print(
        f"{name:<18} count={len(frames):3d} sample={sample_path.name} "
        f"mean={np.mean(g):5.1f} p95={np.percentile(g, 95):5.1f} "
        f"p99={np.percentile(g, 99):5.1f} >220={np.mean(g > 220) * 100:4.1f}%"
    )


def main() -> int:
    for p in (MEADOW_SRC, AVE_SRC):
        if not p.exists():
            print(f"Missing source video: {p}", file=sys.stderr)
            return 1

    print(f"mac_dream grade:         {MEADOW_GRADE}")
    dream_dir = extract_sequence(MEADOW_SRC, "mac_dream", 0, 120, MEADOW_GRADE)

    print(f"mac_select_screen grade: {SELECT_SCREEN_GRADE}")
    select_dir = extract_sequence(
        AVE_SRC, "mac_select_screen", 10, 135, SELECT_SCREEN_GRADE
    )

    report_stats("mac_dream", dream_dir, 59)
    report_stats("mac_select_screen", select_dir, 40)
    return 0


if __name__ == "__main__":
    sys.exit(main())
