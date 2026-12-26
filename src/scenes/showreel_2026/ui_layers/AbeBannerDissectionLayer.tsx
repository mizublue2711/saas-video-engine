/**
 * AbeBannerDissectionLayer.tsx
 * Showreel 2026 — Track A (Window 1: Remotion UI Builder)
 *
 * Dissects https://auto-banner-engine.artificialcraft.space/ using clean adapted
 * CAPITAL-RESOURCES/registry/ components:
 *   - banner-keepsake-suite (11-ratio contract, 3D folder lid opening, 180° card flip)
 *   - BentoGrid.tsx + BatchProductionModal.tsx (adapted deterministic metrics + 200 OK webhook)
 *
 * 150 frames @ 30fps (5.0s):
 *   - f0..f65:   3D keepsake folder opens its lid (rotateX 16° -> -116°) via spring({ damping: 26 }).
 *   - f45..f150: Multi-ratio cards (16:9 / 9:16 / 1:1) separate along Z/X axes with >= 2px strata.
 *   - f85..f135: Hero card executes a clean 180° Y-flip revealing safe-zone telemetry specs.
 */

import React from "react";
import {
  AbsoluteFill,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  ALL_RATIO_TAGS,
  KEEPSAKE_SUITE_META,
  PRIMARY_BANNER_PLACEMENTS,
  type BannerPlacementSpec,
} from "./adapted/KeepsakeBannerData";
import { BentoGridAdapted } from "./adapted/BentoGridAdapted";
import {
  CLAMP_INTERPOLATE,
  SHOWREEL_FONTS,
  SHOWREEL_PALETTE,
  SPRING_ORBIT_CONFIG,
} from "./adapted/tokens";

export const ABE_BANNER_DISSECTION_DURATION_FRAMES = 150;

const RATIO_CARD_DIMS: Record<"16:9" | "9:16" | "1:1" | "4:5", { w: number; h: number }> = {
  "16:9": { w: 420, h: 236 },
  "9:16": { w: 204, h: 362 },
  "1:1": { w: 278, h: 278 },
  "4:5": { w: 240, h: 300 },
};

const PlacementFlipCard: React.FC<{
  spec: BannerPlacementSpec;
  index: number;
  unfoldProgress: number;
  flipDeg: number;
}> = ({ spec, index, unfoldProgress, flipDeg }) => {
  const dims = RATIO_CARD_DIMS[spec.ratioLabel];
  const spreadX = (index - 1) * 320 * unfoldProgress;
  const spreadY = (index === 0 ? -36 : index === 1 ? 10 : 8) * unfoldProgress;
  // Strictly pushed in front of folder tray (-68px) so rotateX/rotateY flips NEVER slice tray!
  const zOffset = 68 + index * 24;
  const tiltX = 5 + index * 1.5; // Strictly non-zero rotateXDeg
  const tiltY = (index - 1) * -4;

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: dims.w,
        height: dims.h,
        marginLeft: -dims.w / 2,
        marginTop: -dims.h / 2,
        transformStyle: "preserve-3d",
        transform: `translate3d(${spreadX}px, ${spreadY}px, ${zOffset}px) rotateX(${tiltX}deg) rotateY(${tiltY + flipDeg}deg)`,
      }}
    >
      {/* Front Face (translateZ +2px) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: "translateZ(2px)",
          backfaceVisibility: "hidden",
          borderRadius: 14,
          overflow: "hidden",
          border: "1px solid rgba(255, 255, 255, 0.20)",
          backgroundColor: "#0A0C12",
          boxShadow: `0 22px 48px rgba(0,0,0,0.68), 0 0 24px ${spec.accentColor}33`,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            height: 28,
            padding: "0 10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: "rgba(9,10,14,0.92)",
            borderBottom: `1px solid ${spec.accentColor}44`,
            fontFamily: SHOWREEL_FONTS.mono,
            fontSize: 10.5,
          }}
        >
          <span style={{ color: spec.accentColor, fontWeight: 700 }}>{spec.ratioLabel}</span>
          <span style={{ color: SHOWREEL_PALETTE.textSecondary }}>
            {spec.width}×{spec.height}
          </span>
        </div>

        <div style={{ position: "relative", flex: 1, overflow: "hidden" }}>
          {spec.previewClip && (
            <OffthreadVideo
              src={staticFile(spec.previewClip)}
              muted
              volume={0}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          )}
          {/* Safe-zone hairline frame */}
          <div
            style={{
              position: "absolute",
              inset: 10,
              border: "1px dashed rgba(255, 255, 255, 0.22)",
              borderRadius: 6,
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 10,
              bottom: 10,
              padding: "3px 8px",
              borderRadius: 6,
              backgroundColor: "rgba(7,7,8,0.86)",
              border: "1px solid rgba(255, 255, 255, 0.16)",
              fontFamily: SHOWREEL_FONTS.mono,
              fontSize: 10,
              color: SHOWREEL_PALETTE.textPrimary,
            }}
          >
            {spec.label}
          </div>
        </div>
      </div>

      {/* Back Face — 180° Telemetry Specs (translateZ -2px rotateY(180deg)) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: "translateZ(-2px) rotateY(180deg)",
          backfaceVisibility: "hidden",
          borderRadius: 14,
          padding: 16,
          background:
            "linear-gradient(155deg, rgba(16,18,28,0.98) 0%, rgba(8,9,14,0.98) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.20)",
          boxShadow: `0 22px 48px rgba(0,0,0,0.72), 0 0 28px ${spec.accentColor}44`,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          fontFamily: SHOWREEL_FONTS.mono,
        }}
      >
        <div>
          <div style={{ fontSize: 10, color: spec.accentColor, letterSpacing: "0.14em" }}>
            AD SPECS // {spec.ratioLabel}
          </div>
          <div
            style={{
              marginTop: 4,
              fontFamily: SHOWREEL_FONTS.display,
              fontSize: 18,
              fontWeight: 700,
              color: SHOWREEL_PALETTE.textPrimary,
            }}
          >
            {spec.label}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 11.5 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: SHOWREEL_PALETTE.textMuted }}>DIM</span>
            <span style={{ color: SHOWREEL_PALETTE.textPrimary }}>
              {spec.width}×{spec.height}
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: SHOWREEL_PALETTE.textMuted }}>WEIGHT</span>
            <span style={{ color: SHOWREEL_PALETTE.textPrimary }}>{spec.fileWeight}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: SHOWREEL_PALETTE.textMuted }}>SAFE ZONE</span>
            <span style={{ color: SHOWREEL_PALETTE.accentEmerald, fontWeight: 700 }}>
              {KEEPSAKE_SUITE_META.statusPassed}
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: SHOWREEL_PALETTE.textMuted }}>WATERMARK</span>
            <span style={{ color: SHOWREEL_PALETTE.textPrimary }}>
              {KEEPSAKE_SUITE_META.watermarkCompliant}
            </span>
          </div>
        </div>

        <div
          style={{
            padding: "5px 8px",
            borderRadius: 6,
            backgroundColor: "rgba(16,185,129,0.14)",
            border: "1px solid rgba(255, 255, 255, 0.18)",
            color: SHOWREEL_PALETTE.accentEmerald,
            fontSize: 10,
            textAlign: "center",
            fontWeight: 700,
          }}
        >
          READY // PSD + PNG
        </div>
      </div>
    </div>
  );
};

export const AbeBannerDissectionLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = interpolate(
    frame,
    [0, ABE_BANNER_DISSECTION_DURATION_FRAMES - 1],
    [0, 1],
    CLAMP_INTERPOLATE
  );

  // 3D folder lid opening via spring({ damping: 26 })
  const lidSpring = spring({ frame: Math.max(0, frame - 8), fps, config: SPRING_ORBIT_CONFIG });
  const lidRotateX = interpolate(lidSpring, [0, 1], [14, -116], CLAMP_INTERPOLATE);

  // Cards fan-out & explode across multi-ratio Z layers
  const unfoldSpring = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: SPRING_ORBIT_CONFIG,
  });

  // Hero 9:16 card executes clean 180° flip to expose AD SPECS telemetry
  const flipSpring = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: SPRING_ORBIT_CONFIG,
  });
  const heroFlipDeg = interpolate(flipSpring, [0, 1], [0, 180], CLAMP_INTERPOLATE);

  const stageYaw = interpolate(frame, [0, 150], [-10, 6], CLAMP_INTERPOLATE);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: SHOWREEL_PALETTE.bgVoid,
        overflow: "hidden",
        fontFamily: SHOWREEL_FONTS.display,
      }}
    >
      {/* Subtle dark architectural gradient backdrop */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 35% 45%, rgba(255,255,255,0.06) 0%, rgba(5,5,7,0.94) 58%, #050507 100%)",
        }}
      />

      {/* Subtle blueprint grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      {/* Header */}
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 72,
          right: 72,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 20,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span
            style={{
              fontFamily: SHOWREEL_FONTS.mono,
              fontSize: 12,
              letterSpacing: "0.18em",
              color: SHOWREEL_PALETTE.accentLavender,
            }}
          >
            AUTO-BANNER-ENGINE // KEEPSAKE DISSECTION
          </span>
          <span
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: SHOWREEL_PALETTE.textPrimary,
              letterSpacing: "-0.02em",
            }}
          >
            {KEEPSAKE_SUITE_META.title}
          </span>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          {ALL_RATIO_TAGS.slice(0, 5).map((tag) => (
            <span
              key={tag}
              style={{
                fontFamily: SHOWREEL_FONTS.mono,
                fontSize: 11,
                padding: "5px 10px",
                borderRadius: 6,
                backgroundColor: "rgba(18,20,28,0.85)",
                border: `1px solid ${SHOWREEL_PALETTE.borderHairline}`,
                color: SHOWREEL_PALETTE.textSecondary,
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Main Split Stage: Left 3D Keepsake Folder + Multi-Ratio Flip Cards | Right BentoGrid */}
      <div
        style={{
          position: "absolute",
          inset: "128px 64px 56px 64px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 40,
        }}
      >
        {/* Left: 3D Folder Assembly */}
        <div
          style={{
            position: "relative",
            flex: 1,
            height: "100%",
            perspective: "1000px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              position: "relative",
              width: 820,
              height: 490,
              transformStyle: "preserve-3d",
              transform: `rotateX(12deg) rotateY(${stageYaw}deg)`,
            }}
          >
            {/* Folder Base Tray (pushed deep to translateZ -68px) */}
            <div
              style={{
                position: "absolute",
                inset: "30px 40px",
                borderRadius: 20,
                background:
                  "linear-gradient(155deg, rgba(20,22,32,0.96) 0%, rgba(10,11,16,0.98) 100%)",
                border: `1.5px solid ${SHOWREEL_PALETTE.borderStrong}`,
                transform: "translateZ(-68px)",
                backfaceVisibility: "hidden",
                boxShadow: "0 36px 80px rgba(0,0,0,0.75)",
              }}
            />

            {/* Folder Lid hinged behind tray at translateZ -64px (never static at rotateX 0°, never clips cards) */}
            <div
              style={{
                position: "absolute",
                left: 40,
                right: 40,
                top: 30,
                height: 220,
                transformOrigin: "50% 0%",
                transformStyle: "preserve-3d",
                transform: `translateZ(-64px) rotateX(${lidRotateX}deg)`,
                backfaceVisibility: "hidden",
                borderRadius: "20px 20px 10px 10px",
                background:
                  "linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(14,16,20,0.96) 100%)",
                border: "1px solid rgba(255, 255, 255, 0.18)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 32px",
                fontFamily: SHOWREEL_FONTS.mono,
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: SHOWREEL_PALETTE.accentCyan, letterSpacing: "0.14em" }}>
                  {KEEPSAKE_SUITE_META.sourceBadge}
                </div>
                <div
                  style={{
                    fontFamily: SHOWREEL_FONTS.display,
                    fontSize: 22,
                    fontWeight: 700,
                    color: SHOWREEL_PALETTE.textPrimary,
                    marginTop: 4,
                  }}
                >
                  {KEEPSAKE_SUITE_META.coverBadge}
                </div>
              </div>
              <span
                style={{
                  fontSize: 11,
                  padding: "5px 10px",
                  borderRadius: 999,
                  border: "1px solid rgba(255, 255, 255, 0.24)",
                  color: SHOWREEL_PALETTE.accentCyan,
                }}
              >
                {KEEPSAKE_SUITE_META.flipHint}
              </span>
            </div>

            {/* Exploded Multi-Ratio Cards (16:9, 9:16 [flips 180°], 1:1) */}
            {PRIMARY_BANNER_PLACEMENTS.map((spec, idx) => (
              <PlacementFlipCard
                key={spec.id}
                spec={spec}
                index={idx}
                unfoldProgress={unfoldSpring}
                flipDeg={idx === 1 ? heroFlipDeg : 0}
              />
            ))}
          </div>
        </div>

        {/* Right: Deterministic Bento Metrics + Batch Webhook Status */}
        <div
          style={{
            width: 490,
            perspective: "1000px",
            transformStyle: "preserve-3d",
            transform: "rotateX(5deg) rotateY(-8deg)",
          }}
        >
          <BentoGridAdapted progress={progress} width={490} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default AbeBannerDissectionLayer;
