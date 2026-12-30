import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { UiLang } from '../types';

export function OfflineIndicator({ uiLang }: { uiLang: UiLang }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#92400e] text-amber-50 px-3.5 py-1.5 text-xs font-semibold shadow-lg border border-amber-300/40 font-bengali max-w-[92vw]">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span className="truncate">
        {uiLang === 'bn'
          ? 'অফলাইন মোড — সংরক্ষিত কুরআন, তাফসীর, হাদীস ও দোয়া চালু আছে'
          : 'Offline mode — saved Quran, Tafsir, Hadith & Dua available'}
      </span>
    </div>
  );
}
