/**
 * tokens.ts
 * Shared Remotion-safe design tokens adapted cleanly from:
 *   CAPITAL-RESOURCES/registry/themes/general/colors.ts
 *   CAPITAL-RESOURCES/registry/themes/general/motion.ts
 *   CAPITAL-RESOURCES/registry/motion/general/safeZones.ts
 *
 * Strictly zero Math.random(), zero Date.now(), zero CSS transitions,
 * and zero dependency on src/data/audio_beat_map.json.
 */

export const SHOWREEL_PALETTE = {
  bgVoid: "#070708",
  bgSurface: "#0E0E13",
  bgElevated: "#15151D",
  borderHairline: "rgba(255, 255, 255, 0.12)",
  borderStrong: "rgba(255, 255, 255, 0.24)",
  textPrimary: "#F5F5F7",
  textSecondary: "rgba(245, 245, 247, 0.72)",
  textMuted: "rgba(245, 245, 247, 0.44)",
  accentCyan: "#00E5FF",
  accentSky: "#38BDF8",
  accentPurple: "#5322FF",
  accentLavender: "#8B6EFF",
  accentEmerald: "#10B981",
  accentAmber: "#F59E0B",
  accentOrange: "#FF9500",
  accentMagenta: "#B026FF",
  veganGlass: "#D8F3DC",
  veganSage: "#52B788",
  veganGlow: "#A7F3D0",
} as const;

export const SHOWREEL_FONTS = {
  display: "'Space Grotesk', Inter, ui-sans-serif, system-ui, sans-serif",
  editorial: "'Newsreader', Georgia, 'Times New Roman', serif",
  korean: "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
} as const;

export const SPRING_ORBIT_CONFIG = {
  damping: 26,
  stiffness: 140,
  mass: 1.0,
  overshootClamping: false,
} as const;

export const SPRING_SNAPPY_CONFIG = {
  damping: 20,
  stiffness: 220,
  mass: 0.8,
  overshootClamping: false,
} as const;

export const CLAMP_INTERPOLATE = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/** Safe zone insets adapted from registry/motion/general/safeZones.ts */
export const SAFE_ZONE_INSETS = {
  "16:9": { top: 60, right: 80, bottom: 60, left: 80 },
  "9:16": { top: 140, right: 120, bottom: 340, left: 80 },
  "4:5": { top: 70, right: 70, bottom: 120, left: 70 },
  "1:1": { top: 60, right: 60, bottom: 60, left: 60 },
} as const;

/** Deterministic seeded hash hex generator (replaces Math.random() in batch telemetry UI). */
export function deterministicHexHash(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `0x${(h >>> 0).toString(16).padStart(8, "0").toUpperCase()}`;
}

/** Clamp a number deterministically into [0, 1]. */
export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}
