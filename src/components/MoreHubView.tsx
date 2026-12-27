import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  Headphones,
  LayoutGrid,
  Library,
  List,
  RotateCcw,
  ScrollText,
  Search,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { NAMES_OF_ALLAH, type AllahNameItem } from '../data/namesOfAllah';
import { toBnDigits } from '../lib/tafhimData';
import type { AppTab, UiLang } from '../types';

type HubSection = 'names' | 'downloads';

interface MoreHubViewProps {
  uiLang: UiLang;
  dark: boolean;
  onNavigateTab: (tab: AppTab) => void;
}

const STORAGE_ZIKR_COUNTS = 'noorul_quran_asma_zikr_v1';

function StarBadge({
  num,
  bn,
  dark,
}: {
  num: number;
  bn: boolean;
  dark: boolean;
}) {
  return (
    <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          rx="2"
          fill={dark ? 'rgba(212,175,55,0.12)' : '#fdf6e0'}
          stroke="#d4af37"
          strokeWidth="2"
        />
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          rx="2"
          fill={dark ? 'rgba(212,175,55,0.12)' : '#fdf6e0'}
          stroke="#d4af37"
          strokeWidth="2"
          transform="rotate(45 24 24)"
        />
        <circle cx="24" cy="24" r="11.5" fill={dark ? '#113024' : '#fffdf7'} />
      </svg>
      <span
        className={`relative z-10 text-xs font-bold tabular-nums leading-none ${
          dark ? 'text-[#f5df8e]' : 'text-[#3d310a]'
        }`}
      >
        {bn ? toBnDigits(num) : num}
      </span>
    </div>
  );
}

function downloadNamesAsText() {
  const lines: string[] = [
    'আসমাউল হুসনা — মহান আল্লাহর ৯৯টি সুন্দর নাম (Asmaul Husna)',
    '============================================================',
    'সহীহ বুখারী (৬৪১০): আবু হুরাইরা (রাঃ) থেকে বর্ণিত, আল্লাহ তাআলার ৯৯টি নাম রয়েছে; যে ব্যক্তি এগুলো সংরক্ষণ করবে, সে জান্নাতে প্রবেশ করবে।',
    '',
  ];
  for (const item of NAMES_OF_ALLAH) {
    lines.push(
      `${item.number}. ${item.arabic} — ${item.bnTranslit} (${item.enTranslit})`,
      `   বাংলা অর্থ: ${item.bnMeaning} | English: ${item.enMeaning}`,
      `   ব্যাখ্যা: ${item.bnDesc}`,
      ''
    );
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = '99-names-of-allah-asmaul-husna.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function MoreHubView({ uiLang, dark, onNavigateTab }: MoreHubViewProps) {
  const bn = uiLang === 'bn';

  const [section, setSection] = useState<HubSection>('names');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selectedName, setSelectedName] = useState<AllahNameItem | null>(null);

  const [zikrCounts, setZikrCounts] = useState<Record<number, number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ZIKR_COUNTS);
      return raw ? (JSON.parse(raw) as Record<number, number>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ZIKR_COUNTS, JSON.stringify(zikrCounts));
    } catch {
      // ignore quota errors
    }
  }, [zikrCounts]);

  const filteredNames = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAMES_OF_ALLAH;
    return NAMES_OF_ALLAH.filter(
      (item) =>
        String(item.number) === q ||
        toBnDigits(item.number) === q ||
        item.arabic.includes(q) ||
        item.bnTranslit.toLowerCase().includes(q) ||
        item.bnMeaning.toLowerCase().includes(q) ||
        item.enTranslit.toLowerCase().includes(q) ||
        item.enMeaning.toLowerCase().includes(q) ||
        item.bnDesc.toLowerCase().includes(q)
    );
  }, [query]);

  const handleCopy = async (item: AllahNameItem) => {
    const text = `${item.number}. ${item.arabic} — ${item.bnTranslit} (${item.bnMeaning} / ${item.enMeaning})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.number);
      setTimeout(() => setCopiedId((prev) => (prev === item.number ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const cardClass = dark
    ? 'bg-[#0c261c] border-[#d4af37]/20 text-[#f5efe2]'
    : 'bg-[#fffdf8] border-[#063120]/10 text-[#142921]';

  return (
    <div className="space-y-5">
      {/* Top Unified Option Header + Two Sub-Tabs */}
      <section
        className={`rounded-2xl border p-5 sm:p-6 ${
          dark
            ? 'bg-gradient-to-br from-[#0c261c] to-[#063120] border-[#d4af37]/30 text-[#f8f4ea]'
            : 'bg-gradient-to-br from-[#063120] to-[#0b4b33] border-[#d4af37]/40 text-[#f8f4ea]'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2 text-[#f0d784] font-bengali">
              <Sparkles className="w-6 h-6" />
              {bn ? 'আসমাউল হুসনা ও ডাউনলোড' : '99 Names of Allah & Downloads'}
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/85 font-bengali max-w-2xl">
              {bn
                ? 'মহান আল্লাহর ৯৯টি সুন্দর নাম (আরবি, উচ্চারণ, বাংলা ও ইংরেজি অর্থ, ব্যাখ্যা ও তাসবীহ গণনাসহ) এবং হাদিসবিডি ও অ্যাপের প্রয়োজনীয় ডাউনলোড এক সাথে।'
                : 'Explore all 99 Names of Allah with Arabic calligraphy, Bangla & English meanings, explanations, and tasbeeh counter, plus official download links.'}
            </p>
          </div>

          {/* Two Sub-Tabs Inside One Option */}
          <div className="inline-flex items-center p-1 rounded-xl bg-black/25 border border-[#d4af37]/30 shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setSection('names')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                section === 'names'
                  ? 'bg-[#d4af37] text-[#063120] shadow'
                  : 'text-emerald-100/85 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {bn ? 'আল্লাহর ৯৯টি নাম' : '99 Names'}
            </button>
            <button
              type="button"
              onClick={() => setSection('downloads')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                section === 'downloads'
                  ? 'bg-[#d4af37] text-[#063120] shadow'
                  : 'text-emerald-100/85 hover:text-white'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              {bn ? 'ডাউনলোড' : 'Downloads'}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 1: 99 NAMES OF ALLAH (ASMAUL HUSNA) */}
      {section === 'names' && (
        <div className="space-y-4">
          {/* Sahih Bukhari 6410 Intro Banner */}
          <div
            className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardClass}`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-arabic text-2xl sm:text-3xl text-[#d4af37] leading-none">
                  اَللّٰهُ
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#063120] text-[#f0d784]">
                  {bn ? 'সহীহ বুখারী · ৬৪১০' : 'Sahih al-Bukhari · 6410'}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bengali opacity-85 leading-relaxed max-w-3xl">
                {bn
                  ? 'আবু হুরাইরা (রাঃ) হতে বর্ণিত। রাসূলুল্লাহ (ﷺ) বলেছেন: “আল্লাহ তাআলার নিরানব্বইটি নাম রয়েছে—এক কম একশত। যে ব্যক্তি এ নামগুলোর হিফাযাত করবে (মুখস্থ ও আমল করবে), সে জান্নাতে প্রবেশ করবে।”'
                  : 'Narrated Abu Huraira: Allah has ninety-nine names, i.e., one hundred minus one, and whoever knows and preserves them will enter Paradise.'}
              </p>
            </div>
            <button
              type="button"
              onClick={downloadNamesAsText}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#063120] hover:bg-[#0b4b33] text-[#f0d784] text-xs font-bold cursor-pointer shrink-0 transition"
            >
              <Download className="w-3.5 h-3.5" />
              {bn ? '৯৯ নাম ডাউনলোড' : 'Download List'}
            </button>
          </div>

          {/* Search + View Toggle */}
          <div className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between ${cardClass}`}>
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  bn
                    ? 'নাম, অর্থ বা নম্বর দিয়ে খুঁজুন (যেমন: রাহমান, Merciful, ১৪)...'
                    : 'Search by name, meaning, or number (e.g. Rahman, Merciful, 14)...'
                }
                className={`w-full pl-9 pr-8 py-2 text-sm rounded-xl border outline-none ${
                  dark
                    ? 'bg-[#061811] border-white/15 focus:border-[#d4af37] text-white'
                    : 'bg-[#f6f2e8] border-[#063120]/15 focus:border-[#0b4b33]'
                }`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2">
              <span className="text-xs opacity-70 font-medium px-1">
                {bn ? `${toBnDigits(filteredNames.length)}টি নাম` : `${filteredNames.length} names`}
              </span>
              <div
                className={`inline-flex items-center rounded-xl p-1 ${
                  dark ? 'bg-[#061811]' : 'bg-[#ede8dc]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`p-1.5 rounded-lg cursor-pointer transition ${
                    viewMode === 'grid' ? 'bg-[#0b4b33] text-[#f0d784]' : 'opacity-60'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={`p-1.5 rounded-lg cursor-pointer transition ${
                    viewMode === 'list' ? 'bg-[#0b4b33] text-[#f0d784]' : 'opacity-60'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
              <a
                href="https://www.hadithbd.com/99namesofallah/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#d4af37] hover:underline px-1.5 whitespace-nowrap"
              >
                {bn ? 'মূল সূত্র' : 'Source'}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* 99 Names Grid / List */}
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredNames.map((item) => {
                const count = zikrCounts[item.number] ?? 0;
                return (
                  <article
                    key={item.number}
                    onClick={() => setSelectedName(item)}
                    className={`rounded-2xl border p-4 flex flex-col gap-2.5 cursor-pointer transition hover:shadow-md hover:border-[#d4af37]/60 ${cardClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <StarBadge num={item.number} bn={bn} dark={dark} />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(item);
                        }}
                        aria-label="Copy name"
                        className={`p-1.5 rounded-lg transition cursor-pointer ${
                          dark ? 'hover:bg-white/10' : 'hover:bg-[#063120]/8'
                        }`}
                      >
                        {copiedId === item.number ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Copy className="w-4 h-4 opacity-50" />
                        )}
                      </button>
                    </div>

                    <p
                      dir="rtl"
                      className={`font-arabic text-3xl sm:text-4xl text-center leading-relaxed py-1 ${
                        dark ? 'text-[#f0d784]' : 'text-[#063120]'
                      }`}
                    >
                      {item.arabic}
                    </p>

                    <div className="text-center space-y-0.5">
                      <h3 className="text-base font-bold font-bengali">
                        {bn ? item.bnTranslit : item.enTranslit}
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold text-[#c9a227] font-bengali">
                        {bn ? item.bnMeaning : item.enMeaning}
                      </p>
                      <p className="text-[11px] opacity-65">
                        {bn ? `${item.enTranslit} · ${item.enMeaning}` : `${item.bnTranslit} · ${item.bnMeaning}`}
                      </p>
                    </div>

                    <p className="text-xs font-bengali opacity-75 leading-relaxed line-clamp-2 pt-1.5 border-t border-current/8">
                      {item.bnDesc}
                    </p>

                    <div className="mt-auto flex items-center justify-between text-[11px] pt-1">
                      <span className="opacity-60 font-bengali">
                        {bn ? 'বিস্তারিত ও যিকির কাউন্টার →' : 'Tap for details & tasbeeh →'}
                      </span>
                      {count > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#d4af37]/20 text-[#0b4b33] dark:text-[#f0d784] font-bold tabular-nums">
                          {bn ? `${toBnDigits(count)} বার` : `${count}x`}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className={`rounded-2xl border divide-y divide-current/8 overflow-hidden ${cardClass}`}>
              {filteredNames.map((item) => {
                const count = zikrCounts[item.number] ?? 0;
                return (
                  <button
                    key={item.number}
                    type="button"
                    onClick={() => setSelectedName(item)}
                    className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                      dark ? 'hover:bg-white/5' : 'hover:bg-[#f6f2e8]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StarBadge num={item.number} bn={bn} dark={dark} />
                      <div className="min-w-0">
                        <p className="font-bold text-sm font-bengali truncate">
                          {bn ? item.bnTranslit : item.enTranslit}
                          <span className="font-normal text-[#c9a227] ml-2">
                            {bn ? item.bnMeaning : item.enMeaning}
                          </span>
                        </p>
                        <p className="text-[11px] opacity-65 truncate">
                          {bn ? `${item.enTranslit} · ${item.enMeaning}` : `${item.bnTranslit} · ${item.bnMeaning}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {count > 0 && (
                        <span className="hidden sm:inline px-2 py-0.5 rounded-full bg-[#d4af37]/20 text-[#0b4b33] dark:text-[#f0d784] text-[11px] font-bold tabular-nums">
                          {bn ? toBnDigits(count) : count}
                        </span>
                      )}
                      <span
                        dir="rtl"
                        className={`font-arabic text-2xl ${
                          dark ? 'text-[#f0d784]' : 'text-[#063120]'
                        }`}
                      >
                        {item.arabic}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {filteredNames.length === 0 && (
            <div className={`rounded-2xl border p-10 text-center text-sm opacity-70 ${cardClass}`}>
              {bn ? 'কোনো নাম পাওয়া যায়নি।' : 'No matching names found.'}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: DOWNLOADS CENTER */}
      {section === 'downloads' && (
        <div className="space-y-5">
          {/* App Built-in Offline Downloads */}
          <div className="space-y-3">
            <h3 className="text-base font-bold font-bengali flex items-center gap-2">
              <Download className="w-4 h-4 text-[#d4af37]" />
              {bn ? 'অ্যাপের ভেতর সরাসরি ডাউনলোড ও অফলাইন রিসোর্স' : 'Built-in Offline & Direct Downloads'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${cardClass}`}>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-xl bg-[#063120] text-[#f0d784] flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </span>
                    <div>
                      <h4 className="font-bold text-sm font-bengali">
                        {bn ? 'আল্লাহর ৯৯টি নাম (টেক্সট ফাইল)' : '99 Names of Allah (Offline File)'}
                      </h4>
                      <p className="text-[11px] opacity-65">
                        {bn ? 'আরবি, বাংলা ও ইংরেজি অর্থ এবং ব্যাখ্যাসহ' : 'Arabic, Bangla & English meanings + notes'}
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={downloadNamesAsText}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#d4af37] hover:bg-[#f0d784] text-[#063120] text-xs font-bold cursor-pointer transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  {bn ? 'ডাউনলোড করুন (.txt)' : 'Download (.txt)'}
                </button>
              </div>

              <div className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${cardClass}`}>
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-[#063120] text-[#f0d784] flex items-center justify-center shrink-0">
                    <Library className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="font-bold text-sm font-bengali">
                      {bn ? 'ইসলামিক বইয়ের লাইব্রেরি (৯,১০০+ PDF)' : 'Islamic Books Library (9,100+ PDFs)'}
                    </h4>
                    <p className="text-[11px] opacity-65">
                      {bn ? 'দাওয়াতে ইসলামী ও আল-ইসলাম বই সরাসরি ডাউনলোড ও অফলাইন' : 'Direct PDF downloads & offline reader'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('library')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#063120] hover:bg-[#0b4b33] text-[#f0d784] text-xs font-bold cursor-pointer transition"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {bn ? 'লাইব্রেরি খুলুন' : 'Open Library'}
                </button>
              </div>

              <div className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${cardClass}`}>
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-[#063120] text-[#f0d784] flex items-center justify-center shrink-0">
                    <ScrollText className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="font-bold text-sm font-bengali">
                      {bn ? '১৫টি অফলাইন হাদীস গ্রন্থ (৪৯,৩৩৪ হাদীস)' : '15 Offline Hadith Books (49,334 Hadiths)'}
                    </h4>
                    <p className="text-[11px] opacity-65">
                      {bn ? 'সহীহ বুখারী, মুসলিম, তিরমিযীসহ বাংলা ও আরবি' : 'Complete Bangla + Arabic offline collection'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('hadith')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#063120] hover:bg-[#0b4b33] text-[#f0d784] text-xs font-bold cursor-pointer transition"
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  {bn ? 'হাদীস পড়ুন' : 'Read Hadith'}
                </button>
              </div>

              <div className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${cardClass}`}>
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-[#063120] text-[#f0d784] flex items-center justify-center shrink-0">
                    <Headphones className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="font-bold text-sm font-bengali">
                      {bn ? '৭১ জন প্রখ্যাত কারীর তিলাওয়াত' : '71 Renowned Quran Reciters'}
                    </h4>
                    <p className="text-[11px] opacity-65">
                      {bn ? 'আয়াত ও সম্পূর্ণ সূরা অডিও স্ট্রিমিং' : 'Ayah-by-ayah and full surah streaming'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('reciters')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#063120] hover:bg-[#0b4b33] text-[#f0d784] text-xs font-bold cursor-pointer transition"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  {bn ? 'কারীগণ দেখুন' : 'Browse Reciters'}
                </button>
              </div>
            </div>
          </div>

          {/* HadithBD Official Downloads & Apps */}
          <div className="space-y-3">
            <h3 className="text-base font-bold font-bengali flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#d4af37]" />
              {bn ? 'হাদিসবিডি (HadithBD) অফিসিয়াল অ্যাপ ও ডাউনলোড' : 'Official HadithBD Apps & Downloads'}
            </h3>
            <p className="text-xs opacity-75 font-bengali">
              {bn
                ? 'হাদিসবিডি ওয়েবসাইটটি সরাসরি ব্রাউজারে খুলে ব্যবহার ও অ্যাপ ডাউনলোড করতে নিচের যাচাইকৃত অফিসিয়াল লিংকগুলো ব্যবহার করুন।'
                : 'Use these verified official links to open HadithBD downloads and mobile apps directly in your browser.'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {[
                {
                  titleBn: 'বাংলা হাদিস — অ্যান্ড্রয়েড অ্যাপ',
                  titleEn: 'Bangla Hadith — Android App',
                  descBn: 'গুগল প্লে স্টোর থেকে অফিসিয়াল HadithBD অ্যান্ড্রয়েড অ্যাপ ডাউনলোড করুন।',
                  descEn: 'Download the official HadithBD app from Google Play Store.',
                  url: 'https://play.google.com/store/apps/details?id=com.hadithbd.banglahadith',
                  badge: 'Google Play',
                },
                {
                  titleBn: 'হাদিসবিডি ডাউনলোড পাতা',
                  titleEn: 'HadithBD Downloads Page',
                  descBn: 'হাদিসবিডির সকল অ্যাপ, বই ও সফটওয়্যার ডাউনলোড পাতা সরাসরি খুলুন।',
                  descEn: 'Open the official HadithBD download hub directly.',
                  url: 'https://www.hadithbd.com/download/',
                  badge: 'hadithbd.com',
                },
                {
                  titleBn: 'হাদিসবিডি — আল্লাহর ৯৯টি নাম',
                  titleEn: 'HadithBD — 99 Names of Allah',
                  descBn: 'মূল ওয়েবসাইটে আসমাউল হুসনা ও বিস্তারিত আলোচনা দেখুন।',
                  descEn: 'View Asmaul Husna directly on hadithbd.com.',
                  url: 'https://www.hadithbd.com/99namesofallah/',
                  badge: 'hadithbd.com',
                },
                {
                  titleBn: 'হাদিসবিডি অফিসিয়াল ওয়েবসাইট',
                  titleEn: 'HadithBD Official Website',
                  descBn: 'বাংলা হাদিস, কুরআন ও ইসলামিক প্রবন্ধের মূল প্ল্যাটফর্ম।',
                  descEn: 'Browse Bangla Hadith, Quran, and Islamic articles.',
                  url: 'https://www.hadithbd.com/',
                  badge: 'Official',
                },
              ].map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition hover:shadow-md hover:border-[#d4af37]/60 ${cardClass}`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#063120] text-[#f0d784]">
                        {link.badge}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-60 text-[#d4af37]" />
                    </div>
                    <h4 className="font-bold text-sm font-bengali">
                      {bn ? link.titleBn : link.titleEn}
                    </h4>
                    <p className="text-xs opacity-75 font-bengali leading-relaxed">
                      {bn ? link.descBn : link.descEn}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#d4af37] inline-flex items-center gap-1">
                    {bn ? 'ওপেন করুন' : 'Open Link'}
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Detail & Interactive Tasbeeh Modal for Any Name */}
      {selectedName && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => setSelectedName(null)}
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
          />
          <div
            className={`relative z-10 w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden ${
              dark ? 'bg-[#0a2319] border-[#d4af37]/40 text-[#f8f4ea]' : 'bg-[#fffdf8] border-[#d4af37]/50 text-[#142921]'
            }`}
          >
            <div className="bg-[#063120] text-[#f8f4ea] px-5 py-4 flex items-center justify-between border-b border-[#d4af37]/30">
              <div className="flex items-center gap-2.5">
                <StarBadge num={selectedName.number} bn={bn} dark={true} />
                <span className="text-sm font-bold text-[#f0d784] font-bengali">
                  {bn ? `আসমাউল হুসনা · ${toBnDigits(selectedName.number)}` : `Asmaul Husna #${selectedName.number}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedName(null)}
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 text-center space-y-3">
              <p
                dir="rtl"
                className={`font-arabic text-5xl leading-relaxed ${
                  dark ? 'text-[#f0d784]' : 'text-[#063120]'
                }`}
              >
                {selectedName.arabic}
              </p>
              <h3 className="text-xl font-bold font-bengali">
                {bn ? selectedName.bnTranslit : selectedName.enTranslit}
              </h3>
              <p className="text-base font-bold text-[#c9a227] font-bengali">
                {bn ? selectedName.bnMeaning : selectedName.enMeaning}
              </p>
              <p className="text-xs opacity-70">
                {selectedName.enTranslit} — {selectedName.enMeaning}
              </p>

              <p
                className={`text-sm font-bengali leading-relaxed rounded-2xl p-4 border text-left ${
                  dark ? 'bg-[#061811] border-white/10' : 'bg-[#f6f2e8] border-[#063120]/10'
                }`}
              >
                {selectedName.bnDesc}
              </p>

              {/* Built-in Interactive Tasbeeh Counter */}
              <div className="pt-2 flex flex-col items-center gap-2.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setZikrCounts((prev) => ({
                        ...prev,
                        [selectedName.number]: (prev[selectedName.number] ?? 0) + 1,
                      }))
                    }
                    className="px-7 py-3 rounded-2xl bg-[#063120] hover:bg-[#0b4b33] text-[#f0d784] font-bold text-sm shadow-md cursor-pointer transition active:scale-95"
                  >
                    {bn
                      ? `যিকির গণনা: ${toBnDigits(zikrCounts[selectedName.number] ?? 0)}`
                      : `Count Zikr: ${zikrCounts[selectedName.number] ?? 0}`}
                  </button>
                  <button
                    type="button"
                    title={bn ? 'রিসেট করুন' : 'Reset'}
                    onClick={() =>
                      setZikrCounts((prev) => ({
                        ...prev,
                        [selectedName.number]: 0,
                      }))
                    }
                    className={`p-3 rounded-2xl border cursor-pointer ${
                      dark ? 'border-white/15 hover:bg-white/10' : 'border-[#063120]/15 hover:bg-[#ede8dc]'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(selectedName)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c9a227] hover:underline cursor-pointer"
                >
                  {copiedId === selectedName.number ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === selectedName.number
                    ? bn
                      ? 'কপি হয়েছে'
                      : 'Copied'
                    : bn
                      ? 'নাম ও অর্থ কপি করুন'
                      : 'Copy Name & Meaning'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
