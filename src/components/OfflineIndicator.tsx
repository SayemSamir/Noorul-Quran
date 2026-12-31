import React, { useEffect, useRef, useState } from 'react';
import { Wifi, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { UiLang } from '../types';

export function OfflineIndicator({ uiLang }: { uiLang: UiLang }) {
  const isOnline = useOnlineStatus();
  const bn = uiLang === 'bn';
  const [dismissedOffline, setDismissedOffline] = useState(false);
  const [showBackOnline, setShowBackOnline] = useState(false);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      setShowBackOnline(false);
      setDismissedOffline(false);
      return;
    }

    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setShowBackOnline(true);
      const timer = window.setTimeout(() => {
        setShowBackOnline(false);
      }, 3500);
      return () => window.clearTimeout(timer);
    }
  }, [isOnline]);

  if (isOnline && !showBackOnline) return null;
  if (!isOnline && dismissedOffline) return null;

  const fontClass = bn ? 'font-bengali' : 'font-sans';

  if (isOnline && showBackOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`fixed top-[4.25rem] left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#0b4635] text-emerald-50 px-3.5 py-1.5 text-xs font-semibold shadow-lg border border-[#d6b36a]/45 max-w-[92vw] ${fontClass}`}
      >
        <Wifi className="w-3.5 h-3.5 shrink-0 text-[#f0d99a]" />
        <span className="truncate">
          {bn ? 'আবার অনলাইনে যুক্ত হয়েছেন' : 'Back online — live content restored'}
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-[4.25rem] left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#92400e] text-amber-50 pl-3.5 pr-1.5 py-1.5 text-xs font-semibold shadow-lg border border-amber-300/40 max-w-[92vw] ${fontClass}`}
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span className="truncate">
        {bn
          ? 'অফলাইন মোড — সংরক্ষিত কুরআন, তাফসীর, হাদীস ও দোয়া চালু আছে'
          : 'Offline mode — saved Quran, Tafsir, Hadith & Dua available'}
      </span>
      <button
        type="button"
        onClick={() => setDismissedOffline(true)}
        aria-label={bn ? 'বার্তাটি বন্ধ করুন' : 'Dismiss offline notice'}
        className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
