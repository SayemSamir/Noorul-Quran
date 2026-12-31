import React, { useEffect, useState } from 'react';
import { Bell, BookOpen, X } from 'lucide-react';
import {
  checkAndFireDueDailyReminder,
  getTodayDailyAyah,
  syncDailyReminderSchedule,
} from '../lib/dailyReminder';
import type { AppSettingsPrefs } from '../lib/quranCollections';
import type { SurahSummary, UiLang } from '../types';

interface DailyReminderMonitorProps {
  uiLang: UiLang;
  appSettings: Pick<AppSettingsPrefs, 'dailyNotification' | 'dailyNotificationTime'>;
  surahs: SurahSummary[];
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
}

export function DailyReminderMonitor({
  uiLang,
  appSettings,
  surahs,
  onOpenSurah,
}: DailyReminderMonitorProps) {
  const bn = uiLang === 'bn';
  const [banner, setBanner] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    void syncDailyReminderSchedule(
      appSettings.dailyNotification,
      appSettings.dailyNotificationTime,
      uiLang
    );

    if (!appSettings.dailyNotification) {
      setBanner(null);
      return;
    }

    const evaluate = () => {
      const fired = checkAndFireDueDailyReminder(appSettings, uiLang);
      if (fired && !fired.deliveredNative) {
        // Graceful in-app fallback when browser Notification API is unavailable or blocked
        setBanner({ title: fired.title, body: fired.body });
      }
    };

    evaluate();
    const timer = window.setInterval(evaluate, 15000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') evaluate();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [appSettings.dailyNotification, appSettings.dailyNotificationTime, uiLang]);

  if (!banner) return null;

  const todayAyah = getTodayDailyAyah();
  const targetSurah = surahs.find((s) => s.number === todayAyah.surah) ?? null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-5 left-1/2 -translate-x-1/2 z-[68] w-[94vw] max-w-md rounded-2xl bg-[#052e24] text-[#f5f2ea] border border-[#d6b36a]/65 shadow-2xl p-4 font-bengali space-y-2.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#d6b36a]/20 text-[#f0d99a] flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#f0d99a] truncate">{banner.title}</p>
            <p className="text-xs text-[#f5f2ea]/90 leading-relaxed line-clamp-3 mt-0.5">
              {banner.body}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setBanner(null)}
          aria-label={bn ? 'বন্ধ করুন' : 'Dismiss'}
          className="p-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center justify-end gap-2">
        {targetSurah && (
          <button
            type="button"
            onClick={() => {
              onOpenSurah(targetSurah, todayAyah.ayah);
              setBanner(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#d6b36a] text-[#052e24] text-xs font-bold cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{bn ? 'আয়াত পড়ুন' : 'Read Ayah'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setBanner(null)}
          className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer"
        >
          {bn ? 'ঠিক আছে' : 'Dismiss'}
        </button>
      </div>
    </div>
  );
}
