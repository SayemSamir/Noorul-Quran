import { cleanHHMM } from '../shared/formatters';
import { idbGet, idbSet, updateSyncMeta } from '../shared/storage';
import type { DailyPrayerTimings, PrayerSettings } from '../shared/types';

export const CALCULATION_METHODS = [
  { id: 1, bn: 'কারাচি বিশ্ববিদ্যালয় (বাংলাদেশে প্রচলিত)', en: 'University of Islamic Sciences, Karachi' },
  { id: 3, bn: 'মুসলিম ওয়ার্ল্ড লিগ (MWL)', en: 'Muslim World League (MWL)' },
  { id: 2, bn: 'ISNA (উত্তর আমেরিকা)', en: 'Islamic Society of North America (ISNA)' },
  { id: 4, bn: 'উম্মুল কুরা, মক্কা', en: 'Umm al-Qura University, Makkah' },
  { id: 5, bn: 'মিশরীয় সাধারণ কর্তৃপক্ষ', en: 'Egyptian General Authority of Survey' },
];

function cacheKey(lat: number, lng: number, year: number, month: number, method: number, school: number): string {
  return `prayer_${lat.toFixed(2)}_${lng.toFixed(2)}_${year}_${month}_m${method}_s${school}`;
}

function toRad(d: number) { return (d * Math.PI) / 180; }
function toDeg(r: number) { return (r * 180) / Math.PI; }
function fixHour(h: number) { return ((h % 24) + 24) % 24; }
function fmtHour(h: number): string {
  const fixed = fixHour(h);
  const hh = Math.floor(fixed);
  const mm = Math.min(59, Math.round((fixed - hh) * 60));
  return `${String(hh === 24 ? 0 : hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Pure client-side astronomical prayer time estimate (UTC+6 default or browser offset)
 * used strictly as an offline fallback when both AlAdhan API and IndexedDB cache are unavailable.
 */
export function computeFallbackDay(
  date: Date,
  lat: number,
  lng: number,
  method: number,
  school: 0 | 1,
  tzHours = 6
): DailyPrayerTimings {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const solarNoon = 12 + tzHours - lng / 15 - eqTime / 60;
  const hourAngle = (angleDeg: number) => {
    const cosH =
      (Math.sin(toRad(angleDeg)) - Math.sin(toRad(lat)) * Math.sin(decl)) /
      (Math.cos(toRad(lat)) * Math.cos(decl));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return toDeg(Math.acos(clamped)) / 15;
  };

  const fajrAngle = method === 2 ? -15 : method === 4 ? -18.5 : method === 5 ? -19.5 : -18;
  const ishaAngle = method === 2 ? -15 : method === 3 ? -17 : method === 5 ? -17.5 : -18;

  const sunriseH = solarNoon - hourAngle(-0.833);
  const sunsetH = solarNoon + hourAngle(-0.833);
  const fajrH = solarNoon - hourAngle(fajrAngle);
  const ishaH = method === 4 ? sunsetH + 1.5 : solarNoon + hourAngle(ishaAngle);

  const shadowFactor = school === 1 ? 2 : 1;
  const asrAlt = toDeg(Math.atan(1 / (shadowFactor + Math.tan(Math.abs(toRad(lat) - decl)))));
  const asrH = solarNoon + hourAngle(asrAlt);

  const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;

  return {
    dateIso: iso,
    gregorianReadable: date.toDateString(),
    weekdayEn: date.toLocaleDateString('en-US', { weekday: 'long' }),
    hijriDay: 0,
    hijriMonthEn: '',
    hijriMonthAr: '',
    hijriMonthNum: 0,
    hijriYear: 0,
    timings: {
      Fajr: fmtHour(fajrH),
      Sunrise: fmtHour(sunriseH),
      Dhuhr: fmtHour(solarNoon + 0.03),
      Asr: fmtHour(asrH),
      Sunset: fmtHour(sunsetH),
      Maghrib: fmtHour(sunsetH + 0.02),
      Isha: fmtHour(ishaH),
    },
    source: 'offline-fallback',
  };
}

export interface MonthlyPrayerResult {
  days: DailyPrayerTimings[];
  source: 'aladhan' | 'cache' | 'offline-fallback';
  fetchedAt: string | null;
}

interface AlAdhanDay {
  timings: Record<string, string>;
  date: {
    readable: string;
    gregorian: { date: string; weekday: { en: string } };
    hijri: {
      day: string;
      year: string;
      month: { number: number; en: string; ar: string };
    };
  };
}

function parseAlAdhanDate(dmy: string): string {
  const [d, m, y] = dmy.split('-');
  if (!d || !m || !y) return dmy;
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

export async function fetchMonthlyPrayerTimes(
  lat: number,
  lng: number,
  year: number,
  month: number,
  settings: PrayerSettings,
  forceRefresh = false
): Promise<MonthlyPrayerResult> {
  const key = cacheKey(lat, lng, year, month, settings.method, settings.school);
  const cached = await idbGet<{ days: DailyPrayerTimings[]; fetchedAt: string }>(key);

  if (cached && !forceRefresh && cached.days.length >= 28) {
    return { days: cached.days, source: 'cache', fetchedAt: cached.fetchedAt };
  }

  try {
    const url = `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${lat.toFixed(
      4
    )}&longitude=${lng.toFixed(4)}&method=${settings.method}&school=${settings.school}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`AlAdhan HTTP ${res.status}`);
    const json = (await res.json()) as { code?: number; data?: AlAdhanDay[] };
    if (json.code !== 200 || !Array.isArray(json.data) || json.data.length === 0) {
      throw new Error('Invalid AlAdhan payload');
    }

    const days: DailyPrayerTimings[] = json.data.map((entry) => ({
      dateIso: parseAlAdhanDate(entry.date.gregorian.date),
      gregorianReadable: entry.date.readable,
      weekdayEn: entry.date.gregorian.weekday.en,
      hijriDay: Number(entry.date.hijri.day) || 1,
      hijriMonthEn: entry.date.hijri.month.en,
      hijriMonthAr: entry.date.hijri.month.ar,
      hijriMonthNum: Number(entry.date.hijri.month.number) || 1,
      hijriYear: Number(entry.date.hijri.year) || 1447,
      timings: {
        Fajr: cleanHHMM(entry.timings.Fajr),
        Sunrise: cleanHHMM(entry.timings.Sunrise),
        Dhuhr: cleanHHMM(entry.timings.Dhuhr),
        Asr: cleanHHMM(entry.timings.Asr),
        Sunset: cleanHHMM(entry.timings.Sunset),
        Maghrib: cleanHHMM(entry.timings.Maghrib),
        Isha: cleanHHMM(entry.timings.Isha),
      },
      source: 'aladhan',
    }));

    const fetchedAt = new Date().toISOString();
    await idbSet(key, { days, fetchedAt });
    updateSyncMeta({ prayerLastSync: fetchedAt });
    return { days, source: 'aladhan', fetchedAt };
  } catch {
    if (cached && cached.days.length > 0) {
      return { days: cached.days, source: 'cache', fetchedAt: cached.fetchedAt };
    }
    const daysInMonth = new Date(year, month, 0).getDate();
    const tz = Math.abs(lng - 90) < 8 ? 6 : -new Date().getTimezoneOffset() / 60;
    const fallbackDays: DailyPrayerTimings[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      fallbackDays.push(
        computeFallbackDay(new Date(year, month - 1, d), lat, lng, settings.method, settings.school, tz)
      );
    }
    return { days: fallbackDays, source: 'offline-fallback', fetchedAt: null };
  }
}
