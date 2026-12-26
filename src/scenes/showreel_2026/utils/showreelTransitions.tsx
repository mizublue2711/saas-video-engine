/**
 * showreelTransitions.tsx
 * Deterministic visual wrappers, real 8-12f overlapping transition bridges,
 * and SilentPlate audio-lock helper.
 *
 * V2 FIX:
 * - ZERO black dips on shot cuts (outgoing layer stays opaque underneath while
 *   incoming layer slides/zooms cleanly on top with velocity blur < 8px).
 * - Uses SNAPPY_RISE_EASE / WHIP_DROP_EASE from motionCurves.ts.
 */

import React from "react";
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  interpolate,
  staticFile,
} from "remotion";
import {
  CLAMP_INTERPOLATE,
  SHOWREEL_FONTS,
  SHOWREEL_PALETTE,
} from "../ui_layers/adapted/tokens";
import type { ComputedShot, FlowKind } from "../showreelTimeline";
import {
  SNAPPY_RISE_EASE,
  WHIP_DROP_EASE,
  velocityBlurPx,
} from "./motionCurves";

/**
 * Normalized progress p in [0, 1] for any shot duration.
 * Changing `dur` in showreelTimeline.ts scales all internal motion cleanly.
 */
export function normalizedProgress(
  frame: number,
  durationInFrames: number,
): number {
  return Math.max(0, Math.min(1, frame / Math.max(1, durationInFrames - 1)));
}

export interface ShotRenderProps {
  shot: ComputedShot;
  durationInFrames: number;
  srcIn?: number;
  srcOut?: number;
  reversed?: boolean;
  playbackRate?: number;
}

export interface SilentPlateProps {
  src: string;
  startFrom?: number;
  endAt?: number;
  playbackRate?: number;
  reversed?: boolean;
  style?: React.CSSProperties;
}

export const SilentPlate: React.FC<SilentPlateProps> = ({
  src,
  startFrom,
  endAt,
  playbackRate = 1,
  style,
}) => (
  <OffthreadVideo
    src={staticFile(src)}
    startFrom={startFrom}
    endAt={endAt}
    playbackRate={playbackRate}
    muted
    volume={0}
    style={{
      width: "100%",
      height: "100%",
      objectFit: "cover",
      ...style,
    }}
  />
);

export function safeBlurPx(value: number): number {
  return Math.max(0, Math.min(7.5, value));
}

export type WhipDirection = "left" | "right" | "up" | "down";

/**
 * (a) Motion-matched Directional Whip/Slide Bridge (8–10f overlap).
 * ZERO black dip: outgoing layer stays opacity=1 underneath while incoming
 * slides briskly over top with deterministic velocity blur.
 */
export const DirectionalWhipBridge: React.FC<{
  frame: number;
  duration: number;
  overlap?: number;
  direction?: WhipDirection;
  mode: "in" | "out" | "both";
  children: React.ReactNode;
}> = ({
  frame,
  duration,
  overlap = 8,
  direction = "left",
  mode,
  children,
}) => {
  const signX = direction === "left" ? -1 : direction === "right" ? 1 : 0;
  const signY = direction === "up" ? -1 : direction === "down" ? 1 : 0;

  const sampleOffset = (fr: number): { tx: number; ty: number } => {
    let tx = 0;
    let ty = 0;
    if ((mode === "in" || mode === "both") && fr < overlap) {
      const p = interpolate(fr, [0, overlap], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: SNAPPY_RISE_EASE,
      });
      tx += -signX * (1 - p) * 20;
      ty += -signY * (1 - p) * 14;
    }
    const outStart = duration - overlap;
    if ((mode === "out" || mode === "both") && fr >= outStart) {
      const p = interpolate(fr, [outStart, duration], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: WHIP_DROP_EASE,
      });
      tx += signX * p * 12;
      ty += signY * p * 10;
    }
    return { tx, ty };
  };

  const now = sampleOffset(frame);
  const prev = sampleOffset(Math.max(0, frame - 1));
  const distNow = Math.hypot(now.tx - prev.tx, now.ty - prev.ty) * 14;
  const blur = safeBlurPx(velocityBlurPx(distNow, 0, 0.08, 5.5));

  // Incoming fades swiftly from 0.25 -> 1 over first 4 frames (outgoing stays 1.0 underneath!)
  const inOpacity =
    (mode === "in" || mode === "both") && frame < overlap
      ? interpolate(frame, [0, Math.min(4, overlap)], [0.35, 1], CLAMP_INTERPOLATE)
      : 1;

  const edgeProgress =
    (mode === "in" || mode === "both") && frame < overlap
      ? interpolate(frame, [0, overlap], [0, 1], {
          ...CLAMP_INTERPOLATE,
          easing: SNAPPY_RISE_EASE,
        })
      : -1;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${now.tx.toFixed(2)}%, ${now.ty.toFixed(2)}%) scale(${blur > 0.2 ? 1.04 : 1})`,
          filter: blur > 0.1 ? `blur(${blur.toFixed(2)}px)` : undefined,
          opacity: inOpacity,
        }}
      >
        {children}
      </AbsoluteFill>
      {edgeProgress > 0.02 && edgeProgress < 0.96 && (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              ...(signX !== 0
                ? {
                    top: 0,
                    bottom: 0,
                    left: `${(signX < 0 ? 100 - edgeProgress * 100 : edgeProgress * 100).toFixed(1)}%`,
                    width: 2,
                  }
                : {
                    left: 0,
                    right: 0,
                    top: `${(signY < 0 ? 100 - edgeProgress * 100 : edgeProgress * 100).toFixed(1)}%`,
                    height: 2,
                  }),
              backgroundColor: "rgba(255, 255, 255, 0.55)",
              boxShadow: "0 0 8px rgba(255, 255, 255, 0.25)",
              opacity: interpolate(edgeProgress, [0, 0.2, 0.85, 1], [0, 0.72, 0.72, 0], CLAMP_INTERPOLATE),
            }}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/**
 * (b) Concentric Zoom-Through Bridge (8–10f overlap).
 * ZERO black dip: outgoing stays 1.0 underneath, incoming zooms in cleanly over top.
 */
export const ConcentricZoomBridge: React.FC<{
  frame: number;
  duration: number;
  overlap?: number;
  mode: "in" | "out" | "both";
  children: React.ReactNode;
}> = ({ frame, duration, overlap = 8, mode, children }) => {
  let scale = 1;
  let opacity = 1;
  let ringP = -1;

  if ((mode === "in" || mode === "both") && frame < overlap) {
    const p = interpolate(frame, [0, overlap], [0, 1], {
      ...CLAMP_INTERPOLATE,
      easing: SNAPPY_RISE_EASE,
    });
    scale = interpolate(p, [0, 1], [0.90, 1.0], CLAMP_INTERPOLATE);
    opacity = interpolate(frame, [0, Math.min(4, overlap)], [0.35, 1], CLAMP_INTERPOLATE);
    ringP = p;
  }

  const outStart = duration - overlap;
  if ((mode === "out" || mode === "both") && frame >= outStart) {
    const p = interpolate(frame, [outStart, duration], [0, 1], {
      ...CLAMP_INTERPOLATE,
      easing: WHIP_DROP_EASE,
    });
    scale *= interpolate(p, [0, 1], [1.0, 1.28], CLAMP_INTERPOLATE);
  }

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${scale.toFixed(4)})`, opacity }}>
        {children}
      </AbsoluteFill>
      {ringP > 0.02 && ringP < 0.96 && (
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: 360,
              height: 360,
              borderRadius: "50%",
              border: "1px solid rgba(255, 255, 255, 0.42)",
              boxShadow: "0 0 10px rgba(255, 255, 255, 0.16)",
              transform: `scale(${interpolate(ringP, [0, 1], [0.35, 3.4], CLAMP_INTERPOLATE).toFixed(3)})`,
              opacity: interpolate(ringP, [0, 0.18, 0.82, 1], [0, 0.65, 0.35, 0], CLAMP_INTERPOLATE),
            }}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/**
 * (b2) Matched Y-Axis Spin Bridge (10f overlap).
 * Connects rotating 3D objects (e.g. Closed Carton Box -> VibePath Globe) along
 * the same continuous Y-axis spin direction with velocity blur strictly < 8px.
 */
export const MatchedYSpinBridge: React.FC<{
  frame: number;
  duration: number;
  overlap?: number;
  mode: "in" | "out" | "both";
  children: React.ReactNode;
}> = ({ frame, duration, overlap = 10, mode, children }) => {
  const sampleRotY = (fr: number): number => {
    let ry = 0;
    if ((mode === "in" || mode === "both") && fr < overlap) {
      const p = interpolate(fr, [0, overlap], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: Easing.out(Easing.cubic),
      });
      ry += (1 - p) * 55;
    }
    const outStart = duration - overlap;
    if ((mode === "out" || mode === "both") && fr >= outStart) {
      const p = interpolate(fr, [outStart, duration], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: Easing.in(Easing.cubic),
      });
      ry -= p * 55;
    }
    return ry;
  };

  const ryNow = sampleRotY(frame);
  const ryPrev = sampleRotY(Math.max(0, frame - 1));
  const blur = safeBlurPx(velocityBlurPx(ryNow * 6, ryPrev * 6, 0.09, 6.2));
  const inOpacity =
    (mode === "in" || mode === "both") && frame < overlap
      ? interpolate(frame, [0, Math.min(4, overlap)], [0.35, 1], CLAMP_INTERPOLATE)
      : 1;

  const isSpinning = Math.abs(ryNow) > 0.05 || blur > 0.15;

  return (
    <AbsoluteFill style={{ overflow: "hidden", perspective: 1000 }}>
      <AbsoluteFill
        style={{
          transform: isSpinning
            ? `rotateX(4deg) rotateY(${ryNow.toFixed(2)}deg) scale(1.08)`
            : undefined,
          filter: blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : undefined,
          backfaceVisibility: "hidden",
          opacity: inOpacity,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * (c) Clean Geometric / Iris Wipe (10–12f overlap).
 * Uses a razor-sharp CSS clip-path circle or diagonal reveal bordered by a <= 2px hairline.
 */
export const GeometricIrisWipe: React.FC<{
  progress: number;
  shape?: "circle" | "diagonal";
  accentColor?: string;
  children: React.ReactNode;
}> = ({
  progress,
  shape = "circle",
  accentColor = "rgba(255, 255, 255, 0.55)",
  children,
}) => {
  const p = Math.max(0, Math.min(1, progress));
  const eased = Easing.inOut(Easing.cubic)(p);
  const active = p > 0.005 && p < 0.995;

  const clipPath = !active
    ? undefined
    : shape === "circle"
      ? `circle(${(eased * 125).toFixed(2)}% at 50% 50%)`
      : `polygon(0% 0%, ${(eased * 130).toFixed(1)}% 0%, ${(Math.max(0, eased * 130 - 18)).toFixed(1)}% 100%, 0% 100%)`;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ clipPath }}>{children}</AbsoluteFill>
      {active && shape === "circle" && (
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: `${(eased * 2200).toFixed(1)}px`,
              height: `${(eased * 2200).toFixed(1)}px`,
              borderRadius: "50%",
              border: `2px solid ${accentColor}`,
              boxShadow: `0 0 14px ${accentColor}99`,
              opacity: interpolate(p, [0, 0.15, 0.85, 1], [0, 0.9, 0.7, 0], CLAMP_INTERPOLATE),
            }}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/**
 * (d) Edge-welded Vertical Top-to-Bottom Falling Push Bridge (8–12f overlap).
 * Uses a single shared Expo curve so outgoing bottom/top and incoming bottom
 * stay mathematically welded with ZERO gap, ZERO cross-dissolve, and vertical-only
 * velocity motion blur strictly capped < 8px (max 7.5px).
 */
export const FALL_CHAIN_EASE = Easing.inOut(Easing.exp);

export const VerticalFallPushBridge: React.FC<{
  frame: number;
  duration: number;
  overlap?: number;
  travelPx?: number;
  mode: "in" | "out" | "both";
  children: React.ReactNode;
}> = ({
  frame,
  duration,
  overlap = 10,
  travelPx = 1080,
  mode,
  children,
}) => {
  const reactId = React.useId();
  const filterId = `vfall-blur-${reactId.replace(/:/g, "")}`;
  const safeOverlap = Math.max(8, Math.min(12, overlap));

  const sampleTy = (fr: number): number => {
    let ty = 0;
    if ((mode === "in" || mode === "both") && fr < safeOverlap) {
      const p = interpolate(fr, [0, safeOverlap], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: FALL_CHAIN_EASE,
      });
      ty += (p - 1) * travelPx;
    }
    const outStart = duration - safeOverlap;
    if ((mode === "out" || mode === "both") && fr >= outStart) {
      const p = interpolate(fr, [outStart, duration], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: FALL_CHAIN_EASE,
      });
      ty += p * travelPx;
    }
    return ty;
  };

  const tyNow = sampleTy(frame);
  const tyPrev = sampleTy(Math.max(0, frame - 1));
  const blurY = safeBlurPx(velocityBlurPx(tyNow, tyPrev, 0.032, 7.2));

  const inTransition =
    ((mode === "in" || mode === "both") && frame < safeOverlap) ||
    ((mode === "out" || mode === "both") && frame >= duration - safeOverlap);

  const seamOpacity =
    (mode === "in" || mode === "both") && frame < safeOverlap
      ? interpolate(
          frame,
          [0, 2, safeOverlap - 2, safeOverlap],
          [0, 0.72, 0.72, 0],
          CLAMP_INTERPOLATE,
        )
      : 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {blurY > 0.15 && (
        <svg
          width="0"
          height="0"
          style={{ position: "absolute", pointerEvents: "none" }}
        >
          <defs>
            <filter id={filterId} x="0%" y="-10%" width="100%" height="120%">
              <feGaussianBlur in="SourceGraphic" stdDeviation={`0 ${blurY.toFixed(2)}`} />
            </filter>
          </defs>
        </svg>
      )}
      <AbsoluteFill
        style={{
          transform: `translate3d(0, ${tyNow.toFixed(2)}px, 0)`,
          filter: blurY > 0.15 ? `url(#${filterId})` : undefined,
          willChange: inTransition ? "transform" : undefined,
        }}
      >
        {children}
      </AbsoluteFill>
      {seamOpacity > 0.01 && (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${Math.max(0, Math.min(1080, tyNow + travelPx)).toFixed(1)}px`,
              height: 2,
              backgroundColor: "rgba(255, 255, 255, 0.55)",
              boxShadow: "0 0 10px rgba(255, 255, 255, 0.28)",
              opacity: seamOpacity,
            }}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

export const ShockwaveRing: React.FC<{
  progress: number;
  color?: string;
}> = ({ progress, color = "rgba(255, 255, 255, 0.55)" }) => {
  if (progress <= 0 || progress >= 1) return null;
  const scale = interpolate(progress, [0, 1], [0.25, 3.1], CLAMP_INTERPOLATE);
  const opacity = interpolate(progress, [0, 0.15, 1], [0, 0.62, 0], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: 480,
          height: 480,
          borderRadius: "50%",
          border: `1px solid ${color}`,
          boxShadow: "0 0 12px rgba(255,255,255,0.18)",
          transform: `scale(${scale})`,
          opacity,
        }}
      />
    </AbsoluteFill>
  );
};

export const ScanlineWipe: React.FC<{
  progress: number;
  color?: string;
}> = ({ progress, color = "rgba(255, 255, 255, 0.55)" }) => {
  if (progress <= 0 || progress >= 1) return null;
  const xPct = interpolate(progress, [0, 1], [-8, 108], CLAMP_INTERPOLATE);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${xPct}%`,
          width: 1,
          backgroundColor: color,
          boxShadow: "0 0 10px rgba(255,255,255,0.22)",
          opacity: interpolate(progress, [0, 0.2, 0.85, 1], [0, 0.85, 0.85, 0], CLAMP_INTERPOLATE),
        }}
      />
    </AbsoluteFill>
  );
};

export const ShotTagBadge: React.FC<{
  label: string;
  align?: "top-left" | "bottom-left" | "top-right";
  accentColor?: string;
  opacity?: number;
}> = ({
  label,
  align = "top-left",
  accentColor = "rgba(255, 255, 255, 0.72)",
  opacity = 0.88,
}) => {
  const pos: React.CSSProperties =
    align === "bottom-left"
      ? { bottom: 44, left: 56 }
      : align === "top-right"
        ? { top: 44, right: 56 }
        : { top: 44, left: 56 };
  return (
    <div
      style={{
        position: "absolute",
        ...pos,
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: "7px 14px",
        borderRadius: 4,
        border: "1px solid rgba(255,255,255,0.16)",
        backgroundColor: "rgba(5,5,7,0.72)",
        fontFamily: SHOWREEL_FONTS.mono,
        fontSize: 13,
        letterSpacing: "0.14em",
        color: SHOWREEL_PALETTE.textPrimary,
        textTransform: "uppercase",
        opacity,
        pointerEvents: "none",
      }}
    >
      <span
        style={{
          width: 5,
          height: 5,
          borderRadius: "50%",
          backgroundColor: "rgba(255,255,255,0.78)",
        }}
      />
      {label}
    </div>
  );
};

export const GlassSlateFrame: React.FC<{
  children: React.ReactNode;
  aspectRatio?: string;
  width?: number;
  rotateXDeg?: number;
  rotateYDeg?: number;
  borderColor?: string;
  background?: React.ReactNode;
}> = ({
  children,
  aspectRatio = "2.18 / 1",
  width = 1560,
  rotateXDeg = 4,
  rotateYDeg = -6,
  borderColor = "rgba(255, 255, 255, 0.16)",
  background,
}) => (
  <AbsoluteFill
    style={{
      backgroundColor: "#050507",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      perspective: 1400,
      overflow: "hidden",
    }}
  >
    {background}
    <div
      style={{
        width,
        aspectRatio,
        borderRadius: 16,
        overflow: "hidden",
        border: `1px solid ${borderColor}`,
        boxShadow: "0 40px 100px rgba(0,0,0,0.72)",
        transform: `rotateX(${Math.max(2, Math.abs(rotateXDeg)) * (rotateXDeg < 0 ? -1 : 1)}deg) rotateY(${rotateYDeg}deg) translateZ(4px)`,
        backfaceVisibility: "hidden",
        backgroundColor: "#0B0D11",
      }}
    >
      {children}
    </div>
  </AbsoluteFill>
);

export const VerticalPhoneFrame: React.FC<{
  src: string;
  startFrom: number;
  endAt: number;
  rotateYDeg: number;
  accentColor: string;
  label: string;
}> = ({ src, startFrom, endAt, rotateYDeg, label }) => (
  <AbsoluteFill
    style={{
      backgroundColor: "#050507",
      overflow: "hidden",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      perspective: 1200,
    }}
  >
    <AbsoluteFill
      style={{
        filter: "grayscale(0.92) blur(8px) brightness(0.32)",
        transform: "scale(1.12)",
      }}
    >
      <SilentPlate src={src} startFrom={startFrom} endAt={endAt} />
    </AbsoluteFill>
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 50% 50%, rgba(5,5,7,0.20) 0%, rgba(5,5,7,0.88) 100%)",
        pointerEvents: "none",
      }}
    />

    {/* Matte ground contact shadow & subtle floor reflection anchoring PhoneDevice3DStage */}
    <div
      style={{
        position: "absolute",
        bottom: 42,
        left: "50%",
        width: 580,
        height: 68,
        transform: "translateX(-50%)",
        borderRadius: "50%",
        background:
          "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.82) 0%, rgba(255,255,255,0.06) 46%, rgba(5,5,7,0) 76%)",
        pointerEvents: "none",
      }}
    />

    <div
      style={{
        position: "relative",
        height: 920,
        aspectRatio: "9 / 16",
        borderRadius: 44,
        padding: 12,
        background: "linear-gradient(145deg, #24262E 0%, #0E0F13 100%)",
        border: "1px solid rgba(255, 255, 255, 0.22)",
        boxShadow: "0 45px 90px rgba(0,0,0,0.80)",
        transform: `rotateX(6deg) rotateY(${rotateYDeg}deg) translateZ(8px)`,
        backfaceVisibility: "hidden",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 34,
          overflow: "hidden",
          backgroundColor: "#000",
        }}
      >
        <SilentPlate src={src} startFrom={startFrom} endAt={endAt} />
      </div>
    </div>

    <ShotTagBadge label={label} align="bottom-left" />
  </AbsoluteFill>
);

/**
 * (b3) Hyper-Zoom Climax Bridge (10–12f overlap).
 * Outgoing blasts forward (scale 1.0 -> 2.6, Expo Ease-In, velocity blur <= 7.5px).
 * Incoming catches energy (scale 0.42 -> 1.0, Expo Ease-Out, opacity 0.4 -> 1 in 3f).
 * ZERO black dip: outgoing stays opacity=1 underneath.
 */
export const HyperZoomBridge: React.FC<{
  frame: number;
  duration: number;
  overlap?: number;
  mode: "in" | "out" | "both";
  children: React.ReactNode;
}> = ({ frame, duration, overlap = 10, mode, children }) => {
  const safeOv = Math.max(10, Math.min(12, overlap));
  let scale = 1;
  let opacity = 1;
  let ringP = -1;

  if ((mode === "in" || mode === "both") && frame < safeOv) {
    const p = interpolate(frame, [0, safeOv], [0, 1], {
      ...CLAMP_INTERPOLATE,
      easing: SNAPPY_RISE_EASE,
    });
    scale = interpolate(p, [0, 1], [0.42, 1.0], CLAMP_INTERPOLATE);
    opacity = interpolate(frame, [0, 3], [0.4, 1], CLAMP_INTERPOLATE);
    ringP = p;
  }

  const outStart = duration - safeOv;
  if ((mode === "out" || mode === "both") && frame >= outStart) {
    const p = interpolate(frame, [outStart, duration], [0, 1], {
      ...CLAMP_INTERPOLATE,
      easing: WHIP_DROP_EASE,
    });
    scale *= interpolate(p, [0, 1], [1.0, 2.6], CLAMP_INTERPOLATE);
  }

  const fp = Math.max(0, frame - 1);
  let scalePrev = 1;
  if ((mode === "in" || mode === "both") && fp < safeOv) {
    const p = interpolate(fp, [0, safeOv], [0, 1], { ...CLAMP_INTERPOLATE, easing: SNAPPY_RISE_EASE });
    scalePrev = interpolate(p, [0, 1], [0.42, 1.0], CLAMP_INTERPOLATE);
  }
  if ((mode === "out" || mode === "both") && fp >= outStart) {
    const p = interpolate(fp, [outStart, duration], [0, 1], { ...CLAMP_INTERPOLATE, easing: WHIP_DROP_EASE });
    scalePrev *= interpolate(p, [0, 1], [1.0, 2.6], CLAMP_INTERPOLATE);
  }

  const blur = safeBlurPx(velocityBlurPx(scale * 100, scalePrev * 100, 0.24, 7.5));

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale.toFixed(4)})`,
          filter: blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : undefined,
          opacity,
        }}
      >
        {children}
      </AbsoluteFill>
      {ringP > 0.02 && ringP < 0.96 && (
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: 320,
              height: 320,
              borderRadius: "50%",
              border: "1.5px solid rgba(255, 255, 255, 0.65)",
              boxShadow: "0 0 12px rgba(255, 255, 255, 0.22)",
              transform: `scale(${interpolate(ringP, [0, 1], [0.3, 4.2], CLAMP_INTERPOLATE).toFixed(3)})`,
              opacity: interpolate(ringP, [0, 0.2, 0.85, 1], [0, 0.8, 0.4, 0], CLAMP_INTERPOLATE),
            }}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/**
 * (b3b) Hyper-Zoom-Out Climax Bridge (10–12f overlap).
 * Incoming pulls back from scale 2.6 -> 1.0 with Expo Ease-Out (sharp brake on beat).
 * Outgoing pulls back smoothly from scale 1.0 -> 0.55 with velocity blur < 8px,
 * strictly keeping opacity=1 underneath throughout the overlap (ZERO black dip).
 */
export const HyperZoomOutBridge: React.FC<{
  frame: number;
  duration: number;
  overlap?: number;
  mode: "in" | "out" | "both";
  children: React.ReactNode;
}> = ({ frame, duration, overlap = 10, mode, children }) => {
  const safeOv = Math.max(10, Math.min(12, overlap));
  const outStart = duration - safeOv;

  const sampleScale = (fr: number): number => {
    let sc = 1;
    if ((mode === "in" || mode === "both") && fr < safeOv) {
      const p = interpolate(fr, [0, safeOv], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: SNAPPY_RISE_EASE,
      });
      sc = interpolate(p, [0, 1], [2.6, 1.0], CLAMP_INTERPOLATE);
    }
    if ((mode === "out" || mode === "both") && fr >= outStart) {
      const p = interpolate(fr, [outStart, duration], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: WHIP_DROP_EASE,
      });
      sc *= interpolate(p, [0, 1], [1.0, 0.55], CLAMP_INTERPOLATE);
    }
    return sc;
  };

  const scale = sampleScale(frame);
  const scalePrev = sampleScale(Math.max(0, frame - 1));
  const blur = safeBlurPx(velocityBlurPx(scale * 100, scalePrev * 100, 0.22, 7.5));
  // Keep outgoing layer strictly opacity=1 underneath; incoming ramps cleanly over 3f.
  const opacity =
    (mode === "in" || mode === "both") && frame < safeOv
      ? interpolate(frame, [0, 3], [0.4, 1], CLAMP_INTERPOLATE)
      : 1;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale.toFixed(4)})`,
          filter: blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : undefined,
          opacity,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * (b4) Vortex-Suck Climax Bridge (10–12f overlap).
 * Outgoing pulls inward into a spiral (scale 1.0 -> 0.12, rot 0 -> -54deg, blur <= 7.5px).
 * Incoming bursts outward counter-rotating (scale 0.18 -> 1.0, rot 40 -> 0deg, Expo Ease-Out).
 */
export const VortexSuckBridge: React.FC<{
  frame: number;
  duration: number;
  overlap?: number;
  mode: "in" | "out" | "both";
  children: React.ReactNode;
}> = ({ frame, duration, overlap = 10, mode, children }) => {
  const safeOv = Math.max(10, Math.min(12, overlap));
  const outStart = duration - safeOv;

  const sample = (fr: number): { scale: number; rot: number; opacity: number } => {
    let sc = 1;
    let rot = 0;
    let op = 1;
    if ((mode === "in" || mode === "both") && fr < safeOv) {
      const p = interpolate(fr, [0, safeOv], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: SNAPPY_RISE_EASE,
      });
      sc = interpolate(p, [0, 1], [0.18, 1.0], CLAMP_INTERPOLATE);
      rot = interpolate(p, [0, 1], [40, 0], CLAMP_INTERPOLATE);
      op = interpolate(fr, [0, 3], [0.4, 1], CLAMP_INTERPOLATE);
    }
    if ((mode === "out" || mode === "both") && fr >= outStart) {
      const p = interpolate(fr, [outStart, duration], [0, 1], {
        ...CLAMP_INTERPOLATE,
        easing: WHIP_DROP_EASE,
      });
      sc *= interpolate(p, [0, 1], [1.0, 0.12], CLAMP_INTERPOLATE);
      rot += interpolate(p, [0, 1], [0, -54], CLAMP_INTERPOLATE);
    }
    return { scale: sc, rot, opacity: op };
  };

  const now = sample(frame);
  const prev = sample(Math.max(0, frame - 1));
  const speed = Math.hypot((now.scale - prev.scale) * 140, (now.rot - prev.rot) * 1.4);
  const blur = safeBlurPx(velocityBlurPx(speed, 0, 0.22, 7.5));

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${now.scale.toFixed(4)}) rotate(${now.rot.toFixed(2)}deg)`,
          filter: blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : undefined,
          opacity: now.opacity,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

function wrapSingleFlow(
  flow: FlowKind,
  mode: "in" | "out",
  frame: number,
  duration: number,
  overlap: number,
  children: React.ReactNode,
  dissolveShape: "circle" | "diagonal" = "circle",
): React.ReactNode {
  if (flow === "none" || overlap <= 0) return children;
  switch (flow) {
    case "drop-down":
      return (
        <VerticalFallPushBridge
          frame={frame}
          duration={duration}
          overlap={overlap}
          mode={mode}
        >
          {children}
        </VerticalFallPushBridge>
      );
    case "hyper-zoom":
      return (
        <HyperZoomBridge
          frame={frame}
          duration={duration}
          overlap={Math.max(10, overlap)}
          mode={mode}
        >
          {children}
        </HyperZoomBridge>
      );
    case "hyper-zoom-out":
      return (
        <HyperZoomOutBridge
          frame={frame}
          duration={duration}
          overlap={Math.max(10, overlap)}
          mode={mode}
        >
          {children}
        </HyperZoomOutBridge>
      );
    case "vortex-suck":
      return (
        <VortexSuckBridge
          frame={frame}
          duration={duration}
          overlap={Math.max(10, overlap)}
          mode={mode}
        >
          {children}
        </VortexSuckBridge>
      );
    case "zoom-in":
      return (
        <ConcentricZoomBridge
          frame={frame}
          duration={duration}
          overlap={overlap}
          mode={mode}
        >
          {children}
        </ConcentricZoomBridge>
      );
    case "spin-y":
      return (
        <MatchedYSpinBridge
          frame={frame}
          duration={duration}
          overlap={overlap}
          mode={mode}
        >
          {children}
        </MatchedYSpinBridge>
      );
    case "whip-right":
      return (
        <DirectionalWhipBridge
          frame={frame}
          duration={duration}
          overlap={overlap}
          direction="left"
          mode={mode}
        >
          {children}
        </DirectionalWhipBridge>
      );
    case "dissolve": {
      if (mode === "out") return children;
      const p = interpolate(frame, [0, Math.max(1, overlap)], [0, 1], CLAMP_INTERPOLATE);
      return (
        <GeometricIrisWipe progress={p} shape={dissolveShape}>
          {children}
        </GeometricIrisWipe>
      );
    }
    default:
      return children;
  }
}

/**
 * Flow-driven transition wrapper driven purely by (shot.flowIn, shot.flowOut)
 * and computed overlaps from showreelTimeline.ts.
 */
export const FlowTransitionWrapper: React.FC<{
  shot: ComputedShot;
  frame: number;
  dissolveShape?: "circle" | "diagonal";
  children: React.ReactNode;
}> = ({ shot, frame, dissolveShape = "circle", children }) => {
  const duration = shot.renderDuration;
  const inOverlap = shot.overlapIn > 0 ? shot.overlapIn : shot.flowIn === "drop-down" ? 10 : 8;
  const outOverlap =
    shot.nextOverlapIn > 0
      ? shot.nextOverlapIn
      : shot.beatTailOut && shot.beatTailOut > 0
        ? shot.beatTailOut
        : 8;

  // Optimize when flowIn and flowOut are identical symmetric bridges
  if (
    shot.flowIn !== "none" &&
    shot.flowIn === shot.flowOut &&
    shot.flowIn !== "dissolve" &&
    inOverlap === outOverlap
  ) {
    switch (shot.flowIn) {
      case "drop-down":
        return (
          <VerticalFallPushBridge frame={frame} duration={duration} overlap={inOverlap} mode="both">
            {children}
          </VerticalFallPushBridge>
        );
      case "hyper-zoom":
      return (
        <HyperZoomBridge
          frame={frame}
          duration={duration}
          overlap={Math.max(10, inOverlap)}
          mode="both"
        >
          {children}
        </HyperZoomBridge>
      );
      case "hyper-zoom-out":
      return (
        <HyperZoomOutBridge
          frame={frame}
          duration={duration}
          overlap={Math.max(10, inOverlap)}
          mode="both"
        >
          {children}
        </HyperZoomOutBridge>
      );
    case "vortex-suck":
      return (
        <VortexSuckBridge
          frame={frame}
          duration={duration}
          overlap={Math.max(10, inOverlap)}
          mode="both"
        >
          {children}
        </VortexSuckBridge>
      );
    case "zoom-in":
        return (
          <ConcentricZoomBridge frame={frame} duration={duration} overlap={inOverlap} mode="both">
            {children}
          </ConcentricZoomBridge>
        );
      case "spin-y":
        return (
          <MatchedYSpinBridge frame={frame} duration={duration} overlap={inOverlap} mode="both">
            {children}
          </MatchedYSpinBridge>
        );
      case "whip-right":
        return (
          <DirectionalWhipBridge
            frame={frame}
            duration={duration}
            overlap={inOverlap}
            direction="left"
            mode="both"
          >
            {children}
          </DirectionalWhipBridge>
        );
    }
  }

  let node = children;
  if (shot.flowOut !== "none") {
    node = wrapSingleFlow(shot.flowOut, "out", frame, duration, outOverlap, node, dissolveShape);
  }
  if (shot.flowIn !== "none") {
    node = wrapSingleFlow(shot.flowIn, "in", frame, duration, inOverlap, node, dissolveShape);
  }
  return <>{node}</>;
};

function detShardRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Deterministic radial monochrome SVG glass-shatter layer.
 * Zero Math.random() / Date.now(); crisp silver/white polygonal shards +
 * hairline radial light streaks that fade cleanly before durationInFrames.
 */
export const GlassShatterLayer: React.FC<{
  localFrame: number;
  originX?: number;
  originY?: number;
  durationInFrames?: number;
  shardCount?: number;
}> = ({
  localFrame,
  originX = 660,
  originY = 440,
  durationInFrames = 40,
  shardCount = 30,
}) => {
  if (localFrame < 0 || localFrame >= durationInFrames) return null;

  const p = interpolate(localFrame, [0, durationInFrames], [0, 1], CLAMP_INTERPOLATE);
  const blastEase = interpolate(localFrame, [0, durationInFrames * 0.72], [0, 1], {
    ...CLAMP_INTERPOLATE,
    easing: SNAPPY_RISE_EASE,
  });
  // Start already bursting at impact frame 0 (12% outward) so f1613 shows immediate shatter energy
  const blast = 0.12 + 0.88 * blastEase;
  const masterFade = interpolate(p, [0, 0.06, 0.72, 1], [0.92, 1, 0.85, 0], CLAMP_INTERPOLATE);
  const flashOpacity = interpolate(localFrame, [0, 2, 8], [0.95, 0.65, 0], CLAMP_INTERPOLATE);
  const crackOpacity = interpolate(localFrame, [0, 2, 14], [0.95, 0.78, 0], CLAMP_INTERPOLATE);

  const shards = Array.from({ length: shardCount }, (_, i) => {
    const r1 = detShardRand(i * 3 + 1);
    const r2 = detShardRand(i * 3 + 2);
    const r3 = detShardRand(i * 3 + 3);
    const baseAngle = (i / shardCount) * Math.PI * 2 + (r1 - 0.5) * 0.22;
    const speed = 420 + r2 * 980;
    const dist = blast * speed;
    const gravity = Math.pow(p, 2) * (140 + r3 * 160);
    const cx = originX + Math.cos(baseAngle) * dist;
    const cy = originY + Math.sin(baseAngle) * dist + gravity;

    const w = 18 + r2 * 52;
    const h = 24 + r3 * 68;
    const rotDeg = ((r1 - 0.5) * 260) * blast + (baseAngle * 180) / Math.PI;
    const scale = interpolate(p, [0, 0.2, 1], [0.65, 1.08, 0.72], CLAMP_INTERPOLATE);

    // Asymmetric triangular / quad glass shard polygon
    const pts = r1 > 0.45
      ? `${(-w * 0.5).toFixed(1)},${(-h * 0.4).toFixed(1)} ${(w * 0.55).toFixed(1)},${(-h * 0.15).toFixed(1)} ${(w * 0.2).toFixed(1)},${(h * 0.6).toFixed(1)} ${(-w * 0.35).toFixed(1)},${(h * 0.35).toFixed(1)}`
      : `0,${(-h * 0.55).toFixed(1)} ${(w * 0.5).toFixed(1)},${(h * 0.45).toFixed(1)} ${(-w * 0.45).toFixed(1)},${(h * 0.25).toFixed(1)}`;

    const fillAlpha = (0.1 + r3 * 0.22).toFixed(2);
    const strokeAlpha = (0.58 + r2 * 0.34).toFixed(2);

    return (
      <g
        key={i}
        transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rotDeg.toFixed(1)}) scale(${scale.toFixed(3)})`}
      >
        <polygon
          points={pts}
          fill={`rgba(240, 244, 250, ${fillAlpha})`}
          stroke={`rgba(255, 255, 255, ${strokeAlpha})`}
          strokeWidth={1.15}
        />
      </g>
    );
  });

  const rays = Array.from({ length: 14 }, (_, i) => {
    const r = detShardRand(i + 97);
    const angle = (i / 14) * Math.PI * 2 + (r - 0.5) * 0.18;
    const len = 180 + r * 520 * (0.4 + blast * 0.6);
    const x2 = originX + Math.cos(angle) * len;
    const y2 = originY + Math.sin(angle) * len;
    return (
      <line
        key={i}
        x1={originX}
        y1={originY}
        x2={x2.toFixed(1)}
        y2={y2.toFixed(1)}
        stroke="rgba(255, 255, 255, 0.78)"
        strokeWidth={i % 3 === 0 ? 1.6 : 0.9}
      />
    );
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* Brief monochrome radial impact flash */}
      {flashOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at ${originX}px ${originY}px, rgba(255,255,255,${(flashOpacity * 0.55).toFixed(3)}) 0%, rgba(226,232,240,${(flashOpacity * 0.18).toFixed(3)}) 24%, rgba(7,7,8,0) 58%)`,
            mixBlendMode: "screen",
          }}
        />
      )}

      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, opacity: masterFade }}
      >
        {crackOpacity > 0.01 && <g opacity={crackOpacity}>{rays}</g>}
        {shards}
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Monochrome Push-In + Iris Hairline Snap Bridge (10–12f overlap) for
 * Hook -> Master Shot 1.1 (Clay Hands).
 */
export const IrisHairlineSnapBridge: React.FC<{
  progress: number;
  mode: "hook-out" | "master-in";
  centerX?: string;
  centerY?: string;
  children: React.ReactNode;
}> = ({
  progress,
  mode,
  centerX = "50%",
  centerY = "50%",
  children,
}) => {
  const p = Math.max(0, Math.min(1, progress));

  if (mode === "hook-out") {
    const eased = WHIP_DROP_EASE(p);
    const prevEased = WHIP_DROP_EASE(Math.max(0, p - 1 / 12));
    const scale = interpolate(eased, [0, 1], [1.0, 2.35], CLAMP_INTERPOLATE);
    const prevScale = interpolate(prevEased, [0, 1], [1.0, 2.35], CLAMP_INTERPOLATE);
    const blur = safeBlurPx(velocityBlurPx(scale * 220, prevScale * 220, 0.09, 7.0));
    const opacity = interpolate(p, [0, 0.72, 1], [1, 0.9, 0], CLAMP_INTERPOLATE);

    return (
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <AbsoluteFill
          style={{
            transform: `scale(${scale.toFixed(4)})`,
            transformOrigin: `${centerX} ${centerY}`,
            filter: blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : undefined,
            opacity,
          }}
        >
          {children}
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  // mode === "master-in": keep clipPath active at p=0 (circle(0%)) so Master f0 never flashes before Hook
  const active = p < 0.998;
  const eased = SNAPPY_RISE_EASE(p);
  const radiusPct = eased * 128;
  const ringPx = eased * 2300;
  const ringOpacity = interpolate(p, [0, 0.18, 0.8, 1], [0, 0.92, 0.58, 0], CLAMP_INTERPOLATE);

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          clipPath: active ? `circle(${radiusPct.toFixed(2)}% at ${centerX} ${centerY})` : undefined,
        }}
      >
        {children}
      </AbsoluteFill>
      {active && (
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: `${ringPx.toFixed(1)}px`,
              height: `${ringPx.toFixed(1)}px`,
              borderRadius: "50%",
              border: "1.5px solid rgba(255, 255, 255, 0.82)",
              boxShadow: "0 0 14px rgba(255, 255, 255, 0.28)",
              opacity: ringOpacity,
            }}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
