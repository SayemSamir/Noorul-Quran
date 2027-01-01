import {
  deleteOfflineKeysByPrefix,
  getOfflineValue,
  listOfflineKeys,
  requestPersistentStorage,
  setOfflineValue,
} from './offlineStore';

export type TranslationLang =
  | 'bn'
  | 'en'
  | 'ar'
  | 'ur'
  | 'id'
  | 'ru'
  | 'tr'
  | 'hi'
  | 'fr'
  | 'de'
  | 'es'
  | 'sq'
  | 'am'
  | 'az'
  | 'bs'
  | 'zh'
  | 'nl'
  | 'ha'
  | 'it'
  | 'ja'
  | 'ko'
  | 'ku'
  | 'ms'
  | 'ml'
  | 'ne'
  | 'fa'
  | 'pt'
  | 'sd'
  | 'so'
  | 'sw'
  | 'sv'
  | 'ta'
  | 'ug'
  | 'uz';

export interface TranslationLangInfo {
  code: TranslationLang;
  labelBn: string;
  labelEn: string;
}

export const TRANSLATION_LANG_META: Record<TranslationLang, TranslationLangInfo> = {
  bn: { code: 'bn', labelBn: 'বাংলা', labelEn: 'Bengali' },
  en: { code: 'en', labelBn: 'ইংরেজি', labelEn: 'English' },
  ar: { code: 'ar', labelBn: 'আরবি', labelEn: 'Arabic' },
  ur: { code: 'ur', labelBn: 'উর্দু', labelEn: 'Urdu' },
  id: { code: 'id', labelBn: 'ইন্দোনেশীয়', labelEn: 'Indonesian' },
  ru: { code: 'ru', labelBn: 'রুশ', labelEn: 'Russian' },
  tr: { code: 'tr', labelBn: 'তুর্কি', labelEn: 'Turkish' },
  hi: { code: 'hi', labelBn: 'হিন্দি', labelEn: 'Hindi' },
  fr: { code: 'fr', labelBn: 'ফরাসি', labelEn: 'French' },
  de: { code: 'de', labelBn: 'জার্মান', labelEn: 'German' },
  es: { code: 'es', labelBn: 'স্প্যানিশ', labelEn: 'Spanish' },
  sq: { code: 'sq', labelBn: 'আলবেনীয়', labelEn: 'Albanian' },
  am: { code: 'am', labelBn: 'আমহারিক', labelEn: 'Amharic' },
  az: { code: 'az', labelBn: 'আজারবাইজান', labelEn: 'Azerbaijani' },
  bs: { code: 'bs', labelBn: 'বসনীয়', labelEn: 'Bosnian' },
  zh: { code: 'zh', labelBn: 'চীনা', labelEn: 'Chinese' },
  nl: { code: 'nl', labelBn: 'ওলন্দাজ', labelEn: 'Dutch' },
  ha: { code: 'ha', labelBn: 'হাউসা', labelEn: 'Hausa' },
  it: { code: 'it', labelBn: 'ইতালীয়', labelEn: 'Italian' },
  ja: { code: 'ja', labelBn: 'জাপানি', labelEn: 'Japanese' },
  ko: { code: 'ko', labelBn: 'কোরিয়ান', labelEn: 'Korean' },
  ku: { code: 'ku', labelBn: 'কুর্দি', labelEn: 'Kurdish' },
  ms: { code: 'ms', labelBn: 'মালয়', labelEn: 'Malay' },
  ml: { code: 'ml', labelBn: 'মালায়ালম', labelEn: 'Malayalam' },
  ne: { code: 'ne', labelBn: 'নেপালি', labelEn: 'Nepali' },
  fa: { code: 'fa', labelBn: 'ফারসি', labelEn: 'Persian' },
  pt: { code: 'pt', labelBn: 'পর্তুগিজ', labelEn: 'Portuguese' },
  sd: { code: 'sd', labelBn: 'সিন্ধি', labelEn: 'Sindhi' },
  so: { code: 'so', labelBn: 'সোমালি', labelEn: 'Somali' },
  sw: { code: 'sw', labelBn: 'সোয়াহিলি', labelEn: 'Swahili' },
  sv: { code: 'sv', labelBn: 'সুইডিশ', labelEn: 'Swedish' },
  ta: { code: 'ta', labelBn: 'তামিল', labelEn: 'Tamil' },
  ug: { code: 'ug', labelBn: 'উইঘুর', labelEn: 'Uyghur' },
  uz: { code: 'uz', labelBn: 'উজবেক', labelEn: 'Uzbek' },
};

export interface TranslationEdition {
  id: string;
  nameBn: string;
  nameEn: string;
  translatorBn: string;
  translatorEn: string;
  lang: TranslationLang;
  provider: 'alquran' | 'quranenc' | 'bundled';
  apiSlug: string;
  approxSizeMb: number;
  isDefaultBundled?: boolean;
}

export const TRANSLATION_CATALOG: TranslationEdition[] = [
  // ==========================================
  // বাংলা (Bengali) — 7 Authentic Translations
  // ==========================================
  {
    id: 'bn.bengali',
    nameBn: 'মুহিউদ্দীন খান',
    nameEn: 'Muhiuddin Khan',
    translatorBn: 'মাওলানা মুহিউদ্দীন খান',
    translatorEn: 'Maulana Muhiuddin Khan',
    lang: 'bn',
    provider: 'alquran',
    apiSlug: 'bn.bengali',
    approxSizeMb: 4.2,
    isDefaultBundled: true,
  },
  {
    id: 'bengali_zakaria',
    nameBn: 'আবু বকর যাকারিয়া',
    nameEn: 'Dr. Abu Bakar Zakaria',
    translatorBn: 'ড. আবু বকর মুহাম্মাদ যাকারিয়া',
    translatorEn: 'Dr. Abu Bakar Zakaria',
    lang: 'bn',
    provider: 'quranenc',
    apiSlug: 'bengali_zakaria',
    approxSizeMb: 4.8,
  },
  {
    id: 'bengali_mokhtasar',
    nameBn: 'বায়ান ফাউন্ডেশন',
    nameEn: 'Bayan Foundation (Al-Mukhtasar)',
    translatorBn: 'তাফসীর আল-মুখতাসার (বায়ান ফাউন্ডেশন)',
    translatorEn: 'Al-Mukhtasar Bengali (Bayan Foundation)',
    lang: 'bn',
    provider: 'quranenc',
    apiSlug: 'bengali_mokhtasar',
    approxSizeMb: 5.2,
  },
  {
    id: 'bn.fozlur',
    nameBn: 'ফজলুর রহমান',
    nameEn: 'Fozlur Rahman',
    translatorBn: 'মুফতী ফজলুর রহমান',
    translatorEn: 'Mufti Fozlur Rahman',
    lang: 'bn',
    provider: 'alquran',
    apiSlug: 'bn.fozlur',
    approxSizeMb: 4.3,
  },
  {
    id: 'bn.mujibur',
    nameBn: 'মুজিবুর রহমান',
    nameEn: 'Mujibur Rahman',
    translatorBn: 'মাওলানা মুজিবুর রহমান',
    translatorEn: 'Maulana Mujibur Rahman',
    lang: 'bn',
    provider: 'alquran',
    apiSlug: 'bn.mujibur',
    approxSizeMb: 4.4,
  },
  {
    id: 'bn.hoque',
    nameBn: 'ড. জহুরুল হক',
    nameEn: 'Dr. Zohurul Hoque',
    translatorBn: 'ড. জহুরুল হক',
    translatorEn: 'Dr. Zohurul Hoque',
    lang: 'bn',
    provider: 'alquran',
    apiSlug: 'bn.hoque',
    approxSizeMb: 4.1,
  },
  {
    id: 'bn.taisirul',
    nameBn: 'তাইসীরুল কুরআন',
    nameEn: 'Taisirul Quran',
    translatorBn: 'তাওহীদ পাবলিকেশন (তাইসীরুল কুরআন)',
    translatorEn: 'Tawheed Publication',
    lang: 'bn',
    provider: 'alquran',
    apiSlug: 'bn.bengali',
    approxSizeMb: 4.5,
  },

  // ==========================================
  // ইংরেজি (English) — 9 Celebrated Translations
  // ==========================================
  {
    id: 'en.sahih',
    nameBn: 'সহীহ ইন্টারন্যাশনাল',
    nameEn: 'Sahih International',
    translatorBn: 'সহীহ ইন্টারন্যাশনাল',
    translatorEn: 'Saheeh International',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.sahih',
    approxSizeMb: 3.6,
    isDefaultBundled: true,
  },
  {
    id: 'en.haleem',
    nameBn: 'আব্দুল হালীম',
    nameEn: 'M.A.S. Abdel Haleem',
    translatorBn: 'প্রফেসর এম. এ. এস. আব্দুল হালীম',
    translatorEn: 'Prof. M. A. S. Abdel Haleem',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.haleem',
    approxSizeMb: 3.4,
  },
  {
    id: 'en.khattab',
    nameBn: 'ড. মুস্তফা খাত্তাব (দ্য ক্লিয়ার কুরআন)',
    nameEn: 'Dr. Mustafa Khattab (The Clear Quran)',
    translatorBn: 'ড. মুস্তফা খাত্তাব',
    translatorEn: 'Dr. Mustafa Khattab',
    lang: 'en',
    provider: 'quranenc',
    apiSlug: 'english_khattab',
    approxSizeMb: 3.8,
  },
  {
    id: 'en.hilali',
    nameBn: 'মুহসিন খান ও হিলালী',
    nameEn: 'Hilali & Muhsin Khan',
    translatorBn: 'ড. মুহাম্মদ তাকি-উদ-দ্বীন আল-হিলালী ও মুহাম্মদ মুহসিন খান',
    translatorEn: 'Dr. Muhammad Taqi-ud-Din al-Hilali & Dr. Muhammad Muhsin Khan',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.hilali',
    approxSizeMb: 4.0,
  },
  {
    id: 'en.pickthall',
    nameBn: 'মারমাডিউক পিকথল',
    nameEn: 'Marmaduke Pickthall',
    translatorBn: 'মুহাম্মাদ মারমাডিউক পিকথল',
    translatorEn: 'Marmaduke Pickthall',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.pickthall',
    approxSizeMb: 3.5,
  },
  {
    id: 'en.yusufali',
    nameBn: 'আবদুল্লাহ ইউসুফ আলী',
    nameEn: 'Abdullah Yusuf Ali',
    translatorBn: 'আবদুল্লাহ ইউসুফ আলী',
    translatorEn: 'Abdullah Yusuf Ali',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.yusufali',
    approxSizeMb: 3.8,
  },
  {
    id: 'en.usmani',
    nameBn: 'মুফতী তাকী উসমানী',
    nameEn: 'Mufti Taqi Usmani',
    translatorBn: 'মুফতী মুহাম্মাদ তাকী উসমানী',
    translatorEn: 'Justice Mufti Muhammad Taqi Usmani',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.usmani',
    approxSizeMb: 3.9,
  },
  {
    id: 'en.jalalayn',
    nameBn: 'তাফসীর জালালাইন (ইংরেজি)',
    nameEn: 'Tafsir Jalalayn (English)',
    translatorBn: 'জালালুদ্দীন আল-মাহাল্লী ও সুয়ূতী (ইংরেজি রূপান্তর)',
    translatorEn: 'Al-Jalalayn English Translation',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.jalalayn',
    approxSizeMb: 3.7,
  },
  {
    id: 'en.transliteration',
    nameBn: 'ট্রান্সলিটারেশন (ইংরেজি হরফে)',
    nameEn: 'English Transliteration',
    translatorBn: 'ইংরেজি বর্ণমালার উচ্চারণরীতি',
    translatorEn: 'English Phonetic Transliteration',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.transliteration',
    approxSizeMb: 2.9,
  },

  // ==========================================
  // আন্তর্জাতিক ভাষা (International Editions from IRD Catalog)
  // ==========================================
  // আলবেনীয় (Albanian)
  {
    id: 'sq.nahi',
    nameBn: 'হাসান এফেন্দি নাহি',
    nameEn: 'Hasan Efendi Nahi',
    translatorBn: 'হাসান এফেন্দি নাহি',
    translatorEn: 'Hasan Efendi Nahi',
    lang: 'sq',
    provider: 'alquran',
    apiSlug: 'sq.nahi',
    approxSizeMb: 1.0,
  },
  {
    id: 'sq.ahmeti',
    nameBn: 'শেরিফ আহমেতি',
    nameEn: 'Sherif Ahmeti',
    translatorBn: 'শেরিফ আহমেতি',
    translatorEn: 'Sherif Ahmeti',
    lang: 'sq',
    provider: 'alquran',
    apiSlug: 'sq.ahmeti',
    approxSizeMb: 1.0,
  },

  // আমহারিক (Amharic)
  {
    id: 'am.sadiq',
    nameBn: 'সাদিক/সানি হাবিব',
    nameEn: 'Sadiq & Sani Habib',
    translatorBn: 'মুহাম্মদ সাদিক ও মুহাম্মদ সানি হাবিব',
    translatorEn: 'Muhammed Sadiq and Muhammed Sani Habib',
    lang: 'am',
    provider: 'alquran',
    apiSlug: 'am.sadiq',
    approxSizeMb: 1.4,
  },

  // আজারবাইজান (Azerbaijani)
  {
    id: 'az.musayev',
    nameBn: 'আলিখান মুসায়েভ',
    nameEn: 'Alikhan Musayev',
    translatorBn: 'আলিখান মুসায়েভ',
    translatorEn: 'Alikhan Musayev',
    lang: 'az',
    provider: 'alquran',
    apiSlug: 'az.musayev',
    approxSizeMb: 1.2,
  },
  {
    id: 'az.mammadaliyev',
    nameBn: 'মাম্মাদালিয়েভ ও বুনিয়াতভ',
    nameEn: 'Mammadaliyev & Bunyadov',
    translatorBn: 'ওয়াসিম মাম্মাদালিয়েভ ও জিয়া বুনিয়াতভ',
    translatorEn: 'Vasim Mammadaliyev and Ziya Bunyadov',
    lang: 'az',
    provider: 'alquran',
    apiSlug: 'az.mammadaliyev',
    approxSizeMb: 1.3,
  },

  // বসনীয় (Bosnian)
  {
    id: 'bs.korkut',
    nameBn: 'বেশিম কোরকুত',
    nameEn: 'Besim Korkut',
    translatorBn: 'বেশিম কোরকুত',
    translatorEn: 'Besim Korkut',
    lang: 'bs',
    provider: 'alquran',
    apiSlug: 'bs.korkut',
    approxSizeMb: 1.1,
  },
  {
    id: 'bs.mlivo',
    nameBn: 'মুস্তফা ম্লিভো',
    nameEn: 'Mustafa Mlivo',
    translatorBn: 'মুস্তফা ম্লিভো',
    translatorEn: 'Mustafa Mlivo',
    lang: 'bs',
    provider: 'alquran',
    apiSlug: 'bs.mlivo',
    approxSizeMb: 1.1,
  },

  // চীনা (Chinese)
  {
    id: 'zh.makin',
    nameBn: 'মুহাম্মদ মাকিন',
    nameEn: 'Muhammad Makin',
    translatorBn: 'মুহাম্মদ মাকিন (চীন)',
    translatorEn: 'Muhammad Makin',
    lang: 'zh',
    provider: 'alquran',
    apiSlug: 'zh.jian',
    approxSizeMb: 1.2,
  },

  // ওলন্দাজ (Dutch)
  {
    id: 'nl.siregar',
    nameBn: 'সোফিয়ান সায়েরেদ',
    nameEn: 'Sofian S. Siregar',
    translatorBn: 'সোফিয়ান এস. সায়েরেদ',
    translatorEn: 'Sofian S. Siregar',
    lang: 'nl',
    provider: 'alquran',
    apiSlug: 'nl.siregar',
    approxSizeMb: 1.2,
  },
  {
    id: 'nl.keyzer',
    nameBn: 'সালোমো কেইজার',
    nameEn: 'Salomo Keyzer',
    translatorBn: 'সালোমো কেইজার',
    translatorEn: 'Salomo Keyzer',
    lang: 'nl',
    provider: 'alquran',
    apiSlug: 'nl.keyzer',
    approxSizeMb: 1.3,
  },

  // ফরাসি (French)
  {
    id: 'fr.hamidullah',
    nameBn: 'মুহাম্মদ হামিদুল্লাহ',
    nameEn: 'Muhammad Hamidullah',
    translatorBn: 'ড. মুহাম্মদ হামিদুল্লাহ',
    translatorEn: 'Dr. Muhammad Hamidullah',
    lang: 'fr',
    provider: 'alquran',
    apiSlug: 'fr.hamidullah',
    approxSizeMb: 1.3,
  },

  // জার্মান (German)
  {
    id: 'de.aburida',
    nameBn: 'আবু রিদা মুহাম্মদ',
    nameEn: 'Abu Rida Muhammad ibn Ahmad',
    translatorBn: 'আবু রিদা মুহাম্মদ ইবনে আহমদ',
    translatorEn: 'Abu Rida Muhammad ibn Ahmad ibn Rassoul',
    lang: 'de',
    provider: 'alquran',
    apiSlug: 'de.aburida',
    approxSizeMb: 1.3,
  },
  {
    id: 'de.zaidan',
    nameBn: 'আমির যাইদান',
    nameEn: 'Amir Zaidan',
    translatorBn: 'আমির এম. এ. যাইদান',
    translatorEn: 'Amir M. A. Zaidan',
    lang: 'de',
    provider: 'alquran',
    apiSlug: 'de.zaidan',
    approxSizeMb: 1.4,
  },
  {
    id: 'de.bubenheim',
    nameBn: 'বুবেনহাইম ও এলিয়াছ',
    nameEn: 'Bubenheim & Elyas',
    translatorBn: 'ফ্রাঙ্ক বুবেনহাইম ও নাদিম এলিয়াছ',
    translatorEn: 'Frank Bubenheim and Nadeem Elyas',
    lang: 'de',
    provider: 'alquran',
    apiSlug: 'de.bubenheim',
    approxSizeMb: 1.3,
  },

  // হাউসা (Hausa)
  {
    id: 'ha.gumi',
    nameBn: 'আবু বকর গুমি',
    nameEn: 'Abubakar Mahmoud Gumi',
    translatorBn: 'শাইখ আবু বকর মাহমুদ গুমি',
    translatorEn: 'Sheikh Abubakar Mahmoud Gumi',
    lang: 'ha',
    provider: 'alquran',
    apiSlug: 'ha.gumi',
    approxSizeMb: 1.2,
  },

  // হিন্দি (Hindi)
  {
    id: 'hi.farooq',
    nameBn: 'মুহাম্মদ ফারুক খান',
    nameEn: 'Muhammad Farooq Khan',
    translatorBn: 'মুহাম্মদ ফারুক খান',
    translatorEn: 'Muhammad Farooq Khan',
    lang: 'hi',
    provider: 'alquran',
    apiSlug: 'hi.farooq',
    approxSizeMb: 1.8,
  },
  {
    id: 'hi.hindi',
    nameBn: 'সুহেল ফারুক খান',
    nameEn: 'Suhel Farooq Khan',
    translatorBn: 'সুহেল ফারুক খান ও সাইফুর রহমান নাদভী',
    translatorEn: 'Suhel Farooq Khan and Saifur Rahman Nadwi',
    lang: 'hi',
    provider: 'alquran',
    apiSlug: 'hi.hindi',
    approxSizeMb: 1.7,
  },

  // ইন্দোনেশীয় (Indonesian)
  {
    id: 'id.indonesian',
    nameBn: 'কেমেনাগ আরআই (ধর্ম মন্ত্রণালয়)',
    nameEn: 'Kemenag RI (Indonesian Ministry of Religious Affairs)',
    translatorBn: 'ধর্ম মন্ত্রণালয় ইন্দোনেশিয়া',
    translatorEn: 'Indonesian Ministry of Religious Affairs',
    lang: 'id',
    provider: 'alquran',
    apiSlug: 'id.indonesian',
    approxSizeMb: 3.7,
  },
  {
    id: 'id.jalalayn',
    nameBn: 'তাফসির আল-জালালাইন ইন্দোনেশিয়া',
    nameEn: 'Tafsir Jalalayn Indonesia',
    translatorBn: 'জালালাইন ইন্দোনেশীয় সংস্করণ',
    translatorEn: 'Jalalayn Indonesian Translation',
    lang: 'id',
    provider: 'alquran',
    apiSlug: 'id.jalalayn',
    approxSizeMb: 3.8,
  },

  // ইতালীয় (Italian)
  {
    id: 'it.piccardo',
    nameBn: 'হামজা রবার্তো পিচ্চোর্দো',
    nameEn: 'Hamza Roberto Piccardo',
    translatorBn: 'হামজা রবার্তো পিচ্চোর্দো',
    translatorEn: 'Hamza Roberto Piccardo',
    lang: 'it',
    provider: 'alquran',
    apiSlug: 'it.piccardo',
    approxSizeMb: 1.2,
  },

  // জাপানি (Japanese)
  {
    id: 'ja.japanese',
    nameBn: 'রিয়োচি মিতা (উমর মিতা)',
    nameEn: 'Ryoichi Mita',
    translatorBn: 'রিয়োচি উমর মিতা',
    translatorEn: 'Ryoichi Mita',
    lang: 'ja',
    provider: 'alquran',
    apiSlug: 'ja.japanese',
    approxSizeMb: 1.3,
  },

  // কোরিয়ান (Korean)
  {
    id: 'ko.korean',
    nameBn: 'কোরিয়ান মুসলিম ফেডারেশন',
    nameEn: 'Korean Muslim Federation',
    translatorBn: 'কোরিয়ান মুসলিম ফেডারেশন',
    translatorEn: 'Korean Muslim Federation',
    lang: 'ko',
    provider: 'alquran',
    apiSlug: 'ko.korean',
    approxSizeMb: 1.4,
  },

  // কুর্দি (Kurdish)
  {
    id: 'ku.asan',
    nameBn: 'বুরহান মুহাম্মদ-আমিন',
    nameEn: 'Burhan Muhammad-Amin',
    translatorBn: 'বুরহান মুহাম্মদ-আমিন',
    translatorEn: 'Burhan Muhammad-Amin',
    lang: 'ku',
    provider: 'alquran',
    apiSlug: 'ku.asan',
    approxSizeMb: 1.3,
  },

  // মালয় (Malay)
  {
    id: 'ms.basmeih',
    nameBn: 'আব্দুল্লাহ মুহাম্মদ বাসমেইহ',
    nameEn: 'Abdullah Muhammad Basmeih',
    translatorBn: 'আব্দুল্লাহ মুহাম্মদ বাসমেইহ',
    translatorEn: 'Abdullah Muhammad Basmeih',
    lang: 'ms',
    provider: 'alquran',
    apiSlug: 'ms.basmeih',
    approxSizeMb: 1.2,
  },

  // মালায়ালম (Malayalam)
  {
    id: 'ml.abdulhameed',
    nameBn: 'চেরিয়ামুন্ডম আব্দুল হামিদ',
    nameEn: 'Cheriyamundam Abdul Hameed',
    translatorBn: 'চেরিয়ামুন্ডম আব্দুল হামিদ ও কুঞ্জি মুহাম্মদ পরাপুর',
    translatorEn: 'Cheriyamundam Abdul Hameed and Kunhi Mohammed Parappoor',
    lang: 'ml',
    provider: 'alquran',
    apiSlug: 'ml.abdulhameed',
    approxSizeMb: 1.5,
  },

  // নেপালি (Nepali)
  {
    id: 'ne.nepali',
    nameBn: 'নেপালি অনুবাদ',
    nameEn: 'Nepali Quran Translation',
    translatorBn: 'নেপালি মুসলিম সোসাইটি',
    translatorEn: 'Nepali Islamic Society',
    lang: 'ne',
    provider: 'alquran',
    apiSlug: 'ne.nepali',
    approxSizeMb: 1.4,
  },

  // ফারসি (Persian)
  {
    id: 'fa.ghomshei',
    nameBn: 'হুসাইন ইলাহি গোমশেই',
    nameEn: 'Hossein Elahi Ghomshei',
    translatorBn: 'মাহদি ইলাহি গোমশেই',
    translatorEn: 'Mahdi Elahi Ghomshei',
    lang: 'fa',
    provider: 'alquran',
    apiSlug: 'fa.ghomshei',
    approxSizeMb: 1.3,
  },
  {
    id: 'fa.fooladvand',
    nameBn: 'মুহাম্মদ মাহদী ফুলাদভান্দ',
    nameEn: 'Mohammad Mahdi Fooladvand',
    translatorBn: 'মুহাম্মদ মাহদী ফুলাদভান্দ',
    translatorEn: 'Mohammad Mahdi Fooladvand',
    lang: 'fa',
    provider: 'alquran',
    apiSlug: 'fa.fooladvand',
    approxSizeMb: 1.3,
  },
  {
    id: 'fa.makarem',
    nameBn: 'নাসের মাকারেম শিরাজি',
    nameEn: 'Naser Makarem Shirazi',
    translatorBn: 'আয়াতুল্লাহ নাসের মাকারেম শিরাজি',
    translatorEn: 'Ayatollah Naser Makarem Shirazi',
    lang: 'fa',
    provider: 'alquran',
    apiSlug: 'fa.makarem',
    approxSizeMb: 1.4,
  },

  // পর্তুগিজ (Portuguese)
  {
    id: 'pt.elhayek',
    nameBn: 'সামির এল-হায়েক',
    nameEn: 'Samir El-Hayek',
    translatorBn: 'সামির এল-হায়েক',
    translatorEn: 'Samir El-Hayek',
    lang: 'pt',
    provider: 'alquran',
    apiSlug: 'pt.elhayek',
    approxSizeMb: 1.2,
  },

  // রুশ (Russian)
  {
    id: 'ru.kuliev',
    nameBn: 'এলমির কুলিভ',
    nameEn: 'Elmir Kuliev',
    translatorBn: 'এলমির কুলিভ',
    translatorEn: 'Elmir Kuliev',
    lang: 'ru',
    provider: 'alquran',
    apiSlug: 'ru.kuliev',
    approxSizeMb: 1.3,
  },
  {
    id: 'ru.porokhova',
    nameBn: 'ভ্যালেরিয়া পোরোখোভা',
    nameEn: 'Valeriya Porokhova',
    translatorBn: 'ভ্যালেরিয়া পোরোখোভা',
    translatorEn: 'Valeriya Porokhova',
    lang: 'ru',
    provider: 'alquran',
    apiSlug: 'ru.porokhova',
    approxSizeMb: 1.4,
  },

  // সিন্ধি (Sindhi)
  {
    id: 'sd.amroti',
    nameBn: 'তাজ মেহমুদ আমরোহি',
    nameEn: 'Taj Mehmood Amroti',
    translatorBn: 'মাওলানা তাজ মেহমুদ আমরোহি',
    translatorEn: 'Maulana Taj Mehmood Amroti',
    lang: 'sd',
    provider: 'alquran',
    apiSlug: 'sd.amroti',
    approxSizeMb: 1.3,
  },

  // সোমালি (Somali)
  {
    id: 'so.abduh',
    nameBn: 'মাহমুদ মুহাম্মদ আব্দে',
    nameEn: 'Mahmud Muhammad Abduh',
    translatorBn: 'মাহমুদ মুহাম্মদ আব্দে',
    translatorEn: 'Mahmud Muhammad Abduh',
    lang: 'so',
    provider: 'alquran',
    apiSlug: 'so.abduh',
    approxSizeMb: 1.2,
  },

  // স্প্যানিশ (Spanish)
  {
    id: 'es.cortes',
    nameBn: 'হুলিও কর্তেস',
    nameEn: 'Julio Cortes',
    translatorBn: 'হুলিও কর্তেস',
    translatorEn: 'Julio Cortes',
    lang: 'es',
    provider: 'alquran',
    apiSlug: 'es.cortes',
    approxSizeMb: 1.2,
  },
  {
    id: 'es.garcia',
    nameBn: 'মুহাম্মদ ঈসা গার্সিয়া',
    nameEn: 'Muhammad Isa Garcia',
    translatorBn: 'মুহাম্মদ ঈসা গার্সিয়া',
    translatorEn: 'Muhammad Isa Garcia',
    lang: 'es',
    provider: 'alquran',
    apiSlug: 'es.garcia',
    approxSizeMb: 1.2,
  },

  // সোয়াহিলি (Swahili)
  {
    id: 'sw.barwani',
    nameBn: 'আলী মুহসিন আল-বারওয়ানি',
    nameEn: 'Ali Muhsin Al-Barwani',
    translatorBn: 'আলী মুহসিন আল-বারওয়ানি',
    translatorEn: 'Ali Muhsin Al-Barwani',
    lang: 'sw',
    provider: 'alquran',
    apiSlug: 'sw.barwani',
    approxSizeMb: 1.2,
  },

  // সুইডিশ (Swedish)
  {
    id: 'sv.bernstrom',
    nameBn: 'নুট বার্নস্ট্রম',
    nameEn: 'Knut Bernstrom',
    translatorBn: 'মোহাম্মদ নুট বার্নস্ট্রম',
    translatorEn: 'Mohammed Knut Bernstrom',
    lang: 'sv',
    provider: 'alquran',
    apiSlug: 'sv.bernstrom',
    approxSizeMb: 1.2,
  },

  // তামিল (Tamil)
  {
    id: 'ta.jantrust',
    nameBn: 'জন ট্রাস্ট ফাউন্ডেশন',
    nameEn: 'Jan Turst Foundation',
    translatorBn: 'জন ট্রাস্ট ফাউন্ডেশন',
    translatorEn: 'Jan Turst Foundation',
    lang: 'ta',
    provider: 'alquran',
    apiSlug: 'ta.tamil',
    approxSizeMb: 1.7,
  },

  // তুর্কি (Turkish)
  {
    id: 'tr.diyanet',
    nameBn: 'দিয়ানাত ইশলেরি',
    nameEn: 'Diyanet Isleri',
    translatorBn: 'তুরস্ক ধর্মবিষয়ক প্রেসিডেন্সি (দিয়ানাত)',
    translatorEn: 'Presidency of Religious Affairs (Diyanet)',
    lang: 'tr',
    provider: 'alquran',
    apiSlug: 'tr.diyanet',
    approxSizeMb: 1.2,
  },
  {
    id: 'tr.bulac',
    nameBn: 'আলী বুলাক',
    nameEn: 'Ali Bulac',
    translatorBn: 'আলী বুলাক',
    translatorEn: 'Ali Bulac',
    lang: 'tr',
    provider: 'alquran',
    apiSlug: 'tr.bulac',
    approxSizeMb: 1.3,
  },

  // উর্দু (Urdu)
  {
    id: 'ur.jalandhry',
    nameBn: 'ফতেহ মুহাম্মাদ জালন্ধরী',
    nameEn: 'Fateh Muhammad Jalandhry',
    translatorBn: 'মাওলানা ফতেহ মুহাম্মাদ জালন্ধরী',
    translatorEn: 'Fateh Muhammad Jalandhry',
    lang: 'ur',
    provider: 'alquran',
    apiSlug: 'ur.jalandhry',
    approxSizeMb: 4.0,
  },
  {
    id: 'ur.maududi',
    nameBn: 'মাওলানা আবুল আ’লা মওদুদী',
    nameEn: 'Syed Abul A\'ala Maududi',
    translatorBn: 'সাইয়েদ আবুল আ’লা মওদুদী',
    translatorEn: 'Syed Abul A\'ala Maududi',
    lang: 'ur',
    provider: 'alquran',
    apiSlug: 'ur.maududi',
    approxSizeMb: 4.1,
  },
  {
    id: 'ur.junagarhi',
    nameBn: 'মাওলানা মুহাম্মদ জুনাগড়ী',
    nameEn: 'Muhammad Junagarhi',
    translatorBn: 'মাওলানা মুহাম্মদ জুনাগড়ী',
    translatorEn: 'Maulana Muhammad Junagarhi',
    lang: 'ur',
    provider: 'alquran',
    apiSlug: 'ur.junagarhi',
    approxSizeMb: 4.2,
  },

  // উইঘুর (Uyghur)
  {
    id: 'ug.saleh',
    nameBn: 'মুহাম্মদ সালেহ',
    nameEn: 'Muhammad Saleh',
    translatorBn: 'মুহাম্মদ সালেহ',
    translatorEn: 'Muhammad Saleh',
    lang: 'ug',
    provider: 'alquran',
    apiSlug: 'ug.saleh',
    approxSizeMb: 1.3,
  },

  // উজবেক (Uzbek)
  {
    id: 'uz.sodiq',
    nameBn: 'মুহাম্মদ সাদিক মুহাম্মদ ইউসুফ',
    nameEn: 'Muhammad Sodik Muhammad Yusuf',
    translatorBn: 'শাইখ মুহাম্মদ সাদিক মুহাম্মদ ইউসুফ',
    translatorEn: 'Sheikh Muhammad Sodik Muhammad Yusuf',
    lang: 'uz',
    provider: 'alquran',
    apiSlug: 'uz.sodik',
    approxSizeMb: 1.3,
  },
];

const STORAGE_SELECTED_TRANSLATIONS = 'nq_selected_translations_v1';

export function loadSelectedTranslationIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_SELECTED_TRANSLATIONS);
    if (!raw) return ['bn.bengali', 'en.sahih'];
    const arr = JSON.parse(raw) as unknown;
    if (Array.isArray(arr) && arr.length > 0) {
      return arr.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    // ignore
  }
  return ['bn.bengali', 'en.sahih'];
}

export function saveSelectedTranslationIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_SELECTED_TRANSLATIONS, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore
  }
}

const memCache = new Map<string, Record<number, string>>();

export async function fetchTranslationSurah(
  editionId: string,
  surahNumber: number
): Promise<Record<number, string>> {
  const cacheKey = `tr:${editionId}:${surahNumber}`;
  const mem = memCache.get(cacheKey);
  if (mem) return mem;

  const idbHit = await getOfflineValue<Record<number, string>>('quran_surahs', cacheKey);
  if (idbHit && Object.keys(idbHit).length > 0) {
    memCache.set(cacheKey, idbHit);
    return idbHit;
  }

  const meta = TRANSLATION_CATALOG.find((t) => t.id === editionId);
  const slug = meta?.apiSlug || editionId;
  const map: Record<number, string> = {};

  if (meta?.provider === 'quranenc') {
    const res = await fetch(`https://quranenc.com/api/v1/translation/sura/${slug}/${surahNumber}`);
    if (!res.ok) throw new Error(`Translation fetch failed (${slug})`);
    const json = (await res.json()) as {
      result?: Array<{ aya?: string | number; translation?: string }>;
    };
    for (const row of json.result ?? []) {
      const ayahNum = Number(row.aya);
      if (ayahNum > 0 && row.translation) {
        map[ayahNum] = row.translation.trim();
      }
    }
  } else {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/${slug}`);
    if (!res.ok) throw new Error(`Translation fetch failed (${slug})`);
    const json = (await res.json()) as {
      data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
    };
    for (const a of json.data?.ayahs ?? []) {
      if (a.numberInSurah > 0 && a.text) {
        map[a.numberInSurah] = a.text.trim();
      }
    }
  }

  if (Object.keys(map).length > 0) {
    memCache.set(cacheKey, map);
    void setOfflineValue('quran_surahs', cacheKey, map);
  }
  return map;
}

export async function getTranslationOfflineStats(
  editionId: string
): Promise<{ downloadedSurahs: number; totalSurahs: number; isComplete: boolean }> {
  const keys = await listOfflineKeys('quran_surahs');
  const prefix = `tr:${editionId}:`;
  const count = keys.filter((k) => k.startsWith(prefix)).length;
  return { downloadedSurahs: count, totalSurahs: 114, isComplete: count >= 114 };
}

export async function downloadFullTranslationOffline(
  editionId: string,
  onProgress?: (p: { done: number; total: number }) => void,
  signal?: AbortSignal
): Promise<number> {
  void requestPersistentStorage();
  const keys = new Set(
    (await listOfflineKeys('quran_surahs')).filter((k) => k.startsWith(`tr:${editionId}:`))
  );
  let done = 0;
  const todo: number[] = [];
  for (let s = 1; s <= 114; s++) {
    if (keys.has(`tr:${editionId}:${s}`)) {
      done += 1;
    } else {
      todo.push(s);
    }
  }
  onProgress?.({ done, total: 114 });
  const BATCH = 6;
  for (let i = 0; i < todo.length; i += BATCH) {
    if (signal?.aborted) break;
    const chunk = todo.slice(i, i + BATCH);
    await Promise.all(
      chunk.map(async (s) => {
        try {
          await fetchTranslationSurah(editionId, s);
        } catch {
          // continue remaining surahs
        } finally {
          done += 1;
          onProgress?.({ done, total: 114 });
        }
      })
    );
  }
  return done;
}

export async function deleteTranslationOffline(editionId: string): Promise<void> {
  await deleteOfflineKeysByPrefix('quran_surahs', `tr:${editionId}:`);
  for (const key of Array.from(memCache.keys())) {
    if (key.startsWith(`tr:${editionId}:`)) {
      memCache.delete(key);
    }
  }
}

export interface TranslationLanguageGroup {
  lang: TranslationLang;
  labelBn: string;
  labelEn: string;
  totalSizeMb: number;
  editions: TranslationEdition[];
}

export function getTranslationsGroupedByLanguage(searchQuery = ''): TranslationLanguageGroup[] {
  const q = searchQuery.trim().toLowerCase();
  const groups: Record<TranslationLang, TranslationEdition[]> = {} as Record<TranslationLang, TranslationEdition[]>;

  for (const ed of TRANSLATION_CATALOG) {
    if (q) {
      const match =
        ed.nameBn.toLowerCase().includes(q) ||
        ed.nameEn.toLowerCase().includes(q) ||
        ed.translatorBn.toLowerCase().includes(q) ||
        ed.translatorEn.toLowerCase().includes(q) ||
        TRANSLATION_LANG_META[ed.lang]?.labelBn.toLowerCase().includes(q) ||
        TRANSLATION_LANG_META[ed.lang]?.labelEn.toLowerCase().includes(q);
      if (!match) continue;
    }
    if (!groups[ed.lang]) groups[ed.lang] = [];
    groups[ed.lang].push(ed);
  }

  // Desired ordering: bn, en, then alphabetical by labelBn
  const langOrder: TranslationLang[] = ['bn', 'en', ...(Object.keys(groups) as TranslationLang[]).filter((l) => l !== 'bn' && l !== 'en')];
  const seen = new Set<TranslationLang>();
  const result: TranslationLanguageGroup[] = [];

  for (const l of langOrder) {
    if (seen.has(l) || !groups[l] || groups[l].length === 0) continue;
    seen.add(l);
    const meta = TRANSLATION_LANG_META[l] ?? { labelBn: l, labelEn: l };
    const totalSize = groups[l].reduce((acc, curr) => acc + (curr.approxSizeMb || 1.2), 0);
    result.push({
      lang: l,
      labelBn: meta.labelBn,
      labelEn: meta.labelEn,
      totalSizeMb: Number(totalSize.toFixed(2)),
      editions: groups[l],
    });
  }

  return result;
}
