import React, { useMemo } from 'react';
import { parseCommentaryBlocks } from '../lib/tafhimData';

interface TafhimCommentaryProps {
  html: string;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  headingColor?: string;
}

// Matches Arabic letters, combining harakat, tatweel, presentation forms, and Quranic stop marks
const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const ARABIC_RUN_RE =
  /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:[\s\u060C\u061B\u061F\u0640\u06D6-\u06ED\u06DD\u06DE\u06E9\uFD3E\uFD3F.,:;؛،؟!'"\-–—]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*)/g;

interface TextSegment {
  text: string;
  isArabic: boolean;
}

function splitArabicRuns(input: string): TextSegment[] {
  if (!input || !ARABIC_CHAR_RE.test(input)) {
    return [{ text: input, isArabic: false }];
  }

  const segments: TextSegment[] = [];
  let lastIndex = 0;
  ARABIC_RUN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = ARABIC_RUN_RE.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: input.slice(lastIndex, match.index), isArabic: false });
    }
    // Keep trailing ASCII punctuation outside the RTL span so English/Bengali reading order stays natural
    const rawMatch = match[0];
    const trimmedMatch = rawMatch.replace(/[.,:;'"\-–—!\s]+$/, '');
    const trailing = rawMatch.slice(trimmedMatch.length);
    if (trimmedMatch) {
      segments.push({ text: trimmedMatch, isArabic: true });
    }
    if (trailing) {
      segments.push({ text: trailing, isArabic: false });
    }
    lastIndex = match.index + rawMatch.length;
  }

  if (lastIndex < input.length) {
    segments.push({ text: input.slice(lastIndex), isArabic: false });
  }
  return segments;
}

function isStandaloneArabicBlock(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned || !ARABIC_CHAR_RE.test(cleaned)) return false;
  // Strip Arabic characters, diacritics, whitespace, brackets, and common verse punctuation
  const nonArabic = cleaned.replace(
    /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s0-9٠-٩.,:;؛،؟!'"()\[\]{}﴿﴾«»\-–—]/g,
    ''
  );
  return nonArabic.length === 0;
}

function renderMixedText(text: string, arabicColor: string) {
  const segments = splitArabicRuns(text);
  if (segments.length === 1 && !segments[0].isArabic) {
    return text;
  }
  return segments.map((seg, i) =>
    seg.isArabic ? (
      <span
        key={i}
        dir="rtl"
        lang="ar"
        style={{ color: arabicColor }}
        className="tafsir-arabic-inline"
      >
        {seg.text}
      </span>
    ) : (
      <React.Fragment key={i}>{seg.text}</React.Fragment>
    )
  );
}

export function TafhimCommentary({
  html,
  fontFamily,
  fontSize,
  textColor,
  headingColor,
}: TafhimCommentaryProps) {
  const blocks = useMemo(() => parseCommentaryBlocks(html), [html]);
  const arabicColor = headingColor ?? textColor;

  return (
    <div
      style={{ fontFamily, fontSize: `${fontSize}px`, color: textColor }}
      className="space-y-3 leading-[1.85]"
    >
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h4
              key={idx}
              style={{ color: headingColor ?? textColor }}
              className="font-bold text-[1.08em] pt-2 pb-0.5"
            >
              {renderMixedText(block.text, arabicColor)}
            </h4>
          );
        }

        if (isStandaloneArabicBlock(block.text)) {
          return (
            <p
              key={idx}
              dir="rtl"
              lang="ar"
              style={{ color: arabicColor }}
              className="tafsir-arabic-block my-2"
            >
              {block.text}
            </p>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-line">
            {renderMixedText(block.text, arabicColor)}
          </p>
        );
      })}
    </div>
  );
}
