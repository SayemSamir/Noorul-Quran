import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  HandHeart,
  MoreVertical,
  Search,
  Share2,
  X,
} from 'lucide-react';
import {
  QURANIC_DUAS,
  QURANIC_DUA_CATEGORIES,
  type QuranicDuaCategory,
  type QuranicDuaItem,
} from '../lib/quranicDuasData';
import { getSurahBnName, toBnDigits } from '../lib/quranMeta';
import type { SurahSummary, UiLang } from '../types';

interface QuranicDuasViewProps {
  uiLang: UiLang;
  surahs: SurahSummary[];
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
  onOpenHisnulDuas: () => void;
  onBack: () => void;
}

export function QuranicDuasView({
  uiLang,
  surahs,
  onOpenSurah,
  onOpenHisnulDuas,
  onBack,
}: QuranicDuasViewProps) {
  const bn = uiLang === 'bn';
  const [selectedCategory, setSelectedCategory] = useState<QuranicDuaCategory | null>(null);
  const [selectedDua, setSelectedDua] = useState<QuranicDuaItem | null>(null);
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const filteredDuas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return QURANIC_DUAS.filter((d) => {
      if (selectedCategory && d.category !== selectedCategory.id) return false;
      if (!q) return true;
      return (
        d.titleBn.toLowerCase().includes(q) ||
        d.titleEn.toLowerCase().includes(q) ||
        d.bn.toLowerCase().includes(q) ||
        d.en.toLowerCase().includes(q) ||
        d.arabic.includes(q)
      );
    });
  }, [selectedCategory, query]);

  const categoryDuas = useMemo(
    () =>
      selectedDua
        ? QURANIC_DUAS.filter((d) => d.category === selectedDua.category)
        : filteredDuas,
    [selectedDua, filteredDuas]
  );

  const handleCopy = async (d: QuranicDuaItem) => {
    const sName = bn ? getSurahBnName(d.surah) : `Surah ${d.surah}`;
    const title = bn ? d.titleBn : d.titleEn;
    const footer = bn ? 'নূরুল কুরআন' : 'Noorul Quran';
    const text = `${title}\n\n${d.arabic}\n\n${bn ? d.bn : d.en}\n(${sName} ${d.surah}:${d.ayah})\n\n${footer}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(d.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleShare = async (d: QuranicDuaItem) => {
    const sName = bn ? getSurahBnName(d.surah) : `Surah ${d.surah}`;
    const title = bn ? d.titleBn : d.titleEn;
    const text = `${title}\n\n${d.arabic}\n\n${bn ? d.bn : d.en}\n(${sName} ${d.surah}:${d.ayah})`;
    try {
      if (navigator.share) await navigator.share({ text });
      else await handleCopy(d);
    } catch {
      // cancelled
    }
  };

  /* Level 3: Individual Dua Reader Screen */
  if (selectedDua) {
    const targetSurah = surahs.find((s) => s.number === selectedDua.surah);
    const catMeta = QURANIC_DUA_CATEGORIES.find((c) => c.id === selectedDua.category);
    const currentIdx = categoryDuas.findIndex((x) => x.id === selectedDua.id);
    const prevDua = currentIdx > 0 ? categoryDuas[currentIdx - 1] : null;
    const nextDua =
      currentIdx >= 0 && currentIdx < categoryDuas.length - 1 ? categoryDuas[currentIdx + 1] : null;

    return (
      <div className="max-w-2xl mx-auto pb-12 space-y-5">
        {/* Sticky Minimal Header */}
        <div className="sticky top-0 z-10 -mx-3 px-3 py-3 md:mx-0 md:px-0 bg-[var(--nq-bg)] flex items-center justify-between gap-2 border-b border-[var(--nq-border)]/70">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedDua(null)}
              aria-label={bn ? 'ফিরে যান' : 'Back'}
              className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold font-bengali text-[var(--nq-text)] truncate">
              {bn ? catMeta?.titleBn : catMeta?.titleEn}
            </h1>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopy(selectedDua)}
              aria-label={bn ? 'কপি করুন' : 'Copy'}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
            >
              {copiedId === selectedDua.id ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleShare(selectedDua)}
              aria-label={bn ? 'শেয়ার করুন' : 'Share'}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Banner Pill */}
        <div className="rounded-2xl bg-[var(--nq-sand)] px-4 py-3.5 text-center border border-[var(--nq-border)]/70">
          <p className="text-[15px] font-bold font-bengali text-[var(--nq-brand)]">
            {bn ? selectedDua.titleBn : selectedDua.titleEn}
          </p>
        </div>

        {/* Dua Card */}
        <article className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-5 sm:p-7 space-y-5 shadow-xs">
          <div className="flex items-center justify-between">
            {/* Ornamental Octagon Index */}
            <div className="relative w-10 h-10 flex items-center justify-center">
              <svg viewBox="0 0 40 40" className="w-10 h-10 text-[var(--nq-brand)]/20 fill-current">
                <polygon points="20,2 33,7 38,20 33,33 20,38 7,33 2,20 7,7" />
              </svg>
              <span className="absolute text-xs font-bold font-bengali tabular-nums text-[var(--nq-brand)]">
                {bn ? toBnDigits(currentIdx + 1) : currentIdx + 1}
              </span>
            </div>

            <button
              type="button"
              onClick={() => targetSurah && onOpenSurah(targetSurah, selectedDua.ayah)}
              className="inline-flex items-center gap-1.5 text-xs font-bold font-bengali text-[var(--nq-brand)] hover:underline cursor-pointer"
            >
              <span>
                {bn
                  ? `সূরা ${getSurahBnName(selectedDua.surah)} · ${toBnDigits(selectedDua.surah)}:${toBnDigits(selectedDua.ayah)}`
                  : `${targetSurah?.englishName ?? `Surah ${selectedDua.surah}`} ${selectedDua.surah}:${selectedDua.ayah}`}
              </span>
              <MoreVertical className="w-4 h-4 opacity-60" />
            </button>
          </div>

          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-2xl sm:text-3xl leading-[2.3] text-right text-[var(--nq-text)] pt-1"
          >
            {selectedDua.arabic}
          </p>

          <div className="border-t border-[var(--nq-border)]/70 pt-4 space-y-3 font-bengali">
            <p className="text-[15.5px] sm:text-base leading-[1.85] text-[var(--nq-text)]">
              {bn ? selectedDua.bn : selectedDua.en}
            </p>
            {bn && (
              <p className="text-xs leading-relaxed text-[var(--nq-muted)]">
                {selectedDua.en}
              </p>
            )}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--nq-border)]/60">
            <div className="text-xs font-bengali">
              <p className="font-bold text-[var(--nq-brand)]">
                {bn ? 'রেফারেন্স' : 'Reference'}
              </p>
              <button
                type="button"
                onClick={() => targetSurah && onOpenSurah(targetSurah, selectedDua.ayah)}
                className="text-[var(--nq-text-secondary)] hover:text-[var(--nq-brand)] underline underline-offset-2 cursor-pointer mt-0.5"
              >
                {bn
                  ? `সূরা ${getSurahBnName(selectedDua.surah)} (${toBnDigits(selectedDua.surah)}:${toBnDigits(selectedDua.ayah)})`
                  : `${targetSurah?.englishName ?? `Surah ${selectedDua.surah}`} (${selectedDua.surah}:${selectedDua.ayah})`}
              </button>
            </div>

            <button
              type="button"
              onClick={() => targetSurah && onOpenSurah(targetSurah, selectedDua.ayah)}
              className="min-h-[40px] px-4 rounded-xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-xs font-bold font-bengali inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{bn ? 'কুরআনে পড়ুন' : 'Read in Quran'}</span>
            </button>
          </div>
        </article>

        {/* Prev / Next Dua Footer Navigation */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!prevDua}
            onClick={() => prevDua && setSelectedDua(prevDua)}
            className="min-h-[46px] px-4 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-sm font-bold font-bengali text-[var(--nq-text)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{bn ? 'পূর্ববর্তী দোয়া' : 'Previous'}</span>
          </button>
          <button
            type="button"
            disabled={!nextDua}
            onClick={() => nextDua && setSelectedDua(nextDua)}
            className="min-h-[46px] px-4 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-sm font-bold font-bengali text-[var(--nq-text)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
          >
            <span>{bn ? 'পরবর্তী দোয়া' : 'Next'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  /* Level 2: Searchable Dua List inside Category (or Search across all Duas) */
  if (selectedCategory || query.trim()) {
    return (
      <div className="max-w-2xl mx-auto pb-10 space-y-4">
        <div className="sticky top-0 z-10 -mx-3 px-3 py-3 md:mx-0 md:px-0 bg-[var(--nq-bg)] flex items-center gap-2 border-b border-[var(--nq-border)]/70">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory(null);
              setQuery('');
            }}
            aria-label={bn ? 'ফিরে যান' : 'Back'}
            className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg sm:text-xl font-bold font-bengali text-[var(--nq-text)] truncate">
            {selectedCategory
              ? bn
                ? selectedCategory.titleBn
                : selectedCategory.titleEn
              : bn
              ? 'কুরআনিক দোয়া অনুসন্ধান'
              : 'Search Quranic Duas'}
          </h1>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={bn ? 'দোয়া অনুসন্ধান করুন' : 'Search duas...'}
            className="w-full h-11 pl-11 pr-10 rounded-full bg-[var(--nq-sand)] border border-transparent focus:border-[var(--nq-brand)] text-sm font-bengali outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="divide-y divide-[var(--nq-border)]/70 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)]/80 overflow-hidden">
          {filteredDuas.map((d, idx) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDua(d)}
              className="w-full px-4 py-3.5 hover:bg-[var(--nq-sand)]/60 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[var(--nq-sand)] text-[var(--nq-brand)] text-xs font-bold font-bengali flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  #{bn ? toBnDigits(idx + 1) : idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold font-bengali text-[var(--nq-text)] leading-snug">
                    {bn ? d.titleBn : d.titleEn}
                  </p>
                  <p className="text-xs font-bengali text-[var(--nq-muted)] mt-0.5">
                    {bn
                      ? `সূরা ${getSurahBnName(d.surah)} · ${toBnDigits(d.surah)}:${toBnDigits(d.ayah)}`
                      : `Surah ${d.surah}:${d.ayah}`}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--nq-muted)] shrink-0" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  /* Level 1: Quranic Duas Categories Home */
  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-4">
      <div className="sticky top-0 z-10 -mx-3 px-3 py-3 md:mx-0 md:px-0 bg-[var(--nq-bg)] flex items-center gap-2 border-b border-[var(--nq-border)]/70">
        <button
          type="button"
          onClick={onBack}
          aria-label={bn ? 'ফিরে যান' : 'Back'}
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold font-bengali text-[var(--nq-text)]">
          {bn ? 'কুরআনিক দোয়া' : 'Quranic Duas'}
        </h1>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={bn ? 'দোয়া অনুসন্ধান করুন' : 'Search Quranic Duas...'}
          className="w-full h-11 pl-11 pr-4 rounded-full bg-[var(--nq-sand)] border border-transparent focus:border-[var(--nq-brand)] text-sm font-bengali outline-none"
        />
      </div>

      {/* Category Cards */}
      <div className="space-y-2.5">
        {QURANIC_DUA_CATEGORIES.map((cat) => {
          const count = QURANIC_DUAS.filter((d) => d.category === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className="w-full p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)]/80 hover:bg-[var(--nq-sand)]/65 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
            >
              <div className="min-w-0">
                <p className="text-[15.5px] font-bold font-bengali text-[var(--nq-text)]">
                  {bn ? cat.titleBn : cat.titleEn}
                </p>
                <p className="text-xs font-bengali text-[var(--nq-muted)] mt-0.5">
                  {bn ? `${toBnDigits(count)}টি দোয়া · ${cat.descBn}` : `${count} duas · ${cat.descEn}`}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-[var(--nq-brand)]/70 shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Direct Link to Hisnul Muslim 255 Studio Audio Duas */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onOpenHisnulDuas}
          className="w-full p-4 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)] flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-xl bg-[var(--nq-surface)] text-[var(--nq-brand)] flex items-center justify-center shrink-0">
              <HandHeart className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-bold font-bengali text-[var(--nq-text)]">
                {bn ? 'হিসনুল মুসলিম ও মাসনূন দোয়া (অডিওসহ)' : 'Hisnul Muslim & Daily Adhkar (Audio)'}
              </p>
              <p className="text-xs font-bengali text-[var(--nq-muted)] mt-0.5">
                {bn
                  ? '২৫৫+ হাদীসের দোয়া · ৭ জন প্রখ্যাত কারীর তিলাওয়াত'
                  : '255+ Prophetic Duas with 7 studio reciters'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[var(--nq-brand)] shrink-0" />
        </button>
      </div>
    </div>
  );
}
