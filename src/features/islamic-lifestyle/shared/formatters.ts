import { toBnDigits } from '../../../lib/tafhimData';
import type { CorePrayerName, PrayerName } from './types';
import { playArabicAudio, type PlayArabicOptions } from './arabicAudio';

export const PRAYER_LABELS: Record<PrayerName, { bn: string; en: string; ar: string }> = {
  Fajr: { bn: 'ফজর', en: 'Fajr', ar: 'الفجر' },
  Sunrise: { bn: 'সূর্যোদয়', en: 'Sunrise', ar: 'الشروق' },
  Dhuhr: { bn: 'যোহর', en: 'Dhuhr', ar: 'الظهر' },
  Asr: { bn: 'আসর', en: 'Asr', ar: 'العصر' },
  Sunset: { bn: 'সূর্যাস্ত', en: 'Sunset', ar: 'الغروب' },
  Maghrib: { bn: 'মাগরিব', en: 'Maghrib', ar: 'المغرب' },
  Isha: { bn: 'এশা', en: 'Isha', ar: 'العشاء' },
};

export const CORE_PRAYERS: CorePrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const HIJRI_MONTHS_BN: Record<number, string> = {
  1: 'মুহাররম',
  2: 'সফর',
  3: 'রবিউল আউয়াল',
  4: 'রবিউস সানি',
  5: 'জমাদিউল আউয়াল',
  6: 'জমাদিউস সানি',
  7: 'রজব',
  8: 'শাবান',
  9: 'রমজান',
  10: 'শাওয়াল',
  11: 'যিলকদ',
  12: 'যিলহজ',
};

export function cleanHHMM(raw: string): string {
  const m = String(raw || '').match(/(\d{1,2}):(\d{2})/);
  if (!m) return '00:00';
  return `${m[1].padStart(2, '0')}:${m[2]}`;
}

export function hhmmToMinutes(hhmm: string): number {
  const clean = cleanHHMM(hhmm);
  const [h, m] = clean.split(':').map(Number);
  return h * 60 + m;
}

export function applyMinuteOffset(hhmm: string, offsetMinutes: number): string {
  const total = ((hhmmToMinutes(hhmm) + offsetMinutes) % 1440 + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTimeDisplay(
  hhmm: string,
  format: '12' | '24',
  uiLang: 'bn' | 'en'
): string {
  const clean = cleanHHMM(hhmm);
  const [hRaw, mRaw] = clean.split(':').map(Number);
  if (format === '24') {
    const out = `${String(hRaw).padStart(2, '0')}:${String(mRaw).padStart(2, '0')}`;
    return uiLang === 'bn' ? toBnDigits(out) : out;
  }
  const suffix = hRaw >= 12 ? (uiLang === 'bn' ? 'PM' : 'PM') : (uiLang === 'bn' ? 'AM' : 'AM');
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  const out = `${String(h12).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${suffix}`;
  return uiLang === 'bn' ? toBnDigits(out) : out;
}

export function formatCountdown(totalSec: number, uiLang: 'bn' | 'en'): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const out = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return uiLang === 'bn' ? toBnDigits(out) : out;
}

export function numLocal(val: number | string, uiLang: 'bn' | 'en'): string {
  const s = String(val);
  return uiLang === 'bn' ? toBnDigits(s) : s;
}

export function formatSyncTime(iso: string | null, uiLang: 'bn' | 'en'): string {
  if (!iso) return uiLang === 'bn' ? 'কখনো সিঙ্ক হয়নি' : 'Not synced yet';
  try {
    const d = new Date(iso);
    const out = d.toLocaleString(uiLang === 'bn' ? 'bn-BD' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: 'short',
    });
    return out;
  } catch {
    return iso;
  }
}

/** Plays authentic studio reciter Arabic audio for Quranic & Hisnul Muslim Duas with offline/TTS fallback. */
export function speakArabic(text: string, opts?: PlayArabicOptions): boolean {
  if (typeof window === 'undefined' || !text.trim()) return false;
  void playArabicAudio(text, opts);
  return true;
}

export function isSpeechAvailable(): boolean {
  return typeof window !== 'undefined';
}
