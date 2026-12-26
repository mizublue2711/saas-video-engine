/**
 * showreelTimeline.ts
 * SSOT data-driven timeline, auto-scheduler, rubber-shot budget lock, and
 * Zero-Overlap source integrity validator for Showreel 2026 — IN THE PALM OF A HAND.
 *
 * Audio SSOT: public/assets/showreel_2026/staged_clips/audio_analysis_report.json
 * Total: 1787 frames @ 30fps (59.568s), 1920x1080.
 */

export const SHOWREEL_WIDTH = 1920;
export const SHOWREEL_HEIGHT = 1080;
export const SHOWREEL_FPS = 30;
export const SHOWREEL_TOTAL_FRAMES = 1787;

export const BEAT_DURATIONS = {
  beat1: 399, // f0 - f399
  beat2: 426, // f399 - f825
  beat3: 468, // f825 - f1293
  beat4: 494, // f1293 - f1787
} as const;

export const BEAT_STARTS = {
  beat1: 0,
  beat2: BEAT_DURATIONS.beat1, // 399
  beat3: BEAT_DURATIONS.beat1 + BEAT_DURATIONS.beat2, // 825
  beat4: BEAT_DURATIONS.beat1 + BEAT_DURATIONS.beat2 + BEAT_DURATIONS.beat3, // 1293
} as const;

if (
  BEAT_DURATIONS.beat1 +
    BEAT_DURATIONS.beat2 +
    BEAT_DURATIONS.beat3 +
    BEAT_DURATIONS.beat4 !==
  SHOWREEL_TOTAL_FRAMES
) {
  throw new Error("Showreel 2026 beat durations do not sum to 1787 frames.");
}

export const TRANSIENT_PEAKS_GLOBAL_FRAMES: readonly number[] = [
  429, 497, 510, 528, 547, 795, 944, 1464, 1514, 1564, 1613, 1663, 1712,
] as const;

export const QUIET_ZONES: ReadonlyArray<readonly [number, number]> = [
  [696, 825],
  [1663, 1787],
] as const;

export const MASTER_AUDIO_SRC =
  "assets/showreel_2026/staged_clips/showreel_2026_plan_a_master_audio.wav";

export type FlowKind =
  | "drop-down"
  | "zoom-in"
  | "hyper-zoom"
  | "hyper-zoom-out"
  | "vortex-suck"
  | "spin-y"
  | "whip-right"
  | "dissolve"
  | "none";

export interface TimelineShotSpec {
  id: string;
  beat: 1 | 2 | 3 | 4;
  /** Duration in frames (omitted or auto-overridden when isRubberShot is true) */
  dur?: number;
  /** Absorbs remaining Beat frames to hard-lock the Beat budget */
  isRubberShot?: boolean;
  /** Frames overlapping into the previous shot */
  overlapIn?: number;
  flowIn?: FlowKind;
  flowOut?: FlowKind;
  /** Canonical path relative to public/ for video or texture-sequence source */
  sourceFile?: string;
  /** Start frame (inclusive) inside sourceFile */
  srcIn?: number;
  /** End frame (exclusive) inside sourceFile */
  srcOut?: number;
  reversed?: boolean;
  playbackRate?: number;

  // Optional visual & audit metadata
  label?: string;
  framing?: "cover" | "glass-slate";
  cropScale?: number;
  cropViewport?: "map-laptop-screen";
  ff03Slice?: { startFrom: number; endAt: number; milestone: string };
  hideDebugHudBottom?: boolean;
  /** Extra render tail frames for Beat-to-Beat seam bridges (does not alter Beat budget) */
  beatTailOut?: number;
  /** Optional underlying source video for pre-extracted texture folders (checked for zero-overlap) */
  originSourceFile?: string;
  originSrcIn?: number;
  originSrcOut?: number;
  glassSlateAngles?: readonly [number, number];
  hasSpotlightSweep?: boolean;
}

export interface ComputedShot extends TimelineShotSpec {
  dur: number;
  renderDuration: number;
  startFrame: number;
  endFrame: number;
  globalStartFrame: number;
  globalEndFrame: number;
  overlapIn: number;
  flowIn: FlowKind;
  flowOut: FlowKind;
  prevFlowOut: FlowKind;
  nextFlowIn: FlowKind;
  nextOverlapIn: number;
  isFirst: boolean;
  isLast: boolean;
}

/**
 * Verified frame counts on disk (public/<sourceFile>) used by validateTimelineIntegrity().
 * Synchronized and dynamically cross-checked against actual files in scripts/audit_showreel_sources.py.
 */
export const SOURCE_DURATION_FRAMES: Readonly<Record<string, number>> = {
  "assets/showreel_2026/staged_clips/aniara_vid_s02_swing_30fps.mp4": 151,
  "assets/showreel_2026/staged_clips/shot05a_slogan_breather_5s_30fps.mp4": 150,
  "assets/showreel_2026/staged_clips/shot05a_slogan_ramped_30fps.mp4": 69,
  "assets/showreel_2026/staged_clips/jules_sence_5_30fps.mp4": 235,
  "assets/showreel_2026/staged_clips/tieu_sau_30fps.mp4": 824,
  "assets/showreel_2026/staged_clips/aniara_v3_s03_30fps.mp4": 151,
  "assets/showreel_2026/staged_clips/aniara_v3_s03b_30fps.mp4": 121,
  "assets/showreel_2026/staged_clips/aniara_vid_s05b1_c_hand_cast_1_30fps.mp4": 158,
  "assets/showreel_2026/staged_clips/aniara_vid_s05c_30fps.mp4": 151,
  "assets/Project 1/act1/act01_gun_oneshot.mp4": 170,
  "assets/showreel_2026/staged_clips/PuffyMasterCommercial.mp4": 1890,
  "assets/showreel_2026/staged_clips/artificail_craft_30fps.mp4": 359,
  "assets/showreel_2026/staged_clips/aniara_s04a_seed_fall_30fps.mp4": 151,
  "assets/showreel_2026/staged_clips/nnv_pass_b_01_spring_ramped_30fps.mp4": 59,
  "assets/showreel_2026/staged_clips/nnv_pass_b_02_summer_30fps.mp4": 287,
  "assets/showreel_2026/staged_clips/ff_factory_chip_bw_30fps.mp4": 360,
  "assets/showreel_2026/staged_clips/anipang3_water_ad_30s.mp4": 900,
  "assets/showreel_2026/staged_clips/ave_showcase_3d_reel_30fps.mp4": 765,
  "assets/showreel_2026/staged_clips/web_auto_video_engine_tour_30fps.mp4": 773,
  "assets/showreel_2026/staged_clips/map_3d_flyover_30fps.mp4": 3479,
  "assets/showreel_2026/staged_clips/ave_showcase_3d_reel_30fps_1.mp4": 133,
  "assets/showreel_2026/staged_clips/chai_meritz_partners_30fps.mp4": 900,
  "assets/showreel_2026/staged_clips/crabit_korea_commercial_30fps.mp4": 1118,
  "assets/showreel_2026/staged_clips/nnv_pass_b_03_autumn_30fps.mp4": 197,
  "assets/showreel_2026/staged_clips/model3d_kinematic_differential_gearbox.mp4": 113,
  "assets/showreel_2026/staged_clips/model3d_rolls_royce_trent_970.mp4": 114,
  "assets/showreel_2026/staged_clips/model3d_tokamak_reactor_core.mp4": 114,
  "assets/showreel_2026/staged_clips/puffy_vid_02_30fps.mp4": 75,
  "assets/showreel_2026/staged_clips/dragon_3d_bg_30fps.mp4": 240,
  "assets/showreel_2026/staged_clips/transcoded_apf_scb6119_3d.mp4": 269,
  "assets/showreel_2026/staged_clips/apf_scb6119_ramped_30fps.mp4": 64,
  "assets/showreel_2026/staged_clips/vibepath_saigon_night_node01_30fps.mp4": 451,
  "assets/showreel_2026/staged_clips/transcoded_vibepath_saigon_landing.mp4": 422,
  "assets/showreel_2026/beat4_textures/mac_map": 77,
  "assets/showreel_2026/beat4_textures/mac_dream": 120,
  "assets/showreel_2026/beat4_textures/mac_select_screen": 125,
  "assets/showreel_2026/staged_clips/transcoded_puffy_cinematic_tour_360.mp4": 236,
  "assets/showreel_2026/beat4_textures/mac_piano": 166,
  "assets/showreel_2026/staged_clips/aniara_s06b_piano_ramped_30fps.mp4": 166,
  "assets/showreel_2026/beat4_textures/phone_hero": 120,
  "assets/showreel_2026/beat4_textures/phone_aniara_cera": 153,
} as const;

/**
 * Beat 1 — The Hand & The Trigger (f0..f399 | 399f)
 * Rubber shot: 1.9 (Petal Fall Exit, auto-computed 56f + 10f beat-seam tail = 66f)
 */
export const BEAT1_SHOTS: readonly TimelineShotSpec[] = [
  {
    id: "1.1",
    beat: 1,
    dur: 50,
    overlapIn: 0,
    flowIn: "none",
    flowOut: "zoom-in",
    sourceFile: "assets/showreel_2026/staged_clips/aniara_vid_s02_swing_30fps.mp4",
    srcIn: 0,
    srcOut: 50,
    label: "01 // CLAY HANDS",
  },
  {
    id: "1.2",
    beat: 1,
    dur: 69,
    overlapIn: 8,
    flowIn: "zoom-in",
    flowOut: "vortex-suck",
    sourceFile: "assets/showreel_2026/staged_clips/shot05a_slogan_ramped_30fps.mp4",
    srcIn: 0,
    srcOut: 69,
    label: "02 // SLOGAN BREATHER",
  },
  {
    id: "1.3",
    beat: 1,
    dur: 50,
    overlapIn: 10,
    flowIn: "vortex-suck",
    flowOut: "whip-right",
    sourceFile: "assets/showreel_2026/staged_clips/jules_sence_5_30fps.mp4",
    srcIn: 75,
    srcOut: 125,
    cropScale: 1.08,
    label: "03 // JULES — AI AGENT BURST",
  },
  {
    id: "1.4",
    beat: 1,
    dur: 43,
    overlapIn: 8,
    flowIn: "whip-right",
    flowOut: "whip-right",
    sourceFile: "assets/showreel_2026/staged_clips/aniara_vid_s05b1_c_hand_cast_1_30fps.mp4",
    srcIn: 0,
    srcOut: 43,
    label: "04 // FORGING HAND RIG",
  },
  {
    id: "1.5",
    beat: 1,
    dur: 32,
    overlapIn: 8,
    flowIn: "whip-right",
    flowOut: "spin-y",
    sourceFile: "assets/showreel_2026/staged_clips/tieu_sau_30fps.mp4",
    srcIn: 615,
    srcOut: 647,
    label: "05 // TIEU SAU — 3D MOTION",
  },
  {
    id: "1.6",
    beat: 1,
    dur: 52,
    overlapIn: 10,
    flowIn: "spin-y",
    flowOut: "hyper-zoom",
    sourceFile: "assets/Project 1/act1/act01_gun_oneshot.mp4",
    srcIn: 116,
    srcOut: 168,
    label: "TRIGGER ENGINE",
  },
  {
    id: "1.7",
    beat: 1,
    dur: 50,
    overlapIn: 10,
    flowIn: "hyper-zoom",
    flowOut: "whip-right",
    sourceFile: "assets/showreel_2026/staged_clips/artificail_craft_30fps.mp4",
    srcIn: 292,
    srcOut: 342,
    label: "ARTIFICIALCRAFT.SPACE // 3D MONOLITH",
  },
  {
    id: "1.8",
    beat: 1,
    dur: 53,
    overlapIn: 8,
    flowIn: "whip-right",
    flowOut: "hyper-zoom-out",
    label: "SHOWREEL ENGINE // 1 → 100 MATRIX",
  },
  {
    id: "1.9",
    beat: 1,
    isRubberShot: true,
    overlapIn: 10,
    beatTailOut: 10,
    flowIn: "hyper-zoom-out",
    flowOut: "drop-down",
    sourceFile: "assets/showreel_2026/staged_clips/aniara_s04a_seed_fall_30fps.mp4",
    srcIn: 15,
    srcOut: 95,
    label: "PETAL FALL EXIT",
  },
] as const;

/**
 * Beat 2 — From Canvas to Human Stories (f399..f825 | 426f)
 * Rubber shot: 2.9 (NNV Autumn Threshold, auto-computed 60f + 10f beat-seam tail)
 */
export const BEAT2_SHOTS: readonly TimelineShotSpec[] = [
  {
    id: "2.7",
    beat: 2,
    dur: 50,
    overlapIn: 0,
    flowIn: "drop-down",
    flowOut: "drop-down",
    sourceFile: "assets/showreel_2026/staged_clips/nnv_pass_b_01_spring_ramped_30fps.mp4",
    srcIn: 0,
    srcOut: 50,
    label: "01 // NEW NORMAL VEGAN — QUIET BREATH",
  },
  {
    id: "2.8",
    beat: 2,
    dur: 50,
    overlapIn: 10,
    flowIn: "drop-down",
    flowOut: "drop-down",
    sourceFile: "assets/showreel_2026/staged_clips/nnv_pass_b_02_summer_30fps.mp4",
    srcIn: 120,
    srcOut: 170,
    label: "NEW NORMAL VEGAN // SUMMER",
  },
  {
    id: "2.chip",
    beat: 2,
    dur: 48,
    overlapIn: 10,
    flowIn: "drop-down",
    flowOut: "drop-down",
    sourceFile: "assets/showreel_2026/staged_clips/ff_factory_chip_bw_30fps.mp4",
    srcIn: 225,
    srcOut: 273,
    label: "03 // ROBOT CHIP DROP — U17 QFP-176",
  },
  {
    id: "2.5",
    beat: 2,
    dur: 52,
    overlapIn: 10,
    flowIn: "drop-down",
    flowOut: "drop-down",
    sourceFile: "assets/showreel_2026/staged_clips/anipang3_water_ad_30s.mp4",
    srcIn: 660,
    srcOut: 712,
    label: "04 // GAME FAIL SLAM (9:16)",
  },
  {
    id: "2.1",
    beat: 2,
    dur: 50,
    overlapIn: 10,
    flowIn: "drop-down",
    flowOut: "whip-right",
    label: "AUTO-BANNER // DISSECTION",
  },
  {
    id: "2.2",
    beat: 2,
    dur: 50,
    overlapIn: 8,
    flowIn: "whip-right",
    flowOut: "whip-right",
    sourceFile: "assets/showreel_2026/staged_clips/web_auto_video_engine_tour_30fps.mp4",
    srcIn: 400,
    srcOut: 450,
    label: "AUTO-VIDEO ENGINE // 7-STAGE NLE",
  },
  {
    id: "2.3",
    beat: 2,
    dur: 50,
    overlapIn: 8,
    flowIn: "whip-right",
    flowOut: "zoom-in",
    sourceFile: "assets/showreel_2026/staged_clips/tieu_sau_30fps.mp4",
    srcIn: 680,
    srcOut: 730,
    label: "TIEU SAU // DURIAN ROCKET BURST",
  },
  {
    id: "2.4",
    beat: 2,
    dur: 48,
    overlapIn: 8,
    flowIn: "zoom-in",
    flowOut: "whip-right",
    sourceFile: "assets/showreel_2026/staged_clips/tieu_sau_30fps.mp4",
    srcIn: 122,
    srcOut: 160,
    playbackRate: 0.79,
    label: "01 // TIEU SAU — DURIAN SLICES",
  },
  {
    id: "2.6",
    beat: 2,
    dur: 48,
    overlapIn: 8,
    flowIn: "whip-right",
    flowOut: "none",
    sourceFile: "assets/showreel_2026/staged_clips/crabit_korea_commercial_30fps.mp4",
    srcIn: 981,
    srcOut: 1029,
    label: "03 // K-FINTECH 3D COMMERCIAL",
  },
  {
    id: "2.9",
    beat: 2,
    isRubberShot: true,
    overlapIn: 8,
    beatTailOut: 10,
    flowIn: "dissolve",
    flowOut: "none",
    sourceFile: "assets/showreel_2026/staged_clips/nnv_pass_b_03_autumn_30fps.mp4",
    srcIn: 60,
    srcOut: 130,
    label: "NEW NORMAL VEGAN // AUTUMN",
  },
] as const;

/**
 * Beat 3 — Inside the Machine (f825..f1293 | 468f)
 * Rubber shot: 3.10 (VibePath Saigon Night Map, auto-computed 62f + 10f beat-seam tail = 72f)
 */
export const BEAT3_SHOTS: readonly TimelineShotSpec[] = [
  {
    id: "3.1",
    beat: 3,
    dur: 50,
    overlapIn: 0,
    flowIn: "none",
    flowOut: "whip-right",
    sourceFile: "assets/showreel_2026/staged_clips/model3d_kinematic_differential_gearbox.mp4",
    srcIn: 0,
    srcOut: 50,
    label: "GEARBOX // RATIO 4.12:1",
    framing: "cover",
    cropScale: 1.18,
    ff03Slice: { startFrom: 0, endAt: 25, milestone: "GEARBOX" },
  },
  {
    id: "3.2",
    beat: 3,
    dur: 50,
    overlapIn: 8,
    flowIn: "whip-right",
    flowOut: "whip-right",
    sourceFile: "assets/showreel_2026/staged_clips/ff_factory_chip_bw_30fps.mp4",
    srcIn: 0,
    srcOut: 50,
    label: "ROBOTIC FACTORY // SYNC ARMS",
    framing: "cover",
  },
  {
    id: "3.3",
    beat: 3,
    dur: 50,
    overlapIn: 8,
    flowIn: "zoom-in",
    flowOut: "hyper-zoom",
    sourceFile: "assets/showreel_2026/staged_clips/model3d_rolls_royce_trent_970.mp4",
    srcIn: 0,
    srcOut: 50,
    label: "TRENT 970 // CUTAWAY",
    framing: "cover",
    cropScale: 1.18,
    ff03Slice: { startFrom: 50, endAt: 75, milestone: "TRENT 970" },
  },
  {
    id: "3.4",
    beat: 3,
    dur: 50,
    overlapIn: 10,
    flowIn: "hyper-zoom",
    flowOut: "zoom-in",
    sourceFile: "assets/showreel_2026/staged_clips/puffy_vid_02_30fps.mp4",
    srcIn: 0,
    srcOut: 50,
    label: "PUFFY // 3D SHOWCASE",
    framing: "cover",
    cropScale: 1.0,
  },
  {
    id: "3.5",
    beat: 3,
    dur: 52,
    overlapIn: 8,
    flowIn: "zoom-in",
    flowOut: "vortex-suck",
    sourceFile: "assets/showreel_2026/staged_clips/ave_showcase_3d_reel_30fps_1.mp4",
    srcIn: 60,
    srcOut: 112,
    label: "AUTO-VIDEO ENGINE // 3D REEL",
    framing: "cover",
  },
  {
    id: "3.5b",
    beat: 3,
    dur: 46,
    overlapIn: 10,
    flowIn: "vortex-suck",
    flowOut: "whip-right",
    sourceFile: "assets/showreel_2026/staged_clips/dragon_3d_bg_30fps.mp4",
    srcIn: 105,
    srcOut: 151,
    label: "BIONIC DRAGON // DELAUNAY",
    framing: "cover",
    hideDebugHudBottom: true,
  },
  {
    id: "3.8",
    beat: 3,
    dur: 51,
    overlapIn: 8,
    flowIn: "zoom-in",
    flowOut: "zoom-in",
    sourceFile: "assets/showreel_2026/staged_clips/PuffyMasterCommercial.mp4",
    srcIn: 1300,
    srcOut: 1351,
    label: "PUFFY // 10-LAYER ANATOMY",
    framing: "cover",
    ff03Slice: { startFrom: 125, endAt: 150, milestone: "L1..L10" },
  },
  {
    id: "3.6",
    beat: 3,
    dur: 64,
    overlapIn: 8,
    flowIn: "whip-right",
    flowOut: "spin-y",
    sourceFile: "assets/showreel_2026/staged_clips/apf_scb6119_ramped_30fps.mp4",
    srcIn: 0,
    srcOut: 64,
    label: "SCB-6119 // 3D PACKAGING FOUNDRY",
    framing: "glass-slate",
    glassSlateAngles: [-10, 0],
    hasSpotlightSweep: true,
  },
  {
    id: "3.9",
    beat: 3,
    dur: 52,
    overlapIn: 10,
    flowIn: "spin-y",
    flowOut: "zoom-in",
    sourceFile: "assets/showreel_2026/staged_clips/vibepath_saigon_night_node01_30fps.mp4",
    srcIn: 0,
    srcOut: 52,
    label: "VIBEPATH // GLOBE TO CITY",
    framing: "cover",
  },
  {
    id: "3.10",
    beat: 3,
    isRubberShot: true,
    overlapIn: 8,
    beatTailOut: 10,
    flowIn: "zoom-in",
    flowOut: "vortex-suck",
    sourceFile: "assets/showreel_2026/staged_clips/transcoded_vibepath_saigon_landing.mp4",
    // Rubber shot ends strictly <= 344 < Beat 4 mac_map start (345)
    srcIn: 254,
    srcOut: 344,
    label: "VIBEPATH // SAIGON NIGHT MAP",
    framing: "cover",
  },
] as const;

/**
 * Beat 4 — Live Reality & Showroom CTA (f1293..f1787 | 494f)
 * Single persistent R3F <Canvas> driven by these 5 computed phase windows:
 *   4.1 (40f):  f1293..f1333 Saigon Map reveal inside MacBook (-28f trim)
 *   4.2 (143f): f1333..f1476 Đồi Cừu dolly + magnifier
 *   4.3 (88f):  f1476..f1564 Piano Pha 1 + Pha 2 -> Break-Out impact at transient f1564
 *   4.4 (118f): f1564..f1682 Shatter/Screen-Catch (f1564..f1626) + Bezel Rim Pulse (f1626..f1632)
 *                           + 50f SELECT YOUR screening (f1632..f1682, zero overlap)
 *   4.5 (105f): f1682..f1787 Rubber shot — Static CTA lockdown (f1685..f1787, 2.8s fade-out from f1703)
 */
export const BEAT4_SHOTS: readonly TimelineShotSpec[] = [
  {
    id: "4.1",
    beat: 4,
    dur: 40,
    overlapIn: 0,
    flowIn: "none",
    flowOut: "none",
    sourceFile: "assets/showreel_2026/beat4_textures/mac_map",
    srcIn: 0,
    srcOut: 68,
    originSourceFile: "assets/showreel_2026/staged_clips/transcoded_vibepath_saigon_landing.mp4",
    originSrcIn: 345,
    originSrcOut: 422,
    label: "MACBOOK // SAIGON MAP REVEAL",
  },
  {
    id: "4.2",
    beat: 4,
    dur: 143,
    overlapIn: 0,
    flowIn: "none",
    flowOut: "none",
    sourceFile: "assets/showreel_2026/beat4_textures/mac_dream",
    srcIn: 0,
    srcOut: 120,
    originSourceFile: "assets/showreel_2026/staged_clips/transcoded_puffy_cinematic_tour_360.mp4",
    originSrcIn: 0,
    originSrcOut: 120,
    label: "MACBOOK // DOI CUU MEADOW DOLLY",
  },
  {
    id: "4.3",
    beat: 4,
    dur: 88,
    overlapIn: 0,
    flowIn: "none",
    flowOut: "none",
    sourceFile: "assets/showreel_2026/beat4_textures/mac_piano",
    srcIn: 0,
    srcOut: 166,
    originSourceFile: "assets/showreel_2026/staged_clips/aniara_s06b_piano_ramped_30fps.mp4",
    originSrcIn: 0,
    originSrcOut: 166,
    label: "MACBOOK // PIANO CRASH BREAKOUT",
  },
  {
    id: "4.4",
    beat: 4,
    dur: 118,
    overlapIn: 0,
    flowIn: "none",
    flowOut: "none",
    sourceFile: "assets/showreel_2026/beat4_textures/mac_select_screen",
    srcIn: 0,
    srcOut: 125,
    originSourceFile: "assets/showreel_2026/staged_clips/ave_showcase_3d_reel_30fps.mp4",
    originSrcIn: 10,
    originSrcOut: 135,
    label: "SCREEN-CATCH // SELECT YOUR SCREENING",
  },
  {
    id: "4.5",
    beat: 4,
    isRubberShot: true,
    overlapIn: 0,
    flowIn: "none",
    flowOut: "none",
    label: "SHOWROOM // CTA LOCKDOWN & FADEOUT",
  },
] as const;

/**
 * Auto-computes startFrame, endFrame, and rubber-shot duration for a Beat.
 * Throws immediately if fixed shots exceed targetBeatFrames or rubber-shot rules are violated.
 */
export function computeBeatSchedule(
  shots: readonly TimelineShotSpec[],
  targetBeatFrames: number,
  beatStartGlobal = 0,
): readonly ComputedShot[] {
  if (shots.length === 0) {
    throw new Error("computeBeatSchedule: shots array cannot be empty.");
  }

  const rubberIndices = shots
    .map((s, idx) => (s.isRubberShot ? idx : -1))
    .filter((idx) => idx >= 0);

  if (rubberIndices.length !== 1) {
    throw new Error(
      `computeBeatSchedule (beat ${shots[0].beat}): expected exactly 1 isRubberShot, found ${rubberIndices.length}.`,
    );
  }
  const rubberIdx = rubberIndices[0];

  let fixedNetFrames = 0;
  for (let i = 0; i < shots.length; i += 1) {
    if (i === rubberIdx) continue;
    const s = shots[i];
    if (typeof s.dur !== "number" || s.dur <= 0) {
      throw new Error(
        `computeBeatSchedule: fixed shot "${s.id}" must define positive dur (got ${s.dur}).`,
      );
    }
    const ov = i === 0 ? 0 : (s.overlapIn ?? 0);
    fixedNetFrames += s.dur - ov;
  }

  const rubberOverlapIn = rubberIdx === 0 ? 0 : (shots[rubberIdx].overlapIn ?? 0);
  const rubberDur = targetBeatFrames - fixedNetFrames + rubberOverlapIn;

  if (rubberDur <= 0 || rubberDur <= rubberOverlapIn) {
    throw new Error(
      `computeBeatSchedule (beat ${shots[0].beat}): fixed shots consume ${fixedNetFrames}f >= target ${targetBeatFrames}f (computed rubber dur=${rubberDur}f for "${shots[rubberIdx].id}").`,
    );
  }

  const computed: ComputedShot[] = [];
  let cursor = 0;

  for (let i = 0; i < shots.length; i += 1) {
    const s = shots[i];
    const overlapIn = i === 0 ? 0 : (s.overlapIn ?? 0);
    const dur = i === rubberIdx ? rubberDur : (s.dur as number);
    const startFrame = i === 0 ? 0 : cursor - overlapIn;
    const endFrame = startFrame + dur;
    const renderDuration = dur + (s.beatTailOut ?? 0);

    const prevShot = i > 0 ? shots[i - 1] : undefined;
    const nextShot = i < shots.length - 1 ? shots[i + 1] : undefined;

    computed.push({
      ...s,
      dur,
      renderDuration,
      startFrame,
      endFrame,
      globalStartFrame: beatStartGlobal + startFrame,
      globalEndFrame: beatStartGlobal + endFrame,
      overlapIn,
      flowIn: s.flowIn ?? "none",
      flowOut: s.flowOut ?? "none",
      prevFlowOut: prevShot?.flowOut ?? "none",
      nextFlowIn: nextShot?.flowIn ?? "none",
      nextOverlapIn: nextShot?.overlapIn ?? 0,
      isFirst: i === 0,
      isLast: i === shots.length - 1,
    });
    cursor = endFrame;
  }

  if (cursor !== targetBeatFrames) {
    throw new Error(
      `computeBeatSchedule (beat ${shots[0].beat}): computed total ${cursor}f !== target ${targetBeatFrames}f.`,
    );
  }

  return computed;
}

export const BEAT1_SCHEDULE = computeBeatSchedule(
  BEAT1_SHOTS,
  BEAT_DURATIONS.beat1,
  BEAT_STARTS.beat1,
);
export const BEAT2_SCHEDULE = computeBeatSchedule(
  BEAT2_SHOTS,
  BEAT_DURATIONS.beat2,
  BEAT_STARTS.beat2,
);
export const BEAT3_SCHEDULE = computeBeatSchedule(
  BEAT3_SHOTS,
  BEAT_DURATIONS.beat3,
  BEAT_STARTS.beat3,
);
export const BEAT4_SCHEDULE = computeBeatSchedule(
  BEAT4_SHOTS,
  BEAT_DURATIONS.beat4,
  BEAT_STARTS.beat4,
);

export const ALL_BEAT_SCHEDULES = {
  beat1: BEAT1_SCHEDULE,
  beat2: BEAT2_SCHEDULE,
  beat3: BEAT3_SCHEDULE,
  beat4: BEAT4_SCHEDULE,
} as const;

export interface SourceOverlapError {
  sourceFile: string;
  shotA: string;
  beatA: number;
  rangeA: readonly [number, number];
  shotB: string;
  beatB: number;
  rangeB: readonly [number, number];
  overlapRange: readonly [number, number];
}

export interface TimelineValidationReport {
  ok: boolean;
  beatTotals: { beat1: number; beat2: number; beat3: number; beat4: number };
  totalFrames: number;
  overlaps: SourceOverlapError[];
  boundsErrors: string[];
  budgetErrors: string[];
  errors: string[];
}

export function validateTimelineIntegrity(
  allBeats: {
    beat1: readonly ComputedShot[];
    beat2: readonly ComputedShot[];
    beat3: readonly ComputedShot[];
    beat4: readonly ComputedShot[];
  } = ALL_BEAT_SCHEDULES,
  sourceDurationMap: Readonly<Record<string, number>> = SOURCE_DURATION_FRAMES,
): TimelineValidationReport {
  const overlaps: SourceOverlapError[] = [];
  const boundsErrors: string[] = [];
  const budgetErrors: string[] = [];

  // (c) Beat budget lock check: 399 + 426 + 468 + 494 = 1787
  const beatTotals = {
    beat1: allBeats.beat1.length > 0 ? allBeats.beat1[allBeats.beat1.length - 1].endFrame : 0,
    beat2: allBeats.beat2.length > 0 ? allBeats.beat2[allBeats.beat2.length - 1].endFrame : 0,
    beat3: allBeats.beat3.length > 0 ? allBeats.beat3[allBeats.beat3.length - 1].endFrame : 0,
    beat4: allBeats.beat4.length > 0 ? allBeats.beat4[allBeats.beat4.length - 1].endFrame : 0,
  };
  const totalFrames =
    beatTotals.beat1 + beatTotals.beat2 + beatTotals.beat3 + beatTotals.beat4;

  if (beatTotals.beat1 !== BEAT_DURATIONS.beat1) {
    budgetErrors.push(`Beat 1 total ${beatTotals.beat1}f !== ${BEAT_DURATIONS.beat1}f`);
  }
  if (beatTotals.beat2 !== BEAT_DURATIONS.beat2) {
    budgetErrors.push(`Beat 2 total ${beatTotals.beat2}f !== ${BEAT_DURATIONS.beat2}f`);
  }
  if (beatTotals.beat3 !== BEAT_DURATIONS.beat3) {
    budgetErrors.push(`Beat 3 total ${beatTotals.beat3}f !== ${BEAT_DURATIONS.beat3}f`);
  }
  if (beatTotals.beat4 !== BEAT_DURATIONS.beat4) {
    budgetErrors.push(`Beat 4 total ${beatTotals.beat4}f !== ${BEAT_DURATIONS.beat4}f`);
  }
  if (totalFrames !== SHOWREEL_TOTAL_FRAMES) {
    budgetErrors.push(`Master total ${totalFrames}f !== ${SHOWREEL_TOTAL_FRAMES}f`);
  }

  const allShots: ComputedShot[] = [
    ...allBeats.beat1,
    ...allBeats.beat2,
    ...allBeats.beat3,
    ...allBeats.beat4,
  ];

  // Collect (sourceFile, srcIn, srcOut) slices — including originSourceFile for derived texture sets
  interface SourceUsage {
    shotId: string;
    beat: number;
    sourceFile: string;
    srcIn: number;
    srcOut: number;
  }
  const bySource = new Map<string, SourceUsage[]>();
  const addUsage = (u: SourceUsage) => {
    const list = bySource.get(u.sourceFile) ?? [];
    list.push(u);
    bySource.set(u.sourceFile, list);
  };

  for (const s of allShots) {
    if (s.sourceFile && s.srcIn !== undefined && s.srcOut !== undefined) {
      addUsage({
        shotId: s.id,
        beat: s.beat,
        sourceFile: s.sourceFile,
        srcIn: s.srcIn,
        srcOut: s.srcOut,
      });

      // (b) Source duration bounds check
      if (s.srcIn < 0 || s.srcOut <= s.srcIn) {
        boundsErrors.push(
          `Shot ${s.id} (Beat ${s.beat}): invalid source window [${s.srcIn}, ${s.srcOut}) for ${s.sourceFile}`,
        );
      }
      const maxFrames = sourceDurationMap[s.sourceFile];
      if (maxFrames !== undefined && s.srcOut > maxFrames) {
        boundsErrors.push(
          `Shot ${s.id} (Beat ${s.beat}): srcOut=${s.srcOut} exceeds ${s.sourceFile} length (${maxFrames}f)`,
        );
      }
    }

    if (
      s.originSourceFile &&
      s.originSrcIn !== undefined &&
      s.originSrcOut !== undefined
    ) {
      addUsage({
        shotId: s.id,
        beat: s.beat,
        sourceFile: s.originSourceFile,
        srcIn: s.originSrcIn,
        srcOut: s.originSrcOut,
      });
      const maxOrigin = sourceDurationMap[s.originSourceFile];
      if (maxOrigin !== undefined && s.originSrcOut > maxOrigin) {
        boundsErrors.push(
          `Shot ${s.id} (Beat ${s.beat}): originSrcOut=${s.originSrcOut} exceeds ${s.originSourceFile} length (${maxOrigin}f)`,
        );
      }
    }
  }

  // (a) Zero-Overlap check across all shots sharing a sourceFile
  for (const [sourceFile, usages] of bySource.entries()) {
    if (usages.length < 2) continue;
    for (let i = 0; i < usages.length; i += 1) {
      for (let j = i + 1; j < usages.length; j += 1) {
        const a = usages[i];
        const b = usages[j];
        const ovStart = Math.max(a.srcIn, b.srcIn);
        const ovEnd = Math.min(a.srcOut, b.srcOut);
        if (ovStart < ovEnd) {
          overlaps.push({
            sourceFile,
            shotA: a.shotId,
            beatA: a.beat,
            rangeA: [a.srcIn, a.srcOut],
            shotB: b.shotId,
            beatB: b.beat,
            rangeB: [b.srcIn, b.srcOut],
            overlapRange: [ovStart, ovEnd],
          });
        }
      }
    }
  }

  const errors: string[] = [
    ...budgetErrors,
    ...boundsErrors,
    ...overlaps.map(
      (o) =>
        `SOURCE OVERLAP on ${o.sourceFile}: Shot ${o.shotA} (Beat ${o.beatA}) [${o.rangeA[0]}..${o.rangeA[1]}) overlaps Shot ${o.shotB} (Beat ${o.beatB}) [${o.rangeB[0]}..${o.rangeB[1]}) on frames [${o.overlapRange[0]}..${o.overlapRange[1]})`,
    ),
  ];

  return {
    ok: errors.length === 0,
    beatTotals,
    totalFrames,
    overlaps,
    boundsErrors,
    budgetErrors,
    errors,
  };
}

// Fail fast on module import if timeline integrity is broken
const _startupValidation = validateTimelineIntegrity(ALL_BEAT_SCHEDULES);
if (!_startupValidation.ok) {
  throw new Error(
    `Showreel 2026 Timeline Integrity Error:\n- ${_startupValidation.errors.join("\n- ")}`,
  );
}
