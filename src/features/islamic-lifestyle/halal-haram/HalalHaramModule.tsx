import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  Scale,
  Search,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { idbGet, idbSet, KEY_HALAL_FAVS, lsGet, lsSet } from '../shared/storage';

interface HalalHaramModuleProps {
  uiLang: UiLang;
  dark: boolean;
  initialQuery?: string;
  initialTab?: string;
}

type RulingType = 'halal' | 'haram' | 'makruh' | 'contextual';

interface HalalTopic {
  id: string;
  category: string;
  ruling: RulingType;
  arabic?: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  explanationBn: string;
  explanationEn: string;
  quranRef: string;
  hadithRef: string;
  scholarlyRef: string;
  ikhtilafBn: string;
  ikhtilafEn: string;
}

interface HalalDataset {
  disclaimerBn: string;
  disclaimerEn: string;
  categories: Array<{ id: string; bn: string; en: string; ar: string }>;
  topics: HalalTopic[];
}

const RULING_META: Record<RulingType, { bn: string; en: string; cls: string }> = {
  halal: {
    bn: 'হালাল / বৈধ',
    en: 'Halal / Lawful',
    cls: 'text-emerald-700 dark:text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
  },
  haram: {
    bn: 'হারাম / নিষিদ্ধ',
    en: 'Haram / Prohibited',
    cls: 'text-rose-700 dark:text-rose-300 border-rose-500/35 bg-rose-500/10',
  },
  makruh: {
    bn: 'মাকরূহ / পরিহারযোগ্য',
    en: 'Makruh / Discouraged',
    cls: 'text-amber-700 dark:text-amber-300 border-amber-500/35 bg-amber-500/10',
  },
  contextual: {
    bn: 'প্রেক্ষাপটনির্ভর',
    en: 'Contextual / Nuanced',
    cls: 'text-sky-700 dark:text-sky-300 border-sky-500/35 bg-sky-500/10',
  },
};

export function HalalHaramModule({
  uiLang,
  dark,
  initialQuery = '',
  initialTab = 'all',
}: HalalHaramModuleProps) {
  const bn = uiLang === 'bn';
  const [data, setData] = useState<HalalDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(initialTab || 'all');
  const [rulingFilter, setRulingFilter] = useState<'all' | RulingType | 'saved'>('all');
  const [query, setQuery] = useState(initialQuery);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [favs, setFavs] = useState<string[]>(() => lsGet<string[]>(KEY_HALAL_FAVS, []));

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (initialTab) setCategory(initialTab);
  }, [initialTab]);

  useEffect(() => {
    lsSet(KEY_HALAL_FAVS, favs);
  }, [favs]);

  useEffect(() => {
    let active = true;
    (async () => {
      const cached = await idbGet<HalalDataset>('halal_haram_v1');
      if (cached && active) {
        setData(cached);
        setLoading(false);
      }
      try {
        const res = await fetch('/data/islamic-lifestyle/halal-haram/guide.json');
        if (!res.ok) throw new Error('HTTP');
        const json = (await res.json()) as HalalDataset;
        await idbSet('halal_haram_v1', json);
        if (active) setData(json);
      } catch {
        // use cache
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const list = data?.topics ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (rulingFilter === 'saved' && !favs.includes(t.id)) return false;
      if (rulingFilter !== 'all' && rulingFilter !== 'saved' && t.ruling !== rulingFilter) return false;
      if (!q) return true;
      return (
        t.titleBn.toLowerCase().includes(q) ||
        t.titleEn.toLowerCase().includes(q) ||
        (t.arabic ?? '').includes(q) ||
        t.summaryBn.toLowerCase().includes(q) ||
        t.summaryEn.toLowerCase().includes(q) ||
        t.explanationBn.toLowerCase().includes(q) ||
        t.explanationEn.toLowerCase().includes(q) ||
        t.quranRef.toLowerCase().includes(q) ||
        t.hadithRef.toLowerCase().includes(q)
      );
    });
  }, [data, category, rulingFilter, query, favs]);

  const toggleFav = (id: string) => {
    setFavs((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]));
  };

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';
  const muted = dark ? 'text-[#a8b3aa]' : 'text-[#4f5d56]';

  if (loading && !data) {
    return (
      <div className="py-16 flex flex-col items-center gap-3 opacity-75">
        <Loader2 className="w-7 h-7 animate-spin text-[#d6b36a]" />
        <p className="text-sm">{bn ? 'হালাল ও হারাম গাইড লোড হচ্ছে...' : 'Loading Halal & Haram guide...'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 font-bengali">
      {/* Educational Disclaimer */}
      <div className={`rounded-2xl border p-4 text-xs leading-relaxed flex items-start gap-2.5 ${card}`}>
        <Info className="w-4 h-4 text-[#d6b36a] shrink-0 mt-0.5" />
        <p className="opacity-85">{bn ? data?.disclaimerBn : data?.disclaimerEn}</p>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
            category === 'all'
              ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/50'
              : 'border-current/15 opacity-80 hover:opacity-100'
          }`}
        >
          {bn ? 'সকল বিভাগ' : 'All Domains'}
        </button>
        {(data?.categories ?? []).map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              category === cat.id
                ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/50'
                : 'border-current/15 opacity-80 hover:opacity-100'
            }`}
          >
            {bn ? cat.bn : cat.en}
          </button>
        ))}
      </div>

      {/* Search & Ruling Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={bn ? 'বিষয়, আয়াত বা হাদিস খুঁজুন...' : 'Search topics, Quran, or Hadith...'}
            className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none focus:border-[#d6b36a] ${
              dark ? 'bg-[#101b17] border-white/15 text-white' : 'bg-white border-[#052e24]/15'
            }`}
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'all', bn: 'সব বিধান', en: 'All' },
              { id: 'halal', bn: 'হালাল', en: 'Halal' },
              { id: 'haram', bn: 'হারাম', en: 'Haram' },
              { id: 'makruh', bn: 'মাকরূহ', en: 'Makruh' },
              { id: 'contextual', bn: 'প্রেক্ষাপটনির্ভর', en: 'Nuanced' },
              { id: 'saved', bn: `সংরক্ষিত (${favs.length})`, en: `Saved (${favs.length})` },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRulingFilter(r.id)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                rulingFilter === r.id
                  ? 'bg-[#d6b36a] text-[#052e24] border-[#d6b36a]'
                  : 'border-current/15 opacity-80 hover:opacity-100'
              }`}
            >
              {bn ? r.bn : r.en}
            </button>
          ))}
        </div>
      </div>

      {/* Topic Cards */}
      {filtered.length === 0 ? (
        <div className={`rounded-2xl border p-10 text-center space-y-2 ${card}`}>
          <Scale className="w-6 h-6 mx-auto text-[#d6b36a]" />
          <p className="text-sm font-semibold">
            {bn ? 'আপনার অনুসন্ধানের সাথে কোনো বিষয় মেলেনি।' : 'No topics matched your filters.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setRulingFilter('all');
              setQuery('');
            }}
            className="text-xs font-semibold text-[#d6b36a] hover:underline cursor-pointer"
          >
            {bn ? 'সব ফিল্টার মুছুন' : 'Clear all filters'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const meta = RULING_META[t.ruling];
            const isOpen = expandedId === t.id || filtered.length === 1;
            const isSaved = favs.includes(t.id);
            const catObj = data?.categories.find((c) => c.id === t.category);

            return (
              <article key={t.id} className={`rounded-2xl border p-5 space-y-3 ${card}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className={`flex flex-wrap items-center gap-2 text-xs ${muted}`}>
                      <span>{catObj ? (bn ? catObj.bn : catObj.en) : t.category}</span>
                      <span>·</span>
                      <span className={`font-semibold px-2 py-0.5 rounded border text-[11px] ${meta.cls}`}>
                        {bn ? meta.bn : meta.en}
                      </span>
                      {t.arabic && (
                        <>
                          <span>·</span>
                          <span dir="rtl" lang="ar" className="font-arabic text-sm text-[#d6b36a]">
                            {t.arabic}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold leading-snug">{bn ? t.titleBn : t.titleEn}</h3>
                    <p className={`text-xs sm:text-sm ${muted}`}>{bn ? t.summaryBn : t.summaryEn}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFav(t.id)}
                      aria-label={bn ? 'সংরক্ষণ করুন' : 'Bookmark topic'}
                      className={`p-2 rounded-xl border cursor-pointer ${
                        isSaved
                          ? 'border-[#d6b36a] bg-[#d6b36a]/15 text-[#d6b36a]'
                          : 'border-current/15 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : t.id)}
                      aria-label={isOpen ? 'Collapse' : 'Expand'}
                      className="p-2 rounded-xl border border-current/15 opacity-75 hover:opacity-100 cursor-pointer"
                    >
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="pt-3 border-t border-current/10 space-y-3 text-xs sm:text-sm leading-relaxed">
                    <p className="opacity-90">{bn ? t.explanationBn : t.explanationEn}</p>

                    <div className={`grid grid-cols-1 md:grid-cols-3 gap-3 text-xs rounded-xl border p-3.5 ${dark ? 'bg-[#080f0d] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10'}`}>
                      <div>
                        <p className="font-bold text-[#d6b36a]">{bn ? 'কুরআন রেফারেন্স' : 'Quran Reference'}</p>
                        <p className="mt-0.5 opacity-90">{t.quranRef}</p>
                      </div>
                      <div>
                        <p className="font-bold text-[#d6b36a]">{bn ? 'হাদিস রেফারেন্স' : 'Hadith Reference'}</p>
                        <p className="mt-0.5 opacity-90">{t.hadithRef}</p>
                      </div>
                      <div>
                        <p className="font-bold text-[#d6b36a]">{bn ? 'ফিকহি গ্রন্থসূত্র' : 'Scholarly Source'}</p>
                        <p className="mt-0.5 opacity-90">{t.scholarlyRef}</p>
                      </div>
                    </div>

                    <p className={`text-xs ${muted}`}>
                      <strong className="text-[#d6b36a]">
                        {bn ? 'মতভেদ ও সূক্ষ্ম ব্যাখ্যা: ' : 'Scholarly Differences & Nuance: '}
                      </strong>
                      {bn ? t.ikhtilafBn : t.ikhtilafEn}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
