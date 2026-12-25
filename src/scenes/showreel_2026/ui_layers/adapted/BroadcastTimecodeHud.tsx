import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface BroadcastHudSection {
  id: string;
  code: string;
  title: string;
  startProgress?: number;
}

export interface BroadcastTimecodeHudProps {
  progress?: number;
  autoTrackScroll?: boolean;
  totalDurationSec?: number;
  fps?: number;
  sections?: BroadcastHudSection[];
  activeSectionId?: string;
  positioning?: 'fixed' | 'sticky' | 'static';
  showFrameCount?: boolean;
  reducedMotion?: boolean;
  onSelectSection?: (section: BroadcastHudSection) => void;
  rightSlot?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

interface NormalizedSection {
  section: BroadcastHudSection;
  startProgress: number;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

function formatBroadcastTimecode(
  progress: number,
  totalDurationSec: number,
  fps: number,
  showFrameCount: boolean
): string {
  const safeProgress = clamp01(progress);
  const safeDuration = Number.isFinite(totalDurationSec) && totalDurationSec > 0 ? totalDurationSec : 0;
  const safeFps = Number.isFinite(fps) && fps >= 1 ? Math.round(fps) : 60;

  const totalFrames = Math.round(safeDuration * safeFps);
  const currentTotalFrames = Math.round(safeProgress * totalFrames);

  const frame = currentTotalFrames % safeFps;
  const totalSeconds = Math.floor(currentTotalFrames / safeFps);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);

  if (showFrameCount) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}:${pad2(frame)}`;
  }
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

function normalizeSections(sections?: BroadcastHudSection[]): NormalizedSection[] {
  if (!sections || sections.length === 0) return [];
  const count = sections.length;

  return sections
    .map((section, index) => {
      const fallbackStart = count > 1 ? index / count : 0;
      const startProgress =
        typeof section.startProgress === 'number' && Number.isFinite(section.startProgress)
          ? clamp01(section.startProgress)
          : fallbackStart;

      return { section, startProgress };
    })
    .sort((a, b) => a.startProgress - b.startProgress);
}

function resolveSectionByProgress(
  normalized: NormalizedSection[],
  progress: number
): BroadcastHudSection | null {
  if (normalized.length === 0) return null;
  const safeProgress = clamp01(progress);

  let current = normalized[0].section;
  for (let i = 0; i < normalized.length; i += 1) {
    if (safeProgress >= normalized[i].startProgress - 0.0001) {
      current = normalized[i].section;
    } else {
      break;
    }
  }
  return current;
}

const HUD_STYLES = `
.cap-bth-root {
  --_bg: var(--cap-hud-bg, rgba(7, 7, 8, 0.84));
  --_border: var(--cap-border-hairline, rgba(255, 255, 255, 0.12));
  --_text-primary: var(--cap-text-primary, #F4F4F6);
  --_text-secondary: var(--cap-text-secondary, rgba(244, 244, 246, 0.68));
  --_text-muted: var(--cap-text-muted, rgba(244, 244, 246, 0.42));
  --_accent: var(--cap-accent, #5322ff);
  --_accent-light: var(--cap-accent-light, #8B6EFF);
  --_accent-glow: var(--cap-accent-glow, rgba(83, 34, 255, 0.45));
  --_track-bg: var(--cap-track-bg, rgba(255, 255, 255, 0.14));
  --_tick-color: var(--cap-tick-color, rgba(255, 255, 255, 0.34));
  --_status-live: var(--cap-status-live, #FF3B5C);
  --_badge-bg: var(--cap-badge-bg, rgba(255, 255, 255, 0.05));
  --_font-mono: var(--cap-font-mono, 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
  --_font-sans: var(--cap-font-sans, 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif);
  --_height: var(--cap-hud-height, 44px);
  --_z-index: var(--cap-hud-z-index, 50);

  box-sizing: border-box;
  width: 100%;
  min-height: var(--_height);
  background: var(--_bg);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-top: 1px solid var(--_border);
  border-radius: 0px;
  color: var(--_text-primary);
  font-family: var(--_font-sans);
  user-select: none;
  -webkit-font-smoothing: antialiased;
}

.cap-bth-root *,
.cap-bth-root *::before,
.cap-bth-root *::after {
  box-sizing: border-box;
}

.cap-bth-pos-fixed {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: var(--_z-index);
}

.cap-bth-pos-sticky {
  position: sticky;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: var(--_z-index);
}

.cap-bth-pos-static {
  position: static;
}

.cap-bth-inner {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  width: 100%;
  min-height: var(--_height);
  padding: 6px 16px;
}

/* LEFT ZONE: REC DOT + TIMECODE */
.cap-bth-left {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-shrink: 0;
}

.cap-bth-rec-indicator {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--_font-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--_text-muted);
}

.cap-bth-rec-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--_status-live);
  box-shadow: 0 0 8px var(--_status-live);
  flex-shrink: 0;
  animation: none;
}

.cap-bth-reduced-motion .cap-bth-rec-dot {
  animation: none;
  box-shadow: none;
}

@keyframes cap-bth-pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.35;
    transform: scale(0.88);
  }
}

.cap-bth-timecode {
  font-family: var(--_font-mono);
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1, "zero" 1;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.06em;
  line-height: 1;
  color: var(--_text-primary);
  white-space: nowrap;
}

.cap-bth-divider {
  width: 1px;
  height: 14px;
  background: var(--_border);
  flex-shrink: 0;
}

/* CENTER ZONE: ACTIVE SECTION + 2PX PROGRESS TRACK */
.cap-bth-center {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  width: 100%;
}

.cap-bth-section-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.cap-bth-section-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-family: var(--_font-mono);
  font-size: 11px;
  line-height: 1.1;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.cap-bth-section-code {
  color: var(--_accent-light);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  flex-shrink: 0;
}

.cap-bth-section-sep {
  color: var(--_text-muted);
  flex-shrink: 0;
}

.cap-bth-section-title {
  color: var(--_text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cap-bth-track-wrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  height: 10px;
}

.cap-bth-track {
  position: relative;
  width: 100%;
  height: 2px;
  background: var(--_track-bg);
  border-radius: 0px;
  overflow: visible;
}

.cap-bth-track-fill {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: linear-gradient(90deg, var(--_accent) 0%, var(--_accent-light) 100%);
  box-shadow: 0 0 10px var(--_accent-glow);
  transform-origin: left center;
  will-change: transform;
  pointer-events: none;
}

.cap-bth-ticks {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.cap-bth-tick-btn {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 14px;
  height: 14px;
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: 0px;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
  cursor: pointer;
}

.cap-bth-tick-btn[data-interactive="false"] {
  pointer-events: none;
  cursor: default;
}

.cap-bth-tick-btn:focus-visible {
  outline: 1px solid var(--_accent-light);
  outline-offset: 1px;
}

.cap-bth-tick-mark {
  display: block;
  width: 1px;
  height: 8px;
  background: var(--_tick-color);
  transition: none;
}

.cap-bth-reduced-motion .cap-bth-tick-mark {
  transition: none;
}

.cap-bth-tick-btn[data-passed="true"] .cap-bth-tick-mark {
  background: var(--_accent-light);
}

.cap-bth-tick-btn[data-active="true"] .cap-bth-tick-mark {
  width: 2px;
  height: 10px;
  background: var(--_text-primary);
}

.cap-bth-tick-btn[data-interactive="true"]:hover .cap-bth-tick-mark {
  height: 10px;
  background: var(--_text-primary);
}

/* RIGHT ZONE: PERCENTAGE + FPS BADGE + RIGHT SLOT */
.cap-bth-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.cap-bth-metric-pct {
  font-family: var(--_font-mono);
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.06em;
  color: var(--_text-secondary);
  min-width: 36px;
  text-align: right;
  white-space: nowrap;
}

.cap-bth-fps-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 20px;
  padding: 0 6px;
  background: var(--_badge-bg);
  border: 1px solid var(--_border);
  border-radius: 0px;
  font-family: var(--_font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: var(--_text-muted);
  white-space: nowrap;
}

.cap-bth-right-slot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

/* REDUCED MOTION VIA SYSTEM PREFERENCE */
@media (prefers-reduced-motion: reduce) {
  .cap-bth-rec-dot {
    animation: none;
    box-shadow: none;
  }
  .cap-bth-tick-mark {
    transition: none;
  }
}

/* RESPONSIVE <= 768px: COMPACT BROADCAST MODE */
@media (max-width: 768px) {
  .cap-bth-inner {
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 10px;
    padding: 6px 12px;
  }

  .cap-bth-rec-label,
  .cap-bth-divider,
  .cap-bth-fps-badge,
  .cap-bth-metric-pct {
    display: none;
  }

  .cap-bth-left {
    gap: 6px;
  }

  .cap-bth-timecode {
    font-size: 11px;
    letter-spacing: 0.04em;
  }

  .cap-bth-section-label {
    font-size: 10px;
    letter-spacing: 0.05em;
  }
}
`;

export const BroadcastTimecodeHud: React.FC<BroadcastTimecodeHudProps> = ({
  progress,
  autoTrackScroll = false,
  totalDurationSec = 30,
  fps = 60,
  sections,
  activeSectionId,
  positioning = 'fixed',
  showFrameCount = true,
  reducedMotion,
  onSelectSection,
  rightSlot,
  className,
  style,
}) => {
  const isControlled = typeof progress === 'number' && Number.isFinite(progress);

  const [trackedProgress, setTrackedProgress] = useState<number>(0);
  const [viewportSectionId, setViewportSectionId] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
  const rafIdRef = useRef<number | null>(null);

  const normalizedSections = useMemo(() => normalizeSections(sections), [sections]);

  useEffect(() => {
    if (typeof reducedMotion === 'boolean') return;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, [reducedMotion]);

  const measureScrollState = useCallback(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const docEl = document.documentElement;
    const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
    const nextProgress = maxScroll > 0 ? clamp01(window.scrollY / maxScroll) : 0;

    setTrackedProgress(nextProgress);

    if (normalizedSections.length === 0) {
      setViewportSectionId(null);
      return;
    }

    const anchorY = window.innerHeight * 0.42;
    let matchedDomElement = false;
    let detectedId: string | null = null;

    for (let i = 0; i < normalizedSections.length; i += 1) {
      const candidate = normalizedSections[i].section;
      const el = document.getElementById(candidate.id);
      if (!el) continue;

      matchedDomElement = true;
      const rect = el.getBoundingClientRect();
      if (rect.top <= anchorY) {
        detectedId = candidate.id;
      }
    }

    if (matchedDomElement) {
      if (nextProgress >= 0.995) {
        setViewportSectionId(normalizedSections[normalizedSections.length - 1].section.id);
      } else {
        setViewportSectionId(detectedId ?? normalizedSections[0].section.id);
      }
    } else {
      setViewportSectionId(null);
    }
  }, [normalizedSections]);

  useEffect(() => {
    if (isControlled || !autoTrackScroll) return;
    if (typeof window === 'undefined') return;

    measureScrollState();

    const scheduleMeasure = () => {
      if (rafIdRef.current !== null) return;
      rafIdRef.current = /* disabled in Remotion */ ((cb: FrameRequestCallback) => 0)(() => {
        rafIdRef.current = null;
        measureScrollState();
      });
    };

    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [isControlled, autoTrackScroll, measureScrollState]);

  const effectiveProgress = isControlled
    ? clamp01(progress as number)
    : autoTrackScroll
      ? trackedProgress
      : 0;

  const isReducedMotion =
    typeof reducedMotion === 'boolean' ? reducedMotion : prefersReducedMotion;

  const safeFps = Number.isFinite(fps) && fps >= 1 ? Math.round(fps) : 60;

  const formattedTimecode = useMemo(
    () => formatBroadcastTimecode(effectiveProgress, totalDurationSec, safeFps, showFrameCount),
    [effectiveProgress, totalDurationSec, safeFps, showFrameCount]
  );

  const percentValue = Math.round(effectiveProgress * 100);
  const formattedPercent = `${String(percentValue).padStart(2, '0')}%`;

  const activeSection = useMemo<BroadcastHudSection | null>(() => {
    if (normalizedSections.length === 0) return null;

    if (activeSectionId) {
      const explicit = normalizedSections.find((item) => item.section.id === activeSectionId);
      if (explicit) return explicit.section;
    }

    if (!isControlled && autoTrackScroll && viewportSectionId) {
      const fromDom = normalizedSections.find((item) => item.section.id === viewportSectionId);
      if (fromDom) return fromDom.section;
    }

    return resolveSectionByProgress(normalizedSections, effectiveProgress);
  }, [
    normalizedSections,
    activeSectionId,
    isControlled,
    autoTrackScroll,
    viewportSectionId,
    effectiveProgress,
  ]);

  const displayCode = activeSection ? activeSection.code : '00';
  const displayTitle = activeSection ? activeSection.title : 'TIMELINE';

  const handleTickClick = useCallback(
    (section: BroadcastHudSection) => {
      if (onSelectSection) {
        onSelectSection(section);
      }
    },
    [onSelectSection]
  );

  const rootClasses = [
    'cap-bth-root',
    `cap-bth-pos-${positioning}`,
    isReducedMotion ? 'cap-bth-reduced-motion' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside
      className={rootClasses}
      style={style}
      aria-label="Broadcast timecode HUD"
      data-cap-component="BroadcastTimecodeHud"
      data-cap-positioning={positioning}
    >
      <style data-cap-style="BroadcastTimecodeHud">{HUD_STYLES}</style>

      <div className="cap-bth-inner">
        {/* LEFT: STATUS DOT & TABULAR TIMECODE */}
        <div className="cap-bth-left">
          <span className="cap-bth-rec-indicator" aria-hidden="true">
            <span className="cap-bth-rec-dot" />
            <span className="cap-bth-rec-label">TC</span>
          </span>

          <time
            className="cap-bth-timecode"
            aria-label={`Timecode ${formattedTimecode}`}
          >
            {formattedTimecode}
          </time>

          <span className="cap-bth-divider" aria-hidden="true" />
        </div>

        {/* CENTER: ACTIVE SECTION & 2PX PROGRESS BAR WITH CHAPTER TICKS */}
        <div className="cap-bth-center">
          <div className="cap-bth-section-row">
            <div className="cap-bth-section-label" title={`${displayCode} // ${displayTitle}`}>
              <span className="cap-bth-section-code">{displayCode}</span>
              <span className="cap-bth-section-sep" aria-hidden="true">
                //
              </span>
              <span className="cap-bth-section-title">{displayTitle}</span>
            </div>
          </div>

          <div
            className="cap-bth-track-wrap"
            role="progressbar"
            aria-label="Timeline scroll progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentValue}
            aria-valuetext={`${percentValue}% — ${displayCode} ${displayTitle}`}
          >
            <div className="cap-bth-track">
              <div
                className="cap-bth-track-fill"
                style={{ transform: `scaleX(${effectiveProgress})` }}
              />

              {normalizedSections.length > 0 && (
                <div className="cap-bth-ticks">
                  {normalizedSections.map(({ section, startProgress }) => {
                    const isPassed = effectiveProgress >= startProgress - 0.0001;
                    const isActive = activeSection?.id === section.id;
                    const isInteractive = typeof onSelectSection === 'function';

                    return (
                      <button
                        key={section.id}
                        type="button"
                        className="cap-bth-tick-btn"
                        style={{ left: `${startProgress * 100}%` }}
                        data-passed={isPassed ? 'true' : 'false'}
                        data-active={isActive ? 'true' : 'false'}
                        data-interactive={isInteractive ? 'true' : 'false'}
                        tabIndex={isInteractive ? 0 : -1}
                        aria-label={`Jump to section ${section.code} ${section.title}`}
                        title={`${section.code} // ${section.title}`}
                        onClick={isInteractive ? () => handleTickClick(section) : undefined}
                      >
                        <span className="cap-bth-tick-mark" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: SCROLL PERCENTAGE, FPS BADGE & CUSTOM SLOT */}
        <div className="cap-bth-right">
          <span className="cap-bth-metric-pct" aria-label={`Progress ${formattedPercent}`}>
            {formattedPercent}
          </span>

          <span className="cap-bth-fps-badge" aria-label={`${safeFps} frames per second`}>
            {safeFps}FPS
          </span>

          {rightSlot ? <div className="cap-bth-right-slot">{rightSlot}</div> : null}
        </div>
      </div>
    </aside>
  );
};

export default BroadcastTimecodeHud;