/**
 * AveUiDissectionLayer.tsx
 * Showreel 2026 — Track A (Window 1: Remotion UI Builder)
 *
 * Dissects https://auto-video-engine.artificialcraft.space/ using clean adapted
 * CAPITAL-RESOURCES/registry/ components:
 *   - NleProcessSimulator.tsx (5 fixed tracks V3, V2, V1, A1, A2)
 *   - WorkflowSvgCanvas.tsx (cubic Bezier 5-node signal flow)
 *   - AgentWorkbenchTopology.tsx (5-node elevated 3D cards)
 *   - BroadcastTimecodeHud.tsx (static bottom SMPTE telemetry bar)
 *
 * Two camera shots (180 frames @ 30fps = 6.0s):
 *   Shot 1 (f0..f90):  Isometric tilt gliding along the 5-track NLE playhead.
 *   Shot 2 (f90..f180): Horizontal tracking pan following the cyan light pulse
 *                       across the 5-Node Bezier topology.
 *
 * Anti-flicker / Determinism guardrails:
 *   - perspective: 1000px, preserve-3d, translateZ strata >= 2px, backfaceVisibility: hidden
 *   - rotateXDeg NEVER 0° on 3D blocks
 *   - CSS blur() capped at 8px (< 10px)
 *   - spring({ damping: 26 }) for large camera orbits
 *   - muted volume={0} on every <OffthreadVideo />
 *   - ZERO Math.random(), Date.now(), CSS transitions, or audio_beat_map.json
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
  NleProcessSimulator,
  type NleClipItem,
} from "./adapted/NleProcessSimulator";
import { BroadcastTimecodeHud } from "./adapted/BroadcastTimecodeHud";
import {
  WorkflowSvgCanvas,
  type WorkflowNodeDef,
} from "./adapted/WorkflowSvgCanvas";
import { AgentWorkbenchTopology } from "./adapted/AgentWorkbenchTopology";
import {
  CLAMP_INTERPOLATE,
  SHOWREEL_FONTS,
  SHOWREEL_PALETTE,
  SPRING_ORBIT_CONFIG,
} from "./adapted/tokens";

export const AVE_UI_DISSECTION_DURATION_FRAMES = 180;

const NLE_CLIPS: NleClipItem[] = [
  {
    id: "v3-hud",
    trackId: "V3",
    label: "HUD / TIMECODE",
    stepTitle: "Vector Telemetry Overlay",
    description: "Deterministic cyan #00E5FF crosshair & SMPTE readout",
    startPct: 4,
    endPct: 92,
    timecodeIn: "00:00:00",
    timecodeOut: "00:05:18",
    accentColor: SHOWREEL_PALETTE.accentLavender,
  },
  {
    id: "v2-plate-a",
    trackId: "V2",
    label: "ANIARA S02b",
    stepTitle: "AI Plate Ingestion",
    description: "30fps CFR BT.709 locked frame sequence",
    startPct: 0,
    endPct: 48,
    timecodeIn: "00:00:00",
    timecodeOut: "00:02:26",
    accentColor: SHOWREEL_PALETTE.accentSky,
  },
  {
    id: "v2-plate-b",
    trackId: "V2",
    label: "MAP 3D FLYOVER",
    stepTitle: "Spatial Cutaway Composite",
    description: "Clean-renamed H.264 -g 15 keyframe interval",
    startPct: 50,
    endPct: 98,
    timecodeIn: "00:03:00",
    timecodeOut: "00:05:28",
    accentColor: SHOWREEL_PALETTE.accentCyan,
  },
  {
    id: "v1-stage",
    trackId: "V1",
    label: "CINEMA CYLINDER LOBBY",
    stepTitle: "Core WebGL Stage",
    description: "Live capture without grain overlay for Z-layering",
    startPct: 2,
    endPct: 96,
    timecodeIn: "00:00:04",
    timecodeOut: "00:05:22",
    accentColor: SHOWREEL_PALETTE.accentPurple,
  },
  {
    id: "a1-master",
    trackId: "A1",
    label: "MASTER BGM (144.23 BPM)",
    stepTitle: "In the Palm of a Hand",
    description: "Plan A SSOT: 1787 frames @ 30fps",
    startPct: 0,
    endPct: 100,
    timecodeIn: "00:00:00",
    timecodeOut: "00:06:00",
    accentColor: SHOWREEL_PALETTE.accentEmerald,
  },
  {
    id: "a2-sfx",
    trackId: "A2",
    label: "TRIGGER HITS / TRANSIENTS",
    stepTitle: "Synced Cut Anchors",
    description: "40ms equal-power crossfades locked to downbeats",
    startPct: 18,
    endPct: 86,
    timecodeIn: "00:01:02",
    timecodeOut: "00:05:04",
    accentColor: SHOWREEL_PALETTE.accentAmber,
  },
];

const WORKFLOW_NODES: WorkflowNodeDef[] = [
  { id: "dify", label: "DIFY.AI", sub: "Reasoning Hub", type: "dify", x: 32, y: 126, metric: "12ms SLA" },
  { id: "n8n", label: "N8N", sub: "State Machine", type: "n8n", x: 290, y: 34, metric: "8ms SLA" },
  { id: "gemini", label: "GEMINI", sub: "Multimodal Router", type: "gemini", x: 290, y: 214, metric: "11ms SLA" },
  { id: "vibecode", label: "VIBECODE", sub: "Code Swarm", type: "vibecode", x: 640, y: 80, metric: "14ms SLA" },
  { id: "remotion", label: "REMOTION", sub: "30fps CFR Compiler", type: "remotion", x: 980, y: 156, metric: "33.3ms" },
];

const WORKFLOW_EDGES: ReadonlyArray<readonly [string, string]> = [
  ["dify", "n8n"],
  ["dify", "gemini"],
  ["n8n", "vibecode"],
  ["gemini", "vibecode"],
  ["gemini", "remotion"],
  ["vibecode", "remotion"],
];

const WORKFLOW_INDEX_MAP: Record<string, number> = {
  dify: 0,
  n8n: 1,
  gemini: 2,
  vibecode: 3,
  remotion: 4,
};

const HUD_SECTIONS = [
  { id: "shot1-nle", code: "01", title: "ISOMETRIC 5-TRACK NLE", startProgress: 0 },
  { id: "shot2-nodes", code: "02", title: "5-NODE BEZIER PIPELINE", startProgress: 0.5 },
];

export interface AveUiDissectionLayerProps {
  /** Optional captured video path under public/ */
  capturePlatePath?: string;
}

export const AveUiDissectionLayer: React.FC<AveUiDissectionLayerProps> = ({
  capturePlatePath = "assets/showreel_2026/staged_clips/web_auto_video_engine_tour_30fps.mp4",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const totalProgress = interpolate(
    frame,
    [0, AVE_UI_DISSECTION_DURATION_FRAMES - 1],
    [0, 1],
    CLAMP_INTERPOLATE
  );

  // Shot transitions: Shot 1 (f0..f90) -> Shot 2 (f90..f180)
  const isShot2 = frame >= 86;
  const shot1Opacity = interpolate(frame, [0, 8, 82, 94], [0, 1, 1, 0], CLAMP_INTERPOLATE);
  const shot2Opacity = interpolate(frame, [84, 96, 174, 179], [0, 1, 1, 1], CLAMP_INTERPOLATE);

  // Shot 1 camera: damped orbit (never rotateXDeg = 0!)
  const orbitSpring1 = spring({ frame, fps, config: SPRING_ORBIT_CONFIG });
  const nleProgress = interpolate(frame, [0, 90], [0.06, 0.94], CLAMP_INTERPOLATE);
  const shot1RotateX = interpolate(orbitSpring1, [0, 1], [28, 17], CLAMP_INTERPOLATE);
  const shot1RotateY = interpolate(frame, [0, 90], [-16, 8], CLAMP_INTERPOLATE);
  const shot1PanX = interpolate(frame, [0, 90], [95, -95], CLAMP_INTERPOLATE);

  // Shot 2 camera: horizontal tracking pan along the 5-node Bezier flow
  const shot2Frame = Math.max(0, frame - 86);
  const orbitSpring2 = spring({ frame: shot2Frame, fps, config: SPRING_ORBIT_CONFIG });
  const topologyProgress = interpolate(frame, [86, 179], [0.02, 1.0], CLAMP_INTERPOLATE);
  const shot2PanX = interpolate(frame, [86, 179], [280, -240], CLAMP_INTERPOLATE);
  const shot2RotateX = interpolate(orbitSpring2, [0, 1], [18, 11], CLAMP_INTERPOLATE);
  const shot2RotateY = interpolate(frame, [86, 179], [10, -8], CLAMP_INTERPOLATE);
  const activeNodeIdx = Math.min(
    4,
    Math.floor(interpolate(topologyProgress, [0, 0.95], [0, 5], CLAMP_INTERPOLATE))
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: SHOWREEL_PALETTE.bgVoid,
        overflow: "hidden",
        fontFamily: SHOWREEL_FONTS.display,
      }}
    >
      {/* Layer 0: Muted ambient live capture plate of auto-video-engine */}
      <AbsoluteFill style={{ opacity: 0.2 }}>
        <OffthreadVideo
          src={staticFile(capturePlatePath)}
          startFrom={150}
          muted
          volume={0}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      {/* Atmospheric vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(7,7,8,0.38) 0%, rgba(7,7,8,0.88) 72%, #070708 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Top Editorial Header */}
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 72,
          right: 72,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 30,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span
            style={{
              fontFamily: SHOWREEL_FONTS.mono,
              fontSize: 12,
              letterSpacing: "0.18em",
              color: SHOWREEL_PALETTE.accentCyan,
            }}
          >
            AUTO-VIDEO-ENGINE // UI DISSECTION
          </span>
          <span
            style={{
              fontSize: 30,
              fontWeight: 700,
              color: SHOWREEL_PALETTE.textPrimary,
              letterSpacing: "-0.02em",
            }}
          >
            {isShot2
              ? "5-Node Deterministic Orchestration"
              : "5-Track Non-Linear Assembly Engine"}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            padding: "8px 14px",
            borderRadius: 999,
            backgroundColor: "rgba(12,13,18,0.85)",
            border: `1px solid ${SHOWREEL_PALETTE.borderHairline}`,
            backdropFilter: "blur(8px)",
            fontFamily: SHOWREEL_FONTS.mono,
            fontSize: 12,
            color: SHOWREEL_PALETTE.textSecondary,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              backgroundColor: SHOWREEL_PALETTE.accentCyan,
            }}
          />
          <span>{isShot2 ? "CAM 02 // TRACKING PAN" : "CAM 01 // ISOMETRIC GLIDE"}</span>
        </div>
      </div>

      {/* Shot 1: Isometric 5-Track NLE Dissection */}
      {shot1Opacity > 0.001 && (
        <AbsoluteFill
          style={{
            opacity: shot1Opacity,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            perspective: "1000px",
          }}
        >
          <div
            style={{
              width: 1420,
              transformStyle: "preserve-3d",
              transform: `translate3d(${shot1PanX * 0.45}px, 28px, 0px) rotateX(${shot1RotateX * 0.72}deg) rotateY(${shot1RotateY * 0.65}deg) scale(0.78)`,
            }}
          >
            {/* Base Backing Plate (translateZ -24px so never clips NLE plane) */}
            <div
              style={{
                position: "absolute",
                inset: -16,
                borderRadius: 22,
                border: `1px solid rgba(0,229,255,0.22)`,
                background:
                  "linear-gradient(135deg, rgba(0,229,255,0.06) 0%, rgba(83,34,255,0.08) 100%)",
                transform: "translateZ(-24px)",
                backfaceVisibility: "hidden",
              }}
            />

            {/* Main NLE Workstation Plane (translateZ 20px) */}
            <div
              style={{
                position: "relative",
                transform: "translateZ(20px)",
                backfaceVisibility: "hidden",
                borderRadius: 18,
                boxShadow: "0 36px 90px rgba(0,0,0,0.72)",
                ["--cap-blur-glass" as string]: "8px",
              }}
            >
              <NleProcessSimulator
                clips={NLE_CLIPS}
                progress={nleProgress}
                totalDurationLabel="00:06:00"
                renderPreview={() => (
                  <div
                    style={{
                      position: "relative",
                      width: "100%",
                      height: 220,
                      borderRadius: 10,
                      overflow: "hidden",
                      border: `1px solid ${SHOWREEL_PALETTE.borderStrong}`,
                      backgroundColor: "#050609",
                    }}
                  >
                    <OffthreadVideo
                      src={staticFile(capturePlatePath)}
                      startFrom={150}
                      muted
                      volume={0}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </div>
                )}
              />
            </div>

            {/* Floating Telemetry Callout Layer (translateZ 44px) */}
            <div
              style={{
                position: "absolute",
                top: -36,
                right: 34,
                transform: "translateZ(44px)",
                backfaceVisibility: "hidden",
                padding: "8px 14px",
                borderRadius: 8,
                backgroundColor: "rgba(9,11,16,0.96)",
                border: `1px solid ${SHOWREEL_PALETTE.accentCyan}`,
                fontFamily: SHOWREEL_FONTS.mono,
                fontSize: 13,
                color: SHOWREEL_PALETTE.accentCyan,
                boxShadow: "0 14px 32px rgba(0,0,0,0.6)",
              }}
            >
              PLAYHEAD {(nleProgress * 100).toFixed(0).padStart(2, "0")}% // CFR 30.00 FPS
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* Shot 2: Horizontal Tracking Pan along 5-Node Bezier Wiring */}
      {shot2Opacity > 0.001 && (
        <AbsoluteFill
          style={{
            opacity: shot2Opacity,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            perspective: "1200px",
          }}
        >
          <div
            style={{
              width: 1720,
              height: 620,
              position: "relative",
              transformStyle: "preserve-3d",
              transform: `translate3d(${shot2PanX * 0.45}px, 14px, 0px) rotateX(${shot2RotateX * 0.7}deg) rotateY(${shot2RotateY * 0.7}deg) scale(0.92)`,
            }}
          >
            {/* Background SVG Laser Schematic (pushed deep to translateZ -60px) */}
            <div
              style={{
                position: "absolute",
                top: 110,
                left: 190,
                opacity: 0.24,
                transform: "translateZ(-60px) scale(1.04)",
                backfaceVisibility: "hidden",
                pointerEvents: "none",
              }}
            >
              <WorkflowSvgCanvas
                renderNodes={WORKFLOW_NODES}
                renderEdges={WORKFLOW_EDGES}
                nodeIndexMap={WORKFLOW_INDEX_MAP}
                activeNodeIdx={activeNodeIdx}
                isSimulating
                accent={SHOWREEL_PALETTE.accentPurple}
                progress={topologyProgress}
                width={1320}
                height={360}
              />
            </div>

            {/* Foreground 5-Node Elevated 3D Topology (translateZ +20px) */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                transformStyle: "preserve-3d",
                transform: "translateZ(20px)",
                backfaceVisibility: "hidden",
              }}
            >
              <AgentWorkbenchTopology progress={topologyProgress} width={1720} height={600} />
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* Bottom Broadcast SMPTE HUD (static, reducedMotion, blur capped at 8px) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 40,
        }}
      >
        <BroadcastTimecodeHud
          progress={totalProgress}
          totalDurationSec={AVE_UI_DISSECTION_DURATION_FRAMES / fps}
          fps={fps}
          sections={HUD_SECTIONS}
          positioning="static"
          showFrameCount
          reducedMotion
        />
      </div>
    </AbsoluteFill>
  );
};

export default AveUiDissectionLayer;
