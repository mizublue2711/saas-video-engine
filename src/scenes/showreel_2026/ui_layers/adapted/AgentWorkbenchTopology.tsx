/**
 * AgentWorkbenchTopology.tsx
 * Remotion-native deterministic port of:
 *   CAPITAL-RESOURCES/registry/motion/general/AgentWorkbenchTopology.tsx
 *
 * Preserves the exact 5-node topology (dify, n8n, gemini, vibecode, remotion),
 * Bézier connections, throughput/SLA telemetry, and non-zero rotateXDeg (24..28 deg).
 * Removes framer-motion, lucide-react, requestAnimationFrame, CSS transitions,
 * and external CAD imports unavailable in saas-video-engine.
 */

import React from "react";
import { interpolate } from "remotion";
import { CLAMP_INTERPOLATE, SHOWREEL_FONTS, SHOWREEL_PALETTE, clamp01 } from "./tokens";

export type TopologyNodeId = "dify" | "n8n" | "vibecode" | "gemini" | "remotion";

export interface TopologyNode {
  id: TopologyNodeId;
  label: string;
  subLabel: string;
  color: string;
  accentColor: string;
  x: number;
  y: number;
  connections: TopologyNodeId[];
  indexLabel: string;
  role: string;
  throughput: string;
  slaLatency: string;
  statusTag: string;
  rotateXDeg: number;
}

export const TOPOLOGY_NODES: TopologyNode[] = [
  {
    id: "dify",
    label: "DIFY.AI",
    subLabel: "Reasoning Hub",
    color: "#00E5FF",
    accentColor: "#38BDF8",
    x: 130,
    y: 250,
    connections: ["n8n", "gemini"],
    indexLabel: "NODE 01",
    role: "RAG & Agentic Orchestrator",
    throughput: "PIPELINE: ACTIVE",
    slaLatency: "12ms SLA",
    statusTag: "200 OK",
    rotateXDeg: 26,
  },
  {
    id: "n8n",
    label: "N8N",
    subLabel: "Muscle",
    color: "#FF9500",
    accentColor: "#F59E0B",
    x: 500,
    y: 95,
    connections: ["vibecode"],
    indexLabel: "NODE 02",
    role: "Deterministic State Machine",
    throughput: "SCHEMA: VALIDATED",
    slaLatency: "8ms SLA",
    statusTag: "200 OK",
    rotateXDeg: 28,
  },
  {
    id: "gemini",
    label: "GEMINI",
    subLabel: "Router",
    color: "#B026FF",
    accentColor: "#A855F7",
    x: 500,
    y: 395,
    connections: ["vibecode", "remotion"],
    indexLabel: "NODE 03",
    role: "Multimodal High-Throughput",
    throughput: "RUNTIME: CLIENT GPU",
    slaLatency: "11ms SLA",
    statusTag: "200 OK",
    rotateXDeg: 28,
  },
  {
    id: "vibecode",
    label: "VIBECODE",
    subLabel: "Swarm",
    color: "#00FF66",
    accentColor: "#10B981",
    x: 890,
    y: 165,
    connections: ["remotion"],
    indexLabel: "NODE 04",
    role: "Full-Stack Synthesis Swarm",
    throughput: "ARCH: MODULAR",
    slaLatency: "14ms SLA",
    statusTag: "ANOMALY",
    rotateXDeg: 24,
  },
  {
    id: "remotion",
    label: "REMOTION",
    subLabel: "Compiler",
    color: "#8B6EFF",
    accentColor: "#5322FF",
    x: 1270,
    y: 320,
    connections: [],
    indexLabel: "NODE 05",
    role: "Programmatic Video Compiler",
    throughput: "ENGINE: 30FPS CFR",
    slaLatency: "33.3ms / 30FPS",
    statusTag: "200 OK",
    rotateXDeg: 24,
  },
];

const CARD_W = 280;
const CARD_H = 148;

export interface AgentWorkbenchTopologyProps {
  /** Deterministic progress 0.0 -> 1.0 */
  progress: number;
  width?: number;
  height?: number;
}

const NodeGlyph: React.FC<{ id: TopologyNodeId; color: string }> = ({ id, color }) => {
  switch (id) {
    case "dify":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.6" />
          <circle cx="12" cy="12" r="3.5" fill={color} />
          <line x1="12" y1="3" x2="12" y2="7" stroke={color} strokeWidth="1.6" />
          <line x1="12" y1="17" x2="12" y2="21" stroke={color} strokeWidth="1.6" />
        </svg>
      );
    case "n8n":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="5" cy="12" r="2.8" stroke={color} strokeWidth="1.6" />
          <circle cx="12" cy="6" r="2.8" stroke={color} strokeWidth="1.6" />
          <circle cx="19" cy="12" r="2.8" stroke={color} strokeWidth="1.6" />
          <path d="M7.5 10.6L9.7 7.6M14.3 7.6L16.5 10.6" stroke={color} strokeWidth="1.6" />
        </svg>
      );
    case "gemini":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
            stroke={color}
            strokeWidth="1.6"
            fill={`${color}33`}
          />
        </svg>
      );
    case "vibecode":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M8 7L3 12L8 17M16 7L21 12L16 17M14 5L10 19" stroke={color} strokeWidth="1.7" />
        </svg>
      );
    case "remotion":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4" width="18" height="16" rx="3" stroke={color} strokeWidth="1.6" />
          <path d="M10 8.5L16 12L10 15.5V8.5Z" fill={color} />
        </svg>
      );
  }
};

export const AgentWorkbenchTopology: React.FC<AgentWorkbenchTopologyProps> = ({
  progress,
  width = 1720,
  height = 600,
}) => {
  const p = clamp01(progress);
  const activeFloat = interpolate(p, [0.05, 0.95], [0, TOPOLOGY_NODES.length - 1], CLAMP_INTERPOLATE);
  const activeIdx = Math.round(activeFloat);

  const nodeMap = new Map<TopologyNodeId, TopologyNode>();
  TOPOLOGY_NODES.forEach((n) => nodeMap.set(n.id, n));

  const edges = TOPOLOGY_NODES.flatMap((source) =>
    source.connections.map((targetId) => ({
      id: `${source.id}-${targetId}`,
      source,
      target: nodeMap.get(targetId)!,
    }))
  );

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        perspective: "1000px",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Layer 0: Base subtle architectural wiring grid (pushed deep to translateZ -36px so tilted cards NEVER intersect) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: "translateZ(-36px)",
          backfaceVisibility: "hidden",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          borderRadius: 18,
          border: `1px solid ${SHOWREEL_PALETTE.borderHairline}`,
          backgroundColor: "rgba(9, 10, 14, 0.88)",
        }}
      />

      {/* Layer 1: Bezier SVG wiring plane (translateZ -12px, strictly behind all tilted cards) */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{
          position: "absolute",
          inset: 0,
          transform: "translateZ(-12px)",
          backfaceVisibility: "hidden",
          overflow: "visible",
          pointerEvents: "none",
        }}
      >
        <defs>
          <filter id="awt-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {edges.map((edge, idx) => {
          const sx = edge.source.x + CARD_W;
          const sy = edge.source.y + CARD_H / 2;
          const tx = edge.target.x;
          const ty = edge.target.y + CARD_H / 2;
          const dx = (tx - sx) * 0.5;
          const d = `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;

          const localT = (p * 2.5 - idx * 0.14) % 1;
          const safeT = localT < 0 ? localT + 1 : localT;
          const mt = 1 - safeT;
          const px =
            mt * mt * mt * sx +
            3 * mt * mt * safeT * (sx + dx) +
            3 * mt * safeT * safeT * (tx - dx) +
            safeT * safeT * safeT * tx;
          const py =
            mt * mt * mt * sy +
            3 * mt * mt * safeT * sy +
            3 * mt * safeT * safeT * ty +
            safeT * safeT * safeT * ty;

          const activeEdge =
            TOPOLOGY_NODES[activeIdx]?.id === edge.source.id ||
            TOPOLOGY_NODES[activeIdx]?.id === edge.target.id;

          return (
            <g key={edge.id}>
              <path
                d={d}
                fill="none"
                stroke={edge.source.color}
                strokeOpacity={activeEdge ? 0.85 : 0.28}
                strokeWidth={activeEdge ? 3 : 1.75}
                filter={activeEdge ? "url(#awt-glow)" : undefined}
              />
              <path
                d={d}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={activeEdge ? 0.8 : 0.3}
                strokeWidth={1.5}
                strokeDasharray="8 16"
                strokeDashoffset={-p * 320}
              />
              <circle
                cx={px}
                cy={py}
                r={activeEdge ? 10 : 6}
                fill={edge.source.color}
                opacity={activeEdge ? 0.35 : 0.16}
              />
              <circle
                cx={px}
                cy={py}
                r={activeEdge ? 4.2 : 2.8}
                fill="#FFFFFF"
                filter="url(#awt-glow)"
              />
            </g>
          );
        })}
      </svg>

      {/* Layer 2: 5 elevated 3D topology cards (translateZ >= 56px so rotateX 24-28deg NEVER clips back planes) */}
      {TOPOLOGY_NODES.map((node, index) => {
        const isActive = index === activeIdx;
        const enter = interpolate(p, [index * 0.06, index * 0.06 + 0.2], [0, 1], CLAMP_INTERPOLATE);
        const elevationZ = 56 + (isActive ? 22 : 0) + index * 4;
        const cardScale = isActive ? 1.05 : 0.98;
        const isAnomaly = node.statusTag === "ANOMALY";
        const badgeColor = isAnomaly ? SHOWREEL_PALETTE.accentAmber : SHOWREEL_PALETTE.accentEmerald;

        return (
          <div
            key={node.id}
            style={{
              position: "absolute",
              left: node.x,
              top: node.y,
              width: CARD_W,
              height: CARD_H,
              opacity: enter,
              transformStyle: "preserve-3d",
              backfaceVisibility: "hidden",
              transform: `translateZ(${elevationZ}px) rotateX(${node.rotateXDeg}deg) rotateY(${isActive ? -4 : 6}deg) scale(${cardScale})`,
              background: isActive
                ? `linear-gradient(155deg, rgba(18, 20, 28, 0.96) 0%, rgba(10, 10, 14, 0.96) 100%)`
                : "rgba(12, 13, 18, 0.92)",
              borderRadius: 14,
              border: `1.5px solid ${isActive ? node.color : "rgba(255,255,255,0.14)"}`,
              boxShadow: isActive
                ? `0 20px 44px rgba(0,0,0,0.65), 0 0 28px ${node.color}44`
                : "0 14px 30px rgba(0,0,0,0.5)",
              padding: "16px 18px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 9,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: `${node.color}18`,
                    border: `1px solid ${node.color}55`,
                  }}
                >
                  <NodeGlyph id={node.id} color={node.color} />
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: SHOWREEL_FONTS.mono,
                      fontSize: 10,
                      letterSpacing: "0.14em",
                      color: node.color,
                    }}
                  >
                    {node.indexLabel}
                  </div>
                  <div
                    style={{
                      fontFamily: SHOWREEL_FONTS.display,
                      fontSize: 20,
                      fontWeight: 700,
                      color: SHOWREEL_PALETTE.textPrimary,
                      lineHeight: 1.1,
                    }}
                  >
                    {node.label}
                  </div>
                </div>
              </div>

              <span
                style={{
                  fontFamily: SHOWREEL_FONTS.mono,
                  fontSize: 10,
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: 999,
                  color: badgeColor,
                  backgroundColor: `${badgeColor}1C`,
                  border: `1px solid ${badgeColor}66`,
                }}
              >
                {node.statusTag}
              </span>
            </div>

            <div
              style={{
                fontFamily: SHOWREEL_FONTS.display,
                fontSize: 12.5,
                color: SHOWREEL_PALETTE.textSecondary,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {node.role}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderTop: "1px solid rgba(255,255,255,0.08)",
                paddingTop: 8,
                fontFamily: SHOWREEL_FONTS.mono,
                fontSize: 10.5,
              }}
            >
              <span style={{ color: SHOWREEL_PALETTE.textMuted }}>{node.throughput}</span>
              <span style={{ color: node.color, fontWeight: 700 }}>{node.slaLatency}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AgentWorkbenchTopology;
