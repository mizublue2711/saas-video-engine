import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

export type NleTrackId = 'V3' | 'V2' | 'V1' | 'A1' | 'A2';

export interface NleClipItem {
  id: string;
  trackId: NleTrackId;
  label: string;
  stepTitle: string;
  description?: string;
  startPct: number; // 0..100
  endPct: number; // 0..100
  timecodeIn: string; // VD: "00:00:00"
  timecodeOut: string; // VD: "00:03:15"
  accentColor?: string;
  mediaUrl?: string;
}

export interface NleExtraTab {
  id: string;
  label: string;
  content: React.ReactNode;
}

export interface NleProcessSimulatorProps {
  clips: NleClipItem[];
  totalDurationLabel?: string; // VD: "00:15:00"
  progress?: number; // 0.0 -> 1.0 (controlled playhead)
  defaultProgress?: number; // Uncontrolled initial playhead
  onProgressChange?: (progress: number, activeClip: NleClipItem | null) => void;
  onClipSelect?: (clip: NleClipItem) => void;
  renderPreview?: (
    activeClip: NleClipItem | null,
    progress: number
  ) => React.ReactNode;
  renderPillarsTab?: () => React.ReactNode;
  renderCastTab?: () => React.ReactNode;
  timelineTabLabel?: string;
  pillarsTabLabel?: string;
  castTabLabel?: string;
  trackLabels?: Partial<Record<NleTrackId, string>>;
  extraTabs?: NleExtraTab[];
  className?: string;
  style?: React.CSSProperties;
}

interface TrackDefinition {
  id: NleTrackId;
  defaultLabel: string;
  kind: 'video' | 'audio';
  colorVar: string;
}

const TRACK_ORDER: readonly TrackDefinition[] = [
  {
    id: 'V3',
    defaultLabel: 'Captions / UI',
    kind: 'video',
    colorVar: 'var(--cap-track-v3, #8B6EFF)',
  },
  {
    id: 'V2',
    defaultLabel: 'B-Roll / AI',
    kind: 'video',
    colorVar: 'var(--cap-track-v2, #38BDF8)',
  },
  {
    id: 'V1',
    defaultLabel: 'Story / 3D',
    kind: 'video',
    colorVar: 'var(--cap-track-v1, #5322ff)',
  },
  {
    id: 'A1',
    defaultLabel: 'Voiceover',
    kind: 'audio',
    colorVar: 'var(--cap-track-a1, #10B981)',
  },
  {
    id: 'A2',
    defaultLabel: 'SFX',
    kind: 'audio',
    colorVar: 'var(--cap-track-a2, #F59E0B)',
  },
] as const;

const TRACK_PRIORITY: Record<NleTrackId, number> = {
  V1: 0,
  V2: 1,
  V3: 2,
  A1: 3,
  A2: 4,
};

const TIMELINE_TAB_ID = '__timeline__';
const RULER_TICKS = Array.from({ length: 21 }, (_, idx) => idx * 5);

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

interface ParsedDuration {
  totalUnits: number;
  baseThird: number;
}

function parseTimecodeDuration(label: string): ParsedDuration {
  const parts = label
    .trim()
    .split(':')
    .map((segment) => Number.parseInt(segment, 10));

  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return { totalUnits: 15 * 30, baseThird: 30 };
  }

  const [first, second, third] = parts;
  const baseThird = third >= 30 ? 60 : 30;
  const totalUnits = (first * 60 + second) * baseThird + third;

  return {
    totalUnits: totalUnits > 0 ? totalUnits : 15 * 30,
    baseThird,
  };
}

function formatProgressToTimecode(
  progress: number,
  parsed: ParsedDuration
): string {
  const units = Math.round(clamp01(progress) * parsed.totalUnits);
  const third = units % parsed.baseThird;
  const totalSeconds = Math.floor(units / parsed.baseThird);
  const second = totalSeconds % 60;
  const first = Math.floor(totalSeconds / 60);
  return `${pad2(first)}:${pad2(second)}:${pad2(third)}`;
}

function isVideoMediaUrl(url: string): boolean {
  const cleanUrl = url.split('?')[0]?.toLowerCase() ?? '';
  return (
    cleanUrl.endsWith('.mp4') ||
    cleanUrl.endsWith('.webm') ||
    cleanUrl.endsWith('.mov') ||
    cleanUrl.endsWith('.m4v')
  );
}

function generateWaveformBars(seedText: string, count: number): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const bars: number[] = [];
  for (let i = 0; i < count; i += 1) {
    hash ^= i + 0x9e3779b9;
    hash = Math.imul(hash, 16777619);
    const normalized = ((hash >>> 0) % 1000) / 1000;
    const envelope = Math.sin(((i + 0.5) / count) * Math.PI);
    const height = 18 + Math.round((0.28 + normalized * 0.72) * envelope * 74);
    bars.push(clamp(height, 14, 92));
  }
  return bars;
}

function normalizeClipBounds(clip: NleClipItem): { start: number; end: number } {
  const start = clamp(clip.startPct, 0, 100);
  const end = clamp(clip.endPct, start, 100);
  return { start, end };
}

function resolveActiveClip(
  clips: NleClipItem[],
  progress: number,
  preferredClipId: string | null
): NleClipItem | null {
  if (clips.length === 0) return null;

  const pct = clamp01(progress) * 100;
  const epsilon = 0.001;

  if (preferredClipId) {
    const preferred = clips.find((clip) => clip.id === preferredClipId);
    if (preferred) {
      const { start, end } = normalizeClipBounds(preferred);
      if (pct >= start - epsilon && pct <= end + epsilon) {
        return preferred;
      }
    }
  }

  const overlapping = clips.filter((clip) => {
    const { start, end } = normalizeClipBounds(clip);
    if (pct >= 100 - epsilon) {
      return start <= 100 && end >= 100 - epsilon;
    }
    return pct >= start - epsilon && pct < end + epsilon;
  });

  if (overlapping.length === 0) return null;

  overlapping.sort((a, b) => {
    const aBounds = normalizeClipBounds(a);
    const bBounds = normalizeClipBounds(b);
    if (Math.abs(bBounds.start - aBounds.start) > epsilon) {
      return bBounds.start - aBounds.start;
    }
    return TRACK_PRIORITY[a.trackId] - TRACK_PRIORITY[b.trackId];
  });

  return overlapping[0] ?? null;
}

const SCOPED_STYLES = `
.cap-nle-root {
  --_bg: var(--cap-bg-obsidian, #070708);
  --_glass: var(--cap-surface-glass, rgba(14, 14, 18, 0.72));
  --_elevated: var(--cap-surface-elevated, rgba(22, 22, 28, 0.85));
  --_track-bg: var(--cap-surface-track, rgba(10, 10, 14, 0.68));
  --_clip-bg: var(--cap-surface-clip, rgba(26, 26, 34, 0.82));
  --_accent: var(--cap-accent-primary, #5322ff);
  --_accent-2: var(--cap-accent-secondary, #8B6EFF);
  --_glow: var(--cap-accent-glow, rgba(83, 34, 255, 0.34));
  --_border: var(--cap-border-hairline, rgba(255, 255, 255, 0.12));
  --_border-strong: var(--cap-border-strong, rgba(255, 255, 255, 0.22));
  --_text: var(--cap-text-primary, #F4F4F6);
  --_text-2: var(--cap-text-secondary, rgba(244, 244, 246, 0.68));
  --_text-muted: var(--cap-text-muted, rgba(244, 244, 246, 0.42));
  --_playhead: var(--cap-playhead-color, #8B6EFF);
  --_blur: var(--cap-blur-glass, 8px);
  --_radius-lg: var(--cap-radius-lg, 16px);
  --_radius-md: var(--cap-radius-md, 10px);
  --_radius-sm: var(--cap-radius-sm, 6px);
  --_font-sans: var(--cap-font-sans, Inter, ui-sans-serif, system-ui, -apple-system, sans-serif);
  --_font-mono: var(--cap-font-mono, 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);

  position: relative;
  width: 100%;
  box-sizing: border-box;
  color: var(--_text);
  font-family: var(--_font-sans);
  background:
    radial-gradient(120% 80% at 50% 0%, rgba(83, 34, 255, 0.12) 0%, transparent 58%),
    var(--_bg);
  border: 1px solid var(--_border);
  border-radius: var(--_radius-lg);
  overflow: hidden;
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.cap-nle-root *,
.cap-nle-root *::before,
.cap-nle-root *::after {
  box-sizing: border-box;
}

.cap-nle-glass-shell {
  background: var(--_glass);
  backdrop-filter: blur(var(--_blur));
  -webkit-backdrop-filter: blur(var(--_blur));
  display: flex;
  flex-direction: column;
  width: 100%;
}

/* Top Bar */
.cap-nle-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--_border);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, transparent 100%);
  min-height: 54px;
  flex-wrap: wrap;
}

.cap-nle-step-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 220px;
}

.cap-nle-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--_accent-2);
  box-shadow: 0 0 12px var(--_accent);
  flex-shrink: 0;
}

.cap-nle-step-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.cap-nle-step-kicker {
  font-family: var(--_font-mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--_text-muted);
  line-height: 1.2;
}

.cap-nle-step-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--_text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
}

.cap-nle-timecode-bar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: var(--_radius-sm);
  border: 1px solid var(--_border);
  background: var(--_track-bg);
  font-family: var(--_font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  line-height: 1;
  flex-shrink: 0;
}

.cap-nle-tc-live {
  color: var(--_accent-2);
  font-weight: 600;
}

.cap-nle-tc-sep {
  color: var(--_text-muted);
}

.cap-nle-tc-range {
  color: var(--_text-2);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.cap-nle-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: var(--_radius-md);
  border: 1px solid var(--_border);
  background: var(--_track-bg);
  flex-shrink: 0;
}

.cap-nle-tab-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--_text-2);
  font-family: var(--_font-sans);
  font-size: 12px;
  font-weight: 500;
  padding: 6px 12px;
  border-radius: calc(var(--_radius-md) - 3px);
  cursor: pointer;
  transition: none;
  white-space: nowrap;
}

.cap-nle-tab-btn:hover {
  color: var(--_text);
  background: rgba(255, 255, 255, 0.05);
}

.cap-nle-tab-btn[aria-selected='true'] {
  color: var(--_text);
  background: linear-gradient(180deg, rgba(83, 34, 255, 0.34) 0%, rgba(83, 34, 255, 0.18) 100%);
  border-color: rgba(139, 110, 255, 0.45);
  box-shadow: 0 0 18px var(--_glow);
}

.cap-nle-tab-btn:focus-visible,
.cap-nle-clip:focus-visible,
.cap-nle-ruler-interactive:focus-visible {
  outline: 2px solid var(--_accent-2);
  outline-offset: 2px;
}

/* Preview Monitor */
.cap-nle-preview-stage {
  position: relative;
  width: 100%;
  min-height: 248px;
  border-bottom: 1px solid var(--_border);
  background:
    radial-gradient(90% 90% at 50% 50%, rgba(83, 34, 255, 0.09) 0%, rgba(7, 7, 8, 0.96) 76%);
  overflow: hidden;
  display: flex;
  align-items: stretch;
  justify-content: center;
}

.cap-nle-preview-fallback {
  position: relative;
  width: 100%;
  min-height: 248px;
  padding: 20px;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 18px;
  align-items: stretch;
}

.cap-nle-preview-viewport {
  position: relative;
  border-radius: var(--_radius-md);
  border: 1px solid var(--_border);
  background: var(--_bg);
  overflow: hidden;
  min-height: 196px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cap-nle-preview-media {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.cap-nle-preview-grid-bg {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  background-size: 28px 28px;
  pointer-events: none;
}

.cap-nle-safe-frame {
  position: absolute;
  inset: 14px;
  border: 1px dashed rgba(255, 255, 255, 0.14);
  border-radius: 4px;
  pointer-events: none;
}

.cap-nle-preview-center-badge {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
  padding: 16px 20px;
  border-radius: var(--_radius-md);
  border: 1px solid var(--_border);
  background: rgba(10, 10, 14, 0.78);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  max-width: 85%;
}

.cap-nle-track-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 999px;
  font-family: var(--_font-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  border: 1px solid var(--_border);
  background: rgba(255, 255, 255, 0.05);
}

.cap-nle-track-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
}

.cap-nle-preview-spec-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  padding: 16px;
  border-radius: var(--_radius-md);
  border: 1px solid var(--_border);
  background: var(--_elevated);
}

.cap-nle-spec-header {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cap-nle-spec-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--_text);
  letter-spacing: -0.01em;
}

.cap-nle-spec-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--_text-2);
}

.cap-nle-spec-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.cap-nle-metric-box {
  padding: 8px 10px;
  border-radius: var(--_radius-sm);
  border: 1px solid var(--_border);
  background: var(--_track-bg);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.cap-nle-metric-label {
  font-family: var(--_font-mono);
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--_text-muted);
}

.cap-nle-metric-value {
  font-family: var(--_font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  font-weight: 600;
  color: var(--_text);
}

.cap-nle-progress-meter {
  height: 4px;
  width: 100%;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.cap-nle-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--_accent) 0%, var(--_accent-2) 100%);
  border-radius: 999px;
}

/* Multi-Track NLE Timeline */
.cap-nle-timeline-scroll {
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.18) transparent;
}

.cap-nle-timeline-inner {
  position: relative;
  width: 100%;
  min-width: 680px;
  display: flex;
  flex-direction: column;
  user-select: none;
  -webkit-user-select: none;
}

.cap-nle-ruler-row {
  display: grid;
  grid-template-columns: 152px minmax(0, 1fr);
  border-bottom: 1px solid var(--_border);
  background: rgba(7, 7, 8, 0.65);
  height: 34px;
}

.cap-nle-ruler-corner {
  position: sticky;
  left: 0;
  z-index: 25;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  border-right: 1px solid var(--_border);
  background: rgba(12, 12, 16, 0.96);
  font-family: var(--_font-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--_text-muted);
}

.cap-nle-ruler-interactive {
  position: relative;
  height: 100%;
  cursor: ew-resize;
  touch-action: none;
}

.cap-nle-tick {
  position: absolute;
  bottom: 0;
  width: 1px;
  background: rgba(255, 255, 255, 0.16);
  pointer-events: none;
}

.cap-nle-tick-major {
  height: 11px;
  background: rgba(255, 255, 255, 0.34);
}

.cap-nle-tick-minor {
  height: 5px;
}

.cap-nle-tick-label {
  position: absolute;
  top: 4px;
  transform: translateX(-50%);
  font-family: var(--_font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  color: var(--_text-muted);
  white-space: nowrap;
  pointer-events: none;
}

.cap-nle-tick-label-start {
  transform: translateX(2px);
}

.cap-nle-tick-label-end {
  transform: translateX(calc(-100% - 2px));
}

.cap-nle-tracks-wrapper {
  position: relative;
  display: grid;
  grid-template-columns: 152px minmax(0, 1fr);
}

.cap-nle-headers-col {
  position: sticky;
  left: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--_border);
  background: rgba(12, 12, 16, 0.94);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.cap-nle-track-header {
  height: 48px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid var(--_border);
}

.cap-nle-track-header:last-child {
  border-bottom: none;
}

.cap-nle-track-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 22px;
  border-radius: 5px;
  font-family: var(--_font-mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--_text);
  border: 1px solid var(--_border);
  background: rgba(255, 255, 255, 0.05);
  flex-shrink: 0;
}

.cap-nle-track-name {
  font-size: 12px;
  font-weight: 500;
  color: var(--_text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cap-nle-lanes-col {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--_track-bg);
  touch-action: pan-y;
}

.cap-nle-lane {
  position: relative;
  height: 48px;
  border-bottom: 1px solid var(--_border);
  background-image: linear-gradient(
    to right,
    rgba(255, 255, 255, 0.03) 1px,
    transparent 1px
  );
  background-size: 25% 100%;
  cursor: pointer;
}

.cap-nle-lane:last-child {
  border-bottom: none;
}

.cap-nle-lane-audio {
  background-color: rgba(7, 7, 10, 0.35);
}

.cap-nle-clip {
  position: absolute;
  top: 5px;
  bottom: 5px;
  appearance: none;
  border: 1px solid var(--_border);
  border-radius: var(--_radius-sm);
  background: var(--_clip-bg);
  color: var(--_text);
  padding: 0 8px;
  margin: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  text-align: left;
  overflow: hidden;
  cursor: pointer;
  z-index: 5;
  transition: none;
}

.cap-nle-clip:hover {
  border-color: var(--_border-strong);
  background: rgba(36, 36, 48, 0.92);
  z-index: 8;
}

.cap-nle-clip-active {
  border-color: var(--_clip-accent, var(--_accent-2));
  background: linear-gradient(
    180deg,
    rgba(83, 34, 255, 0.28) 0%,
    rgba(24, 24, 34, 0.94) 100%
  );
  box-shadow:
    0 0 0 1px var(--_clip-accent, var(--_accent-2)),
    0 6px 18px var(--_glow);
  z-index: 10;
}

.cap-nle-clip-stripe {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--_clip-accent, var(--_accent-2));
  opacity: 0.9;
}

.cap-nle-clip-label {
  position: relative;
  z-index: 2;
  font-size: 11px;
  font-weight: 600;
  color: var(--_text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  line-height: 1.2;
}

.cap-nle-clip-tc {
  position: relative;
  z-index: 2;
  font-family: var(--_font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 9px;
  color: var(--_text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  margin-top: 1px;
}

.cap-nle-waveform {
  position: absolute;
  inset: 4px 6px;
  width: calc(100% - 12px);
  height: calc(100% - 8px);
  opacity: 0.28;
  pointer-events: none;
  z-index: 1;
}

/* Scrub Playhead */
.cap-nle-playhead-overlay {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 152px;
  right: 0;
  pointer-events: none;
  z-index: 30;
}

.cap-nle-playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 20px;
  transform: translateX(-50%);
  pointer-events: auto;
  cursor: ew-resize;
  touch-action: none;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.cap-nle-playhead-smooth {
  transition: none;
}

.cap-nle-playhead-cap {
  width: 14px;
  height: 15px;
  margin-top: 2px;
  background: linear-gradient(180deg, #ffffff 0%, var(--_playhead) 55%, var(--_accent) 100%);
  clip-path: polygon(0% 0%, 100% 0%, 100% 62%, 50% 100%, 0% 62%);
  filter: drop-shadow(0 2px 6px rgba(83, 34, 255, 0.65));
  flex-shrink: 0;
}

.cap-nle-playhead-line {
  width: 1.5px;
  flex: 1 1 auto;
  background: linear-gradient(
    180deg,
    #ffffff 0%,
    var(--_playhead) 18%,
    rgba(139, 110, 255, 0.78) 100%
  );
  box-shadow:
    0 0 8px var(--_playhead),
    0 0 16px rgba(83, 34, 255, 0.45);
}

.cap-nle-playhead-badge {
  position: absolute;
  top: -2px;
  left: 50%;
  transform: translate(-50%, -100%);
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--_accent);
  color: #ffffff;
  font-family: var(--_font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
}

/* Slot Tab Panel */
.cap-nle-tab-panel {
  padding: 20px;
  min-height: 420px;
  background: rgba(7, 7, 8, 0.42);
}

/* Responsive (<= 768px) */
@media (max-width: 768px) {
  .cap-nle-topbar {
    padding: 10px 12px;
    gap: 10px;
  }

  .cap-nle-step-meta {
    flex: 1 1 100%;
  }

  .cap-nle-timecode-bar {
    font-size: 11px;
    padding: 5px 8px;
  }

  .cap-nle-tabs {
    width: 100%;
    overflow-x: auto;
  }

  .cap-nle-tab-btn {
    flex: 1 0 auto;
    text-align: center;
    padding: 6px 10px;
  }

  .cap-nle-preview-fallback {
    grid-template-columns: 1fr;
    padding: 12px;
    gap: 12px;
  }

  .cap-nle-preview-viewport {
    min-height: 168px;
  }

  .cap-nle-timeline-inner {
    min-width: 560px;
  }

  .cap-nle-ruler-row,
  .cap-nle-tracks-wrapper {
    grid-template-columns: 62px minmax(0, 1fr);
  }

  .cap-nle-ruler-corner {
    padding: 0 8px;
    justify-content: center;
  }

  .cap-nle-ruler-corner-total {
    display: none;
  }

  .cap-nle-track-header {
    padding: 0 8px;
    justify-content: center;
  }

  .cap-nle-track-name {
    display: none;
  }

  .cap-nle-playhead-overlay {
    left: 62px;
  }
}
`;

export const NleProcessSimulator: React.FC<NleProcessSimulatorProps> = ({
  clips,
  totalDurationLabel = '00:15:00',
  progress,
  defaultProgress = 0,
  onProgressChange,
  onClipSelect,
  renderPreview,
  renderPillarsTab,
  renderCastTab,
  timelineTabLabel = 'Timeline',
  pillarsTabLabel = 'Pillars',
  castTabLabel = 'Cast Archive',
  trackLabels,
  extraTabs,
  className,
  style,
}) => {
  const instanceId = useId();
  const isControlled = typeof progress === 'number' && Number.isFinite(progress);

  const [internalProgress, setInternalProgress] = useState<number>(() =>
    clamp01(defaultProgress)
  );
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [activeTabId, setActiveTabId] = useState<string>(TIMELINE_TAB_ID);

  const lanesRef = useRef<HTMLDivElement | null>(null);
  const draggingPointerIdRef = useRef<number | null>(null);

  const currentProgress = isControlled ? clamp01(progress) : internalProgress;

  const parsedDuration = useMemo(
    () => parseTimecodeDuration(totalDurationLabel),
    [totalDurationLabel]
  );

  const liveTimecode = useMemo(
    () => formatProgressToTimecode(currentProgress, parsedDuration),
    [currentProgress, parsedDuration]
  );

  const activeClip = useMemo(
    () => resolveActiveClip(clips, currentProgress, selectedClipId),
    [clips, currentProgress, selectedClipId]
  );

  const tabs = useMemo<NleExtraTab[]>(() => {
    const resolved: NleExtraTab[] = [
      {
        id: TIMELINE_TAB_ID,
        label: timelineTabLabel,
        content: null,
      },
    ];

    if (renderPillarsTab) {
      resolved.push({
        id: '__pillars__',
        label: pillarsTabLabel,
        content: renderPillarsTab(),
      });
    }

    if (renderCastTab) {
      resolved.push({
        id: '__cast__',
        label: castTabLabel,
        content: renderCastTab(),
      });
    }

    if (extraTabs && extraTabs.length > 0) {
      for (const tab of extraTabs) {
        if (tab.id !== TIMELINE_TAB_ID) {
          resolved.push(tab);
        }
      }
    }

    return resolved;
  }, [
    timelineTabLabel,
    renderPillarsTab,
    pillarsTabLabel,
    renderCastTab,
    castTabLabel,
    extraTabs,
  ]);

  useEffect(() => {
    if (!tabs.some((tab) => tab.id === activeTabId)) {
      setActiveTabId(TIMELINE_TAB_ID);
    }
  }, [tabs, activeTabId]);

  const clipsByTrack = useMemo(() => {
    const grouped: Record<NleTrackId, NleClipItem[]> = {
      V3: [],
      V2: [],
      V1: [],
      A1: [],
      A2: [],
    };
    for (const clip of clips) {
      if (grouped[clip.trackId]) {
        grouped[clip.trackId].push(clip);
      }
    }
    return grouped;
  }, [clips]);

  const commitProgress = useCallback(
    (nextRaw: number, explicitClip: NleClipItem | null = null) => {
      const next = clamp01(nextRaw);
      const nextPreferredId = explicitClip ? explicitClip.id : null;
      setSelectedClipId(nextPreferredId);

      if (!isControlled) {
        setInternalProgress(next);
      }

      const resolvedClip =
        explicitClip ?? resolveActiveClip(clips, next, nextPreferredId);
      onProgressChange?.(next, resolvedClip);
    },
    [clips, isControlled, onProgressChange]
  );

  const clientXToProgress = useCallback((clientX: number): number => {
    const container = lanesRef.current;
    if (!container) return 0;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return clamp01((clientX - rect.left) / rect.width);
  }, []);

  const handleScrubStart = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.preventDefault();
      draggingPointerIdRef.current = event.pointerId;
      setIsDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Fallback for synthetic events without active pointer capture
      }
      const next = clientXToProgress(event.clientX);
      commitProgress(next, null);
    },
    [clientXToProgress, commitProgress]
  );

  const handleScrubMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (draggingPointerIdRef.current !== event.pointerId) return;
      event.preventDefault();
      const next = clientXToProgress(event.clientX);
      commitProgress(next, null);
    },
    [clientXToProgress, commitProgress]
  );

  const handleScrubEnd = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (draggingPointerIdRef.current !== event.pointerId) return;
      draggingPointerIdRef.current = null;
      setIsDragging(false);
      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore release errors when pointer already disconnected
      }
    },
    []
  );

  const handleRulerKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const fineStep = event.shiftKey ? 0.05 : 0.01;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        commitProgress(currentProgress + fineStep, null);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        commitProgress(currentProgress - fineStep, null);
      } else if (event.key === 'Home') {
        event.preventDefault();
        commitProgress(0, null);
      } else if (event.key === 'End') {
        event.preventDefault();
        commitProgress(1, null);
      }
    },
    [commitProgress, currentProgress]
  );

  const handleClipClick = useCallback(
    (clip: NleClipItem) => {
      const { start } = normalizeClipBounds(clip);
      const nextProgress = clamp01(start / 100);
      commitProgress(nextProgress, clip);
      onClipSelect?.(clip);
    },
    [commitProgress, onClipSelect]
  );

  const activeTrackMeta = useMemo(() => {
    if (!activeClip) return null;
    return TRACK_ORDER.find((t) => t.id === activeClip.trackId) ?? null;
  }, [activeClip]);

  const activeAccent =
    activeClip?.accentColor ??
    activeTrackMeta?.colorVar ??
    'var(--cap-accent-secondary, #8B6EFF)';

  const activeTabObject = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];
  const isTimelineView = activeTabId === TIMELINE_TAB_ID;

  const renderDefaultPreview = (): React.ReactNode => {
    const progressPct = Math.round(currentProgress * 100);
    const hasMedia = Boolean(activeClip?.mediaUrl);
    const isVideo = activeClip?.mediaUrl
      ? isVideoMediaUrl(activeClip.mediaUrl)
      : false;

    return (
      <div className="cap-nle-preview-fallback">
        <div className="cap-nle-preview-viewport">
          <div className="cap-nle-preview-grid-bg" aria-hidden="true" />
          <div className="cap-nle-safe-frame" aria-hidden="true" />

          {hasMedia && activeClip?.mediaUrl ? (
            isVideo ? (
              <video
                key={activeClip.id}
                src={activeClip.mediaUrl}
                className="cap-nle-preview-media"
                muted
                playsInline
                autoPlay
                loop
              />
            ) : (
              <img
                key={activeClip.id}
                src={activeClip.mediaUrl}
                alt={activeClip.stepTitle}
                className="cap-nle-preview-media"
              />
            )
          ) : (
            <div className="cap-nle-preview-center-badge">
              <span className="cap-nle-track-pill">
                <span
                  className="cap-nle-track-dot"
                  style={{ background: activeAccent }}
                />
                {activeClip
                  ? `${activeClip.trackId} · ${activeClip.label}`
                  : 'STANDBY MONITOR'}
              </span>
              <span
                style={{
                  fontFamily: 'var(--_font-mono)',
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                }}
              >
                {liveTimecode}
              </span>
              <span
                style={{
                  fontSize: 12,
                  color: 'var(--_text-muted)',
                }}
              >
                {activeClip
                  ? activeClip.stepTitle
                  : 'Scrub the playhead or select any timeline clip'}
              </span>
            </div>
          )}
        </div>

        <div className="cap-nle-preview-spec-card">
          <div className="cap-nle-spec-header">
            <span className="cap-nle-track-pill" style={{ width: 'fit-content' }}>
              <span
                className="cap-nle-track-dot"
                style={{ background: activeAccent }}
              />
              {activeClip
                ? `${activeClip.trackId} — ${
                    trackLabels?.[activeClip.trackId] ??
                    activeTrackMeta?.defaultLabel ??
                    activeClip.trackId
                  }`
                : 'NO ACTIVE CLIP'}
            </span>
            <h3 className="cap-nle-spec-title">
              {activeClip ? activeClip.stepTitle : 'Production Sequence Ready'}
            </h3>
            <p className="cap-nle-spec-desc">
              {activeClip?.description ??
                'Drag the scrub playhead across the multi-track ruler or click any clip block to inspect production metadata in real time.'}
            </p>
          </div>

          <div className="cap-nle-spec-metrics">
            <div className="cap-nle-metric-box">
              <span className="cap-nle-metric-label">Timecode In</span>
              <span className="cap-nle-metric-value">
                {activeClip?.timecodeIn ?? '00:00:00'}
              </span>
            </div>
            <div className="cap-nle-metric-box">
              <span className="cap-nle-metric-label">Timecode Out</span>
              <span className="cap-nle-metric-value">
                {activeClip?.timecodeOut ?? totalDurationLabel}
              </span>
            </div>
            <div className="cap-nle-metric-box">
              <span className="cap-nle-metric-label">Playhead</span>
              <span
                className="cap-nle-metric-value"
                style={{ color: 'var(--_accent-2)' }}
              >
                {liveTimecode}
              </span>
            </div>
            <div className="cap-nle-metric-box">
              <span className="cap-nle-metric-label">Timeline Pos</span>
              <span className="cap-nle-metric-value">{progressPct}%</span>
            </div>
          </div>

          <div
            className="cap-nle-progress-meter"
            role="presentation"
            aria-hidden="true"
          >
            <div
              className="cap-nle-progress-fill"
              style={{ width: `${currentProgress * 100}%` }}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      className={className ? `cap-nle-root ${className}` : 'cap-nle-root'}
      style={style}
      aria-label="Non-linear editing process workstation"
    >
      <style>{SCOPED_STYLES}</style>

      <div className="cap-nle-glass-shell">
        {/* Minimalist Top Bar */}
        <header className="cap-nle-topbar">
          <div className="cap-nle-step-meta">
            <span
              className="cap-nle-status-dot"
              style={{ background: activeAccent }}
              aria-hidden="true"
            />
            <div className="cap-nle-step-text">
              <span className="cap-nle-step-kicker">
                {activeClip
                  ? `${activeClip.trackId} · ${activeClip.label}`
                  : 'NLE WORKSTATION'}
              </span>
              <span className="cap-nle-step-title">
                {activeClip
                  ? activeClip.stepTitle
                  : 'Sequence Overview'}
              </span>
            </div>
          </div>

          <div
            className="cap-nle-timecode-bar"
            aria-label="Current playhead and clip timecode range"
          >
            <span className="cap-nle-tc-live">{liveTimecode}</span>
            <span className="cap-nle-tc-sep" aria-hidden="true">
              |
            </span>
            <span className="cap-nle-tc-range">
              <span>{activeClip?.timecodeIn ?? '00:00:00'}</span>
              <span className="cap-nle-tc-sep" aria-hidden="true">
                →
              </span>
              <span>{activeClip?.timecodeOut ?? totalDurationLabel}</span>
            </span>
          </div>

          {tabs.length > 1 && (
            <div
              className="cap-nle-tabs"
              role="tablist"
              aria-label="Workstation views"
            >
              {tabs.map((tab) => {
                const selected = tab.id === activeTabId;
                return (
                  <button
                    key={tab.id}
                    id={`${instanceId}-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${instanceId}-panel-${tab.id}`}
                    className="cap-nle-tab-btn"
                    onClick={() => setActiveTabId(tab.id)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </header>

        {isTimelineView ? (
          <div
            id={`${instanceId}-panel-${TIMELINE_TAB_ID}`}
            role="tabpanel"
            aria-labelledby={
              tabs.length > 1
                ? `${instanceId}-tab-${TIMELINE_TAB_ID}`
                : undefined
            }
          >
            {/* Preview Monitor */}
            <div className="cap-nle-preview-stage">
              {renderPreview
                ? renderPreview(activeClip, currentProgress)
                : renderDefaultPreview()}
            </div>

            {/* Multi-Track NLE Timeline */}
            <div className="cap-nle-timeline-scroll">
              <div className="cap-nle-timeline-inner">
                {/* Timecode Ruler */}
                <div className="cap-nle-ruler-row">
                  <div className="cap-nle-ruler-corner">
                    <span>TC</span>
                    <span className="cap-nle-ruler-corner-total">
                      {totalDurationLabel}
                    </span>
                  </div>

                  <div
                    className="cap-nle-ruler-interactive"
                    role="slider"
                    tabIndex={0}
                    aria-label="Timeline playhead scrub ruler"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(currentProgress * 100)}
                    aria-valuetext={liveTimecode}
                    onPointerDown={handleScrubStart}
                    onPointerMove={handleScrubMove}
                    onPointerUp={handleScrubEnd}
                    onPointerCancel={handleScrubEnd}
                    onKeyDown={handleRulerKeyDown}
                  >
                    {RULER_TICKS.map((pct) => {
                      const isMajor = pct % 25 === 0;
                      const labelClass =
                        pct === 0
                          ? 'cap-nle-tick-label cap-nle-tick-label-start'
                          : pct === 100
                            ? 'cap-nle-tick-label cap-nle-tick-label-end'
                            : 'cap-nle-tick-label';

                      return (
                        <React.Fragment key={pct}>
                          <span
                            className={`cap-nle-tick ${
                              isMajor
                                ? 'cap-nle-tick-major'
                                : 'cap-nle-tick-minor'
                            }`}
                            style={{ left: `${pct}%` }}
                            aria-hidden="true"
                          />
                          {isMajor && (
                            <span
                              className={labelClass}
                              style={{ left: `${pct}%` }}
                              aria-hidden="true"
                            >
                              {formatProgressToTimecode(
                                pct / 100,
                                parsedDuration
                              )}
                            </span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* 5-Track Lanes + Sticky Headers */}
                <div className="cap-nle-tracks-wrapper">
                  <div className="cap-nle-headers-col">
                    {TRACK_ORDER.map((track) => {
                      const label = trackLabels?.[track.id] ?? track.defaultLabel;
                      return (
                        <div
                          key={track.id}
                          className="cap-nle-track-header"
                          title={`${track.id} — ${label}`}
                        >
                          <span
                            className="cap-nle-track-badge"
                            style={{
                              borderColor: track.colorVar,
                              color: track.colorVar,
                            }}
                          >
                            {track.id}
                          </span>
                          <span className="cap-nle-track-name">{label}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    ref={lanesRef}
                    className="cap-nle-lanes-col"
                    onPointerDown={handleScrubStart}
                    onPointerMove={handleScrubMove}
                    onPointerUp={handleScrubEnd}
                    onPointerCancel={handleScrubEnd}
                  >
                    {TRACK_ORDER.map((track) => {
                      const trackClips = clipsByTrack[track.id];
                      return (
                        <div
                          key={track.id}
                          className={
                            track.kind === 'audio'
                              ? 'cap-nle-lane cap-nle-lane-audio'
                              : 'cap-nle-lane'
                          }
                          data-track-id={track.id}
                        >
                          {trackClips.map((clip) => {
                            const { start, end } = normalizeClipBounds(clip);
                            const widthPct = Math.max(end - start, 1.5);
                            const isActive = activeClip?.id === clip.id;
                            const clipAccent =
                              clip.accentColor ?? track.colorVar;
                            const waveformBars =
                              track.kind === 'audio'
                                ? generateWaveformBars(clip.id, 28)
                                : null;

                            return (
                              <button
                                key={clip.id}
                                type="button"
                                className={
                                  isActive
                                    ? 'cap-nle-clip cap-nle-clip-active'
                                    : 'cap-nle-clip'
                                }
                                style={
                                  {
                                    left: `${start}%`,
                                    width: `${widthPct}%`,
                                    '--_clip-accent': clipAccent,
                                  } as React.CSSProperties
                                }
                                aria-pressed={isActive}
                                title={`${clip.stepTitle} (${clip.timecodeIn} → ${clip.timecodeOut})`}
                                onPointerDown={(event) => {
                                  event.stopPropagation();
                                }}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  handleClipClick(clip);
                                }}
                              >
                                <span
                                  className="cap-nle-clip-stripe"
                                  aria-hidden="true"
                                />

                                {waveformBars && (
                                  <svg
                                    className="cap-nle-waveform"
                                    viewBox="0 0 112 32"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                  >
                                    {waveformBars.map((barHeight, idx) => {
                                      const h = (barHeight / 100) * 28;
                                      const y = (32 - h) / 2;
                                      return (
                                        <rect
                                          key={idx}
                                          x={idx * 4}
                                          y={y}
                                          width={2}
                                          height={h}
                                          rx={1}
                                          fill={clipAccent}
                                        />
                                      );
                                    })}
                                  </svg>
                                )}

                                <span className="cap-nle-clip-label">
                                  {clip.label}
                                </span>
                                <span className="cap-nle-clip-tc">
                                  {clip.timecodeIn} – {clip.timecodeOut}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Vertical Scrub Playhead across Ruler + 5 Tracks */}
                <div className="cap-nle-playhead-overlay">
                  <div
                    className={
                      !isDragging && !isControlled
                        ? 'cap-nle-playhead cap-nle-playhead-smooth'
                        : 'cap-nle-playhead'
                    }
                    style={{ left: `${currentProgress * 100}%` }}
                    onPointerDown={handleScrubStart}
                    onPointerMove={handleScrubMove}
                    onPointerUp={handleScrubEnd}
                    onPointerCancel={handleScrubEnd}
                    aria-hidden="true"
                  >
                    {isDragging && (
                      <span className="cap-nle-playhead-badge">
                        {liveTimecode}
                      </span>
                    )}
                    <span className="cap-nle-playhead-cap" />
                    <span className="cap-nle-playhead-line" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            id={`${instanceId}-panel-${activeTabObject.id}`}
            role="tabpanel"
            aria-labelledby={`${instanceId}-tab-${activeTabObject.id}`}
            className="cap-nle-tab-panel"
          >
            {activeTabObject.content}
          </div>
        )}
      </div>
    </section>
  );
};

export default NleProcessSimulator;