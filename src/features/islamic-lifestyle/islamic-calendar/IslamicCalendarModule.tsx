import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Info,
  MoonStar,
  Square,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { findDistrictById } from '../shared/bdDistricts';
import {
  formatTimeDisplay,
  HIJRI_MONTHS_BN,
  numLocal,
} from '../shared/formatters';
import { fireWebNotification, requestLifestyleNotifPermission } from '../shared/notifications';
import {
  DEFAULT_PRAYER_SETTINGS,
  KEY_CALENDAR_PREFS,
  KEY_PRAYER_SETTINGS,
  lsGet,
  lsSet,
} from '../shared/storage';
import type { IslamicEventItem, PrayerSettings, VoluntaryFastingItem } from '../shared/types';
import {
  fetchCurrentHijriDate,
  fetchHijriMonthCalendar,
  type HijriCalendarDay,
} from './calendarService';

interface IslamicCalendarModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface EventsDataset {
  noteBn: string;
  noteEn: string;
  events: IslamicEventItem[];
  voluntaryFasting: VoluntaryFastingItem[];
}

interface CalendarPrefs {
  hijriAdjustment: number; // -2 to +2 for local Bangladesh moon sighting
  showMawlid: boolean;
  sehriReminder: boolean;
  iftarReminder: boolean;
  checklist: Record<string, boolean>;
}

const DEFAULT_PREFS: CalendarPrefs = {
  hijriAdjustment: 0,
  showMawlid: true,
  sehriReminder: false,
  iftarReminder: false,
  checklist: {},
};

const RAMADAN_CHECKLIST_ITEMS = [
  { id: 'fast', bn: 'আজকের রোজা রাখা ও নিয়ত', en: 'Observed today’s fast' },
  { id: 'fard', bn: 'পাঁচ ওয়াক্ত ফরজ নামাজ', en: 'Five daily obligatory prayers' },
  { id: 'quran', bn: 'কুরআন তিলাওয়াত ও অনুধাবন', en: 'Quran recitation & reflection' },
  { id: 'taraweeh', bn: 'তারাবীহ / কিয়ামুল লাইল', en: 'Taraweeh / night prayer' },
  { id: 'adhkar', bn: 'সকাল-সন্ধ্যার যিকির ও দোয়া', en: 'Morning & evening Adhkar' },
  { id: 'charity', bn: 'সাদাকাহ বা মানুষের উপকার', en: 'Charity or act of kindness' },
];

export function IslamicCalendarModule({ uiLang, dark }: IslamicCalendarModuleProps) {
  const bn = uiLang === 'bn';
  const [subTab, setSubTab] = useState<'calendar' | 'ramadan' | 'events' | 'fasting'>('calendar');
  const [prefs, setPrefs] = useState<CalendarPrefs>(() => lsGet(KEY_CALENDAR_PREFS, DEFAULT_PREFS));
  const [prayerSettings] = useState<PrayerSettings>(() =>
    lsGet(KEY_PRAYER_SETTINGS, DEFAULT_PRAYER_SETTINGS)
  );
  const [eventsData, setEventsData] = useState<EventsDataset | null>(null);
  const [todayHijri, setTodayHijri] = useState<{ day: number; month: number; year: number } | null>(null);
  const [viewMonth, setViewMonth] = useState<number>(9);
  const [viewYear, setViewYear] = useState<number>(1448);
  const [monthDays, setMonthDays] = useState<HijriCalendarDay[]>([]);
  const [ramadanDays, setRamadanDays] = useState<HijriCalendarDay[]>([]);
  const [calSource, setCalSource] = useState<'aladhan' | 'cache' | 'fallback'>('aladhan');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const district = useMemo(() => findDistrictById(prayerSettings.districtId), [prayerSettings.districtId]);

  useEffect(() => {
    lsSet(KEY_CALENDAR_PREFS, prefs);
  }, [prefs]);

  useEffect(() => {
    fetch('/data/islamic-lifestyle/calendar/events.json')
      .then((r) => r.json())
      .then((j: EventsDataset) => setEventsData(j))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchCurrentHijriDate(prefs.hijriAdjustment).then((h) => {
      setTodayHijri({ day: h.day, month: h.month, year: h.year });
      setViewMonth(h.month);
      setViewYear(h.year);
    });
  }, [prefs.hijriAdjustment]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchHijriMonthCalendar(
      viewMonth,
      viewYear,
      district.lat,
      district.lng,
      prayerSettings.method,
      prayerSettings.school
    )
      .then((res) => {
        if (!active) return;
        setMonthDays(res.days);
        setCalSource(res.source);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [viewMonth, viewYear, district.lat, district.lng, prayerSettings.method, prayerSettings.school]);

  // Load 30-day Ramadan timetable for current or upcoming Ramadan year
  useEffect(() => {
    if (subTab !== 'ramadan' || !todayHijri) return;
    const ramadanYear = todayHijri.month > 9 ? todayHijri.year + 1 : todayHijri.year;
    fetchHijriMonthCalendar(
      9,
      ramadanYear,
      district.lat,
      district.lng,
      prayerSettings.method,
      prayerSettings.school
    ).then((res) => setRamadanDays(res.days));
  }, [subTab, todayHijri, district.lat, district.lng, prayerSettings.method, prayerSettings.school]);

  const navigateMonth = (delta: number) => {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setViewMonth(m);
    setViewYear(y);
  };

  const handleToggleRamadanReminder = async (field: 'sehriReminder' | 'iftarReminder') => {
    const nextVal = !prefs[field];
    if (nextVal) {
      const perm = await requestLifestyleNotifPermission();
      if (perm === 'granted') {
        fireWebNotification(
          bn ? 'রমজান রিমাইন্ডার সক্রিয়' : 'Ramadan Reminder Enabled',
          field === 'sehriReminder'
            ? bn
              ? 'সেহরির শেষ সময়ের রিমাইন্ডার চালু হয়েছে।'
              : 'Sehri reminder enabled.'
            : bn
            ? 'ইফতারের সময়ের রিমাইন্ডার চালু হয়েছে।'
            : 'Iftar reminder enabled.'
        );
      } else {
        setNotice(
          bn
            ? 'ব্রাউজার নোটিফিকেশন অনুমতি পাওয়া যায়নি।'
            : 'Browser notification permission was not granted.'
        );
      }
    }
    setPrefs((p) => ({ ...p, [field]: nextVal }));
  };

  const visibleEvents = useMemo(() => {
    return (eventsData?.events ?? []).filter((e) => e.id !== 'mawlid' || prefs.showMawlid);
  }, [eventsData, prefs.showMawlid]);

  const ramadanDaysUntil = useMemo(() => {
    if (!todayHijri) return null;
    if (todayHijri.month === 9) return 0;
    const monthsDiff =
      todayHijri.month < 9 ? 9 - todayHijri.month : 12 - todayHijri.month + 9;
    return Math.max(1, monthsDiff * 29 - todayHijri.day);
  }, [todayHijri]);

  const completedChecklistCount = RAMADAN_CHECKLIST_ITEMS.filter((i) => prefs.checklist[i.id]).length;

  const card = dark
    ? 'bg-[#0c261c] border-[#d4af37]/20 text-[#f5efe2]'
    : 'bg-[#fffdf8] border-[#063120]/10 text-[#142921]';
  const subtle = dark ? 'bg-[#081b14] border-white/10' : 'bg-[#f4f0e5] border-[#063120]/10';

  return (
    <div className="space-y-4 font-bengali">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'calendar', bn: 'হিজরি ক্যালেন্ডার', en: 'Hijri Calendar' },
              { id: 'ramadan', bn: 'রমজান ৩০ দিন', en: 'Ramadan Timetable' },
              { id: 'events', bn: 'ইসলামিক দিবস', en: 'Islamic Events' },
              { id: 'fasting', bn: 'নফল রোজা', en: 'Voluntary Fasting' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                subTab === t.id
                  ? 'bg-[#0b4b33] text-[#f0d784] border-[#d4af37]/50'
                  : dark
                  ? 'bg-white/5 border-white/10'
                  : 'bg-white border-[#063120]/10'
              }`}
            >
              {bn ? t.bn : t.en}
            </button>
          ))}
        </div>

        {/* Manual Bangladesh Moon Sighting Offset */}
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs ${card}`}>
          <span className="opacity-70">{bn ? 'চাঁদ দেখা সমন্বয়:' : 'Hijri Adjust:'}</span>
          <button
            type="button"
            onClick={() => setPrefs((p) => ({ ...p, hijriAdjustment: Math.max(-2, p.hijriAdjustment - 1) }))}
            className="px-1.5 font-bold cursor-pointer"
          >
            −
          </button>
          <span className="tabular-nums font-bold w-6 text-center">
            {prefs.hijriAdjustment > 0 ? `+${prefs.hijriAdjustment}` : prefs.hijriAdjustment}
          </span>
          <button
            type="button"
            onClick={() => setPrefs((p) => ({ ...p, hijriAdjustment: Math.min(2, p.hijriAdjustment + 1) }))}
            className="px-1.5 font-bold cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      {/* Moon Sighting Distinction Banner */}
      <div className={`rounded-xl border px-4 py-2.5 text-xs flex items-start gap-2 ${subtle}`}>
        <Info className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
        <span>{bn ? eventsData?.noteBn : eventsData?.noteEn}</span>
      </div>

      {notice && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs">
          {notice}
        </div>
      )}

      {/* HIJRI CALENDAR VIEW */}
      {subTab === 'calendar' && (
        <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${card}`}>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigateMonth(-1)}
              className={`p-2 rounded-xl border cursor-pointer ${subtle}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-center">
              <h2 className="text-lg sm:text-xl font-bold flex items-center justify-center gap-2">
                <Calendar className="w-4 h-4 text-[#d4af37]" />
                {bn ? HIJRI_MONTHS_BN[viewMonth] : monthDays[0]?.hijriMonthEn || `Month ${viewMonth}`}{' '}
                {numLocal(viewYear, uiLang)}
              </h2>
              <p className="text-xs opacity-65">
                {todayHijri
                  ? bn
                    ? `আজ: ${numLocal(todayHijri.day, 'bn')} ${HIJRI_MONTHS_BN[todayHijri.month]} ${numLocal(todayHijri.year, 'bn')} হিজরি`
                    : `Today: ${todayHijri.day} / ${todayHijri.month} / ${todayHijri.year} AH`
                  : ''}
                {' · '}
                {calSource === 'aladhan'
                  ? 'AlAdhan API'
                  : calSource === 'cache'
                  ? bn
                    ? 'অফলাইন ক্যাশ'
                    : 'Offline cache'
                  : bn
                  ? 'অফলাইন (সিঙ্ক করুন)'
                  : 'Offline'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateMonth(1)}
              className={`p-2 rounded-xl border cursor-pointer ${subtle}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm opacity-70">
              {bn ? 'ক্যালেন্ডার লোড হচ্ছে...' : 'Loading calendar...'}
            </div>
          ) : monthDays.length === 0 ? (
            <div className="py-10 text-center text-sm opacity-70">
              {bn
                ? 'এই মাসের ক্যাশড ডেটা পাওয়া যায়নি। ইন্টারনেটে সংযুক্ত হয়ে আবার চেষ্টা করুন।'
                : 'No cached data for this month yet. Connect online to sync.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2">
              {monthDays.map((d) => {
                const isToday =
                  todayHijri &&
                  d.hijriDay === todayHijri.day &&
                  d.hijriMonth === todayHijri.month &&
                  d.hijriYear === todayHijri.year;
                const isAyyamBeed = d.hijriDay === 13 || d.hijriDay === 14 || d.hijriDay === 15;
                const ev = visibleEvents.find((e) => e.month === d.hijriMonth && e.day === d.hijriDay);
                return (
                  <div
                    key={`${d.hijriYear}-${d.hijriMonth}-${d.hijriDay}`}
                    className={`rounded-xl border p-2.5 text-center space-y-1 ${
                      isToday
                        ? 'bg-[#0b4b33] text-[#f8f4ea] border-[#d4af37]'
                        : ev
                        ? 'border-[#d4af37]/60 bg-[#d4af37]/10'
                        : subtle
                    }`}
                  >
                    <p className="text-lg font-bold tabular-nums">{numLocal(d.hijriDay, uiLang)}</p>
                    <p className="text-[10px] opacity-75">
                      {numLocal(d.gregorianDay, uiLang)}/{numLocal(d.gregorianMonth, uiLang)}/{numLocal(d.gregorianYear, uiLang)}
                    </p>
                    {isAyyamBeed && (
                      <p className="text-[9px] font-semibold text-[#d4af37]">
                        {bn ? 'আইয়ামে বীজ' : 'White Day'}
                      </p>
                    )}
                    {ev && (
                      <p className="text-[9px] font-bold truncate" title={bn ? ev.nameBn : ev.nameEn}>
                        {bn ? ev.nameBn : ev.nameEn}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* RAMADAN 30-DAY TIMETABLE & CHECKLIST */}
      {subTab === 'ramadan' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-[#063120] via-[#0b4b33] to-[#082419] text-[#f8f4ea] p-5 border border-[#d4af37]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#f0d784] text-xs">
                <MoonStar className="w-4 h-4" />
                <span>{bn ? `${district.bn} জেলা` : `${district.en} District`}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold">
                {ramadanDaysUntil === 0
                  ? bn
                    ? `রমজানুল মুবারক · দিন ${numLocal(todayHijri?.day ?? 1, 'bn')}/৩০`
                    : `Ramadan Mubarak · Day ${todayHijri?.day ?? 1}/30`
                  : bn
                  ? `আনুমানিক রমজান শুরুতে বাকি ~${numLocal(ramadanDaysUntil ?? 0, 'bn')} দিন`
                  : `Estimated ~${ramadanDaysUntil ?? 0} days until Ramadan`}
              </h2>
              <p className="text-xs text-emerald-100/75">
                {bn
                  ? 'চূড়ান্ত তারিখ স্থানীয় চাঁদ দেখার ভিত্তিতে নিশ্চিত হবে।'
                  : 'Exact start date is confirmed by local moon sighting.'}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => void handleToggleRamadanReminder('sehriReminder')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border cursor-pointer ${
                  prefs.sehriReminder
                    ? 'bg-[#d4af37] text-[#063120] border-[#d4af37] font-bold'
                    : 'bg-white/10 border-white/20 text-white'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                {bn ? 'সেহরি' : 'Sehri'}
              </button>
              <button
                type="button"
                onClick={() => void handleToggleRamadanReminder('iftarReminder')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border cursor-pointer ${
                  prefs.iftarReminder
                    ? 'bg-[#d4af37] text-[#063120] border-[#d4af37] font-bold'
                    : 'bg-white/10 border-white/20 text-white'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                {bn ? 'ইফতার' : 'Iftar'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-8 rounded-2xl border overflow-hidden ${card}`}>
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="sticky top-0 bg-[#063120] text-[#f0d784]">
                    <tr>
                      <th className="px-3 py-2.5 text-left">{bn ? 'রমজান' : 'Day'}</th>
                      <th className="px-3 py-2.5 text-left">{bn ? 'তারিখ' : 'Date'}</th>
                      <th className="px-3 py-2.5 text-center">{bn ? 'সেহরি শেষ (ফজর)' : 'Sehri End'}</th>
                      <th className="px-3 py-2.5 text-center">{bn ? 'ইফতার (মাগরিব)' : 'Iftar'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-current/10">
                    {ramadanDays.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center opacity-70">
                          {bn ? 'সময়সূচি লোড হচ্ছে...' : 'Loading timetable...'}
                        </td>
                      </tr>
                    ) : (
                      ramadanDays.map((d) => (
                        <tr key={d.hijriDay}>
                          <td className="px-3 py-2 font-bold">{numLocal(d.hijriDay, uiLang)}</td>
                          <td className="px-3 py-2 opacity-75">
                            {numLocal(d.gregorianDay, uiLang)}/{numLocal(d.gregorianMonth, uiLang)}/{numLocal(d.gregorianYear, uiLang)}
                          </td>
                          <td className="px-3 py-2 text-center tabular-nums font-semibold">
                            {d.fajr ? formatTimeDisplay(d.fajr, prayerSettings.timeFormat, uiLang) : '--'}
                          </td>
                          <td className="px-3 py-2 text-center tabular-nums font-semibold text-[#d4af37]">
                            {d.maghrib ? formatTimeDisplay(d.maghrib, prayerSettings.timeFormat, uiLang) : '--'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-3 ${card}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">{bn ? 'দৈনিক রমজান চেকলিস্ট' : 'Ramadan Checklist'}</h3>
                <span className="text-xs font-bold text-[#d4af37]">
                  {numLocal(completedChecklistCount, uiLang)}/{numLocal(RAMADAN_CHECKLIST_ITEMS.length, uiLang)}
                </span>
              </div>
              <div className="space-y-2">
                {RAMADAN_CHECKLIST_ITEMS.map((item) => {
                  const checked = Boolean(prefs.checklist[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setPrefs((p) => ({
                          ...p,
                          checklist: { ...p.checklist, [item.id]: !p.checklist[item.id] },
                        }))
                      }
                      className={`w-full rounded-xl border px-3 py-2.5 flex items-center gap-2.5 text-left text-xs transition cursor-pointer ${
                        checked ? 'bg-[#0b4b33]/15 border-[#16a34a]/50' : subtle
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#16a34a] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 opacity-45 shrink-0" />
                      )}
                      <span className={checked ? 'line-through opacity-75' : ''}>
                        {bn ? item.bn : item.en}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ISLAMIC EVENTS */}
      {subTab === 'events' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <label className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs cursor-pointer ${card}`}>
              <input
                type="checkbox"
                checked={prefs.showMawlid}
                onChange={(e) => setPrefs((p) => ({ ...p, showMawlid: e.target.checked }))}
              />
              {bn ? '১২ রবিউল আউয়াল দেখান' : 'Show 12 Rabi al-Awwal'}
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visibleEvents.map((ev) => (
              <div key={ev.id} className={`rounded-2xl border p-4 space-y-2 ${card}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm">{bn ? ev.nameBn : ev.nameEn}</h3>
                    <p className="text-[11px] text-[#d4af37] font-semibold">
                      {numLocal(ev.day, uiLang)} {bn ? HIJRI_MONTHS_BN[ev.month] : ''} · {ev.nameAr}
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-md border text-[10px] ${subtle}`}>
                    {ev.basis === 'moon_sighting'
                      ? bn
                        ? 'চাঁদ দেখা সাপেক্ষে'
                        : 'Moon sighting'
                      : bn
                      ? 'হিসাব/তথ্য'
                      : 'Calc / Info'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed opacity-85">{bn ? ev.descBn : ev.descEn}</p>
                <p className="text-[10px] opacity-60">{ev.source}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VOLUNTARY FASTING */}
      {subTab === 'fasting' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(eventsData?.voluntaryFasting ?? []).map((item) => (
            <div key={item.id} className={`rounded-2xl border p-4 space-y-2 ${card}`}>
              <h3 className="font-bold text-sm text-[#d4af37]">
                {bn ? item.titleBn : item.titleEn}
              </h3>
              <p className="text-xs leading-relaxed opacity-85">{bn ? item.descBn : item.descEn}</p>
              <p className="text-[10px] opacity-60">{item.source}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
