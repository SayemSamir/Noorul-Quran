import React, { useEffect, useState } from 'react';
import { Bell, Square, Volume2, X } from 'lucide-react';
import type { UiLang } from '../../../types';
import { findDistrictById } from './bdDistricts';
import {
  applyMinuteOffset,
  CORE_PRAYERS,
  formatTimeDisplay,
  hhmmToMinutes,
  PRAYER_LABELS,
} from './formatters';
import {
  fireWebNotification,
  getAlertSoundEnabled,
  playAdhanAudio,
  playGentleReminderChime,
  stopAdhanAudio,
  useAdhanAudio,
} from './notifications';
import { computeFallbackDay } from '../prayer-times/prayerService';
import {
  DEFAULT_PRAYER_NOTIFS,
  DEFAULT_PRAYER_SETTINGS,
  idbGet,
  KEY_PRAYER_NOTIFS,
  KEY_PRAYER_SETTINGS,
  lsGet,
  lsSet,
} from './storage';
import type { CorePrayerName, DailyPrayerTimings, PrayerNotifMap, PrayerSettings } from './types';

interface PrayerAlertMonitorProps {
  uiLang: UiLang;
}

interface ActiveAlertBanner {
  prayer: CorePrayerName;
  mode: 'reminder' | 'adhan';
  prayerTimeDisplay: string;
}

const KEY_FIRED = 'noorul_ls_fired_alerts_v1';

async function resolveTodayTimings(settings: PrayerSettings): Promise<DailyPrayerTimings> {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const iso = `${year}-${String(month).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const district = findDistrictById(settings.districtId);
  const lat =
    settings.useCustomCoords && settings.customLat != null ? settings.customLat : district.lat;
  const lng =
    settings.useCustomCoords && settings.customLng != null ? settings.customLng : district.lng;

  const key = `prayer_${lat.toFixed(2)}_${lng.toFixed(2)}_${year}_${month}_m${settings.method}_s${settings.school}`;
  const cached = await idbGet<{ days: DailyPrayerTimings[] }>(key);
  const match = cached?.days?.find((d) => d.dateIso === iso);
  if (match) return match;

  const tz = Math.abs(lng - 90) < 8 ? 6 : -now.getTimezoneOffset() / 60;
  return computeFallbackDay(now, lat, lng, settings.method, settings.school, tz);
}

export function PrayerAlertMonitor({ uiLang }: PrayerAlertMonitorProps) {
  const bn = uiLang === 'bn';
  const [banner, setBanner] = useState<ActiveAlertBanner | null>(null);
  const adhan = useAdhanAudio();

  useEffect(() => {
    const checkAlerts = async () => {
      const notifs = lsGet<PrayerNotifMap>(KEY_PRAYER_NOTIFS, DEFAULT_PRAYER_NOTIFS);
      const anyEnabled = CORE_PRAYERS.some((p) => notifs[p]?.enabled);
      if (!anyEnabled) return;

      const settings = lsGet<PrayerSettings>(KEY_PRAYER_SETTINGS, DEFAULT_PRAYER_SETTINGS);
      const today = await resolveTodayTimings(settings);
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const firedMap = lsGet<Record<string, boolean>>(KEY_FIRED, {});

      for (const p of CORE_PRAYERS) {
        const cfg = notifs[p];
        if (!cfg?.enabled) continue;

        const adjHHMM = applyMinuteOffset(today.timings[p], settings.adjustments[p] || 0);
        const prayerMins = hhmmToMinutes(adjHHMM);
        const targetMins = prayerMins - (cfg.mode === 'reminder' ? cfg.minutesBefore : 0);
        const fireKey = `${today.dateIso}-${p}-${cfg.mode}-${targetMins}`;

        if (nowMins >= targetMins && nowMins <= targetMins + 1 && !firedMap[fireKey]) {
          lsSet(KEY_FIRED, { ...firedMap, [fireKey]: true });
          const displayTime = formatTimeDisplay(adjHHMM, settings.timeFormat, uiLang);
          const title = bn
            ? cfg.mode === 'adhan'
              ? `${PRAYER_LABELS[p].bn} ওয়াক্ত শুরু (আযান)`
              : `${PRAYER_LABELS[p].bn} নামাজের রিমাইন্ডার`
            : cfg.mode === 'adhan'
            ? `${PRAYER_LABELS[p].en} Time (Adhan)`
            : `${PRAYER_LABELS[p].en} Reminder`;
          const body = bn
            ? `${PRAYER_LABELS[p].bn} সময়: ${displayTime}`
            : `${PRAYER_LABELS[p].en} at ${displayTime}`;

          setBanner({ prayer: p, mode: cfg.mode, prayerTimeDisplay: displayTime });
          void fireWebNotification(title, body);

          if (getAlertSoundEnabled()) {
            if (cfg.mode === 'adhan') {
              void playAdhanAudio();
            } else {
              playGentleReminderChime();
            }
          }
          break;
        }
      }
    };

    void checkAlerts();
    const id = window.setInterval(() => void checkAlerts(), 12000);
    const onSettingsChanged = () => void checkAlerts();
    window.addEventListener('noorul-prayer-alert-settings-changed', onSettingsChanged);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('noorul-prayer-alert-settings-changed', onSettingsChanged);
    };
  }, [bn, uiLang]);

  if (!banner) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[70] w-[94vw] max-w-md rounded-2xl bg-[#063120] text-[#f8f4ea] border-2 border-[#d4af37] shadow-2xl p-4 font-bengali">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#d4af37]/20 text-[#f0d784] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#f0d784]">
              {banner.mode === 'adhan'
                ? bn
                  ? 'আযান ও ওয়াক্ত অ্যালার্ট'
                  : 'Adhan Alert'
                : bn
                ? 'নামাজের রিমাইন্ডার'
                : 'Prayer Reminder'}
            </p>
            <h4 className="text-base font-bold">
              {bn ? PRAYER_LABELS[banner.prayer].bn : PRAYER_LABELS[banner.prayer].en} ·{' '}
              {banner.prayerTimeDisplay}
            </h4>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            stopAdhanAudio();
            setBanner(null);
          }}
          className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        {adhan.status === 'playing' || adhan.status === 'loading' ? (
          <button
            type="button"
            onClick={stopAdhanAudio}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            {bn ? 'আযান থামান' : 'Stop Adhan'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void playAdhanAudio()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#d4af37] text-[#063120] text-xs font-bold cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            {bn ? 'আযান শুনুন' : 'Play Adhan'}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            stopAdhanAudio();
            setBanner(null);
          }}
          className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer"
        >
          {bn ? 'ঠিক আছে' : 'Dismiss'}
        </button>
      </div>
    </div>
  );
}
