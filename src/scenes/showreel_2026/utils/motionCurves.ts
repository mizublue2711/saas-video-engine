/**
 * motionCurves.ts
 * Deterministic non-linear motion helpers for Showreel 2026:
 *   - SNAPPY_RISE_EASE: Expo Ease-Out (fast burst, silky brake)
 *   - WHIP_DROP_EASE:   Expo Ease-In (anticipation hold, rapid drop)
 *   - anticipationSnap: ~20% reverse pull + ~80% spring snap ({damping:12, stiffness:220, mass:0.8})
 *   - velocityBlurPx:   abs(valNow - valPrev) mapped to blur strictly < 8px (0px at rest)
 *
 * Strictly zero Math.random(), zero Date.now().
 */

import { Easing, interpolate, spring } from "remotion";
import { CLAMP_INTERPOLATE } from "../ui_layers/adapted/tokens";

/** Expo Ease-Out: snappy burst rising/entering, smooth deceleration into rest. */
export const SNAPPY_RISE_EASE = Easing.bezier(0.16, 1, 0.3, 1);

/** Expo Ease-In: slow hold at start, accelerating whip drop/exit. */
export const WHIP_DROP_EASE = Easing.bezier(0.7, 0, 0.84, 0);

/** Spring config for energetic anticipation-snap landings. */
export const SNAP_SPRING_CONFIG = {
  damping: 12,
  stiffness: 220,
  mass: 0.8,
  overshootClamping: false,
} as const;

/**
 * Anticipation + Snap displacement (e.g. px offset along Y or X).
 * - First ~20% of `duration`: pulls back slightly in opposite direction (`-anticipationPx`)
 * - Remaining ~80%: snaps decisively toward 0 via SNAP_SPRING_CONFIG
 */
export function anticipationSnap(
  frame: number,
  startFrame: number,
  duration: number,
  startOffsetPx: number,
  fps = 30,
  anticipationRatio = 0.22,
): number {
  const local = frame - startFrame;
  if (local <= 0) return startOffsetPx;

  const antEnd = Math.max(2, Math.round(duration * anticipationRatio));
  if (local <= antEnd) {
    const p = interpolate(local, [0, antEnd], [0, 1], {
      ...CLAMP_INTERPOLATE,
      easing: Easing.out(Easing.quad),
    });
    const pullSign = startOffsetPx >= 0 ? 1 : -1;
    const extraPull = Math.abs(startOffsetPx) * 0.26 * pullSign;
    return startOffsetPx + extraPull * p;
  }

  const snapProgress = spring({
    frame: local - antEnd,
    fps,
    config: SNAP_SPRING_CONFIG,
  });
  const pullSign = startOffsetPx >= 0 ? 1 : -1;
  const fromVal = startOffsetPx + Math.abs(startOffsetPx) * 0.26 * pullSign;
  return fromVal * (1 - snapProgress);
}

/**
 * Deterministic velocity motion blur strictly capped < 8px (max 7.5px).
 * Automatically returns 0px once velocity drops below threshold.
 */
export function velocityBlurPx(
  valNow: number,
  valPrev: number,
  gain = 0.24,
  maxBlur = 7.0,
): number {
  const delta = Math.abs(valNow - valPrev);
  if (delta < 1.2) return 0;
  return Math.min(Math.min(7.5, maxBlur), (delta - 1.2) * gain);
}
