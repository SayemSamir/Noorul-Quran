import React, { useState } from 'react';
import { BookOpen, Headphones, Play, Search } from 'lucide-react';
import rehalSanctuaryImg from '../assets/images/noorul_quran_rehal_sanctuary_1798475827590.jpg';
import type { Reciter, SurahSummary, UiLang } from '../types';
import { toBnDigits } from '../lib/tafhimData';

export interface IslamicCalligraphyHeroProps {
  uiLang: UiLang;
  surahs: SurahSummary[];
  selectedSurah: SurahSummary | null;
  activeReciter: Reciter;
  heroSearch: string;
  onChangeHeroSearch: (val: string) => void;
  onSelectSurahFromSearch: (surah: SurahSummary) => void;
  onScrollToReader: () => void;
  onListenRecitation: (surah: SurahSummary, reciter: Reciter) => void;
  onOpenReciters: () => void;
  onOpenDirectory: () => void;
}

/**
 * Slender architectural brass/gold hanging Fanous lantern flanking the Mihrab shoulders.
 */
function HangingGoldenLantern({
  side,
  chainHeightClass = 'h-12 lg:h-16',
}: {
  side: 'left' | 'right';
  chainHeightClass?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`hidden md:flex flex-col items-center pointer-events-none select-none absolute top-0 ${
        side === 'left' ? 'left-7 lg:left-14 xl:left-20' : 'right-7 lg:right-14 xl:right-20'
      }`}
    >
      {/* Suspension chain */}
      <div className={`w-px ${chainHeightClass} bg-gradient-to-b from-[#C5A15A]/25 via-[#D6B36A]/65 to-[#E8CE91]/85`} />

      {/* Lantern body + subtle warm ambient glow */}
      <div className="relative flex items-center justify-center w-6 lg:w-7">
        <div
          className="absolute -inset-5 rounded-full blur-xl nq-ambient-light"
          style={{
            background:
              'radial-gradient(circle, rgba(232, 206, 145, 0.28) 0%, rgba(214, 179, 106, 0.08) 55%, transparent 78%)',
          }}
        />
        <svg viewBox="0 0 40 84" className="w-full h-auto relative z-10" fill="none">
          {/* Top suspension ring */}
          <circle cx="20" cy="4" r="2.3" stroke="#D6B36A" strokeWidth="1.2" />
          {/* Dome cap */}
          <path
            d="M13 15 C13 9, 27 9, 27 15 L30 20 L10 20 Z"
            stroke="#D6B36A"
            strokeWidth="1.2"
            fill="#0A3C2F"
          />
          {/* Filigree glass chamber */}
          <path
            d="M11 20 L29 20 L32 39 L26 62 L14 62 L8 39 Z"
            stroke="#E8CE91"
            strokeOpacity="0.9"
            strokeWidth="1.2"
            fill="rgba(232, 206, 145, 0.14)"
          />
          {/* Center filigree vertical rib */}
          <path d="M20 20 L20 62" stroke="#D6B36A" strokeOpacity="0.45" strokeWidth="0.9" />
          {/* Inner glowing core */}
          <ellipse cx="20" cy="41" rx="3.2" ry="6.8" fill="#F4DFAA" opacity="0.82" />
          {/* Tapered base finial */}
          <path
            d="M14 62 L26 62 L20 75 Z"
            stroke="#D6B36A"
            strokeWidth="1.15"
            fill="#052E24"
          />
          <circle cx="20" cy="78.5" r="1.5" fill="#E8CE91" opacity="0.8" />
        </svg>
      </div>
    </div>
  );
}

/**
 * Subtle antique gold crescent moon + star crest at the crown of the hero sanctuary.
 */
function CrescentMoonCrest() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-3 w-full max-w-[200px] sm:max-w-[260px] mx-auto select-none"
    >
      <span className="flex-1 h-px bg-gradient-to-r from-transparent via-[#C5A15A]/45 to-[#D6B36A]/80" />
      <svg viewBox="0 0 32 28" className="w-6 h-5 text-[#E8CE91] shrink-0" fill="none">
        <path
          d="M18.2 3.2 C11.4 3.2, 6.2 8.2, 6.2 14.5 C6.2 20.8, 11.4 25.4, 18.2 25.4 C13.5 23.1, 10.9 19.1, 10.9 14.3 C10.9 9.5, 13.5 5.4, 18.2 3.2 Z"
          fill="currentColor"
        />
        <polygon points="22.8,8.5 23.7,10.9 26.2,11.2 24.3,12.8 24.9,15.3 22.8,14 20.7,15.3 21.3,12.8 19.4,11.2 21.9,10.9" fill="#D6B36A" />
      </svg>
      <span className="flex-1 h-px bg-gradient-to-l from-transparent via-[#C5A15A]/45 to-[#D6B36A]/80" />
    </div>
  );
}

export function IslamicCalligraphyHero({
  uiLang,
  surahs,
  selectedSurah,
  activeReciter,
  heroSearch,
  onChangeHeroSearch,
  onSelectSurahFromSearch,
  onScrollToReader,
  onListenRecitation,
  onOpenReciters,
  onOpenDirectory,
}: IslamicCalligraphyHeroProps) {
  const bn = uiLang === 'bn';
  const [imgError, setImgError] = useState(false);

  const filteredSurahs = heroSearch.trim()
    ? surahs
        .filter((s) => {
          const q = heroSearch.trim().toLowerCase();
          return (
            String(s.number) === q ||
            s.englishName.toLowerCase().includes(q) ||
            s.englishNameTranslation.toLowerCase().includes(q) ||
            s.name.includes(q)
          );
        })
        .slice(0, 6)
    : [];

  return (
    <section
      aria-label={bn ? 'নূরুল কুরআনুল কারীম পরিচিতি' : 'Noorul Quranul Karim Hero'}
      className="relative overflow-x-clip bg-[#031F19] text-[#F5F2EA] border-b border-[#C5A15A]/30"
    >
      {/* 1. Architectural Deep Emerald Canvas & Atmospheric Layers */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        {/* Multi-tier Royal Emerald Gradient */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 88% 72% at 50% 30%, #0B4133 0%, #052E24 52%, #031F19 100%)',
          }}
        />

        {/* Soft Golden Ambient Lighting Behind Main Arabic Calligraphy */}
        <div
          className="absolute left-1/2 top-[24%] sm:top-[26%] -translate-x-1/2 -translate-y-1/2 w-[min(92vw,760px)] h-[240px] sm:h-[290px] rounded-full blur-3xl nq-ambient-light"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(232, 206, 145, 0.16) 0%, rgba(197, 161, 90, 0.05) 52%, transparent 76%)',
          }}
        />

        {/* Classical 8-Fold Islamic Geometric Lattice Pattern */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.042]"
          style={{
            maskImage: 'radial-gradient(ellipse 78% 72% at 50% 42%, black 18%, transparent 90%)',
            WebkitMaskImage: 'radial-gradient(ellipse 78% 72% at 50% 42%, black 18%, transparent 90%)',
          }}
        >
          <defs>
            <pattern id="nqLuxuryGeoPattern" width="96" height="96" patternUnits="userSpaceOnUse">
              <path
                d="M48 8 L58 38 L88 48 L58 58 L48 88 L38 58 L8 48 L38 38 Z"
                fill="none"
                stroke="#D6B36A"
                strokeWidth="0.75"
              />
              <rect
                x="33"
                y="33"
                width="30"
                height="30"
                transform="rotate(45 48 48)"
                fill="none"
                stroke="#C5A15A"
                strokeWidth="0.55"
              />
              <circle cx="48" cy="48" r="10" fill="none" stroke="#E8CE91" strokeWidth="0.45" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#nqLuxuryGeoPattern)" />
        </svg>

        {/* Background Mosque Domes & Minarets Silhouette Horizon */}
        <svg
          viewBox="0 0 1440 240"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 w-full h-28 sm:h-40 lg:h-48 text-[#021712] opacity-85"
          fill="currentColor"
        >
          <path
            d="M0 240 L0 198 L95 198 L95 168 C95 142, 130 126, 152 104 C174 126, 209 142, 209 168 L209 198 L286 198 L286 108 L294 74 L302 108 L302 198 L495 198 C495 148, 592 118, 680 80 C768 118, 865 148, 865 198 L945 198 L945 140 L952 110 L959 140 L959 198 L1132 198 L1132 110 L1140 76 L1148 110 L1148 198 L1232 198 L1232 168 C1232 142, 1267 126, 1289 104 C1311 126, 1346 142, 1346 168 L1346 198 L1440 198 L1440 240 Z"
            stroke="#C5A15A"
            strokeOpacity="0.14"
            strokeWidth="0.9"
          />
        </svg>

        {/* Decorative Pointed Islamic Arch Surrounding Hero (Tablet & Desktop) */}
        <svg
          viewBox="0 0 1340 680"
          preserveAspectRatio="none"
          className="hidden md:block absolute inset-2.5 lg:inset-4 w-[calc(100%-1.25rem)] lg:w-[calc(100%-2rem)] h-[calc(100%-1.25rem)] lg:h-[calc(100%-2rem)]"
          fill="none"
        >
          <defs>
            <linearGradient id="nqArchRimGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C5A15A" stopOpacity="0.18" />
              <stop offset="30%" stopColor="#D6B36A" stopOpacity="0.52" />
              <stop offset="50%" stopColor="#E8CE91" stopOpacity="0.72" />
              <stop offset="70%" stopColor="#D6B36A" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#C5A15A" stopOpacity="0.18" />
            </linearGradient>
          </defs>
          <path
            d="M 24 668 L 24 198 C 24 98, 330 50, 670 14 C 1010 50, 1316 98, 1316 198 L 1316 668"
            stroke="url(#nqArchRimGold)"
            strokeWidth="1.25"
          />
          <path
            d="M 38 668 L 38 204 C 38 112, 340 66, 670 28 C 1000 66, 1302 112, 1302 204 L 1302 668"
            stroke="#C5A15A"
            strokeOpacity="0.24"
            strokeWidth="0.7"
          />
          <polygon points="670,7 675,14 670,21 665,14" fill="#E8CE91" fillOpacity="0.65" />
        </svg>

        {/* Compact Mobile Decorative Arch Outline */}
        <svg
          viewBox="0 0 390 120"
          preserveAspectRatio="none"
          className="md:hidden absolute inset-x-2.5 top-2 w-[calc(100%-1.25rem)] h-20 opacity-85"
          fill="none"
        >
          <defs>
            <linearGradient id="nqArchMobileGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#C5A15A" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#E8CE91" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#C5A15A" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <path
            d="M 8 110 L 8 68 C 8 34, 110 18, 195 5 C 280 18, 382 34, 382 68 L 382 110"
            stroke="url(#nqArchMobileGold)"
            strokeWidth="1.05"
          />
          <polygon points="195,1.5 198.5,5 195,8.5 191.5,5" fill="#E8CE91" fillOpacity="0.6" />
        </svg>

        {/* Hanging Golden Lanterns on Both Sides (Tablet & Desktop) */}
        <HangingGoldenLantern side="left" chainHeightClass="h-10 md:h-12 lg:h-16" />
        <HangingGoldenLantern side="right" chainHeightClass="h-10 md:h-12 lg:h-16" />
      </div>

      {/* 2. Main Centered Hero Content & Open Quran Rehal Showcase */}
      <div className="relative z-10 max-w-[1160px] mx-auto px-4 sm:px-8 md:px-16 lg:px-20 pt-8 sm:pt-12 md:pt-14 lg:pt-16 pb-0 nq-hero-enter">
        <div className="flex flex-col items-center text-center">
          {/* Subtle Crescent Moon Crest */}
          <div className="mb-2.5 sm:mb-3.5">
            <CrescentMoonCrest />
          </div>

          {/* Dominant Real-Unicode Golden Arabic Calligraphy */}
          <p
            dir="rtl"
            lang="ar"
            style={{
              fontFamily: '"Katibeh", "Amiri Quran", "Amiri", "Scheherazade New", serif',
              fontSynthesisWeight: 'none',
              fontSynthesisStyle: 'none',
              backgroundImage:
                'linear-gradient(174deg, #F8E8BC 0%, #E8CE91 36%, #D6B36A 70%, #B89046 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              filter: 'drop-shadow(0 6px 18px rgba(2, 18, 14, 0.82))',
            }}
            className="font-normal not-italic tracking-normal text-[clamp(2.55rem,8.8vw,6.15rem)] leading-[1.78] py-1 sm:py-2 px-2 select-text text-center max-w-full"
          >
            نُورُ الْقُرْآنِ الْكَرِيمِ
          </p>

          {/* Architectural Hairline Divider */}
          <div
            aria-hidden="true"
            className="w-24 sm:w-36 h-px bg-gradient-to-r from-transparent via-[#D6B36A]/75 to-transparent my-2.5 sm:my-3.5"
          />

          {/* Bengali Title & Tagline */}
          <h1 className="text-[1.45rem] sm:text-[1.85rem] md:text-[2.1rem] lg:text-[2.35rem] font-semibold text-[#F8F5ED] leading-[1.35] font-bengali [text-wrap:balance]">
            {bn ? 'নূরুল কুরআনুল কারীম' : 'Noorul Quranul Karim'}
          </h1>

          <p className="text-sm sm:text-base lg:text-[1.125rem] font-normal text-[#E8CE91]/90 font-bengali leading-[1.7] mt-1.5 [text-wrap:balance]">
            {bn
              ? 'আল-কুরআনের আলোয় আলোকিত হোক জীবন'
              : 'May life be illuminated by the light of Al-Quran'}
          </p>

          {/* Functional CTA Row */}
          <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 mt-5 sm:mt-6">
            <button
              type="button"
              onClick={onScrollToReader}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-2.5 rounded-lg bg-gradient-to-b from-[#E8CE91] via-[#D6B36A] to-[#C5A15A] hover:from-[#F3DFAF] hover:to-[#D6B36A] text-[#031F19] font-semibold text-sm transition-all duration-200 cursor-pointer whitespace-nowrap shadow-[0_8px_22px_rgba(2,18,14,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8CE91] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052E24]"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span className="font-bengali">{bn ? 'কুরআন পড়ুন' : 'Read Quran'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (selectedSurah) onListenRecitation(selectedSurah, activeReciter);
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-lg bg-[#0A3C2F]/65 hover:bg-[#123D2E] border border-[#C5A15A]/45 hover:border-[#D6B36A]/75 text-sm font-medium transition-colors duration-200 cursor-pointer text-[#F5F2EA] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8CE91] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052E24]"
            >
              <Play className="w-4 h-4 fill-current text-[#D6B36A] shrink-0" />
              <span className="font-bengali">{bn ? 'তিলাওয়াত শুনুন' : 'Listen to Recitation'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenReciters}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 text-sm font-medium text-[#E8CE91]/90 hover:text-[#F8F5ED] hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8CE91]"
            >
              <Headphones className="w-4 h-4 shrink-0 text-[#C5A15A]" />
              <span className="font-bengali">{bn ? '৭১ জন কারী' : '71 Reciters'}</span>
            </button>
          </div>

          {/* Integrated Surah Search Bar + Quick Links */}
          <div className="w-full max-w-[520px] mt-5 sm:mt-6 relative z-30">
            <div className="relative">
              <Search className="w-4 h-4 text-[#C5A15A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="hero-surah-search"
                type="text"
                aria-label={bn ? 'সূরা খুঁজুন' : 'Search Surah'}
                value={heroSearch}
                onChange={(e) => onChangeHeroSearch(e.target.value)}
                placeholder={
                  bn
                    ? 'সূরা খুঁজুন (যেমন: Fatiha, Yaseen, 36)...'
                    : 'Search Surah (e.g. Fatiha, Yaseen, 36)...'
                }
                className="w-full pl-11 pr-4 py-2.5 sm:py-3 rounded-lg bg-[#031F19]/85 border border-[#C5A15A]/32 text-sm text-[#F5F2EA] placeholder:text-[#F5F2EA]/48 focus:outline-none focus:border-[#E8CE91] transition-colors font-bengali shadow-inner"
              />

              {heroSearch.trim() && (
                <div className="absolute inset-x-0 top-full mt-2 rounded-lg border border-[#C5A15A]/35 bg-[#052E24] text-[#F5F2EA] shadow-2xl overflow-hidden z-50 max-h-64 overflow-y-auto text-left">
                  {filteredSurahs.map((s) => (
                    <button
                      key={s.number}
                      type="button"
                      onClick={() => onSelectSurahFromSearch(s)}
                      className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#0A3C2F] transition-colors cursor-pointer border-b border-white/5 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F8F5ED] truncate">
                          {bn ? toBnDigits(s.number) : s.number}. {s.englishName}
                        </p>
                        <p className="text-[11px] text-[#F5F2EA]/60 truncate font-bengali">
                          {s.englishNameTranslation} · {bn ? toBnDigits(s.numberOfAyahs) : s.numberOfAyahs} {bn ? 'আয়াত' : 'Ayahs'}
                        </p>
                      </div>
                      <span lang="ar" className="font-arabic text-lg text-[#E8CE91] shrink-0" dir="rtl">
                        {s.name.replace('سُورَةُ ', '')}
                      </span>
                    </button>
                  ))}
                  {filteredSurahs.length === 0 && (
                    <p className="px-4 py-3 text-xs text-[#F5F2EA]/65 font-bengali">
                      {bn ? 'কোনো সূরা পাওয়া যায়নি।' : 'No matching surah found.'}
                    </p>
                  )}
                </div>
              )}
            </div>

            {surahs.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#F5F2EA]/68">
                <button
                  type="button"
                  onClick={onOpenDirectory}
                  className="text-[#D6B36A] hover:text-[#E8CE91] hover:underline underline-offset-4 cursor-pointer font-bengali"
                >
                  {bn ? '১১৪ সূরা' : '114 Surahs'}
                </button>
                <span aria-hidden="true" className="text-[#C5A15A]/40">
                  ·
                </span>
                {[1, 18, 36, 55, 67].map((num, idx) => {
                  const s = surahs.find((x) => x.number === num);
                  if (!s) return null;
                  const isSel = selectedSurah?.number === s.number;
                  return (
                    <React.Fragment key={num}>
                      <button
                        type="button"
                        onClick={() => onSelectSurahFromSearch(s)}
                        className={`hover:text-[#E8CE91] hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap ${
                          isSel ? 'text-[#E8CE91] font-medium' : 'text-[#F5F2EA]/75'
                        }`}
                      >
                        {s.englishName}
                      </button>
                      {idx < 4 && (
                        <span aria-hidden="true" className="text-[#C5A15A]/30 hidden sm:inline">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>

          {/* Open Holy Quran on Traditional Wooden Rehal Anchored at Bottom Center */}
          <div className="relative mt-6 sm:mt-7 w-full max-w-[270px] sm:max-w-[350px] lg:max-w-[400px] mx-auto">
            {/* Soft warm halo cradling the Rehal */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-6 -top-4 bottom-2 rounded-full blur-2xl opacity-55"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 55%, rgba(232, 206, 145, 0.14), transparent 72%)',
              }}
            />
            <div className="relative aspect-[16/9] sm:aspect-[16/9] rounded-t-[150px] overflow-hidden border-t border-x border-[#C5A15A]/32 bg-[#04231B] shadow-[0_-8px_36px_rgba(2,18,14,0.65)]">
              {!imgError ? (
                <img
                  src={rehalSanctuaryImg}
                  alt={
                    bn
                      ? 'ঐতিহ্যবাহী কাঠের রেহালে খোলা পবিত্র কুরআন'
                      : 'Open Holy Quran on a carved traditional wooden rehal'
                  }
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-[78%_56%] scale-[1.15]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-[#0A3C2F] to-[#031F19]">
                  <BookOpen className="w-8 h-8 text-[#D6B36A]/75 mb-1.5" />
                  <span className="text-xs text-[#E8CE91]/85 font-bengali">
                    {bn ? 'পবিত্র আল-কুরআন' : 'The Holy Quran'}
                  </span>
                </div>
              )}

              {/* Left-edge & radial emerald scrim so only the carved arch + rehal emerge */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(to right, #031F19 0%, rgba(3, 31, 25, 0.85) 18%, transparent 46%)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse 76% 74% at 54% 48%, transparent 36%, rgba(3, 31, 25, 0.62) 82%, rgba(3, 31, 25, 0.96) 100%)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#031F19] via-[#031F19]/65 to-transparent pointer-events-none"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
