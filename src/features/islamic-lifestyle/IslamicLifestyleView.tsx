import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  BookA,
  BookOpen,
  Calculator,
  Calendar,
  CheckSquare,
  Clock,
  GraduationCap,
  HandHeart,
  Heart,
  HeartHandshake,
  Landmark,
  Loader2,
  MoonStar,
  Search,
  Square,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { UiLang } from '../../types';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { stopArabicAudio, useArabicAudio } from './shared/arabicAudio';
import { findDistrictById } from './shared/bdDistricts';
import { formatSyncTime, numLocal } from './shared/formatters';
import { DEFAULT_PRAYER_SETTINGS, getSyncMeta, KEY_PRAYER_SETTINGS, lsGet } from './shared/storage';
import type { LifestyleModuleId, PrayerSettings } from './shared/types';
import { DuaAdhkarModule } from './dua-adhkar/DuaAdhkarModule';
import { IslamicCalendarModule } from './islamic-calendar/IslamicCalendarModule';
import { IslamicLearningModule } from './islamic-learning/IslamicLearningModule';
import { PrayerTimesModule } from './prayer-times/PrayerTimesModule';
import { ZakatCalculatorModule } from './zakat/ZakatCalculatorModule';
import { EventsRemindersModule } from './events-reminders/EventsRemindersModule';
import { AsmaUlHusnaModule } from './asma-ul-husna/AsmaUlHusnaModule';
import { LifestyleLibraryModule } from './library/LifestyleLibraryModule';
import { DailyAmalModule } from './daily-amal/DailyAmalModule';
import { HajjUmrahModule } from './hajj-umrah/HajjUmrahModule';
import { JanazahGuideModule } from './janazah/JanazahGuideModule';
import { IslamicDictionaryModule } from './dictionary/IslamicDictionaryModule';

interface IslamicLifestyleViewProps {
  uiLang: UiLang;
  dark: boolean;
}

const MODULES: Array<{
  id: Exclude<LifestyleModuleId, 'dashboard'>;
  group: 'core' | 'expanded';
  titleBn: string;
  titleEn: string;
  subtitleAr: string;
  descBn: string;
  descEn: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'prayer-times',
    group: 'core',
    titleBn: 'নামাজের সময়সূচি',
    titleEn: 'Prayer Times',
    subtitleAr: 'أوقات الصلاة',
    descBn: 'বাংলাদেশের ৬৪ জেলা, লাইভ কাউন্টডাউন, মাসিক সময়সূচি, হানাফি/শাফেঈ ও রিমাইন্ডার।',
    descEn: 'All 64 Bangladesh districts, live countdown, monthly timetable, and alerts.',
    icon: <Clock className="w-6 h-6" />,
  },
  {
    id: 'dua-adhkar',
    group: 'core',
    titleBn: 'দোয়া ও যিকির',
    titleEn: 'Dua & Adhkar',
    subtitleAr: 'الأدعية والأذكار',
    descBn: '১৫টি ক্যাটাগরি, সহীহ রেফারেন্স, উচ্চারণ, কাউন্টার, দৈনিক লক্ষ্য ও অফলাইন ব্যবহার।',
    descEn: '15 categories, verified references, counter, daily goal, and offline access.',
    icon: <HeartHandshake className="w-6 h-6" />,
  },
  {
    id: 'islamic-calendar',
    group: 'core',
    titleBn: 'রমজান ও ইসলামিক ক্যালেন্ডার',
    titleEn: 'Islamic Calendar & Ramadan',
    subtitleAr: 'التقويم الهجري ورمضان',
    descBn: 'হিজরি তারিখ, চাঁদ দেখা সমন্বয়, ৩০ দিনের রমজান সময়সূচি, চেকলিস্ট ও নফল রোজা।',
    descEn: 'Hijri calendar, moon-sighting offset, 30-day Ramadan schedule, and fasting guide.',
    icon: <Calendar className="w-6 h-6" />,
  },
  {
    id: 'islamic-learning',
    group: 'core',
    titleBn: 'ইসলামিক শিক্ষা',
    titleEn: 'Islamic Learning',
    subtitleAr: 'التعليم الإسلامي',
    descBn: 'নূরানী কায়দা, আরবি বর্ণমালা, তাজবীদ, নামাজ শিক্ষা ও কুইজ পরীক্ষা।',
    descEn: 'Noorani Qaida, Arabic alphabet, Tajweed, Salah learning, and interactive quizzes.',
    icon: <GraduationCap className="w-6 h-6" />,
  },
  {
    id: 'zakat',
    group: 'expanded',
    titleBn: 'যাকাত ক্যালকুলেটর',
    titleEn: 'Zakat Calculator',
    subtitleAr: 'حاسبة الزكاة',
    descBn: 'স্বর্ণ-রুপা, নগদ ও ব্যবসায়িক সম্পদ, ঋণ বাদ, নিসাব ব্যাখ্যা, প্রিন্ট ও ইতিহাস।',
    descEn: 'Gold/silver purity, BDT assets, liabilities, Nisab notes, printable report & history.',
    icon: <Calculator className="w-6 h-6" />,
  },
  {
    id: 'events-reminders',
    group: 'expanded',
    titleBn: 'ইসলামিক ইভেন্ট ও রিমাইন্ডার',
    titleEn: 'Islamic Events & Reminders',
    subtitleAr: 'المناسبات والتذكيرات',
    descBn: 'রমজান, ঈদ, আশুরা, সাপ্তাহিক জুমুআ ও রোজার রিমাইন্ডার এবং ব্যক্তিগত অ্যালার্ট।',
    descEn: 'Major Islamic dates, weekly Jumu\'ah & fasting reminders, and custom alerts.',
    icon: <BellRing className="w-6 h-6" />,
  },
  {
    id: 'asma-ul-husna',
    group: 'expanded',
    titleBn: 'আল্লাহর ৯৯টি সুন্দর নাম',
    titleEn: '99 Names of Allah',
    subtitleAr: 'أسماء الله الحسنى',
    descBn: 'সকল ৯৯ নাম, আরবি-বাংলা-ইংরেজি অর্থ, মুখস্থ মোড, কুইজ, প্রিয় তালিকা ও উচ্চারণ।',
    descEn: 'All 99 Names with meanings, memorization mode, quiz, favorites & audio.',
    icon: <Heart className="w-6 h-6" />,
  },
  {
    id: 'library',
    group: 'expanded',
    titleBn: 'ইসলামিক লাইব্রেরি',
    titleEn: 'Islamic Library',
    subtitleAr: 'المكتبة الإسلامية',
    descBn: 'মূল নূরুল কুরআন লাইব্রেরি, অফলাইন পিডিএফ রিডার ও ব্যক্তিগত পাঠ নোট।',
    descEn: 'Integrated Noorul Quran library, offline PDF reader, and personal reading notes.',
    icon: <BookOpen className="w-6 h-6" />,
  },
  {
    id: 'daily-amal',
    group: 'expanded',
    titleBn: 'দৈনিক আমল ও অভ্যাস ট্র্যাকার',
    titleEn: 'Daily Amal & Habit Tracker',
    subtitleAr: 'متتبع الأعمال اليومية',
    descBn: 'ম্যানুয়াল নামাজ চেক, কুরআন ও যিকির লক্ষ্য, রোজা, চার্ট এবং JSON ব্যাকআপ।',
    descEn: 'Manual Salah checklist, Quran/Dhikr links, fasting, 7-day chart & backup.',
    icon: <CheckSquare className="w-6 h-6" />,
  },
  {
    id: 'hajj-umrah',
    group: 'expanded',
    titleBn: 'হজ ও উমরাহ গাইড',
    titleEn: 'Hajj & Umrah Guide',
    subtitleAr: 'دليل الحج والعمرة',
    descBn: 'ধাপে ধাপে হজ ও উমরাহ, প্রমাণিত দোয়া, ফিকহ নোট ও প্রস্তুতির চেকলিস্ট।',
    descEn: 'Step-by-step Hajj & Umrah instructions, authentic Duas, Fiqh notes & checklist.',
    icon: <Landmark className="w-6 h-6" />,
  },
  {
    id: 'janazah',
    group: 'expanded',
    titleBn: 'জানাজা ও দাফন গাইড',
    titleEn: 'Janazah & Burial Guide',
    subtitleAr: 'أحكام الجنائز',
    descBn: 'গোসল, কাফন, ৪ তাকবীরের জানাজা নামাজ, দোয়া ও অডিও, দাফন, করণীয় ও ফিকহি মতভেদ।',
    descEn: 'Ghusl, Kafan, 4-Takbir Janazah Salah, Duas with audio, burial & Fiqh notes.',
    icon: <HandHeart className="w-6 h-6" />,
  },
  {
    id: 'dictionary',
    group: 'expanded',
    titleBn: 'ইসলামিক ডিকশনারি',
    titleEn: 'Islamic Dictionary',
    subtitleAr: 'القاموس الإسلامي وألفاظ القرآن',
    descBn: '১–১১৪ সূরার সকল কুরআনি শব্দ ও মূল অক্ষর (Root), ইসলামিক পরিভাষা, বাংলা অর্থ, অডিও ও প্রিয় তালিকা।',
    descEn: 'All Quran words (Surah 1–114), root search, Islamic terminology, Bangla/English meanings & favorites.',
    icon: <BookA className="w-6 h-6" />,
  },
];

export function IslamicLifestyleView({ uiLang, dark }: IslamicLifestyleViewProps) {
  const bn = uiLang === 'bn';
  const online = useOnlineStatus();
  const audio = useArabicAudio();
  const [activeModule, setActiveModule] = useState<LifestyleModuleId>('dashboard');
  const [search, setSearch] = useState('');
  const syncMeta = getSyncMeta();
  const prayerSettings = useMemo(
    () => lsGet<PrayerSettings>(KEY_PRAYER_SETTINGS, DEFAULT_PRAYER_SETTINGS),
    [activeModule]
  );
  const selectedDistrict = useMemo(
    () => findDistrictById(prayerSettings.districtId),
    [prayerSettings.districtId]
  );

  const currentMeta = MODULES.find((m) => m.id === activeModule) ?? null;

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return MODULES;
    return MODULES.filter(
      (m) =>
        m.titleBn.toLowerCase().includes(q) ||
        m.titleEn.toLowerCase().includes(q) ||
        m.descBn.toLowerCase().includes(q) ||
        m.descEn.toLowerCase().includes(q)
    );
  }, [search]);

  const lastSync =
    activeModule === 'prayer-times'
      ? syncMeta.prayerLastSync
      : activeModule === 'dua-adhkar'
      ? syncMeta.duaLastSync
      : activeModule === 'islamic-calendar' || activeModule === 'events-reminders'
      ? syncMeta.calendarLastSync
      : activeModule === 'islamic-learning'
      ? syncMeta.learningLastSync
      : activeModule === 'asma-ul-husna'
      ? syncMeta.asmaLastSync
      : activeModule === 'hajj-umrah'
      ? syncMeta.hajjLastSync
      : activeModule === 'janazah'
      ? syncMeta.janazahLastSync
      : activeModule === 'dictionary'
      ? syncMeta.dictionaryLastSync
      : syncMeta.prayerLastSync ||
        syncMeta.duaLastSync ||
        syncMeta.calendarLastSync ||
        syncMeta.learningLastSync ||
        syncMeta.asmaLastSync ||
        syncMeta.hajjLastSync ||
        syncMeta.janazahLastSync ||
        syncMeta.dictionaryLastSync;

  const card = dark
    ? 'bg-[#080f0d] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-black/8 text-[#052e24]';

  return (
    <div className="space-y-5 font-bengali">
      {/* Header Banner */}
      <section className="rounded-2xl bg-gradient-to-br from-[#052e24] via-[#0b4635] to-[#080f0d] text-[#f5f2ea] p-5 sm:p-6 border border-[#d6b36a]/25 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            {activeModule !== 'dashboard' && (
              <button
                type="button"
                onClick={() => setActiveModule('dashboard')}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-[#d6b36a]/30 text-xs font-semibold text-[#f0d99a] mb-2 cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {bn ? 'ইসলামিক লাইফস্টাইল ড্যাশবোর্ডে ফিরুন' : 'Back to Islamic Lifestyle'}
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-[#d6b36a]/20 border border-[#d6b36a]/40 text-[#f0d99a] flex items-center justify-center shrink-0">
                {currentMeta ? currentMeta.icon : <MoonStar className="w-5 h-5" />}
              </span>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold leading-tight">
                  {currentMeta
                    ? bn
                      ? currentMeta.titleBn
                      : currentMeta.titleEn
                    : bn
                    ? 'ইসলামিক লাইফস্টাইল'
                    : 'Islamic Lifestyle'}
                </h1>
                <p dir="rtl" lang="ar" className="font-arabic text-sm text-[#f0d99a]/90 leading-[1.85] mt-1">
                  {currentMeta ? currentMeta.subtitleAr : 'نمط الحياة الإسلامي'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#f5f2ea]/85">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                online
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                  : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
              }`}
            >
              {online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {online ? (bn ? 'অনলাইন' : 'Online') : bn ? 'অফলাইন মোড' : 'Offline Mode'}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-black/25 border border-white/10">
              {bn ? 'সিঙ্ক:' : 'Synced:'} {formatSyncTime(lastSync, uiLang)}
            </span>
          </div>
        </div>
      </section>

      {/* Active Audio Feedback Bar (applies to Dua, Learning, 99 Names, Hajj/Umrah) */}
      {audio.status !== 'idle' && (
        <div
          className={`rounded-xl border px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm ${
            audio.status === 'error'
              ? 'border-red-500/35 bg-red-500/10 text-red-500'
              : 'border-[#d6b36a]/40 bg-[#101b17] text-[#f0d99a]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {audio.status === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Volume2 className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate font-semibold">
              {audio.status === 'loading'
                ? bn
                  ? 'অডিও লোড হচ্ছে...'
                  : 'Loading Arabic audio...'
                : audio.status === 'error'
                ? audio.errorMsg || (bn ? 'অডিও চালু করা যায়নি।' : 'Could not play audio.')
                : bn
                ? 'আরবি অডিও চলছে (অফলাইনে সংরক্ষিত থাকবে)'
                : 'Playing Arabic audio (cached offline)'}
            </span>
          </div>
          <button
            type="button"
            onClick={stopArabicAudio}
            className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            {bn ? 'বন্ধ' : 'Stop'}
          </button>
        </div>
      )}

      {/* Dashboard — Unified 12 Module Cards with Featured Daily Essentials */}
      {activeModule === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm opacity-75">
              {bn
                ? `মোট ${numLocal(MODULES.length, uiLang)}টি ইসলামিক লাইফস্টাইল মডিউল (সম্পূর্ণ অফলাইন-সহায়ক)`
                : `${MODULES.length} Islamic Lifestyle modules inside one unified hub`}
            </p>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={bn ? 'মডিউল খুঁজুন...' : 'Filter modules...'}
                className={`w-full pl-10 pr-3 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#d6b36a] ${
                  dark ? 'bg-[#101b17] border-[#d6b36a]/20 text-white' : 'bg-[#ffffff] border-black/10'
                }`}
              />
            </div>
          </div>

          {!search.trim() ? (
            <>
              {/* Featured Row: Prayer Times (Emerald Anchor) + Core Daily Essentials */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5 items-stretch">
                {MODULES.filter((m) => m.group === 'core').map((m) => {
                  const isPrayer = m.id === 'prayer-times';
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setActiveModule(m.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`group rounded-2xl border p-5 sm:p-6 h-full text-left transition-all flex flex-col justify-between gap-4 cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                        isPrayer
                          ? 'bg-[#052e24] text-[#f5f2ea] border-[#d6b36a]/45 shadow-sm'
                          : `${card} hover:border-[#d6b36a]`
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                            isPrayer
                              ? 'bg-[#d6b36a]/20 text-[#f0d99a] border-[#d6b36a]/40'
                              : 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/30'
                          }`}
                        >
                          {m.icon}
                        </span>
                        <span className="font-arabic text-base text-[#f0d99a]" dir="rtl" lang="ar">{m.subtitleAr}</span>
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <h2
                          className={`text-lg font-bold transition-colors ${
                            isPrayer ? 'text-[#f5f2ea]' : 'group-hover:text-[#d6b36a]'
                          }`}
                        >
                          {bn ? m.titleBn : m.titleEn}
                        </h2>
                        {isPrayer && (
                          <p className="text-xs font-medium text-[#f0d99a]/90">
                            {bn
                              ? `নির্বাচিত জেলা: ${selectedDistrict.bn} · ${prayerSettings.school === 1 ? 'হানাফি' : 'শাফেঈ'}`
                              : `District: ${selectedDistrict.en} · ${prayerSettings.school === 1 ? 'Hanafi' : 'Shafi'}`}
                          </p>
                        )}
                        <p className={`text-xs sm:text-sm leading-relaxed ${isPrayer ? 'text-[#f5f2ea]/80' : 'opacity-75'}`}>
                          {bn ? m.descBn : m.descEn}
                        </p>
                      </div>
                      <div
                        className={`pt-2.5 border-t flex items-center justify-between text-xs font-semibold ${
                          isPrayer ? 'border-white/15 text-[#f0d99a]' : 'border-current/10 text-[#d6b36a]'
                        }`}
                      >
                        <span>{bn ? 'মডিউল খুলুন' : 'Open Module'}</span>
                        <span className="group-hover:translate-x-1 transition-transform">→</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Expanded Lifestyle Modules */}
              <div className="space-y-3">
                <h2 className="text-sm font-bold opacity-70 font-bengali">
                  {bn ? 'আরও ইসলামিক টুলস ও গাইড' : 'More Islamic Tools & Guides'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5 items-stretch">
                  {MODULES.filter((m) => m.group === 'expanded').map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setActiveModule(m.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`group rounded-2xl border p-5 h-full text-left transition-all hover:border-[#d6b36a] hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between gap-4 cursor-pointer ${card}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="w-11 h-11 rounded-2xl bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/30 flex items-center justify-center shrink-0">
                          {m.icon}
                        </span>
                        <span className="font-arabic text-base text-[#d6b36a]" dir="rtl" lang="ar">{m.subtitleAr}</span>
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <h3 className="text-base sm:text-lg font-bold group-hover:text-[#d6b36a] transition-colors">
                          {bn ? m.titleBn : m.titleEn}
                        </h3>
                        <p className="text-xs sm:text-sm opacity-75 leading-relaxed">
                          {bn ? m.descBn : m.descEn}
                        </p>
                      </div>
                      <div className="pt-2.5 border-t border-current/10 flex items-center justify-between text-xs font-semibold text-[#d6b36a]">
                        <span>{bn ? 'মডিউল খুলুন' : 'Open Module'}</span>
                        <span className="group-hover:translate-x-1 transition-transform">→</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5 items-stretch">
              {filteredModules.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setActiveModule(m.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`group rounded-2xl border p-5 h-full text-left transition-all hover:border-[#d6b36a] hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between gap-4 cursor-pointer ${card}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="w-11 h-11 rounded-2xl bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/30 flex items-center justify-center shrink-0">
                      {m.icon}
                    </span>
                    <span className="font-arabic text-base text-[#d6b36a]" dir="rtl" lang="ar">{m.subtitleAr}</span>
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <h2 className="text-base sm:text-lg font-bold group-hover:text-[#d6b36a] transition-colors">
                      {bn ? m.titleBn : m.titleEn}
                    </h2>
                    <p className="text-xs sm:text-sm opacity-75 leading-relaxed">
                      {bn ? m.descBn : m.descEn}
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-current/10 flex items-center justify-between text-xs font-semibold text-[#d6b36a]">
                    <span>{bn ? 'মডিউল খুলুন' : 'Open Module'}</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Core Module Views */}
      {activeModule === 'prayer-times' && <PrayerTimesModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'dua-adhkar' && <DuaAdhkarModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'islamic-calendar' && <IslamicCalendarModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'islamic-learning' && <IslamicLearningModule uiLang={uiLang} dark={dark} />}

      {/* Expanded Module Views */}
      {activeModule === 'zakat' && <ZakatCalculatorModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'events-reminders' && <EventsRemindersModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'asma-ul-husna' && <AsmaUlHusnaModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'library' && <LifestyleLibraryModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'daily-amal' && <DailyAmalModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'hajj-umrah' && <HajjUmrahModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'janazah' && <JanazahGuideModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'dictionary' && <IslamicDictionaryModule uiLang={uiLang} dark={dark} />}
    </div>
  );
}
