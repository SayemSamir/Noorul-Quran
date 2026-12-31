import React, { useEffect, useMemo, useState } from 'react';
import { CornerDownRight, Menu, Search, X } from 'lucide-react';
import { loadTafhimDataset, toBnDigits, type TafhimChapter } from '../lib/tafhimData';
import { FullQuranSearchResults } from './FullQuranSearchResults';
import type { SurahSummary, UiLang } from '../types';

interface SurahDirectoryViewProps {
  uiLang: UiLang;
  dark: boolean;
  surahs: SurahSummary[];
  lastReadSurah: SurahSummary | null;
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
  onOpenDrawer: () => void;
}

/**
 * Clean minimalist circular number badge for the 114 Surah directory.
 */
function CleanNumberBadge({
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
  return (
    <div
      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
        active
          ? 'bg-[#d6b36a] border-[#d6b36a] text-[#052e24] shadow-sm'
          : dark
            ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f0d99a]'
            : 'bg-[#f8f6f0] border-black/10 text-[#052e24]'
      }`}
    >
      <span className="text-xs sm:text-[13px] font-bold leading-snug tabular-nums font-bengali">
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
      {/* Emerald Directory Header */}
      <div className="-mx-3 -mt-3 sm:mx-0 sm:mt-0 pt-[env(safe-area-inset-top)] rounded-none sm:rounded-2xl overflow-hidden bg-[#052e24] text-[#f5f2ea] shadow-sm border-b sm:border border-[#d6b36a]/25">
        <div className="px-3.5 sm:px-5 lg:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          {/* Left: Hamburger button on Mobile/Tablet, Resume badge icon spacer on Desktop */}
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label={bn ? 'মেনু খুলুন' : 'Open menu'}
            className="lg:hidden min-w-[40px] min-h-[40px] -ml-1 rounded-xl hover:bg-white/10 text-white flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d99a]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="hidden lg:flex items-center gap-2 shrink-0 text-xs text-[#a8b3aa] font-medium">
            <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-[#d6b36a]/30 text-[#f0d99a] font-bold">
              {bn ? '১১৪ সূরা' : '114 Surahs'}
            </span>
          </div>

          {/* Centered Title & Subtitle */}
          <div className="text-center min-w-0 flex-1">
            <h1 className={`text-lg sm:text-2xl font-bold text-[#f0d99a] leading-[1.35] truncate font-bengali ${bn ? '' : 'tracking-wide'}`}>
              {bn ? 'তাফহীমুল কুরআন' : 'Tafhimul Quran'}
            </h1>
            <p className="text-[11px] sm:text-xs text-[#a8b3aa] truncate font-bengali mt-0.5">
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
                searchOpen ? 'bg-[#d6b36a] text-[#052e24]' : 'hover:bg-white/10 text-white'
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
                className="p-2 rounded-xl hover:bg-white/10 text-[#f0d99a] cursor-pointer"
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
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#a8b3aa]" />
              <input
                type="text"
                autoFocus={searchOpen}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  bn
                    ? 'সূরা বা আয়াত খুঁজুন (যেমন: ইয়াসীন, ২:২৫৫, রহমত, mercy, الله)...'
                    : 'Search surahs or any ayah (e.g. 2:255, mercy, রহমত, الله)...'
                }
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-[#a8b3aa] focus:outline-none focus:border-[#d6b36a]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#a8b3aa] hover:text-white cursor-pointer"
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
                      ? 'bg-[#d6b36a] text-[#0b4635]'
                      : 'bg-white/10 text-[#f5f2ea]/85 hover:bg-white/15'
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

      {/* Full-Quran 6,236-Ayah Search Results */}
      {query.trim().length > 0 && (
        <FullQuranSearchResults
          query={query}
          uiLang={uiLang}
          dark={dark}
          surahs={surahs}
          onSelectHit={(surah, ayahNumber) => onOpenSurah(surah, ayahNumber)}
        />
      )}

      {/* Desktop/Tablet Subtle Filter & Resume Bar */}
      {lastReadSurah && (
        <div className="hidden md:flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 bg-gradient-to-r from-[#052e24]/95 to-[#123d2e]/90 text-[#f5f2ea] border-[#d6b36a]/25 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <CleanNumberBadge number={lastReadSurah.number} bn={bn} dark={true} active={true} />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-[#f0d99a] font-semibold">
                {bn ? 'সর্বশেষ পঠিত সূরা' : 'Continue Reading'}
              </p>
              <p className="text-sm sm:text-base font-bold truncate font-bengali">
                {bn
                  ? chaptersMap.get(lastReadSurah.number)?.n ?? lastReadSurah.englishName
                  : lastReadSurah.englishName}
                <span dir="rtl" lang="ar" className="font-arabic font-normal text-[#f0d99a] ml-2.5 text-base">
                  {lastReadSurah.name.replace('سُورَةُ ', '')}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenSurah(lastReadSurah)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-xs font-bold cursor-pointer shrink-0 transition"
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3 lg:gap-4">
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
                    ? 'bg-[#101b17] border-[#d6b36a]/60 text-[#f5f2ea]'
                    : 'bg-[#080f0d] border-white/8 text-[#f5f2ea] hover:border-[#d6b36a]/40 hover:bg-[#101b17]'
                  : isLast
                    ? 'bg-[#f8f6f0] border-[#d6b36a] text-[#052e24]'
                    : 'bg-white border-black/8 text-[#052e24] hover:border-[#d6b36a]/60 hover:bg-[#f8f6f0]'
              }`}
            >
              {/* Left: Clean circular number badge + Surah Name */}
              <div className="flex items-center gap-3.5 min-w-0">
                <CleanNumberBadge number={s.number} bn={bn} dark={dark} active={isLast} />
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
                  dir="rtl"
                  lang="ar"
                  className={`hidden md:block font-arabic text-base leading-[1.85] mb-1 ${
                    dark ? 'text-[#f0d99a]' : 'text-[#0b4635]'
                  }`}
                >
                  {s.name.replace('سُورَةُ ', '')}
                </span>
                <span
                  className={`text-xs font-medium whitespace-nowrap font-bengali ${
                    dark ? 'text-[#a8b3aa]' : 'text-[#052e24]/65'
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
            dark ? 'bg-[#101b17] border-[#d6b36a]/20' : 'bg-white border-[#e5dfd1]'
          }`}
        >
          {bn ? 'কোনো সূরা খুঁজে পাওয়া যায়নি।' : 'No matching surahs found.'}
        </div>
      )}
    </div>
  );
}
