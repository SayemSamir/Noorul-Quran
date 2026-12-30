import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Mic,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Square,
  Volume2,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import {
  DUA_RECITERS,
  findReciterAudio,
  getDuaReciter,
  getSelectedDuaReciterId,
  setSelectedDuaReciterId,
} from '../../../lib/reciterDuaAudio';
import { stopArabicAudio, useArabicAudio } from '../shared/arabicAudio';
import { isSpeechAvailable, numLocal, speakArabic } from '../shared/formatters';
import { idbGet, idbSet, KEY_DUA_STATE, lsGet, lsSet, updateSyncMeta } from '../shared/storage';
import type { DuaCategory, DuaItem } from '../shared/types';

interface DuaAdhkarModuleProps {
  uiLang: UiLang;
  dark: boolean;
  initialQuery?: string;
}

interface DuaUserState {
  favourites: string[];
  recent: string[];
  counts: Record<string, number>;
  dailyGoal: number;
  completedDate: string;
  dailyCompleted: number;
  arabicSize: number;
  showPronunciation: boolean;
}

interface DuaDataset {
  categories: DuaCategory[];
  duas: DuaItem[];
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_DUA_STATE: DuaUserState = {
  favourites: [],
  recent: [],
  counts: {},
  dailyGoal: 10,
  completedDate: todayKey(),
  dailyCompleted: 0,
  arabicSize: 28,
  showPronunciation: true,
};

export function DuaAdhkarModule({ uiLang, dark, initialQuery = '' }: DuaAdhkarModuleProps) {
  const bn = uiLang === 'bn';
  const [data, setData] = useState<DuaDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState(initialQuery);
  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);
  const [visibleCount, setVisibleCount] = useState(40);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [reciterId, setReciterId] = useState<string>(() => getSelectedDuaReciterId());
  const audioSnap = useArabicAudio();
  const activeReciter = useMemo(() => getDuaReciter(reciterId), [reciterId]);

  const handleChangeReciter = (nextId: string) => {
    setReciterId(nextId);
    setSelectedDuaReciterId(nextId);
    if (audioSnap.status === 'playing' || audioSnap.status === 'loading') {
      stopArabicAudio();
    }
  };
  const [state, setState] = useState<DuaUserState>(() => {
    const saved = lsGet<DuaUserState>(KEY_DUA_STATE, DEFAULT_DUA_STATE);
    if (saved.completedDate !== todayKey()) {
      return { ...saved, completedDate: todayKey(), dailyCompleted: 0 };
    }
    return saved;
  });

  useEffect(() => {
    setVisibleCount(40);
  }, [category, query]);

  useEffect(() => {
    lsSet(KEY_DUA_STATE, state);
  }, [state]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const cached = await idbGet<DuaDataset>('dua_dataset_v3');
      if (cached && active) {
        setData(cached);
        setLoading(false);
      }
      try {
        const res = await fetch('/data/islamic-lifestyle/dua/duas.json');
        if (!res.ok) throw new Error('HTTP error');
        const json = (await res.json()) as DuaDataset;
        if (!Array.isArray(json.duas)) throw new Error('Invalid JSON');
        await idbSet('dua_dataset_v3', json);
        updateSyncMeta({ duaLastSync: new Date().toISOString() });
        if (active) {
          setData(json);
          setError(null);
        }
      } catch {
        if (!cached && active) {
          setError(bn ? 'দোয়ার ডেটা লোড করা যায়নি।' : 'Could not load Dua library offline dataset.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [bn]);

  const markViewed = (id: string) => {
    setState((prev) => ({
      ...prev,
      recent: [id, ...prev.recent.filter((x) => x !== id)].slice(0, 12),
    }));
  };

  const toggleFav = (id: string) => {
    markViewed(id);
    setState((prev) => ({
      ...prev,
      favourites: prev.favourites.includes(id)
        ? prev.favourites.filter((x) => x !== id)
        : [id, ...prev.favourites],
    }));
  };

  const incrementCounter = (dua: DuaItem) => {
    markViewed(dua.id);
    setState((prev) => {
      const nextCount = (prev.counts[dua.id] || 0) + 1;
      const reached = nextCount === dua.repeat;
      const sameDay = prev.completedDate === todayKey();
      return {
        ...prev,
        counts: { ...prev.counts, [dua.id]: nextCount },
        completedDate: todayKey(),
        dailyCompleted: (sameDay ? prev.dailyCompleted : 0) + (reached ? 1 : 0),
      };
    });
  };

  const resetCounter = (id: string) => {
    setState((prev) => ({ ...prev, counts: { ...prev.counts, [id]: 0 } }));
  };

  const handleCopy = (dua: DuaItem) => {
    markViewed(dua.id);
    const txt = [
      bn ? dua.titleBn : dua.titleEn,
      dua.arabic,
      dua.pronunciationBn,
      bn ? dua.meaningBn : dua.meaningEn,
      `${dua.reference} (${dua.source})`,
    ].join('\n\n');
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopiedId(dua.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleShare = async (dua: DuaItem) => {
    markViewed(dua.id);
    const text = `${bn ? dua.titleBn : dua.titleEn}\n\n${dua.arabic}\n\n${
      bn ? dua.meaningBn : dua.meaningEn
    }\n\n— ${dua.reference}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: bn ? dua.titleBn : dua.titleEn, text });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    navigator.clipboard?.writeText(text).catch(() => {});
    setSharedId(dua.id);
    window.setTimeout(() => setSharedId(null), 1500);
  };

  const handleSpeak = (dua: DuaItem) => {
    markViewed(dua.id);
    if (!isSpeechAvailable()) {
      setSpeechNotice(
        bn ? 'এই ডিভাইসে অডিও সুবিধা নেই।' : 'Audio playback is unavailable.'
      );
      return;
    }
    const isSameActive =
      audioSnap.audioKey === dua.id &&
      (audioSnap.status === 'playing' || audioSnap.status === 'loading');
    if (isSameActive) {
      stopArabicAudio();
      setSpeechNotice(null);
      return;
    }
    const match = findReciterAudio(dua.arabic, dua.reference, reciterId);
    const ok = speakArabic(dua.arabic, {
      id: dua.id,
      reference: dua.reference,
      reciterId,
    });
    if (!ok) {
      setSpeechNotice(
        bn ? 'আরবি অডিও চালু করা যায়নি।' : 'Could not start Arabic audio.'
      );
    } else if (match) {
      setSpeechNotice(
        bn
          ? `তিলাওয়াত: ${match.reciterNameBn} (বন্ধ করতে আবার ক্লিক করুন)`
          : `Reciting: ${match.reciterNameEn} (tap again to stop)`
      );
      window.setTimeout(() => setSpeechNotice(null), 4500);
    } else {
      setSpeechNotice(
        bn
          ? 'আরবি অডিও চালু হয়েছে (বন্ধ করতে আবার ক্লিক করুন)।'
          : 'Playing Arabic audio (click again to stop).'
      );
      window.setTimeout(() => setSpeechNotice(null), 3500);
    }
  };

  const filteredDuas = useMemo(() => {
    const list = data?.duas ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((d) => {
      if (category === 'favourites' && !state.favourites.includes(d.id)) return false;
      if (category === 'recent' && !state.recent.includes(d.id)) return false;
      if (category !== 'all' && category !== 'favourites' && category !== 'recent' && d.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        d.titleBn.toLowerCase().includes(q) ||
        d.titleEn.toLowerCase().includes(q) ||
        d.meaningBn.toLowerCase().includes(q) ||
        d.meaningEn.toLowerCase().includes(q) ||
        d.pronunciationBn.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [data, category, query, state.favourites, state.recent]);

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';
  const subtle = dark ? 'bg-[#080f0d] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10';
  const goalPct = Math.min(100, Math.round((state.dailyCompleted / Math.max(1, state.dailyGoal)) * 100));

  if (loading && !data) {
    return (
      <div className={`rounded-2xl border p-12 text-center font-bengali ${card}`}>
        {bn ? 'দোয়া ও যিকির লোড হচ্ছে...' : 'Loading Dua & Adhkar...'}
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 text-sm font-bengali">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4 font-bengali">
      {/* Daily Dhikr Goal & Quick Controls */}
      <div className={`rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${card}`}>
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>{bn ? 'দৈনিক যিকির লক্ষ্যমাত্রা' : 'Daily Dhikr Goal'}</span>
            <span className="text-[#d6b36a] tabular-nums">
              {numLocal(state.dailyCompleted, uiLang)} / {numLocal(state.dailyGoal, uiLang)} ({numLocal(goalPct, uiLang)}%)
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#0b4635] to-[#d6b36a] transition-all duration-300"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border ${subtle}`}>
            <span className="opacity-70">{bn ? 'লক্ষ্য:' : 'Goal:'}</span>
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, dailyGoal: Math.max(1, p.dailyGoal - 1) }))}
              className="p-0.5 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="tabular-nums font-bold w-6 text-center">{numLocal(state.dailyGoal, uiLang)}</span>
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, dailyGoal: Math.min(100, p.dailyGoal + 1) }))}
              className="p-0.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border ${subtle}`}>
            <span className="opacity-70">{bn ? 'আরবি:' : 'Arabic:'}</span>
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, arabicSize: Math.max(20, p.arabicSize - 2) }))}
              className="px-1 font-bold cursor-pointer"
            >
              A-
            </button>
            <span className="tabular-nums">{numLocal(state.arabicSize, uiLang)}</span>
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, arabicSize: Math.min(44, p.arabicSize + 2) }))}
              className="px-1 font-bold cursor-pointer"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={() => setState((p) => ({ ...p, showPronunciation: !p.showPronunciation }))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold cursor-pointer ${
              state.showPronunciation ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]/40' : subtle
            }`}
          >
            {state.showPronunciation ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {bn ? 'উচ্চারণ' : 'Pronunciation'}
          </button>
        </div>
      </div>

      {/* Studio Reciter Selector */}
      <div className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${card}`}>
        <div className="flex items-center gap-2 text-xs">
          <span className="w-7 h-7 rounded-lg bg-[#d6b36a]/15 border border-[#d6b36a]/30 flex items-center justify-center shrink-0">
            <Mic className="w-3.5 h-3.5 text-[#d6b36a]" />
          </span>
          <div className="min-w-0">
            <p className="font-bold leading-tight">
              {bn ? 'দোয়া ও কুরআনী তিলাওয়াতের কারী' : 'Studio Reciter Voice'}
            </p>
            <p className="text-[11px] opacity-65 leading-tight mt-0.5 truncate">
              {bn
                ? `নির্বাচিত: ${activeReciter.nameBn} · ${activeReciter.styleBn} (হিসনুল মুসলিম দোয়ায় স্টুডিও কারী)`
                : `${activeReciter.nameEn} · ${activeReciter.styleEn} (Studio Qari for Hisnul Muslim)`}
            </p>
          </div>
        </div>

        <select
          value={reciterId}
          onChange={(e) => handleChangeReciter(e.target.value)}
          aria-label={bn ? 'কারী নির্বাচন করুন' : 'Select reciter'}
          className={`rounded-xl border px-3 py-2 text-xs font-semibold outline-none cursor-pointer min-w-[210px] ${
            dark
              ? 'bg-[#080f0d] border-[#d6b36a]/35 text-[#f0d99a]'
              : 'bg-[#f8f6f0] border-[#052e24]/15 text-[#052e24]'
          }`}
        >
          {DUA_RECITERS.map((r) => (
            <option key={r.id} value={r.id}>
              {bn ? `${r.nameBn} — ${r.styleBn}` : `${r.nameEn} — ${r.styleEn}`}
            </option>
          ))}
        </select>
      </div>

      {/* Search + Category Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={bn ? 'দোয়া, অর্থ বা রেফারেন্স খুঁজুন...' : 'Search Dua, meaning, or reference...'}
            className={`w-full pl-10 pr-4 py-2.5 rounded-2xl border text-sm outline-none ${card}`}
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            {
              id: 'all',
              bn: `সব দোয়া (${numLocal(data?.duas.length ?? 0, 'bn')})`,
              en: `All (${data?.duas.length ?? 0})`,
            },
            {
              id: 'favourites',
              bn: `প্রিয় (${numLocal(state.favourites.length, 'bn')})`,
              en: `Favourites (${state.favourites.length})`,
            },
            { id: 'recent', bn: 'সাম্প্রতিক', en: 'Recent' },
            ...(data?.categories ?? []),
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                category === cat.id
                  ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]/60'
                  : dark
                  ? 'bg-white/5 border-white/10 hover:bg-white/10'
                  : 'bg-white border-[#052e24]/10 hover:bg-[#efeadd]'
              }`}
            >
              {bn ? cat.bn : cat.en}
            </button>
          ))}
        </div>
      </div>

      {speechNotice && (
        <div className="rounded-xl border border-[#d6b36a]/30 bg-[#d6b36a]/10 px-4 py-2 text-xs">
          {speechNotice}
        </div>
      )}

      {/* Dua Cards */}
      {filteredDuas.length === 0 ? (
        <div className={`rounded-2xl border p-10 text-center opacity-70 ${card}`}>
          {bn ? 'কোনো দোয়া পাওয়া যায়নি।' : 'No matching Duas found.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDuas.slice(0, visibleCount).map((dua) => {
            const isFav = state.favourites.includes(dua.id);
            const cnt = state.counts[dua.id] || 0;
            const done = cnt >= dua.repeat;
            return (
              <article
                key={dua.id}
                className={`rounded-2xl border p-5 space-y-4 shadow-xs ${card}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold">
                      {bn ? dua.titleBn : dua.titleEn}
                    </h3>
                    <p className="text-[11px] opacity-65">
                      {dua.reference} · {dua.source}
                      {dua.grade ? ` · ${dua.grade}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(() => {
                      const isThisLoading =
                        audioSnap.audioKey === dua.id && audioSnap.status === 'loading';
                      const isThisPlaying =
                        audioSnap.audioKey === dua.id && audioSnap.status === 'playing';
                      return (
                        <button
                          type="button"
                          onClick={() => handleSpeak(dua)}
                          title={
                            isThisPlaying
                              ? bn
                                ? 'তিলাওয়াত বন্ধ করুন'
                                : 'Stop recitation'
                              : bn
                              ? 'সুমধুর কণ্ঠে শুনুন'
                              : 'Listen with studio reciter'
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border cursor-pointer transition ${
                            isThisPlaying || isThisLoading
                              ? 'bg-[#052e24] border-[#d6b36a]/70 text-[#f0d99a]'
                              : subtle
                          }`}
                        >
                          {isThisLoading ? (
                            <Loader2 className="w-4 h-4 text-[#d6b36a] animate-spin" />
                          ) : isThisPlaying ? (
                            <Square className="w-3.5 h-3.5 text-[#f0d99a] fill-[#f0d99a]" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-[#d6b36a]" />
                          )}
                          {(isThisPlaying || isThisLoading) && (
                            <span className="text-[10px] font-semibold whitespace-nowrap hidden sm:inline">
                              {isThisLoading
                                ? bn
                                  ? 'লোড হচ্ছে...'
                                  : 'Loading...'
                                : bn
                                ? audioSnap.reciterNameBn || 'চলছে'
                                : audioSnap.reciterNameEn || 'Playing'}
                            </span>
                          )}
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => toggleFav(dua.id)}
                      title={bn ? 'প্রিয়তে সংরক্ষণ' : 'Save favourite'}
                      className={`p-2 rounded-xl border cursor-pointer ${subtle}`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFav ? 'text-rose-500 fill-rose-500' : 'opacity-65'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(dua)}
                      title={bn ? 'কপি করুন' : 'Copy'}
                      className={`p-2 rounded-xl border cursor-pointer ${subtle}`}
                    >
                      {copiedId === dua.id ? (
                        <Check className="w-4 h-4 text-[#16a34a]" />
                      ) : (
                        <Copy className="w-4 h-4 opacity-70" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShare(dua)}
                      title={bn ? 'শেয়ার করুন' : 'Share'}
                      className={`p-2 rounded-xl border cursor-pointer ${subtle}`}
                    >
                      {sharedId === dua.id ? (
                        <Check className="w-4 h-4 text-[#16a34a]" />
                      ) : (
                        <Share2 className="w-4 h-4 opacity-70" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Arabic */}
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-right select-text whitespace-pre-line"
                  style={{ fontSize: `${state.arabicSize}px`, lineHeight: 2.2 }}
                >
                  {dua.arabic}
                </p>

                {/* Pronunciation */}
                {state.showPronunciation && dua.pronunciationBn && (
                  <div className={`rounded-xl border px-3.5 py-2.5 text-sm whitespace-pre-line ${subtle}`}>
                    <span className="text-[11px] font-bold text-[#d6b36a] block mb-0.5">
                      {bn ? 'বাংলা উচ্চারণ:' : 'Pronunciation (BN):'}
                    </span>
                    {dua.pronunciationBn}
                  </div>
                )}

                {/* Meaning */}
                <div className="space-y-1.5 text-sm leading-relaxed whitespace-pre-line">
                  <p>{bn ? dua.meaningBn : dua.meaningEn}</p>
                  {bn && dua.meaningEn && (
                    <p className="text-xs opacity-65 italic">{dua.meaningEn}</p>
                  )}
                </div>

                {/* Repeat Counter */}
                <div className="pt-2 border-t border-current/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs opacity-75">
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-[#16a34a] font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        {bn ? 'সম্পন্ন' : 'Completed'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {bn
                          ? `প্রস্তাবিত পাঠ: ${numLocal(dua.repeat, 'bn')} বার`
                          : `Recommended: ${dua.repeat}x`}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => resetCounter(dua.id)}
                      className={`p-2 rounded-xl border cursor-pointer ${subtle}`}
                      title={bn ? 'রিসেট' : 'Reset'}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => incrementCounter(dua)}
                      className={`px-4 py-2 rounded-xl font-bold text-xs tabular-nums transition cursor-pointer ${
                        done
                          ? 'bg-[#16a34a] text-white'
                          : 'bg-[#101b17] text-[#f0d99a] hover:bg-[#0f5e41]'
                      }`}
                    >
                      {bn ? 'পড়েছি' : 'Count'} ({numLocal(cnt, uiLang)} / {numLocal(dua.repeat, uiLang)})
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          {filteredDuas.length > visibleCount && (
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 40)}
                className="px-6 py-2.5 rounded-xl bg-[#101b17] text-[#f0d99a] border border-[#d6b36a]/40 text-xs font-bold hover:bg-[#0f5e41] transition cursor-pointer"
              >
                {bn
                  ? `আরও দোয়া দেখুন (বাকি ${numLocal(filteredDuas.length - visibleCount, 'bn')}টি)`
                  : `Show more (${filteredDuas.length - visibleCount} remaining)`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
