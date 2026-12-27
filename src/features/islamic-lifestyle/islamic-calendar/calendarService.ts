import { idbGet, idbSet, updateSyncMeta } from '../shared/storage';
import { cleanHHMM } from '../shared/formatters';

export interface HijriCalendarDay {
  hijriDay: number;
  hijriMonth: number;
  hijriMonthEn: string;
  hijriMonthAr: string;
  hijriYear: number;
  gregorianDay: number;
  gregorianMonth: number;
  gregorianYear: number;
  weekdayEn: string;
  fajr?: string;
  maghrib?: string;
}

export async function fetchHijriMonthCalendar(
  hijriMonth: number,
  hijriYear: number,
  lat: number,
  lng: number,
  method = 1,
  school = 1
): Promise<{ days: HijriCalendarDay[]; source: 'aladhan' | 'cache' | 'fallback' }> {
  const key = `hcal_${hijriYear}_${hijriMonth}_${lat.toFixed(1)}_${lng.toFixed(1)}_m${method}_s${school}`;
  const cached = await idbGet<HijriCalendarDay[]>(key);
  try {
    const url = `https://api.aladhan.com/v1/hijriCalendar/${hijriYear}/${hijriMonth}?latitude=${lat.toFixed(
      4
    )}&longitude=${lng.toFixed(4)}&method=${method}&school=${school}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP error');
    const json = (await res.json()) as {
      code?: number;
      data?: Array<{
        timings?: Record<string, string>;
        date: {
          gregorian: { day: string; month: { number: number }; year: string; weekday: { en: string } };
          hijri: { day: string; month: { number: number; en: string; ar: string }; year: string };
        };
      }>;
    };
    if (json.code !== 200 || !Array.isArray(json.data)) throw new Error('Invalid');
    const days: HijriCalendarDay[] = json.data.map((item) => ({
      hijriDay: Number(item.date.hijri.day),
      hijriMonth: Number(item.date.hijri.month.number),
      hijriMonthEn: item.date.hijri.month.en,
      hijriMonthAr: item.date.hijri.month.ar,
      hijriYear: Number(item.date.hijri.year),
      gregorianDay: Number(item.date.gregorian.day),
      gregorianMonth: Number(item.date.gregorian.month.number),
      gregorianYear: Number(item.date.gregorian.year),
      weekdayEn: item.date.gregorian.weekday.en,
      fajr: item.timings?.Fajr ? cleanHHMM(item.timings.Fajr) : undefined,
      maghrib: item.timings?.Maghrib ? cleanHHMM(item.timings.Maghrib) : undefined,
    }));
    await idbSet(key, days);
    updateSyncMeta({ calendarLastSync: new Date().toISOString() });
    return { days, source: 'aladhan' };
  } catch {
    if (cached && cached.length > 0) return { days: cached, source: 'cache' };
    return { days: [], source: 'fallback' };
  }
}

export async function fetchCurrentHijriDate(
  adjustmentDays = 0
): Promise<{ day: number; month: number; year: number; monthEn: string; monthAr: string }> {
  const now = new Date();
  const target = new Date(now.getTime() + adjustmentDays * 86400000);
  const dmy = `${String(target.getDate()).padStart(2, '0')}-${String(
    target.getMonth() + 1
  ).padStart(2, '0')}-${target.getFullYear()}`;
  try {
    const res = await fetch(`https://api.aladhan.com/v1/gToH/${dmy}`);
    if (!res.ok) throw new Error('HTTP');
    const json = (await res.json()) as {
      code?: number;
      data?: {
        hijri: { day: string; month: { number: number; en: string; ar: string }; year: string };
      };
    };
    if (json.code === 200 && json.data?.hijri) {
      const h = json.data.hijri;
      return {
        day: Number(h.day),
        month: Number(h.month.number),
        year: Number(h.year),
        monthEn: h.month.en,
        monthAr: h.month.ar,
      };
    }
  } catch {
    // approximate browser Intl fallback
  }
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(target);
    const day = Number(fmt.find((p) => p.type === 'day')?.value ?? 1);
    const month = Number(fmt.find((p) => p.type === 'month')?.value ?? 1);
    const year = Number(fmt.find((p) => p.type === 'year')?.value ?? 1448);
    return { day, month, year, monthEn: '', monthAr: '' };
  } catch {
    return { day: 1, month: 1, year: 1448, monthEn: 'Muharram', monthAr: 'مُحَرَّم' };
  }
}
