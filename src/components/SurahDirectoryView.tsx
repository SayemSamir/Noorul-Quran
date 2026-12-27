import React, { useEffect, useMemo, useState } from 'react';
import { CornerDownRight, Menu, Search, X } from 'lucide-react';
import { loadTafhimDataset, toBnDigits, type TafhimChapter } from '../lib/tafhimData';
import type { SurahSummary, UiLang } from '../types';

interface SurahDirectoryViewProps {
  uiLang: UiLang;
  dark: boolean;
  surahs: SurahSummary[];
  lastReadSurah: SurahSummary | null;
  onOpenSurah: (surah: SurahSummary) => void;
  onOpenDrawer: () => void;
}

/**
 * 8-pointed Islamic star emblem (Rub al-Hizb style) matching the user's
 * Surah directory reference screenshot.
 */
function StarNumberBadge({
  number,
  bn,
  dark,
  active,
}: {
  number: number;
  bn: boolean;
  dark: boolean;
  active: boolean;
}) {
  const strokeColor = active ? '#d4af37' : dark ? '#d4af37' : '#c9a227';
  const fillColor = active
    ? dark
      ? 'rgba(212,175,55,0.22)'
      : '#fdf5d8'
    : dark
      ? 'rgba(212,175,55,0.08)'
      : '#fffdf7';

  return (
    <div className="relative w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center shrink-0">
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        {/* Two rotated overlapping squares = classic 8-pointed Islamic star */}
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          rx="2"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="2"
        />
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          rx="2"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="2"
          transform="rotate(45 24 24)"
        />
        {/* Inner crisp circle to keep digits sharp */}
        <circle cx="24" cy="24" r="11.5" fill={fillColor} />
      </svg>
      <span
        className={`relative z-10 text-xs sm:text-[13px] font-bold leading-none tabular-nums ${
          dark ? 'text-[#f5df8e]' : 'text-[#3d310a]'
        }`}
      >
        {bn ? toBnDigits(number) : number}
      </span>
    </div>
  );
}

export function SurahDirectoryView({
  uiLang,
  dark,
  surahs,
  lastReadSurah,
  onOpenSurah,
  onOpenDrawer,
}: SurahDirectoryViewProps) {
  const bn = uiLang === 'bn';

  const [chaptersMap, setChaptersMap] = useState<Map<number, TafhimChapter>>(new Map());
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [revelation, setRevelation] = useState<'all' | 'Meccan' | 'Medinan'>('all');

  useEffect(() => {
    let active = true;
    loadTafhimDataset()
      .then((d) => {
        if (!active) return;
        const map = new Map<number, TafhimChapter>();
        for (const ch of d.chapters) {
          map.set(ch.i, ch);
        }
        setChaptersMap(map);
      })
      .catch(() => {
        // Fallback to English names if offline dataset is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surahs.filter((s) => {
      if (revelation !== 'all' && s.revelationType !== revelation) return false;
      if (!q) return true;
      const bnName = chaptersMap.get(s.number)?.n ?? '';
      return (
        String(s.number) === q ||
        toBnDigits(s.number) === q ||
        bnName.toLowerCase().includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(q)
      );
    });
  }, [surahs, query, revelation, chaptersMap]);

  return (
    <div className="space-y-4">
      {/* Emerald Directory Header (mirrors reference screenshot on Mobile/Tablet & scales elegantly on Desktop) */}
      <div className="-mx-3 -mt-3 sm:mx-0 sm:mt-0 rounded-none sm:rounded-2xl overflow-hidden bg-[#0c3c2b] text-[#f8f4ea] shadow-md border-b sm:border border-[#d4af37]/30">
        <div className="px-3.5 sm:px-5 lg:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          {/* Left: Hamburger button on Mobile/Tablet, Resume badge icon spacer on Desktop */}
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open menu"
            className="lg:hidden p-2 -ml-1 rounded-xl hover:bg-white/10 text-white cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="hidden lg:flex items-center gap-2 shrink-0 text-xs text-emerald-100/80 font-medium">
            <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-[#d4af37]/30 text-[#f0d784] font-bold">
              {bn ? '১১৪ সূরা' : '114 Surahs'}
            </span>
          </div>

          {/* Centered Title & Subtitle */}
          <div className="text-center min-w-0 flex-1">
            <h1 className="text-lg sm:text-2xl font-bold text-[#e2be52] tracking-wide leading-tight truncate font-bengali">
              {bn ? 'তাফহীমুল কুরআন' : 'Tafhimul Quran'}
            </h1>
            <p className="text-[11px] sm:text-xs text-emerald-100/85 truncate font-bengali mt-0.5">
              {bn ? 'সাইয়েদ আবুল আ’লা মওদূদী · ১১৪টি সূরা' : 'Complete Directory of 114 Surahs'}
            </p>
          </div>

          {/* Right: Search & Quick Return to Last Read */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search surah"
              className={`p-2 rounded-xl transition cursor-pointer ${
                searchOpen ? 'bg-[#d4af37] text-[#063120]' : 'hover:bg-white/10 text-white'
              }`}
            >
              {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>
            {lastReadSurah && (
              <button
                type="button"
                onClick={() => onOpenSurah(lastReadSurah)}
                title={
                  bn
                    ? `সর্বশেষ পঠিত: ${chaptersMap.get(lastReadSurah.number)?.n ?? lastReadSurah.englishName}`
                    : `Continue: ${lastReadSurah.englishName}`
                }
                className="p-2 rounded-xl hover:bg-white/10 text-[#e2be52] cursor-pointer"
              >
                <CornerDownRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Expandable Search & Revelation Filter Strip */}
        {(searchOpen || query || revelation !== 'all') && (
          <div className="px-3.5 sm:px-5 lg:px-6 pb-3.5 pt-1 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-200/70" />
              <input
                type="text"
                autoFocus={searchOpen}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  bn
                    ? 'সূরার নাম বা নম্বর লিখুন (যেমন: ফাতিহা, ৩৬, Yaseen)...'
                    : 'Search surah name or number...'
                }
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-emerald-100/60 focus:outline-none focus:border-[#d4af37]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-100/70 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs shrink-0">
              {(['all', 'Meccan', 'Medinan'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRevelation(r)}
                  className={`px-3 py-2 rounded-xl font-semibold transition cursor-pointer ${
                    revelation === r
                      ? 'bg-[#d4af37] text-[#063120]'
                      : 'bg-white/10 text-emerald-100/85 hover:bg-white/15'
                  }`}
                >
                  {r === 'all'
                    ? bn
                      ? 'সব'
                      : 'All'
                    : r === 'Meccan'
                      ? bn
                        ? 'মাক্কী'
                        : 'Meccan'
                      : bn
                        ? 'মাদানী'
                        : 'Medinan'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Desktop/Tablet Subtle Filter & Resume Bar */}
      {lastReadSurah && (
        <div className="hidden md:flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 bg-gradient-to-r from-[#063120]/95 to-[#0d4a33]/90 text-[#f8f4ea] border-[#d4af37]/30 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <StarNumberBadge number={lastReadSurah.number} bn={bn} dark={true} active={true} />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-[#f0d784] font-semibold">
                {bn ? 'সর্বশেষ পঠিত সূরা' : 'Continue Reading'}
              </p>
              <p className="text-sm sm:text-base font-bold truncate font-bengali">
                {bn
                  ? chaptersMap.get(lastReadSurah.number)?.n ?? lastReadSurah.englishName
                  : lastReadSurah.englishName}
                <span className="font-arabic font-normal text-[#f0d784] ml-2.5 text-base">
                  {lastReadSurah.name.replace('سُورَةُ ', '')}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenSurah(lastReadSurah)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#d4af37] hover:bg-[#f0d784] text-[#063120] text-xs font-bold cursor-pointer shrink-0 transition"
          >
            {bn ? 'পড়া চালিয়ে যান' : 'Resume'}
            <CornerDownRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Responsive 114 Surah Cards:
          - Mobile (< 768px): Single-column clean vertical stack (exact match to screenshot!)
          - Tablet (768px–1023px): Spacious 2-column grid
          - Desktop (>= 1024px): Refined 3-column website grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 lg:gap-3.5">
        {filtered.map((s) => {
          const isLast = lastReadSurah?.number === s.number;
          const chapter = chaptersMap.get(s.number);
          const bnName = chapter?.n ?? s.englishName;
          const ayahLabel = bn
            ? `${toBnDigits(s.numberOfAyahs)} আয়াত`
            : `${s.numberOfAyahs} ayahs`;

          return (
            <button
              key={s.number}
              type="button"
              onClick={() => onOpenSurah(s)}
              className={`w-full rounded-2xl border px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 text-left transition cursor-pointer shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-md ${
                dark
                  ? isLast
                    ? 'bg-[#103325] border-[#d4af37]/60 text-[#f5efe2]'
                    : 'bg-[#0c261c] border-[#d4af37]/20 text-[#f5efe2] hover:border-[#d4af37]/50 hover:bg-[#103024]'
                  : isLast
                    ? 'bg-[#fffaf0] border-[#c9a227] text-[#142921]'
                    : 'bg-white border-[#e5dfd1] text-[#182922] hover:border-[#c9a227]/70 hover:bg-[#fffdf8]'
              }`}
            >
              {/* Left: Golden 8-pointed star + Surah Name */}
              <div className="flex items-center gap-3.5 min-w-0">
                <StarNumberBadge number={s.number} bn={bn} dark={dark} active={isLast} />
                <div className="min-w-0">
                  <p className="font-bold text-[15px] sm:text-base leading-snug truncate font-bengali">
                    {bn ? bnName : s.englishName}
                  </p>
                  <p className="hidden md:flex items-center gap-1.5 text-[11px] opacity-65 truncate mt-0.5">
                    <span>
                      {s.revelationType === 'Meccan'
                        ? bn
                          ? 'মাক্কী'
                          : 'Meccan'
                        : bn
                          ? 'মাদানী'
                          : 'Medinan'}
                    </span>
                    <span>·</span>
                    <span className="truncate">{bn ? s.englishName : s.englishNameTranslation}</span>
                  </p>
                </div>
              </div>

              {/* Right: Ayah count (plus Arabic calligraphy on tablet/desktop) */}
              <div className="flex flex-col items-end justify-center shrink-0">
                <span
                  className={`hidden md:block font-arabic text-base leading-none mb-1 ${
                    dark ? 'text-[#f0d784]' : 'text-[#0c3c2b]'
                  }`}
                >
                  {s.name.replace('سُورَةُ ', '')}
                </span>
                <span
                  className={`text-xs font-medium whitespace-nowrap font-bengali ${
                    dark ? 'text-emerald-100/65' : 'text-[#6c7571]'
                  }`}
                >
                  {ayahLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div
          className={`rounded-2xl border p-10 text-center text-sm opacity-75 ${
            dark ? 'bg-[#0c261c] border-[#d4af37]/20' : 'bg-white border-[#e5dfd1]'
          }`}
        >
          {bn ? 'কোনো সূরা খুঁজে পাওয়া যায়নি।' : 'No matching surahs found.'}
        </div>
      )}
    </div>
  );
}
