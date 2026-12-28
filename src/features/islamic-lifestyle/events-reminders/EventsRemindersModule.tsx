import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Plus,
  Trash2,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { fetchCurrentHijriDate } from '../islamic-calendar/calendarService';
import { HIJRI_MONTHS_BN, numLocal } from '../shared/formatters';
import {
  fireWebNotification,
  getNotificationSupport,
  requestLifestyleNotifPermission,
} from '../shared/notifications';
import {
  KEY_CALENDAR_PREFS,
  KEY_CUSTOM_REMINDERS,
  lsGet,
  lsSet,
} from '../shared/storage';
import type { IslamicEventItem } from '../shared/types';

interface EventsRemindersModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface CustomReminder {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  repeat: 'none' | 'daily' | 'weekly' | 'monthly';
  enabled: boolean;
  lastTriggered?: string;
}

interface EventsPrefs {
  showOptional: boolean;
  hijriOffset: number;
  weeklyEnabled: Record<string, boolean>;
}

const WEEKLY_REMINDERS = [
  {
    id: 'jumuah',
    titleBn: 'জুমুআর নামাজ ও প্রস্তুতি',
    titleEn: 'Friday / Jumu\'ah Preparation',
    descBn: 'গোসল, সুগন্ধি ব্যবহার, উত্তম পোশাক ও আগেভাগে মসজিদে গমন।',
    descEn: 'Ghusl, clean attire, and arriving early for Jumu\'ah prayer.',
    dayBn: 'শুক্রবার',
    dayEn: 'Friday',
  },
  {
    id: 'kahf',
    titleBn: 'সূরা আল-কাহফ তিলাওয়াত',
    titleEn: 'Recite Surah Al-Kahf',
    descBn: 'বৃহস্পতিবার সূর্যাস্ত থেকে শুক্রবার সূর্যাস্তের মধ্যে সূরা আল-কাহফ তিলাওয়াত করুন।',
    descEn: 'Read Surah Al-Kahf between Thursday Maghrib and Friday Maghrib.',
    dayBn: 'শুক্রবার',
    dayEn: 'Friday',
  },
  {
    id: 'salawat',
    titleBn: 'শুক্রবার বেশি বেশি দরূদ পাঠ',
    titleEn: 'Friday Salawat Reminder',
    descBn: 'নবী (ﷺ)-এর ওপর বেশি বেশি দরূদ ও সালাম পাঠ করুন।',
    descEn: 'Send abundant Salawat upon the Prophet (ﷺ).',
    dayBn: 'শুক্রবার',
    dayEn: 'Friday',
  },
  {
    id: 'mon-fast',
    titleBn: 'সোমবারের নফল রোজা',
    titleEn: 'Monday Sunnah Fasting',
    descBn: 'রবিবার রাতে নিয়ত ও সেহরির প্রস্তুতি নিন।',
    descEn: 'Prepare on Sunday night for voluntary Monday fasting.',
    dayBn: 'সোমবার',
    dayEn: 'Monday',
  },
  {
    id: 'thu-fast',
    titleBn: 'বৃহস্পতিবারের নফল রোজা',
    titleEn: 'Thursday Sunnah Fasting',
    descBn: 'বুধবার রাতে নিয়ত ও সেহরির প্রস্তুতি নিন।',
    descEn: 'Prepare on Wednesday night for voluntary Thursday fasting.',
    dayBn: 'বৃহস্পতিবার',
    dayEn: 'Thursday',
  },
];

export function EventsRemindersModule({ uiLang, dark }: EventsRemindersModuleProps) {
  const bn = uiLang === 'bn';
  const [events, setEvents] = useState<IslamicEventItem[]>([]);
  const [noteText, setNoteText] = useState({ bn: '', en: '' });
  const [hijriToday, setHijriToday] = useState<{
    day: number;
    month: number;
    year: number;
    monthEn: string;
    monthAr: string;
  } | null>(null);

  const [prefs, setPrefs] = useState<EventsPrefs>(() => {
    const cal = lsGet<{ hijriAdjustment?: number; showMawlid?: boolean }>(KEY_CALENDAR_PREFS, {});
    const saved = lsGet<EventsPrefs>('noorul_ls_events_prefs_v1', {
      showOptional: cal.showMawlid ?? false,
      hijriOffset: cal.hijriAdjustment ?? 0,
      weeklyEnabled: { jumuah: true, kahf: true, salawat: true, 'mon-fast': false, 'thu-fast': false },
    });
    return {
      ...saved,
      hijriOffset: cal.hijriAdjustment ?? saved.hijriOffset ?? 0,
    };
  });

  const [customReminders, setCustomReminders] = useState<CustomReminder[]>(() =>
    lsGet<CustomReminder[]>(KEY_CUSTOM_REMINDERS, [])
  );
  const [notifSupport, setNotifSupport] = useState(() => getNotificationSupport());

  const [form, setForm] = useState<Omit<CustomReminder, 'id' | 'enabled'>>({
    title: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    time: '06:00',
    repeat: 'none',
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    lsSet('noorul_ls_events_prefs_v1', prefs);
    const cal = lsGet<Record<string, unknown>>(KEY_CALENDAR_PREFS, {});
    lsSet(KEY_CALENDAR_PREFS, {
      ...cal,
      hijriAdjustment: prefs.hijriOffset,
      showMawlid: prefs.showOptional,
    });
  }, [prefs]);

  useEffect(() => {
    lsSet(KEY_CUSTOM_REMINDERS, customReminders);
  }, [customReminders]);

  useEffect(() => {
    fetch('/data/islamic-lifestyle/calendar/events.json')
      .then((r) => r.json())
      .then((json: { events?: IslamicEventItem[]; noteBn?: string; noteEn?: string }) => {
        setEvents(json.events ?? []);
        setNoteText({ bn: json.noteBn ?? '', en: json.noteEn ?? '' });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchCurrentHijriDate(prefs.hijriOffset).then(setHijriToday).catch(() => {});
  }, [prefs.hijriOffset]);

  const visibleEvents = useMemo(() => {
    return events.filter((e) => e.type !== 'optional' || prefs.showOptional);
  }, [events, prefs.showOptional]);

  const upcomingEvents = useMemo(() => {
    if (!hijriToday) return visibleEvents;
    const curIndex = hijriToday.month * 30 + hijriToday.day;
    return [...visibleEvents]
      .map((ev) => {
        let diff = ev.month * 30 + ev.day - curIndex;
        if (diff < 0) diff += 354;
        return { ...ev, approxDaysLeft: diff };
      })
      .sort((a, b) => a.approxDaysLeft - b.approxDaysLeft);
  }, [visibleEvents, hijriToday]);

  const handleRequestNotif = async () => {
    const res = await requestLifestyleNotifPermission();
    setNotifSupport(getNotificationSupport());
    if (res === 'granted') {
      fireWebNotification(
        bn ? 'নূরুল কুরআন রিমাইন্ডার সক্রিয়' : 'Noorul Quran Reminders Enabled',
        bn
          ? 'অ্যাপ খোলা অবস্থায় ও সমর্থিত Android ডিভাইসে রিমাইন্ডার পাওয়া যাবে।'
          : 'Notifications are active when supported by your platform.'
      );
      setFeedback(bn ? 'নোটিফিকেশন অনুমতি পাওয়া গেছে।' : 'Notification permission granted.');
    } else if (res === 'denied') {
      setFeedback(bn ? 'ব্রাউজার নোটিফিকেশন অনুমতি প্রত্যাখ্যান করা হয়েছে।' : 'Notification permission denied.');
    } else {
      setFeedback(bn ? 'এই ডিভাইস বা ব্রাউজারে নোটিফিকেশন সমর্থিত নয়।' : 'Notifications are unsupported on this platform.');
    }
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const item: CustomReminder = {
      id: `rem_${Date.now()}`,
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      enabled: true,
    };
    setCustomReminders((prev) => [item, ...prev]);
    setForm({
      title: '',
      description: '',
      date: new Date().toISOString().slice(0, 10),
      time: '06:00',
      repeat: 'none',
    });
    setFeedback(bn ? 'ব্যক্তিগত রিমাইন্ডার যোগ করা হয়েছে।' : 'Personal reminder added.');
    setTimeout(() => setFeedback(null), 2500);
  };

  const card = dark
    ? 'bg-[#0c261c] border-[#d4af37]/20 text-[#f5efe2]'
    : 'bg-[#fffdf8] border-[#063120]/10 text-[#142921]';

  const inputCls = `w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:border-[#d4af37] ${
    dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#063120]/15 text-[#142921]'
  }`;

  return (
    <div className="space-y-5 font-bengali">
      {/* Header status */}
      <section className={`rounded-2xl border p-5 space-y-3 ${card}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs opacity-70">{bn ? 'আজকের আনুমানিক হিজরি তারিখ' : 'Estimated Hijri Today'}</p>
            <h2 className="text-lg font-bold text-[#d4af37]">
              {hijriToday
                ? bn
                  ? `${numLocal(hijriToday.day, uiLang)} ${HIJRI_MONTHS_BN[hijriToday.month] || hijriToday.monthEn}, ${numLocal(hijriToday.year, uiLang)} হিজরি`
                  : `${hijriToday.day} ${hijriToday.monthEn || ''} ${hijriToday.year} AH`
                : bn
                ? 'লোড হচ্ছে...'
                : 'Loading...'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={prefs.hijriOffset}
              onChange={(e) => setPrefs((p) => ({ ...p, hijriOffset: Number(e.target.value) }))}
              className="rounded-xl border border-[#d4af37]/30 bg-transparent px-3 py-1.5 text-xs font-semibold"
            >
              {[-2, -1, 0, 1, 2].map((d) => (
                <option key={d} value={d} className="text-black">
                  {bn ? `চাঁদ দেখা সমন্বয়: ${d >= 0 ? `+${d}` : d} দিন` : `Moon Offset: ${d >= 0 ? `+${d}` : d}d`}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleRequestNotif}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#063120] text-[#f0d784] border border-[#d4af37]/35 text-xs font-bold cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              {notifSupport.permission === 'granted'
                ? bn
                  ? 'নোটিফিকেশন সক্রিয়'
                  : 'Alerts Active'
                : bn
                ? 'অনুমতি দিন'
                : 'Enable Alerts'}
            </button>
          </div>
        </div>
        <div className="flex items-start gap-2 text-[11px] opacity-80">
          <Info className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
          <p>
            {bn ? noteText.bn : noteText.en}{' '}
            {bn
              ? 'দ্রষ্টব্য: ব্রাউজার ট্যাব বন্ধ থাকলে ওয়েব নোটিফিকেশনের নিশ্চয়তা থাকে না; Android অ্যাপে Capacitor Local Notifications সমর্থিত।'
              : 'Note: browsers cannot guarantee background notifications while closed; Capacitor Local Notifications handle scheduling on Android.'}
          </p>
        </div>
        {feedback && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {feedback}
          </div>
        )}
      </section>

      {/* Upcoming Islamic Events */}
      <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#d4af37]" />
            {bn ? 'গুরুত্বপূর্ণ ইসলামিক ইভেন্টসমূহ' : 'Islamic Events Calendar'}
          </h3>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
            <input
              type="checkbox"
              checked={prefs.showOptional}
              onChange={(e) => setPrefs((p) => ({ ...p, showOptional: e.target.checked }))}
            />
            {bn ? 'ঐচ্ছিক/মতভেদপূর্ণ দিবস দেখান (যেমন: ১২ রবিউল আউয়াল)' : 'Show optional observances'}
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {upcomingEvents.map((ev) => {
            const daysLeft = 'approxDaysLeft' in ev ? (ev as { approxDaysLeft: number }).approxDaysLeft : null;
            return (
              <div
                key={ev.id}
                className="rounded-xl border border-current/10 p-4 space-y-1.5 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm">{bn ? ev.nameBn : ev.nameEn}</h4>
                    <p className="text-[11px] opacity-70">
                      {bn
                        ? `${numLocal(ev.day, uiLang)} ${HIJRI_MONTHS_BN[ev.month]}`
                        : `${ev.day} (Month ${ev.month})`}
                    </p>
                  </div>
                  {daysLeft !== null && (
                    <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#d4af37]/15 text-[#d4af37] text-[11px] font-bold">
                      {daysLeft === 0
                        ? bn
                          ? 'আজ'
                          : 'Today'
                        : bn
                        ? `প্রায় ${numLocal(daysLeft, uiLang)} দিন`
                        : `~${daysLeft}d`}
                    </span>
                  )}
                </div>
                <p className="text-xs opacity-80 leading-relaxed">{bn ? ev.descBn : ev.descEn}</p>
                <p className="text-[10px] opacity-65 pt-1 border-t border-current/10">
                  {bn ? 'সূত্র:' : 'Source:'} {ev.source}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly Reminders */}
      <section className={`rounded-2xl border p-5 space-y-3 ${card}`}>
        <h3 className="font-bold text-base flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#d4af37]" />
          {bn ? 'সাপ্তাহিক ইসলামিক রিমাইন্ডার' : 'Weekly Islamic Reminders'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {WEEKLY_REMINDERS.map((r) => {
            const on = Boolean(prefs.weeklyEnabled[r.id]);
            return (
              <div
                key={r.id}
                className="rounded-xl border border-current/10 p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#d4af37]">
                      {bn ? r.dayBn : r.dayEn}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPrefs((p) => ({
                          ...p,
                          weeklyEnabled: { ...p.weeklyEnabled, [r.id]: !on },
                        }))
                      }
                      className={`p-1.5 rounded-lg border cursor-pointer ${
                        on
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                          : 'border-current/15 opacity-60'
                      }`}
                      title={on ? (bn ? 'বন্ধ করুন' : 'Disable') : bn ? 'চালু করুন' : 'Enable'}
                    >
                      {on ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <h4 className="font-bold text-sm mt-1">{bn ? r.titleBn : r.titleEn}</h4>
                  <p className="text-xs opacity-75 mt-1 leading-relaxed">
                    {bn ? r.descBn : r.descEn}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personal Custom Reminders */}
      <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
        <h3 className="font-bold text-base flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#d4af37]" />
          {bn ? 'ব্যক্তিগত রিমাইন্ডার তৈরি করুন' : 'Personal Custom Reminders'}
        </h3>

        <form onSubmit={handleAddReminder} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            placeholder={bn ? 'শিরোনাম (যেমন: তাহাজ্জুদ)' : 'Title'}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            className={`${inputCls} lg:col-span-2`}
          />
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            className={inputCls}
          />
          <input
            type="time"
            value={form.time}
            onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
            className={inputCls}
          />
          <select
            value={form.repeat}
            onChange={(e) =>
              setForm((f) => ({ ...f, repeat: e.target.value as CustomReminder['repeat'] }))
            }
            className={inputCls}
          >
            <option value="none">{bn ? 'একবার' : 'Once'}</option>
            <option value="daily">{bn ? 'প্রতিদিন' : 'Daily'}</option>
            <option value="weekly">{bn ? 'প্রতি সপ্তাহে' : 'Weekly'}</option>
            <option value="monthly">{bn ? 'প্রতি মাসে' : 'Monthly'}</option>
          </select>
          <input
            type="text"
            placeholder={bn ? 'সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)' : 'Description (optional)'}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className={`${inputCls} sm:col-span-2 lg:col-span-4`}
          />
          <button
            type="submit"
            className="rounded-xl bg-[#d4af37] hover:bg-[#f0d784] text-[#063120] font-bold text-sm px-4 py-2 cursor-pointer"
          >
            {bn ? 'যোগ করুন' : 'Add Reminder'}
          </button>
        </form>

        {customReminders.length === 0 ? (
          <p className="text-xs opacity-70">
            {bn ? 'এখনো কোনো ব্যক্তিগত রিমাইন্ডার নেই।' : 'No personal reminders added yet.'}
          </p>
        ) : (
          <div className="space-y-2">
            {customReminders.map((rem) => (
              <div
                key={rem.id}
                className="rounded-xl border border-current/10 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{rem.title}</p>
                  {rem.description && <p className="text-xs opacity-75 truncate">{rem.description}</p>}
                  <p className="text-[11px] opacity-65">
                    {rem.date} · {rem.time} · {rem.repeat}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setCustomReminders((prev) =>
                        prev.map((x) => (x.id === rem.id ? { ...x, enabled: !x.enabled } : x))
                      )
                    }
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      rem.enabled
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                        : 'border-current/15 opacity-55'
                    }`}
                  >
                    {rem.enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomReminders((prev) => prev.filter((x) => x.id !== rem.id))}
                    className="p-1.5 rounded-lg border border-red-500/25 text-red-500 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
