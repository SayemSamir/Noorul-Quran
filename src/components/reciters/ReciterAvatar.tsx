import React, { useEffect, useState } from 'react';

interface ReciterAvatarProps {
  src?: string;
  name: string;
  className?: string;
  textClassName?: string;
  loading?: 'lazy' | 'eager';
}

function getInitials(name: string): string {
  const parts = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'Q';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function ReciterAvatar({
  src,
  name,
  className = 'w-12 h-12 rounded-full',
  textClassName = 'text-xs font-semibold',
  loading = 'lazy',
}: ReciterAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const trimmed = (src || '').trim();
  if (!trimmed || failed) {
    return (
      <span
        aria-label={name}
        role="img"
        className={`${className} inline-flex items-center justify-center bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/35 select-none shrink-0 ${textClassName}`}
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={trimmed}
      alt={name}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover object-top shrink-0`}
    />
  );
}
