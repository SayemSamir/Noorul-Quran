import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Clock, Library, Search, User, X } from 'lucide-react';
import { formatExactCatalogCount } from '../../lib/libraryCatalogStats';
import { LIBRARY_CATEGORIES_25, type LibraryCategoryDef } from '../../lib/libraryTaxonomy';
import { formatBytes } from '../../lib/offlineLibrary';
import type { LibraryBook } from '../../types';

interface LibraryHeroProps {
  bn: boolean;
  dark: boolean;
  totalCatalogBooks: number;
  languagesCount: number;
  offlineCount: number;
  offlineBytes: number;
  searchInput: string;
  searchHistory: string[];
  suggestions: {
    books: LibraryBook[];
    authors: string[];
    categories: LibraryCategoryDef[];
  };
  onSearchInputChange: (val: string) => void;
  onSearchSubmit: (q?: string) => void;
  onClearSearch: () => void;
  onClearHistory: () => void;
  onSelectSuggestionBook: (book: LibraryBook) => void;
  onSelectSuggestionAuthor: (author: string) => void;
  onSelectSuggestionCategory: (catId: string) => void;
  onOpenBookshelf: () => void;
}

export function LibraryHero({
  bn,
  dark,
  totalCatalogBooks,
  languagesCount,
  offlineCount,
  offlineBytes,
  searchInput,
  searchHistory,
  suggestions,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  onClearHistory,
  onSelectSuggestionBook,
  onSelectSuggestionAuthor,
  onSelectSuggestionCategory,
  onOpenBookshelf,
}: LibraryHeroProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const hasSuggestions =
    suggestions.books.length > 0 ||
    suggestions.authors.length > 0 ||
    suggestions.categories.length > 0;
  const showDropdown =
    dropdownOpen && (hasSuggestions || (!searchInput.trim() && searchHistory.length > 0));

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border px-5 py-6 sm:px-8 sm:py-8 ${
        dark
          ? 'bg-gradient-to-br from-[#052e24] via-[#0b4635] to-[#081612] border-[#d6b36a]/30 text-[#f5f2ea]'
          : 'bg-gradient-to-br from-[#052e24] via-[#0b4635] to-[#071c16] border-[#d6b36a]/35 text-[#f8f6f0]'
      }`}
    >
      {/* Subtle Islamic geometric lattice motif (archival ornament, low opacity) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-full w-72 sm:w-96 opacity-[0.07] text-[#d6b36a]"
        viewBox="0 0 240 240"
        fill="none"
      >
        <defs>
          <pattern id="nq-lib-lattice" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M24 0L30.5 17.5L48 24L30.5 30.5L24 48L17.5 30.5L0 24L17.5 17.5Z"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <circle cx="24" cy="24" r="6" stroke="currentColor" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="240" height="240" fill="url(#nq-lib-lattice)" />
      </svg>

      <div className="relative z-10 max-w-5xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[11px] sm:text-xs font-medium tracking-wide text-[#d6b36a] font-bengali">
              {bn
                ? 'নূরুল কুরআন ডিজিটাল আর্কাইভ · কুরআন, তাফসির, হাদিস ও ইসলামী ঐতিহ্য'
                : 'Noorul Quran Digital Archive · Quran, Tafsir, Hadith & Classical Heritage'}
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-[2.2rem] font-bold tracking-tight text-[#f8f6f0] font-bengali [text-wrap:balance] flex items-center gap-2.5">
              <Library className="w-7 h-7 text-[#d6b36a] shrink-0" />
              <span>{bn ? 'ইসলামিক জ্ঞানের গ্রন্থাগার' : 'Library of Islamic Knowledge'}</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#dce3dc] font-bengali leading-relaxed">
              {bn
                ? `প্রামাণিক তাফসির, সিহাহ সিত্তাহ হাদিস, সীরাত, ফিকহ, দোয়া ও গবেষণাধর্মী ${formatExactCatalogCount(true, totalCatalogBooks)}টি ইসলামী গ্রন্থ অনলাইনে পড়ুন, বুকশেলফে সংরক্ষণ করুন এবং যাচাইকৃত PDF সংগ্রহ করুন।`
                : `Explore ${formatExactCatalogCount(false, totalCatalogBooks)} verified Quran, Tafsir, Hadith, Seerat, Fiqh, Dua, and scholarly Islamic works—read online page by page, organize your personal bookshelf, or save verified PDFs.`}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenBookshelf}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-[#d6b36a]/35 text-xs font-semibold text-[#f8f6f0] whitespace-nowrap cursor-pointer transition"
            >
              <BookOpen className="w-4 h-4 text-[#f0d99a]" />
              <span>
                {bn
                  ? `আমার বুকশেলফ (${offlineCount} অফলাইন${offlineBytes > 0 ? ` · ${formatBytes(offlineBytes)}` : ''})`
                  : `My Bookshelf (${offlineCount} offline${offlineBytes > 0 ? ` · ${formatBytes(offlineBytes)}` : ''})`}
              </span>
            </button>
          </div>
        </div>

        {/* Clean Unboxed KPI Bar with Tabular Numerals */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t border-[#d6b36a]/20 text-xs sm:text-sm text-[#e8ece8]">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base sm:text-lg font-bold text-[#f0d99a] tabular-nums">
              {formatExactCatalogCount(bn, totalCatalogBooks)}
            </span>
            <span className="text-xs text-[#c5d1c7] font-bengali">
              {bn ? 'যাচাইকৃত বই' : 'Verified Books'}
            </span>
          </div>
          <span aria-hidden="true" className="text-[#d6b36a]/45">
            |
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base sm:text-lg font-bold text-[#f0d99a] tabular-nums">
              {LIBRARY_CATEGORIES_25.length}
            </span>
            <span className="text-xs text-[#c5d1c7] font-bengali">
              {bn ? 'মূল বিষয় ও বিভাগ' : 'Primary Categories'}
            </span>
          </div>
          <span aria-hidden="true" className="text-[#d6b36a]/45">
            |
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base sm:text-lg font-bold text-[#f0d99a] tabular-nums">
              {Math.max(4, languagesCount)}
            </span>
            <span className="text-xs text-[#c5d1c7] font-bengali">
              {bn ? 'ভাষা (বাংলা, ইংরেজি, আরবি ও উর্দু)' : 'Languages (BN, EN, AR & UR)'}
            </span>
          </div>
        </div>

        {/* Smart Global Book Search with Live Suggestions & History */}
        <div ref={boxRef} className="relative">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setDropdownOpen(false);
              onSearchSubmit();
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#b8c4bb]" />
              <input
                type="search"
                value={searchInput}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  onSearchInputChange(e.target.value);
                  setDropdownOpen(true);
                }}
                aria-label={bn ? 'বই, লেখক, প্রকাশক বা বিষয় খুঁজুন' : 'Search books, authors, or topics'}
                placeholder={
                  bn
                    ? 'বইয়ের নাম, আরবি/ইংরেজি শিরোনাম, লেখক, প্রকাশক বা বিষয় লিখুন...'
                    : 'Search Bengali, Arabic, English titles, author, publisher, or subject...'
                }
                className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-xl bg-white/12 border border-[#d6b36a]/30 text-sm text-white placeholder:text-[#b8c4bb] focus:outline-none focus:border-[#f0d99a] font-bengali"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    onClearSearch();
                    setDropdownOpen(false);
                  }}
                  aria-label={bn ? 'অনুসন্ধান মুছুন' : 'Clear search'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#c5d1c7] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] font-bold text-sm whitespace-nowrap cursor-pointer shrink-0 transition"
            >
              {bn ? 'অনুসন্ধান' : 'Search'}
            </button>
          </form>

          {showDropdown && (
            <div
              className={`absolute left-0 right-0 mt-1.5 rounded-xl border shadow-2xl overflow-hidden z-40 max-h-96 overflow-y-auto ${
                dark
                  ? 'bg-[#0e1915] border-[#d6b36a]/35 text-[#f5f2ea]'
                  : 'bg-[#ffffff] border-[#052e24]/15 text-[#052e24]'
              }`}
            >
              {!searchInput.trim() && searchHistory.length > 0 && (
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] opacity-70">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#d6b36a]" />
                      {bn ? 'সাম্প্রতিক অনুসন্ধান' : 'Recent Searches'}
                    </span>
                    <button
                      type="button"
                      onClick={onClearHistory}
                      className="hover:underline cursor-pointer"
                    >
                      {bn ? 'সব মুছুন' : 'Clear'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {searchHistory.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          onSearchInputChange(item);
                          onSearchSubmit(item);
                          setDropdownOpen(false);
                        }}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition ${
                          dark
                            ? 'bg-white/8 hover:bg-white/15 text-[#f5f2ea]'
                            : 'bg-[#f8f6f0] hover:bg-[#ebe5d8] text-[#052e24]'
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchInput.trim().length >= 2 && suggestions.categories.length > 0 && (
                <div className="p-2.5 border-b border-current/10 space-y-1">
                  <p className="px-2 text-[10px] font-semibold opacity-65">
                    {bn ? 'সম্পর্কিত বিষয়' : 'Matching Categories'}
                  </p>
                  {suggestions.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onSelectSuggestionCategory(cat.id);
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg text-xs hover:bg-[#d6b36a]/15 flex items-center justify-between cursor-pointer"
                    >
                      <span className="font-semibold font-bengali">
                        {bn ? cat.labelBn : cat.labelEn}
                      </span>
                      <span className="text-[11px] opacity-65">
                        {bn ? 'বিভাগ দেখুন' : 'Browse'}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {searchInput.trim().length >= 2 && suggestions.authors.length > 0 && (
                <div className="p-2.5 border-b border-current/10 space-y-1">
                  <p className="px-2 text-[10px] font-semibold opacity-65">
                    {bn ? 'লেখক / অনুবাদক' : 'Authors'}
                  </p>
                  {suggestions.authors.map((auth) => (
                    <button
                      key={auth}
                      type="button"
                      onClick={() => {
                        onSelectSuggestionAuthor(auth);
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-[#d6b36a]/15 flex items-center gap-2 cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5 text-[#d6b36a] shrink-0" />
                      <span className="truncate font-bengali">{auth}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchInput.trim().length >= 2 && suggestions.books.length > 0 && (
                <div className="p-2.5 space-y-1">
                  <p className="px-2 text-[10px] font-semibold opacity-65">
                    {bn ? 'বইয়ের পরামর্শ' : 'Suggested Books'}
                  </p>
                  {suggestions.books.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        onSelectSuggestionBook(b);
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg text-xs hover:bg-[#d6b36a]/15 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate font-bengali">{b.title}</p>
                        {(b.author || b.language) && (
                          <p className="text-[11px] opacity-65 truncate font-bengali">
                            {[b.author, b.language].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] text-[#d6b36a] font-semibold shrink-0">
                        {bn ? 'বিস্তারিত' : 'View'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
