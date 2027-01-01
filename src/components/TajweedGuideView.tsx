import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Loader2,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import {
  TAJWEED_RULES,
  WAQF_SIGNS,
  type TajweedCategory,
  type TajweedRuleItem,
  type WaqfSignItem,
} from '../lib/tajweedGuideData';
import { toBnDigits } from '../lib/quranMeta';
import type { ReadingTheme, SurahSummary, UiLang } from '../types';

interface TajweedGuideViewProps {
  uiLang: UiLang;
  theme: ReadingTheme;
  surahs: SurahSummary[];
  onOpenSurahAyah: (surah: SurahSummary, ayahNumber: number) => void;
  onBack: () => void;
}

const ARABIC_FEATURES =
  '"kern" 1, "liga" 1, "clig" 1, "calt" 1, "rlig" 1, "mark" 1, "mkmk" 1, "curs" 1';

const CATEGORY_TABS: Array<{ id: TajweedCategory; bn: string; en: string }> = [
  { id: 'all', bn: 'সব নিয়ম', en: 'All' },
  { id: 'noon', bn: 'নূন ও তানবীন', en: 'Noon & Tanween' },
  { id: 'meem', bn: 'মীম সাকিন', en: 'Meem Sakinah' },
  { id: 'madd', bn: 'মাদ', en: 'Madd' },
  { id: 'other', bn: 'অন্যান্য', en: 'Other' },
];

export function TajweedGuideView({
  uiLang,
  theme,
  surahs,
  onOpenSurahAyah,
  onBack,
}: TajweedGuideViewProps) {
  const bn = uiLang === 'bn';
  const isDark = theme === 'dark';

  const [category, setCategory] = useState<TajweedCategory>('all');
  const [expandedWaqfId, setExpandedWaqfId] = useState<string | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [audioErrorKey, setAudioErrorKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    setPlayingKey(null);
    setLoadingKey(null);
  };

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  const handleTogglePlay = (key: string, url: string) => {
    setAudioErrorKey(null);
    if (playingKey === key || loadingKey === key) {
      stopAudio();
      return;
    }
    stopAudio();
    // Pause main Surah audio player if active so streams never overlap
    window.dispatchEvent(new CustomEvent('noorul-pause-global-audio'));

    const audio = new Audio(url);
    audio.preload = 'auto';
    audioRef.current = audio;
    setLoadingKey(key);

    audio.addEventListener('playing', () => {
      if (audioRef.current !== audio) return;
      setLoadingKey(null);
      setPlayingKey(key);
    });
    audio.addEventListener('ended', () => {
      if (audioRef.current !== audio) return;
      stopAudio();
    });
    audio.addEventListener('error', () => {
      if (audioRef.current !== audio) return;
      setLoadingKey(null);
      setPlayingKey(null);
      setAudioErrorKey(key);
    });

    void audio.play().catch(() => {
      if (audioRef.current !== audio) return;
      setLoadingKey(null);
      setPlayingKey(null);
      setAudioErrorKey(key);
    });
  };

  const filteredRules = useMemo(() => {
    if (category === 'all') return TAJWEED_RULES;
    return TAJWEED_RULES.filter((r) => r.category === category);
  }, [category]);

  const openAyahInReader = (surahNum: number, ayahNum: number) => {
    const found = surahs.find((s) => s.number === surahNum);
    if (found) {
      stopAudio();
      onOpenSurahAyah(found, ayahNum);
    }
  };

  const expandedWaqf: WaqfSignItem | null = useMemo(
    () => WAQF_SIGNS.find((w) => w.id === expandedWaqfId) ?? null,
    [expandedWaqfId]
  );

  return (
    <div className="min-h-screen bg-[var(--nq-bg)] text-[var(--nq-text)] pb-24">
      {/* Sticky Minimal Top Header */}
      <div className="sticky top-0 z-20 bg-[var(--nq-bg)]/95 backdrop-blur border-b border-[var(--nq-border)]/70 pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopAudio();
              onBack();
            }}
            aria-label={bn ? 'ফিরে যান' : 'Go back'}
            className="w-11 h-11 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[19px] sm:text-xl font-bold font-bengali leading-tight truncate">
              {bn ? 'তাজবীদের নিয়ম' : 'Tajweed Rules'}
            </h1>
            <p className="text-[11.5px] text-[var(--nq-muted)] font-bengali truncate">
              {bn
                ? 'ওয়াক্‌ফ চিহ্ন ও প্রামাণিক কুরআনিক উদাহরণসহ'
                : 'Waqf stop signs & authentic Quranic examples'}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-5 space-y-8">
        {/* Section 1: Waqf / Stop Signs */}
        <section aria-labelledby="waqf-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2
                id="waqf-heading"
                className="text-[16px] sm:text-lg font-bold font-bengali text-[var(--nq-brand)]"
              >
                {bn ? 'ওয়াক্‌ফ ও বিরতি চিহ্ন' : 'Waqf & Stop Signs'}
              </h2>
              <p className="text-xs text-[var(--nq-muted)] font-bengali mt-0.5">
                {bn
                  ? 'যেকোনো চিহ্নে ট্যাপ করে কুরআনের উদাহরণ ও তিলাওয়াত শুনুন'
                  : 'Tap any sign to inspect an authentic verse example & audio'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[390px]:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-3.5">
            {WAQF_SIGNS.map((sign) => {
              const isOpen = expandedWaqfId === sign.id;
              return (
                <button
                  key={sign.id}
                  type="button"
                  onClick={() => setExpandedWaqfId((prev) => (prev === sign.id ? null : sign.id))}
                  aria-expanded={isOpen}
                  className={`flex items-center gap-3 text-left rounded-2xl p-2 transition-colors cursor-pointer min-h-[60px] ${
                    isOpen
                      ? 'bg-[var(--nq-sand)]/85 ring-1 ring-[var(--nq-brand)]/35'
                      : 'hover:bg-[var(--nq-sand)]/55'
                  }`}
                >
                  <span
                    dir="rtl"
                    lang="ar"
                    style={{
                      backgroundColor: isDark ? sign.tintDark : sign.tintLight,
                      color: isDark ? sign.accentDark : sign.accentLight,
                      fontFeatureSettings: ARABIC_FEATURES,
                    }}
                    className="font-arabic w-12 h-12 rounded-2xl flex items-center justify-center text-[22px] leading-none shrink-0"
                  >
                    {sign.symbol}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[14px] sm:text-[15px] font-bold font-bengali leading-snug text-[var(--nq-text)]">
                        {bn ? sign.titleBn : sign.titleEn}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-[var(--nq-muted)] shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--nq-muted)] shrink-0 opacity-60" />
                      )}
                    </div>
                    <p className="text-[12px] text-[var(--nq-muted)] font-bengali mt-0.5 tabular-nums">
                      {bn
                        ? `${toBnDigits(sign.count)} বার পাওয়া গেছে`
                        : `${sign.count} occurrences`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Expandable Authentic Verse Example for Selected Waqf Sign */}
          {expandedWaqf && (
            <div
              className="rounded-2xl border border-[var(--nq-border)] bg-[var(--nq-surface)] p-4 sm:p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      dir="rtl"
                      lang="ar"
                      style={{
                        backgroundColor: isDark ? expandedWaqf.tintDark : expandedWaqf.tintLight,
                        color: isDark ? expandedWaqf.accentDark : expandedWaqf.accentLight,
                        fontFeatureSettings: ARABIC_FEATURES,
                      }}
                      className="font-arabic w-8 h-8 rounded-lg inline-flex items-center justify-center text-lg leading-none shrink-0"
                    >
                      {expandedWaqf.symbol}
                    </span>
                    <h3 className="text-[15px] font-bold font-bengali text-[var(--nq-text)]">
                      {bn ? expandedWaqf.titleBn : expandedWaqf.titleEn}
                    </h3>
                  </div>
                  <p className="text-[13px] font-bengali text-[var(--nq-text-secondary)] leading-relaxed">
                    {bn ? expandedWaqf.descBn : expandedWaqf.descEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePlay(`waqf-${expandedWaqf.id}`, expandedWaqf.audioUrl)
                  }
                  aria-label={bn ? 'তিলাওয়াত শুনুন' : 'Play recitation'}
                  className="w-11 h-11 rounded-full flex items-center justify-center border border-[var(--nq-border)] text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
                >
                  {loadingKey === `waqf-${expandedWaqf.id}` ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : playingKey === `waqf-${expandedWaqf.id}` ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div
                style={{
                  backgroundColor: isDark ? expandedWaqf.tintDark : expandedWaqf.tintLight,
                }}
                className="rounded-xl px-4 py-3.5"
              >
                <p
                  dir="rtl"
                  lang="ar"
                  style={{ fontFeatureSettings: ARABIC_FEATURES }}
                  className="font-arabic text-[24px] sm:text-[26px] leading-[2.15] text-right text-[var(--nq-text)] select-text"
                >
                  {expandedWaqf.exampleText}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[12px] text-[var(--nq-muted)] font-bengali">
                  {bn
                    ? `উদাহরণ: সূরা ${expandedWaqf.exampleSurahBn} (${toBnDigits(
                        expandedWaqf.exampleSurah
                      )}:${toBnDigits(expandedWaqf.exampleAyah)})`
                    : `Example: Surah ${expandedWaqf.exampleSurahEn} (${expandedWaqf.exampleSurah}:${expandedWaqf.exampleAyah})`}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    openAyahInReader(expandedWaqf.exampleSurah, expandedWaqf.exampleAyah)
                  }
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold font-bengali text-[var(--nq-brand)] hover:underline cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {bn ? 'আয়াতে যান' : 'Open Ayah'}
                </button>
              </div>

              {audioErrorKey === `waqf-${expandedWaqf.id}` && (
                <p className="text-[12px] text-amber-600 dark:text-amber-300 font-bengali">
                  {bn
                    ? 'অডিও চালু করা যায়নি — ইন্টারনেট সংযোগ পরীক্ষা করুন।'
                    : 'Could not play audio — check your internet connection.'}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Section 2: Detailed Tajweed Rules */}
        <section aria-labelledby="detailed-tajweed-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2
              id="detailed-tajweed-heading"
              className="text-[16px] sm:text-lg font-bold font-bengali text-[var(--nq-brand)]"
            >
              {bn ? 'বিস্তারিত তাজবীদের নিয়ম' : 'Detailed Tajweed Rules'}
            </h2>

            {/* Category filter tabs */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 -mx-1 px-1">
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategory(tab.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold font-bengali transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                        : 'text-[var(--nq-text-secondary)] hover:bg-[var(--nq-sand)]'
                    }`}
                  >
                    {bn ? tab.bn : tab.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredRules.map((rule) => (
              <TajweedRuleCard
                key={rule.id}
                rule={rule}
                bn={bn}
                isDark={isDark}
                isPlaying={playingKey === rule.id}
                isLoading={loadingKey === rule.id}
                hasError={audioErrorKey === rule.id}
                onTogglePlay={() => handleTogglePlay(rule.id, rule.audioUrl)}
                onOpenAyah={() => openAyahInReader(rule.surah, rule.ayah)}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function TajweedRuleCard({
  rule,
  bn,
  isDark,
  isPlaying,
  isLoading,
  hasError,
  onTogglePlay,
  onOpenAyah,
}: {
  rule: TajweedRuleItem;
  bn: boolean;
  isDark: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  hasError: boolean;
  onTogglePlay: () => void;
  onOpenAyah: () => void;
}) {
  const accent = isDark ? rule.darkColor : rule.color;
  const tintBg = isDark ? rule.tintDark : rule.tintLight;

  return (
    <article className="rounded-2xl border border-[var(--nq-border)]/80 bg-[var(--nq-surface)] p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-2xs">
      <div className="space-y-3">
        {/* Header: Color swatch + Title + Audio Play button */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              style={{ backgroundColor: accent }}
              className="w-6 h-6 rounded-md shrink-0 shadow-2xs"
            />
            <h3 className="text-[16px] sm:text-[17px] font-bold font-bengali text-[var(--nq-text)] leading-snug">
              {bn ? rule.titleBn : rule.titleEn}
            </h3>
          </div>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={
              isPlaying
                ? bn
                  ? 'তিলাওয়াত থামান'
                  : 'Pause recitation'
                : bn
                ? 'উদাহরণ তিলাওয়াত শুনুন'
                : 'Play example recitation'
            }
            className="w-10 h-10 rounded-full border border-[var(--nq-border)] flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0 transition-colors"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>
        </div>

        {/* Concise Rule Explanation */}
        <p className="text-[13.5px] sm:text-[14px] font-bengali text-[var(--nq-text-secondary)] leading-[1.75]">
          {bn ? rule.descBn : rule.descEn}
        </p>

        {/* Tinted Arabic Example Verse Container */}
        <div style={{ backgroundColor: tintBg }} className="rounded-xl px-4 py-4">
          <p
            dir="rtl"
            lang="ar"
            style={{
              fontFeatureSettings: ARABIC_FEATURES,
              fontSynthesis: 'none',
              fontVariantLigatures: 'normal',
            }}
            className="font-arabic text-[26px] sm:text-[28px] leading-[2.2] text-right text-[var(--nq-text)] select-text break-words"
          >
            {rule.segments.map((seg, i) =>
              seg.highlight ? (
                <span key={i} style={{ color: accent }}>
                  {seg.text}
                </span>
              ) : (
                <React.Fragment key={i}>{seg.text}</React.Fragment>
              )
            )}
          </p>
        </div>
      </div>

      {/* Footer Reference Link */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span className="text-[12px] font-bengali text-[var(--nq-muted)]">
          {bn
            ? `সূরা ${rule.surahNameBn} • ${toBnDigits(rule.surah)}:${toBnDigits(rule.ayah)}`
            : `${rule.surahNameEn} • ${rule.surah}:${rule.ayah}`}
        </span>
        <button
          type="button"
          onClick={onOpenAyah}
          className="inline-flex items-center gap-1 text-[12px] font-semibold font-bengali text-[var(--nq-brand)] hover:underline cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          {bn ? 'কুরআনে পড়ুন' : 'Read in Quran'}
        </button>
      </div>

      {hasError && (
        <p className="text-[11.5px] text-amber-600 dark:text-amber-300 font-bengali">
          {bn
            ? 'অডিও লোড হয়নি — ইন্টারনেট সংযোগ পরীক্ষা করুন।'
            : 'Audio failed to load — check your internet connection.'}
        </p>
      )}
    </article>
  );
}
