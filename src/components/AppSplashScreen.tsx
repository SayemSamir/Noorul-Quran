import React, { useEffect, useState } from 'react';
import { translate } from '../i18n/I18nContext';
import type { UiLang } from '../types';

interface AppSplashScreenProps {
  uiLang: UiLang;
  /** True once initial app data (114 Surahs directory or offline fallback) has resolved. */
  isDataReady: boolean;
  /** Called after the exit fade completes so the overlay can unmount cleanly. */
  onFinished: () => void;
}

const MIN_VISIBLE_MS = 1250;
const MAX_WAIT_MS = 3500;
const EXIT_DURATION_MS = 460;

export function AppSplashScreen({ uiLang, isDataReady, onFinished }: AppSplashScreenProps) {
  const bn = uiLang === 'bn';
  const t = (key: string) => translate(uiLang, key);
  const [minElapsed, setMinElapsed] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [forceReady, setForceReady] = useState(false);
  const [exiting, setExiting] = useState(false);

  // Lock body scroll while the splash overlay is active
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Ensure the logo intro breathes smoothly even when cached data loads in <10ms
  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
    const maxTimer = window.setTimeout(() => setForceReady(true), MAX_WAIT_MS);

    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) setFontsReady(true);
        })
        .catch(() => {
          if (!cancelled) setFontsReady(true);
        });
    } else {
      setFontsReady(true);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  const readyToExit = forceReady || (minElapsed && isDataReady && fontsReady);

  useEffect(() => {
    if (!readyToExit || exiting) return;
    setExiting(true);
    const exitTimer = window.setTimeout(() => {
      onFinished();
    }, EXIT_DURATION_MS);
    return () => window.clearTimeout(exitTimer);
  }, [readyToExit, exiting, onFinished]);

  // Real initialization progress mapped from actual boot milestones
  const progress = readyToExit
    ? 100
    : isDataReady && fontsReady
      ? 88
      : isDataReady
        ? 68
        : fontsReady
          ? 44
          : 24;

  const statusText = readyToExit
    ? t('app.welcome')
    : isDataReady
      ? t('app.preparing')
      : t('app.loading');

  const handleTapSkip = () => {
    if (isDataReady && !exiting) {
      setForceReady(true);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('app.launching')}
      onClick={handleTapSkip}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-between px-6 py-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.25rem,env(safe-area-inset-bottom))] select-none transition-all duration-[460ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting ? 'opacity-0 scale-[1.035] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #0d4a38 0%, #052e24 46%, #031c15 100%)',
      }}
    >
      {/* Subtle Islamic geometric 8-point rosette watermark */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 400"
        className="pointer-events-none fixed inset-0 w-full h-full opacity-[0.045] object-cover"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="nq-splash-geo" width="80" height="80" patternUnits="userSpaceOnUse">
            <path
              d="M40 4 L51 29 L76 40 L51 51 L40 76 L29 51 L4 40 L29 29 Z"
              fill="none"
              stroke="#d6b36a"
              strokeWidth="0.8"
            />
            <circle cx="40" cy="40" r="10" fill="none" stroke="#d6b36a" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="400" height="400" fill="url(#nq-splash-geo)" />
      </svg>

      {/* Top Bismillah whisper */}
      <div
        className="relative z-10 text-center nq-splash-rise"
        style={{ animationDelay: '0.12s' }}
      >
        <p
          dir="rtl"
          lang="ar"
          className="font-arabic text-lg sm:text-xl text-[#f0d99a]/80 tracking-wide"
        >
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </p>
      </div>

      {/* Center Logo Seal with concentric gold rings */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
          {/* Warm breathing aura */}
          <div
            aria-hidden="true"
            className="nq-splash-aura absolute inset-2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(214,179,106,0.30) 0%, rgba(214,179,106,0.08) 46%, transparent 72%)',
            }}
          />

          {/* Outer slow-orbiting hairline ring */}
          <svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            className="nq-splash-orbit absolute inset-0 w-full h-full"
          >
            <circle
              cx="100"
              cy="100"
              r="94"
              fill="none"
              stroke="rgba(214,179,106,0.22)"
              strokeWidth="0.8"
              strokeDasharray="3 5"
            />
            <circle cx="100" cy="6" r="2.2" fill="#f0d99a" opacity="0.85" />
            <circle cx="100" cy="194" r="1.8" fill="#d6b36a" opacity="0.6" />
          </svg>

          {/* Counter-rotating octagonal geometric frame */}
          <svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            className="nq-splash-orbit-rev absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] opacity-55"
          >
            <rect
              x="34"
              y="34"
              width="132"
              height="132"
              rx="18"
              fill="none"
              stroke="rgba(240,217,154,0.22)"
              strokeWidth="0.9"
            />
            <rect
              x="34"
              y="34"
              width="132"
              height="132"
              rx="18"
              fill="none"
              stroke="rgba(214,179,106,0.22)"
              strokeWidth="0.9"
              transform="rotate(45 100 100)"
            />
          </svg>

          {/* Primary Emblem */}
          <div className="nq-splash-logo relative w-28 h-28 sm:w-32 sm:h-32 rounded-full p-[3px] bg-gradient-to-br from-[#f0d99a] via-[#d6b36a] to-[#8c6a2c] shadow-[0_14px_48px_rgba(0,0,0,0.45),0_0_32px_rgba(214,179,106,0.22)]">
            <img
              src="/noorul-logo-round.png"
              alt={t('app.logoAlt')}
              className="w-full h-full rounded-full object-cover bg-[#052e24]"
              draggable={false}
            />
          </div>
        </div>

        {/* Brand Wordmark */}
        <div
          className="mt-5 text-center space-y-1.5 nq-splash-rise"
          style={{ animationDelay: '0.22s' }}
        >
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-2xl sm:text-3xl text-[#f0d99a] leading-none"
          >
            نُورُ الْقُرْآن
          </p>
          <h1 className={`${bn ? 'font-bengali' : 'font-sans'} text-2xl sm:text-[28px] font-bold tracking-tight text-[#f8f5ec] leading-tight`}>
            {t('app.name')}
          </h1>
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#d6b36a]/80 font-medium">
            {t('app.tagline')}
          </p>
        </div>
      </div>

      {/* Bottom Hairline Initialization Bar */}
      <div
        className="relative z-10 w-full max-w-[220px] flex flex-col items-center gap-3 nq-splash-rise"
        style={{ animationDelay: '0.34s' }}
      >
        <div className="relative w-full h-[2.5px] rounded-full bg-white/12 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out relative overflow-hidden"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #b88c3e 0%, #f0d99a 60%, #d6b36a 100%)',
            }}
          >
            <span
              aria-hidden="true"
              className="nq-splash-shimmer absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent"
            />
          </div>
        </div>
        <p className={`${bn ? 'font-bengali' : 'font-sans'} text-xs text-[#f0d99a]/75 tracking-wide`}>
          {statusText}
        </p>
      </div>
    </div>
  );
}
