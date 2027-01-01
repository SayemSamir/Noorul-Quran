import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Compass,
  Download,
  HandHeart,
  HardDrive,
  Heart,
  Info,
  LayoutGrid,
  Library,
  MapPin,
  Plus,
  ScrollText,
  Search,
  Send,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { FullQuranSearchResults } from './FullQuranSearchResults';
import { HexBadge } from './HexBadge';
import type { SecondaryPageId } from './SideMenuDrawer';
import {
  DAILY_AYAHS,
  findSurahByPage,
  getRevelationRank,
  getSurahBnName,
  HIZB_LIST,
  JUZ_LIST,
  pad2Bn,
  toBnDigits,
} from '../lib/quranMeta';
import { formatExactCatalogCount } from '../lib/libraryCatalogStats';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { AppTab, SurahSummary, UiLang } from '../types';

type IndexTab = 'surah' | 'revelation' | 'hizb' | 'juz' | 'page';

interface MobileHomeViewProps {
  uiLang: UiLang;
  surahs: SurahSummary[];
  lastReadSurah: SurahSummary | null;
  quickAccessSurahs: number[];
  onSaveQuickAccess: (nums: number[]) => void;
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number, openTafsir?: boolean) => void;
  onOpenJump: () => void;
  onOpenMenu: () => void;
  onOpenTab: (tab: AppTab) => void;
  onOpenPage: (page: SecondaryPageId) => void;
  onOpenLifestyleModule: (
    moduleId: 'prayer-times' | 'dua-adhkar' | 'islamic-calendar',
    subTab?: string
  ) => void;
}

export function MobileHomeView({
  uiLang,
  surahs,
  lastReadSurah,
  quickAccessSurahs,
  onSaveQuickAccess,
  onOpenSurah,
  onOpenJump,
  onOpenMenu,
  onOpenTab,
  onOpenPage,
  onOpenLifestyleModule,
}: MobileHomeViewProps) {
  const bn = uiLang === 'bn';
  const [indexTab, setIndexTab] = useState<IndexTab>('surah');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [quickEditOpen, setQuickEditOpen] = useState(false);
  const quickEditRef = useRef<HTMLDivElement | null>(null);
  const closeQuickEdit = useCallback(() => setQuickEditOpen(false), []);
  useDialogA11y(quickEditOpen, quickEditRef, closeQuickEdit);

  const dayIndex = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - start.getTime();
    return Math.floor(diff / 86400000) % DAILY_AYAHS.length;
  }, []);
  const dailyAyah = DAILY_AYAHS[dayIndex];

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      indexTab === 'revelation'
        ? [...surahs].sort((a, b) => getRevelationRank(a.number) - getRevelationRank(b.number))
        : surahs;
    if (!q) return base;
    return base.filter((s) => {
      const bnName = getSurahBnName(s.number, s.englishName).toLowerCase();
      return (
        String(s.number) === q ||
        toBnDigits(s.number) === q ||
        bnName.includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(q)
      );
    });
  }, [surahs, query, indexTab]);

  const pageEntries = useMemo(() => {
    const pages: Array<{ page: number; surah: number; ayah: number }> = [];
    for (let p = 1; p <= 604; p += 1) {
      const loc = findSurahByPage(p);
      pages.push({ page: p, surah: loc.surah, ayah: loc.ayah });
    }
    return pages;
  }, []);

  const quickActions: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      id: 'last',
      label: bn ? 'শেষ' : 'Last',
      icon: <Clock className="w-5 h-5" />,
      onClick: () => {
        if (lastReadSurah) onOpenSurah(lastReadSurah);
        else onOpenPage('last-read');
      },
    },
    {
      id: 'noorani',
      label: bn ? 'নূরানী' : 'Noorani',
      icon: <BookOpen className="w-5 h-5" />,
      onClick: () => onOpenPage('noorani'),
    },
    {
      id: 'hafezi',
      label: bn ? 'হাফেজী' : 'Hafezi',
      icon: <BookMarked className="w-5 h-5" />,
      onClick: () => onOpenPage('hafezi'),
    },
    {
      id: 'support',
      label: bn ? 'সাপোর্ট' : 'Support',
      icon: <Heart className="w-5 h-5" />,
      onClick: () => onOpenPage('support'),
    },
    {
      id: 'jump',
      label: bn ? 'জাম্প' : 'Jump',
      icon: <Send className="w-5 h-5" />,
      onClick: onOpenJump,
    },
    {
      id: 'dua',
      label: bn ? 'দোয়াসমূহ' : 'Duas',
      icon: <HandHeart className="w-5 h-5" />,
      onClick: () => onOpenPage('quranic-duas'),
    },
    {
      id: 'tajweed',
      label: bn ? 'তাজবীদ' : 'Tajweed',
      icon: <Award className="w-5 h-5" />,
      onClick: () => onOpenPage('tajweed-guide'),
    },
    {
      id: 'nuzul',
      label: bn ? 'নুযূল' : 'Nuzul',
      icon: <Sparkles className="w-5 h-5" />,
      onClick: () => onOpenPage('shaan-e-nuzul'),
    },
    {
      id: 'info',
      label: bn ? 'তথ্য' : 'Info',
      icon: <Info className="w-5 h-5" />,
      onClick: () => onOpenPage('quran-info'),
    },
    {
      id: 'mosque',
      label: bn ? 'মসজিদ' : 'Mosque',
      icon: <MapPin className="w-5 h-5" />,
      onClick: () => onOpenPage('mosque-finder'),
    },
    {
      id: 'calendar',
      label: bn ? 'ক্যালেন্ডার' : 'Calendar',
      icon: <CalendarDays className="w-5 h-5" />,
      onClick: () => onOpenLifestyleModule('islamic-calendar'),
    },
    {
      id: 'salah',
      label: bn ? 'সালাত' : 'Salah',
      icon: <Clock className="w-5 h-5" />,
      onClick: () => onOpenLifestyleModule('prayer-times'),
    },
    {
      id: 'qibla',
      label: bn ? 'কিবলা' : 'Qibla',
      icon: <Compass className="w-5 h-5" />,
      onClick: () => onOpenLifestyleModule('prayer-times', 'qibla'),
    },
  ];

  const toggleQuickSurah = (num: number) => {
    if (quickAccessSurahs.includes(num)) {
      if (quickAccessSurahs.length <= 1) return;
      onSaveQuickAccess(quickAccessSurahs.filter((n) => n !== num));
    } else {
      onSaveQuickAccess([...quickAccessSurahs, num]);
    }
  };

  return (
    <div className="space-y-6 pb-4">
      {/* Minimal Mobile Top App Bar (Desktop uses full sticky header in App.tsx) */}
      <div className="md:hidden -mx-3 -mt-5 pt-[calc(0.6rem+env(safe-area-inset-top))] pb-2 px-3 flex items-center justify-between bg-[var(--nq-bg)] sticky top-0 z-20 border-b border-[var(--nq-border)]/40">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={bn ? 'মেনু খুলুন' : 'Open menu'}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
        >
          <LayoutGrid className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2 min-w-0 cursor-pointer"
        >
          <img
            src="/noorul-logo-round.png"
            alt="Noorul Quran"
            className="w-7 h-7 rounded-full object-contain border border-[var(--nq-brand)]/35 bg-[#052e24] shrink-0"
          />
          <span className="text-[17px] font-bold font-bengali text-[var(--nq-text)] truncate">
            {bn ? 'নূরুল কুরআন' : 'Noorul Quran'}
          </span>
        </button>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onOpenPage('downloads')}
            aria-label={bn ? 'ডাউনলোড ম্যানেজার' : 'Download Manager'}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
          >
            <Download className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={bn ? 'সূরা খুঁজুন' : 'Search Surah'}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Inline Search */}
      {(searchOpen || query) && (
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] pointer-events-none" />
          <input
            type="text"
            autoFocus={searchOpen}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              bn
                ? 'সূরা বা আয়াত খুঁজুন (ইয়াসীন, ২:২৫৫, রহমত, mercy)...'
                : 'Search surah or ayah (Yaseen, 2:255, mercy)...'
            }
            className="w-full h-11 pl-10 pr-10 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] focus:border-[var(--nq-brand)] text-sm font-bengali outline-none text-[var(--nq-text)] placeholder:text-[var(--nq-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={bn ? 'মুছুন' : 'Clear'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] hover:text-[var(--nq-text)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {query.trim().length > 0 && (
        <FullQuranSearchResults
          query={query}
          uiLang={uiLang}
          surahs={surahs}
          compact
          onSelectHit={(s, ayah) => onOpenSurah(s, ayah)}
        />
      )}

      {/* Daily Ayah Hero Block — spacious editorial centered verse with faint calligraphic watermark */}
      <button
        type="button"
        onClick={() => onOpenPage('daily-ayah')}
        className="relative overflow-hidden w-full py-5 sm:py-7 px-4 sm:px-8 rounded-3xl bg-gradient-to-b from-[var(--nq-sand)]/60 to-transparent border border-[var(--nq-border)]/70 hover:border-[var(--nq-brand)]/35 transition-colors text-center cursor-pointer space-y-2.5"
      >
        <span
          aria-hidden="true"
          dir="rtl"
          lang="ar"
          className="pointer-events-none select-none font-arabic text-[64px] sm:text-[84px] text-[var(--nq-brand)]/[0.06] absolute inset-0 flex items-center justify-center leading-none"
        >
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </span>
        <p className="relative z-10 text-[15.5px] sm:text-lg lg:text-xl leading-[1.85] font-medium font-bengali text-[var(--nq-text)] max-w-2xl mx-auto text-balance">
          {bn ? dailyAyah.bn : dailyAyah.en}
        </p>
        <p className="relative z-10 text-xs sm:text-sm text-[var(--nq-text-secondary)] font-bengali">
          [{bn ? `${dailyAyah.surahNameBn} ${toBnDigits(dailyAyah.surah)}:${toBnDigits(dailyAyah.ayah)}` : `${dailyAyah.surahNameEn} ${dailyAyah.surah}:${dailyAyah.ayah}`}]
        </p>
      </button>

      {/* 4×3 Mobile Quick Action Grid (6 columns on lg+ desktop for balanced presence) */}
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-y-4 gap-x-2 sm:gap-x-3">
        {quickActions.map((act) => (
          <button
            key={act.id}
            type="button"
            onClick={act.onClick}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <span className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[var(--nq-sand)] group-hover:bg-[var(--nq-sand-strong)] text-[var(--nq-brand)] flex items-center justify-center transition-colors shadow-[0_1px_2px_rgba(31,25,21,0.04)]">
              {act.icon}
            </span>
            <span className="text-[12px] sm:text-[12.5px] font-medium font-bengali text-[var(--nq-text-secondary)] group-hover:text-[var(--nq-text)] truncate max-w-full">
              {act.label}
            </span>
          </button>
        ))}
      </div>

      {/* Quick Access Editable Horizontal Surah Strip */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-bold font-bengali text-[var(--nq-text)]">
            {bn ? 'কুইক অ্যাক্সেস' : 'Quick Access'}
          </h2>
          <button
            type="button"
            onClick={() => setQuickEditOpen(true)}
            aria-label={bn ? 'কুইক অ্যাক্সেস সম্পাদনা করুন' : 'Edit quick access'}
            className="w-7 h-7 rounded-full bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[var(--nq-brand)] flex items-center justify-center cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {quickAccessSurahs.map((num) => {
            const target = surahs.find((s) => s.number === num);
            const label = bn
              ? getSurahBnName(num, target?.englishName)
              : target?.englishName ?? `Surah ${num}`;
            return (
              <button
                key={num}
                type="button"
                onClick={() => target && onOpenSurah(target)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[13px] font-semibold font-bengali text-[var(--nq-text)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-[var(--nq-brand)] fill-[var(--nq-brand)]/25" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Instant Access Strip for Hadith 25 Books, Islamic Library Books & 29 Offline Tafsirs */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onOpenTab('hadith')}
          className="px-2.5 py-2.5 rounded-2xl bg-[var(--nq-sand)]/85 hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)]/70 flex items-center justify-center gap-1.5 text-[11.5px] sm:text-xs font-bold font-bengali text-[var(--nq-brand)] cursor-pointer transition-colors"
        >
          <ScrollText className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{bn ? 'হাদীস · ২৫ কিতাব' : 'Hadith · 25'}</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenTab('library')}
          className="px-2.5 py-2.5 rounded-2xl bg-[var(--nq-sand)]/85 hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)]/70 flex items-center justify-center gap-1.5 text-[11.5px] sm:text-xs font-bold font-bengali text-[var(--nq-brand)] cursor-pointer transition-colors"
        >
          <Library className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {bn ? `লাইব্রেরি · ${formatExactCatalogCount(true)}` : `Library · ${formatExactCatalogCount(false)}`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onOpenPage('downloads')}
          className="px-2.5 py-2.5 rounded-2xl bg-[var(--nq-sand)]/85 hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)]/70 flex items-center justify-center gap-1.5 text-[11.5px] sm:text-xs font-bold font-bengali text-[var(--nq-brand)] cursor-pointer transition-colors"
        >
          <HardDrive className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{bn ? 'অফলাইন · ২৯' : 'Offline · 29'}</span>
        </button>
      </div>

      {/* Segmented Switcher: সূরা | নুযূল | হিযব | পারা | পৃষ্ঠা */}
      <div className="p-1.5 rounded-2xl bg-[var(--nq-sand)] grid grid-cols-5 gap-1">
        {(
          [
            { id: 'surah', bn: 'সূরা', en: 'Surah' },
            { id: 'revelation', bn: 'নুযূল', en: 'Order' },
            { id: 'hizb', bn: 'হিযব', en: 'Hizb' },
            { id: 'juz', bn: 'পারা', en: 'Juz' },
            { id: 'page', bn: 'পৃষ্ঠা', en: 'Page' },
          ] as Array<{ id: IndexTab; bn: string; en: string }>
        ).map((t) => {
          const active = indexTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setIndexTab(t.id)}
              className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-bengali transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[var(--nq-surface)] text-[var(--nq-text)] font-bold shadow-[0_1px_4px_rgba(31,25,21,0.08)]'
                  : 'text-[var(--nq-text-secondary)] font-medium hover:text-[var(--nq-text)]'
              }`}
            >
              {bn ? t.bn : t.en}
            </button>
          );
        })}
      </div>

      {/* Surah List (Mushaf order or Chronological Revelation Order) with Soft Hexagonal Badges */}
      {(indexTab === 'surah' || indexTab === 'revelation') && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 divide-y divide-[var(--nq-border)]/70 md:divide-y-0 md:gap-y-2.5">
          {filteredSurahs.map((s) => {
            const revRank = getRevelationRank(s.number);
            const isLast = lastReadSurah?.number === s.number;
            const bnName = getSurahBnName(s.number, s.englishName);
            const revLabel =
              s.revelationType === 'Meccan'
                ? bn
                  ? 'মাক্কী'
                  : 'Meccan'
                : bn
                  ? 'মাদানী'
                  : 'Medinan';
            const ayahLabel = bn
              ? `${toBnDigits(s.numberOfAyahs)} আয়াত`
              : `${s.numberOfAyahs} ayahs`;

            return (
              <button
                key={s.number}
                type="button"
                onClick={() => onOpenSurah(s)}
                className="w-full py-3.5 md:px-4 md:rounded-2xl md:border md:border-[var(--nq-border)]/75 md:bg-[var(--nq-surface)] hover:bg-[var(--nq-sand)]/60 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <HexBadge
                    label={
                      indexTab === 'revelation'
                        ? bn
                          ? pad2Bn(revRank)
                          : String(revRank).padStart(2, '0')
                        : bn
                        ? pad2Bn(s.number)
                        : String(s.number).padStart(2, '0')
                    }
                    active={isLast}
                  />
                  <div className="min-w-0">
                    <p className="text-[15.5px] font-bold font-bengali text-[var(--nq-text)] truncate leading-snug">
                      {bn ? bnName : s.englishName}
                    </p>
                    <p className="text-[12.5px] font-bengali text-[var(--nq-muted)] truncate mt-0.5">
                      {indexTab === 'revelation'
                        ? bn
                          ? `সূরা ${toBnDigits(s.number)} · ${revLabel} · ${ayahLabel}`
                          : `Surah ${s.number} · ${revLabel} · ${ayahLabel}`
                        : `${revLabel} · ${ayahLabel}`}
                    </p>
                  </div>
                </div>

                <span
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-[21px] text-[var(--nq-text)]/88 shrink-0 leading-none"
                >
                  {s.name.replace('سُورَةُ ', '')}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Hizb List */}
      {indexTab === 'hizb' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 divide-y divide-[var(--nq-border)]/70 md:divide-y-0 md:gap-y-2.5">
          {HIZB_LIST.map((h) => {
            const target = surahs.find((s) => s.number === h.surah);
            return (
              <button
                key={h.number}
                type="button"
                onClick={() => target && onOpenSurah(target, h.ayah)}
                className="w-full py-3.5 md:px-4 md:rounded-2xl md:border md:border-[var(--nq-border)]/75 md:bg-[var(--nq-surface)] hover:bg-[var(--nq-sand)]/60 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <HexBadge label={bn ? pad2Bn(h.number) : String(h.number).padStart(2, '0')} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold font-bengali text-[var(--nq-text)]">
                      {bn ? `হিযব ${toBnDigits(h.number)}` : `Hizb ${h.number}`}
                    </p>
                    <p className="text-xs font-bengali text-[var(--nq-muted)]">
                      {bn
                        ? `পারা ${toBnDigits(h.juz)} · পৃষ্ঠা ${toBnDigits(h.page)}`
                        : `Juz ${h.juz} · Page ${h.page}`}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold font-bengali text-[var(--nq-brand)] shrink-0">
                  {bn ? getSurahBnName(h.surah) : target?.englishName}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Juz / Para List */}
      {indexTab === 'juz' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 divide-y divide-[var(--nq-border)]/70 md:divide-y-0 md:gap-y-2.5">
          {JUZ_LIST.map((j) => {
            const target = surahs.find((s) => s.number === j.surah);
            return (
              <button
                key={j.number}
                type="button"
                onClick={() => target && onOpenSurah(target, j.ayah)}
                className="w-full py-3.5 md:px-4 md:rounded-2xl md:border md:border-[var(--nq-border)]/75 md:bg-[var(--nq-surface)] hover:bg-[var(--nq-sand)]/60 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <HexBadge label={bn ? pad2Bn(j.number) : String(j.number).padStart(2, '0')} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold font-bengali text-[var(--nq-text)] truncate">
                      {bn ? `পারা ${toBnDigits(j.number)} — ${j.nameBn}` : `Juz ${j.number} — ${j.nameBn}`}
                    </p>
                    <p className="text-xs font-bengali text-[var(--nq-muted)]">
                      {bn
                        ? `${getSurahBnName(j.surah)} ${toBnDigits(j.surah)}:${toBnDigits(j.ayah)} · পৃষ্ঠা ${toBnDigits(j.page)}`
                        : `${target?.englishName ?? `Surah ${j.surah}`} ${j.surah}:${j.ayah} · Page ${j.page}`}
                    </p>
                  </div>
                </div>
                <span dir="rtl" lang="ar" className="font-arabic text-lg text-[var(--nq-brand)] shrink-0">
                  {j.nameAr}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Page List */}
      {indexTab === 'page' && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
          {pageEntries.slice(0, 604).map((p) => {
            const target = surahs.find((s) => s.number === p.surah);
            return (
              <button
                key={p.page}
                type="button"
                onClick={() => target && onOpenSurah(target, p.ayah)}
                className="min-h-[60px] p-2.5 rounded-2xl bg-[var(--nq-sand)]/70 hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)]/70 text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
              >
                <span className="text-sm font-bold tabular-nums font-bengali text-[var(--nq-text)]">
                  {bn ? toBnDigits(p.page) : p.page}
                </span>
                <span className="text-[10.5px] font-bengali text-[var(--nq-muted)] truncate max-w-full">
                  {bn ? getSurahBnName(p.surah) : target?.englishName}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Quick Access Editor Sheet */}
      {quickEditOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'কুইক অ্যাক্সেস সূরা নির্বাচন' : 'Edit Quick Access'}
          className="fixed inset-0 z-[70] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setQuickEditOpen(false)}
            className="absolute inset-0 bg-black/45 cursor-pointer"
          />
          <div
            ref={quickEditRef}
            className="nq-sheet-up relative z-10 w-full md:max-w-md max-h-[78dvh] rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[var(--nq-sand)]/80 border-b border-[var(--nq-border)] flex items-center justify-between">
              <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
                {bn ? 'কুইক অ্যাক্সেস সূরা নির্বাচন' : 'Edit Quick Access'}
              </h3>
              <button
                type="button"
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setQuickEditOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand-strong)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 gap-1">
              {surahs.map((s) => {
                const checked = quickAccessSurahs.includes(s.number);
                return (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => toggleQuickSurah(s.number)}
                    className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-left font-bengali text-sm cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[var(--nq-sand)] font-bold text-[var(--nq-text)]'
                        : 'hover:bg-[var(--nq-sand)]/50 text-[var(--nq-text-secondary)]'
                    }`}
                  >
                    <span>
                      {bn ? toBnDigits(s.number) : s.number}.{' '}
                      {bn ? getSurahBnName(s.number, s.englishName) : s.englishName}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                        checked
                          ? 'bg-[var(--nq-brand)] border-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                          : 'border-[var(--nq-border)]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
