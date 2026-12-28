import React, { useMemo, useState } from 'react';
import { CheckCircle2, Headphones, Play, Search } from 'lucide-react';
import { RECITERS } from '../data/reciters';
import type { Reciter, SurahSummary, UiLang } from '../types';

interface RecitersViewProps {
  uiLang: UiLang;
  dark: boolean;
  primaryReciter: Reciter;
  secondaryReciter: Reciter;
  onSelectPrimary: (r: Reciter) => void;
  onSelectSecondary: (r: Reciter) => void;
  onAuditionReciter: (r: Reciter) => void;
  selectedSurah: SurahSummary | null;
}

export function RecitersView({
  uiLang,
  dark,
  primaryReciter,
  secondaryReciter,
  onSelectPrimary,
  onSelectSecondary,
  onAuditionReciter,
  selectedSurah,
}: RecitersViewProps) {
  const [query, setQuery] = useState('');
  const [styleFilter, setStyleFilter] = useState<string>('all');

  const styles = useMemo(() => {
    const s = new Set(RECITERS.map((r) => r.style));
    return ['all', ...Array.from(s)];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RECITERS.filter((r) => {
      if (styleFilter !== 'all' && r.style !== styleFilter) return false;
      if (!q) return true;
      return r.name.toLowerCase().includes(q) || r.arabicName.includes(q) || r.style.toLowerCase().includes(q);
    });
  }, [query, styleFilter]);

  const cardClass = dark
    ? 'bg-[#080f0d] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-black/8 text-[#052e24]';

  return (
    <div className="space-y-6">
      {/* Dual Reciter Comparison Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { label: uiLang === 'bn' ? 'প্রাথমিক কারী (A)' : 'Primary Reciter (A)', reciter: primaryReciter },
          { label: uiLang === 'bn' ? 'দ্বিতীয় কারী (B)' : 'Secondary Reciter (B)', reciter: secondaryReciter },
        ].map((slot) => (
          <div
            key={slot.label}
            className="rounded-2xl p-4 bg-[#101b17] text-[#f5f2ea] border border-[#d6b36a]/25 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 islamic-pattern"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <img
                src={slot.reciter.image}
                alt={slot.reciter.name}
                referrerPolicy="no-referrer"
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover ring-2 ring-[#d6b36a] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-[#f0d99a] font-semibold">
                  {slot.label}
                </p>
                <p className="font-semibold truncate text-sm sm:text-base">{slot.reciter.name}</p>
                <p className="font-arabic text-sm text-[#a8b3aa]" dir="rtl" lang="ar">{slot.reciter.arabicName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onAuditionReciter(slot.reciter)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition shadow-xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {selectedSurah ? `#${selectedSurah.number}` : uiLang === 'bn' ? 'শুনুন' : 'Play'}
            </button>
          </div>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div className={`rounded-2xl border p-4 lg:p-5 flex flex-col lg:flex-row gap-3.5 items-stretch lg:items-center justify-between ${cardClass}`}>
        <div className="flex items-center gap-3 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                uiLang === 'bn'
                  ? `${RECITERS.length.toLocaleString('bn-BD')} জন কারীর মধ্য থেকে খুঁজুন...`
                  : `Search across ${RECITERS.length} reciters...`
              }
              className={`w-full pl-10 pr-3 py-2.5 text-sm rounded-xl border outline-none transition-colors ${
                dark
                  ? 'bg-[#101b17] border-white/15 focus:border-[#d6b36a] text-white'
                  : 'bg-[#f8f6f0] border-black/10 focus:border-[#d6b36a]'
              }`}
            />
          </div>
          <span className="hidden sm:inline-block text-xs opacity-65 tabular-nums whitespace-nowrap shrink-0 font-bengali">
            {uiLang === 'bn'
              ? `${filtered.length.toLocaleString('bn-BD')} / ${RECITERS.length.toLocaleString('bn-BD')}`
              : `${filtered.length} / ${RECITERS.length}`}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          {styles.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStyleFilter(st)}
              className={`min-h-[40px] lg:min-h-[36px] px-3.5 py-2 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center justify-center ${
                styleFilter === st
                  ? 'bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/40 shadow-xs'
                  : dark
                  ? 'bg-white/6 hover:bg-white/12 border border-white/8'
                  : 'bg-[#f8f6f0] hover:bg-[#eae5d8] border border-black/5'
              }`}
            >
              {st === 'all' ? (uiLang === 'bn' ? 'সব' : 'All') : st}
            </button>
          ))}
        </div>
      </div>

      {/* Reciter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5">
        {filtered.map((reciter) => {
          const isPrimary = primaryReciter.id === reciter.id;
          const isSecondary = secondaryReciter.id === reciter.id;

          return (
            <div
              key={reciter.id}
              className={`rounded-2xl border p-4 lg:p-5 h-full flex flex-col justify-between gap-4 transition-all ${cardClass} ${
                isPrimary || isSecondary
                  ? 'border-[#d6b36a] shadow-[0_4px_16px_rgba(214,179,106,0.16)]'
                  : 'hover:border-[#d6b36a]/45 hover:shadow-md hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <img
                  src={reciter.image}
                  alt={reciter.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 lg:w-[72px] lg:h-[72px] aspect-square rounded-2xl object-cover object-top shrink-0 border border-[#d6b36a]/30 bg-[#101b17]"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-sm lg:text-[15px] leading-snug line-clamp-2">{reciter.name}</p>
                  <p className="font-arabic text-sm text-[#d6b36a] truncate mt-0.5" dir="rtl" lang="ar">{reciter.arabicName}</p>
                  <span className="inline-flex items-center gap-1 text-[11px] opacity-65 mt-0.5">
                    <Headphones className="w-3 h-3" />
                    {reciter.style}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 xl:gap-1.5 pt-2 border-t border-current/8">
                <button
                  type="button"
                  onClick={() => onSelectPrimary(reciter)}
                  className={`flex-1 min-h-[42px] xl:min-h-0 xl:py-1.5 px-2.5 xl:px-2 rounded-xl xl:rounded-lg text-xs xl:text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                    isPrimary
                      ? 'bg-[#101b17] text-[#f0d99a] border border-[#d6b36a]/40'
                      : dark
                      ? 'bg-white/8 hover:bg-white/15'
                      : 'bg-[#f8f6f0] hover:bg-[#eae5d8]'
                  }`}
                >
                  {isPrimary && <CheckCircle2 className="w-3.5 h-3.5 xl:w-3 xl:h-3 text-[#d6b36a]" />}
                  {uiLang === 'bn' ? 'কারী A' : 'Reciter A'}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSecondary(reciter)}
                  className={`flex-1 min-h-[42px] xl:min-h-0 xl:py-1.5 px-2.5 xl:px-2 rounded-xl xl:rounded-lg text-xs xl:text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                    isSecondary
                      ? 'bg-[#d6b36a] text-[#052e24]'
                      : dark
                      ? 'bg-white/8 hover:bg-white/15'
                      : 'bg-[#f8f6f0] hover:bg-[#eae5d8]'
                  }`}
                >
                  {isSecondary && <CheckCircle2 className="w-3.5 h-3.5 xl:w-3 xl:h-3" />}
                  {uiLang === 'bn' ? 'কারী B' : 'Reciter B'}
                </button>
                <button
                  type="button"
                  onClick={() => onAuditionReciter(reciter)}
                  aria-label={uiLang === 'bn' ? `${reciter.name} তিলাওয়াত শুনুন` : `Listen to ${reciter.name}`}
                  title={uiLang === 'bn' ? 'চালান' : 'Listen'}
                  className="w-11 h-11 xl:w-9 xl:h-9 rounded-xl xl:rounded-lg bg-[#052e24] text-[#f0d99a] hover:bg-[#0b4635] border border-[#d6b36a]/30 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 xl:w-3.5 xl:h-3.5 fill-current" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
