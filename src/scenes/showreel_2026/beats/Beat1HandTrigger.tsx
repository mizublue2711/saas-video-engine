/**
 * Beat1HandTrigger.tsx
 * Nhịp 1 (f0–f399 | 399f) — The Hand & The Trigger.
 *
 * Data-driven schedule from BEAT1_SCHEDULE (showreelTimeline.ts),
 * normalized progress p in [0, 1] inside every shot, and flow-driven
 * FlowTransitionWrapper via BEAT1_SHOT_REGISTRY.
 */

import React from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { SpotlightSweep } from "../../../components/motion/SpotlightSweep";
import { LaptopDuplicator100Experiment } from "../../experiments/LaptopDuplicator100Experiment";
import {
  BEAT1_SCHEDULE,
  type ComputedShot,
} from "../showreelTimeline";
import {
  CLAMP_INTERPOLATE,
  SHOWREEL_FONTS,
} from "../ui_layers/adapted/tokens";
import {
  SNAPPY_RISE_EASE,
  WHIP_DROP_EASE,
  velocityBlurPx,
} from "../utils/motionCurves";
import {
  FlowTransitionWrapper,
  ScanlineWipe,
  ShockwaveRing,
  ShotTagBadge,
  SilentPlate,
  normalizedProgress,
  type ShotRenderProps,
} from "../utils/showreelTransitions";

const BW_CLAY_FILTER = "grayscale(1) contrast(1.06)";

const Shot1_1ClayHands: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 0,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const scale = interpolate(p, [0, 1], [1.0, 1.07], {
    ...CLAMP_INTERPOLATE,
    easing: SNAPPY_RISE_EASE,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})`, filter: BW_CLAY_FILTER }}>
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      {/* ff_01_vector_hud.mp4 owns ALL text & HUD cleanly — ZERO overlapping Remotion text */}
      <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.94 }}>
        <SilentPlate
          src="assets/showreel_2026/fframes_clips/ff_01_vector_hud.mp4"
          startFrom={0}
          endAt={durationInFrames}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Shot1_2ArgilShutter: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 0,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const sampleScale = (fr: number): number => {
    const p = normalizedProgress(fr, durationInFrames);
    // Gentle hold for reading (p: 0..0.45), then Expo Ease-In black-hole surge to 1.55x
    const ramp = interpolate(p, [0, 0.45, 1], [0, 0.14, 1], CLAMP_INTERPOLATE);
    return 1.0 + 0.55 * Easing.in(Easing.exp)(ramp);
  };
  const scale = sampleScale(f);
  const prevScale = sampleScale(Math.max(0, f - 1));
  const blur = Math.min(7.5, velocityBlurPx((scale - prevScale) * 260, 0, 0.08, 6.2));
  return (
    <AbsoluteFill style={{ backgroundColor: "#050507", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale.toFixed(4)})`,
          filter: blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : undefined,
        }}
      >
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Shot1_3LiveViewPov: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 0,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const baseCrop = shot.cropScale ?? 1.0;
  const scale = interpolate(p, [0, 1], [baseCrop, baseCrop + 0.06], {
    ...CLAMP_INTERPOLATE,
    easing: Easing.out(Easing.cubic),
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      <ShotTagBadge label={shot.label ?? "03 // JULES — AI AGENT BURST"} align="bottom-left" />
    </AbsoluteFill>
  );
};

const Shot1_4MechanicalHand: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 0,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const wipe = interpolate(p, [0.8, 1], [0, 1], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: BW_CLAY_FILTER }}>
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      <ScanlineWipe progress={wipe} />
      <ShotTagBadge label={shot.label ?? "02 // FORGING HAND RIG"} align="bottom-left" />
    </AbsoluteFill>
  );
};

const Shot1_5SlipProsthetic: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 0,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const scale = interpolate(p, [0, 1], [1.0, 1.06], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      <ShotTagBadge label={shot.label ?? "05 // TIEU SAU — 3D MOTION"} align="top-right" />
    </AbsoluteFill>
  );
};

const Shot1_6TriggerEngine: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 116,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const shock = interpolate(p, [0.48, 0.9], [0, 1], CLAMP_INTERPOLATE);
  const slamScale = interpolate(p, [0.38, 0.56], [1.32, 1.0], {
    ...CLAMP_INTERPOLATE,
    easing: SNAPPY_RISE_EASE,
  });
  const slamOpacity = interpolate(p, [0.32, 0.42, 0.84, 0.96], [0, 1, 1, 0], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      <SilentPlate
        src={shot.sourceFile!}
        startFrom={srcIn}
        endAt={srcOut}
        playbackRate={playbackRate}
      />
      <ShockwaveRing progress={shock} />
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
          opacity: slamOpacity,
          transform: `scale(${slamScale})`,
        }}
      >
        <div
          style={{
            fontFamily: SHOWREEL_FONTS.display,
            fontSize: 78,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: "#FFFFFF",
            textShadow: "0 0 24px rgba(255, 255, 255, 0.35)",
          }}
        >
          TRIGGER ENGINE
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Shot1_7PortalOpen: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 292,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const scale = interpolate(p, [0, 1], [1.26, 1.36], {
    ...CLAMP_INTERPOLATE,
    easing: SNAPPY_RISE_EASE,
  });
  const sweep = interpolate(p, [0.74, 1], [0, 1], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale.toFixed(4)}) translateY(4.5%)`,
        }}
      >
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      <ShotTagBadge label={shot.label ?? "ARTIFICIALCRAFT.SPACE // 3D MONOLITH"} align="top-left" />
      <SpotlightSweep progress={sweep} angle={-22} tint="rgba(255, 255, 255, 0.16)" />
    </AbsoluteFill>
  );
};

const Shot1_8ShowcaseFlipbook: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const mappedFrame = interpolate(p, [0, 0.28, 0.68, 1], [12, 46, 102, 148], {
    ...CLAMP_INTERPOLATE,
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#06070A",
        overflow: "hidden",
        perspective: 1200,
      }}
    >
      <AbsoluteFill
        style={{
          transform: "rotateX(4deg)",
          backfaceVisibility: "hidden",
        }}
      >
        <LaptopDuplicator100Experiment
          showDebugHud={false}
          frameOverride={mappedFrame}
        />
      </AbsoluteFill>
      <ShotTagBadge
        label={shot.label ?? "SHOWREEL ENGINE // 1 → 100 MATRIX"}
        align="bottom-left"
      />
    </AbsoluteFill>
  );
};

const Shot1_9PetalFallExit: React.FC<ShotRenderProps> = ({
  shot,
  srcIn = 15,
  srcOut,
  playbackRate = 1,
}) => (
  <AbsoluteFill
    style={{
      backgroundColor: "#050507",
      overflow: "hidden",
      filter: BW_CLAY_FILTER,
    }}
  >
    <SilentPlate
      src={shot.sourceFile!}
      startFrom={srcIn}
      endAt={srcOut}
      playbackRate={playbackRate}
    />
  </AbsoluteFill>
);

export const BEAT1_SHOT_REGISTRY: Readonly<Record<string, React.FC<ShotRenderProps>>> = {
  "1.1": Shot1_1ClayHands,
  "1.2": Shot1_2ArgilShutter,
  "1.3": Shot1_3LiveViewPov,
  "1.4": Shot1_4MechanicalHand,
  "1.5": Shot1_5SlipProsthetic,
  "1.6": Shot1_6TriggerEngine,
  "1.7": Shot1_7PortalOpen,
  "1.8": Shot1_8ShowcaseFlipbook,
  "1.9": Shot1_9PetalFallExit,
};

const Beat1ShotRunner: React.FC<{ shot: ComputedShot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const Component = BEAT1_SHOT_REGISTRY[shot.id];
  if (!Component) {
    throw new Error(`Beat1HandTrigger: missing SHOT_REGISTRY entry for "${shot.id}".`);
  }
  return (
    <FlowTransitionWrapper shot={shot} frame={f} dissolveShape="diagonal">
      <Component
        shot={shot}
        durationInFrames={shot.renderDuration}
        srcIn={shot.srcIn}
        srcOut={shot.srcOut}
        reversed={shot.reversed}
        playbackRate={shot.playbackRate}
      />
    </FlowTransitionWrapper>
  );
};

export const Beat1HandTrigger: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#070708" }}>
    {BEAT1_SCHEDULE.map((shot) => (
      <Sequence
        key={shot.id}
        from={shot.startFrame}
        durationInFrames={shot.renderDuration}
      >
        <Beat1ShotRunner shot={shot} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
