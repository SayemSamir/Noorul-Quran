import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  HelpCircle,
  Loader2,
  Search,
  Share2,
  Shuffle,
  Volume2,
  X,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { isSpeechAvailable, numLocal, speakArabic } from '../shared/formatters';
import {
  idbGet,
  idbSet,
  KEY_ASMA_STATE,
  lsGet,
  lsSet,
  updateSyncMeta,
} from '../shared/storage';

interface AsmaUlHusnaModuleProps {
  uiLang: UiLang;
  dark: boolean;
  initialQuery?: string;
}

interface AsmaName {
  number: number;
  arabic: string;
  transliterationEn: string;
  meaningEn: string;
  transliterationBn: string;
  meaningBn: string;
  explanationBn: string;
  reference: string;
}

interface AsmaDataset {
  sourceNoteBn: string;
  sourceNoteEn: string;
  names: AsmaName[];
}

interface AsmaUserState {
  favorites: number[];
  memorized: number[];
  arabicSize: number;
}

const DEFAULT_STATE: AsmaUserState = {
  favorites: [],
  memorized: [],
  arabicSize: 30,
};

type Mode = 'grid' | 'learn' | 'quiz';

export function AsmaUlHusnaModule({ uiLang, dark, initialQuery = '' }: AsmaUlHusnaModuleProps) {
  const bn = uiLang === 'bn';
  const [data, setData] = useState<AsmaDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(initialQuery);
  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);
  const [sortBy, setSortBy] = useState<'number' | 'alpha' | 'fav' | 'memorized'>('number');
  const [mode, setMode] = useState<Mode>('grid');
  const [hideMeaning, setHideMeaning] = useState(false);
  const [selected, setSelected] = useState<AsmaName | null>(null);
  const [learnIndex, setLearnIndex] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const [state, setState] = useState<AsmaUserState>(() =>
    lsGet<AsmaUserState>(KEY_ASMA_STATE, DEFAULT_STATE)
  );

  useEffect(() => {
    lsSet(KEY_ASMA_STATE, state);
  }, [state]);

  useEffect(() => {
    let active = true;
    (async () => {
      const cached = await idbGet<AsmaDataset>('asma_dataset_v1');
      if (cached && active) {
        setData(cached);
        setLoading(false);
      }
      try {
        const res = await fetch('/data/islamic-lifestyle/asma-ul-husna/names.json');
        if (!res.ok) throw new Error('HTTP');
        const json = (await res.json()) as AsmaDataset;
        await idbSet('asma_dataset_v1', json);
        updateSyncMeta({ asmaLastSync: new Date().toISOString() });
        if (active) setData(json);
      } catch {
        // use cache if available
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const names = data?.names ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = names.filter((n) => {
      if (sortBy === 'fav' && !state.favorites.includes(n.number)) return false;
      if (sortBy === 'memorized' && !state.memorized.includes(n.number)) return false;
      if (!q) return true;
      return (
        n.arabic.includes(q) ||
        n.transliterationBn.toLowerCase().includes(q) ||
        n.meaningBn.toLowerCase().includes(q) ||
        n.transliterationEn.toLowerCase().includes(q) ||
        n.meaningEn.toLowerCase().includes(q) ||
        String(n.number) === q
      );
    });
    if (sortBy === 'alpha') {
      list = [...list].sort((a, b) => a.transliterationEn.localeCompare(b.transliterationEn));
    }
    return list;
  }, [names, query, sortBy, state.favorites, state.memorized]);

  const quizOptions = useMemo(() => {
    if (names.length < 4) return [];
    const target = names[quizIndex % names.length];
    const distractors = [
      names[(quizIndex + 17) % names.length],
      names[(quizIndex + 37) % names.length],
      names[(quizIndex + 59) % names.length],
    ];
    const opts = [target, ...distractors];
    const shift = quizIndex % 4;
    return [...opts.slice(shift), ...opts.slice(0, shift)];
  }, [names, quizIndex]);

  const toggleFav = (num: number) => {
    setState((s) => ({
      ...s,
      favorites: s.favorites.includes(num)
        ? s.favorites.filter((x) => x !== num)
        : [...s.favorites, num],
    }));
  };

  const toggleMemorized = (num: number) => {
    setState((s) => ({
      ...s,
      memorized: s.memorized.includes(num)
        ? s.memorized.filter((x) => x !== num)
        : [...s.memorized, num],
    }));
  };

  const handleSpeak = (text: string) => {
    if (!isSpeechAvailable() || !speakArabic(text)) {
      setNotice(bn ? 'এই ডিভাইসে আরবি উচ্চারণ সমর্থিত নয়।' : 'Arabic speech is unavailable on this device.');
      setTimeout(() => setNotice(null), 2500);
    }
  };

  const handleShare = async (n: AsmaName) => {
    const text = `${n.number}. ${n.arabic}\n${n.transliterationBn} (${n.transliterationEn})\n${bn ? n.meaningBn : n.meaningEn}\n${n.explanationBn}\n— ${n.reference}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: n.transliterationEn, text });
        return;
      } catch {
        // fallback copy
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setNotice(bn ? 'কপি করা হয়েছে।' : 'Copied to clipboard.');
      setTimeout(() => setNotice(null), 2000);
    } catch {
      // ignore
    }
  };

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  if (loading && names.length === 0) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-3 opacity-75">
        <Loader2 className="w-7 h-7 animate-spin text-[#d6b36a]" />
        <p className="text-sm">{bn ? 'আল্লাহর ৯৯টি নাম লোড হচ্ছে...' : 'Loading 99 Names of Allah...'}</p>
      </div>
    );
  }

  const currentLearn = names[learnIndex % Math.max(1, names.length)];
  const currentQuiz = names[quizIndex % Math.max(1, names.length)];

  return (
    <div className="space-y-5 font-bengali">
      {/* Progress & Controls */}
      <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold">
              {bn ? 'মুখস্থ ও শেখার অগ্রগতি' : 'Memorization Progress'}
            </h2>
            <p className="text-xs opacity-75">
              {bn
                ? `মুখস্থ হয়েছে: ${numLocal(state.memorized.length, uiLang)} / ৯৯ · প্রিয়: ${numLocal(state.favorites.length, uiLang)}`
                : `Memorized: ${state.memorized.length} / 99 · Favorites: ${state.favorites.length}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['grid', 'learn', 'quiz'] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setQuizPicked(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer border ${
                  mode === m
                    ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]/50'
                    : 'border-current/15 opacity-80 hover:opacity-100'
                }`}
              >
                {m === 'grid'
                  ? bn
                    ? 'তালিকা'
                    : 'Grid'
                  : m === 'learn'
                  ? bn
                    ? 'একে একে শেখা'
                    : 'Learn'
                  : bn
                  ? 'কুইজ'
                  : 'Quiz'}
              </button>
            ))}
          </div>
        </div>

        <div className="h-2 rounded-full bg-current/10 overflow-hidden">
          <div
            className="h-full bg-[#d6b36a] transition-all"
            style={{ width: `${Math.round((state.memorized.length / 99) * 100)}%` }}
          />
        </div>

        {mode === 'grid' && (
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={bn ? 'আরবি, বাংলা বা ইংরেজি নাম/অর্থ খুঁজুন...' : 'Search Arabic, Bangla, or English...'}
                className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#d6b36a] ${
                  dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
                }`}
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
              }`}
            >
              <option value="number" className="text-black">{bn ? 'ক্রম (১–৯৯)' : 'Order (1–99)'}</option>
              <option value="alpha" className="text-black">{bn ? 'বর্ণানুক্রমিক (A–Z)' : 'Alphabetical'}</option>
              <option value="fav" className="text-black">{bn ? 'প্রিয় নাম' : 'Favorites'}</option>
              <option value="memorized" className="text-black">{bn ? 'মুখস্থ তালিকা' : 'Memorized'}</option>
            </select>
            <button
              type="button"
              onClick={() => setHideMeaning((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#d6b36a]/30 text-xs font-semibold cursor-pointer"
            >
              {hideMeaning ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {hideMeaning ? (bn ? 'অর্থ দেখান' : 'Show Meanings') : bn ? 'মুখস্থ মোড' : 'Hide Meanings'}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-70">
          <span>{bn ? data?.sourceNoteBn : data?.sourceNoteEn}</span>
          <label className="inline-flex items-center gap-2 shrink-0">
            <span>{bn ? 'আরবি ফন্ট:' : 'Arabic Size:'}</span>
            <input
              type="range"
              min={22}
              max={42}
              value={state.arabicSize}
              onChange={(e) => setState((s) => ({ ...s, arabicSize: Number(e.target.value) }))}
            />
          </label>
        </div>

        {notice && (
          <p className="text-xs text-[#d6b36a] font-semibold">{notice}</p>
        )}
      </section>

      {/* Grid Mode */}
      {mode === 'grid' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map((n) => {
            const isFav = state.favorites.includes(n.number);
            const isMem = state.memorized.includes(n.number);
            return (
              <div
                key={n.number}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-2 transition hover:border-[#d6b36a] cursor-pointer ${card}`}
                onClick={() => setSelected(n)}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#d6b36a]">
                    {numLocal(n.number, uiLang)}
                  </span>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => toggleMemorized(n.number)}
                      className={`p-1 rounded-md cursor-pointer ${
                        isMem ? 'text-emerald-500' : 'opacity-40 hover:opacity-100'
                      }`}
                      title={bn ? 'মুখস্থ হিসেবে চিহ্নিত করুন' : 'Mark memorized'}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFav(n.number)}
                      className={`p-1 rounded-md cursor-pointer ${
                        isFav ? 'text-rose-500' : 'opacity-40 hover:opacity-100'
                      }`}
                      title={bn ? 'প্রিয়' : 'Favorite'}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-center py-2 leading-[1.9]"
                  style={{ fontSize: `${state.arabicSize}px` }}
                >
                  {n.arabic}
                </p>
                <div className="text-center space-y-0.5">
                  <p className="font-bold text-xs sm:text-sm">
                    {bn ? n.transliterationBn : n.transliterationEn}
                  </p>
                  {!hideMeaning ? (
                    <p className="text-[11px] opacity-75 line-clamp-2">
                      {bn ? n.meaningBn : n.meaningEn}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#d6b36a] opacity-80">
                      {bn ? 'দেখতে ক্লিক করুন' : 'Tap to reveal'}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Learn Step-by-Step Mode */}
      {mode === 'learn' && currentLearn && (
        <section className={`rounded-2xl border p-6 sm:p-8 text-center space-y-4 ${card}`}>
          <p className="text-xs font-bold text-[#d6b36a]">
            {numLocal(currentLearn.number, uiLang)} / ৯৯
          </p>
          <p dir="rtl" lang="ar" className="font-arabic text-5xl sm:text-6xl leading-[1.9] py-2">
            {currentLearn.arabic}
          </p>
          <h3 className="text-xl font-bold">
            {bn ? currentLearn.transliterationBn : currentLearn.transliterationEn}
          </h3>
          {!hideMeaning && (
            <>
              <p className="text-base text-[#d6b36a] font-semibold">
                {bn ? currentLearn.meaningBn : currentLearn.meaningEn}
              </p>
              <p className="text-sm opacity-80 max-w-xl mx-auto leading-relaxed">
                {currentLearn.explanationBn}
              </p>
              <p className="text-xs opacity-60">{currentLearn.reference}</p>
            </>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-3">
            <button
              type="button"
              onClick={() => handleSpeak(currentLearn.arabic)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#101b17] text-[#f0d99a] text-xs font-bold cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              {bn ? 'উচ্চারণ শুনুন' : 'Listen'}
            </button>
            <button
              type="button"
              onClick={() => toggleMemorized(currentLearn.number)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                state.memorized.includes(currentLearn.number)
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                  : 'border-[#d6b36a]/30'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {state.memorized.includes(currentLearn.number)
                ? bn
                  ? 'মুখস্থ হয়েছে'
                  : 'Memorized'
                : bn
                ? 'মুখস্থ চিহ্নিত করুন'
                : 'Mark Memorized'}
            </button>
            <button
              type="button"
              onClick={() => setLearnIndex(Math.floor(Math.random() * names.length))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-current/15 text-xs font-semibold cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              {bn ? 'এলোমেলো' : 'Random'}
            </button>
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-current/10">
            <button
              type="button"
              onClick={() => setLearnIndex((i) => (i - 1 + names.length) % names.length)}
              className="px-4 py-2 rounded-xl border border-current/15 text-xs font-semibold cursor-pointer"
            >
              ← {bn ? 'পূর্ববর্তী' : 'Prev'}
            </button>
            <button
              type="button"
              onClick={() => setLearnIndex((i) => (i + 1) % names.length)}
              className="px-4 py-2 rounded-xl bg-[#d6b36a] text-[#0b4635] text-xs font-bold cursor-pointer"
            >
              {bn ? 'পরবর্তী' : 'Next'} →
            </button>
          </div>
        </section>
      )}

      {/* Quiz Mode */}
      {mode === 'quiz' && currentQuiz && (
        <section className={`rounded-2xl border p-6 space-y-5 ${card}`}>
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#d6b36a]">
              <HelpCircle className="w-4 h-4" />
              {bn ? 'অর্থ নির্ণয় কুইজ' : 'Meaning Quiz'}
            </span>
            <span className="font-semibold">
              {bn ? `স্কোর: ${numLocal(quizScore, uiLang)}` : `Score: ${quizScore}`}
            </span>
          </div>
          <div className="text-center space-y-1">
            <p dir="rtl" lang="ar" className="font-arabic text-5xl leading-[1.9] py-2">{currentQuiz.arabic}</p>
            <p className="text-sm font-bold">
              {bn ? currentQuiz.transliterationBn : currentQuiz.transliterationEn}
            </p>
            <p className="text-xs opacity-70">
              {bn ? 'এই নামের সঠিক অর্থ কোনটি?' : 'Which is the correct meaning?'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {quizOptions.map((opt) => {
              const isCorrect = opt.number === currentQuiz.number;
              const picked = quizPicked === opt.number;
              const cls =
                quizPicked === null
                  ? 'border-current/15 hover:border-[#d6b36a]'
                  : isCorrect
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                  : picked
                  ? 'border-red-500 bg-red-500/15 text-red-500'
                  : 'border-current/10 opacity-50';
              return (
                <button
                  key={opt.number}
                  type="button"
                  disabled={quizPicked !== null}
                  onClick={() => {
                    setQuizPicked(opt.number);
                    if (isCorrect) setQuizScore((s) => s + 1);
                  }}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer ${cls}`}
                >
                  {bn ? opt.meaningBn : opt.meaningEn}
                </button>
              );
            })}
          </div>
          {quizPicked !== null && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setQuizIndex((i) => (i + 7) % names.length);
                  setQuizPicked(null);
                }}
                className="px-5 py-2 rounded-xl bg-[#d6b36a] text-[#0b4635] font-bold text-xs cursor-pointer"
              >
                {bn ? 'পরবর্তী প্রশ্ন →' : 'Next Question →'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className={`w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-2xl ${card}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#d6b36a]">
                {bn ? `নাম নং ${numLocal(selected.number, uiLang)}` : `Name #${selected.number}`}
              </span>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-current/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p dir="rtl" lang="ar" className="font-arabic text-5xl text-center leading-[1.9] py-2">{selected.arabic}</p>
            <div className="text-center space-y-1">
              <h3 className="text-lg font-bold">
                {selected.transliterationBn} · {selected.transliterationEn}
              </h3>
              <p className="text-base font-semibold text-[#d6b36a]">{selected.meaningBn}</p>
              <p className="text-xs opacity-75">{selected.meaningEn}</p>
            </div>
            <p className="text-sm leading-relaxed opacity-85 border-t border-current/10 pt-3">
              {selected.explanationBn}
            </p>
            <p className="text-[11px] opacity-65">
              {bn ? 'সূত্র:' : 'Reference:'} {selected.reference}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleSpeak(selected.arabic)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#101b17] text-[#f0d99a] text-xs font-bold cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                {bn ? 'উচ্চারণ' : 'Audio'}
              </button>
              <button
                type="button"
                onClick={() => toggleMemorized(selected.number)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#d6b36a]/30 text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {state.memorized.includes(selected.number)
                  ? bn
                    ? 'মুখস্থ'
                    : 'Memorized'
                  : bn
                  ? 'মুখস্থ চিহ্নিত'
                  : 'Mark'}
              </button>
              <button
                type="button"
                onClick={() => handleShare(selected)}
                className="p-2 rounded-xl border border-current/15 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
