/**
 * Beat3InsideMachine.tsx
 * Nhịp 3 (f825–f1293 | 468f) — Inside the Machine.
 *
 * Data-driven schedule from BEAT3_SCHEDULE (showreelTimeline.ts),
 * normalized progress p in [0, 1] inside every shot, and flow-driven
 * FlowTransitionWrapper via BEAT3_SHOT_REGISTRY.
 */

import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { SpotlightSweep } from "../../../components/motion/SpotlightSweep";
import {
  BEAT3_SCHEDULE,
  BEAT3_SHOTS,
  type ComputedShot,
} from "../showreelTimeline";
import { CLAMP_INTERPOLATE } from "../ui_layers/adapted/tokens";
import {
  FlowTransitionWrapper,
  GlassSlateFrame,
  ShotTagBadge,
  SilentPlate,
  normalizedProgress,
  type ShotRenderProps,
} from "../utils/showreelTransitions";

const Beat3ShotPlate: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 0,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const baseCrop = shot.cropScale ?? 1.0;
  const gentleZoom = interpolate(p, [0, 1], [1.0, 1.04], CLAMP_INTERPOLATE);

  const ffSlice = shot.ff03Slice;
  const ffLen = ffSlice ? ffSlice.endAt - ffSlice.startFrom : 0;
  const showFf = ffSlice !== undefined && f < ffLen;
  const ffOpacity = ffSlice
    ? interpolate(f, [0, 3, Math.max(4, ffLen - 4), ffLen], [0, 1, 1, 0], CLAMP_INTERPOLATE)
    : 0;

  const [slateStartDeg, slateEndDeg] = shot.glassSlateAngles ?? [-10, -4];

  // Beat-synced micro-punch & tilt snap for Shot 3.6 box fold (global f1143 & f1152)
  const isBoxFold = shot.id === "3.6";
  const boxPulse1 = isBoxFold
    ? Math.max(0, Math.exp(-Math.pow((f - 29) / 2.6, 2))) // Downbeat f1143 (local 29)
    : 0;
  const boxPulse2 = isBoxFold
    ? Math.max(0, Math.exp(-Math.pow((f - 38) / 2.4, 2))) // WAV_ONSET f1152 (local 38)
    : 0;
  const boxScalePunch = 1 + boxPulse1 * 0.042 + boxPulse2 * 0.028;
  const boxTiltSnap = boxPulse1 * 2.8 - boxPulse2 * 1.6;
  const slateRotY =
    interpolate(p, [0, 1], [slateStartDeg, slateEndDeg], CLAMP_INTERPOLATE) + boxTiltSnap;

  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      {shot.framing === "glass-slate" ? (
        <AbsoluteFill
          style={{
            transform: isBoxFold ? `scale(${boxScalePunch.toFixed(4)})` : undefined,
          }}
        >
          <GlassSlateFrame
            aspectRatio="2.18 / 1"
            width={1580}
            rotateXDeg={8 + boxPulse1 * 1.5}
            rotateYDeg={slateRotY}
          >
            <SilentPlate
              src={shot.sourceFile!}
              startFrom={srcIn}
              endAt={srcOut}
              playbackRate={playbackRate}
            />
            {shot.hasSpotlightSweep && (
              <SpotlightSweep
                progress={interpolate(p, [0.58, 1], [0, 1], CLAMP_INTERPOLATE)}
                angle={-18}
                tint="rgba(255, 255, 255, 0.14)"
              />
            )}
          </GlassSlateFrame>
        </AbsoluteFill>
      ) : shot.cropViewport === "map-laptop-screen" ? (
        <AbsoluteFill
          style={{
            transformOrigin: "31% 45%",
            transform: `scale(${(2.55 * gentleZoom).toFixed(4)})`,
            filter: "grayscale(0.75) contrast(1.14) brightness(0.95)",
          }}
        >
          <SilentPlate
            src={shot.sourceFile!}
            startFrom={srcIn}
            endAt={srcOut}
            playbackRate={playbackRate}
          />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill
          style={{
            transform: shot.hideDebugHudBottom
              ? `scale(${(1.12 * gentleZoom).toFixed(4)}) translateY(-2.8%)`
              : `scale(${(baseCrop * gentleZoom).toFixed(4)})`,
          }}
        >
          <SilentPlate
            src={shot.sourceFile!}
            startFrom={srcIn}
            endAt={srcOut}
            playbackRate={playbackRate}
          />
        </AbsoluteFill>
      )}

      {showFf && ffSlice && (
        <AbsoluteFill
          style={{
            mixBlendMode: "screen",
            opacity: ffOpacity * 0.9,
            pointerEvents: "none",
          }}
        >
          <SilentPlate
            src="assets/showreel_2026/fframes_clips/ff_03_machine_telemetry.mp4"
            startFrom={ffSlice.startFrom}
            endAt={ffSlice.endAt}
          />
        </AbsoluteFill>
      )}

      {shot.hideDebugHudBottom && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 68,
            background: "linear-gradient(to top, #070708 60%, rgba(7,7,8,0) 100%)",
            pointerEvents: "none",
          }}
        />
      )}

      {!ffSlice && !shot.isLast && (
        <ShotTagBadge
          label={`${shot.id} // ${shot.label ?? ""}`}
          align="top-left"
        />
      )}
    </AbsoluteFill>
  );
};

export const BEAT3_SHOT_REGISTRY: Readonly<Record<string, React.FC<ShotRenderProps>>> =
  Object.fromEntries(BEAT3_SHOTS.map((s) => [s.id, Beat3ShotPlate]));

const Beat3ShotRunner: React.FC<{ shot: ComputedShot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const Component = BEAT3_SHOT_REGISTRY[shot.id];
  if (!Component) {
    throw new Error(`Beat3InsideMachine: missing SHOT_REGISTRY entry for "${shot.id}".`);
  }
  return (
    <FlowTransitionWrapper shot={shot} frame={f} dissolveShape="circle">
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

export const Beat3InsideMachine: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#070708" }}>
    {BEAT3_SCHEDULE.map((shot) => (
      <Sequence
        key={shot.id}
        from={shot.startFrame}
        durationInFrames={shot.renderDuration}
      >
        <Beat3ShotRunner shot={shot} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
