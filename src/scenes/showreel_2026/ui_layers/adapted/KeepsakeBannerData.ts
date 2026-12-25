/**
 * KeepsakeBannerData.ts
 * Clean contract data adapted from:
 *   CAPITAL-RESOURCES/registry/banner-ui/banner-keepsake-suite/contract-sample.json
 *   CAPITAL-RESOURCES/registry/banner-ui/banner-keepsake-suite/locales.json
 */

export interface BannerPlacementSpec {
  id: string;
  ratioLabel: "16:9" | "9:16" | "1:1" | "4:5";
  label: string;
  width: number;
  height: number;
  fileWeight: string;
  safeZonePassed: boolean;
  accentColor: string;
  previewClip?: string;
}

export const KEEPSAKE_SUITE_META = {
  title: "Universal Adaptive Banner Suite",
  subtitle: "11-RATIO PARAMETRIC MATRIX // SAFE-ZONE VERIFIED",
  sourceBadge: "MASTER CANVAS 1:1",
  coverBadge: "11 PLACEMENTS",
  flipHint: "3D TELEMETRY INSPECTION",
  statusPassed: "PASSED",
  watermarkCompliant: "NONE (CLEAN)",
  webhookEndpoint: "POST /v1/banner/batch-export",
} as const;

export const PRIMARY_BANNER_PLACEMENTS: BannerPlacementSpec[] = [
  {
    id: "landscape_16_9",
    ratioLabel: "16:9",
    label: "Hero Widescreen",
    width: 1920,
    height: 1080,
    fileWeight: "320KB",
    safeZonePassed: true,
    accentColor: "#00E5FF",
    previewClip: "assets/showreel_2026/staged_clips/web_auto_banner_showcase.mp4",
  },
  {
    id: "story_9_16",
    ratioLabel: "9:16",
    label: "Vertical Story",
    width: 1080,
    height: 1920,
    fileWeight: "420KB",
    safeZonePassed: true,
    accentColor: "#8B6EFF",
    previewClip: "assets/showreel_2026/staged_clips/transcoded_abe_cosrx_hevc.mp4",
  },
  {
    id: "square_1_1",
    ratioLabel: "1:1",
    label: "Market Square",
    width: 1080,
    height: 1080,
    fileWeight: "340KB",
    safeZonePassed: true,
    accentColor: "#10B981",
    previewClip: "assets/showreel_2026/staged_clips/transcoded_abe_cosrx_hevc.mp4",
  },
];

export const ALL_RATIO_TAGS = [
  "9:16",
  "4:5",
  "1:1",
  "1.91:1",
  "16:9",
  "2.23:1",
  "3:2",
  "4:1",
] as const;
