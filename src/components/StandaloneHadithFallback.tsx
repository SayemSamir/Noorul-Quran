import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { fetchHadithSection, HADITH_BOOKS } from '../lib/quranApi';
import type { HadithBook, HadithEntry, UiLang } from '../types';

interface StandaloneHadithFallbackProps {
  uiLang: UiLang;
  dark: boolean;
  onRetryBackend: () => void;
}

export function StandaloneHadithFallback({
  uiLang,
  dark,
  onRetryBackend,
}: StandaloneHadithFallbackProps) {
  const bn = uiLang === 'bn';
  const [selectedBook, setSelectedBook] = useState<HadithBook>(HADITH_BOOKS[0]);
  const [section, setSection] = useState(1);
  const [langMode, setLangMode] = useState<'bn' | 'en' | 'ar'>(bn ? 'bn' : 'en');
  const [entries, setEntries] = useState<HadithEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchHadithSection(selectedBook, section, langMode)
      .then((list) => {
        if (!active) return;
        setEntries(list);
      })
      .catch(() => {
        if (!active) return;
        setEntries([]);
        setError(
          bn
            ? 'এই অধ্যায়টি লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'
            : 'Could not load this chapter. Please check your internet connection and retry.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBook, section, langMode, bn]);

  const cardClass = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  return (
    <div className="space-y-4 font-bengali">
      <div
        className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm ${
          dark
            ? 'bg-[#101b17] border-[#d6b36a]/25 text-[#f5f2ea]'
            : 'bg-[#ffffff] border-[#052e24]/12 text-[#052e24]'
        }`}
      >
        <p className="opacity-85">
          {bn
            ? 'সরাসরি অনলাইন সিডিএন মোডে ৬টি মূল হাদিস গ্রন্থ দেখানো হচ্ছে।'
            : 'Viewing the 6 major Hadith collections in direct online mode.'}
        </p>
        <button
          type="button"
          onClick={onRetryBackend}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] font-semibold cursor-pointer transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{bn ? 'পুনরায় সংযোগ' : 'Retry Server'}</span>
        </button>
      </div>

      {/* Book selector */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
        {HADITH_BOOKS.map((book) => {
          const active = book.id === selectedBook.id;
          return (
            <button
              key={book.id}
              type="button"
              onClick={() => {
                setSelectedBook(book);
                setSection(1);
              }}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/60'
                  : dark
                    ? 'bg-[#080f0d] text-[#a8b3aa] border-white/10 hover:border-[#d6b36a]/35'
                    : 'bg-[#ffffff] text-[#052e24] border-[#052e24]/12 hover:border-[#d6b36a]/60'
              }`}
            >
              {bn ? book.nameBn : book.nameEn}
            </button>
          );
        })}
      </div>

      {/* Section & language bar */}
      <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${cardClass}`}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={section <= 1}
            onClick={() => setSection((s) => Math.max(1, s - 1))}
            aria-label={bn ? 'আগের অধ্যায়' : 'Previous chapter'}
            className="w-11 h-11 rounded-xl border border-current/15 disabled:opacity-35 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs sm:text-sm font-semibold tabular-nums">
            {bn
              ? `অধ্যায় ${section} / ${selectedBook.maxSections}`
              : `Chapter ${section} / ${selectedBook.maxSections}`}
          </span>
          <button
            type="button"
            disabled={section >= selectedBook.maxSections}
            onClick={() => setSection((s) => Math.min(selectedBook.maxSections, s + 1))}
            aria-label={bn ? 'পরবর্তী অধ্যায়' : 'Next chapter'}
            className="w-11 h-11 rounded-xl border border-current/15 disabled:opacity-35 flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {(['bn', 'en', 'ar'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLangMode(code)}
              className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold cursor-pointer transition ${
                langMode === code
                  ? 'bg-[#d6b36a] text-[#052e24]'
                  : 'border border-current/15 opacity-75 hover:opacity-100'
              }`}
            >
              {code === 'bn' ? 'বাংলা' : code === 'en' ? 'English' : 'العربية'}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className={`rounded-2xl border p-12 flex flex-col items-center gap-3 ${cardClass}`}>
          <Loader2 className="w-7 h-7 animate-spin text-[#d6b36a]" />
          <p className="text-sm opacity-75">{bn ? 'হাদিস লোড হচ্ছে...' : 'Loading hadiths...'}</p>
        </div>
      ) : error ? (
        <div className={`rounded-2xl border p-8 text-center space-y-3 ${cardClass}`}>
          <p className="text-sm opacity-85">{error}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <article key={entry.hadithnumber} className={`rounded-2xl border p-5 space-y-3 ${cardClass}`}>
              <div className="flex items-center justify-between gap-2 text-xs opacity-70">
                <span className="font-semibold text-[#d6b36a] tabular-nums">
                  {bn ? `${selectedBook.nameBn} · হাদিস ${entry.hadithnumber}` : `${selectedBook.nameEn} · Hadith ${entry.hadithnumber}`}
                </span>
                {entry.grades?.[0]?.grade && <span>{entry.grades[0].grade}</span>}
              </div>

              {langMode !== 'ar' && entry.arabicText && (
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-right text-xl sm:text-2xl leading-[2.2] pb-3 border-b border-current/10 select-text"
                >
                  {entry.arabicText}
                </p>
              )}

              <p
                dir={langMode === 'ar' ? 'rtl' : 'ltr'}
                lang={langMode === 'ar' ? 'ar' : langMode === 'bn' ? 'bn' : 'en'}
                className={
                  langMode === 'ar'
                    ? 'font-arabic text-right text-xl sm:text-2xl leading-[2.15] select-text'
                    : 'font-bengali text-sm sm:text-[15.5px] leading-[1.85] select-text opacity-95'
                }
              >
                {entry.text}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
