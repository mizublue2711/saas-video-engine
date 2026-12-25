import React, { useEffect, useMemo, useState } from 'react';

/**
 * Regex phát hiện ký tự Hangul:
 * - Hangul Syllables: \uAC00-\uD7AF
 * - Hangul Jamo: \u1100-\u11FF
 * - Hangul Compatibility Jamo: \u3130-\u318F
 */
const HANGUL_CHAR_REGEX = /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/;
const LATIN_OR_VIET_LETTER_REGEX = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/;
const HANGUL_RUN_SPLIT_REGEX =
  /([\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]+(?:[\s0-9.,!?;:·~'"()[\]/-]*[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]+)*)/g;

const DEFAULT_DISPLAY_FONT =
  "var(--cap-font-display, 'Space Grotesk', sans-serif)";
const DEFAULT_EDITORIAL_FONT =
  "var(--cap-font-editorial, 'Newsreader', Georgia, serif)";
const DEFAULT_KOREAN_FONT =
  "var(--cap-font-korean, 'Pretendard', 'Noto Sans KR', sans-serif)";
const DEFAULT_EDITORIAL_COLOR = 'var(--cap-accent-editorial, #8B6EFF)';
const DEFAULT_TEXT_COLOR = 'var(--cap-text-primary, #F5F5F7)';

export interface EditorialSegment {
  text: string;
  editorial?: boolean; // true = Newsreader Italic lowercase 1.1em #8B6EFF (trừ Hangul)
  color?: string;
}

export interface EditorialMixTextProps {
  text?: string; // Hỗ trợ cú pháp *nhấn mạnh* (hỗ trợ escape \*)
  segments?: EditorialSegment[];
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
  lang?: 'en' | 'vi' | 'ko' | string;
  editorialColor?: string; // Mặc định: var(--cap-accent-editorial, #8B6EFF)
  disableItalicForKorean?: boolean; // Mặc định: true
  progress?: number; // 0.0 -> 1.0
  className?: string;
  style?: React.CSSProperties;
}

interface StyledRun {
  text: string;
  editorial: boolean;
  isHangul: boolean;
  color?: string;
}

interface RevealToken {
  text: string;
  isWhitespace: boolean;
  wordIndex: number;
  run: StyledRun;
}

/**
 * Kiểm tra chuỗi có chứa ký tự Hangul hay không.
 */
export function containsHangul(value: string): boolean {
  return HANGUL_CHAR_REGEX.test(value);
}

/**
 * Parse chuỗi markdown nhẹ có cặp dấu sao `*nhấn mạnh*` thành mảng EditorialSegment.
 * - Hỗ trợ escape `\*` để giữ nguyên dấu sao literal.
 * - Nếu gặp dấu `*` không đóng cặp, giữ nguyên dưới dạng chữ thường để không mất nội dung.
 */
export function parseEditorialText(input: string): EditorialSegment[] {
  if (!input) return [];

  const segments: EditorialSegment[] = [];
  let buffer = '';
  let index = 0;

  const flushPlain = () => {
    if (buffer.length > 0) {
      segments.push({ text: buffer, editorial: false });
      buffer = '';
    }
  };

  while (index < input.length) {
    const ch = input[index];

    if (ch === '\\' && index + 1 < input.length && input[index + 1] === '*') {
      buffer += '*';
      index += 2;
      continue;
    }

    if (ch === '*') {
      let closingIndex = -1;
      let cursor = index + 1;
      let editorialContent = '';

      while (cursor < input.length) {
        if (
          input[cursor] === '\\' &&
          cursor + 1 < input.length &&
          input[cursor + 1] === '*'
        ) {
          editorialContent += '*';
          cursor += 2;
          continue;
        }
        if (input[cursor] === '*') {
          closingIndex = cursor;
          break;
        }
        editorialContent += input[cursor];
        cursor += 1;
      }

      if (closingIndex !== -1 && editorialContent.length > 0) {
        flushPlain();
        segments.push({ text: editorialContent, editorial: true });
        index = closingIndex + 1;
        continue;
      }
    }

    buffer += ch;
    index += 1;
  }

  flushPlain();
  return segments;
}

/**
 * Tách một EditorialSegment thành các run Hangul và phi-Hangul độc lập
 * để xử lý hỗn hợp đa ngôn ngữ (VD: "AI 기반 *창의적인 vision*") mà không làm vỡ nét tiếng Hàn.
 */
function splitSegmentIntoScriptRuns(
  segment: EditorialSegment,
  isKoreanLang: boolean
): StyledRun[] {
  const { text, editorial = false, color } = segment;
  if (!text) return [];

  const hasHangul = containsHangul(text);
  const hasLatinOrViet = LATIN_OR_VIET_LETTER_REGEX.test(text);

  if (!hasHangul) {
    // Nếu đang ở ngữ cảnh lang="ko" và đoạn chỉ có số/dấu câu (không có chữ Latin/Việt),
    // giữ chung họ font Hàn để đồng bộ độ cao và nhịp chữ.
    const treatAsKorean = isKoreanLang && !hasLatinOrViet;
    return [{ text, editorial, isHangul: treatAsKorean, color }];
  }

  // Đoạn chỉ chứa Hangul (+ số/dấu câu/khoảng trắng), không xen chữ Latin/Việt
  if (!hasLatinOrViet) {
    return [{ text, editorial, isHangul: true, color }];
  }

  // Đoạn pha trộn Hangul + Latin/Việt: tách run chính xác theo script
  const parts = text.split(HANGUL_RUN_SPLIT_REGEX).filter((p) => p.length > 0);
  return parts.map((part) => ({
    text: part,
    editorial,
    isHangul: containsHangul(part),
    color,
  }));
}

/**
 * Kẹp giá trị tiến trình trong khoảng [0, 1].
 */
function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 1;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Tính easing cubic-out mượt cho từng từ theo progress (0.0 -> 1.0).
 */
function computeWordReveal(
  progress: number,
  wordIndex: number,
  totalWords: number
): number {
  const p = clamp01(progress);
  if (totalWords <= 1) {
    return 1 - Math.pow(1 - p, 3);
  }

  const windowSize = Math.min(
    0.5,
    Math.max(0.22, 1 / (totalWords * 0.45 + 1))
  );
  const start = (wordIndex / (totalWords - 1)) * (1 - windowSize);
  const local = clamp01((p - start) / windowSize);
  return 1 - Math.pow(1 - local, 3);
}

/**
 * Tạo inline style chuẩn SSOT cho từng run dựa trên script & trạng thái editorial.
 */
function buildRunStyle(
  run: StyledRun,
  editorialColor: string,
  disableItalicForKorean: boolean,
  isKoreanLang: boolean
): React.CSSProperties {
  const accentColor = run.color ?? editorialColor;
  const shouldGuardKorean =
    disableItalicForKorean && (run.isHangul || (isKoreanLang && run.isHangul));

  if (run.editorial) {
    // HANGUL SAFE GUARD: Không ép Newsreader / italic lên tiếng Hàn
    if (shouldGuardKorean) {
      return {
        fontFamily: DEFAULT_KOREAN_FONT,
        fontStyle: 'normal',
        textTransform: 'none',
        fontSize: '1em',
        color: accentColor,
        wordBreak: 'keep-all',
      };
    }

    // Trường hợp người dùng chủ động tắt guard (disableItalicForKorean={false}) trên Hangul:
    // vẫn dùng font Hangul để tránh vỡ glyph/tofu.
    if (run.isHangul) {
      return {
        fontFamily: DEFAULT_KOREAN_FONT,
        fontStyle: 'italic',
        textTransform: 'none',
        fontSize: '1em',
        color: accentColor,
        wordBreak: 'keep-all',
      };
    }

    // Editorial Serif Italic chuẩn cho chữ Latin / Tiếng Việt
    return {
      fontFamily: DEFAULT_EDITORIAL_FONT,
      fontStyle: 'italic',
      textTransform: 'lowercase',
      fontSize: '1.1em',
      lineHeight: 'inherit',
      color: accentColor,
      fontOpticalSizing: 'auto',
      letterSpacing: '-0.01em',
    };
  }

  // Phần chữ đứng sắc cạnh (Geometric Display hoặc Hangul sạch)
  if (run.isHangul) {
    return {
      fontFamily: DEFAULT_KOREAN_FONT,
      fontStyle: 'normal',
      wordBreak: 'keep-all',
      ...(run.color ? { color: run.color } : {}),
    };
  }

  return {
    fontFamily: DEFAULT_DISPLAY_FONT,
    fontStyle: 'normal',
    ...(run.color ? { color: run.color } : {}),
  };
}

/**
 * EditorialMixText
 *
 * Thành phần Typography phối hợp `Space Grotesk` (chữ đứng sắc cạnh) với
 * `Newsreader Italic` (`lowercase`, `1.1em`, `#8B6EFF` trên nền `#070708`),
 * tích hợp Hangul Safe Guard tự động bảo vệ ký tự tiếng Hàn không bị gãy nét.
 */
export const EditorialMixText: React.FC<EditorialMixTextProps> = ({
  text,
  segments,
  as = 'p',
  lang,
  editorialColor = DEFAULT_EDITORIAL_COLOR,
  disableItalicForKorean = true,
  progress,
  className,
  style,
}) => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);

    updatePreference();
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', updatePreference);
      return () => mediaQuery.removeEventListener('change', updatePreference);
    }

    mediaQuery.addListener(updatePreference);
    return () => mediaQuery.removeListener(updatePreference);
  }, []);

  const isKoreanLang = useMemo(
    () => typeof lang === 'string' && lang.toLowerCase().startsWith('ko'),
    [lang]
  );

  const resolvedSegments = useMemo<EditorialSegment[]>(() => {
    if (segments && segments.length > 0) {
      return segments;
    }
    if (typeof text === 'string' && text.length > 0) {
      return parseEditorialText(text);
    }
    return [];
  }, [segments, text]);

  const styledRuns = useMemo<StyledRun[]>(() => {
    const runs: StyledRun[] = [];
    for (const seg of resolvedSegments) {
      const splitRuns = splitSegmentIntoScriptRuns(seg, isKoreanLang);
      for (const run of splitRuns) {
        runs.push(run);
      }
    }
    return runs;
  }, [resolvedSegments, isKoreanLang]);

  const hasAnyHangul = useMemo(
    () => styledRuns.some((run) => run.isHangul),
    [styledRuns]
  );

  const isProgressControlled =
    typeof progress === 'number' && Number.isFinite(progress);

  const revealPlan = useMemo<{
    tokens: RevealToken[];
    totalWords: number;
  } | null>(() => {
    if (!isProgressControlled) return null;

    const tokens: RevealToken[] = [];
    let wordCounter = 0;

    for (const run of styledRuns) {
      const chunks = run.text.split(/(\s+)/);
      for (const chunk of chunks) {
        if (!chunk) continue;
        const isWhitespace = /^\s+$/.test(chunk);
        tokens.push({
          text: chunk,
          isWhitespace,
          wordIndex: isWhitespace ? -1 : wordCounter++,
          run,
        });
      }
    }

    return { tokens, totalWords: wordCounter };
  }, [isProgressControlled, styledRuns]);

  const Component = as;

  const rootStyle: React.CSSProperties = {
    fontFamily:
      isKoreanLang || hasAnyHangul
        ? `${DEFAULT_DISPLAY_FONT}, ${DEFAULT_KOREAN_FONT}`
        : DEFAULT_DISPLAY_FONT,
    color: DEFAULT_TEXT_COLOR,
    fontKerning: 'normal',
    textRendering: 'optimizeLegibility',
    ...(isKoreanLang || hasAnyHangul ? { wordBreak: 'keep-all' } : {}),
    ...style,
  };

  return (
    <Component
      lang={lang}
      className={className}
      style={rootStyle}
      data-cap-component="EditorialMixText"
      data-cap-hangul-guard={disableItalicForKorean ? 'active' : 'off'}
    >
      {isProgressControlled && revealPlan
        ? revealPlan.tokens.map((token, idx) => {
            if (token.isWhitespace) {
              return <React.Fragment key={idx}>{token.text}</React.Fragment>;
            }

            const revealed = computeWordReveal(
              progress as number,
              token.wordIndex,
              revealPlan.totalWords
            );
            const runStyle = buildRunStyle(
              token.run,
              editorialColor,
              disableItalicForKorean,
              isKoreanLang
            );

            const translateYEm = prefersReducedMotion
              ? 0
              : (1 - revealed) * 0.32;

            return (
              <span
                key={idx}
                data-editorial={token.run.editorial ? 'true' : undefined}
                data-hangul={token.run.isHangul ? 'true' : undefined}
                style={{
                  ...runStyle,
                  display: 'inline-block',
                  opacity: revealed,
                  transform:
                    translateYEm > 0.001
                      ? `translate3d(0, ${translateYEm.toFixed(4)}em, 0)`
                      : 'none',
                  willChange:
                    revealed > 0 && revealed < 1
                      ? 'opacity, transform'
                      : undefined,
                }}
              >
                {token.text}
              </span>
            );
          })
        : styledRuns.map((run, idx) => {
            const runStyle = buildRunStyle(
              run,
              editorialColor,
              disableItalicForKorean,
              isKoreanLang
            );

            return (
              <span
                key={idx}
                data-editorial={run.editorial ? 'true' : undefined}
                data-hangul={run.isHangul ? 'true' : undefined}
                style={runStyle}
              >
                {run.text}
              </span>
            );
          })}
    </Component>
  );
};

export default EditorialMixText;