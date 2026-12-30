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
import { INFO_GROUPS, INFO_PAGES } from '../lib/infoCenterData';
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

  const rowClass = dark
    ? 'bg-[#080f0d] border-[#d6b36a]/20 text-[#f5f2ea] hover:border-[#d6b36a]/40'
    : 'bg-white border-black/8 text-[#052e24] hover:border-[#d6b36a]/30';

  const iconBoxClass = dark ? 'bg-[#101b17] text-[#f0d99a]' : 'bg-[#f8f6f0] text-[#052e24]';

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px] cursor-pointer"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={bn ? 'প্রধান মেনু' : 'Main menu'}
        className={`relative z-10 h-full w-[85vw] max-w-[330px] sm:w-[352px] sm:max-w-[46vw] flex flex-col shadow-2xl overflow-hidden ${
          dark ? 'bg-[#101b17] text-[#f5f2ea]' : 'bg-[#f8f6f0] text-[#052e24]'
        }`}
      >
        <div className={`relative shrink-0 text-[#f5f2ea] px-5 pt-[calc(1.75rem+env(safe-area-inset-top))] pb-6 flex flex-col items-center justify-center border-b border-[#d6b36a]/25 ${dark ? 'bg-[#080f0d]' : 'bg-[#052e24]'}`}>
          <button
            type="button"
            onClick={onClose}
            aria-label={bn ? 'মেনু বন্ধ করুন' : 'Close drawer'}
            className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-3 w-11 h-11 rounded-full text-[#a8b3aa] hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-0.5 border-2 border-[#d6b36a]/80 shadow-lg bg-[#052e24] flex items-center justify-center overflow-hidden">
            <img
              src="/noorul-logo-round.png"
              alt="Noorul Quran"
              className="w-full h-full rounded-full object-contain"
            />
          </div>
          <p dir="rtl" lang="ar" className="font-arabic text-lg text-[#f0d99a] mt-3 leading-[1.8]">نُورُ الْقُرْآنِ</p>
          <h2 className="text-base font-bold text-[#f5f2ea] mt-1 font-bengali">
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
                  active ? 'bg-[#080f0d] border-[#d6b36a]/60 text-[#f5f2ea]' : rowClass
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#d6b36a] text-[#052e24]' : iconBoxClass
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
                          ? 'bg-white/15 text-[#f0d99a]'
                          : dark
                          ? 'bg-white/10 text-[#f0d99a]'
                          : 'bg-black/5 text-[#052e24]'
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
                className={`px-3 pb-3 pt-2 space-y-3 border-t text-xs font-bengali ${
                  dark ? 'border-[#d6b36a]/20 bg-[#080f0d]/50' : 'border-[#052e24]/10 bg-[#f8f5ee]'
                }`}
              >
                {INFO_GROUPS.map((group) => (
                  <div key={group.id} className="space-y-1">
                    <p className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#777f79] dark:text-[#a8b3aa]">
                      {bn ? group.labelBn : group.labelEn}
                    </p>
                    <div className="space-y-0.5">
                      {INFO_PAGES.filter((p) => p.group === group.id).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenInfoPage(item.id);
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-xl transition cursor-pointer flex items-center justify-between gap-2 ${
                            dark ? 'hover:bg-white/10 text-[#f5f2ea]/90' : 'hover:bg-[#101b17]/8 text-[#052e24]'
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block font-semibold truncate">
                              {bn ? item.labelBn : item.labelEn}
                            </span>
                            <span className="block text-[10.5px] opacity-65 truncate">
                              {bn ? item.descBn : item.descEn}
                            </span>
                          </span>
                          <ChevronRight className="w-3 h-3 opacity-40 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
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
                  dark ? 'bg-[#080f0d]' : 'bg-[#ede8dc]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onChangeLang('bn')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    uiLang === 'bn' ? 'bg-[#101b17] text-[#f5f2ea] shadow' : 'opacity-65'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    uiLang === 'en' ? 'bg-[#101b17] text-[#f5f2ea] shadow' : 'opacity-65'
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
                  dark ? 'bg-[#d6b36a] justify-end' : 'bg-slate-300 justify-start'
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
                  playerVisible ? 'bg-[#101b17] justify-end' : 'bg-slate-300 justify-start'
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
                    {bn ? 'অফলাইন সেন্টার' : 'Offline Center'}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      dark ? 'bg-white/10 text-[#f0d99a]' : 'bg-[#101b17]/8 text-[#0b4635]'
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
                  aria-label={bn ? 'আরবি ফন্ট ছোট করুন' : 'Decrease Arabic font size'}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer ${
                    dark ? 'bg-white/10 hover:bg-white/20' : 'bg-[#ede8dc] hover:bg-[#e1d9c6]'
                  }`}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold w-8 text-center tabular-nums">{arabicSize}</span>
                <button
                  type="button"
                  onClick={() => onChangeArabicSize(Math.min(48, arabicSize + 2))}
                  aria-label={bn ? 'আরবি ফন্ট বড় করুন' : 'Increase Arabic font size'}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer ${
                    dark ? 'bg-white/10 hover:bg-white/20' : 'bg-[#ede8dc] hover:bg-[#e1d9c6]'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <footer
          className={`shrink-0 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-center text-[11px] font-medium border-t font-bengali ${
            dark
              ? 'bg-[#080f0d] border-[#d6b36a]/20 text-[#a8b3aa]'
              : 'bg-[#f8f6f0] border-[#052e24]/10 text-[#052e24]/75'
          }`}
        >
          {bn ? 'নূরুল কুরআন · মোবাইল, ট্যাবলেট ও ডেস্কটপ সংস্করণ' : 'Noorul Quran · Mobile, Tablet & Desktop'}
        </footer>
      </aside>
    </div>
  );
}
