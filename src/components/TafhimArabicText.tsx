import React, { useMemo } from 'react';
import { getTajweedColor, tokenizeTajweed } from '../lib/tafhimData';

interface TafhimArabicTextProps {
  text: string;
  tajweed: boolean;
  isDark: boolean;
  fontFamily: string;
  fontSize: number;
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
  color,
  align = 'right',
  className = '',
}: TafhimArabicTextProps) {
  const spans = useMemo(() => (tajweed ? tokenizeTajweed(text) : null), [text, tajweed]);

  return (
    <p
      dir="rtl"
      style={{
        fontFamily,
        fontSize: `${fontSize}px`,
        color,
        textAlign: align,
        lineHeight: 2.1,
      }}
      className={`font-normal tracking-normal select-text ${className}`}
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
