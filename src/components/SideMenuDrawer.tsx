import React, { useEffect, useRef } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Bug,
  CalendarDays,
  ChevronRight,
  Clock,
  Download,
  FileText,
  FolderKanban,
  HandHeart,
  Headphones,
  Heart,
  HelpCircle,
  Info,
  Languages,
  Library,
  Mail,
  MapPin,
  MoonStar,
  ScrollText,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { RECITERS } from '../data/reciters';
import { toBnDigits } from '../lib/tafhimData';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { AppTab, ReadingTheme, UiLang } from '../types';

export type SecondaryPageId =
  | 'settings'
  | 'downloads'
  | 'daily-ayah'
  | 'last-read'
  | 'quran-info'
  | 'shaan-e-nuzul'
  | 'qari-picker'
  | 'about-app'
  | 'about-tafsir'
  | 'privacy'
  | 'noorani'
  | 'hafezi'
  | 'tajweed-guide'
  | 'quranic-duas'
  | 'mosque-finder'
  | 'support'
  | 'projects'
  | 'bug-report'
  | 'acknowledgements'
  | 'contact'
  | 'help-us';

interface SideMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
  onChangeLang: (lang: UiLang) => void;
  theme: ReadingTheme;
  onOpenTab: (tab: AppTab) => void;
  onOpenPage: (page: SecondaryPageId) => void;
  onOpenShareQr: () => void;
  onOpenInfoPage: (id: string) => void;
}

export function SideMenuDrawer({
  open,
  onClose,
  uiLang,
  onChangeLang,
  theme,
  onOpenTab,
  onOpenPage,
  onOpenShareQr,
  onOpenInfoPage,
}: SideMenuDrawerProps) {
  const bn = uiLang === 'bn';
  const drawerRef = useRef<HTMLElement | null>(null);

  useDialogA11y(open, drawerRef, onClose);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const mainRows: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      id: 'settings',
      label: bn ? 'সেটিংস' : 'Settings',
      icon: <Settings className="w-5 h-5" />,
      onClick: () => onOpenPage('settings'),
    },
    {
      id: 'downloads',
      label: bn ? 'ডাউনলোড ম্যানেজার' : 'Download Manager',
      icon: <Download className="w-5 h-5" />,
      onClick: () => onOpenPage('downloads'),
    },
    {
      id: 'noorani',
      label: bn ? 'নূরানী মুসহাফ' : 'Noorani Mushaf',
      icon: <BookOpen className="w-5 h-5" />,
      onClick: () => onOpenPage('noorani'),
    },
    {
      id: 'hafezi',
      label: bn ? '১৫ লাইন হাফেজী মুসহাফ' : '15-Line Hafezi Mushaf',
      icon: <BookMarked className="w-5 h-5" />,
      onClick: () => onOpenPage('hafezi'),
    },
    {
      id: 'tajweed-guide',
      label: bn ? 'তাজবীদের নিয়ম ও ওয়াক্‌ফ' : 'Tajweed Rules & Waqf',
      icon: <Award className="w-5 h-5" />,
      onClick: () => onOpenPage('tajweed-guide'),
    },
    {
      id: 'quranic-duas',
      label: bn ? 'কুরআনিক দোয়াসমূহ' : 'Quranic Duas',
      icon: <HandHeart className="w-5 h-5" />,
      onClick: () => onOpenPage('quranic-duas'),
    },
    {
      id: 'shaan-e-nuzul',
      label: bn ? 'শানে নুযূল' : 'Revelation Context (Nuzul)',
      icon: <Sparkles className="w-5 h-5" />,
      onClick: () => onOpenPage('shaan-e-nuzul'),
    },
    {
      id: 'daily-ayah',
      label: bn ? 'আজকের আয়াত' : 'Daily Ayah',
      icon: <CalendarDays className="w-5 h-5" />,
      onClick: () => onOpenPage('daily-ayah'),
    },
    {
      id: 'last-read',
      label: bn ? 'সর্বশেষ পড়া' : 'Last Read',
      icon: <Clock className="w-5 h-5" />,
      onClick: () => onOpenPage('last-read'),
    },
    {
      id: 'hadith',
      label: bn ? 'হাদীস শরীফ (২৫টি কিতাব)' : 'Hadith (25 Books)',
      icon: <ScrollText className="w-5 h-5" />,
      onClick: () => onOpenTab('hadith'),
    },
    {
      id: 'library',
      label: bn ? 'ইসলামী লাইব্রেরি' : 'Islamic Library',
      icon: <Library className="w-5 h-5" />,
      onClick: () => onOpenTab('library'),
    },
    {
      id: 'reciters',
      label: bn ? `কারীগণ ও তিলাওয়াত (${toBnDigits(RECITERS.length)})` : `Reciters (${RECITERS.length})`,
      icon: <Headphones className="w-5 h-5" />,
      onClick: () => onOpenTab('reciters'),
    },
    {
      id: 'mosque-finder',
      label: bn ? 'নিকটস্থ মসজিদ খুঁজুন' : 'Mosque Finder',
      icon: <MapPin className="w-5 h-5" />,
      onClick: () => onOpenPage('mosque-finder'),
    },
    {
      id: 'lifestyle',
      label: bn ? 'ইসলামিক লাইফস্টাইল ও দোয়া' : 'Lifestyle & Duas',
      icon: <MoonStar className="w-5 h-5" />,
      onClick: () => onOpenTab('lifestyle'),
    },
  ];

  const otherRows: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      id: 'quran-info',
      label: bn ? 'কুরআনের তথ্য' : 'Quran Info',
      icon: <BookOpen className="w-5 h-5" />,
      onClick: () => onOpenPage('quran-info'),
    },
    {
      id: 'about-tafsir',
      label: bn ? 'তাফসীর সম্পর্কে (২৯টি)' : 'About Tafsirs (29)',
      icon: <FileText className="w-5 h-5" />,
      onClick: () => onOpenPage('about-tafsir'),
    },
    {
      id: 'support',
      label: bn ? 'সহযোগিতা করুন (সাদাকায়ে জারিয়াহ)' : 'Support Us',
      icon: <Heart className="w-5 h-5" />,
      onClick: () => onOpenPage('support'),
    },
    {
      id: 'projects',
      label: bn ? 'আমাদের প্রজেক্টসমূহ' : 'Our Projects',
      icon: <FolderKanban className="w-5 h-5" />,
      onClick: () => onOpenPage('projects'),
    },
    {
      id: 'bug-report',
      label: bn ? 'সমস্যা / বাগ রিপোর্ট' : 'Report a Bug',
      icon: <Bug className="w-5 h-5" />,
      onClick: () => onOpenPage('bug-report'),
    },
    {
      id: 'acknowledgements',
      label: bn ? 'কৃতজ্ঞতা ও উৎস' : 'Acknowledgements & Sources',
      icon: <Award className="w-5 h-5" />,
      onClick: () => onOpenPage('acknowledgements'),
    },
    {
      id: 'contact',
      label: bn ? 'যোগাযোগ করুন' : 'Contact Us',
      icon: <Mail className="w-5 h-5" />,
      onClick: () => onOpenPage('contact'),
    },
    {
      id: 'help-us',
      label: bn ? 'আমাদের সাহায্য করুন' : 'Help Us Grow',
      icon: <HelpCircle className="w-5 h-5" />,
      onClick: () => onOpenPage('help-us'),
    },
    {
      id: 'share-qr',
      label: bn ? 'অ্যাপ শেয়ার করুন (QR)' : 'Share App (QR)',
      icon: <Share2 className="w-5 h-5" />,
      onClick: () => onOpenShareQr(),
    },
    {
      id: 'privacy',
      label: bn ? 'প্রাইভেসি পলিসি' : 'Privacy Policy',
      icon: <ShieldCheck className="w-5 h-5" />,
      onClick: () => onOpenPage('privacy'),
    },
    {
      id: 'terms',
      label: bn ? 'ব্যবহারের শর্তাবলী' : 'Terms & Conditions',
      icon: <FileText className="w-5 h-5" />,
      onClick: () => onOpenInfoPage('terms'),
    },
    {
      id: 'copyright',
      label: bn ? 'কপিরাইট ও ডেটা লাইসেন্স' : 'Copyright & Data Sources',
      icon: <Award className="w-5 h-5" />,
      onClick: () => onOpenInfoPage('copyright'),
    },
    {
      id: 'about',
      label: bn ? 'আমাদের সম্পর্কে' : 'About Noorul Quran',
      icon: <Info className="w-5 h-5" />,
      onClick: () => onOpenPage('about-app'),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <button
        type="button"
        aria-label={bn ? 'মেনু বন্ধ করুন' : 'Close menu'}
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px] cursor-pointer"
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={bn ? 'প্রধান মেনু' : 'Main Menu'}
        className="nq-slide-left relative z-10 h-full w-[84vw] max-w-[330px] flex flex-col bg-[var(--nq-bg)] text-[var(--nq-text)] shadow-2xl border-r border-[var(--nq-border)] overflow-hidden"
      >
        {/* Top organic parchment header */}
        <div className="relative shrink-0 px-6 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-5 flex flex-col items-center">
          <button
            type="button"
            onClick={onClose}
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-3 w-11 h-11 rounded-full flex items-center justify-center text-[var(--nq-text-secondary)] hover:bg-[var(--nq-sand)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative flex items-center justify-center py-2">
            <div
              aria-hidden="true"
              className="absolute w-32 h-32 rounded-[42%_58%_54%_46%/48%_44%_56%_52%] bg-[var(--nq-sand)]"
            />
            <img
              src="/noorul-logo-round.png"
              alt="Noorul Quran"
              className="relative z-10 w-20 h-20 rounded-full object-contain shadow-md border-2 border-[var(--nq-brand)]/30 bg-[#052e24]"
            />
          </div>

          <h2 className={`mt-3 text-lg font-bold text-[var(--nq-text)] ${bn ? 'font-bengali' : 'font-sans'}`}>
            {bn ? 'নূরুল কুরআন' : 'Noorul Quran'}
          </h2>
          <p className={`text-xs text-[var(--nq-muted)] ${bn ? 'font-bengali' : 'font-sans'}`}>
            {bn ? 'সংস্করণ ১.০ · অফলাইন রেডি' : 'Version 1.0 · Offline Ready'}
          </p>
        </div>

        {/* Scrollable menu rows */}
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-5">
          <div className="space-y-1">
            <p className={`px-3 pb-1 text-xs font-semibold text-[var(--nq-muted)] ${bn ? 'font-bengali' : 'font-sans'}`}>
              {bn ? 'প্রধান মেনু' : 'Main Menu'}
            </p>
            {mainRows.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => {
                  onClose();
                  row.onClick();
                }}
                className="w-full min-h-[48px] px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left hover:bg-[var(--nq-sand)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <span className="text-[var(--nq-brand)] shrink-0">{row.icon}</span>
                  <span className={`text-[14.5px] font-semibold leading-snug ${bn ? 'font-bengali' : 'font-sans'}`}>
                    {row.label}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--nq-muted)] shrink-0" />
              </button>
            ))}
          </div>

          <div className="border-t border-[var(--nq-border)] pt-4 space-y-1">
            <p className={`px-3 pb-1 text-xs font-semibold text-[var(--nq-muted)] ${bn ? 'font-bengali' : 'font-sans'}`}>
              {bn ? 'অন্যান্য' : 'Other'}
            </p>
            {otherRows.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => {
                  onClose();
                  row.onClick();
                }}
                className="w-full min-h-[46px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left hover:bg-[var(--nq-sand)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <span className="text-[var(--nq-brand)] shrink-0">{row.icon}</span>
                  <span className={`text-[14.5px] font-semibold leading-snug ${bn ? 'font-bengali' : 'font-sans'}`}>
                    {row.label}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--nq-muted)] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Bottom quick language switcher */}
        <div className="shrink-0 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-[var(--nq-border)] bg-[var(--nq-sand)]/70 flex items-center justify-between gap-3">
          <span className={`flex items-center gap-2 text-xs font-semibold text-[var(--nq-text-secondary)] ${bn ? 'font-bengali' : 'font-sans'}`}>
            <Languages className="w-4 h-4 text-[var(--nq-brand)]" />
            {bn ? 'ভাষা' : 'Language'} · {theme === 'dark' ? (bn ? 'ডার্ক' : 'Dark') : theme === 'emerald' ? (bn ? 'এমেরাল্ড' : 'Emerald') : bn ? 'লাইট' : 'Light'}
          </span>
          <div className="flex items-center p-0.5 rounded-lg bg-[var(--nq-bg)] border border-[var(--nq-border)] text-xs font-bold">
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                uiLang === 'bn'
                  ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                  : 'text-[var(--nq-text-secondary)]'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                uiLang === 'en'
                  ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                  : 'text-[var(--nq-text-secondary)]'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
