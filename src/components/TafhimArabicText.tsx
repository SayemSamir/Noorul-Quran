import React, { useMemo } from 'react';
import { getTajweedColor, tokenizeTajweed } from '../lib/tafhimData';

interface TafhimArabicTextProps {
  text: string;
  tajweed: boolean;
  isDark: boolean;
  fontFamily: string;
  fontSize: number;
  lineHeight?: number;
  color: string;
  align?: 'right' | 'center';
  className?: string;
}

export function TafhimArabicText({
  text,
  tajweed,
  isDark,
  fontFamily,
  fontSize,
  lineHeight = 2.15,
  color,
  align = 'right',
  className = '',
}: TafhimArabicTextProps) {
  const spans = useMemo(() => (tajweed ? tokenizeTajweed(text) : null), [text, tajweed]);

  return (
    <p
      dir="rtl"
      lang="ar"
      style={{
        fontFamily,
        fontSize: `${fontSize}px`,
        color,
        textAlign: align,
        lineHeight,
        letterSpacing: 0,
        fontSynthesisWeight: 'none',
        fontSynthesisStyle: 'none',
      }}
      className={`font-normal not-italic tracking-normal select-text ${className}`}
    >
      {spans
        ? spans.map((sp, idx) => {
            const c = getTajweedColor(sp.rule, isDark);
            return c ? (
              <span key={idx} style={{ color: c }}>
                {sp.text}
              </span>
            ) : (
              <React.Fragment key={idx}>{sp.text}</React.Fragment>
            );
          })
        : text}
    </p>
  );
}
