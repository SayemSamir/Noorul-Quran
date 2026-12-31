import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  History,
  RotateCcw,
  Trash2,
  Undo2,
  Vibrate,
  Volume2,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { numLocal, speakArabic } from '../shared/formatters';
import { KEY_TASBIH_STATE, lsGet, lsSet } from '../shared/storage';

interface DigitalTasbihModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface DhikrPreset {
  id: string;
  arabic: string;
  titleBn: string;
  titleEn: string;
  pronunciationBn: string;
  meaningBn: string;
  meaningEn: string;
  defaultTarget: number;
  reference: string;
  referenceEn: string;
}

interface TasbihSessionEntry {
  id: string;
  dhikrId: string;
  titleBn: string;
  titleEn: string;
  count: number;
  target: number;
  completedAt: string;
}

interface TasbihStore {
  activeId: string;
  count: number;
  customTarget: number;
  vibrateEnabled: boolean;
  dailyDate: string;
  dailyTotal: number;
  history: TasbihSessionEntry[];
}

const DHIKR_PRESETS: DhikrPreset[] = [
  {
    id: 'subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    titleBn: 'সুবহানাল্লাহ',
    titleEn: 'SubhanAllah',
    pronunciationBn: 'সুবহানাল্লাহ',
    meaningBn: 'আল্লাহ পবিত্র ও সকল ত্রুটি থেকে মুক্ত।',
    meaningEn: 'Glory be to Allah, free from all imperfection.',
    defaultTarget: 33,
    reference: 'সহীহ মুসলিম ৫৯৭',
    referenceEn: 'Sahih Muslim 597',
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    titleBn: 'আলহামদুলিল্লাহ',
    titleEn: 'Alhamdulillah',
    pronunciationBn: 'আলহামদুলিল্লাহ',
    meaningBn: 'সকল প্রশংসা একমাত্র আল্লাহরই জন্য।',
    meaningEn: 'All praise is due to Allah.',
    defaultTarget: 33,
    reference: 'সহীহ মুসলিম ৫৯৭',
    referenceEn: 'Sahih Muslim 597',
  },
  {
    id: 'allahuakbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    titleBn: 'আল্লাহু আকবার',
    titleEn: 'Allahu Akbar',
    pronunciationBn: 'আল্লাহু আকবার',
    meaningBn: 'আল্লাহ সর্বশ্রেষ্ঠ।',
    meaningEn: 'Allah is the Greatest.',
    defaultTarget: 34,
    reference: 'সহীহ মুসলিম ৫৯৭',
    referenceEn: 'Sahih Muslim 597',
  },
  {
    id: 'astaghfirullah',
    arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ',
    titleBn: 'ইস্তিগফার (ক্ষমা প্রার্থনা)',
    titleEn: 'Astaghfirullah',
    pronunciationBn: 'আস্তাগফিরুল্লাহাল আযীম ওয়া আতূবু ইলাইহ',
    meaningBn: 'আমি মহান আল্লাহর কাছে ক্ষমা প্রার্থনা করছি এবং তাঁর কাছে তাওবা করছি।',
    meaningEn: 'I seek forgiveness from Allah the Almighty and turn to Him in repentance.',
    defaultTarget: 100,
    reference: 'সহীহ বুখারী ৬৩০৭',
    referenceEn: 'Sahih al-Bukhari 6307',
  },
  {
    id: 'lailaha',
    arabic: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    titleBn: 'তাহলীল (লা ইলাহা ইল্লাল্লাহ)',
    titleEn: 'Tahlil',
    pronunciationBn: 'লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহ',
    meaningBn: 'আল্লাহ ছাড়া কোনো সত্য উপাস্য নেই, তিনি একক ও তাঁর কোনো শরীক নেই।',
    meaningEn: 'None has the right to be worshipped except Allah alone, without partner.',
    defaultTarget: 100,
    reference: 'সহীহ বুখারী ৩২৯৩; সহীহ মুসলিম ২৬৯১',
    referenceEn: 'Sahih al-Bukhari 3293; Sahih Muslim 2691',
  },
  {
    id: 'salawat',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ',
    titleBn: 'দরুদ ও সালাওয়াত',
    titleEn: 'Salawat (Durood)',
    pronunciationBn: 'আল্লাহুম্মা সাল্লি আলা মুহাম্মাদিঁউ ওয়া আলা আলি মুহাম্মাদ',
    meaningBn: 'হে আল্লাহ, মুহাম্মদ ﷺ এবং তাঁর পরিবারের ওপর রহমত বর্ষণ করুন।',
    meaningEn: 'O Allah, send blessings upon Muhammad ﷺ and the family of Muhammad.',
    defaultTarget: 100,
    reference: 'সহীহ বুখারী ৩৩৭০; সহীহ মুসলিম ৪০৮',
    referenceEn: 'Sahih al-Bukhari 3370; Sahih Muslim 408',
  },
  {
    id: 'bihamdihi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    titleBn: 'সুবহানাল্লাহি ওয়া বিহামদিহি',
    titleEn: 'SubhanAllahi wa bihamdihi',
    pronunciationBn: 'সুবহানাল্লাহি ওয়া বিহামদিহ',
    meaningBn: 'আল্লাহর পবিত্রতা ঘোষণা করছি তাঁর প্রশংসাসহ।',
    meaningEn: 'Glory be to Allah and praise Him.',
    defaultTarget: 100,
    reference: 'সহীহ বুখারী ৬৪০৫',
    referenceEn: 'Sahih al-Bukhari 6405',
  },
  {
    id: 'hawqala',
    arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    titleBn: 'হাওকালা',
    titleEn: 'La hawla wa la quwwata',
    pronunciationBn: 'লা হাওলা ওয়া লা কুওয়াতা ইল্লা বিল্লাহ',
    meaningBn: 'আল্লাহর সাহায্য ছাড়া কোনো উপায় বা শক্তি নেই।',
    meaningEn: 'There is no power nor strength except through Allah.',
    defaultTarget: 33,
    reference: 'সহীহ বুখারী ৪২০৫',
    referenceEn: 'Sahih al-Bukhari 4205',
  },
];

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_STORE: TasbihStore = {
  activeId: 'subhanallah',
  count: 0,
  customTarget: 33,
  vibrateEnabled: true,
  dailyDate: todayKey(),
  dailyTotal: 0,
  history: [],
};

export function DigitalTasbihModule({ uiLang, dark }: DigitalTasbihModuleProps) {
  const bn = uiLang === 'bn';
  const [store, setStore] = useState<TasbihStore>(() => {
    const saved = lsGet<TasbihStore>(KEY_TASBIH_STATE, DEFAULT_STORE);
    if (saved.dailyDate !== todayKey()) {
      return { ...saved, dailyDate: todayKey(), dailyTotal: 0 };
    }
    return saved;
  });
  const [undoStack, setUndoStack] = useState<number[]>([]);
  const [customTargetInput, setCustomTargetInput] = useState(String(store.customTarget));
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    lsSet(KEY_TASBIH_STATE, store);
  }, [store]);

  const activePreset = useMemo(
    () => DHIKR_PRESETS.find((p) => p.id === store.activeId) ?? DHIKR_PRESETS[0],
    [store.activeId]
  );

  const target = Math.max(1, store.customTarget || activePreset.defaultTarget);
  const progress = Math.min(1, store.count / target);
  const completed = store.count >= target;

  const vibrate = (ms: number | number[]) => {
    if (!store.vibrateEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // unsupported
      }
    }
  };

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 2400);
  };

  const handleSelectPreset = (preset: DhikrPreset) => {
    if (store.count > 0) {
      const entry: TasbihSessionEntry = {
        id: `ts_${Date.now()}`,
        dhikrId: activePreset.id,
        titleBn: activePreset.titleBn,
        titleEn: activePreset.titleEn,
        count: store.count,
        target,
        completedAt: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        activeId: preset.id,
        count: 0,
        customTarget: preset.defaultTarget,
        history: [entry, ...prev.history].slice(0, 40),
      }));
    } else {
      setStore((prev) => ({
        ...prev,
        activeId: preset.id,
        count: 0,
        customTarget: preset.defaultTarget,
      }));
    }
    setCustomTargetInput(String(preset.defaultTarget));
    setUndoStack([]);
  };

  const handleIncrement = () => {
    setUndoStack((prev) => [...prev.slice(-19), store.count]);
    const nextCount = store.count + 1;
    const isSameDay = store.dailyDate === todayKey();
    const justHitTarget = nextCount === target;

    if (justHitTarget) {
      vibrate([40, 40, 80]);
      const entry: TasbihSessionEntry = {
        id: `ts_${Date.now()}`,
        dhikrId: activePreset.id,
        titleBn: activePreset.titleBn,
        titleEn: activePreset.titleEn,
        count: nextCount,
        target,
        completedAt: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        count: nextCount,
        dailyDate: todayKey(),
        dailyTotal: (isSameDay ? prev.dailyTotal : 0) + 1,
        history: [entry, ...prev.history].slice(0, 40),
      }));
      showToast(
        bn
          ? `মাশাআল্লাহ! ${numLocal(target, 'bn')} বারের লক্ষ্য পূর্ণ হয়েছে।`
          : `Target of ${target} completed and logged.`
      );
    } else {
      vibrate(15);
      setStore((prev) => ({
        ...prev,
        count: nextCount,
        dailyDate: todayKey(),
        dailyTotal: (isSameDay ? prev.dailyTotal : 0) + 1,
      }));
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setStore((prev) => ({
      ...prev,
      count: last,
      dailyTotal: Math.max(0, prev.dailyTotal - Math.max(0, prev.count - last)),
    }));
  };

  const handleReset = () => {
    if (store.count === 0) return;
    setUndoStack((prev) => [...prev.slice(-19), store.count]);
    setStore((prev) => ({ ...prev, count: 0 }));
    showToast(bn ? 'কাউন্টার রিসেট করা হয়েছে (Undo দিয়ে ফেরানো যাবে)।' : 'Counter reset (press Undo to restore).');
  };

  const applyCustomTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(1, Math.min(100000, Math.round(Number(customTargetInput) || activePreset.defaultTarget)));
    setStore((prev) => ({ ...prev, customTarget: parsed }));
    setCustomTargetInput(String(parsed));
    showToast(bn ? `লক্ষ্য ${numLocal(parsed, 'bn')} সেট হয়েছে।` : `Target set to ${parsed}.`);
  };

  const clearHistory = () => {
    setStore((prev) => ({ ...prev, history: [] }));
  };

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';
  const muted = dark ? 'text-[#a8b3aa]' : 'text-[#4f5d56]';

  const ringRadius = 86;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="space-y-5 font-bengali">
      {/* Preset Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {DHIKR_PRESETS.map((p) => {
          const active = p.id === activePreset.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPreset(p)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                active
                  ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/50'
                  : dark
                  ? 'bg-[#101b17] text-[#f5f2ea]/85 border-white/10 hover:border-[#d6b36a]/40'
                  : 'bg-white text-[#052e24]/85 border-[#052e24]/12 hover:border-[#052e24]/35'
              }`}
            >
              {bn ? p.titleBn : p.titleEn}
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Main Tasbih Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className={`lg:col-span-7 rounded-2xl border p-6 sm:p-8 flex flex-col items-center justify-between gap-6 ${card}`}>
          {/* Active Dhikr Text */}
          <div className="text-center space-y-2 max-w-xl">
            <p className={`text-xs ${muted}`}>
              {bn ? activePreset.titleBn : activePreset.titleEn} · {bn ? activePreset.reference : activePreset.referenceEn}
            </p>
            <p dir="rtl" lang="ar" className="font-arabic text-3xl sm:text-4xl leading-[2.0] text-[#052e24] dark:text-[#f0d99a]">
              {activePreset.arabic}
            </p>
            <p className="text-xs sm:text-sm font-semibold opacity-90">{activePreset.pronunciationBn}</p>
            <p className={`text-xs sm:text-sm ${muted}`}>{bn ? activePreset.meaningBn : activePreset.meaningEn}</p>
          </div>

          {/* Large Touch-Friendly Circular Counter */}
          <button
            type="button"
            onClick={handleIncrement}
            aria-label={bn ? 'তাসবিহ গণনা বাড়ান' : 'Increment tasbih counter'}
            className={`relative w-52 h-52 sm:w-60 sm:h-60 rounded-full flex items-center justify-center cursor-pointer active:scale-[0.97] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b36a] ${
              dark ? 'bg-[#080f0d]' : 'bg-[#f8f6f0]'
            }`}
          >
            <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full -rotate-90">
              <circle
                cx="100"
                cy="100"
                r={ringRadius}
                fill="none"
                stroke={dark ? 'rgba(214,179,106,0.16)' : 'rgba(5,46,36,0.10)'}
                strokeWidth="8"
              />
              <circle
                cx="100"
                cy="100"
                r={ringRadius}
                fill="none"
                stroke={completed ? '#10b981' : '#d6b36a'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: 'stroke-dashoffset 160ms ease-out' }}
              />
            </svg>
            <div className="relative z-10 text-center space-y-1">
              <span className="block text-5xl sm:text-6xl font-bold tabular-nums leading-none">
                {numLocal(store.count, uiLang)}
              </span>
              <span className={`block text-xs tabular-nums ${muted}`}>
                / {numLocal(target, uiLang)}
              </span>
              <span className="block text-[11px] font-semibold text-[#d6b36a] pt-1">
                {bn ? 'গণনার জন্য ট্যাপ করুন' : 'Tap to count'}
              </span>
            </div>
          </button>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${card}`}
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>{bn ? 'পূর্ববর্তী (Undo)' : 'Undo'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={store.count === 0}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${card}`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{bn ? 'রিসেট' : 'Reset'}</span>
            </button>
            <button
              type="button"
              onClick={() => speakArabic(activePreset.arabic)}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${card}`}
            >
              <Volume2 className="w-3.5 h-3.5 text-[#d6b36a]" />
              <span>{bn ? 'শুনুন' : 'Listen'}</span>
            </button>
            <button
              type="button"
              onClick={() => setStore((prev) => ({ ...prev, vibrateEnabled: !prev.vibrateEnabled }))}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                store.vibrateEnabled
                  ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/45'
                  : card
              }`}
            >
              <Vibrate className="w-3.5 h-3.5" />
              <span>{bn ? 'ভাইব্রেশন' : 'Haptics'}</span>
            </button>
          </div>
        </section>

        {/* Right Side: Daily Progress, Target & History */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          <div className={`rounded-2xl border p-5 space-y-4 ${card}`}>
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className={`text-xs ${muted}`}>{bn ? 'আজকের মোট যিকির' : 'Today’s Total Dhikr'}</p>
                <p className="text-3xl font-bold tabular-nums mt-0.5 text-[#d6b36a]">
                  {numLocal(store.dailyTotal, uiLang)}
                </p>
              </div>
              <p className={`text-xs tabular-nums ${muted}`}>
                {bn ? `সেশন: ${numLocal(store.history.length, 'bn')}` : `${store.history.length} sessions`}
              </p>
            </div>

            <form onSubmit={applyCustomTarget} className="space-y-2 pt-3 border-t border-current/10">
              <label className="block text-xs font-bold">
                {bn ? 'কাস্টম লক্ষ্য সংখ্যা' : 'Custom Target Count'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={customTargetInput}
                  onChange={(e) => setCustomTargetInput(e.target.value)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs tabular-nums outline-none focus:border-[#d6b36a] ${
                    dark ? 'bg-[#080f0d] border-white/15 text-white' : 'bg-[#f8f6f0] border-[#052e24]/15'
                  }`}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#d6b36a] text-[#052e24] font-bold text-xs cursor-pointer"
                >
                  {bn ? 'সেট করুন' : 'Set'}
                </button>
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                {[33, 34, 99, 100, 1000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setStore((prev) => ({ ...prev, customTarget: val }));
                      setCustomTargetInput(String(val));
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold tabular-nums cursor-pointer ${
                      target === val
                        ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/45'
                        : 'border-current/15 opacity-75 hover:opacity-100'
                    }`}
                  >
                    {numLocal(val, uiLang)}
                  </button>
                ))}
              </div>
            </form>
          </div>

          {/* Recent History */}
          <div className={`rounded-2xl border p-5 flex-1 flex flex-col gap-3 ${card}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#d6b36a]" />
                <span>{bn ? 'যিকিরের ইতিহাস' : 'Dhikr History'}</span>
              </h3>
              {store.history.length > 0 && (
                <button
                  type="button"
                  onClick={clearHistory}
                  className="inline-flex items-center gap-1 text-[11px] text-rose-500 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{bn ? 'মুছুন' : 'Clear'}</span>
                </button>
              )}
            </div>

            {store.history.length === 0 ? (
              <p className={`text-xs py-6 text-center ${muted}`}>
                {bn
                  ? 'লক্ষ্য পূরণ করলে বা যিকির পরিবর্তন করলে এখানে ইতিহাস সংরক্ষিত থাকবে।'
                  : 'Completed targets and switched sessions are logged privately on this device.'}
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {store.history.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                      dark ? 'bg-[#080f0d] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{bn ? item.titleBn : item.titleEn}</p>
                      <p className={`text-[11px] ${muted}`}>
                        {new Date(item.completedAt).toLocaleString(bn ? 'bn-BD' : 'en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <span className="font-bold tabular-nums text-[#d6b36a] shrink-0">
                      {numLocal(item.count, uiLang)} / {numLocal(item.target, uiLang)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
