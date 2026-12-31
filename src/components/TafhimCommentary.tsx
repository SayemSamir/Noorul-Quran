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
      className="space-y-4 leading-[1.9]"
    >
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h3
              key={idx}
              style={{ color: headingColor ?? textColor }}
              className={`font-bold text-[1.12em] leading-snug tracking-tight ${
                idx === 0 ? 'pt-0.5' : 'pt-4 border-t border-current/10'
              }`}
            >
              {renderMixedText(block.text, arabicColor)}
            </h3>
          );
        }

        if (block.type === 'quote') {
          const quoteIsArabic = isStandaloneArabicBlock(block.text);
          return (
            <blockquote
              key={idx}
              dir={quoteIsArabic ? 'rtl' : undefined}
              lang={quoteIsArabic ? 'ar' : undefined}
              className={`my-3 rounded-xl px-4 py-3.5 sm:px-5 border border-[#052e24]/10 dark:border-[#d6b36a]/20 bg-[#f1ede2]/65 dark:bg-white/[0.035] ${
                quoteIsArabic ? 'tafsir-arabic-block text-center' : 'italic opacity-95'
              }`}
              style={quoteIsArabic ? { color: arabicColor } : undefined}
            >
              {quoteIsArabic ? block.text : renderMixedText(block.text, arabicColor)}
            </blockquote>
          );
        }

        if (block.type === 'listitem') {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span
                aria-hidden="true"
                className="mt-[0.65em] w-1.5 h-1.5 rounded-full bg-[#b88f37] dark:bg-[#d6b36a] shrink-0"
              />
              <p className="flex-1 whitespace-pre-line">{renderMixedText(block.text, arabicColor)}</p>
            </div>
          );
        }

        if (isStandaloneArabicBlock(block.text)) {
          return (
            <p
              key={idx}
              dir="rtl"
              lang="ar"
              style={{ color: arabicColor }}
              className="tafsir-arabic-block my-3"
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

