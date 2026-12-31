import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Database,
  ExternalLink,
  Globe,
  History,
  Info,
  Lock,
  Menu,
  MessageSquare,
  Scale,
  ScrollText,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  INFO_GROUPS,
  INFO_PAGES,
  SOURCE_ITEMS,
  type InfoPageId,
} from '../lib/infoCenterData';
import { RECITERS } from '../data/reciters';
import { toBnDigits } from '../lib/tafhimData';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { UiLang } from '../types';

interface InfoModalProps {
  pageId: string | null;
  uiLang: UiLang;
  dark?: boolean;
  onSelectPage?: (pageId: string) => void;
  onClose: () => void;
}

interface SavedContactDraft {
  id: string;
  title: string;
  meta: string;
  body: string;
  createdAt: string;
}

const CONTACT_DRAFTS_STORAGE_KEY = 'noorul-quran-contact-drafts-v1';

function loadDrafts(): SavedContactDraft[] {
  try {
    const raw = localStorage.getItem(CONTACT_DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

function saveDrafts(list: SavedContactDraft[]) {
  try {
    localStorage.setItem(CONTACT_DRAFTS_STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore storage quota errors
  }
}

function getPageIcon(id: InfoPageId) {
  switch (id) {
    case 'about':
      return <Info className="w-4 h-4 shrink-0" />;
    case 'sources':
      return <Database className="w-4 h-4 shrink-0" />;
    case 'contact':
      return <MessageSquare className="w-4 h-4 shrink-0" />;
    case 'privacy-policy':
      return <Lock className="w-4 h-4 shrink-0" />;
    case 'terms':
      return <ScrollText className="w-4 h-4 shrink-0" />;
    case 'copyright':
      return <Scale className="w-4 h-4 shrink-0" />;
  }
}

export function InfoModal({ pageId, uiLang, dark = false, onSelectPage, onClose }: InfoModalProps) {
  const bn = uiLang === 'bn';

  const validPageId = useMemo<InfoPageId>(() => {
    const match = INFO_PAGES.find((p) => p.id === pageId);
    return match ? match.id : 'about';
  }, [pageId]);

  const [internalPage, setInternalPage] = useState<InfoPageId>(validPageId);
  const [navSearch, setNavSearch] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Contact form state
  const [drafts, setDrafts] = useState<SavedContactDraft[]>(() => loadDrafts());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactCategory, setContactCategory] = useState('General Inquiry');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactDraft, setContactDraft] = useState<SavedContactDraft | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const mobileNavRef = useRef<HTMLElement | null>(null);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  useDialogA11y(Boolean(pageId), modalPanelRef, onClose);
  useDialogA11y(Boolean(pageId) && mobileNavOpen, mobileNavRef, closeMobileNav);

  useEffect(() => {
    if (pageId) {
      const match = INFO_PAGES.find((p) => p.id === pageId);
      setInternalPage(match ? match.id : 'about');
      setMobileNavOpen(false);
    }
  }, [pageId]);

  useEffect(() => {
    if (!pageId) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [pageId]);

  if (!pageId) return null;

  const currentMeta = INFO_PAGES.find((p) => p.id === internalPage) || INFO_PAGES[0];
  const currentGroup = INFO_GROUPS.find((g) => g.id === currentMeta.group)!;
  const currentIndex = INFO_PAGES.findIndex((p) => p.id === currentMeta.id);
  const prevPage = currentIndex > 0 ? INFO_PAGES[currentIndex - 1] : null;
  const nextPage = currentIndex < INFO_PAGES.length - 1 ? INFO_PAGES[currentIndex + 1] : null;

  const navigateTo = (id: InfoPageId) => {
    setInternalPage(id);
    setMobileNavOpen(false);
    onSelectPage?.(id);
  };

  const handleCopy = (key: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
  };

  const recordDraft = (entry: SavedContactDraft) => {
    const updated = [entry, ...drafts].slice(0, 20);
    setDrafts(updated);
    saveDrafts(updated);
  };

  const removeDraft = (id: string) => {
    const updated = drafts.filter((s) => s.id !== id);
    setDrafts(updated);
    saveDrafts(updated);
  };

  const filteredNavPages = INFO_PAGES.filter((p) => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.labelBn.toLowerCase().includes(q) ||
      p.labelEn.toLowerCase().includes(q) ||
      p.descBn.toLowerCase().includes(q) ||
      p.descEn.toLowerCase().includes(q) ||
      p.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  const surfaceCard = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#f8f6f0] border-[#052e24]/10 text-[#052e24]';

  const inputClass = dark
    ? 'bg-[#101b17] border-[#d6b36a]/25 text-[#f5f2ea] placeholder:text-[#a8b3aa]/60 focus:border-[#d6b36a]'
    : 'bg-[#ffffff] border-[#052e24]/15 text-[#052e24] placeholder:text-[#777f79] focus:border-[#0b4635]';

  const chipIdle = dark
    ? 'bg-[#101b17] text-[#a8b3aa] border-[#d6b36a]/20 hover:text-[#f5f2ea]'
    : 'bg-[#f8f6f0] text-[#052e24]/80 border-[#052e24]/12 hover:bg-[#052e24]/6';

  const renderSidebarNav = () => (
    <div className="space-y-4">
      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
        <input
          type="text"
          value={navSearch}
          onChange={(e) => setNavSearch(e.target.value)}
          placeholder={bn ? 'বিষয় খুঁজুন...' : 'Search topics...'}
          className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none transition ${inputClass}`}
        />
      </div>

      {INFO_GROUPS.map((group) => {
        const items = filteredNavPages.filter((p) => p.group === group.id);
        if (items.length === 0) return null;
        return (
          <div key={group.id} className="space-y-1">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#777f79] dark:text-[#a8b3aa]">
              {bn ? group.labelBn : group.labelEn}
            </p>
            <div className="space-y-0.5">
              {items.map((item) => {
                const active = item.id === internalPage;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${
                      active
                        ? 'bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/40 shadow-xs'
                        : dark
                        ? 'text-[#f5f2ea]/85 hover:bg-white/6 border border-transparent'
                        : 'text-[#052e24]/85 hover:bg-[#052e24]/6 border border-transparent'
                    }`}
                  >
                    <span className={active ? 'text-[#f0d99a]' : 'text-[#d6b36a]'}>
                      {getPageIcon(item.id)}
                    </span>
                    <span className="truncate">{bn ? item.labelBn : item.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/65 backdrop-blur-sm animate-fade-in font-bengali"
    >
      <div
        className="absolute inset-0 cursor-pointer"
        onClick={onClose}
        aria-label="Close overlay"
      />

      <div
        ref={modalPanelRef}
        className={`relative z-10 w-full max-w-5xl h-[90dvh] max-h-[820px] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
          dark
            ? 'bg-[#080f0d] text-[#f5f2ea] border-[#d6b36a]/30'
            : 'bg-[#ffffff] text-[#052e24] border-[#d6b36a]/35'
        }`}
      >
        {/* Top Portal Header */}
        <header className="bg-[#052e24] text-[#f5f2ea] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 border-b border-[#d6b36a]/25 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-expanded={mobileNavOpen}
              aria-label={bn ? 'মেনু টগল করুন' : 'Toggle topics menu'}
              className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#f0d99a] cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="w-9 h-9 rounded-xl bg-[#d6b36a]/20 border border-[#d6b36a]/40 text-[#f0d99a] flex items-center justify-center shrink-0">
              {getPageIcon(currentMeta.id)}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#a8b3aa] truncate">
                <span>{bn ? 'সহায়তা ও তথ্য' : 'Help & Info'}</span>
                <ChevronRight className="w-3 h-3 opacity-60 shrink-0" />
                <span className="truncate">{bn ? currentGroup.labelBn : currentGroup.labelEn}</span>
              </div>
              <h2 className="font-bold text-base sm:text-lg text-[#f0d99a] truncate leading-tight">
                {bn ? currentMeta.labelBn : currentMeta.labelEn}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex text-[11px] text-[#a8b3aa] border border-white/15 rounded-lg px-2 py-1">
              Esc
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={bn ? 'বন্ধ করুন' : 'Close'}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#f0d99a] transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Body Layout */}
        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          {/* Desktop Sidebar */}
          <aside
            className={`hidden lg:flex flex-col w-68 shrink-0 border-r overflow-y-auto p-4 ${
              dark
                ? 'bg-[#0b1511] border-[#d6b36a]/20'
                : 'bg-[#f8f6f0] border-[#052e24]/10'
            }`}
          >
            {renderSidebarNav()}

            <div className="mt-auto pt-6">
              <div
                className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                  dark
                    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#a8b3aa]'
                    : 'bg-white border-[#052e24]/10 text-[#052e24]/80'
                }`}
              >
                <p className="font-bold text-[#052e24] dark:text-[#f0d99a] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#d6b36a]" />
                  <span>{bn ? 'গোপনীয়তা ও স্বচ্ছতা' : 'Privacy & Integrity'}</span>
                </p>
                <p className="leading-relaxed text-[11px]">
                  {bn
                    ? 'বিজ্ঞাপনমুক্ত, লগইনবিহীন এবং সম্পূর্ণ বিনামূল্যে ইসলামিক ডিজিটাল প্ল্যাটফর্ম।'
                    : 'Ad-free, account-free, and completely free digital Islamic platform.'}
                </p>
              </div>
            </div>
          </aside>

          {/* Mobile Drawer Navigation inside Modal */}
          {mobileNavOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={bn ? 'সকল বিভাগ' : 'All Topics'}
              className="lg:hidden absolute inset-0 z-20 flex"
            >
              <button
                type="button"
                aria-label="Close topics menu"
                onClick={() => setMobileNavOpen(false)}
                className="absolute inset-0 bg-black/45 cursor-pointer"
              />
              <aside
                ref={mobileNavRef}
                className={`relative z-10 w-72 max-w-[82%] h-full overflow-y-auto p-4 border-r shadow-2xl ${
                  dark
                    ? 'bg-[#0b1511] border-[#d6b36a]/25'
                    : 'bg-[#f8f6f0] border-[#052e24]/15'
                }`}
              >
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-current/10">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#d6b36a]">
                    {bn ? 'সকল বিভাগ' : 'All Topics'}
                  </span>
                  <button
                    type="button"
                    aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                    onClick={() => setMobileNavOpen(false)}
                    className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {renderSidebarNav()}
              </aside>
            </div>
          )}

          {/* Main Content Area */}
          <main className="flex-1 overflow-y-auto p-5 sm:p-7 lg:p-8 space-y-6 text-sm leading-relaxed">
            {/* Page Intro Header */}
            <div className="border-b border-current/10 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0b4635] dark:text-[#d6b36a] uppercase tracking-wider">
                  {bn ? currentGroup.labelBn : currentGroup.labelEn}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold mt-1">
                  {bn ? currentMeta.labelBn : currentMeta.labelEn}
                </h1>
                <p className="text-xs sm:text-sm text-[#777f79] dark:text-[#a8b3aa] mt-1">
                  {bn ? currentMeta.descBn : currentMeta.descEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className={`lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold w-fit cursor-pointer ${chipIdle}`}
              >
                <Menu className="w-3.5 h-3.5 text-[#d6b36a]" />
                <span>{bn ? 'অন্যান্য পেজ' : 'Browse Topics'}</span>
              </button>
            </div>

            {/* 1. ABOUT */}
            {internalPage === 'about' && (
              <div className="space-y-6">
                <div className="rounded-2xl p-6 bg-[#052e24] text-[#f5f2ea] islamic-pattern border border-[#d6b36a]/30 space-y-3">
                  <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-3xl text-[#f0d99a] leading-[1.9]">نُورُ الْقُرْآنِ الْكَرِيمِ</p>
                  <h2 className="text-2xl sm:text-3xl font-bold">{bn ? 'নূরুল কুরআন' : 'Noorul Quran'}</h2>
                  <p className="text-sm italic text-[#f0d99a]">
                    {bn ? '“কুরআনের আলোয় জীবন গড়ি।”' : '“Illuminate life with the light of the Quran.”'}
                  </p>
                  <p className="text-sm text-[#f5f2ea]/90 leading-relaxed max-w-2xl">
                    {bn
                      ? 'নূরুল কুরআন একটি আধুনিক ইসলামিক ডিজিটাল প্ল্যাটফর্ম, যার লক্ষ্য হলো পবিত্র আল-কুরআন অধ্যয়ন, অনুবাদ ও তাফসীর অনুধাবন, প্রখ্যাত কারীদের তিলাওয়াত শ্রবণ, হাদীস পাঠ এবং দৈনন্দিন ইসলামিক জীবনযাপনের প্রয়োজনীয় সরঞ্জামগুলোকে সহজ ও পরিচ্ছন্ন পরিবেশে একত্র করা।'
                      : 'Noorul Quran is a calm, editorial Islamic digital platform designed to unite Holy Quran reading, verified translations, Tafsir, renowned recitations, Hadith collections, and practical daily Islamic tools in one respectful interface.'}
                  </p>
                </div>

                {/* Real Platform Scope Highlights */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { value: bn ? '১১৪' : '114', label: bn ? 'সূরা (৬,২৩৬ আয়াত)' : 'Surahs (6,236 Ayahs)' },
                    { value: bn ? toBnDigits(RECITERS.length) : String(RECITERS.length), label: bn ? 'প্রখ্যাত কারী' : 'Quran Reciters' },
                    { value: bn ? '৬' : '6', label: bn ? 'মূল হাদীস গ্রন্থ' : 'Major Hadith Books' },
                    { value: bn ? '১২' : '12', label: bn ? 'লাইফস্টাইল টুল' : 'Lifestyle Modules' },
                  ].map((stat, i) => (
                    <div key={i} className={`rounded-2xl border p-4 text-center space-y-1 ${surfaceCard}`}>
                      <p className="text-2xl font-bold text-[#052e24] dark:text-[#f0d99a] tabular-nums">{stat.value}</p>
                      <p className="text-[11px] font-medium opacity-75">{stat.label}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className={`p-5 rounded-2xl border space-y-2.5 ${surfaceCard}`}>
                    <h3 className="font-bold text-base flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#d6b36a]" />
                      <span>{bn ? 'আমাদের ভিশন' : 'Our Vision'}</span>
                    </h3>
                    <p className="text-sm opacity-85 leading-relaxed">
                      {bn
                        ? 'বিজ্ঞাপন ও কোলাহলমুক্ত প্রযুক্তির মাধ্যমে প্রতিটি বাংলা ও ইংরেজি ভাষাভাষী পাঠকের কাছে পবিত্র কুরআন অধ্যয়নকে সহজ, প্রশান্ত ও অর্থবহ করে তোলা।'
                        : 'To make studying the Holy Quran calm, accessible, and deeply meaningful for Bengali and English readers through distraction-free technology.'}
                    </p>
                  </div>
                  <div className={`p-5 rounded-2xl border space-y-2.5 ${surfaceCard}`}>
                    <h3 className="font-bold text-base flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#d6b36a]" />
                      <span>{bn ? 'আমাদের মূল নীতিমালা' : 'Core Principles'}</span>
                    </h3>
                    <ul className="list-disc list-inside space-y-1 text-sm opacity-85">
                      <li>{bn ? 'কুরআন ও হাদীসের মূল টেক্সটের অবিকৃত সংরক্ষণ' : 'Unaltered preservation of sacred Arabic texts'}</li>
                      <li>{bn ? 'স্বচ্ছ তথ্যসূত্র ও প্রামাণিক API ব্যবহার' : 'Transparent attribution to verified sources'}</li>
                      <li>{bn ? 'বিজ্ঞাপনমুক্ত, অ্যাকাউন্টবিহীন ও গোপনীয়তা-সুরক্ষিত অভিজ্ঞতা' : 'Ad-free, account-free, privacy-respecting design'}</li>
                      <li>{bn ? 'মোবাইল ও ডেস্কটপ উভয়েই আরামদায়ক পঠন অভিজ্ঞতা' : 'Comfortable editorial reading on every device'}</li>
                    </ul>
                  </div>
                </div>

                {/* Developer Credit Card */}
                <div className="p-6 rounded-2xl border border-[#d6b36a]/30 bg-[#101b17] text-[#f5f2ea] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#d6b36a] text-[#052e24] font-bold text-xl flex items-center justify-center shrink-0">
                      GS
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="text-lg font-bold text-[#f0d99a]">Gazi Sayem Uddin Samir</h3>
                      <p className="text-xs text-[#a8b3aa]">
                        {bn ? 'ডিজাইন, আর্কিটেকচার ও ডেভেলপমেন্ট' : 'Design, Architecture & Development'}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#f5f2ea]/85">
                    {bn
                      ? 'নূরুল কুরআন প্ল্যাটফর্মটির সম্পূর্ণ ইউজার এক্সপেরিয়েন্স ডিজাইন, ফ্রন্টএন্ড-ব্যাকএন্ড স্থাপত্য এবং রক্ষণাবেক্ষণ পরিচালনা করছেন গাজী ছায়েম উদ্দিন সামির।'
                      : 'The UI/UX design, system architecture, and continuous maintenance of Noorul Quran are led by Gazi Sayem Uddin Samir.'}
                  </p>
                </div>
              </div>
            )}

            {/* 2. SOURCES & CREDITS */}
            {internalPage === 'sources' && (
              <div className="space-y-5">
                <p className="text-sm opacity-85">
                  {bn
                    ? 'নূরুল কুরআন প্ল্যাটফর্মে ব্যবহৃত প্রতিটি কুরআনিক টেক্সট, অনুবাদ, তাফসীর, হাদীস, অডিও ও প্রযুক্তির উৎস নিচে স্বচ্ছভাবে উপস্থাপন করা হলো।'
                    : 'Every sacred text, translation, Tafsir archive, Hadith collection, audio stream, and open-source tool used in Noorul Quran is transparently credited below.'}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {SOURCE_ITEMS.map((src, idx) => (
                    <div key={idx} className={`rounded-2xl border p-5 flex flex-col justify-between gap-3 ${surfaceCard}`}>
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-sm sm:text-base text-[#052e24] dark:text-[#f0d99a]">
                            {bn ? src.titleBn : src.titleEn}
                          </h3>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#d6b36a]/20 text-[#052e24] dark:text-[#f0d99a] shrink-0">
                            {bn ? src.licenseBn : src.licenseEn}
                          </span>
                        </div>
                        <p className="text-xs font-semibold opacity-90">
                          {bn ? 'উৎস:' : 'Provider:'} {src.provider}
                        </p>
                        <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                          {bn ? src.descBn : src.descEn}
                        </p>
                      </div>
                      {src.url && (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b4635] dark:text-[#f0d99a] hover:underline w-fit"
                        >
                          <span>{bn ? 'অফিসিয়াল সোর্স দেখুন' : 'Visit Official Source'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>

                <div className="p-5 rounded-2xl border border-[#d6b36a]/30 bg-[#052e24] text-[#f5f2ea] space-y-2">
                  <h4 className="text-sm font-bold text-[#f0d99a] flex items-center gap-2">
                    <BookMarked className="w-4 h-4" />
                    <span>{bn ? 'কৃতজ্ঞতা ও দোয়া' : 'Attribution & Gratitude'}</span>
                  </h4>
                  <p className="text-xs sm:text-sm text-[#f5f2ea]/85 leading-relaxed">
                    {bn
                      ? 'উম্মাহর উপকারার্থে যাঁরা উন্মুক্ত ইসলামিক ডেটাসেট, অনুবাদ, তাফসীর ও ওপেন-সোর্স প্রযুক্তি তৈরি ও রক্ষণাবেক্ষণ করে চলেছেন, তাঁদের সকলের প্রতি আন্তরিক কৃতজ্ঞতা।'
                      : 'We extend sincere gratitude to the scholars, translators, archivists, and open-source maintainers whose dedicated work makes authentic Islamic knowledge freely accessible.'}
                  </p>
                </div>
              </div>
            )}

            {/* 3. CONTACT US */}
            {internalPage === 'contact' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className={`rounded-2xl border p-5 space-y-2 ${surfaceCard}`}>
                    <h3 className="font-bold text-sm flex items-center gap-2">
                      <Info className="w-4 h-4 text-[#d6b36a]" />
                      <span>{bn ? 'প্রজেক্ট ও ডেভেলপার পরিচিতি' : 'Project & Developer'}</span>
                    </h3>
                    <p className="text-xs opacity-85">
                      {bn ? 'প্ল্যাটফর্ম: নূরুল কুরআন (Noorul Quran)' : 'Platform: Noorul Quran'}
                    </p>
                    <p className="text-xs opacity-85">
                      {bn ? 'ডেভেলপার: গাজী ছায়েম উদ্দিন সামির' : 'Developer: Gazi Sayem Uddin Samir'}
                    </p>
                  </div>
                  <div className={`rounded-2xl border p-5 space-y-2 ${surfaceCard}`}>
                    <h3 className="font-bold text-sm flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[#d6b36a]" />
                      <span>{bn ? 'কোন বিষয়ে লিখবেন?' : 'What Can You Write About?'}</span>
                    </h3>
                    <ul className="list-disc list-inside text-xs opacity-85 space-y-1">
                      <li>{bn ? 'সাধারণ প্রশ্ন, পরামর্শ ও মতামত' : 'General questions, ideas & feedback'}</li>
                      <li>{bn ? 'কনটেন্ট বা অনুবাদের মানোন্নয়ন প্রস্তাব' : 'Content & translation feedback'}</li>
                      <li>{bn ? 'কারিগরি সমস্যা ও সহযোগিতার প্রস্তাব' : 'Technical issues or collaboration'}</li>
                    </ul>
                  </div>
                </div>

                {contactDraft ? (
                  <div className={`rounded-2xl border border-[#d6b36a]/45 p-6 space-y-4 ${surfaceCard}`}>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-7 h-7 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-bold text-base">
                          {bn ? 'আপনার বার্তার খসড়া সংরক্ষিত হয়েছে!' : 'Your Message Draft Is Saved!'}
                        </h3>
                        <p className="text-xs opacity-75 mt-0.5">
                          {bn
                            ? 'বার্তাটি আপনার এই ডিভাইসে সংরক্ষিত রয়েছে। নিচের বাটন দিয়ে কপি করে নিতে পারবেন।'
                            : 'This draft is stored locally on your device. Use the button below to copy it.'}
                        </p>
                      </div>
                    </div>
                    <pre
                      className={`rounded-xl border p-3.5 whitespace-pre-wrap font-bengali text-xs leading-relaxed ${
                        dark ? 'bg-[#080f0d] border-[#d6b36a]/20' : 'bg-white border-[#052e24]/10'
                      }`}
                    >
                      {`${contactDraft.title}\n\n${contactDraft.body}`}
                    </pre>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleCopy('contact-draft', `${contactDraft.title}\n\n${contactDraft.body}`)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold hover:bg-[#0b4635] cursor-pointer transition"
                      >
                        {copiedKey === 'contact-draft' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'contact-draft' ? (bn ? 'কপি হয়েছে' : 'Copied') : (bn ? 'বার্তা কপি করুন' : 'Copy Message')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setContactDraft(null)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${chipIdle}`}
                      >
                        {bn ? 'নতুন বার্তা লিখুন' : 'Write Another'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!contactName.trim() || !contactMsg.trim()) return;
                      const body = [
                        `From: ${contactName.trim()}`,
                        contactEmail.trim() ? `Email: ${contactEmail.trim()}` : '',
                        `Category: ${contactCategory}`,
                        '',
                        contactMsg.trim(),
                      ]
                        .filter(Boolean)
                        .join('\n');
                      const entry: SavedContactDraft = {
                        id: `msg-${Date.now()}`,
                        title: contactSubject.trim() || contactCategory,
                        meta: contactCategory,
                        body,
                        createdAt: new Date().toLocaleDateString(bn ? 'bn-BD' : 'en-US'),
                      };
                      recordDraft(entry);
                      setContactDraft(entry);
                      setContactName('');
                      setContactEmail('');
                      setContactSubject('');
                      setContactMsg('');
                    }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold">{bn ? 'আপনার নাম *' : 'Your Name *'}</label>
                        <input
                          type="text"
                          required
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder={bn ? 'নাম লিখুন' : 'Enter your name'}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold">{bn ? 'ইমেইল (ঐচ্ছিক)' : 'Email (Optional)'}</label>
                        <input
                          type="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="name@example.com"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold">{bn ? 'বিভাগ' : 'Topic'}</label>
                        <select
                          value={contactCategory}
                          onChange={(e) => setContactCategory(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                        >
                          <option value="General Inquiry">{bn ? 'সাধারণ প্রশ্ন' : 'General Inquiry'}</option>
                          <option value="Technical Support">{bn ? 'প্রযুক্তিগত সহায়তা' : 'Technical Support'}</option>
                          <option value="Content Feedback">{bn ? 'কনটেন্ট মতামত' : 'Content Feedback'}</option>
                          <option value="Collaboration">{bn ? 'সহযোগিতা প্রস্তাব' : 'Collaboration'}</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold">{bn ? 'বিষয়' : 'Subject'}</label>
                        <input
                          type="text"
                          value={contactSubject}
                          onChange={(e) => setContactSubject(e.target.value)}
                          placeholder={bn ? 'বার্তার সংক্ষিপ্ত বিষয়' : 'Brief subject'}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold">{bn ? 'আপনার বার্তা *' : 'Message *'}</label>
                      <textarea
                        required
                        rows={4}
                        value={contactMsg}
                        onChange={(e) => setContactMsg(e.target.value)}
                        placeholder={bn ? 'বিস্তারিত লিখুন...' : 'Write your message here...'}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] font-bold text-sm shadow cursor-pointer transition inline-flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>{bn ? 'বার্তার খসড়া সংরক্ষণ করুন' : 'Save Message Draft'}</span>
                    </button>
                  </form>
                )}

                {drafts.length > 0 && (
                  <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${surfaceCard}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-sm flex items-center gap-2">
                        <History className="w-4 h-4 text-[#d6b36a]" />
                        <span>{bn ? 'সংরক্ষিত খসড়া (এই ডিভাইসে)' : 'Saved Drafts on This Device'}</span>
                      </h4>
                      <span className="text-[11px] opacity-65 tabular-nums">{drafts.length}</span>
                    </div>
                    <div className="space-y-2.5">
                      {drafts.map((item) => (
                        <div
                          key={item.id}
                          className={`rounded-xl border p-3.5 text-xs space-y-2 ${
                            dark ? 'bg-[#080f0d] border-[#d6b36a]/20' : 'bg-white border-[#052e24]/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-sm">{item.title}</p>
                              <p className="opacity-65">{item.meta} · {item.createdAt}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeDraft(item.id)}
                              aria-label={bn ? 'মুছে ফেলুন' : 'Delete draft'}
                              className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <pre className="whitespace-pre-wrap font-bengali text-xs opacity-85 leading-relaxed">
                            {item.body}
                          </pre>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.id, `${item.title}\n\n${item.body}`)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-current/15 hover:border-[#d6b36a] font-semibold cursor-pointer"
                          >
                            {copiedKey === item.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedKey === item.id ? (bn ? 'কপি হয়েছে' : 'Copied') : (bn ? 'কপি করুন' : 'Copy')}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. PRIVACY POLICY */}
            {internalPage === 'privacy-policy' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { icon: <Shield className="w-4 h-4 text-[#d6b36a]" />, bn: 'কোনো লগইন বা অ্যাকাউন্ট নেই', en: 'No Accounts or Sign-in' },
                    { icon: <Lock className="w-4 h-4 text-[#d6b36a]" />, bn: 'বিজ্ঞাপন ও ট্র্যাকিংমুক্ত', en: 'Zero Ads or Tracking' },
                    { icon: <Database className="w-4 h-4 text-[#d6b36a]" />, bn: 'সব ডেটা আপনার ডিভাইসেই থাকে', en: 'Local-Only Storage' },
                  ].map((item, i) => (
                    <div key={i} className={`rounded-2xl border p-4 flex items-center gap-2.5 text-xs font-bold ${surfaceCard}`}>
                      {item.icon}
                      <span>{bn ? item.bn : item.en}</span>
                    </div>
                  ))}
                </div>

                {[
                  {
                    hBn: '১. স্থানীয় ডেটা সংরক্ষণ (LocalStorage ও IndexedDB)',
                    hEn: '1. Local Browser Storage (LocalStorage & IndexedDB)',
                    pBn: 'আপনার বুকমার্ক, ফন্ট ও রিডিং সেটিংস, ভাষা/থিম পছন্দ, অফলাইনে সংরক্ষিত সূরার অডিও, তাসবিহ গণনা, দৈনিক আমল ট্র্যাকার এবং বার্তার খসড়া শুধুমাত্র আপনার ব্রাউজারেই সংরক্ষিত থাকে। এগুলো কোনো কেন্দ্রীয় সার্ভারে আপলোড হয় না।',
                    pEn: 'Bookmarks, typography preferences, language/theme choices, offline saved recitations, tasbih counts, daily habit tracking, and locally drafted messages stay solely inside your browser storage and are never uploaded to a central user database.',
                  },
                  {
                    hBn: '২. লোকেশন অনুমতি (ঐচ্ছিক)',
                    hEn: '2. Optional Location Permission',
                    pBn: 'নামাজের সময়সূচি ও কিবলা কম্পাস সঠিকভাবে নির্ণয়ের জন্য আপনি অনুমতি দিলে ব্রাউজার থেকে স্থানাঙ্ক নেওয়া হয়। আপনি চাইলে অনুমতি ছাড়াই শহর নির্বাচন করে ব্যবহার করতে পারবেন।',
                    pEn: 'Location coordinates are requested strictly when you choose to calculate local Prayer Times or Qibla direction, and remain optional.',
                  },
                  {
                    hBn: '৩. থার্ড-পার্টি API ও সিডিএন সংযোগ',
                    hEn: '3. External APIs & CDNs',
                    pBn: 'কুরআন/হাদীসের টেক্সট, অনুবাদ, শব্দার্থ, ফন্ট ও অডিও স্ট্রিমিং লোড করার জন্য যাচাইকৃত ওপেন সোর্স এপিআই ও অডিও সিডিএন ব্যবহৃত হয় (যেমন: AlQuran Cloud, Quran.com, EveryAyah, MP3Quran, Google Fonts)।',
                    pEn: 'Verified public APIs and CDNs (such as AlQuran Cloud, Quran.com, EveryAyah, MP3Quran, and Google Fonts) are accessed directly to stream audio, fonts, and reference texts.',
                  },
                  {
                    hBn: '৪. আপনার ডেটা নিয়ন্ত্রণ ও মুছে ফেলা',
                    hEn: '4. Controlling or Clearing Your Data',
                    pBn: 'আপনি যেকোনো সময় ব্রাউজারের সাইট সেটিংস থেকে LocalStorage ও IndexedDB পরিষ্কার করে সংরক্ষিত সব তথ্য মুছে ফেলতে পারবেন।',
                    pEn: 'You may erase all locally stored bookmarks, offline audio, and preferences anytime through your browser site settings.',
                  },
                ].map((sec, i) => (
                  <div key={i} className={`rounded-2xl border p-5 space-y-1.5 ${surfaceCard}`}>
                    <h3 className="font-bold text-sm sm:text-base text-[#052e24] dark:text-[#f0d99a]">
                      {bn ? sec.hBn : sec.hEn}
                    </h3>
                    <p className="text-sm opacity-85 leading-relaxed">{bn ? sec.pBn : sec.pEn}</p>
                  </div>
                ))}
              </div>
            )}

            {/* 5. TERMS & CONDITIONS */}
            {internalPage === 'terms' && (
              <div className="space-y-4">
                {[
                  {
                    hBn: '১. প্ল্যাটফর্মের উদ্দেশ্য',
                    hEn: '1. Purpose of the Platform',
                    pBn: 'নূরুল কুরআন সম্পূর্ণ অবৈতনিক, অলাভজনক ও শিক্ষামূলক ইসলামিক প্ল্যাটফর্ম, যা পবিত্র কুরআন-হাদীস অধ্যয়ন ও দৈনন্দিন ইবাদতকে সহজ করার জন্য নির্মিত।',
                    pEn: 'Noorul Quran is a free, non-commercial, educational Islamic resource created to support Quran/Hadith study and daily practice.',
                  },
                  {
                    hBn: '২. পবিত্র টেক্সটের সম্মান ও অখণ্ডতা',
                    hEn: '2. Respect for Sacred Texts',
                    pBn: 'কুরআন ও হাদীসের আরবি টেক্সট, আয়াত নম্বর বা রেফারেন্স কোনো অবস্থাতেই বিকৃত করে প্রচার করা যাবে না। উদ্ধৃতির সময় মূল উৎস উল্লেখ করার অনুরোধ করা হচ্ছে।',
                    pEn: 'Arabic verses, Ayah numbering, and Hadith references must never be altered or misrepresented. Please cite authentic sources when sharing excerpts.',
                  },
                  {
                    hBn: '৩. নির্ভুলতা ও যাচাইকরণ',
                    hEn: '3. Accuracy & Verification',
                    pBn: 'আমরা নির্ভরযোগ্য উৎস থেকে তথ্য সংগ্রহের সর্বোচ্চ চেষ্টা করি। তবে কোনো মুদ্রণ বা প্রযুক্তিগত ত্রুটি নজরে এলে অনুগ্রহ করে "যোগাযোগ করুন" পেজে জানান এবং প্রয়োজনে নির্ভরযোগ্য আলেম বা মুসহাফের সাথে মিলিয়ে নিন।',
                    pEn: 'While we carefully source content from trusted archives, please note any suspected typographical or audio issue via the Contact page and cross-check critical matters with qualified scholars.',
                  },
                  {
                    hBn: '৪. বাণিজ্যিক ব্যবহার নিষিদ্ধ ও সেবার পরিবর্তন',
                    hEn: '4. Non-Commercial Use & Availability',
                    pBn: 'প্ল্যাটফর্মটির কোনো অংশ বিজ্ঞাপন, অর্থ উপার্জন বা অননুমোদিত বাণিজ্যিক কাজে ব্যবহার করা যাবে না। মানোন্নয়নের স্বার্থে ফিচার বা বাহ্যিক এপিআই সংযোগ সময়ের সাথে হালনাগাদ হতে পারে।',
                    pEn: 'Content and UI may not be repackaged for ads or unauthorized commercial sale. Features and external API integrations may evolve as the platform improves.',
                  },
                ].map((sec, i) => (
                  <div key={i} className={`rounded-2xl border p-5 space-y-1.5 ${surfaceCard}`}>
                    <h3 className="font-bold text-sm sm:text-base text-[#052e24] dark:text-[#f0d99a]">
                      {bn ? sec.hBn : sec.hEn}
                    </h3>
                    <p className="text-sm opacity-85 leading-relaxed">{bn ? sec.pBn : sec.pEn}</p>
                  </div>
                ))}
              </div>
            )}

            {/* 6. COPYRIGHT */}
            {internalPage === 'copyright' && (
              <div className="space-y-5">
                <div className={`rounded-2xl border p-5 space-y-2 ${surfaceCard}`}>
                  <h3 className="font-bold text-base text-[#052e24] dark:text-[#f0d99a]">
                    {bn ? '© ২০২৬ নূরুল কুরআন — সর্বস্বত্ব সংরক্ষিত' : '© 2026 Noorul Quran — All Rights Reserved'}
                  </h3>
                  <p className="text-sm opacity-85 leading-relaxed">
                    {bn
                      ? 'নূরুল কুরআনের ইন্টারফেস ডিজাইন, কোড আর্কিটেকচার এবং ব্র্যান্ড পরিচয় গাজী ছায়েম উদ্দিন সামিরের তত্ত্বাবধানে নির্মিত। বাহ্যিক ইসলামিক কনটেন্ট ও অডিও নিজ নিজ মূল প্রকাশক ও অধিকারধারীদের অধীনে সংরক্ষিত।'
                      : 'The interface design, architecture, and branding of Noorul Quran are maintained by Gazi Sayem Uddin Samir. External sacred texts, translations, and audio remain credited to their respective publishers and open archives.'}
                  </p>
                </div>

                <div className={`rounded-2xl border overflow-hidden ${surfaceCard}`}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-[#052e24] text-[#f0d99a]">
                        <tr>
                          <th className="px-4 py-3 font-bold">{bn ? 'উপাদান' : 'Asset'}</th>
                          <th className="px-4 py-3 font-bold">{bn ? 'মূল উৎস / মালিকানা' : 'Source / Attribution'}</th>
                          <th className="px-4 py-3 font-bold">{bn ? 'ব্যবহারের নীতি' : 'Usage Note'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-current/10">
                        <tr>
                          <td className="px-4 py-3 font-semibold">{bn ? 'আরবি কুরআন টেক্সট' : 'Arabic Quran Text'}</td>
                          <td className="px-4 py-3 opacity-85">Tanzil Project & AlQuran Cloud</td>
                          <td className="px-4 py-3 opacity-80">{bn ? 'অবিকৃত ও ক্রেডিটসহ' : 'Unaltered with attribution'}</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 font-semibold">{bn ? 'অনুবাদ ও তাফসীর' : 'Translations & Tafsir'}</td>
                          <td className="px-4 py-3 opacity-85">Quran.com, Tafsir API & Tafhimul Quran</td>
                          <td className="px-4 py-3 opacity-80">{bn ? 'শিক্ষামূলক ও অধ্যয়নমূলক' : 'Educational study'}</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 font-semibold">{bn ? 'অডিও তিলাওয়াত' : 'Audio Recitations'}</td>
                          <td className="px-4 py-3 opacity-85">EveryAyah & MP3Quran CDN</td>
                          <td className="px-4 py-3 opacity-80">{bn ? 'সংশ্লিষ্ট কারী ও CDN স্বত্ব' : 'Respective reciters & CDNs'}</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 font-semibold">{bn ? 'হাদীস কালেকশন' : 'Hadith Collections'}</td>
                          <td className="px-4 py-3 opacity-85">Fawaz Ahmed Hadith API</td>
                          <td className="px-4 py-3 opacity-80">{bn ? 'ওপেন JSON সংস্করণ' : 'Open JSON edition'}</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 font-semibold">{bn ? 'UI ও অ্যাপ্লিকেশন কোড' : 'UI & App Code'}</td>
                          <td className="px-4 py-3 opacity-85">Noorul Quran / Gazi Sayem Uddin Samir</td>
                          <td className="px-4 py-3 opacity-80">{bn ? 'অব্যবসায়িক ও শিক্ষামূলক ব্যবহার' : 'Non-commercial educational use'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Related Topics & Prev/Next Bar */}
            <div className="pt-4 border-t border-current/10 space-y-4">
              {currentMeta.related.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#777f79] dark:text-[#a8b3aa]">
                    {bn ? 'সম্পর্কিত পেজসমূহ' : 'Related Topics'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {currentMeta.related.map((rid) => {
                      const rm = INFO_PAGES.find((p) => p.id === rid);
                      if (!rm) return null;
                      return (
                        <button
                          key={rid}
                          type="button"
                          onClick={() => navigateTo(rid)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold hover:border-[#d6b36a] transition cursor-pointer ${chipIdle}`}
                        >
                          <span className="text-[#d6b36a]">{getPageIcon(rid)}</span>
                          <span>{bn ? rm.labelBn : rm.labelEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                {prevPage ? (
                  <button
                    type="button"
                    onClick={() => navigateTo(prevPage.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition hover:border-[#d6b36a] ${chipIdle}`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#d6b36a]" />
                    <span className="truncate max-w-[140px] sm:max-w-[220px]">
                      {bn ? prevPage.labelBn : prevPage.labelEn}
                    </span>
                  </button>
                ) : (
                  <span />
                )}

                {nextPage ? (
                  <button
                    type="button"
                    onClick={() => navigateTo(nextPage.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition hover:border-[#d6b36a] ${chipIdle}`}
                  >
                    <span className="truncate max-w-[140px] sm:max-w-[220px]">
                      {bn ? nextPage.labelBn : nextPage.labelEn}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#d6b36a]" />
                  </button>
                ) : (
                  <span />
                )}
              </div>
            </div>
          </main>
        </div>

        {/* Minimal Footer */}
        <footer
          className={`px-5 py-3 border-t flex items-center justify-between gap-3 text-xs shrink-0 ${
            dark
              ? 'bg-[#0b1511] border-[#d6b36a]/20 text-[#a8b3aa]'
              : 'bg-[#f8f6f0] border-[#052e24]/10 text-[#052e24]/75'
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            <BookOpen className="w-3.5 h-3.5 text-[#d6b36a] shrink-0" />
            <span className="truncate">
              {bn ? 'নূরুল কুরআন · তথ্য ও সহায়তা কেন্দ্র' : 'Noorul Quran · Help & Information Center'}
            </span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] font-bold text-xs cursor-pointer transition shrink-0"
          >
            {bn ? 'বন্ধ করুন' : 'Close'}
          </button>
        </footer>
      </div>
    </div>
  );
}
