import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Search, X } from 'lucide-react';
import {
  loadTafhimDataset,
  type TafhimChartRange,
  type TafhimDataset,
  type TafhimSubject,
} from '../lib/tafhimData';
import { getSurahBnName, toBnDigits } from '../lib/quranMeta';
import {
  getQuranSubjectTitle,
  getQuranSubjectSortLetter,
  QURAN_SUBJECT_EN,
} from '../lib/quranSubjectsLocalization';
import type { SurahSummary, UiLang } from '../types';

interface SubjectQuranViewProps {
  uiLang: UiLang;
  surahs: SurahSummary[];
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
}

interface GroupedSubject {
  letter: string;
  items: Array<{
    subject: TafhimSubject;
    title: string;
    ayahCount: number;
    ranges: Array<{ surah: number; startAyah: number; endAyah: number }>;
  }>;
}

export function SubjectQuranView({ uiLang, surahs, onOpenSurah }: SubjectQuranViewProps) {
  const bn = uiLang === 'bn';
  const langFont = bn ? 'font-bengali' : 'font-sans';
  const [dataset, setDataset] = useState<TafhimDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<GroupedSubject['items'][number] | null>(null);
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    let active = true;
    loadTafhimDataset()
      .then((d) => {
        if (active) setDataset(d);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const grouped: GroupedSubject[] = useMemo(() => {
    if (!dataset || !Array.isArray(dataset.subjects)) return [];

    // Build fast verseId -> {c, n} lookup from bundled Tafhim verses
    const verseMap = new Map<number, { c: number; n: number }>();
    for (const v of dataset.verses) {
      verseMap.set(v.i, { c: v.c, n: v.n });
    }

    // Group chart ranges by subject number
    const rangeBySubject = new Map<number, TafhimChartRange[]>();
    for (const row of dataset.chart ?? []) {
      const subjectNo = row[1];
      const existing = rangeBySubject.get(subjectNo);
      if (existing) existing.push(row);
      else rangeBySubject.set(subjectNo, [row]);
    }

    const q = query.trim().toLowerCase();
    const map = new Map<string, GroupedSubject['items']>();

    for (const sub of dataset.subjects) {
      if (!sub?.s) continue;
      const title = getQuranSubjectTitle(sub.n, sub.s, uiLang);
      const enTitle = QURAN_SUBJECT_EN[sub.n] ?? '';

      if (q) {
        const matchBn = sub.s.toLowerCase().includes(q);
        const matchEn = enTitle.toLowerCase().includes(q) || title.toLowerCase().includes(q);
        if (!matchBn && !matchEn) continue;
      }

      const rows = rangeBySubject.get(sub.n) ?? [];
      const ranges: Array<{ surah: number; startAyah: number; endAyah: number }> = [];
      let totalAyahs = 0;
      for (const r of rows) {
        const startId = r[2];
        const endId = r[3];
        const sVerse = verseMap.get(startId);
        const eVerse = verseMap.get(endId) ?? sVerse;
        if (sVerse && eVerse) {
          ranges.push({
            surah: sVerse.c,
            startAyah: sVerse.n,
            endAyah: eVerse.c === sVerse.c ? eVerse.n : sVerse.n,
          });
          totalAyahs += Math.max(1, endId - startId + 1);
        }
      }
      if (ranges.length === 0) continue;

      const letter = getQuranSubjectSortLetter(title, uiLang);
      const list = map.get(letter) ?? [];
      list.push({ subject: sub, title, ayahCount: totalAyahs, ranges });
      map.set(letter, list);
    }

    const sortLocale = bn ? 'bn' : 'en';
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0], sortLocale))
      .map(([letter, items]) => ({
        letter,
        items: items.sort((a, b) => a.title.localeCompare(b.title, sortLocale)),
      }));
  }, [dataset, query, uiLang, bn]);

  const letters = useMemo(() => grouped.map((g) => g.letter), [grouped]);

  const scrollToLetter = (letter: string) => {
    setActiveLetter(letter);
    const el = sectionRefs.current[letter];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Detail screen for a chosen topic showing authentic linked Surah:Ayah references
  if (selectedTopic) {
    return (
      <div className={`space-y-4 pb-6 ${langFont}`}>
        <div className="flex items-center gap-2.5 sticky top-0 z-10 -mx-3 px-3 py-2.5 md:mx-0 md:px-0 bg-[var(--nq-bg)] border-b border-[var(--nq-border)]/70">
          <button
            type="button"
            onClick={() => setSelectedTopic(null)}
            aria-label={bn ? 'ফিরে যান' : 'Back'}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold text-[var(--nq-text)] truncate">
              {selectedTopic.title}
            </h1>
            <p className="text-xs text-[var(--nq-muted)]">
              {bn
                ? `${toBnDigits(selectedTopic.ayahCount)} আয়াত · ${toBnDigits(selectedTopic.ranges.length)}টি রেফারেন্স`
                : `${selectedTopic.ayahCount} ayahs · ${selectedTopic.ranges.length} references`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {selectedTopic.ranges.map((r, idx) => {
            const target = surahs.find((s) => s.number === r.surah);
            const name = bn ? getSurahBnName(r.surah, target?.englishName) : target?.englishName ?? `Surah ${r.surah}`;
            const rangeText =
              r.startAyah === r.endAyah
                ? bn
                  ? `আয়াত ${toBnDigits(r.startAyah)}`
                  : `Ayah ${r.startAyah}`
                : bn
                  ? `আয়াত ${toBnDigits(r.startAyah)}–${toBnDigits(r.endAyah)}`
                  : `Ayahs ${r.startAyah}–${r.endAyah}`;
            return (
              <button
                key={`${r.surah}-${r.startAyah}-${idx}`}
                type="button"
                onClick={() => target && onOpenSurah(target, r.startAyah)}
                className="w-full p-4 rounded-2xl bg-[var(--nq-sand)]/70 hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)]/70 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <p className={`text-[15px] font-bold text-[var(--nq-text)] truncate ${langFont}`}>
                    {bn ? toBnDigits(r.surah) : r.surah}. {name}
                  </p>
                  <p className={`text-xs text-[var(--nq-muted)] mt-0.5 ${langFont}`}>{rangeText}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--nq-brand)] shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative pr-6 md:pr-0 space-y-4 pb-6 ${langFont}`}>
      <div className="space-y-3">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--nq-text)]">
          {bn ? 'বিষয়ভিত্তিক কুরআন' : 'Subject-wise Quran'}
        </h1>

        <div className="relative max-w-xl">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={bn ? 'বিষয়ভিত্তিক সার্চ' : 'Search topics...'}
            className="w-full h-11 pl-11 pr-10 rounded-full bg-[var(--nq-sand)] border border-transparent focus:border-[var(--nq-brand)] text-sm text-[var(--nq-text)] placeholder:text-[var(--nq-muted)] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={bn ? 'মুছুন' : 'Clear'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] hover:text-[var(--nq-text)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--nq-muted)]">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--nq-brand)]" />
          <p className="text-sm">
            {bn ? 'বিষয়ভিত্তিক সূচি লোড হচ্ছে...' : 'Loading subject index...'}
          </p>
        </div>
      ) : grouped.length === 0 ? (
        <div className="py-16 text-center text-sm text-[var(--nq-muted)]">
          {bn ? 'কোনো বিষয় পাওয়া যায়নি।' : 'No matching topics found.'}
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <div
              key={group.letter}
              ref={(el) => {
                sectionRefs.current[group.letter] = el;
              }}
              className="space-y-2 scroll-mt-20"
            >
              <div className="w-9 h-9 rounded-full bg-[var(--nq-sand)] text-[var(--nq-brand)] font-bold flex items-center justify-center text-sm">
                {group.letter}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 divide-y divide-[var(--nq-border)]/70 md:divide-y-0 md:gap-y-2">
                {group.items.map((item) => (
                  <button
                    key={item.subject.n}
                    type="button"
                    onClick={() => setSelectedTopic(item)}
                    className="w-full py-3 md:px-4 md:rounded-2xl md:border md:border-[var(--nq-border)]/70 md:bg-[var(--nq-surface)] hover:bg-[var(--nq-sand)]/60 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-[15.5px] font-bold text-[var(--nq-text)] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[var(--nq-muted)] mt-0.5">
                        {bn ? `${toBnDigits(item.ayahCount)} আয়াত` : `${item.ayahCount} ayahs`}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--nq-muted)] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sticky right-edge alphabet scroller */}
      {!query && letters.length > 3 && (
        <div
          aria-label={bn ? 'বর্ণমালা সূচক' : 'Alphabet index'}
          className="fixed right-0.5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-[1px] py-2 px-0.5 max-h-[68dvh] overflow-y-auto no-scrollbar"
        >
          {letters.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => scrollToLetter(l)}
              className={`w-6 h-5 text-[11px] rounded flex items-center justify-center cursor-pointer transition-colors ${
                activeLetter === l
                  ? 'font-bold text-[var(--nq-brand)] bg-[var(--nq-sand)]'
                  : 'text-[var(--nq-muted)] hover:text-[var(--nq-brand)]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
