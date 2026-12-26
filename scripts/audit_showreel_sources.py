#!/usr/bin/env python3
"""Automated Dead-Frame, Detail, Motion & Zero-Overlap Audit for Showreel 2026.

Reads the single-source-of-truth computed schedule directly from
src/scenes/showreel_2026/showreelTimeline.ts and verifies:
  1. Beat budget totals: 399 + 426 + 468 + 494 = 1787f
  2. Zero-Overlap Source Integrity: no two shots sharing a sourceFile (or originSourceFile)
     intersect on [srcIn, srcOut)
  3. Source Bounds: srcOut <= actual on-disk frame count (cv2.CAP_PROP_FRAME_COUNT or texture dir)
  4. Visual Quality on every video window:
     - dark_pct / max_dark_pct (no dead black frames)
     - edge_density (no blank frames)
     - motion_energy (no frozen/static plates)
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np

REPO_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = REPO_ROOT / "public"

DARK_LUMA_THRESHOLD = 18
MAX_DARK_PCT_MEAN = 60.0
MIN_EDGE_DENSITY = 0.012
MIN_MOTION_ENERGY = 0.75

DARK_BACKDROP_WHITELIST = {"1.6", "3.6", "3.7", "3.9", "4.2"}
EXPECTED_BEAT_TOTALS = {1: 399, 2: 426, 3: 468, 4: 494}
EXPECTED_MASTER_TOTAL = 1787


def load_computed_timeline() -> Dict[str, Any]:
    """Evaluate showreelTimeline.ts via tsx so Python & TS share the exact same SSOT."""
    node_script = (
        "import { ALL_BEAT_SCHEDULES, validateTimelineIntegrity } from "
        "'./src/scenes/showreel_2026/showreelTimeline.ts';"
        "const report = validateTimelineIntegrity(ALL_BEAT_SCHEDULES);"
        "console.log(JSON.stringify({ schedules: ALL_BEAT_SCHEDULES, report }));"
    )
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", node_script],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        print("ERROR: Failed to evaluate showreelTimeline.ts:", file=sys.stderr)
        print(proc.stderr or proc.stdout, file=sys.stderr)
        sys.exit(1)
    # Parse last JSON line in case npx prints a notice
    lines = [ln.strip() for ln in proc.stdout.splitlines() if ln.strip()]
    return json.loads(lines[-1])


def sample_window_metrics(
    cap: cv2.VideoCapture, start_f: int, duration: int, samples: int = 8
) -> Dict[str, float]:
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 1
    end_f = min(total - 1, start_f + duration - 1)
    if start_f >= total:
        return {"dark_pct": 100.0, "max_dark_pct": 100.0, "edge_density": 0.0, "motion": 0.0}

    indices = np.linspace(
        start_f, max(start_f, end_f), num=min(samples, max(2, duration)), dtype=int
    )
    dark_vals: List[float] = []
    edge_vals: List[float] = []
    grays: List[np.ndarray] = []

    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ok, frame = cap.read()
        if not ok or frame is None:
            continue
        small = cv2.resize(frame, (320, 180), interpolation=cv2.INTER_AREA)
        gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        dark_pct = float(np.mean(gray < DARK_LUMA_THRESHOLD) * 100.0)
        edges = cv2.Canny(gray, 50, 150)
        edge_density = float(np.mean(edges > 0))
        dark_vals.append(dark_pct)
        edge_vals.append(edge_density)
        grays.append(gray.astype(np.float32))

    if not dark_vals:
        return {"dark_pct": 100.0, "max_dark_pct": 100.0, "edge_density": 0.0, "motion": 0.0}

    diffs = [
        float(np.mean(np.abs(grays[i] - grays[i - 1])))
        for i in range(1, len(grays))
    ]
    return {
        "dark_pct": round(float(np.mean(dark_vals)), 1),
        "max_dark_pct": round(float(np.max(dark_vals)), 1),
        "edge_density": round(float(np.mean(edge_vals)), 4),
        "motion": round(float(np.mean(diffs)) if diffs else 0.0, 2),
    }


def validate_zero_overlap_and_budgets(
    schedules: Dict[str, List[Dict[str, Any]]],
) -> Tuple[List[str], List[Dict[str, Any]]]:
    """Independent Python verification of Beat budgets & Zero-Overlap intervals."""
    errors: List[str] = []
    all_shots: List[Dict[str, Any]] = []
    total_frames = 0

    for beat_num in (1, 2, 3, 4):
        shots = schedules[f"beat{beat_num}"]
        beat_end = shots[-1]["endFrame"] if shots else 0
        total_frames += beat_end
        if beat_end != EXPECTED_BEAT_TOTALS[beat_num]:
            errors.append(
                f"BUDGET ERROR: Beat {beat_num} = {beat_end}f (expected {EXPECTED_BEAT_TOTALS[beat_num]}f)"
            )
        all_shots.extend(shots)

    if total_frames != EXPECTED_MASTER_TOTAL:
        errors.append(
            f"BUDGET ERROR: Master total = {total_frames}f (expected {EXPECTED_MASTER_TOTAL}f)"
        )

    by_source: Dict[str, List[Tuple[str, int, int, int]]] = defaultdict(list)
    for s in all_shots:
        sf = s.get("sourceFile")
        if sf and s.get("srcIn") is not None and s.get("srcOut") is not None:
            by_source[sf].append((s["id"], s["beat"], int(s["srcIn"]), int(s["srcOut"])))
        osf = s.get("originSourceFile")
        if osf and s.get("originSrcIn") is not None and s.get("originSrcOut") is not None:
            by_source[osf].append((s["id"], s["beat"], int(s["originSrcIn"]), int(s["originSrcOut"])))

    for src, usages in by_source.items():
        if len(usages) < 2:
            continue
        for i in range(len(usages)):
            for j in range(i + 1, len(usages)):
                id_a, b_a, in_a, out_a = usages[i]
                id_b, b_b, in_b, out_b = usages[j]
                ov_s = max(in_a, in_b)
                ov_e = min(out_a, out_b)
                if ov_s < ov_e:
                    errors.append(
                        f"OVERLAP ERROR on {src}: Shot {id_a} (B{b_a}) [{in_a}..{out_a}) "
                        f"overlaps Shot {id_b} (B{b_b}) [{in_b}..{out_b}) on [{ov_s}..{ov_e})"
                    )

    return errors, all_shots


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit Showreel 2026 timeline & sources.")
    parser.add_argument("--json-out", type=str, default="", help="Optional JSON report path")
    args = parser.parse_args()

    payload = load_computed_timeline()
    schedules = payload["schedules"]
    ts_report = payload["report"]

    integrity_errors, all_shots = validate_zero_overlap_and_budgets(schedules)
    if not ts_report.get("ok", False):
        integrity_errors.extend(ts_report.get("errors", []))

    print("=== TIMELINE INTEGRITY & ZERO-OVERLAP CHECK ===")
    bt = ts_report["beatTotals"]
    print(
        f"Beat Totals: B1={bt['beat1']}f + B2={bt['beat2']}f + B3={bt['beat3']}f + B4={bt['beat4']}f "
        f"= {ts_report['totalFrames']}f (target {EXPECTED_MASTER_TOTAL}f)"
    )
    print(f"Overlaps detected: {len(ts_report.get('overlaps', []))}")
    if integrity_errors:
        for err in integrity_errors:
            print(f"  [FAIL] {err}")

    results = []
    failures = len(integrity_errors)

    header = f"{'ID':<6} {'Beat':<4} {'Clip':<42} {'Range':<12} {'FileF':>5} {'Dark%':>6} {'MaxDk':>6} {'Edge':>7} {'Mot':>6}  {'Status'}"
    print("\n" + header)
    print("-" * len(header))

    for s in all_shots:
        sf = s.get("sourceFile")
        if not sf or not sf.endswith(".mp4"):
            continue
        src_in = int(s["srcIn"])
        src_out = int(s["srcOut"])
        dur = max(1, src_out - src_in)
        full_path = PUBLIC_DIR / sf

        if not full_path.exists():
            print(f"{s['id']:<6} B{s['beat']:<3} {Path(sf).name:<42} MISSING")
            failures += 1
            continue

        cap = cv2.VideoCapture(str(full_path))
        total_f = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 0
        m = sample_window_metrics(cap, src_in, dur)
        cap.release()

        reasons = []
        if src_out > total_f:
            reasons.append(f"OVERRUN({src_out}>{total_f})")
        if m["max_dark_pct"] > 95.0 and s["id"] not in DARK_BACKDROP_WHITELIST:
            reasons.append("BLACK_FRAME>95%")
        elif (
            m["dark_pct"] > MAX_DARK_PCT_MEAN
            and m["edge_density"] < 0.03
            and s["id"] not in DARK_BACKDROP_WHITELIST
        ):
            reasons.append("DARK_EMPTY>60%")
        if m["edge_density"] < MIN_EDGE_DENSITY and s["id"] not in DARK_BACKDROP_WHITELIST:
            reasons.append("LOW_DETAIL")
        if m["motion"] < MIN_MOTION_ENERGY:
            reasons.append("STATIC")

        status = "PASS" if not reasons else "FAIL(" + ",".join(reasons) + ")"
        if reasons:
            failures += 1

        rng = f"{src_in}-{src_out}"
        print(
            f"{s['id']:<6} B{s['beat']:<3} {Path(sf).name:<42} {rng:<12} {total_f:>5} "
            f"{m['dark_pct']:>5.1f}% {m['max_dark_pct']:>5.1f}% {m['edge_density']:>7.4f} {m['motion']:>6.2f}  {status}"
        )
        results.append({**s, "totalFrames": total_f, "metrics": m, "status": status, "reasons": reasons})

    print("-" * len(header))
    print(f"TOTAL VIDEO SHOTS AUDITED: {len(results)} | TOTAL FAILURES: {failures}")

    if args.json_out:
        Path(args.json_out).write_text(
            json.dumps({"report": ts_report, "shots": results}, indent=2),
            encoding="utf-8",
        )

    return 1 if failures > 0 else 0


if __name__ == "__main__":
    sys.exit(main())
