/**
 * Beat2CanvasStories.tsx
 * Nhịp 2 (f399–f825 | 426f) — From Canvas to Human Stories.
 *
 * Data-driven schedule from BEAT2_SCHEDULE (showreelTimeline.ts),
 * normalized progress p in [0, 1] inside every shot, and flow-driven
 * FlowTransitionWrapper via BEAT2_SHOT_REGISTRY.
 */

import React from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { SpotlightSweep } from "../../../components/motion/SpotlightSweep";
import { DustField } from "../../../components/motion/DustField";
import {
  BEAT2_SCHEDULE,
  type ComputedShot,
} from "../showreelTimeline";
import { AbeBannerDissectionLayer } from "../ui_layers/AbeBannerDissectionLayer";
import { EditorialMixText } from "../ui_layers/adapted/EditorialMixText";
import { VeganGlassLogo3D } from "../ui_layers/adapted/VeganGlassLogo3D";
import {
  CLAMP_INTERPOLATE,
  SHOWREEL_FONTS,
  SHOWREEL_PALETTE,
} from "../ui_layers/adapted/tokens";
import {
  FlowTransitionWrapper,
  ShotTagBadge,
  SilentPlate,
  VerticalPhoneFrame,
  normalizedProgress,
  type ShotRenderProps,
} from "../utils/showreelTransitions";

const Shot2_1AutoBanner: React.FC<ShotRenderProps> = ({ durationInFrames }) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const zoom = interpolate(p, [0, 1], [1.48, 1.56], CLAMP_INTERPOLATE);
  const splitFrame = Math.round(durationInFrames * 0.52);
  return (
    <AbsoluteFill style={{ backgroundColor: "#050507", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transformOrigin: "28% 52%",
          transform: `scale(${zoom.toFixed(4)})`,
        }}
      >
        <Sequence from={0} durationInFrames={splitFrame}>
          <Sequence from={-8}>
            <AbeBannerDissectionLayer />
          </Sequence>
        </Sequence>
        <Sequence from={splitFrame} durationInFrames={Math.max(1, durationInFrames - splitFrame)}>
          <Sequence from={-78}>
            <AbeBannerDissectionLayer />
          </Sequence>
        </Sequence>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Shot2_2AveNlePipeline: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 335,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const sweep = interpolate(p, [0.72, 1], [0, 1], CLAMP_INTERPOLATE);
  const push = interpolate(p, [0, 1], [1.95, 2.15], CLAMP_INTERPOLATE);
  const rotX = interpolate(p, [0, 1], [20, 23], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill style={{ backgroundColor: "#050507", overflow: "hidden", perspective: 1300 }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          transform: "perspective(900px) rotateX(64deg) translateY(38%) scale(1.6)",
          filter: "blur(2.5px)",
          opacity: 0.45,
          pointerEvents: "none",
        }}
      />
      <AbsoluteFill
        style={{
          transformOrigin: "48% 68%",
          transform: `rotateX(${rotX.toFixed(2)}deg) rotateY(-6deg) scale(${push.toFixed(4)}) translateZ(20px)`,
          backfaceVisibility: "hidden",
        }}
      >
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          backdropFilter: "blur(5px)",
          WebkitBackdropFilter: "blur(5px)",
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.95) 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.95) 100%)",
          pointerEvents: "none",
        }}
      />
      <DustField count={28} spread={1.4} progress={p} tint="rgba(255,255,255,0.22)" />
      <SpotlightSweep progress={sweep} angle={-15} tint="rgba(255, 255, 255, 0.14)" />
      <ShotTagBadge label={shot.label ?? "AUTO-VIDEO ENGINE // 7-STAGE NLE"} align="bottom-left" />
    </AbsoluteFill>
  );
};

const Shot2_3AveFiveNodeDag: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 680,
  srcOut = 730,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const scale = interpolate(p, [0, 1], [1.0, 1.07], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${scale.toFixed(4)})` }}>
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      <ShotTagBadge
        label={shot.label ?? "TIEU SAU // DURIAN ROCKET BURST"}
        align="bottom-left"
        accentColor="#F59E0B"
      />
    </AbsoluteFill>
  );
};

const Shot2_4ChaiMeritz: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 122,
  srcOut = 160,
  playbackRate = 0.79,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const scale = interpolate(p, [0, 1], [1.02, 1.09], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill style={{ backgroundColor: "#070708", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${scale.toFixed(4)})` }}>
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      <ShotTagBadge
        label={shot.label ?? "01 // TIEU SAU — DURIAN SLICES"}
        align="bottom-left"
        accentColor="#F59E0B"
      />
    </AbsoluteFill>
  );
};

const Shot2_ChipDrop: React.FC<ShotRenderProps> = ({
  shot,
  srcIn = 225,
  srcOut,
  playbackRate = 1,
}) => (
  <AbsoluteFill style={{ backgroundColor: "#050608", overflow: "hidden" }}>
    <SilentPlate
      src={shot.sourceFile!}
      startFrom={srcIn}
      endAt={srcOut}
      playbackRate={playbackRate}
    />
    <ShotTagBadge
      label={shot.label ?? "03 // ROBOT CHIP DROP — U17 QFP-176"}
      align="bottom-left"
    />
  </AbsoluteFill>
);

const Shot2_5Anipang3: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 660,
  srcOut,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const slamY = interpolate(p, [0.15, 0.31, 0.42], [18, -4, 0], {
    ...CLAMP_INTERPOLATE,
    easing: Easing.out(Easing.cubic),
  });
  return (
    <AbsoluteFill style={{ transform: `translate3d(0, ${slamY.toFixed(2)}px, 0)` }}>
      <VerticalPhoneFrame
        src={shot.sourceFile!}
        startFrom={srcIn}
        endAt={srcOut ?? srcIn + durationInFrames}
        rotateYDeg={-2}
        accentColor="#EF4444"
        label={shot.label ?? "04 // GAME FAIL SLAM (9:16)"}
      />
    </AbsoluteFill>
  );
};

const Shot2_6CrabitKorea: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 981,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const brightness = interpolate(p, [0.72, 1], [1.0, 0.55], CLAMP_INTERPOLATE);
  const saturate = interpolate(p, [0.72, 1], [1.0, 0.65], CLAMP_INTERPOLATE);
  const opacity = interpolate(p, [0.79, 1], [1, 0], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#070708",
        overflow: "hidden",
        opacity,
      }}
    >
      <AbsoluteFill style={{ filter: `brightness(${brightness}) saturate(${saturate})` }}>
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      <ShotTagBadge
        label={shot.label ?? "03 // K-FINTECH 3D COMMERCIAL"}
        align="bottom-left"
        accentColor="#38BDF8"
      />
    </AbsoluteFill>
  );
};

const Shot2_7NnvSpringIntro: React.FC<ShotRenderProps> = ({
  shot,
  srcIn = 0,
  srcOut,
  playbackRate = 1,
}) => (
  <AbsoluteFill
    style={{
      backgroundColor: "#060807",
      overflow: "hidden",
    }}
  >
    <AbsoluteFill
      style={{
        transformOrigin: "50% 62%",
        transform: "scale(1.32) translateY(-10%)",
      }}
    >
      <SilentPlate
        src={shot.sourceFile!}
        startFrom={srcIn}
        endAt={srcOut}
        playbackRate={playbackRate}
      />
    </AbsoluteFill>
    <ShotTagBadge
      label={shot.label ?? "01 // NEW NORMAL VEGAN — QUIET BREATH"}
      align="bottom-left"
      accentColor={SHOWREEL_PALETTE.veganSage}
    />
  </AbsoluteFill>
);

const Shot2_8NnvSummerEditorial: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 120,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const textProgress = interpolate(p, [0.03, 0.58], [0, 1], CLAMP_INTERPOLATE);
  const subOpacity = interpolate(p, [0.24, 0.58], [0, 1], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#060807",
        overflow: "hidden",
        fontFamily: SHOWREEL_FONTS.display,
      }}
    >
      <AbsoluteFill style={{ opacity: 0.24, filter: "grayscale(0.95) blur(8px) brightness(0.36)" }}>
        <SilentPlate
          src={shot.sourceFile!}
          startFrom={srcIn}
          endAt={srcOut}
          playbackRate={playbackRate}
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(108deg, rgba(6,8,7,0.9) 0%, rgba(6,8,7,0.62) 50%, rgba(6,8,7,0.88) 100%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: "88px 104px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 64,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 24,
            maxWidth: 740,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div
              style={{
                width: 120,
                height: 120,
                borderRadius: 18,
                overflow: "hidden",
                border: "1px solid rgba(255, 255, 255, 0.18)",
                background:
                  "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.08) 0%, rgba(5,5,7,0.65) 75%)",
                flexShrink: 0,
              }}
            >
              <Canvas
                dpr={1}
                camera={{ position: [0, 0, 4.6], fov: 36 }}
                gl={{
                  antialias: true,
                  alpha: true,
                  preserveDrawingBuffer: true,
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.15,
                }}
              >
                <ambientLight intensity={0.9} color="#D8F3DC" />
                <directionalLight position={[4, 6, 5]} intensity={1.8} color="#FFFFFF" />
                <pointLight position={[-3, -2, 3]} intensity={1.1} color="#52B788" />
                <VeganGlassLogo3D progress={p} themeMode="dark" scale={0.92} />
              </Canvas>
            </div>
            <div
              style={{
                fontFamily: SHOWREEL_FONTS.mono,
                fontSize: 13,
                letterSpacing: "0.18em",
                color: SHOWREEL_PALETTE.veganGlow,
                textTransform: "uppercase",
              }}
            >
              NEW NORMAL VEGAN // SUMMER
            </div>
          </div>

          <EditorialMixText
            as="h2"
            text="Between machines and noise, craft breathes *softly in stillness.*"
            editorialColor={SHOWREEL_PALETTE.veganGlow}
            progress={textProgress}
            style={{
              fontSize: 52,
              lineHeight: 1.16,
              color: "#F5F5F7",
              margin: 0,
            }}
          />
          <p
            style={{
              margin: 0,
              fontSize: 20,
              lineHeight: 1.5,
              color: "rgba(216,243,220,0.72)",
              opacity: subOpacity,
            }}
          >
            Zero camera shake. Natural botanical tempo before the machine accelerates.
          </p>
        </div>

        <div style={{ width: 820, perspective: 1200, flexShrink: 0 }}>
          <div
            style={{
              width: "100%",
              aspectRatio: "16 / 9",
              borderRadius: 16,
              overflow: "hidden",
              border: "1px solid rgba(255, 255, 255, 0.18)",
              boxShadow: "0 36px 80px rgba(0,0,0,0.72)",
              transform: "rotateX(6deg) rotateY(-10deg) translateZ(16px)",
              backfaceVisibility: "hidden",
            }}
          >
            <SilentPlate
              src={shot.sourceFile!}
              startFrom={srcIn}
              endAt={srcOut}
              playbackRate={playbackRate}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Shot2_9NnvAutumnThreshold: React.FC<ShotRenderProps> = ({
  shot,
  durationInFrames,
  srcIn = 60,
  srcOut,
  playbackRate = 1,
}) => {
  const f = useCurrentFrame();
  const p = normalizedProgress(f, durationInFrames);
  const enterOpacity = interpolate(p, [0, 0.14], [0, 1], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill style={{ backgroundColor: "#060807", overflow: "hidden", opacity: enterOpacity }}>
      <SilentPlate
        src={shot.sourceFile!}
        startFrom={srcIn}
        endAt={srcOut}
        playbackRate={playbackRate}
      />
      <ShotTagBadge
        label={shot.label ?? "NEW NORMAL VEGAN // AUTUMN"}
        align="bottom-left"
        accentColor={SHOWREEL_PALETTE.veganSage}
      />
    </AbsoluteFill>
  );
};

export const BEAT2_SHOT_REGISTRY: Readonly<Record<string, React.FC<ShotRenderProps>>> = {
  "2.7": Shot2_7NnvSpringIntro,
  "2.8": Shot2_8NnvSummerEditorial,
  "2.chip": Shot2_ChipDrop,
  "2.5": Shot2_5Anipang3,
  "2.1": Shot2_1AutoBanner,
  "2.2": Shot2_2AveNlePipeline,
  "2.3": Shot2_3AveFiveNodeDag,
  "2.4": Shot2_4ChaiMeritz,
  "2.6": Shot2_6CrabitKorea,
  "2.9": Shot2_9NnvAutumnThreshold,
};

const Beat2ShotRunner: React.FC<{ shot: ComputedShot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const Component = BEAT2_SHOT_REGISTRY[shot.id];
  if (!Component) {
    throw new Error(`Beat2CanvasStories: missing SHOT_REGISTRY entry for "${shot.id}".`);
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

export const Beat2CanvasStories: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "transparent" }}>
    {BEAT2_SCHEDULE.map((shot) => (
      <Sequence
        key={shot.id}
        from={shot.startFrame}
        durationInFrames={shot.renderDuration}
      >
        <Beat2ShotRunner shot={shot} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
