/**
 * Showreel2026Master.tsx
 * Master composition for Showreel 2026 — IN THE PALM OF A HAND (Plan A Rapid).
 * 1920x1080 @ 30fps CFR, 1787 frames (59.568s), 0 gaps.
 *
 * Beat-to-Beat seams (1->2 @ f399, 2->3 @ f825, 3->4 @ f1293) use real 10f
 * overlapping visual bridges (VerticalFallPushBridge / GeometricIrisWipe).
 */

import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  BEAT_DURATIONS,
  BEAT_STARTS,
  MASTER_AUDIO_SRC,
  SHOWREEL_TOTAL_FRAMES,
} from "./showreelTimeline";
import { CLAMP_INTERPOLATE } from "./ui_layers/adapted/tokens";
import { getBeatShakeOffset } from "./utils/beatImpulse";
import {
  GeometricIrisWipe,
  VortexSuckBridge,
  type ShotRenderProps,
} from "./utils/showreelTransitions";
import { BEAT1_SHOT_REGISTRY, Beat1HandTrigger } from "./beats/Beat1HandTrigger";
import { BEAT2_SHOT_REGISTRY, Beat2CanvasStories } from "./beats/Beat2CanvasStories";
import { BEAT3_SHOT_REGISTRY, Beat3InsideMachine } from "./beats/Beat3InsideMachine";
import { BEAT4_SHOT_REGISTRY, Beat4LiveReality } from "./beats/Beat4LiveReality";

export const SHOWREEL_2026_MASTER_DURATION = SHOWREEL_TOTAL_FRAMES;

/** Unified SHOT_REGISTRY mapping every shot.id across Beats 1–4 to its pure component */
export const SHOT_REGISTRY: Readonly<Record<string, React.FC<ShotRenderProps>>> = {
  ...BEAT1_SHOT_REGISTRY,
  ...BEAT2_SHOT_REGISTRY,
  ...BEAT3_SHOT_REGISTRY,
  ...BEAT4_SHOT_REGISTRY,
};

const BEAT_OVERLAP = 10;

const BeatBridgeReveal: React.FC<{
  shape: "circle" | "diagonal";
  children: React.ReactNode;
}> = ({ shape, children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, BEAT_OVERLAP], [0, 1], CLAMP_INTERPOLATE);
  return (
    <GeometricIrisWipe progress={p} shape={shape}>
      {children}
    </GeometricIrisWipe>
  );
};

const BeatVortexReveal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  return (
    <VortexSuckBridge frame={f} duration={BEAT_DURATIONS.beat4} overlap={BEAT_OVERLAP} mode="in">
      {children}
    </VortexSuckBridge>
  );
};

export interface Showreel2026MasterProps {
  /** Optional Plan A audio fade-in frames (default 0 preserves standalone Master 100%). */
  audioFadeInFrames?: number;
}

export const Showreel2026Master: React.FC<Showreel2026MasterProps> = ({
  audioFadeInFrames = 0,
}) => {
  const globalFrame = useCurrentFrame();
  // Strictly returns { x: 0, y: 0 } inside NNV (f696–825), Beat 3 (f825–1293), and Final CTA (f1663–1787)
  const shake = getBeatShakeOffset(globalFrame, 2.5);

  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      {/* Sole authorized audio track: Plan A master WAV */}
      <Audio
        src={staticFile(MASTER_AUDIO_SRC)}
        volume={(f) => {
          if (audioFadeInFrames <= 0) return 1;
          return interpolate(f, [0, 3, audioFadeInFrames], [0, 0.78, 1], {
            ...CLAMP_INTERPOLATE,
            easing: Easing.out(Easing.quad),
          });
        }}
      />

      <AbsoluteFill
        style={{
          transform:
            shake.x === 0 && shake.y === 0
              ? undefined
              : `translate(${shake.x.toFixed(2)}px, ${shake.y.toFixed(2)}px) scale(1.005)`,
        }}
      >
        {/* Beat 1: f0 -> f399 (+10f tail under Beat 2 bridge) */}
        <Sequence from={BEAT_STARTS.beat1} durationInFrames={BEAT_DURATIONS.beat1 + BEAT_OVERLAP}>
          <Beat1HandTrigger />
        </Sequence>

        {/* Beat 2: f399 -> f825 (welded vertical falling push directly across f399 seam) */}
        <Sequence from={BEAT_STARTS.beat2} durationInFrames={BEAT_DURATIONS.beat2 + BEAT_OVERLAP}>
          <Beat2CanvasStories />
        </Sequence>

        {/* Beat 3: f825 -> f1293 (10f circular iris bridge in from Beat 2) */}
        <Sequence from={BEAT_STARTS.beat3} durationInFrames={BEAT_DURATIONS.beat3 + BEAT_OVERLAP}>
          <BeatBridgeReveal shape="circle">
            <Beat3InsideMachine />
          </BeatBridgeReveal>
        </Sequence>

        {/* Beat 4: f1293 -> f1787 (10f vortex-suck climax bridge in from Beat 3 3.10) */}
        <Sequence from={BEAT_STARTS.beat4} durationInFrames={BEAT_DURATIONS.beat4}>
          <BeatVortexReveal>
            <Beat4LiveReality />
          </BeatVortexReveal>
        </Sequence>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export default Showreel2026Master;
