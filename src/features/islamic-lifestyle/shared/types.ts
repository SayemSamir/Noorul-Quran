export type LifestyleModuleId =
  | 'dashboard'
  | 'prayer-times'
  | 'dua-adhkar'
  | 'tasbih'
  | 'islamic-calendar'
  | 'islamic-learning'
  | 'zakat'
  | 'events-reminders'
  | 'asma-ul-husna'
  | 'library'
  | 'daily-amal'
  | 'hajj-umrah'
  | 'halal-haram'
  | 'janazah'
  | 'dictionary';

export interface LifestyleDeepLink {
  moduleId: Exclude<LifestyleModuleId, 'dashboard'>;
  query?: string;
  itemId?: string;
  subTab?: string;
}

export interface BdDistrict {
  id: string;
  bn: string;
  en: string;
  divisionBn: string;
  divisionEn: string;
  lat: number;
  lng: number;
}

export type PrayerName = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Sunset' | 'Maghrib' | 'Isha';
export type CorePrayerName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface PrayerAdjustments {
  Fajr: number;
  Dhuhr: number;
  Asr: number;
  Maghrib: number;
  Isha: number;
}

export interface PrayerSettings {
  districtId: string;
  useCustomCoords: boolean;
  customLat?: number;
  customLng?: number;
  customLabel?: string;
  method: number; // AlAdhan method id (e.g., 1=Karachi, 2=ISNA, 3=MWL, 4=Umm al-Qura, 5=Egyptian)
  school: 0 | 1; // 0=Shafi, 1=Hanafi
  timeFormat: '12' | '24';
  adjustments: PrayerAdjustments;
}

export interface PrayerNotifPref {
  enabled: boolean;
  minutesBefore: number;
  mode: 'reminder' | 'adhan';
}

export type PrayerNotifMap = Record<CorePrayerName, PrayerNotifPref>;

export interface DailyPrayerTimings {
  dateIso: string; // YYYY-MM-DD
  gregorianReadable: string;
  weekdayEn: string;
  hijriDay: number;
  hijriMonthEn: string;
  hijriMonthAr: string;
  hijriMonthNum: number;
  hijriYear: number;
  timings: Record<PrayerName, string>; // HH:MM (24h)
  source: 'aladhan' | 'offline-fallback';
}

export interface DuaCategory {
  id: string;
  bn: string;
  en: string;
  ar: string;
}

export interface DuaItem {
  id: string;
  category: string;
  titleBn: string;
  titleEn: string;
  arabic: string;
  pronunciationBn: string;
  meaningBn: string;
  meaningEn: string;
  reference: string;
  source: string;
  grade: string;
  repeat: number;
  tags: string[];
}

export interface IslamicEventItem {
  id: string;
  month: number;
  day: number;
  nameBn: string;
  nameEn: string;
  nameAr: string;
  type: 'major' | 'fasting' | 'observance' | 'optional';
  basis: string;
  descBn: string;
  descEn: string;
  source: string;
}

export interface VoluntaryFastingItem {
  id: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  source: string;
}

export interface ArabicLetter {
  id: number;
  ar: string;
  nameBn: string;
  nameEn: string;
  initial: string;
  medial: string;
  final: string;
  connectors: 'both' | 'right-only';
  makhrajBn: string;
  makhrajEn: string;
  example: string;
  exampleBn: string;
}

export interface CourseLesson {
  id: string;
  titleBn: string;
  titleEn: string;
  contentBn: string;
  contentEn: string;
  examples: Array<{ ar: string; noteBn: string }>;
}

export interface LearningCourse {
  id: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  lessons: CourseLesson[];
}

export interface QuizQuestion {
  id: string;
  category: 'alphabet' | 'tajweed' | 'qaida' | 'salah';
  type: 'mcq' | 'fill';
  questionBn: string;
  questionEn: string;
  arabic?: string;
  options: string[];
  answerIndex: number;
  explanationBn: string;
}
