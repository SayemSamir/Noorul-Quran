import React, { useMemo } from 'react';
import { parseCommentaryBlocks } from '../lib/tafhimData';

interface TafhimCommentaryProps {
  html: string;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  headingColor?: string;
}

export function TafhimCommentary({
  html,
  fontFamily,
  fontSize,
  textColor,
  headingColor,
}: TafhimCommentaryProps) {
  const blocks = useMemo(() => parseCommentaryBlocks(html), [html]);

  return (
    <div
      style={{ fontFamily, fontSize: `${fontSize}px`, color: textColor }}
      className="space-y-3 leading-[1.85]"
    >
      {blocks.map((block, idx) =>
        block.type === 'heading' ? (
          <h4
            key={idx}
            style={{ color: headingColor ?? textColor }}
            className="font-bold text-[1.08em] pt-2 pb-0.5"
          >
            {block.text}
          </h4>
        ) : (
          <p key={idx} className="whitespace-pre-line">
            {block.text}
          </p>
        )
      )}
    </div>
  );
}
