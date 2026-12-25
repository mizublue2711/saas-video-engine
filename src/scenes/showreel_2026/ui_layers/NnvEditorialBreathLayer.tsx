/**
 * NnvEditorialBreathLayer.tsx
 * Showreel 2026 — Track A (Window 1: Remotion UI Builder)
 *
 * Quiet editorial breathing room for https://new-normal-vegan.thuyvux.site/
 * using clean Tier-1 CAPITAL-RESOURCES/registry/ components:
 *   - EditorialMixText.tsx (Space Grotesk + Newsreader Italic + Hangul Safe Guard)
 *   - VeganGlassLogo3D.tsx (refractive physical glass botanical N logo)
 *
 * GUARDRAIL: ZERO beat bounce / ZERO camera shake / ZERO jitter.
 * Frames the vertical 1080x1920 cliff-water clip inside a static 3D GlassSlate
 * beside tranquil editorial typography and the 3D glass emblem.
 */

import React from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import {
  AbsoluteFill,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { EditorialMixText } from "./adapted/EditorialMixText";
import { VeganGlassLogo3D } from "./adapted/VeganGlassLogo3D";
import {
  CLAMP_INTERPOLATE,
  SHOWREEL_FONTS,
  SHOWREEL_PALETTE,
} from "./adapted/tokens";

export const NNV_EDITORIAL_BREATH_DURATION_FRAMES = 150;

export const NnvEditorialBreathLayer: React.FC = () => {
  const frame = useCurrentFrame();

  // Gentle linear editorial progress (zero spring bounce, zero beat pulse)
  const progress = interpolate(
    frame,
    [0, NNV_EDITORIAL_BREATH_DURATION_FRAMES - 1],
    [0, 1],
    CLAMP_INTERPOLATE
  );

  const textProgress = interpolate(frame, [4, 62], [0, 1], CLAMP_INTERPOLATE);
  const subOpacity = interpolate(frame, [28, 66], [0, 1], CLAMP_INTERPOLATE);
  const slateOpacity = interpolate(frame, [0, 24], [0, 1], CLAMP_INTERPOLATE);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#060807",
        overflow: "hidden",
        fontFamily: SHOWREEL_FONTS.display,
      }}
    >
      {/* Calm full-moon night background plate (muted volume={0}) */}
      <AbsoluteFill style={{ opacity: 0.34 }}>
        <OffthreadVideo
          src={staticFile("assets/showreel_2026/staged_clips/transcoded_nnv_full_moon_night.mp4")}
          muted
          volume={0}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      {/* Soft obsidian botanical gradient wash */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(108deg, rgba(6,8,7,0.88) 0%, rgba(6,8,7,0.58) 52%, rgba(6,8,7,0.84) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Main tranquil two-column editorial spread */}
      <div
        style={{
          position: "absolute",
          inset: "88px 110px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 72,
        }}
      >
        {/* Left: Editorial Typography + 3D Refractive VeganGlassLogo3D */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 28,
            maxWidth: 780,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            {/* Compact R3F Canvas matching repo convention (no @remotion/three installed) */}
            <div
              style={{
                width: 124,
                height: 124,
                borderRadius: 18,
                overflow: "hidden",
                border: "1px solid rgba(167, 243, 208, 0.22)",
                background:
                  "radial-gradient(circle at 50% 45%, rgba(82,183,136,0.16) 0%, rgba(6,8,7,0.55) 75%)",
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
                <ambientLight intensity={0.85} color="#ecfdf5" />
                <directionalLight position={[4, 5, 6]} intensity={2.2} color="#d8f3dc" />
                <directionalLight position={[-4, -2, 3]} intensity={1.1} color="#52b788" />
                <pointLight position={[0, 1.5, 2.5]} intensity={1.4} color="#a7f3d0" />
                <VeganGlassLogo3D
                  progress={progress}
                  themeMode="dark"
                  glassColor={SHOWREEL_PALETTE.veganGlass}
                  attenuationColor={SHOWREEL_PALETTE.veganSage}
                  flowColor={SHOWREEL_PALETTE.veganGlow}
                  flowIntensity={0.72}
                  showHaloRing
                  scale={0.72}
                  rotation={[0.08, -0.22 + progress * 0.35, 0]}
                />
              </Canvas>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span
                style={{
                  fontFamily: SHOWREEL_FONTS.mono,
                  fontSize: 12,
                  letterSpacing: "0.22em",
                  color: SHOWREEL_PALETTE.veganGlow,
                }}
              >
                NEW NORMAL VEGAN // QUIET BREATH
              </span>
              <span
                style={{
                  fontFamily: SHOWREEL_FONTS.mono,
                  fontSize: 11.5,
                  letterSpacing: "0.1em",
                  color: SHOWREEL_PALETTE.textMuted,
                }}
              >
                new-normal-vegan.thuyvux.site
              </span>
            </div>
          </div>

          <EditorialMixText
            as="h1"
            lang="en"
            text="Between machines and noise, craft *breathes softly* in stillness."
            editorialColor={SHOWREEL_PALETTE.veganGlow}
            progress={textProgress}
            style={{
              fontSize: 64,
              fontWeight: 500,
              lineHeight: 1.12,
              letterSpacing: "-0.025em",
              margin: 0,
              color: "#F3F7F4",
            }}
          />

          <div
            style={{
              opacity: subOpacity,
              borderLeft: `1.5px solid ${SHOWREEL_PALETTE.veganSage}`,
              paddingLeft: 20,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <EditorialMixText
              as="p"
              lang="ko"
              text="고요한 물결 위에서 *자연의 결*을 다시 읽다."
              editorialColor={SHOWREEL_PALETTE.veganGlow}
              disableItalicForKorean
              progress={interpolate(frame, [30, 72], [0, 1], CLAMP_INTERPOLATE)}
              style={{
                fontSize: 22,
                lineHeight: 1.5,
                margin: 0,
                color: "rgba(243,247,244,0.82)",
              }}
            />
            <span
              style={{
                fontFamily: SHOWREEL_FONTS.mono,
                fontSize: 11,
                letterSpacing: "0.16em",
                color: SHOWREEL_PALETTE.textMuted,
              }}
            >
              NO BEAT SHAKE // STATIC EDITORIAL FRAME // 1080×1920 IN GLASS SLATE
            </span>
          </div>
        </div>

        {/* Right: Vertical 1080x1920 clip framed in layered 3D GlassSlate */}
        <div
          style={{
            opacity: slateOpacity,
            perspective: "1000px",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              position: "relative",
              width: 446,
              height: 786,
              transformStyle: "preserve-3d",
              // Strictly non-zero rotateXDeg (4°), calm static stillness
              transform: "rotateX(4deg) rotateY(-9deg)",
            }}
          >
            {/* Layer 0: Soft shadow backing glass (translateZ 0px) */}
            <div
              style={{
                position: "absolute",
                inset: -14,
                borderRadius: 28,
                background: "rgba(82, 183, 136, 0.08)",
                border: "1px solid rgba(167, 243, 208, 0.16)",
                transform: "translateZ(0px)",
                backfaceVisibility: "hidden",
              }}
            />

            {/* Layer 1: Primary Frosted GlassSlate Frame (translateZ 4px, blur 8px < 10px) */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 22,
                padding: 12,
                background:
                  "linear-gradient(155deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.03) 100%)",
                border: "1px solid rgba(216, 243, 220, 0.28)",
                boxShadow: "0 38px 80px rgba(0,0,0,0.7)",
                backdropFilter: "blur(8px)",
                transform: "translateZ(4px)",
                backfaceVisibility: "hidden",
              }}
            >
              {/* Layer 2: Vertical 1080x1920 video plate (muted volume={0}) */}
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  height: "100%",
                  borderRadius: 14,
                  overflow: "hidden",
                  backgroundColor: "#040504",
                  transform: "translateZ(4px)",
                  backfaceVisibility: "hidden",
                }}
              >
                <OffthreadVideo
                  src={staticFile(
                    "assets/showreel_2026/staged_clips/transcoded_nnv_water_flowing_cliff.mp4"
                  )}
                  muted
                  volume={0}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />

                {/* Minimal top hairline caption inside glass slate */}
                <div
                  style={{
                    position: "absolute",
                    top: 16,
                    left: 16,
                    right: 16,
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: SHOWREEL_FONTS.mono,
                    fontSize: 10,
                    letterSpacing: "0.14em",
                    color: "rgba(243,247,244,0.82)",
                  }}
                >
                  <span>PLATE // CLIFF WATER</span>
                  <span>9:16 NATIVE</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default NnvEditorialBreathLayer;
