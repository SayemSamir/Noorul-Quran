import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Pause,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { CORE_PRAYERS, numLocal, PRAYER_LABELS } from '../shared/formatters';
import {
  idbGet,
  idbSet,
  KEY_DAILY_AMAL,
  KEY_DUA_STATE,
  lsGet,
  lsSet,
} from '../shared/storage';
import type { CorePrayerName } from '../shared/types';

interface DailyAmalModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

type SalahStatus = 'pending' | 'on-time' | 'jamaah' | 'missed';
type FastType = 'none' | 'ramadan' | 'voluntary' | 'mon-thu' | 'ayyam-beed';

interface CustomHabit {
  id: string;
  title: string;
  paused: boolean;
}

interface DayLog {
  salah: Record<CorePrayerName, SalahStatus>;
  quranMinutes: number;
  dhikrDone: boolean;
  morningAdhkar?: boolean;
  eveningAdhkar?: boolean;
  dailyDuaDone?: boolean;
  fasting: FastType;
  habits: Record<string, boolean>;
}

interface AmalStore {
  quranGoalMinutes: number;
  customHabits: CustomHabit[];
  logs: Record<string, DayLog>;
}

function dateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function emptyDay(): DayLog {
  return {
    salah: { Fajr: 'pending', Dhuhr: 'pending', Asr: 'pending', Maghrib: 'pending', Isha: 'pending' },
    quranMinutes: 0,
    dhikrDone: false,
    morningAdhkar: false,
    eveningAdhkar: false,
    dailyDuaDone: false,
    fasting: 'none',
    habits: {},
  };
}

const DEFAULT_STORE: AmalStore = {
  quranGoalMinutes: 20,
  customHabits: [],
  logs: {},
};

export function DailyAmalModule({ uiLang, dark }: DailyAmalModuleProps) {
  const bn = uiLang === 'bn';
  const [selectedDate, setSelectedDate] = useState(dateKey(0));
  const [store, setStore] = useState<AmalStore>(() => lsGet<AmalStore>(KEY_DAILY_AMAL, DEFAULT_STORE));
  const [newHabit, setNewHabit] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Read existing Noorul Quran bookmarks & Dua state (reuse only, never duplicate!)
  const quranBookmarksCount = useMemo(() => {
    const arr = lsGet<string[]>('noorul_tafhim_bm_v1', []);
    return Array.isArray(arr) ? arr.length : 0;
  }, []);

  const duaDailyDone = useMemo(() => {
    const ds = lsGet<{ completedDate?: string; dailyCompleted?: number; dailyGoal?: number }>(
      KEY_DUA_STATE,
      {}
    );
    if (ds.completedDate === dateKey(0)) {
      return { done: ds.dailyCompleted ?? 0, goal: ds.dailyGoal ?? 10 };
    }
    return { done: 0, goal: ds.dailyGoal ?? 10 };
  }, []);

  // Hydrate from IndexedDB if newer/available
  useEffect(() => {
    idbGet<AmalStore>('daily_amal_store_v1').then((saved) => {
      if (saved && Object.keys(saved.logs || {}).length >= Object.keys(store.logs || {}).length) {
        setStore(saved);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist to both IndexedDB and localStorage
  useEffect(() => {
    lsSet(KEY_DAILY_AMAL, store);
    idbSet('daily_amal_store_v1', store).catch(() => {});
  }, [store]);

  const currentLog = store.logs[selectedDate] ?? emptyDay();

  const updateDay = (updater: (log: DayLog) => DayLog) => {
    setStore((prev) => ({
      ...prev,
      logs: {
        ...prev.logs,
        [selectedDate]: updater(prev.logs[selectedDate] ?? emptyDay()),
      },
    }));
  };

  const completedSalahToday = CORE_PRAYERS.filter(
    (p) => currentLog.salah[p] === 'on-time' || currentLog.salah[p] === 'jamaah'
  ).length;

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const k = dateKey(i - 6);
      const log = store.logs[k] ?? emptyDay();
      const prayers = CORE_PRAYERS.filter(
        (p) => log.salah[p] === 'on-time' || log.salah[p] === 'jamaah'
      ).length;
      const label = k.slice(5);
      const adhkar = Boolean(log.dhikrDone || log.morningAdhkar || log.eveningAdhkar);
      return { key: k, label, prayers, quran: log.quranMinutes, adhkar };
    });
  }, [store.logs]);

  const weeklyTotals = useMemo(() => {
    return last7Days.reduce(
      (acc, d) => ({
        prayers: acc.prayers + d.prayers,
        quran: acc.quran + d.quran,
        adhkarDays: acc.adhkarDays + (d.adhkar ? 1 : 0),
      }),
      { prayers: 0, quran: 0, adhkarDays: 0 }
    );
  }, [last7Days]);

  const streak = useMemo(() => {
    let count = 0;
    for (let i = 0; i < 60; i++) {
      const log = store.logs[dateKey(-i)];
      if (!log) break;
      const prayed = CORE_PRAYERS.filter(
        (p) => log.salah[p] === 'on-time' || log.salah[p] === 'jamaah'
      ).length;
      if (prayed > 0 || log.quranMinutes > 0 || log.dhikrDone) count++;
      else break;
    }
    return count;
  }, [store.logs]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noorul-daily-amal-backup-${dateKey(0)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AmalStore;
        if (parsed && typeof parsed.logs === 'object') {
          setStore({
            quranGoalMinutes: Number(parsed.quranGoalMinutes) || 20,
            customHabits: Array.isArray(parsed.customHabits) ? parsed.customHabits : [],
            logs: parsed.logs,
          });
          setFeedback(bn ? 'ব্যাকআপ সফলভাবে রিস্টোর হয়েছে।' : 'Backup restored successfully.');
          setTimeout(() => setFeedback(null), 2600);
        }
      } catch {
        setFeedback(bn ? 'সঠিক JSON ব্যাকআপ ফাইল নির্বাচন করুন।' : 'Invalid JSON backup file.');
        setTimeout(() => setFeedback(null), 2600);
      }
    };
    reader.readAsText(file);
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabit.trim()) return;
    setStore((prev) => ({
      ...prev,
      customHabits: [...prev.customHabits, { id: `hb_${Date.now()}`, title: newHabit.trim(), paused: false }],
    }));
    setNewHabit('');
  };

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  return (
    <div className="space-y-5 font-bengali">
      {/* Disclaimer + Backup */}
      <section className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${card}`}>
        <div className="space-y-1">
          <p className="text-xs sm:text-sm font-semibold">
            {bn ? 'ব্যক্তিগত আমল ও অভ্যাস ট্র্যাকার (ম্যানুয়াল চেকলিস্ট)' : 'Personal Habit Tracker (Manual Self-Check)'}
          </p>
          <p className="text-[11px] opacity-75">
            {bn
              ? 'এটি কেবল ব্যক্তিগত আত্মপর্যালোচনার সহায়ক; ঈমান বা আমলের কবুলিয়াতের মাপকাঠি নয়। কোনো নামাজ স্বয়ংক্রিয়ভাবে সম্পন্ন চিহ্নিত করা হয় না।'
              : 'A personal activity reflection tool, not a measure of faith or acceptance. Prayers are never auto-marked.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className={`rounded-xl border px-3 py-1.5 text-xs ${
              dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
            }`}
          />
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#d6b36a]/30 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {bn ? 'ব্যাকআপ' : 'Export'}
          </button>
          <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-current/15 text-xs font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            {bn ? 'রিস্টোর' : 'Import'}
            <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
          </label>
        </div>
      </section>

      {feedback && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-500 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {feedback}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`rounded-2xl border p-4 ${card}`}>
          <p className="text-[11px] opacity-70">{bn ? 'আজকের নামাজ' : 'Salah Completed'}</p>
          <p className="text-2xl font-bold text-[#d6b36a] mt-1">
            {numLocal(completedSalahToday, uiLang)} / {numLocal(5, uiLang)}
          </p>
        </div>
        <div className={`rounded-2xl border p-4 ${card}`}>
          <p className="text-[11px] opacity-70">{bn ? 'কুরআন তিলাওয়াত (মিনিট)' : 'Quran Minutes'}</p>
          <p className="text-2xl font-bold text-[#d6b36a] mt-1">
            {numLocal(currentLog.quranMinutes, uiLang)} / {numLocal(store.quranGoalMinutes, uiLang)}
          </p>
        </div>
        <div className={`rounded-2xl border p-4 ${card}`}>
          <p className="text-[11px] opacity-70">{bn ? 'দোয়া ও যিকির (সংযুক্ত)' : 'Dua Module (Linked)'}</p>
          <p className="text-2xl font-bold text-[#d6b36a] mt-1">
            {numLocal(duaDailyDone.done, uiLang)} / {numLocal(duaDailyDone.goal, uiLang)}
          </p>
        </div>
        <div className={`rounded-2xl border p-4 ${card}`}>
          <p className="text-[11px] opacity-70">{bn ? 'ধারাবাহিকতা (স্ট্রিক)' : 'Active Streak'}</p>
          <p className="text-2xl font-bold text-[#d6b36a] mt-1">
            {numLocal(streak, uiLang)} {bn ? 'দিন' : 'days'}
          </p>
        </div>
      </div>

      {/* Daily Salah Tracker */}
      <section className={`rounded-2xl border p-5 space-y-3 ${card}`}>
        <h3 className="font-bold text-base">
          {bn ? `দৈনিক নামাজ ট্র্যাকার (${selectedDate})` : `Daily Salah Tracker (${selectedDate})`}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {CORE_PRAYERS.map((p) => {
            const st = currentLog.salah[p];
            return (
              <div key={p} className="rounded-xl border border-current/10 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{bn ? PRAYER_LABELS[p].bn : PRAYER_LABELS[p].en}</span>
                  <span dir="rtl" lang="ar" className="font-arabic text-xs text-[#d6b36a]">{PRAYER_LABELS[p].ar}</span>
                </div>
                <select
                  value={st}
                  onChange={(e) =>
                    updateDay((d) => ({
                      ...d,
                      salah: { ...d.salah, [p]: e.target.value as SalahStatus },
                    }))
                  }
                  className={`w-full rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                    st === 'jamaah' || st === 'on-time'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                      : st === 'missed'
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-500'
                      : dark
                      ? 'bg-black/25 border-white/15'
                      : 'bg-white border-[#052e24]/15'
                  }`}
                >
                  <option value="pending" className="text-black">{bn ? 'বাকি' : 'Pending'}</option>
                  <option value="on-time" className="text-black">{bn ? 'সময়মতো আদায়' : 'On Time'}</option>
                  <option value="jamaah" className="text-black">{bn ? 'জামাতে আদায়' : 'In Jamaah'}</option>
                  <option value="missed" className="text-black">{bn ? 'কাজা / মিসড' : 'Missed'}</option>
                </select>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quran, Dhikr & Fasting */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <section className={`rounded-2xl border p-5 space-y-3 ${card}`}>
          <h4 className="font-bold text-sm">{bn ? 'কুরআন তিলাওয়াত লক্ষ্য' : 'Quran Reading Goal'}</h4>
          <p className="text-[11px] opacity-75">
            {bn
              ? `সংরক্ষিত কুরআন বুকমার্ক: ${numLocal(quranBookmarksCount, uiLang)}টি`
              : `Saved Quran Bookmarks: ${quranBookmarksCount}`}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              value={currentLog.quranMinutes}
              onChange={(e) => updateDay((d) => ({ ...d, quranMinutes: Math.max(0, Number(e.target.value) || 0) }))}
              className={`w-24 rounded-xl border px-3 py-1.5 text-sm ${
                dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
              }`}
            />
            <span className="text-xs opacity-75">{bn ? 'মিনিট পড়া হয়েছে' : 'minutes read'}</span>
          </div>
          <label className="block text-[11px] opacity-75">
            {bn ? 'দৈনিক লক্ষ্য (মিনিট):' : 'Daily Goal (min):'}
            <input
              type="number"
              min={5}
              value={store.quranGoalMinutes}
              onChange={(e) =>
                setStore((s) => ({ ...s, quranGoalMinutes: Math.max(5, Number(e.target.value) || 20) }))
              }
              className={`ml-2 w-16 rounded-lg border px-2 py-0.5 text-xs ${
                dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
              }`}
            />
          </label>
        </section>

        <section className={`rounded-2xl border p-5 space-y-2.5 ${card}`}>
          <h4 className="font-bold text-sm">{bn ? 'যিকির ও দৈনিক দোয়া' : 'Adhkar & Daily Dua'}</h4>
          <div className="space-y-2 text-xs sm:text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(currentLog.morningAdhkar)}
                onChange={(e) =>
                  updateDay((d) => ({ ...d, morningAdhkar: e.target.checked, dhikrDone: e.target.checked || Boolean(d.eveningAdhkar) }))
                }
              />
              <span>{bn ? 'সকালের যিকির (Morning Adhkar)' : 'Morning Adhkar'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(currentLog.eveningAdhkar)}
                onChange={(e) =>
                  updateDay((d) => ({ ...d, eveningAdhkar: e.target.checked, dhikrDone: e.target.checked || Boolean(d.morningAdhkar) }))
                }
              />
              <span>{bn ? 'সন্ধ্যার যিকির (Evening Adhkar)' : 'Evening Adhkar'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(currentLog.dailyDuaDone)}
                onChange={(e) => updateDay((d) => ({ ...d, dailyDuaDone: e.target.checked }))}
              />
              <span>{bn ? 'দৈনিক নির্বাচিত দোয়া পাঠ' : 'Daily Dua Reading'}</span>
            </label>
          </div>
        </section>

        <section className={`rounded-2xl border p-5 space-y-3 ${card}`}>
          <h4 className="font-bold text-sm">{bn ? 'রোজা ট্র্যাকার' : 'Fasting Tracker'}</h4>
          <select
            value={currentLog.fasting}
            onChange={(e) => updateDay((d) => ({ ...d, fasting: e.target.value as FastType }))}
            className={`w-full rounded-xl border px-3 py-2 text-xs font-semibold ${
              dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
            }`}
          >
            <option value="none" className="text-black">{bn ? 'রোজা নেই' : 'None'}</option>
            <option value="ramadan" className="text-black">{bn ? 'রমজানের ফরজ রোজা' : 'Ramadan Fast'}</option>
            <option value="voluntary" className="text-black">{bn ? 'নফল রোজা' : 'Voluntary Fast'}</option>
            <option value="mon-thu" className="text-black">{bn ? 'সোমবার / বৃহস্পতিবার' : 'Monday / Thursday'}</option>
            <option value="ayyam-beed" className="text-black">{bn ? 'আইয়ামে বীজ (১৩–১৫)' : 'Ayyam al-Beed'}</option>
          </select>
        </section>
      </div>

      {/* 7-day Progress Chart */}
      <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-bold text-base">
            {bn ? 'গত ৭ দিনের নামাজ ও আমল সারসংক্ষেপ' : 'Weekly Summary (Last 7 Days)'}
          </h3>
          <p className="text-xs opacity-75 tabular-nums">
            {bn
              ? `নামাজ: ${numLocal(weeklyTotals.prayers, 'bn')}/৩৫ · কুরআন: ${numLocal(weeklyTotals.quran, 'bn')} মি. · যিকির: ${numLocal(weeklyTotals.adhkarDays, 'bn')} দিন`
              : `Salah: ${weeklyTotals.prayers}/35 · Quran: ${weeklyTotals.quran}m · Adhkar: ${weeklyTotals.adhkarDays}d`}
          </p>
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-32">
          {last7Days.map((d) => (
            <div key={d.key} className="flex flex-col items-center gap-1 h-full justify-end">
              <span className="text-[10px] font-bold text-[#d6b36a]">{numLocal(d.prayers, uiLang)}</span>
              <div className="w-full max-w-[36px] rounded-t-lg bg-current/10 h-20 flex items-end overflow-hidden">
                <div
                  className="w-full bg-[#d6b36a] rounded-t-lg transition-all"
                  style={{ height: `${(d.prayers / 5) * 100}%` }}
                />
              </div>
              <span className="text-[10px] opacity-65">{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Custom Habits */}
      <section className={`rounded-2xl border p-5 space-y-3 ${card}`}>
        <h3 className="font-bold text-base">{bn ? 'কাস্টম অভ্যাসসমূহ' : 'Custom Habits'}</h3>
        <form onSubmit={handleAddHabit} className="flex gap-2">
          <input
            type="text"
            value={newHabit}
            onChange={(e) => setNewHabit(e.target.value)}
            placeholder={bn ? 'যেমন: সূরা মুলক তিলাওয়াত, সদকা...' : 'e.g. Surah Mulk before sleep, charity...'}
            className={`flex-1 rounded-xl border px-3 py-2 text-xs sm:text-sm ${
              dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
            }`}
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#d6b36a] text-[#0b4635] font-bold text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {bn ? 'যোগ করুন' : 'Add'}
          </button>
        </form>
        {store.customHabits.length > 0 && (
          <div className="space-y-2">
            {store.customHabits.map((h) => {
              const checked = Boolean(currentLog.habits[h.id]);
              return (
                <div
                  key={h.id}
                  className="rounded-xl border border-current/10 px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <label className={`flex items-center gap-2 text-sm cursor-pointer ${h.paused ? 'opacity-50 line-through' : ''}`}>
                    <input
                      type="checkbox"
                      disabled={h.paused}
                      checked={checked}
                      onChange={(e) =>
                        updateDay((d) => ({
                          ...d,
                          habits: { ...d.habits, [h.id]: e.target.checked },
                        }))
                      }
                    />
                    {h.title}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setStore((s) => ({
                          ...s,
                          customHabits: s.customHabits.map((x) =>
                            x.id === h.id ? { ...x, paused: !x.paused } : x
                          ),
                        }))
                      }
                      className="p-1.5 rounded-lg border border-current/15 cursor-pointer"
                    >
                      {h.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setStore((s) => ({
                          ...s,
                          customHabits: s.customHabits.filter((x) => x.id !== h.id),
                        }))
                      }
                      className="p-1.5 rounded-lg border border-red-500/25 text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
