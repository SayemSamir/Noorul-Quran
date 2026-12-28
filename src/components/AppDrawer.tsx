import React, { useEffect, useState, useRef } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronRight,
  HardDrive,
  Headphones,
  HelpCircle,
  Languages,
  Library,
  Minus,
  Moon,
  MoonStar,
  Plus,
  ScrollText,
  Sun,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import type { AppTab, ReadingTheme, UiLang } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface AppDrawerProps {
  open: boolean;
  onClose: () => void;
  tab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  uiLang: UiLang;
  onChangeLang: (lang: UiLang) => void;
  theme: ReadingTheme;
  onToggleTheme: () => void;
  playerVisible: boolean;
  onTogglePlayer: () => void;
  arabicSize: number;
  onChangeArabicSize: (size: number) => void;
  bookmarksCount: number;
  offlineAudioCount?: number;
  onOpenOfflineManager?: () => void;
  onOpenInfoPage: (pageId: string) => void;
}

export function AppDrawer({
  open,
  onClose,
  tab,
  onSelectTab,
  uiLang,
  onChangeLang,
  theme,
  onToggleTheme,
  playerVisible,
  onTogglePlayer,
  arabicSize,
  onChangeArabicSize,
  bookmarksCount,
  offlineAudioCount = 0,
  onOpenOfflineManager,
  onOpenInfoPage,
}: AppDrawerProps) {
  const bn = uiLang === 'bn';
  const dark = theme === 'dark';
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const navRows: Array<{
    id: AppTab;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: 'quran',
      label: bn ? 'আল-কুরআন (১১৪ সূরা)' : 'Holy Quran (114 Surahs)',
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      id: 'reciters',
      label: bn ? 'কারীগণ (৭১ জন)' : 'Reciters (71)',
      icon: <Headphones className="w-4 h-4" />,
    },
    {
      id: 'hadith',
      label: bn ? 'হাদীস শরীফ' : 'Hadith Collection',
      icon: <ScrollText className="w-4 h-4" />,
    },
    {
      id: 'library',
      label: bn ? 'ইসলামিক লাইব্রেরি' : 'Islamic Library',
      icon: <Library className="w-4 h-4" />,
    },
    {
      id: 'lifestyle',
      label: bn ? 'ইসলামিক লাইফস্টাইল' : 'Islamic Lifestyle',
      icon: <MoonStar className="w-4 h-4" />,
    },
    {
      id: 'bookmarks',
      label: bn ? 'বুকমার্কের তালিকা' : 'Saved Bookmarks',
      icon: <Bookmark className="w-4 h-4" />,
      badge: String(bookmarksCount),
    },
  ];

  const helpItems = [
    { labelBn: 'নূরুল কুরআন সম্পর্কে', labelEn: 'About Noorul Quran', id: 'about' },
    { labelBn: 'প্রজেক্ট আপডেট', labelEn: 'Project Updates', id: 'updates' },
    { labelBn: 'তথ্যসূত্র ও কৃতজ্ঞতা', labelEn: 'Sources & Credits', id: 'sources' },
    { labelBn: 'সাহায্য কেন্দ্র', labelEn: 'Help Center', id: 'help' },
    { labelBn: 'জিজ্ঞাসা (FAQ)', labelEn: 'FAQ', id: 'faq' },
    { labelBn: 'ফিচার অনুরোধ', labelEn: 'Request a Feature', id: 'feature-request' },
    { labelBn: 'যোগাযোগ করুন', labelEn: 'Contact Us', id: 'contact' },
    { labelBn: 'কনটেন্ট সংশোধনের অনুরোধ', labelEn: 'Report a Content Error', id: 'report-error' },
  ];

  const rowClass = dark
    ? 'bg-[#0e2a1f] border-[#d4af37]/20 text-[#f5efe2] hover:border-[#d4af37]/45'
    : 'bg-white border-[#063120]/10 text-[#142921] hover:border-[#063120]/25';

  const iconBoxClass = dark ? 'bg-[#173f30] text-[#f0d784]' : 'bg-[#e8f1ed] text-[#0b4b33]';

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px] cursor-pointer"
      />

      <aside
        className={`relative z-10 h-full w-[82vw] max-w-[320px] sm:w-[352px] sm:max-w-[46vw] flex flex-col shadow-2xl overflow-hidden ${
          dark ? 'bg-[#071b13] text-[#f5efe2]' : 'bg-[#f4efe3] text-[#142921]'
        }`}
      >
        <div className="relative shrink-0 bg-[#123c2d] text-[#f8f4ea] px-5 pt-7 pb-6 flex flex-col items-center justify-center border-b border-[#d4af37]/30">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="absolute top-3.5 right-3.5 p-2 rounded-full text-emerald-100/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border-2 border-[#d4af37] shadow-lg bg-[#0a2b1f] flex items-center justify-center">
            <img
              src="/icons/mipmap-xxxhdpi/ic_launcher.png"
              alt="Noorul Quran"
              className="w-full h-full rounded-full object-cover"
            />
          </div>
          <p className="font-arabic text-lg text-[#f0d784] mt-3 leading-none">নُورُ الْقُرْآنِ</p>
          <h2 className="text-base font-bold text-[#f8f4ea] mt-1 font-bengali">
            {bn ? 'নূরুল কুরআন' : 'Noorul Quran'}
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-2.5">
          <PWAInstallButton uiLang={uiLang} variant="drawer" dark={dark} />
          {navRows.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`w-full rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 transition cursor-pointer shadow-xs ${
                  active ? 'bg-[#0b4b33] border-[#d4af37]/60 text-[#f8f4ea]' : rowClass
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#d4af37] text-[#063120]' : iconBoxClass
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="text-sm font-semibold truncate font-bengali">{item.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {item.badge && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        active
                          ? 'bg-white/15 text-[#f0d784]'
                          : dark
                          ? 'bg-white/10 text-[#f0d784]'
                          : 'bg-[#063120]/8 text-[#063120]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 opacity-50" />
                </span>
              </button>
            );
          })}

          {/* Help & Information Accordion in Mobile Drawer */}
          <div className={`rounded-2xl border overflow-hidden shadow-xs ${rowClass}`}>
            <button
              type="button"
              onClick={() => setHelpOpen((v) => !v)}
              className="w-full px-3.5 py-3 flex items-center justify-between gap-3 cursor-pointer"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBoxClass}`}>
                  <HelpCircle className="w-4 h-4" />
                </span>
                <span className="text-sm font-semibold font-bengali">
                  {bn ? 'সহায়তা ও তথ্য' : 'Help & Information'}
                </span>
              </span>
              <ChevronRight
                className={`w-4 h-4 opacity-70 transition-transform ${helpOpen ? 'rotate-90' : ''}`}
              />
            </button>
            {helpOpen && (
              <div
                className={`px-3 pb-3 pt-1 space-y-1.5 border-t text-xs font-bengali ${
                  dark ? 'border-[#d4af37]/20 bg-[#061811]/50' : 'border-[#063120]/10 bg-[#f8f5ee]'
                }`}
              >
                {helpItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenInfoPage(item.id);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl transition cursor-pointer flex items-center justify-between ${
                      dark ? 'hover:bg-white/10 text-emerald-100/90' : 'hover:bg-[#063120]/8 text-[#142921]'
                    }`}
                  >
                    <span>{bn ? item.labelBn : item.labelEn}</span>
                    <ChevronRight className="w-3 h-3 opacity-40" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 space-y-2.5">
            <div
              className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xs ${rowClass}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBoxClass}`}>
                  <Languages className="w-4 h-4" />
                </span>
                <span className="text-sm font-semibold font-bengali truncate">
                  {bn ? 'ভাষা' : 'Language'}
                </span>
              </span>
              <div
                className={`flex items-center rounded-xl p-1 text-xs font-bold shrink-0 ${
                  dark ? 'bg-[#061811]' : 'bg-[#ede8dc]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onChangeLang('bn')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    uiLang === 'bn' ? 'bg-[#0b4b33] text-[#f8f4ea] shadow' : 'opacity-65'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    uiLang === 'en' ? 'bg-[#0b4b33] text-[#f8f4ea] shadow' : 'opacity-65'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-xs cursor-pointer ${rowClass}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBoxClass}`}>
                  {dark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                </span>
                <span className="text-sm font-semibold font-bengali">
                  {bn ? 'ডার্ক মোড' : 'Dark Mode'}
                </span>
              </span>
              <span
                className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                  dark ? 'bg-[#d4af37] justify-end' : 'bg-slate-300 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </span>
            </button>

            <button
              type="button"
              onClick={onTogglePlayer}
              className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-xs cursor-pointer ${rowClass}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBoxClass}`}>
                  <Volume2 className="w-4 h-4" />
                </span>
                <span className="text-sm font-semibold font-bengali">
                  {bn ? 'অডিও প্লেয়ার' : 'Audio Player'}
                </span>
              </span>
              <span
                className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                  playerVisible ? 'bg-[#0b4b33] justify-end' : 'bg-slate-300 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </span>
            </button>

            {onOpenOfflineManager && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOfflineManager();
                }}
                className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-xs cursor-pointer ${rowClass}`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBoxClass}`}>
                    <HardDrive className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-semibold font-bengali truncate">
                    {bn ? 'অফলাইন অডিও' : 'Offline Audio'}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      dark ? 'bg-white/10 text-[#f0d784]' : 'bg-[#063120]/8 text-[#063120]'
                    }`}
                  >
                    {offlineAudioCount}
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-50" />
                </span>
              </button>
            )}

            <div
              className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xs ${rowClass}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBoxClass}`}>
                  <Type className="w-4 h-4" />
                </span>
                <span className="text-sm font-semibold font-bengali truncate">
                  {bn ? 'আরবি ফন্ট' : 'Arabic Size'}
                </span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeArabicSize(Math.max(20, arabicSize - 2))}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                    dark ? 'bg-white/10 hover:bg-white/20' : 'bg-[#ede8dc] hover:bg-[#e1d9c6]'
                  }`}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold w-8 text-center tabular-nums">{arabicSize}</span>
                <button
                  type="button"
                  onClick={() => onChangeArabicSize(Math.min(48, arabicSize + 2))}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                    dark ? 'bg-white/10 hover:bg-white/20' : 'bg-[#ede8dc] hover:bg-[#e1d9c6]'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <footer
          className={`shrink-0 px-4 py-3 text-center text-[11px] font-medium border-t font-bengali ${
            dark
              ? 'bg-[#0b271c] border-[#d4af37]/20 text-emerald-100/70'
              : 'bg-[#d9e7e0] border-[#063120]/10 text-[#123c2d]'
          }`}
        >
          {bn ? 'নূরুল কুরআন · মোবাইল, ট্যাবলেট ও ডেস্কটপ সংস্করণ' : 'Noorul Quran · Mobile, Tablet & Desktop'}
        </footer>
      </aside>
    </div>
  );
}
