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
    ? 'bg-[#0c261c] border-[#d4af37]/20 text-[#f5efe2]'
    : 'bg-[#fffdf8] border-[#063120]/10 text-[#142921]';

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
            className="rounded-2xl p-4 bg-[#063120] text-[#f8f4ea] border border-[#d4af37]/35 flex items-center justify-between gap-4 islamic-pattern"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={slot.reciter.image}
                alt={slot.reciter.name}
                className="w-14 h-14 rounded-full object-cover ring-2 ring-[#d4af37] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-[#f0d784] font-semibold">
                  {slot.label}
                </p>
                <p className="font-semibold truncate text-base">{slot.reciter.name}</p>
                <p className="font-arabic text-sm text-emerald-100/80">{slot.reciter.arabicName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onAuditionReciter(slot.reciter)}
              className="px-3.5 py-2 rounded-xl bg-[#d4af37] hover:bg-[#f0d784] text-[#063120] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {selectedSurah ? `#${selectedSurah.number}` : uiLang === 'bn' ? 'শুনুন' : 'Play'}
            </button>
          </div>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div className={`rounded-2xl border p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between ${cardClass}`}>
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              uiLang === 'bn'
                ? `${RECITERS.length.toLocaleString('bn-BD')} জন কারীর মধ্য থেকে খুঁজুন...`
                : `Search across ${RECITERS.length} reciters...`
            }
            className={`w-full pl-9 pr-3 py-2 text-sm rounded-xl border outline-none ${
              dark
                ? 'bg-[#061811] border-white/15 focus:border-[#d4af37] text-white'
                : 'bg-[#f6f2e8] border-[#063120]/15 focus:border-[#0b4b33]'
            }`}
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          {styles.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStyleFilter(st)}
              className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                styleFilter === st
                  ? 'bg-[#0b4b33] text-[#f0d784]'
                  : dark
                  ? 'bg-white/5 hover:bg-white/10'
                  : 'bg-[#f6f2e8] hover:bg-[#e8e1d0]'
              }`}
            >
              {st === 'all' ? (uiLang === 'bn' ? 'সব' : 'All') : st}
            </button>
          ))}
        </div>
      </div>

      {/* Reciter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((reciter) => {
          const isPrimary = primaryReciter.id === reciter.id;
          const isSecondary = secondaryReciter.id === reciter.id;

          return (
            <div
              key={reciter.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition ${cardClass} ${
                isPrimary || isSecondary ? 'ring-2 ring-[#d4af37]' : 'hover:border-[#d4af37]/50'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <img
                  src={reciter.image}
                  alt={reciter.name}
                  loading="lazy"
                  className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-[#d4af37]/30"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-sm leading-snug line-clamp-2">{reciter.name}</p>
                  <p className="font-arabic text-sm text-[#d4af37] truncate mt-0.5">{reciter.arabicName}</p>
                  <span className="inline-flex items-center gap-1 text-[11px] opacity-65 mt-0.5">
                    <Headphones className="w-3 h-3" />
                    {reciter.style}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-2 border-t border-current/8">
                <button
                  type="button"
                  onClick={() => onSelectPrimary(reciter)}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                    isPrimary
                      ? 'bg-[#0b4b33] text-[#f0d784]'
                      : dark
                      ? 'bg-white/8 hover:bg-white/15'
                      : 'bg-[#f6f2e8] hover:bg-[#e8e1d0]'
                  }`}
                >
                  {isPrimary && <CheckCircle2 className="w-3 h-3" />}
                  {uiLang === 'bn' ? 'কারী A' : 'Reciter A'}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSecondary(reciter)}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                    isSecondary
                      ? 'bg-[#d4af37] text-[#063120]'
                      : dark
                      ? 'bg-white/8 hover:bg-white/15'
                      : 'bg-[#f6f2e8] hover:bg-[#e8e1d0]'
                  }`}
                >
                  {isSecondary && <CheckCircle2 className="w-3 h-3" />}
                  {uiLang === 'bn' ? 'কারী B' : 'Reciter B'}
                </button>
                <button
                  type="button"
                  onClick={() => onAuditionReciter(reciter)}
                  title={uiLang === 'bn' ? 'চালান' : 'Listen'}
                  className="p-1.5 rounded-lg bg-[#063120] text-[#f0d784] hover:bg-[#0b4b33] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
