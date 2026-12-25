/**
 * BentoGridAdapted.tsx
 * Remotion-native deterministic port of:
 *   CAPITAL-RESOURCES/registry/motion/general/BentoGrid.tsx
 *   CAPITAL-RESOURCES/registry/motion/general/BatchProductionModal.tsx
 *
 * - Removed react-router-dom, framer-motion, lucide-react, setTimeout, setInterval, Math.random.
 * - Uses deterministicHexHash() for webhook payload IDs.
 * - Strictly driven by `progress` (0.0 -> 1.0).
 */

import React from "react";
import { interpolate } from "remotion";
import {
  CLAMP_INTERPOLATE,
  SHOWREEL_FONTS,
  SHOWREEL_PALETTE,
  clamp01,
  deterministicHexHash,
} from "./tokens";

export interface BentoGridAdaptedProps {
  /** Deterministic progress 0.0 -> 1.0 */
  progress: number;
  width?: number;
}

interface BentoMetricItem {
  code: string;
  label: string;
  value: string;
  detail: string;
  accent: string;
}

const BENTO_ITEMS: BentoMetricItem[] = [
  {
    code: "01",
    label: "MULTI-RATIO ENGINE",
    value: "11x",
    detail: "Auto-layout 16:9 / 9:16 / 1:1",
    accent: SHOWREEL_PALETTE.accentCyan,
  },
  {
    code: "02",
    label: "BATCH THROUGHPUT",
    value: "0.4s",
    detail: "Per variant PSD + PNG export",
    accent: SHOWREEL_PALETTE.accentLavender,
  },
  {
    code: "03",
    label: "SAFE-ZONE AUDIT",
    value: "100%",
    detail: "Zero text clipping across feeds",
    accent: SHOWREEL_PALETTE.accentEmerald,
  },
];

export const BentoGridAdapted: React.FC<BentoGridAdaptedProps> = ({
  progress,
  width = 560,
}) => {
  const p = clamp01(progress);
  const hash = deterministicHexHash("auto-banner-engine-2026-batch-v1");
  const exportPct = Math.round(interpolate(p, [0.1, 0.85], [18, 100], CLAMP_INTERPOLATE));
  const statusOk = p >= 0.45;

  return (
    <div
      style={{
        width,
        display: "flex",
        flexDirection: "column",
        gap: 14,
        fontFamily: SHOWREEL_FONTS.display,
      }}
    >
      {/* Bento Metrics Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 12,
        }}
      >
        {BENTO_ITEMS.map((item, idx) => {
          const isWide = idx === 0;
          const enter = interpolate(p, [idx * 0.1, idx * 0.1 + 0.25], [0, 1], CLAMP_INTERPOLATE);
          const ty = interpolate(enter, [0, 1], [16, 0], CLAMP_INTERPOLATE);

          return (
            <div
              key={item.code}
              style={{
                gridColumn: isWide ? "span 2" : "span 1",
                opacity: enter,
                transform: `translate3d(0, ${ty}px, ${4 + idx * 2}px)`,
                backfaceVisibility: "hidden",
                padding: "16px 18px",
                borderRadius: 12,
                background:
                  "linear-gradient(155deg, rgba(16,18,26,0.92) 0%, rgba(10,11,15,0.92) 100%)",
                border: `1px solid ${item.accent}44`,
                boxShadow: "0 12px 26px rgba(0,0,0,0.45)",
                backdropFilter: "blur(8px)",
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: SHOWREEL_FONTS.mono,
                  fontSize: 10.5,
                  letterSpacing: "0.1em",
                  color: item.accent,
                }}
              >
                <span>{item.label}</span>
                <span>{item.code}</span>
              </div>
              <div
                style={{
                  fontSize: isWide ? 40 : 32,
                  fontWeight: 700,
                  color: SHOWREEL_PALETTE.textPrimary,
                  letterSpacing: "-0.03em",
                  lineHeight: 1.05,
                }}
              >
                {item.value}
              </div>
              <div
                style={{
                  fontSize: 12.5,
                  color: SHOWREEL_PALETTE.textSecondary,
                }}
              >
                {item.detail}
              </div>
            </div>
          );
        })}
      </div>

      {/* Deterministic Batch Production Webhook Panel (adapted from BatchProductionModal) */}
      <div
        style={{
          padding: "14px 16px",
          borderRadius: 12,
          background: "rgba(9, 11, 16, 0.94)",
          border: `1px solid ${statusOk ? "rgba(16,185,129,0.5)" : "rgba(0,229,255,0.35)"}`,
          transform: "translateZ(10px)",
          backfaceVisibility: "hidden",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          backdropFilter: "blur(8px)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span
            style={{
              fontFamily: SHOWREEL_FONTS.mono,
              fontSize: 10.5,
              color: SHOWREEL_PALETTE.textSecondary,
              letterSpacing: "0.08em",
            }}
          >
            BATCH_WEBHOOK // {hash}
          </span>
          <span
            style={{
              fontFamily: SHOWREEL_FONTS.mono,
              fontSize: 10.5,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 999,
              color: statusOk ? SHOWREEL_PALETTE.accentEmerald : SHOWREEL_PALETTE.accentCyan,
              backgroundColor: statusOk
                ? "rgba(16,185,129,0.16)"
                : "rgba(0,229,255,0.14)",
              border: `1px solid ${
                statusOk ? "rgba(16,185,129,0.55)" : "rgba(0,229,255,0.45)"
              }`,
            }}
          >
            {statusOk ? "200 OK" : "SYNCING"}
          </span>
        </div>

        <div
          style={{
            height: 6,
            borderRadius: 999,
            background: "rgba(255,255,255,0.08)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${exportPct}%`,
              height: "100%",
              borderRadius: 999,
              background: statusOk
                ? `linear-gradient(90deg, ${SHOWREEL_PALETTE.accentCyan}, ${SHOWREEL_PALETTE.accentEmerald})`
                : `linear-gradient(90deg, ${SHOWREEL_PALETTE.accentPurple}, ${SHOWREEL_PALETTE.accentCyan})`,
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontFamily: SHOWREEL_FONTS.mono,
            fontSize: 10.5,
            color: SHOWREEL_PALETTE.textMuted,
          }}
        >
          <span>{statusOk ? "PAYLOAD VERIFIED — 11 SIZES READY" : "COMPOSING LAYERS..."}</span>
          <span style={{ color: SHOWREEL_PALETTE.textPrimary, fontWeight: 600 }}>
            {exportPct}%
          </span>
        </div>
      </div>
    </div>
  );
};

export default BentoGridAdapted;
