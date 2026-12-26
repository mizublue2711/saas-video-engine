/**
 * beatImpulse.ts
 * Pure deterministic beat impulse & quiet/no-shake zone gating for Showreel 2026.
 *
 * ZERO micro-shake enforced in:
 * - [696, 825]:  New Normal Vegan quiet editorial breath
 * - [825, 1293]: Beat 3 Inside the Machine (technical 3D/CAD precision — zero jitter)
 * - [1663, 1787]: Final CTA read lockdown & 2.8s exponential fade-out
 */

import {
  BEAT_STARTS,
  BEAT_DURATIONS,
  QUIET_ZONES,
  TRANSIENT_PEAKS_GLOBAL_FRAMES,
} from "../showreelTimeline";

export const NO_SHAKE_ZONES: ReadonlyArray<readonly [number, number]> = [
  ...QUIET_ZONES,
  [BEAT_STARTS.beat3, BEAT_STARTS.beat3 + BEAT_DURATIONS.beat3], // Beat 3: 825..1293
] as const;

export function isInQuietZone(globalFrame: number): boolean {
  return QUIET_ZONES.some(
    ([start, end]) => globalFrame >= start && globalFrame <= end,
  );
}

export function isShakeDisabled(globalFrame: number): boolean {
  return NO_SHAKE_ZONES.some(
    ([start, end]) => globalFrame >= start && globalFrame <= end,
  );
}

/**
 * Returns deterministic [0, amplitude] beat impact envelope.
 * Strictly returns 0 inside Quiet / No-Shake Zones.
 */
export function getBeatImpulse(
  globalFrame: number,
  amplitude = 1.0,
  peaks: readonly number[] = TRANSIENT_PEAKS_GLOBAL_FRAMES,
): number {
  if (isShakeDisabled(globalFrame)) return 0;

  let energy = 0;
  for (let i = 0; i < peaks.length; i += 1) {
    const dt = globalFrame - peaks[i];
    if (dt >= 0 && dt <= 8) {
      energy = Math.max(energy, Math.exp(-dt * 0.48));
    }
  }
  return energy * amplitude;
}

/**
 * Micro camera shake offset in pixels (deterministic sin/cos, zero randomness).
 * Strictly returns { x: 0, y: 0 } inside NNV, Beat 3, and Final CTA.
 */
export function getBeatShakeOffset(
  globalFrame: number,
  maxPx = 2.5,
): { x: number; y: number } {
  const impulse = getBeatImpulse(globalFrame, 1.0);
  if (impulse <= 0.001) return { x: 0, y: 0 };
  return {
    x: Math.sin(globalFrame * 2.13) * maxPx * impulse,
    y: Math.cos(globalFrame * 2.71) * maxPx * 0.72 * impulse,
  };
}
