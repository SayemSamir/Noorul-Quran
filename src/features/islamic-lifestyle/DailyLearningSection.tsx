import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  HeartHandshake,
  HelpCircle,
  History,
  MessageSquareQuote,
  RefreshCw,
  ScrollText,
  Volume2,
} from 'lucide-react';
import type { UiLang } from '../../types';
import {
  CHARACTER_LESSONS,
  DAILY_AYAHS,
  DAILY_HADITHS,
  getDayOfYearSeed,
  HISTORICAL_FACTS,
  STUDY_QUESTIONS,
} from './shared/dailyLearning';
import { speakArabic } from './shared/formatters';
import type { DuaItem, LifestyleModuleId } from './shared/types';

interface DailyLearningSectionProps {
  uiLang: UiLang;
  dark: boolean;
  onOpenModule: (moduleId: Exclude<LifestyleModuleId, 'dashboard'>, query?: string) => void;
}

export function DailyLearningSection({ uiLang, dark, onOpenModule }: DailyLearningSectionProps) {
  const bn = uiLang === 'bn';
  const [seedOffset, setSeedOffset] = useState(0);
  const [dailyDua, setDailyDua] = useState<DuaItem | null>(null);
  const [pickedOption, setPickedOption] = useState<number | null>(null);

  const seed = getDayOfYearSeed() + seedOffset;
  const ayah = DAILY_AYAHS[seed % DAILY_AYAHS.length];
  const hadith = DAILY_HADITHS[seed % DAILY_HADITHS.length];
  const historyFact = HISTORICAL_FACTS[seed % HISTORICAL_FACTS.length];
  const lesson = CHARACTER_LESSONS[seed % CHARACTER_LESSONS.length];
  const question = STUDY_QUESTIONS[seed % STUDY_QUESTIONS.length];

  useEffect(() => {
    setPickedOption(null);
  }, [seed]);

  useEffect(() => {
    let active = true;
    fetch('/data/islamic-lifestyle/dua/duas.json')
      .then((r) => r.json())
      .then((json: { duas?: DuaItem[] }) => {
        if (!active || !Array.isArray(json.duas) || json.duas.length === 0) return;
        setDailyDua(json.duas[seed % json.duas.length]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [seed]);

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  const muted = dark ? 'text-[#a8b3aa]' : 'text-[#4f5d56]';

  return (
    <section className="space-y-4 pt-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-current/10">
        <div>
          <p className={`text-xs font-medium ${muted}`}>
            {bn ? 'প্রামাণিক উৎসভিত্তিক পাঠ' : 'Source-Attributed Study'}
          </p>
          <h2 className="text-lg sm:text-xl font-bold mt-0.5">
            {bn ? 'দৈনিক ইসলামিক শিক্ষা ও স্মারক' : 'Daily Islamic Learning'}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setSeedOffset((s) => s + 1)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition w-fit whitespace-nowrap ${card} hover:border-[#d6b36a]`}
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#d6b36a]" />
          <span>{bn ? 'পরবর্তী পাঠ দেখুন' : 'Next Reading'}</span>
        </button>
      </div>

      {/* Primary Quotations: Daily Ayah, Hadith & Dua */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* Daily Ayah */}
        <article className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${card}`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#d6b36a]">
                <BookOpen className="w-3.5 h-3.5" />
                {bn ? 'আজকের আয়াত' : 'Daily Quran Ayah'}
              </span>
              <button
                type="button"
                onClick={() => speakArabic(ayah.arabic)}
                aria-label={bn ? 'আয়াত শুনুন' : 'Listen to ayah'}
                className={`p-1.5 rounded-lg hover:bg-[#d6b36a]/15 cursor-pointer ${muted}`}
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p dir="rtl" lang="ar" className="font-arabic text-xl sm:text-2xl leading-[2.0] text-right">
              {ayah.arabic}
            </p>
            <p className="text-sm leading-relaxed opacity-90">{bn ? ayah.bn : ayah.en}</p>
          </div>
          <p className={`text-xs pt-3 border-t border-current/10 ${muted}`}>
            {bn ? ayah.refBn : ayah.refEn}
          </p>
        </article>

        {/* Daily Hadith */}
        <article className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${card}`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#d6b36a]">
                <ScrollText className="w-3.5 h-3.5" />
                {bn ? 'আজকের হাদিস' : 'Daily Hadith'}
              </span>
              <button
                type="button"
                onClick={() => speakArabic(hadith.arabic)}
                aria-label={bn ? 'হাদিস শুনুন' : 'Listen to hadith'}
                className={`p-1.5 rounded-lg hover:bg-[#d6b36a]/15 cursor-pointer ${muted}`}
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p dir="rtl" lang="ar" className="font-arabic text-lg sm:text-xl leading-[2.0] text-right">
              {hadith.arabic}
            </p>
            <p className="text-sm leading-relaxed opacity-90">{bn ? hadith.bn : hadith.en}</p>
          </div>
          <p className={`text-xs pt-3 border-t border-current/10 ${muted}`}>
            {bn ? hadith.refBn : hadith.refEn}
          </p>
        </article>

        {/* Daily Dua */}
        <article className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${card}`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#d6b36a]">
                <HeartHandshake className="w-3.5 h-3.5" />
                {bn ? 'আজকের দোয়া' : 'Daily Dua'}
              </span>
              {dailyDua && (
                <button
                  type="button"
                  onClick={() => speakArabic(dailyDua.arabic)}
                  aria-label={bn ? 'দোয়া শুনুন' : 'Listen to dua'}
                  className={`p-1.5 rounded-lg hover:bg-[#d6b36a]/15 cursor-pointer ${muted}`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {dailyDua ? (
              <>
                <p className="text-xs font-bold opacity-85">
                  {bn ? dailyDua.titleBn : dailyDua.titleEn}
                </p>
                <p dir="rtl" lang="ar" className="font-arabic text-lg sm:text-xl leading-[2.0] text-right line-clamp-3">
                  {dailyDua.arabic}
                </p>
                <p className="text-xs sm:text-sm leading-relaxed opacity-90 line-clamp-3">
                  {bn ? dailyDua.meaningBn : dailyDua.meaningEn}
                </p>
              </>
            ) : (
              <p className={`text-xs ${muted}`}>{bn ? 'দোয়া লোড হচ্ছে...' : 'Loading Dua...'}</p>
            )}
          </div>
          <div className="pt-3 border-t border-current/10 flex items-center justify-between gap-2 text-xs">
            <span className={`truncate ${muted}`}>{dailyDua?.reference || ''}</span>
            <button
              type="button"
              onClick={() => onOpenModule('dua-adhkar', dailyDua?.titleBn)}
              className="font-semibold text-[#d6b36a] hover:underline shrink-0 cursor-pointer"
            >
              {bn ? 'সব দোয়া' : 'All Duas'}
            </button>
          </div>
        </article>
      </div>

      {/* Secondary Row: Historical Fact, Character Lesson & Study Question */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <article className={`rounded-2xl border p-5 flex flex-col justify-between gap-3 ${card}`}>
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#d6b36a]">
              <History className="w-3.5 h-3.5" />
              <span>{bn ? 'ইসলামের ইতিহাস' : 'Islamic History'}</span>
              <span className={muted}>·</span>
              <span className={`font-normal ${muted}`}>{bn ? historyFact.eraBn : historyFact.eraEn}</span>
            </div>
            <h3 className="text-sm sm:text-base font-bold">
              {bn ? historyFact.titleBn : historyFact.titleEn}
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed opacity-85">
              {bn ? historyFact.bodyBn : historyFact.bodyEn}
            </p>
          </div>
          <p className={`text-[11px] pt-2 border-t border-current/10 ${muted}`}>{historyFact.source}</p>
        </article>

        <article className={`rounded-2xl border p-5 flex flex-col justify-between gap-3 ${card}`}>
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#d6b36a]">
              <MessageSquareQuote className="w-3.5 h-3.5" />
              <span>{bn ? 'চরিত্র গঠন ও আদব' : 'Character & Adab'}</span>
            </div>
            <h3 className="text-sm sm:text-base font-bold">
              {bn ? lesson.titleBn : lesson.titleEn}
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed opacity-85">
              {bn ? lesson.bodyBn : lesson.bodyEn}
            </p>
          </div>
          <p className={`text-[11px] pt-2 border-t border-current/10 ${muted}`}>{lesson.source}</p>
        </article>

        <article className={`rounded-2xl border p-5 flex flex-col justify-between gap-3 ${card}`}>
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#d6b36a]">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{bn ? 'আজকের শিক্ষামূলক প্রশ্ন' : 'Quick Study Question'}</span>
            </div>
            <h3 className="text-sm font-bold leading-snug">
              {bn ? question.questionBn : question.questionEn}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {(bn ? question.optionsBn : question.optionsEn).map((opt, idx) => {
                const isPicked = pickedOption === idx;
                const isRight = idx === question.answerIndex;
                let cls = dark
                  ? 'border-white/15 bg-white/5 hover:border-[#d6b36a]/50'
                  : 'border-[#052e24]/15 bg-[#f8f6f0] hover:border-[#052e24]/40';
                if (pickedOption !== null) {
                  if (isRight) cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
                  else if (isPicked) cls = 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setPickedOption(idx)}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-semibold text-left transition cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {pickedOption !== null && (
              <p className="text-xs leading-relaxed opacity-90 flex items-start gap-1.5 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{bn ? question.explanationBn : question.explanationEn}</span>
              </p>
            )}
          </div>
          <p className={`text-[11px] pt-2 border-t border-current/10 ${muted}`}>{question.source}</p>
        </article>
      </div>
    </section>
  );
}
