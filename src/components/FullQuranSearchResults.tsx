import React, { useEffect, useState } from 'react';
import { BookOpen, Globe, HardDrive, Loader2, Search } from 'lucide-react';
import {
  formatVerseRef,
  searchFullQuran,
  type QuranSearchHit,
  type QuranSearchResponse,
  type SearchLangScope,
} from '../lib/quranSearch';
import { toBnDigits } from '../lib/quranMeta';
import type { SurahSummary, UiLang } from '../types';

interface FullQuranSearchResultsProps {
  query: string;
  uiLang: UiLang;
  dark?: boolean;
  surahs: SurahSummary[];
  compact?: boolean;
  onSelectHit: (surah: SurahSummary, ayahNumber: number) => void;
}

export function FullQuranSearchResults({
  query,
  uiLang,
  dark = false,
  surahs,
  compact = false,
  onSelectHit,
}: FullQuranSearchResultsProps) {
  const bn = uiLang === 'bn';
  const [scope, setScope] = useState<SearchLangScope>('all');
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<QuranSearchResponse | null>(null);

  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < 2 && !/^\d+$/.test(trimmed)) {
      setRes(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const ctrl = new AbortController();
    setLoading(true);

    const timer = window.setTimeout(() => {
      searchFullQuran({
        query: trimmed,
        surahs,
        scope,
        limit: compact ? 15 : 60,
        signal: ctrl.signal,
      })
        .then((out) => {
          if (!cancelled) setRes(out);
        })
        .catch(() => {
          if (!cancelled) {
            setRes({
              hits: [],
              totalMatches: 0,
              offlineSurahsCached: 0,
              usedOnlineFallback: false,
              englishCoverageLimited: false,
            });
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [trimmed, surahs, scope, compact]);

  if (trimmed.length < 2 && !/^\d+$/.test(trimmed)) return null;

  const handleOpenHit = (hit: QuranSearchHit) => {
    const target = surahs.find((s) => s.number === hit.surahNumber);
    if (target) {
      onSelectHit(target, hit.ayahNumber);
    }
  };

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 ${
        dark
          ? 'bg-[#08120f] border-[#d6b36a]/25 text-[#f5f2ea]'
          : 'bg-[var(--nq-surface)] border-[var(--nq-border)] text-[var(--nq-text)]'
      }`}
    >
      {/* Header + Language Scope Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--nq-border)]/70">
        <div className="flex items-center gap-2 text-xs font-bold font-bengali text-[var(--nq-brand)]">
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span>
            {bn ? 'পূর্ণ কুরআন (৬,২৩৬ আয়াত) অনুসন্ধান' : 'Full-Quran Verse Search (6,236 Ayahs)'}
          </span>
          {res && !loading && (
            <span className="text-[11px] font-medium text-[var(--nq-muted)] tabular-nums">
              · {bn ? `${toBnDigits(res.totalMatches)}টি ফলাফল` : `${res.totalMatches} matches`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 p-0.5 rounded-xl bg-[var(--nq-sand)] text-[11px] font-semibold font-bengali">
          {(
            [
              { id: 'all', bn: 'সব ভাষা', en: 'All' },
              { id: 'bn', bn: 'বাংলা', en: 'Bangla' },
              { id: 'en', bn: 'English', en: 'English' },
              { id: 'ar', bn: 'عربي', en: 'Arabic' },
            ] as Array<{ id: SearchLangScope; bn: string; en: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setScope(opt.id)}
              className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                scope === opt.id
                  ? 'bg-[var(--nq-surface)] text-[var(--nq-brand)] font-bold shadow-xs'
                  : 'text-[var(--nq-text-secondary)] hover:text-[var(--nq-text)]'
              }`}
            >
              {bn ? opt.bn : opt.en}
            </button>
          ))}
        </div>
      </div>

      {/* Coverage Hint (honest English offline scope note when uncached + offline) */}
      {res && !loading && res.englishCoverageLimited && (
        <p className="text-[11px] font-bengali text-[var(--nq-muted)] flex items-center gap-1.5">
          <HardDrive className="w-3.5 h-3.5 shrink-0 text-[var(--nq-brand)]" />
          <span>
            {bn
              ? `ইংরেজি অনুসন্ধান অফলাইনে সংরক্ষিত ${toBnDigits(res.offlineSurahsCached)}টি সূরায় চলেছে। সব ১১৪ সূরায় অফলাইন ইংরেজি খুঁজতে অফলাইন সেন্টার থেকে কুরআন প্যাক সেভ করুন।`
              : `Offline English search scanned ${res.offlineSurahsCached}/114 cached surahs. Download the Quran pack in Offline Center for full offline English search.`}
          </span>
        </p>
      )}

      {res && !loading && res.usedOnlineFallback && (
        <p className="text-[11px] font-bengali text-[var(--nq-muted)] flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 shrink-0 text-[var(--nq-brand)]" />
          <span>
            {bn
              ? 'আরবি ও বাংলা অফলাইন ইনডেক্সের সাথে অনলাইন ইংরেজি অনুবাদ যুক্ত হয়েছে।'
              : 'Combined offline Arabic/Bangla index with live English results.'}
          </span>
        </p>
      )}

      {/* Results List */}
      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs font-bengali text-[var(--nq-muted)]">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--nq-brand)]" />
          <span>{bn ? 'আয়াত খোঁজা হচ্ছে...' : 'Searching across 6,236 ayahs...'}</span>
        </div>
      ) : res && res.hits.length > 0 ? (
        <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
          {res.hits.map((hit) => {
            const ref = formatVerseRef(hit.surahNumber, hit.ayahNumber, bn);
            const title = bn
              ? `${hit.surahNameBn} · আয়াত ${ref}`
              : `${hit.surahNameEn} · Ayah ${ref}`;

            return (
              <button
                key={`${hit.surahNumber}:${hit.ayahNumber}`}
                type="button"
                onClick={() => handleOpenHit(hit)}
                className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                  dark
                    ? 'bg-[#101b17] border-white/10 hover:border-[#d6b36a]/50'
                    : 'bg-[var(--nq-sand)]/55 border-[var(--nq-border)]/75 hover:bg-[var(--nq-sand)] hover:border-[var(--nq-brand)]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold font-bengali text-[var(--nq-brand)]">
                    {title}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold font-bengali text-[var(--nq-muted)] shrink-0">
                    <BookOpen className="w-3 h-3" />
                    <span>{bn ? 'পড়ুন' : 'Open'}</span>
                  </span>
                </div>

                {hit.arabic && (
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-lg leading-[2] text-right line-clamp-2 text-[var(--nq-text)]"
                  >
                    {hit.arabic}
                  </p>
                )}

                {hit.bangla && (scope === 'all' || scope === 'bn' || hit.matchedField === 'bangla' || hit.matchedField === 'ref') && (
                  <p className="text-xs sm:text-[13px] leading-relaxed font-bengali text-[var(--nq-text-secondary)] line-clamp-2">
                    {hit.bangla}
                  </p>
                )}

                {hit.english && (scope === 'en' || hit.matchedField === 'english' || (scope === 'all' && !hit.bangla)) && (
                  <p className="text-xs leading-relaxed text-[var(--nq-muted)] line-clamp-2">
                    {hit.english}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      ) : res ? (
        <p className="py-4 text-center text-xs font-bengali text-[var(--nq-muted)]">
          {bn
            ? 'এই শব্দে কোনো আয়াত পাওয়া যায়নি। সূরা:আয়াত (যেমন ২:২৫৫) বা অন্য শব্দ দিয়ে চেষ্টা করুন।'
            : 'No matching ayahs found. Try another keyword or a reference like 2:255.'}
        </p>
      ) : null}
    </div>
  );
}
