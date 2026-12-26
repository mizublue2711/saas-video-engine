/**
 * Showreel2026FullWithHook.tsx
 * Outer wrapper composition combining:
 *   [motion_folio_arm_hook_bw_30fps.mp4] -> (12f Iris Hairline Snap overlap) -> [Showreel2026Master (1787f)]
 *
 * Strictly NEVER inserts frames before f0 of Showreel2026Master, preserving
 * 100% Plan A WAV sync (1787f). Always prioritizes the canonical B&W hook
 * file once rendered, falling back cleanly to preview/slate if absent.
 */

import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  type CalculateMetadataFunction,
} from "remotion";
import {
  SHOWREEL_2026_MASTER_DURATION,
  Showreel2026Master,
} from "./Showreel2026Master";
import { CLAMP_INTERPOLATE, SHOWREEL_FONTS } from "./ui_layers/adapted/tokens";
import { IrisHairlineSnapBridge } from "./utils/showreelTransitions";

export const ARM_HOOK_CANONICAL_SRC =
  "assets/showreel_2026/staged_clips/motion_folio_arm_hook_bw_30fps.mp4";
export const ARM_HOOK_PREVIEW_FALLBACK_SRC =
  "assets/showreel_2026/staged_clips/motion_folio_arm_hook_bw_preview_30fps.mp4";
export const ARM_HOOK_SFX_SRC =
  "assets/showreel_2026/staged_clips/hook_arm_sfx_master.wav";

export const ARM_HOOK_DEFAULT_FRAMES = 597;
export const HOOK_MASTER_OVERLAP = 12;

export const SHOWREEL_2026_FULL_WITH_HOOK_DURATION =
  ARM_HOOK_DEFAULT_FRAMES - HOOK_MASTER_OVERLAP + SHOWREEL_2026_MASTER_DURATION;

export type Showreel2026FullWithHookProps = {
  hookVideoSrc: string;
  hookDurationInFrames: number;
  hookAvailable: boolean;
};

async function checkPublicAssetExists(relativePath: string): Promise<boolean> {
  try {
    const res = await fetch(staticFile(relativePath), { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

export const resolveShowreelWithHookMetadata: CalculateMetadataFunction<
  Showreel2026FullWithHookProps
> = async ({ props }) => {
  const hasCanonical = await checkPublicAssetExists(ARM_HOOK_CANONICAL_SRC);
  const hasPreview = hasCanonical
    ? false
    : await checkPublicAssetExists(ARM_HOOK_PREVIEW_FALLBACK_SRC);

  const hookVideoSrc = hasCanonical
    ? ARM_HOOK_CANONICAL_SRC
    : hasPreview
      ? ARM_HOOK_PREVIEW_FALLBACK_SRC
      : props.hookVideoSrc;
  const hookAvailable = hasCanonical || hasPreview;
  const hookDurationInFrames = props.hookDurationInFrames || ARM_HOOK_DEFAULT_FRAMES;

  return {
    durationInFrames:
      hookDurationInFrames - HOOK_MASTER_OVERLAP + SHOWREEL_2026_MASTER_DURATION,
    props: {
      ...props,
      hookVideoSrc,
      hookDurationInFrames,
      hookAvailable,
    },
  };
};

const HookFallbackSlate: React.FC<{ durationInFrames: number }> = ({
  durationInFrames,
}) => {
  const f = useCurrentFrame();
  const pulse = interpolate(f % 60, [0, 30, 60], [0.55, 0.95, 0.55], CLAMP_INTERPOLATE);
  const fadeIn = interpolate(f, [0, 12], [0, 1], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#070708",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        opacity: fadeIn,
      }}
    >
      <div
        style={{
          width: 260,
          height: 260,
          borderRadius: "50%",
          border: `1.5px solid rgba(255, 255, 255, ${pulse.toFixed(2)})`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontFamily: SHOWREEL_FONTS.display,
            fontSize: 40,
            fontWeight: 700,
            letterSpacing: "0.14em",
            color: "#F5F5F7",
          }}
        >
          2026
        </div>
      </div>
      <div
        style={{
          fontFamily: SHOWREEL_FONTS.mono,
          fontSize: 14,
          letterSpacing: "0.24em",
          color: "rgba(245, 245, 247, 0.65)",
        }}
      >
        MOTION FOLIO // ARM HOOK STANDBY ({durationInFrames}F)
      </div>
    </AbsoluteFill>
  );
};

const HookSegmentWithSnapOut: React.FC<{
  hookVideoSrc: string;
  hookDurationInFrames: number;
  hookAvailable: boolean;
}> = ({ hookVideoSrc, hookDurationInFrames, hookAvailable }) => {
  const f = useCurrentFrame();
  const outStart = hookDurationInFrames - HOOK_MASTER_OVERLAP;
  const outProgress =
    f < outStart
      ? 0
      : interpolate(
          f,
          [outStart, hookDurationInFrames - 1],
          [0, 1],
          CLAMP_INTERPOLATE,
        );

  return (
    <IrisHairlineSnapBridge progress={outProgress} mode="hook-out">
      {hookAvailable ? (
        <>
          <Audio
            src={staticFile(ARM_HOOK_SFX_SRC)}
            volume={(frame) => {
              if (frame <= outStart) return 1;
              return interpolate(
                frame,
                [outStart, hookDurationInFrames - 1],
                [1, 0],
                {
                  ...CLAMP_INTERPOLATE,
                  easing: Easing.inOut(Easing.quad),
                },
              );
            }}
          />
          <AbsoluteFill>
            <OffthreadVideo
              src={staticFile(hookVideoSrc)}
              muted
              volume={0}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>
        </>
      ) : (
        <HookFallbackSlate durationInFrames={hookDurationInFrames} />
      )}
    </IrisHairlineSnapBridge>
  );
};

const MasterSegmentWithIrisSnapIn: React.FC = () => {
  const f = useCurrentFrame();
  const inProgress =
    f >= HOOK_MASTER_OVERLAP
      ? 1
      : interpolate(f, [0, HOOK_MASTER_OVERLAP], [0, 1], CLAMP_INTERPOLATE);

  return (
    <IrisHairlineSnapBridge progress={inProgress} mode="master-in">
      <Showreel2026Master audioFadeInFrames={HOOK_MASTER_OVERLAP} />
    </IrisHairlineSnapBridge>
  );
};

export const Showreel2026FullWithHook: React.FC<Showreel2026FullWithHookProps> = ({
  hookVideoSrc = ARM_HOOK_CANONICAL_SRC,
  hookDurationInFrames = ARM_HOOK_DEFAULT_FRAMES,
  hookAvailable = true,
}) => {
  const masterStartFrame = Math.max(0, hookDurationInFrames - HOOK_MASTER_OVERLAP);

  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      <Sequence from={0} durationInFrames={hookDurationInFrames}>
        <HookSegmentWithSnapOut
          hookVideoSrc={hookVideoSrc}
          hookDurationInFrames={hookDurationInFrames}
          hookAvailable={hookAvailable}
        />
      </Sequence>

      <Sequence
        from={masterStartFrame}
        durationInFrames={SHOWREEL_2026_MASTER_DURATION}
      >
        <MasterSegmentWithIrisSnapIn />
      </Sequence>
    </AbsoluteFill>
  );
};

export default Showreel2026FullWithHook;
