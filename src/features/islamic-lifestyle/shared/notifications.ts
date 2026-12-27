import type { CorePrayerName, DailyPrayerTimings, PrayerNotifMap } from './types';
import { applyMinuteOffset, CORE_PRAYERS, hhmmToMinutes, PRAYER_LABELS } from './formatters';

interface CapacitorLocalNotifPlugin {
  requestPermissions?: () => Promise<{ display?: string }>;
  cancel?: (opts: { notifications: Array<{ id: number }> }) => Promise<void>;
  schedule?: (opts: {
    notifications: Array<{
      id: number;
      title: string;
      body: string;
      schedule: { at: Date };
    }>;
  }) => Promise<void>;
}

function getCapacitorLocalNotifs(): CapacitorLocalNotifPlugin | null {
  const w = window as unknown as {
    Capacitor?: { Plugins?: { LocalNotifications?: CapacitorLocalNotifPlugin } };
  };
  return w.Capacitor?.Plugins?.LocalNotifications ?? null;
}

export function getNotificationSupport(): {
  capacitor: boolean;
  web: boolean;
  permission: NotificationPermission | 'unsupported';
} {
  const capacitor = Boolean(getCapacitorLocalNotifs()?.schedule);
  const web = typeof window !== 'undefined' && 'Notification' in window;
  const permission: NotificationPermission | 'unsupported' = web
    ? Notification.permission
    : 'unsupported';
  return { capacitor, web, permission };
}

export async function requestLifestyleNotifPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  const cap = getCapacitorLocalNotifs();
  if (cap?.requestPermissions) {
    try {
      const res = await cap.requestPermissions();
      return res.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      const perm = await Notification.requestPermission();
      return perm === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  return 'unsupported';
}

const PRAYER_NOTIF_IDS: Record<CorePrayerName, number> = {
  Fajr: 9101,
  Dhuhr: 9102,
  Asr: 9103,
  Maghrib: 9104,
  Isha: 9105,
};

/**
 * Schedules today's remaining prayer reminders via Capacitor LocalNotifications
 * when running inside Android with the plugin installed. On web browsers, sends
 * an instant confirmation notification only if permission is granted (browsers
 * cannot guarantee background timers once the tab is closed).
 */
export async function syncPrayerNotifications(
  today: DailyPrayerTimings,
  prefs: PrayerNotifMap,
  adjustments: Record<CorePrayerName, number>,
  uiLang: 'bn' | 'en'
): Promise<{ scheduledCount: number; mode: 'capacitor' | 'web' | 'none' }> {
  const cap = getCapacitorLocalNotifs();
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  if (cap?.schedule && cap?.cancel) {
    try {
      await cap.cancel({
        notifications: CORE_PRAYERS.map((p) => ({ id: PRAYER_NOTIF_IDS[p] })),
      });
      const notifications: Array<{
        id: number;
        title: string;
        body: string;
        schedule: { at: Date };
      }> = [];
      for (const p of CORE_PRAYERS) {
        const cfg = prefs[p];
        if (!cfg.enabled) continue;
        const adjTime = applyMinuteOffset(today.timings[p], adjustments[p] || 0);
        const targetMins = hhmmToMinutes(adjTime) - (cfg.mode === 'reminder' ? cfg.minutesBefore : 0);
        if (targetMins <= nowMins) continue;
        const at = new Date(now);
        at.setHours(Math.floor(targetMins / 60), targetMins % 60, 0, 0);
        notifications.push({
          id: PRAYER_NOTIF_IDS[p],
          title:
            uiLang === 'bn'
              ? cfg.mode === 'adhan'
                ? `${PRAYER_LABELS[p].bn} ওয়াক্ত শুরু`
                : `${PRAYER_LABELS[p].bn} নামাজের রিমাইন্ডার`
              : cfg.mode === 'adhan'
              ? `${PRAYER_LABELS[p].en} Time`
              : `${PRAYER_LABELS[p].en} Reminder`,
          body:
            uiLang === 'bn'
              ? `${PRAYER_LABELS[p].bn} সময়: ${adjTime}`
              : `${PRAYER_LABELS[p].en} at ${adjTime}`,
          schedule: { at },
        });
      }
      if (notifications.length > 0) {
        await cap.schedule({ notifications });
      }
      return { scheduledCount: notifications.length, mode: 'capacitor' };
    } catch {
      return { scheduledCount: 0, mode: 'none' };
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    const enabledCount = CORE_PRAYERS.filter((p) => prefs[p].enabled).length;
    return { scheduledCount: enabledCount, mode: 'web' };
  }
  return { scheduledCount: 0, mode: 'none' };
}

export function fireWebNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
    });
  } catch {
    // ignore restricted contexts
  }
}
