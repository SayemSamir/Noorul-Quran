// Real Daily Quran Reminder Scheduler (Timezone-aware Local Timer + Service Worker Notification + Capacitor LocalNotifications)

import type { AppSettingsPrefs } from './quranCollections';
import { DAILY_AYAHS, toBnDigits } from './quranMeta';
import type { UiLang } from '../types';
import {
  fireWebNotification,
  getNotificationSupport,
  requestLifestyleNotifPermission,
} from '../features/islamic-lifestyle/shared/notifications';

const DAILY_NOTIF_ID = 9201;
const STORAGE_LAST_FIRED = 'noorul_daily_notif_last_date_v1';

interface CapacitorSchedulePlugin {
  cancel?: (opts: { notifications: Array<{ id: number }> }) => Promise<void>;
  schedule?: (opts: {
    notifications: Array<{
      id: number;
      title: string;
      body: string;
      schedule: { at: Date; every?: 'day'; repeats?: boolean };
    }>;
  }) => Promise<void>;
}

function getCapNotifs(): CapacitorSchedulePlugin | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    Capacitor?: { Plugins?: { LocalNotifications?: CapacitorSchedulePlugin } };
  };
  return w.Capacitor?.Plugins?.LocalNotifications ?? null;
}

export function getLocalCalendarDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTimezoneName(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
  } catch {
    return 'Local Time';
  }
}

export function parseDailyTime(timeStr: string): { hour: number; minute: number } {
  const parts = String(timeStr || '09:00').split(':');
  const parsedHour = Number(parts[0]);
  const parsedMinute = Number(parts[1]);
  const hour = Math.min(23, Math.max(0, parts[0] !== '' && Number.isFinite(parsedHour) ? Math.trunc(parsedHour) : 9));
  const minute = Math.min(59, Math.max(0, parts[1] !== '' && Number.isFinite(parsedMinute) ? Math.trunc(parsedMinute) : 0));
  return { hour, minute };
}

export function getTodayDailyAyah() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const idx = Math.floor(diff / 86400000) % DAILY_AYAHS.length;
  return DAILY_AYAHS[idx];
}

export function buildDailyReminderCopy(uiLang: UiLang): { title: string; body: string } {
  const ayah = getTodayDailyAyah();
  if (uiLang === 'bn') {
    return {
      title: `দৈনিক কুরআনের আয়াত · ${ayah.surahNameBn} ${toBnDigits(ayah.surah)}:${toBnDigits(ayah.ayah)}`,
      body: ayah.bn,
    };
  }
  return {
    title: `Daily Ayah · ${ayah.surahNameEn} ${ayah.surah}:${ayah.ayah}`,
    body: ayah.en,
  };
}

export function computeNextOccurrenceDate(timeStr: string, now = new Date()): Date {
  const { hour, minute } = parseDailyTime(timeStr);
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}

export async function syncDailyReminderSchedule(
  enabled: boolean,
  timeStr: string,
  uiLang: UiLang
): Promise<{
  mode: 'capacitor' | 'web' | 'disabled' | 'denied' | 'unsupported';
  nextRunAt: Date | null;
}> {
  const cap = getCapNotifs();
  if (cap?.cancel) {
    try {
      await cap.cancel({ notifications: [{ id: DAILY_NOTIF_ID }] });
    } catch {
      // ignore cancel errors
    }
  }

  if (!enabled) {
    return { mode: 'disabled', nextRunAt: null };
  }

  const nextRunAt = computeNextOccurrenceDate(timeStr);
  const copy = buildDailyReminderCopy(uiLang);

  if (cap?.schedule) {
    try {
      await cap.schedule({
        notifications: [
          {
            id: DAILY_NOTIF_ID,
            title: copy.title,
            body: copy.body,
            schedule: { at: nextRunAt, every: 'day', repeats: true },
          },
        ],
      });
      return { mode: 'capacitor', nextRunAt };
    } catch {
      // fallback to web check
    }
  }

  const support = getNotificationSupport();
  if (!support.web) return { mode: 'unsupported', nextRunAt };
  if (support.permission === 'denied') return { mode: 'denied', nextRunAt };
  if (support.permission === 'granted') return { mode: 'web', nextRunAt };
  return { mode: 'unsupported', nextRunAt };
}

export async function enableDailyNotificationWithPermission(
  timeStr: string,
  uiLang: UiLang
): Promise<'granted' | 'denied' | 'unsupported'> {
  const perm = await requestLifestyleNotifPermission();
  if (perm === 'granted') {
    await syncDailyReminderSchedule(true, timeStr, uiLang);
  }
  return perm;
}

export async function sendTestDailyNotification(uiLang: UiLang): Promise<boolean> {
  const copy = buildDailyReminderCopy(uiLang);
  return fireWebNotification(copy.title, copy.body);
}

/**
 * Foreground timezone-aware monitor for Web/PWA sessions. Checks whether the configured
 * local reminder minute has arrived today and hasn't fired yet, returning an in-app
 * notification payload as graceful fallback if browser Notification is unavailable.
 */
export function checkAndFireDueDailyReminder(
  settings: Pick<AppSettingsPrefs, 'dailyNotification' | 'dailyNotificationTime'>,
  uiLang: UiLang
): { title: string; body: string; deliveredNative: boolean } | null {
  if (!settings.dailyNotification) return null;

  const now = new Date();
  const todayKey = getLocalCalendarDateKey(now);
  try {
    if (localStorage.getItem(STORAGE_LAST_FIRED) === todayKey) {
      return null;
    }
  } catch {
    // ignore storage read error
  }

  const { hour, minute } = parseDailyTime(settings.dailyNotificationTime);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const targetMins = hour * 60 + minute;

  // Fire if within the active local minute or same-day catch-up window (up to 4 hours after scheduled time while app is open)
  if (nowMins < targetMins || nowMins > targetMins + 240) {
    return null;
  }

  try {
    localStorage.setItem(STORAGE_LAST_FIRED, todayKey);
  } catch {
    // ignore storage write error
  }

  const copy = buildDailyReminderCopy(uiLang);
  const support = getNotificationSupport();
  const canFireWeb = support.web && support.permission === 'granted';
  if (canFireWeb) {
    void fireWebNotification(copy.title, copy.body);
  }
  return {
    title: copy.title,
    body: copy.body,
    deliveredNative: canFireWeb,
  };
}
