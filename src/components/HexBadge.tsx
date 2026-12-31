import React from 'react';

interface HexBadgeProps {
  label: string;
  active?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Soft rounded hexagon badge matching the editorial warm parchment Surah/Juz list design.
 */
export function HexBadge({ label, active = false, size = 'md', className = '' }: HexBadgeProps) {
  const dim =
    size === 'sm' ? 'w-9 h-9 text-xs' : size === 'lg' ? 'w-12 h-12 text-sm' : 'w-11 h-11 text-[13px]';

  return (
    <span
      className={`nq-hex-badge ${active ? 'nq-hex-badge-active' : ''} ${dim} ${className}`}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M21.2 3.1a5.6 5.6 0 0 1 5.6 0l13.1 7.6a5.6 5.6 0 0 1 2.8 4.85v15.1a5.6 5.6 0 0 1-2.8 4.85l-13.1 7.6a5.6 5.6 0 0 1-5.6 0l-13.1-7.6a5.6 5.6 0 0 1-2.8-4.85v-15.1a5.6 5.6 0 0 1 2.8-4.85Z" />
      </svg>
      <span className="relative z-10 font-bold tabular-nums font-bengali leading-none">
        {label}
      </span>
    </span>
  );
}
