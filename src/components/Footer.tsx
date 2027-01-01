import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  Headphones,
  HelpCircle,
  Languages,
  Moon,
  MoonStar,
  Smartphone,
  Sun,
} from 'lucide-react';
import type { AppTab, ReadingTheme, UiLang } from '../types';
import type { LifestyleModuleId } from '../features/islamic-lifestyle/shared/types';
import { RECITERS } from '../data/reciters';
import { HEADER_HELP_IDS, INFO_PAGES } from '../lib/infoCenterData';
import { formatExactCatalogCount } from '../lib/libraryCatalogStats';
import { fetchLatestNoorulRelease, formatApkSize, type GithubReleaseInfo } from '../lib/githubRelease';
import { toBnDigits } from '../lib/tafhimData';

interface FooterProps {
  uiLang: UiLang;
  dark?: boolean;
  theme?: ReadingTheme;
  onSelectTab: (tab: AppTab) => void;
  onOpenInfoPage: (pageId: string) => void;
  onToggleLang?: () => void;
  onToggleDark?: () => void;
  onOpenOfflineAudio?: () => void;
  onOpenTafsirCenter?: () => void;
  onOpenWordByWord?: () => void;
  onOpenLifestyleModule?: (moduleId: LifestyleModuleId, subTab?: string) => void;
}

const FOOTER_VERSE = {
  ar: 'إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ',
  bn: 'নিশ্চয়ই এই কুরআন এমন পথ দেখায়, যা সবচেয়ে সরল ও সুদৃঢ়।',
  en: "Indeed, this Qur'an guides to that which is most suitable.",
  refBn: 'সূরা আল-ইসরা · ১৭:৯',
  refEn: 'Surah Al-Isra · 17:9',
};

export function Footer({
  uiLang,
  dark = false,
  theme,
  onSelectTab,
  onOpenInfoPage,
  onToggleLang,
  onToggleDark,
  onOpenOfflineAudio,
  onOpenTafsirCenter,
  onOpenWordByWord,
  onOpenLifestyleModule,
}: FooterProps) {
  const bn = uiLang === 'bn';
  const [verseCopied, setVerseCopied] = useState(false);
  const [release, setRelease] = useState<GithubReleaseInfo | null>(null);

  useEffect(() => {
    void fetchLatestNoorulRelease().then(setRelease).catch(() => {});
  }, []);

  const apkUrl = release?.apkAsset?.browser_download_url || 'https://github.com/SayemSamir/Noorul-Quran/releases/download/v1.1.0/Noorul.Quran.v1.1.0.apk';
  const versionName = release?.tagName || 'v1.1.0';

  const helpLinks = HEADER_HELP_IDS
    .map((id) => INFO_PAGES.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const goTab = (target: AppTab) => {
    onSelectTab(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyVerse = async () => {
    const text = `${FOOTER_VERSE.ar}\n\n${bn ? FOOTER_VERSE.bn : FOOTER_VERSE.en}\n— ${
      bn ? FOOTER_VERSE.refBn : FOOTER_VERSE.refEn
    }`;
    try {
      await navigator.clipboard.writeText(text);
      setVerseCopied(true);
      window.setTimeout(() => setVerseCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const stats = bn
    ? [
        { value: '১১৪', label: 'পবিত্র সূরা' },
        { value: '৫২,৮৫৬', label: 'হাদীস সংকলন' },
        { value: toBnDigits(RECITERS.length), label: 'তিলাওয়াত সংস্করণ' },
        { value: formatExactCatalogCount(true), label: 'ইসলামিক বই' },
      ]
    : [
        { value: '114', label: 'Surahs' },
        { value: '52,856', label: 'Hadiths' },
        { value: String(RECITERS.length), label: 'Recitations' },
        { value: formatExactCatalogCount(false), label: 'Islamic Books' },
      ];

  const lifestyleLinks: Array<{
    moduleId: LifestyleModuleId;
    subTab?: string;
    label: string;
  }> = bn
    ? [
        { moduleId: 'prayer-times', label: 'নামাজের সময়সূচি ও অ্যালার্ট' },
        { moduleId: 'prayer-times', subTab: 'qibla', label: 'কিবলা কম্পাস' },
        { moduleId: 'dua-adhkar', label: 'দোয়া ও আযকার' },
        { moduleId: 'tasbih', label: 'ডিজিটাল তাসবীহ' },
        { moduleId: 'zakat', label: 'যাকাত ক্যালকুলেটর' },
        { moduleId: 'islamic-calendar', label: 'রমজান ও ইসলামিক ক্যালেন্ডার' },
        { moduleId: 'halal-haram', label: 'হালাল ও হারাম গাইড' },
        { moduleId: 'asma-ul-husna', label: 'আল্লাহর ৯৯ নাম' },
      ]
    : [
        { moduleId: 'prayer-times', label: 'Prayer Times & Alerts' },
        { moduleId: 'prayer-times', subTab: 'qibla', label: 'Qibla Finder' },
        { moduleId: 'dua-adhkar', label: 'Dua & Adhkar' },
        { moduleId: 'tasbih', label: 'Digital Tasbih' },
        { moduleId: 'zakat', label: 'Zakat Calculator' },
        { moduleId: 'islamic-calendar', label: 'Ramadan & Calendar' },
        { moduleId: 'halal-haram', label: 'Halal & Haram Guide' },
        { moduleId: 'asma-ul-husna', label: '99 Names of Allah' },
      ];

  return (
    <footer className={`bg-gradient-to-b from-[#052e24] via-[#04241c] to-[#021611] text-[#f5f2ea] relative overflow-hidden ${bn ? 'font-bengali' : 'font-sans'}`}>
      {/* Subtle Top Gold Hairline */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#d6b36a]/75 to-transparent"
      />
      {/* Ambient Islamic Glow */}
      <div aria-hidden="true" className="absolute inset-0 opacity-[0.045] pointer-events-none islamic-pattern" />

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pt-14 md:pb-12">
        {/* Top Quranic Reflection Banner */}
        <div className="rounded-2xl border border-[#d6b36a]/25 bg-white/[0.03] px-5 py-6 sm:px-8 sm:py-7 mb-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2.5 min-w-0">
            <p
              dir="rtl"
              lang="ar"
              style={{ fontFamily: '"Scheherazade New", "Amiri Quran", "Amiri", serif' }}
              className="text-2xl sm:text-3xl text-[#f0d99a] leading-[1.9] font-normal text-center lg:text-left"
            >
              {FOOTER_VERSE.ar}
            </p>
            <p className="text-sm sm:text-[15px] text-[#f5f2ea]/88 leading-relaxed text-center lg:text-left">
              “{bn ? FOOTER_VERSE.bn : FOOTER_VERSE.en}”
            </p>
            <p className="text-xs text-[#a8b3aa] text-center lg:text-left tabular-nums">
              {bn ? FOOTER_VERSE.refBn : FOOTER_VERSE.refEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2.5 shrink-0">
            {/* Prominent Footer APK Download Button */}
            <a
              href={apkUrl}
              download
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-[#052e24] hover:from-emerald-700 hover:to-emerald-900 border border-[#d6b36a]/50 text-[#f0d99a] text-xs font-bold transition shadow-md cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#d6b36a]" />
              <span>{bn ? `অ্যান্ড্রয়েড APK (${versionName})` : `Android APK (${versionName})`}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyVerse}
              aria-label={bn ? 'আয়াত কপি করুন' : 'Copy verse'}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-[#d6b36a]/35 bg-[#d6b36a]/10 hover:bg-[#d6b36a]/20 text-[#f0d99a] text-xs font-semibold transition cursor-pointer"
            >
              {verseCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{bn ? 'কপি হয়েছে' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{bn ? 'আয়াত কপি' : 'Copy Verse'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => goTab('quran')}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-xs font-bold transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{bn ? 'কুরআন পড়ুন' : 'Read Quran'}</span>
            </button>
          </div>
        </div>

        {/* Clean Unboxed Platform Figures */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-5 gap-x-4 pb-10 mb-10 border-b border-[#d6b36a]/15 text-center sm:text-left">
          {stats.map((st, idx) => (
            <div
              key={st.label}
              className={idx > 0 ? 'sm:border-l sm:border-[#d6b36a]/15 sm:pl-6' : ''}
            >
              <p className="text-2xl sm:text-[26px] font-bold text-[#f0d99a] tabular-nums leading-tight">
                {st.value}
              </p>
              <p className="text-xs text-[#a8b3aa] mt-1">{st.label}</p>
            </div>
          ))}
        </div>

        {/* Main Navigation Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 pb-12 border-b border-[#d6b36a]/15">
          {/* 1. Brand Introduction & Quick Controls */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/noorul-logo-round.png"
                alt="Noorul Quran"
                className="w-12 h-12 rounded-full shadow-md border border-[#d6b36a]/55 object-contain shrink-0"
              />
              <div>
                <h3
                  className={`text-xl sm:text-2xl font-bold text-[#f0d99a] ${
                    bn ? 'font-bengali leading-snug' : 'tracking-wide'
                  }`}
                >
                  {bn ? 'নূরুল কুরআন' : 'Noorul Quran'}
                </h3>
                <p className="text-xs text-[#a8b3aa]">
                  {bn
                    ? 'কুরআনের আলোয় জীবন গড়ি'
                    : 'Illuminate your life with the light of Quran'}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#f5f2ea]/78 leading-relaxed max-w-sm">
              {bn
                ? `পবিত্র কুরআন, বহুভাষিক তাফসীর, প্রামাণিক হাদীস সংকলন, ${toBnDigits(RECITERS.length)}টি তিলাওয়াত, ইসলামিক ডিজিটাল লাইব্রেরি এবং দৈনন্দিন ইসলামিক লাইফস্টাইল — একটি সমন্বিত ও সহজলভ্য প্ল্যাটফর্মে।`
                : `A unified digital platform bringing together the Holy Quran, multilingual Tafsir, authentic Hadith, ${RECITERS.length} recitations, an expansive Islamic library, and daily lifestyle guidance.`}
            </p>

            {/* Quick Language & Appearance Switches */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {onToggleLang && (
                <button
                  type="button"
                  onClick={onToggleLang}
                  className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[#d6b36a]/50 hover:text-[#f0d99a] text-xs font-semibold transition cursor-pointer"
                >
                  <Languages className="w-3.5 h-3.5 text-[#d6b36a]" />
                  <span>{bn ? 'English এ দেখুন' : 'বাংলায় দেখুন'}</span>
                </button>
              )}
              {onToggleDark && (
                <button
                  type="button"
                  onClick={onToggleDark}
                  className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[#d6b36a]/50 hover:text-[#f0d99a] text-xs font-semibold transition cursor-pointer"
                >
                  {theme === 'dark' || dark ? (
                    <>
                      <MoonStar className="w-3.5 h-3.5 text-[#d6b36a]" />
                      <span>{bn ? 'থিম: ডার্ক' : 'Theme: Dark'}</span>
                    </>
                  ) : theme === 'emerald' ? (
                    <>
                      <Moon className="w-3.5 h-3.5 text-[#d6b36a]" />
                      <span>{bn ? 'থিম: এমেরাল্ড' : 'Theme: Emerald'}</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-3.5 h-3.5 text-[#d6b36a]" />
                      <span>{bn ? 'থিম: লাইট' : 'Theme: Light'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* 2. Quran & Knowledge */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#f0d99a] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#d6b36a]" />
              {bn ? 'কুরআন ও জ্ঞান' : 'Quran & Knowledge'}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#a8b3aa]">
              <li>
                <button
                  type="button"
                  onClick={() => goTab('quran')}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'আল-কুরআন রিডার' : 'Al-Quran Reader'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => (onOpenTafsirCenter ? onOpenTafsirCenter() : goTab('quran'))}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'বহুভাষিক তাফসীর (২৯টি)' : 'Multilingual Tafsir (29)'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goTab('hadith')}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'হাদীস কালেকশন' : 'Hadith Collection'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goTab('library')}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'ইসলামিক লাইব্রেরি' : 'Islamic Library'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goTab('collections')}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'সংরক্ষিত বুকমার্ক' : 'Saved Bookmarks'}
                </button>
              </li>
            </ul>
          </div>

          {/* 3. Audio & Learning */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#f0d99a] flex items-center gap-2">
              <Headphones className="w-4 h-4 text-[#d6b36a]" />
              {bn ? 'অডিও ও শিক্ষা' : 'Audio & Learning'}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#a8b3aa]">
              <li>
                <button
                  type="button"
                  onClick={() => goTab('reciters')}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? `${toBnDigits(RECITERS.length)}টি তিলাওয়াত ও কারী` : `${RECITERS.length} Recitations & Qaris`}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goTab('memorization')}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'কুরআন মুখস্থ (হিফজ)' : 'Memorization (Hifz)'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => (onOpenWordByWord ? onOpenWordByWord() : goTab('quran'))}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'শব্দভিত্তিক কুরআন শিক্ষা' : 'Word-by-Word Learning'}
                </button>
              </li>
              {onOpenOfflineAudio && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenOfflineAudio}
                    className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                  >
                    {bn ? 'অফলাইন অডিও ম্যানেজার' : 'Offline Audio Manager'}
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={() => goTab('library')}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'পিডিএফ বুক রিডার' : 'PDF Book Reader'}
                </button>
              </li>
            </ul>
          </div>

          {/* 4. Islamic Lifestyle */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#f0d99a] flex items-center gap-2">
              <MoonStar className="w-4 h-4 text-[#d6b36a]" />
              {bn ? 'লাইফস্টাইল হাব' : 'Lifestyle Hub'}
            </h4>
            <ul className="space-y-2 text-sm text-[#a8b3aa]">
              {lifestyleLinks.map((lnk) => (
                <li key={lnk.label}>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenLifestyleModule) {
                        onOpenLifestyleModule(lnk.moduleId, lnk.subTab);
                      } else {
                        goTab('lifestyle');
                      }
                    }}
                    className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                  >
                    {lnk.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* 5. Help & Information */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#f0d99a] flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#d6b36a]" />
              {bn ? 'সহায়তা ও তথ্য' : 'Help & Info'}
            </h4>
            <ul className="space-y-2 text-sm text-[#a8b3aa]">
              {helpLinks.map((lnk) => (
                <li key={lnk.id}>
                  <button
                    type="button"
                    onClick={() => onOpenInfoPage(lnk.id)}
                    className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                  >
                    {bn ? lnk.labelBn : lnk.labelEn}
                  </button>
                </li>
              ))}
              <li>
                <a
                  href={apkUrl}
                  download
                  className="inline-flex items-center gap-1.5 text-[#f0d99a] font-semibold hover:underline cursor-pointer pt-1"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{bn ? `অ্যান্ড্রয়েড অ্যাপ (${versionName})` : `Android APK (${versionName})`}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Utility Row: Developer Credit, Legal & Back to Top */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-5 text-xs text-[#a8b3aa]">
          <div className="flex items-center gap-2.5 bg-white/[0.04] px-4 py-2.5 rounded-xl border border-[#d6b36a]/25">
            <Code2 className="w-4 h-4 text-[#d6b36a] shrink-0" />
            <span>
              {bn ? 'ডেভেলপার:' : 'Developed by'}{' '}
              <span className="text-[#f0d99a] font-semibold">
                Gazi Sayem Uddin Samir
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 opacity-90">
            <button
              type="button"
              onClick={() => onOpenInfoPage('privacy-policy')}
              className="hover:text-[#f0d99a] transition cursor-pointer"
            >
              {bn ? 'প্রাইভেসি পলিসি' : 'Privacy Policy'}
            </button>
            <span aria-hidden="true" className="opacity-40">·</span>
            <button
              type="button"
              onClick={() => onOpenInfoPage('terms')}
              className="hover:text-[#f0d99a] transition cursor-pointer"
            >
              {bn ? 'শর্তাবলী' : 'Terms & Conditions'}
            </button>
            <span aria-hidden="true" className="opacity-40">·</span>
            <button
              type="button"
              onClick={() => onOpenInfoPage('copyright')}
              className="hover:text-[#f0d99a] transition cursor-pointer"
            >
              {bn ? '০ কপিরাইট' : 'Copyright'}
            </button>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label={bn ? 'উপরে যান' : 'Back to top'}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-[#d6b36a]/30 bg-white/[0.04] hover:bg-[#d6b36a]/15 hover:text-[#f0d99a] text-xs font-semibold transition cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[#d6b36a]" />
            <span>{bn ? 'উপরে যান' : 'Back to Top'}</span>
          </button>
        </div>

        {/* Bottom Copyright Line */}
        <div className="mt-7 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#a8b3aa]">
          <p className="text-[#f0d99a]/90 font-semibold tracking-wide">
            {bn
              ? '© ২০২৬ নূরুল কুরআন (Noorul Quran) · সর্বস্বত্ব সংরক্ষিত।'
              : '© 2026 Noorul Quran · All rights reserved.'}
          </p>
          <p className="italic opacity-80">
            {bn
              ? 'কুরআনের আলোয় আলোকিত হোক প্রতিটি জীবন।'
              : 'May every heart be illuminated by the light of the Quran.'}
          </p>
        </div>
      </div>
    </footer>
  );
}
