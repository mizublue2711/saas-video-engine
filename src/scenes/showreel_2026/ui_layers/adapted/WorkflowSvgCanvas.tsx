/**
 * WorkflowSvgCanvas.tsx
 * Remotion-native deterministic port of:
 *   CAPITAL-RESOURCES/registry/motion/general/WorkflowSvgCanvas.tsx
 *
 * - Removed framer-motion & setTimeout completely.
 * - Driven strictly by normalized `progress` (0.0 -> 1.0).
 * - Zero "--" inside SVG comments.
 */

import React, { memo, useMemo } from "react";
import { interpolate } from "remotion";
import { CLAMP_INTERPOLATE, SHOWREEL_FONTS, SHOWREEL_PALETTE, clamp01 } from "./tokens";

const ELECTRIC_PURPLE = SHOWREEL_PALETTE.accentPurple;
const ELECTRIC_CYAN = SHOWREEL_PALETTE.accentCyan;
export const WORKFLOW_NODE_WIDTH = 204;
export const WORKFLOW_NODE_HEIGHT = 88;

export const generateBezierPath = (
  source: { x: number; y: number },
  target: { x: number; y: number }
): string => {
  const dx = (target.x - source.x) * 0.5;
  return `M ${source.x} ${source.y} C ${source.x + dx} ${source.y}, ${target.x - dx} ${target.y}, ${target.x} ${target.y}`;
};

export interface WorkflowNodeDef {
  id: string;
  label: string;
  sub: string;
  type: "dify" | "n8n" | "gemini" | "vibecode" | "remotion";
  x: number;
  y: number;
  metric?: string;
}

export interface WorkflowSvgCanvasProps {
  renderNodes: WorkflowNodeDef[];
  renderEdges: ReadonlyArray<readonly [string, string]>;
  nodeIndexMap: Record<string, number>;
  activeNodeIdx: number;
  isSimulating?: boolean;
  accent?: string;
  /** Deterministic progress 0.0 -> 1.0 */
  progress: number;
  width?: number;
  height?: number;
}

const NODE_COLORS: Record<WorkflowNodeDef["type"], string> = {
  dify: SHOWREEL_PALETTE.accentCyan,
  n8n: SHOWREEL_PALETTE.accentOrange,
  gemini: SHOWREEL_PALETTE.accentMagenta,
  vibecode: SHOWREEL_PALETTE.accentEmerald,
  remotion: SHOWREEL_PALETTE.accentLavender,
};

function cubicBezierPoint(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

export const WorkflowSvgCanvas: React.FC<WorkflowSvgCanvasProps> = memo(
  ({
    renderNodes,
    renderEdges,
    nodeIndexMap,
    activeNodeIdx,
    isSimulating = true,
    accent = ELECTRIC_PURPLE,
    progress,
    width = 1280,
    height = 360,
  }) => {
    const p = clamp01(progress);

    const nodeMap = useMemo(() => {
      const map = new Map<string, WorkflowNodeDef>();
      renderNodes.forEach((n) => map.set(n.id, n));
      return map;
    }, [renderNodes]);

    const svgOpacity = interpolate(p, [0, 0.08], [0, 1], CLAMP_INTERPOLATE);

    return (
      <svg
        viewBox="0 0 1280 340"
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid meet"
        style={{
          display: "block",
          opacity: svgOpacity,
          overflow: "visible",
          fontFamily: SHOWREEL_FONTS.display,
        }}
      >
        <defs>
          <filter id="wf-laser-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="wf-pulse-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={ELECTRIC_CYAN} stopOpacity="0.25" />
            <stop offset="50%" stopColor={ELECTRIC_CYAN} stopOpacity="1" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {renderEdges.map(([from, to], edgeIdx) => {
          const a = nodeMap.get(from);
          const b = nodeMap.get(to);
          if (!a || !b) return null;

          const fromIdx = nodeIndexMap[from] ?? 0;
          const toIdx = nodeIndexMap[to] ?? fromIdx + 1;
          const p0 = { x: a.x + WORKFLOW_NODE_WIDTH, y: a.y + WORKFLOW_NODE_HEIGHT / 2 };
          const p3 = { x: b.x, y: b.y + WORKFLOW_NODE_HEIGHT / 2 };
          const dx = (p3.x - p0.x) * 0.5;
          const p1 = { x: p0.x + dx, y: p0.y };
          const p2 = { x: p3.x - dx, y: p3.y };
          const pathString = generateBezierPath(p0, p3);

          const edgeRevealStart = 0.04 + fromIdx * 0.1;
          const edgeReveal = interpolate(
            p,
            [edgeRevealStart, edgeRevealStart + 0.18],
            [0, 1],
            CLAMP_INTERPOLATE
          );
          const edgeActive =
            isSimulating && (fromIdx === activeNodeIdx || toIdx === activeNodeIdx);

          const pulseT = (p * 2.2 - edgeIdx * 0.18) % 1;
          const safePulseT = pulseT < 0 ? pulseT + 1 : pulseT;
          const photon = cubicBezierPoint(p0, p1, p2, p3, safePulseT);
          const dashOffset = -p * 260;

          return (
            <g key={`${from}-${to}`}>
              <path
                d={pathString}
                fill="none"
                stroke="rgba(113, 113, 122, 0.35)"
                strokeWidth="1.5"
                strokeDasharray="1000"
                strokeDashoffset={1000 * (1 - edgeReveal)}
              />

              <path
                d={pathString}
                fill="none"
                stroke={edgeActive ? "url(#wf-pulse-grad)" : "rgba(113, 113, 122, 0.65)"}
                strokeWidth={edgeActive ? 2.5 : 1.5}
                opacity={edgeReveal * (edgeActive ? 1 : 0.6)}
              />

              <path
                d={pathString}
                fill="none"
                stroke={ELECTRIC_CYAN}
                strokeWidth={edgeActive ? 2.6 : 1.6}
                strokeDasharray="10 18"
                strokeDashoffset={dashOffset}
                filter="url(#wf-laser-glow)"
                opacity={edgeReveal * (edgeActive ? 0.95 : 0.45)}
              />

              {edgeReveal > 0.3 && (
                <g>
                  <circle
                    cx={photon.x}
                    cy={photon.y}
                    r={edgeActive ? 9 : 6}
                    fill={ELECTRIC_CYAN}
                    opacity={edgeActive ? 0.28 : 0.14}
                  />
                  <circle
                    cx={photon.x}
                    cy={photon.y}
                    r={edgeActive ? 3.8 : 2.6}
                    fill="#FFFFFF"
                    filter="url(#wf-laser-glow)"
                  />
                </g>
              )}
            </g>
          );
        })}

        {renderNodes.map((n, ni) => {
          const nodeColor = NODE_COLORS[n.type] ?? ELECTRIC_CYAN;
          const isActive = isSimulating && ni === activeNodeIdx;
          const start = 0.02 + ni * 0.09;
          const enter = interpolate(p, [start, start + 0.16], [0, 1], CLAMP_INTERPOLATE);
          const scale = interpolate(enter, [0, 1], [0.88, 1], CLAMP_INTERPOLATE);
          const pulseWave = isActive
            ? interpolate((p * 4) % 1, [0, 0.7, 1], [0.85, 0.15, 0], CLAMP_INTERPOLATE)
            : 0;

          return (
            <g
              key={n.id}
              transform={`translate(${n.x}, ${n.y}) scale(${scale})`}
              opacity={enter}
              style={{
                transformOrigin: `${WORKFLOW_NODE_WIDTH / 2}px ${WORKFLOW_NODE_HEIGHT / 2}px`,
              }}
            >
              {isActive && (
                <rect
                  x={-6}
                  y={-6}
                  width={WORKFLOW_NODE_WIDTH + 12}
                  height={WORKFLOW_NODE_HEIGHT + 12}
                  rx={12}
                  fill="none"
                  stroke={nodeColor}
                  strokeWidth="1.5"
                  opacity={0.55 + pulseWave * 0.45}
                />
              )}

              <rect
                width={WORKFLOW_NODE_WIDTH}
                height={WORKFLOW_NODE_HEIGHT}
                rx={10}
                fill="#0B0B10"
                stroke={isActive ? nodeColor : "rgba(255,255,255,0.16)"}
                strokeWidth={isActive ? 2 : 1}
              />

              <rect
                x={0}
                y={0}
                width={4}
                height={WORKFLOW_NODE_HEIGHT}
                rx={2}
                fill={nodeColor}
                opacity={isActive ? 1 : 0.6}
              />

              <circle
                cx={24}
                cy={32}
                r={5}
                fill={isActive ? nodeColor : "rgba(255,255,255,0.32)"}
                filter={isActive ? "url(#wf-laser-glow)" : undefined}
              />

              <text
                x={40}
                y={37}
                fill={SHOWREEL_PALETTE.textPrimary}
                fontSize="16"
                fontWeight="700"
                letterSpacing="0.06em"
                fontFamily={SHOWREEL_FONTS.display}
              >
                {n.label}
              </text>

              <text
                x={40}
                y={58}
                fill={SHOWREEL_PALETTE.textSecondary}
                fontSize="12"
                fontFamily={SHOWREEL_FONTS.mono}
              >
                {n.sub}
              </text>

              {n.metric && (
                <text
                  x={WORKFLOW_NODE_WIDTH - 14}
                  y={74}
                  textAnchor="end"
                  fill={isActive ? nodeColor : SHOWREEL_PALETTE.textMuted}
                  fontSize="10.5"
                  fontWeight="600"
                  letterSpacing="0.05em"
                  fontFamily={SHOWREEL_FONTS.mono}
                >
                  {n.metric}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  }
);

export default WorkflowSvgCanvas;
