import { useEffect, useState } from 'react';
import { apiUrl, detectBackendAvailable, isNativeApp, markBackendUnavailable, nativeHttpGetBytes } from '../../../lib/apiBase';
import type { CorePrayerName, DailyPrayerTimings, PrayerNotifMap } from './types';
import { applyMinuteOffset, CORE_PRAYERS, hhmmToMinutes, PRAYER_LABELS } from './formatters';
import { idbGet, idbSet, lsGet, lsSet } from './storage';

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
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    Capacitor?: { Plugins?: { LocalNotifications?: CapacitorLocalNotifPlugin } };
  };
  return w.Capacitor?.Plugins?.LocalNotifications ?? null;
}

const KEY_PRAYER_SOUND = 'noorul_ls_prayer_sound_v1';
const ADHAN_IDB_KEY = 'adhan_mp3_v1';

export function getAlertSoundEnabled(): boolean {
  return lsGet<boolean>(KEY_PRAYER_SOUND, true);
}

export function setAlertSoundEnabled(val: boolean): void {
  lsSet(KEY_PRAYER_SOUND, val);
}

export function getNotificationSupport(): {
  capacitor: boolean;
  web: boolean;
  permission: NotificationPermission | 'unsupported';
} {
  const capacitor = Boolean(getCapacitorLocalNotifs()?.schedule);
  const web = typeof window !== 'undefined' && 'Notification' in window && typeof Notification !== 'undefined';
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
  if (typeof window !== 'undefined' && 'Notification' in window && typeof Notification !== 'undefined') {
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
 * Schedules the next occurrence (today or tomorrow if passed) of each enabled prayer
 * via Capacitor LocalNotifications on Android, or reports enabled web alert count.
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
        const at = new Date(now);
        const wrappedMins = ((targetMins % 1440) + 1440) % 1440;
        if (targetMins <= nowMins) {
          at.setDate(at.getDate() + 1);
        }
        at.setHours(Math.floor(wrappedMins / 60), wrappedMins % 60, 0, 0);
        notifications.push({
          id: PRAYER_NOTIF_IDS[p],
          title:
            uiLang === 'bn'
              ? cfg.mode === 'adhan'
                ? `${PRAYER_LABELS[p].bn} ওয়াক্ত ও আযান`
                : `${PRAYER_LABELS[p].bn} নামাজের রিমাইন্ডার`
              : cfg.mode === 'adhan'
              ? `${PRAYER_LABELS[p].en} Time (Adhan)`
              : `${PRAYER_LABELS[p].en} Reminder`,
          body:
            uiLang === 'bn'
              ? `${PRAYER_LABELS[p].bn} ওয়াক্ত শুরু: ${adjTime}`
              : `${PRAYER_LABELS[p].en} starts at ${adjTime}`,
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

  const enabledCount = CORE_PRAYERS.filter((p) => prefs[p].enabled).length;
  if (typeof window !== 'undefined' && 'Notification' in window && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    return { scheduledCount: enabledCount, mode: 'web' };
  }
  return { scheduledCount: enabledCount, mode: 'none' };
}

/**
 * Fires a browser/PWA notification using ServiceWorkerRegistration.showNotification
 * first (required on Android Chrome/PWA) and falling back to window.Notification.
 */
export async function fireWebNotification(title: string, body: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window) || typeof Notification === 'undefined') return false;
  if (Notification.permission !== 'granted') return false;

  const options: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: 'noorul-prayer-alert',
  };

  if ('serviceWorker' in navigator) {
    try {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 900)),
      ]);
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, options);
        return true;
      }
    } catch {
      // fall back to window.Notification
    }
  }

  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

/** Gentle offline double-chime for Reminder alerts or offline Adhan fallback. */
export function playGentleReminderChime(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 calm triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);
      gain.gain.setValueAtTime(0.001, now + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.22 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.22 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + 0.6);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1800);
    return true;
  } catch {
    return false;
  }
}

export interface AdhanStatus {
  status: 'idle' | 'loading' | 'playing' | 'error';
  errorMsg: string | null;
}

let adhanAudio: HTMLAudioElement | null = null;
let adhanBlobUrl: string | null = null;
let adhanRunId = 0;
let adhanState: AdhanStatus = { status: 'idle', errorMsg: null };
const adhanListeners = new Set<(s: AdhanStatus) => void>();

function notifyAdhan(next: AdhanStatus) {
  adhanState = next;
  adhanListeners.forEach((fn) => fn(adhanState));
}

function cleanupAdhan() {
  if (adhanAudio) {
    try {
      adhanAudio.pause();
      adhanAudio.removeAttribute('src');
      adhanAudio.load();
    } catch {
      // ignore
    }
    adhanAudio = null;
  }
  if (adhanBlobUrl) {
    try {
      URL.revokeObjectURL(adhanBlobUrl);
    } catch {
      // ignore
    }
    adhanBlobUrl = null;
  }
}

export function stopAdhanAudio(): void {
  adhanRunId++;
  cleanupAdhan();
  notifyAdhan({ status: 'idle', errorMsg: null });
}

export async function playAdhanAudio(): Promise<boolean> {
  if (adhanState.status === 'playing' || adhanState.status === 'loading') {
    stopAdhanAudio();
    return true;
  }

  const runId = ++adhanRunId;
  cleanupAdhan();
  notifyAdhan({ status: 'loading', errorMsg: null });

  try {
    let buf = await idbGet<ArrayBuffer>(ADHAN_IDB_KEY);
    if (!buf || buf.byteLength < 4096) {
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        try {
          const res = await fetch(apiUrl('/api/audio/adhan'));
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (res.ok && !ct.includes('text/html')) {
            buf = await res.arrayBuffer();
          } else if (ct.includes('text/html')) {
            markBackendUnavailable();
          }
        } catch {
          buf = null;
        }
      }
      if (!buf || buf.byteLength < 4096) {
        const directSources = [
          'https://cdn.aladhan.com/audio/adhans/a1.mp3',
          'https://www.islamcan.com/audio/adhan/azan1.mp3',
        ];
        for (const src of directSources) {
          try {
            if (isNativeApp()) {
              const bytes = await nativeHttpGetBytes(src);
              if (bytes.byteLength >= 4096) {
                const copy = new Uint8Array(bytes.byteLength);
                copy.set(bytes);
                buf = copy.buffer;
                break;
              }
            } else {
              const r = await fetch(src);
              if (r.ok && !(r.headers.get('content-type') || '').toLowerCase().includes('text/html')) {
                const arr = await r.arrayBuffer();
                if (arr.byteLength >= 4096) {
                  buf = arr;
                  break;
                }
              }
            }
          } catch {
            // try next source
          }
        }
      }
      if (!buf || buf.byteLength < 4096) throw new Error('Invalid Adhan audio');
      idbSet(ADHAN_IDB_KEY, buf).catch(() => {});
    }

    if (adhanRunId !== runId) return true;

    const blob = new Blob([buf], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    adhanBlobUrl = url;
    const audio = new Audio(url);
    audio.preload = 'auto';
    adhanAudio = audio;

    audio.onplaying = () => {
      if (adhanAudio === audio) notifyAdhan({ status: 'playing', errorMsg: null });
    };
    audio.onended = () => {
      if (adhanAudio === audio) {
        cleanupAdhan();
        notifyAdhan({ status: 'idle', errorMsg: null });
      }
    };
    audio.onerror = () => {
      if (adhanAudio === audio) {
        cleanupAdhan();
        const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en';
        notifyAdhan({
          status: 'error',
          errorMsg: isEn ? 'Could not play Adhan audio.' : 'আযান অডিও চালানো যায়নি।',
        });
      }
    };

    await audio.play();
    return true;
  } catch {
    const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en';
    const chime = playGentleReminderChime();
    notifyAdhan({
      status: 'error',
      errorMsg: isEn
        ? chime
          ? 'If your browser blocks autoplay, tap the Test button above to hear the Adhan.'
          : 'An internet connection is required to load Adhan audio.'
        : chime
          ? 'ব্রাউজার স্বয়ংক্রিয় আযান বন্ধ রাখলে উপরে টেস্ট বাটনে ক্লিক করে শুনুন।'
          : 'আযান লোড করতে ইন্টারনেট সংযোগ প্রয়োজন।',
    });
    return false;
  }
}

export function useAdhanAudio(): AdhanStatus {
  const [snap, setSnap] = useState<AdhanStatus>(adhanState);
  useEffect(() => {
    adhanListeners.add(setSnap);
    return () => {
      adhanListeners.delete(setSnap);
    };
  }, []);
  return snap;
}
