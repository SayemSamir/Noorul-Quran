import React, { useEffect, useMemo, useRef, useState } from 'react';
import { registerBackHandler } from '../../lib/backNavigation';
import {
  ArrowLeft,
  BellRing,
  BookA,
  BookOpen,
  Calculator,
  Calendar,
  CheckSquare,
  Clock,
  Fingerprint,
  GraduationCap,
  HandHeart,
  Heart,
  HeartHandshake,
  Landmark,
  Loader2,
  LocateFixed,
  MapPin,
  MoonStar,
  Scale,
  Search,
  Square,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { UiLang } from '../../types';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { stopArabicAudio, useArabicAudio } from './shared/arabicAudio';
import { BD_DISTRICTS, findDistrictById, findNearestDistrict } from './shared/bdDistricts';
import { detectUserLocation } from './shared/geolocation';
import {
  applyMinuteOffset,
  CORE_PRAYERS,
  formatCountdown,
  formatSyncTime,
  formatTimeDisplay,
  hhmmToMinutes,
  HIJRI_MONTHS_BN,
  numLocal,
  PRAYER_LABELS,
} from './shared/formatters';
import {
  loadLifestyleSearchIndex,
  type LifestyleSearchHit,
  type ResourceCounts,
  type SearchResultGroup,
} from './shared/lifestyleSearch';
import {
  DEFAULT_PRAYER_SETTINGS,
  getSyncMeta,
  KEY_ASMA_STATE,
  KEY_CALENDAR_PREFS,
  KEY_DUA_STATE,
  KEY_HALAL_FAVS,
  KEY_PRAYER_SETTINGS,
  KEY_TASBIH_STATE,
  lsGet,
  lsSet,
} from './shared/storage';
import type {
  CorePrayerName,
  DailyPrayerTimings,
  LifestyleModuleId,
  PrayerName,
  PrayerSettings,
} from './shared/types';
import { fetchMonthlyPrayerTimes } from './prayer-times/prayerService';
import { DailyLearningSection } from './DailyLearningSection';
import { DuaAdhkarModule } from './dua-adhkar/DuaAdhkarModule';
import { DigitalTasbihModule } from './tasbih/DigitalTasbihModule';
import { IslamicCalendarModule } from './islamic-calendar/IslamicCalendarModule';
import { IslamicLearningModule } from './islamic-learning/IslamicLearningModule';
import { PrayerTimesModule } from './prayer-times/PrayerTimesModule';
import { ZakatCalculatorModule } from './zakat/ZakatCalculatorModule';
import { EventsRemindersModule } from './events-reminders/EventsRemindersModule';
import { AsmaUlHusnaModule } from './asma-ul-husna/AsmaUlHusnaModule';
import { LifestyleLibraryModule } from './library/LifestyleLibraryModule';
import { DailyAmalModule } from './daily-amal/DailyAmalModule';
import { HajjUmrahModule } from './hajj-umrah/HajjUmrahModule';
import { HalalHaramModule } from './halal-haram/HalalHaramModule';
import { JanazahGuideModule } from './janazah/JanazahGuideModule';
import { IslamicDictionaryModule } from './dictionary/IslamicDictionaryModule';

interface IslamicLifestyleViewProps {
  uiLang: UiLang;
  dark: boolean;
  initialModule?: LifestyleModuleId;
  initialSubTab?: string;
  initialModuleNonce?: number;
}

const STRIP_PRAYERS: PrayerName[] = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

interface ModuleDef {
  id: Exclude<LifestyleModuleId, 'dashboard'>;
  group: 'core' | 'expanded';
  titleBn: string;
  titleEn: string;
  subtitleAr: string;
  descBn: string;
  descEn: string;
  icon: React.ReactNode;
  meta?: (counts: ResourceCounts | null, bn: boolean) => string;
}

const MODULES: ModuleDef[] = [
  {
    id: 'prayer-times',
    group: 'core',
    titleBn: 'নামাজের সময়সূচি ও কিবলা',
    titleEn: 'Prayer Times & Qibla',
    subtitleAr: 'أوقات الصلاة والقبلة',
    descBn: 'বাংলাদেশের ৬৪ জেলা, লাইভ কাউন্টডাউন, কিবলা কম্পাস, মাসিক সময়সূচি ও আযান অ্যালার্ট।',
    descEn: '64 Bangladesh districts, live countdown, Qibla compass, monthly timetable, and alerts.',
    icon: <Clock className="w-5 h-5" />,
    meta: (_c, bn) => (bn ? '৬৪ জেলা · কিবলা কম্পাস' : '64 districts · Qibla'),
  },
  {
    id: 'dua-adhkar',
    group: 'core',
    titleBn: 'দোয়া ও যিকির',
    titleEn: 'Dua & Adhkar',
    subtitleAr: 'الأدعية والأذكار',
    descBn: 'প্রামাণিক রেফারেন্সসহ দোয়া, বাংলা উচ্চারণ, অর্থ, প্রিয় তালিকা ও আরবি অডিও।',
    descEn: 'Verified Duas with references, pronunciation, meanings, favorites, and Arabic audio.',
    icon: <HeartHandshake className="w-5 h-5" />,
    meta: (c, bn) =>
      c && c.duas > 0
        ? bn
          ? `${numLocal(c.duaCategories, 'bn')} ক্যাটাগরি · ${numLocal(c.duas, 'bn')} দোয়া`
          : `${c.duaCategories} categories · ${c.duas} duas`
        : bn
        ? '২২ ক্যাটাগরি · ৪২২ দোয়া'
        : '22 categories · 422 duas',
  },
  {
    id: 'tasbih',
    group: 'core',
    titleBn: 'ডিজিটাল তাসবিহ',
    titleEn: 'Digital Tasbih',
    subtitleAr: 'التسبيح والذكر',
    descBn: 'স্পর্শ-বান্ধব কাউন্টার, Undo, ভাইব্রেশন, কাস্টম লক্ষ্য, দৈনিক অগ্রগতি ও যিকির ইতিহাস।',
    descEn: 'Touch-friendly counter, undo, haptics, custom targets, daily progress, and history.',
    icon: <Fingerprint className="w-5 h-5" />,
    meta: (_c, bn) => (bn ? '৮ প্রিসেট যিকির · ইতিহাস' : '8 presets · History'),
  },
  {
    id: 'islamic-calendar',
    group: 'core',
    titleBn: 'রমজান ও ইসলামিক ক্যালেন্ডার',
    titleEn: 'Islamic Calendar & Ramadan',
    subtitleAr: 'التقويم الهجري ورمضان',
    descBn: 'হিজরি তারিখ, চাঁদ দেখা সমন্বয়, ৩০ দিনের রমজান সময়সূচি ও নফল রোজার গাইড।',
    descEn: 'Hijri calendar, moon-sighting offset, 30-day Ramadan schedule, and fasting guide.',
    icon: <Calendar className="w-5 h-5" />,
    meta: (c, bn) =>
      c && c.events > 0
        ? bn
          ? `${numLocal(c.events, 'bn')}টি দিবস · চাঁদ দেখা সমন্বয়`
          : `${c.events} events · Offset`
        : bn
        ? 'রমজান · চাঁদ দেখা সমন্বয়'
        : 'Ramadan · Offset',
  },
  {
    id: 'islamic-learning',
    group: 'core',
    titleBn: 'ইসলামিক শিক্ষা',
    titleEn: 'Islamic Learning',
    subtitleAr: 'التعليم الإسلامي',
    descBn: 'নূরানী কায়দা, আরবি বর্ণমালা, তাজবীদ, নামাজ শিক্ষা ও কুইজ পরীক্ষা।',
    descEn: 'Noorani Qaida, Arabic alphabet, Tajweed, Salah learning, and interactive quizzes.',
    icon: <GraduationCap className="w-5 h-5" />,
    meta: (c, bn) =>
      c && c.courses > 0
        ? bn
          ? `${numLocal(c.courses, 'bn')}টি কোর্স · ২৮ হরফ`
          : `${c.courses} courses · 28 letters`
        : bn
        ? '৪টি কোর্স · ২৮ হরফ'
        : '4 courses · 28 letters',
  },
  {
    id: 'zakat',
    group: 'expanded',
    titleBn: 'যাকাত ক্যালকুলেটর',
    titleEn: 'Zakat Calculator',
    subtitleAr: 'حاسبة الزكاة',
    descBn: 'একাধিক মুদ্রা, ঐচ্ছিক স্পট রেফারেন্স দর, স্বর্ণ-রুপা, ঋণ বাদ, নিসাব ব্যাখ্যা ও প্রিন্ট।',
    descEn: 'Multi-currency, optional spot reference lookup, gold/silver purity, Nisab, and print.',
    icon: <Calculator className="w-5 h-5" />,
    meta: (_c, bn) => (bn ? '৬ মুদ্রা · প্রিন্ট ও ইতিহাস' : '6 currencies · History'),
  },
  {
    id: 'halal-haram',
    group: 'expanded',
    titleBn: 'হালাল ও হারাম গাইড',
    titleEn: 'Halal & Haram Guide',
    subtitleAr: 'الحلال والحرام',
    descBn: 'খাদ্য, উপার্জন, ব্যবসা, লেনদেন, পরিবার ও দৈনন্দিন বিষয়ে সূত্রভিত্তিক ফিকহি ধারণা।',
    descEn: 'Sourced rulings overview across food, earnings, trade, finance, family, and daily life.',
    icon: <Scale className="w-5 h-5" />,
    meta: (c, bn) =>
      c && c.halalTopics > 0
        ? bn
          ? `৬ বিভাগ · ${numLocal(c.halalTopics, 'bn')}টি বিষয়`
          : `6 domains · ${c.halalTopics} topics`
        : bn
        ? '৬ বিভাগ · মতভেদ নোট'
        : '6 domains · Nuanced',
  },
  {
    id: 'hajj-umrah',
    group: 'expanded',
    titleBn: 'হজ ও উমরাহ গাইড',
    titleEn: 'Hajj & Umrah Guide',
    subtitleAr: 'دليل الحج والعمرة',
    descBn: 'ধাপে ধাপে হজ ও উমরাহ, প্রমাণিত দোয়া, প্রিন্টযোগ্য চেকলিস্ট ও প্রশ্নোত্তর (FAQ)।',
    descEn: 'Step-by-step Hajj & Umrah guide, Duas, printable checklist, and scholarly FAQ.',
    icon: <Landmark className="w-5 h-5" />,
    meta: (c, bn) =>
      c && c.hajjSteps > 0
        ? bn
          ? `${numLocal(c.hajjSteps, 'bn')} হজ · ${numLocal(c.umrahSteps, 'bn')} উমরাহ ধাপ`
          : `${c.hajjSteps} Hajj · ${c.umrahSteps} Umrah`
        : bn
        ? 'প্রিন্ট চেকলিস্ট · FAQ'
        : 'Printable · FAQ',
  },
  {
    id: 'asma-ul-husna',
    group: 'expanded',
    titleBn: 'আল্লাহর ৯৯টি সুন্দর নাম',
    titleEn: '99 Names of Allah',
    subtitleAr: 'أسماء الله الحسنى',
    descBn: 'সকল ৯৯ নাম, আরবি-বাংলা-ইংরেজি অর্থ, মুখস্থ মোড, কুইজ, প্রিয় তালিকা ও অডিও।',
    descEn: 'All 99 Names with meanings, memorization mode, quiz, favorites, and audio.',
    icon: <Heart className="w-5 h-5" />,
    meta: (_c, bn) => (bn ? '৯৯ নাম · কুইজ ও মুখস্থ' : '99 names · Quiz'),
  },
  {
    id: 'daily-amal',
    group: 'expanded',
    titleBn: 'দৈনিক আমল ও অভ্যাস ট্র্যাকার',
    titleEn: 'Daily Amal & Habit Tracker',
    subtitleAr: 'متتبع الأعمال اليومية',
    descBn: 'ম্যানুয়াল নামাজ চেক, সকাল-সন্ধ্যার যিকির, কুরআন লক্ষ্য, সাপ্তাহিক সারসংক্ষেপ ও ব্যাকআপ।',
    descEn: 'Manual Salah checklist, morning/evening Adhkar, Quran goal, weekly summary & backup.',
    icon: <CheckSquare className="w-5 h-5" />,
    meta: (_c, bn) => (bn ? '৭ দিনের সারসংক্ষেপ · গোপনীয়' : '7-day summary · Private'),
  },
  {
    id: 'events-reminders',
    group: 'expanded',
    titleBn: 'ইসলামিক ইভেন্ট ও রিমাইন্ডার',
    titleEn: 'Islamic Events & Reminders',
    subtitleAr: 'المناسبات والتذكيرات',
    descBn: 'রমজান, ঈদ, আশুরা, সাপ্তাহিক জুমুআ ও রোজার রিমাইন্ডার এবং ব্যক্তিগত অ্যালার্ট।',
    descEn: "Major Islamic dates, weekly Jumu'ah & fasting reminders, and custom alerts.",
    icon: <BellRing className="w-5 h-5" />,
    meta: (_c, bn) => (bn ? 'কাস্টম অ্যালার্ট' : 'Custom alerts'),
  },
  {
    id: 'library',
    group: 'expanded',
    titleBn: 'ইসলামিক লাইব্রেরি',
    titleEn: 'Islamic Library',
    subtitleAr: 'المكتبة الإسلامية',
    descBn: 'মূল নূরুল কুরআন লাইব্রেরি, অফলাইন পিডিএফ রিডার ও ব্যক্তিগত পাঠ নোট।',
    descEn: 'Connected Noorul Quran library, offline PDF reader, and personal reading notes.',
    icon: <BookOpen className="w-5 h-5" />,
    meta: (_c, bn) => (bn ? 'মূল লাইব্রেরির সাথে যুক্ত' : 'Unified library'),
  },
  {
    id: 'janazah',
    group: 'expanded',
    titleBn: 'জানাজা ও দাফন গাইড',
    titleEn: 'Janazah & Burial Guide',
    subtitleAr: 'أحكام الجنائز',
    descBn: 'গোসল, কাফন, ৪ তাকবীরের জানাজা নামাজ, দোয়া ও অডিও, দাফন ও ফিকহি মতভেদ।',
    descEn: 'Ghusl, Kafan, 4-Takbir Janazah Salah, Duas with audio, burial, and Fiqh notes.',
    icon: <HandHeart className="w-5 h-5" />,
    meta: (c, bn) =>
      c && c.janazahSections > 0
        ? bn
          ? `${numLocal(c.janazahSections, 'bn')}টি অধ্যায় · চেকলিস্ট`
          : `${c.janazahSections} sections · Checklist`
        : bn
        ? '৬ অধ্যায় · দোয়া'
        : '6 sections · Duas',
  },
  {
    id: 'dictionary',
    group: 'expanded',
    titleBn: 'ইসলামিক ডিকশনারি',
    titleEn: 'Islamic Dictionary',
    subtitleAr: 'القاموس الإسلامي وألفاظ القرآن',
    descBn: '১–১১৪ সূরার কুরআনি শব্দ ও মূল অক্ষর (Root), ইসলামিক পরিভাষা, অর্থ ও অডিও।',
    descEn: 'Quran words (Surah 1–114), root search, Islamic terminology, meanings & audio.',
    icon: <BookA className="w-5 h-5" />,
    meta: (c, bn) =>
      c && c.dictionaryWords > 0
        ? bn
          ? `${numLocal(c.dictionaryWords, 'bn')} পরিভাষা · ১১৪ সূরা`
          : `${c.dictionaryWords} terms · 114 Surahs`
        : bn
        ? 'মূল অক্ষর ও পরিভাষা'
        : 'Roots & terms',
  },
];

const GROUP_LABELS: Record<SearchResultGroup, { bn: string; en: string }> = {
  module: { bn: 'মডিউল', en: 'Module' },
  dua: { bn: 'দোয়া ও যিকির', en: 'Dua' },
  asma: { bn: 'আসমাউল হুসনা', en: '99 Names' },
  halal: { bn: 'হালাল ও হারাম', en: 'Halal & Haram' },
  hajj: { bn: 'হজ ও উমরাহ', en: 'Hajj & Umrah' },
  event: { bn: 'দিবস ও ক্যালেন্ডার', en: 'Event' },
  dictionary: { bn: 'ডিকশনারি', en: 'Dictionary' },
  learning: { bn: 'ইসলামিক শিক্ষা', en: 'Learning' },
};

export function IslamicLifestyleView({
  uiLang,
  dark,
  initialModule,
  initialSubTab,
  initialModuleNonce,
}: IslamicLifestyleViewProps) {
  const bn = uiLang === 'bn';
  const online = useOnlineStatus();
  const audio = useArabicAudio();
  const searchRef = useRef<HTMLDivElement>(null);

  const [activeModule, setActiveModule] = useState<LifestyleModuleId>(initialModule ?? 'dashboard');
  const [deepLink, setDeepLink] = useState<{ query?: string; subTab?: string }>(() =>
    initialSubTab ? { subTab: initialSubTab } : {}
  );

  useEffect(() => {
    if (initialModule) {
      setActiveModule(initialModule);
      setDeepLink(initialSubTab ? { subTab: initialSubTab } : {});
    }
  }, [initialModule, initialSubTab, initialModuleNonce]);
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchIndex, setSearchIndex] = useState<LifestyleSearchHit[] | null>(null);
  const [counts, setCounts] = useState<ResourceCounts | null>(null);

  const [prayerSettings, setPrayerSettings] = useState<PrayerSettings>(() =>
    lsGet<PrayerSettings>(KEY_PRAYER_SETTINGS, DEFAULT_PRAYER_SETTINGS)
  );
  const [todayTimings, setTodayTimings] = useState<DailyPrayerTimings | null>(null);
  const [prayerSource, setPrayerSource] = useState<'aladhan' | 'cache' | 'offline-fallback'>('aladhan');
  const [locOpen, setLocOpen] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [locNote, setLocNote] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  const calPrefs = useMemo(
    () => lsGet<{ hijriAdjustment?: number }>(KEY_CALENDAR_PREFS, { hijriAdjustment: 0 }),
    [activeModule]
  );

  // Sync counts once for accurate cards
  useEffect(() => {
    let active = true;
    loadLifestyleSearchIndex()
      .then(({ index, counts: c }) => {
        if (!active) return;
        setSearchIndex(index);
        setCounts(c);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Tick live clock
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Listen to prayer settings changes from inside PrayerTimesModule
  useEffect(() => {
    const onChanged = () => {
      setPrayerSettings(lsGet<PrayerSettings>(KEY_PRAYER_SETTINGS, DEFAULT_PRAYER_SETTINGS));
    };
    window.addEventListener('noorul-prayer-alert-settings-changed', onChanged);
    return () => window.removeEventListener('noorul-prayer-alert-settings-changed', onChanged);
  }, []);

  // Back handler for sub-modules
  useEffect(() => {
    if (activeModule === 'dashboard') return;
    return registerBackHandler(() => {
      setActiveModule('dashboard');
      setDeepLink({});
      return true;
    }, 15);
  }, [activeModule]);

  // Close search dropdown on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const selectedDistrict = useMemo(
    () => findDistrictById(prayerSettings.districtId),
    [prayerSettings.districtId]
  );

  const coords = useMemo(
    () =>
      prayerSettings.useCustomCoords &&
      prayerSettings.customLat != null &&
      prayerSettings.customLng != null
        ? {
            lat: prayerSettings.customLat,
            lng: prayerSettings.customLng,
            label:
              prayerSettings.customLabel ||
              `${prayerSettings.customLat.toFixed(2)}, ${prayerSettings.customLng.toFixed(2)}`,
          }
        : {
            lat: selectedDistrict.lat,
            lng: selectedDistrict.lng,
            label: bn ? `${selectedDistrict.bn}` : `${selectedDistrict.en}`,
          },
    [prayerSettings, selectedDistrict, bn]
  );

  // Fetch today's prayer timings for hero strip
  useEffect(() => {
    let active = true;
    const d = new Date();
    fetchMonthlyPrayerTimes(coords.lat, coords.lng, d.getFullYear(), d.getMonth() + 1, prayerSettings, false)
      .then((res) => {
        if (!active) return;
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
        const found = res.days.find((x) => x.dateIso === iso) ?? res.days[0] ?? null;
        setTodayTimings(found);
        setPrayerSource(res.source);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [coords.lat, coords.lng, prayerSettings.method, prayerSettings.school]);

  const adjustedTimings = useMemo(() => {
    if (!todayTimings) return null;
    return {
      Fajr: applyMinuteOffset(todayTimings.timings.Fajr, prayerSettings.adjustments?.Fajr || 0),
      Sunrise: todayTimings.timings.Sunrise,
      Dhuhr: applyMinuteOffset(todayTimings.timings.Dhuhr, prayerSettings.adjustments?.Dhuhr || 0),
      Asr: applyMinuteOffset(todayTimings.timings.Asr, prayerSettings.adjustments?.Asr || 0),
      Sunset: todayTimings.timings.Sunset,
      Maghrib: applyMinuteOffset(todayTimings.timings.Maghrib, prayerSettings.adjustments?.Maghrib || 0),
      Isha: applyMinuteOffset(todayTimings.timings.Isha, prayerSettings.adjustments?.Isha || 0),
    };
  }, [todayTimings, prayerSettings.adjustments]);

  const { nextPrayer, secondsToNext } = useMemo(() => {
    if (!adjustedTimings) {
      return { nextPrayer: 'Fajr' as CorePrayerName, secondsToNext: 0 };
    }
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const list = CORE_PRAYERS.map((p) => ({
      name: p,
      sec: hhmmToMinutes(adjustedTimings[p]) * 60,
    }));
    for (let i = 0; i < list.length; i++) {
      if (nowSec < list[i].sec) {
        return { nextPrayer: list[i].name, secondsToNext: list[i].sec - nowSec };
      }
    }
    return { nextPrayer: 'Fajr' as CorePrayerName, secondsToNext: 86400 - nowSec + list[0].sec };
  }, [adjustedTimings, now]);

  const hijriLabel = useMemo(() => {
    const offset = calPrefs.hijriAdjustment || 0;
    if (todayTimings && todayTimings.hijriYear > 0 && offset === 0) {
      return bn
        ? `${numLocal(todayTimings.hijriDay, 'bn')} ${HIJRI_MONTHS_BN[todayTimings.hijriMonthNum] || todayTimings.hijriMonthEn} ${numLocal(todayTimings.hijriYear, 'bn')} হিজরি`
        : `${todayTimings.hijriDay} ${todayTimings.hijriMonthEn} ${todayTimings.hijriYear} AH`;
    }
    try {
      const target = new Date(now.getTime() + offset * 86400000);
      const parts = new Intl.DateTimeFormat('en-u-ca-islamic', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      }).formatToParts(target);
      const day = Number(parts.find((p) => p.type === 'day')?.value ?? 1);
      const month = Number(parts.find((p) => p.type === 'month')?.value ?? 1);
      const year = Number(parts.find((p) => p.type === 'year')?.value ?? 1448);
      return bn
        ? `${numLocal(day, 'bn')} ${HIJRI_MONTHS_BN[month] || ''} ${numLocal(year, 'bn')} হিজরি`
        : `${day} ${month}/${year} AH`;
    } catch {
      return '';
    }
  }, [todayTimings, calPrefs.hijriAdjustment, now, bn]);

  // Personalization summary counts
  const personalStats = useMemo(() => {
    const duaState = lsGet<{ favourites?: string[] }>(KEY_DUA_STATE, {});
    const asmaState = lsGet<{ favorites?: number[]; memorized?: number[] }>(KEY_ASMA_STATE, {});
    const halalFavs = lsGet<string[]>(KEY_HALAL_FAVS, []);
    const tasbih = lsGet<{ dailyTotal?: number; dailyDate?: string }>(KEY_TASBIH_STATE, {});
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
    return {
      duaFavs: Array.isArray(duaState.favourites) ? duaState.favourites.length : 0,
      asmaFavs: Array.isArray(asmaState.favorites) ? asmaState.favorites.length : 0,
      halalFavs: Array.isArray(halalFavs) ? halalFavs.length : 0,
      tasbihToday: tasbih.dailyDate === todayIso ? tasbih.dailyTotal || 0 : 0,
    };
  }, [activeModule, now]);

  const handleUseGps = async () => {
    setLocLoading(true);
    setLocNote(null);
    const res = await detectUserLocation({ preferHighAccuracy: true, allowIpFallback: true });
    setLocLoading(false);
    if (res.ok) {
      const { lat, lng, cityHint } = res.location;
      const nearest = findNearestDistrict(lat, lng);
      const next: PrayerSettings = {
        ...prayerSettings,
        districtId: nearest.id,
        useCustomCoords: true,
        customLat: lat,
        customLng: lng,
        customLabel: cityHint || (bn ? `${nearest.bn} (GPS)` : `${nearest.en} (GPS)`),
      };
      setPrayerSettings(next);
      lsSet(KEY_PRAYER_SETTINGS, next);
      window.dispatchEvent(new Event('noorul-prayer-alert-settings-changed'));
      setLocOpen(false);
    } else {
      setLocNote(
        bn
          ? 'অবস্থান পাওয়া যায়নি। নিচ থেকে আপনার জেলা নির্বাচন করুন।'
          : 'Could not detect location. Please pick a district manually.'
      );
    }
  };

  const handlePickDistrict = (id: string) => {
    const next: PrayerSettings = {
      ...prayerSettings,
      districtId: id,
      useCustomCoords: false,
      customLat: undefined,
      customLng: undefined,
      customLabel: undefined,
    };
    setPrayerSettings(next);
    lsSet(KEY_PRAYER_SETTINGS, next);
    window.dispatchEvent(new Event('noorul-prayer-alert-settings-changed'));
    setLocOpen(false);
  };

  const openModule = (id: Exclude<LifestyleModuleId, 'dashboard'>, query?: string, subTab?: string) => {
    setDeepLink({ query, subTab });
    setActiveModule(id);
    setSearchFocused(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return MODULES;
    return MODULES.filter(
      (m) =>
        m.titleBn.toLowerCase().includes(q) ||
        m.titleEn.toLowerCase().includes(q) ||
        m.subtitleAr.includes(q) ||
        m.descBn.toLowerCase().includes(q) ||
        m.descEn.toLowerCase().includes(q)
    );
  }, [search]);

  const unifiedHits = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || !searchIndex) return [];
    const results: LifestyleSearchHit[] = [];
    for (const item of searchIndex) {
      if (item.keywords.includes(q)) {
        results.push(item);
        if (results.length >= 10) break;
      }
    }
    return results;
  }, [search, searchIndex]);

  const currentMeta = MODULES.find((m) => m.id === activeModule) ?? null;
  const syncMeta = getSyncMeta();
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
      : syncMeta.prayerLastSync || syncMeta.duaLastSync || syncMeta.asmaLastSync;

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';
  const muted = dark ? 'text-[#a8b3aa]' : 'text-[#4f5d56]';

  return (
    <div className="space-y-6 font-bengali">
      {/* Compact Archival Emerald Hero Dashboard */}
      <section className="rounded-2xl bg-[#052e24] text-[#f5f2ea] islamic-pattern border border-[#d6b36a]/30 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Title & Dates */}
          <div className="space-y-2 min-w-0">
            {activeModule !== 'dashboard' && (
              <button
                type="button"
                onClick={() => {
                  setActiveModule('dashboard');
                  setDeepLink({});
                }}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-[#d6b36a]/30 text-xs font-semibold text-[#f0d99a] cursor-pointer transition w-fit"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {bn ? 'ড্যাশবোর্ডে ফিরুন' : 'Back to Hub'}
              </button>
            )}

            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-xl bg-[#d6b36a]/20 border border-[#d6b36a]/40 text-[#f0d99a] flex items-center justify-center shrink-0">
                {currentMeta ? currentMeta.icon : <MoonStar className="w-5 h-5" />}
              </span>
              <div className="min-w-0">
                <p dir="rtl" lang="ar" className="font-arabic text-sm text-[#f0d99a] leading-[1.8]">
                  {currentMeta ? currentMeta.subtitleAr : 'نمط الحياة الإسلامي'}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold leading-tight text-white">
                  {currentMeta
                    ? bn
                      ? currentMeta.titleBn
                      : currentMeta.titleEn
                    : bn
                    ? 'ইসলামিক লাইফস্টাইল'
                    : 'Islamic Lifestyle'}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#d6e0d9]">
              <span>
                {now.toLocaleDateString(bn ? 'bn-BD' : 'en-US', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
              {hijriLabel && (
                <>
                  <span aria-hidden="true" className="opacity-40">·</span>
                  <span className="text-[#f0d99a]">{hijriLabel}</span>
                </>
              )}
              <span aria-hidden="true" className="opacity-40">·</span>
              <span className="inline-flex items-center gap-1">
                {online ? <Wifi className="w-3 h-3 text-emerald-300" /> : <WifiOff className="w-3 h-3 text-amber-300" />}
                {online ? (bn ? 'অনলাইন' : 'Online') : bn ? 'অফলাইন' : 'Offline'}
              </span>
              {lastSync && (
                <>
                  <span aria-hidden="true" className="opacity-40">·</span>
                  <span className="opacity-80">{formatSyncTime(lastSync, uiLang)}</span>
                </>
              )}
            </div>
          </div>

          {/* Right: Location Switcher & Live Next Prayer Countdown */}
          {activeModule === 'dashboard' && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setLocOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-[#d6b36a]/30 text-xs font-semibold text-[#f5f2ea] cursor-pointer whitespace-nowrap"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#f0d99a]" />
                  <span>{coords.label}</span>
                </button>

                {locOpen && (
                  <div className="absolute right-0 sm:right-auto sm:left-0 mt-2 z-30 w-64 rounded-xl border border-[#d6b36a]/35 bg-[#0b1f19] text-[#f5f2ea] shadow-xl p-3 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => void handleUseGps()}
                      disabled={locLoading}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#d6b36a] text-[#052e24] text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <LocateFixed className={`w-3.5 h-3.5 ${locLoading ? 'animate-spin' : ''}`} />
                      <span>
                        {locLoading
                          ? bn
                            ? 'খোঁজা হচ্ছে...'
                            : 'Detecting...'
                          : bn
                          ? 'আমার বর্তমান অবস্থান ব্যবহার করুন'
                          : 'Use My GPS Location'}
                      </span>
                    </button>
                    {locNote && <p className="text-[11px] text-amber-300">{locNote}</p>}
                    <div className="max-h-48 overflow-y-auto space-y-0.5 pr-1">
                      {BD_DISTRICTS.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => handlePickDistrict(d.id)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                            d.id === prayerSettings.districtId && !prayerSettings.useCustomCoords
                              ? 'bg-[#d6b36a]/20 text-[#f0d99a] font-bold'
                              : 'hover:bg-white/10'
                          }`}
                        >
                          {bn ? d.bn : d.en}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => openModule('prayer-times')}
                className="flex items-center justify-between sm:justify-start gap-4 px-4 py-2.5 rounded-xl bg-black/30 hover:bg-black/40 border border-[#d6b36a]/35 text-left cursor-pointer transition"
              >
                <div>
                  <p className="text-[11px] text-[#f0d99a]">
                    {bn ? 'পরবর্তী ওয়াক্ত' : 'Next Prayer'}
                  </p>
                  <p className="text-sm font-bold text-white">
                    {bn ? PRAYER_LABELS[nextPrayer].bn : PRAYER_LABELS[nextPrayer].en}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold tabular-nums text-[#f0d99a] leading-tight">
                    {formatCountdown(secondsToNext, uiLang)}
                  </p>
                  <p className="text-[11px] text-[#d6e0d9] tabular-nums">
                    {adjustedTimings
                      ? formatTimeDisplay(adjustedTimings[nextPrayer], prayerSettings.timeFormat, uiLang)
                      : '--:--'}
                  </p>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Compact 6-Prayer Summary Ribbon on Dashboard */}
        {activeModule === 'dashboard' && adjustedTimings && (
          <div className="pt-4 border-t border-white/12 flex flex-col gap-3">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {STRIP_PRAYERS.map((p) => {
                const isNext = p === nextPrayer;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => openModule('prayer-times')}
                    className={`rounded-xl px-2.5 py-2 text-center border transition cursor-pointer ${
                      isNext
                        ? 'bg-[#d6b36a]/20 border-[#d6b36a]/60 text-[#f0d99a]'
                        : 'bg-white/6 border-white/10 text-[#f5f2ea]/90 hover:bg-white/10'
                    }`}
                  >
                    <p className="text-[11px] opacity-85">{bn ? PRAYER_LABELS[p].bn : PRAYER_LABELS[p].en}</p>
                    <p className="text-xs sm:text-sm font-bold tabular-nums mt-0.5">
                      {formatTimeDisplay(adjustedTimings[p], prayerSettings.timeFormat, uiLang)}
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#c7d3cb]">
              {bn
                ? `${prayerSource === 'offline-fallback' ? 'আনুমানিক অফলাইন হিসাব' : 'উৎস: AlAdhan API'} · ${
                    prayerSettings.school === 1 ? 'হানাফি আসর' : 'শাফেঈ আসর'
                  } · হিজরি তারিখ চাঁদ দেখার ওপর নির্ভরশীল (ক্যালেন্ডারে ±২ দিন সমন্বয়যোগ্য)।`
                : `${prayerSource === 'offline-fallback' ? 'Offline astronomical estimate' : 'Source: AlAdhan API'} · ${
                    prayerSettings.school === 1 ? 'Hanafi Asr' : 'Shafi Asr'
                  } · Hijri date is calculated and adjustable (±2 days) for local moon sighting.`}
            </p>
          </div>
        )}
      </section>

      {/* Active Audio Feedback Bar */}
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
            className="inline-flex items-center justify-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            {bn ? 'বন্ধ' : 'Stop'}
          </button>
        </div>
      )}

      {/* Dashboard View */}
      {activeModule === 'dashboard' && (
        <div className="space-y-6">
          {/* Unified Smart Search + Personal Quick Stats */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div ref={searchRef} className="relative w-full lg:max-w-xl">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
              <input
                type="text"
                value={search}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={
                  bn
                    ? 'বাংলা, আরবি বা ইংরেজিতে খুঁজুন (দোয়া, ৯৯ নাম, হালাল-হারাম, হজ, মডিউল)...'
                    : 'Search modules, duas, 99 names, Halal & Haram, Hajj, dictionary...'
                }
                className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs sm:text-sm outline-none focus:border-[#d6b36a] ${card}`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label={bn ? 'সার্চ মুছুন' : 'Clear search'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {/* Unified Search Dropdown */}
              {searchFocused && search.trim().length > 0 && (
                <div
                  className={`absolute left-0 right-0 mt-2 z-30 rounded-2xl border shadow-xl overflow-hidden ${card}`}
                >
                  {unifiedHits.length === 0 ? (
                    <p className={`p-4 text-xs ${muted}`}>
                      {bn
                        ? 'মডিউল ফিল্টার করা হয়েছে। ভেতরের কোনো ফলাফল পাওয়া যায়নি।'
                        : 'Modules filtered below. No deep-link entries matched this query.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-current/8 max-h-80 overflow-y-auto">
                      {unifiedHits.map((hit) => (
                        <button
                          key={hit.id}
                          type="button"
                          onClick={() => openModule(hit.moduleId, hit.deepLinkQuery, hit.deepLinkTab)}
                          className="w-full text-left px-4 py-2.5 hover:bg-[#d6b36a]/10 transition cursor-pointer flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold truncate">
                              {bn ? hit.titleBn : hit.titleEn}
                            </p>
                            <p className={`text-[11px] truncate ${muted}`}>
                              {bn ? GROUP_LABELS[hit.group].bn : GROUP_LABELS[hit.group].en}
                              {' · '}
                              {bn ? hit.snippetBn : hit.snippetEn}
                            </p>
                          </div>
                          {hit.subtitleAr && (
                            <span
                              dir="rtl"
                              lang="ar"
                              className="font-arabic text-sm text-[#d6b36a] shrink-0 max-w-[120px] truncate"
                            >
                              {hit.subtitleAr}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quiet Unboxed Personal Summary Links */}
            <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${muted}`}>
              <button type="button" onClick={() => openModule('dua-adhkar')} className="hover:text-[#d6b36a] cursor-pointer">
                {bn ? `প্রিয় দোয়া: ${numLocal(personalStats.duaFavs, 'bn')}` : `Saved Duas: ${personalStats.duaFavs}`}
              </button>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={() => openModule('asma-ul-husna')} className="hover:text-[#d6b36a] cursor-pointer">
                {bn ? `প্রিয় নাম: ${numLocal(personalStats.asmaFavs, 'bn')}` : `Saved Names: ${personalStats.asmaFavs}`}
              </button>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={() => openModule('halal-haram')} className="hover:text-[#d6b36a] cursor-pointer">
                {bn ? `সংরক্ষিত বিধান: ${numLocal(personalStats.halalFavs, 'bn')}` : `Saved Guides: ${personalStats.halalFavs}`}
              </button>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={() => openModule('tasbih')} className="hover:text-[#d6b36a] cursor-pointer">
                {bn ? `আজকের তাসবিহ: ${numLocal(personalStats.tasbihToday, 'bn')}` : `Today’s Tasbih: ${personalStats.tasbihToday}`}
              </button>
            </div>
          </div>

          {/* 14-Module Directory */}
          {!search.trim() ? (
            <>
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-sm sm:text-base font-bold">
                    {bn ? 'দৈনন্দিন ইবাদত ও শিক্ষা' : 'Daily Worship & Learning'}
                  </h2>
                  <span className={`text-xs ${muted}`}>
                    {bn ? `মোট ${numLocal(MODULES.length, 'bn')}টি মডিউল` : `${MODULES.length} modules`}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-stretch">
                  {MODULES.filter((m) => m.group === 'core').map((m) => {
                    const isPrimary = m.id === 'prayer-times';
                    const metaText = m.meta ? m.meta(counts, bn) : '';
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => openModule(m.id)}
                        className={`group rounded-2xl border p-5 h-full text-left transition hover:-translate-y-0.5 hover:border-[#d6b36a] flex flex-col justify-between gap-4 cursor-pointer ${
                          isPrimary
                            ? 'bg-[#052e24] text-[#f5f2ea] border-[#d6b36a]/45'
                            : card
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                              isPrimary
                                ? 'bg-[#d6b36a]/20 text-[#f0d99a] border-[#d6b36a]/40'
                                : 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/30'
                            }`}
                          >
                            {m.icon}
                          </span>
                          <span dir="rtl" lang="ar" className="font-arabic text-sm text-[#d6b36a] text-right leading-snug">
                            {m.subtitleAr}
                          </span>
                        </div>
                        <div className="space-y-1.5 flex-1">
                          <h3 className={`text-base font-bold leading-snug ${isPrimary ? 'text-white' : 'group-hover:text-[#d6b36a] transition-colors'}`}>
                            {bn ? m.titleBn : m.titleEn}
                          </h3>
                          <p className={`text-xs leading-relaxed ${isPrimary ? 'text-[#d6e0d9]' : muted}`}>
                            {bn ? m.descBn : m.descEn}
                          </p>
                        </div>
                        <div className={`pt-2.5 border-t flex items-center justify-between gap-2 text-[11px] font-semibold ${isPrimary ? 'border-white/15 text-[#f0d99a]' : 'border-current/10 text-[#d6b36a]'}`}>
                          <span className="truncate">{metaText}</span>
                          <span className="shrink-0 group-hover:translate-x-0.5 transition-transform">→</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-sm sm:text-base font-bold">
                  {bn ? 'গাইড, ক্যালকুলেটর ও জ্ঞানকোষ' : 'Guides, Calculators & Reference'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                  {MODULES.filter((m) => m.group === 'expanded').map((m) => {
                    const metaText = m.meta ? m.meta(counts, bn) : '';
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => openModule(m.id)}
                        className={`group rounded-2xl border p-5 h-full text-left transition hover:-translate-y-0.5 hover:border-[#d6b36a] flex flex-col justify-between gap-4 cursor-pointer ${card}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="w-10 h-10 rounded-xl bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/30 flex items-center justify-center shrink-0">
                            {m.icon}
                          </span>
                          <span dir="rtl" lang="ar" className="font-arabic text-sm text-[#d6b36a] text-right">
                            {m.subtitleAr}
                          </span>
                        </div>
                        <div className="space-y-1.5 flex-1">
                          <h3 className="text-base font-bold group-hover:text-[#d6b36a] transition-colors">
                            {bn ? m.titleBn : m.titleEn}
                          </h3>
                          <p className={`text-xs sm:text-sm leading-relaxed ${muted}`}>
                            {bn ? m.descBn : m.descEn}
                          </p>
                        </div>
                        <div className="pt-2.5 border-t border-current/10 flex items-center justify-between text-xs font-semibold text-[#d6b36a]">
                          <span>{metaText}</span>
                          <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className={`text-xs ${muted}`}>
                {bn
                  ? `মডিউল ফলাফল: ${numLocal(filteredModules.length, 'bn')}টি`
                  : `Matching modules: ${filteredModules.length}`}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
                {filteredModules.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => openModule(m.id)}
                    className={`group rounded-2xl border p-5 h-full text-left transition hover:-translate-y-0.5 hover:border-[#d6b36a] flex flex-col justify-between gap-4 cursor-pointer ${card}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/30 flex items-center justify-center shrink-0">
                        {m.icon}
                      </span>
                      <span dir="rtl" lang="ar" className="font-arabic text-sm text-[#d6b36a]">{m.subtitleAr}</span>
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <h3 className="text-base font-bold group-hover:text-[#d6b36a] transition-colors">
                        {bn ? m.titleBn : m.titleEn}
                      </h3>
                      <p className={`text-xs leading-relaxed ${muted}`}>
                        {bn ? m.descBn : m.descEn}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Full Daily Islamic Learning Section on Dashboard */}
          <DailyLearningSection
            uiLang={uiLang}
            dark={dark}
            onOpenModule={(id, q) => openModule(id, q)}
          />
        </div>
      )}

      {/* Active Module Views (All 14 Modules Preserved & Connected) */}
      {activeModule === 'prayer-times' && (
        <PrayerTimesModule
          uiLang={uiLang}
          dark={dark}
          initialSubTab={deepLink.subTab}
          initialSubTabNonce={initialModuleNonce}
        />
      )}
      {activeModule === 'dua-adhkar' && (
        <DuaAdhkarModule uiLang={uiLang} dark={dark} initialQuery={deepLink.query} />
      )}
      {activeModule === 'tasbih' && <DigitalTasbihModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'islamic-calendar' && <IslamicCalendarModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'islamic-learning' && <IslamicLearningModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'zakat' && <ZakatCalculatorModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'events-reminders' && <EventsRemindersModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'asma-ul-husna' && (
        <AsmaUlHusnaModule uiLang={uiLang} dark={dark} initialQuery={deepLink.query} />
      )}
      {activeModule === 'library' && <LifestyleLibraryModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'daily-amal' && <DailyAmalModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'hajj-umrah' && (
        <HajjUmrahModule
          uiLang={uiLang}
          dark={dark}
          initialQuery={deepLink.query}
          initialTab={deepLink.subTab}
        />
      )}
      {activeModule === 'halal-haram' && (
        <HalalHaramModule
          uiLang={uiLang}
          dark={dark}
          initialQuery={deepLink.query}
          initialTab={deepLink.subTab}
        />
      )}
      {activeModule === 'janazah' && <JanazahGuideModule uiLang={uiLang} dark={dark} />}
      {activeModule === 'dictionary' && <IslamicDictionaryModule uiLang={uiLang} dark={dark} />}
    </div>
  );
}
