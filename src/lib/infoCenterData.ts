import { RECITERS } from '../data/reciters';
import { toBnDigits } from './tafhimData';

export type InfoPageId =
  | 'about'
  | 'sources'
  | 'contact'
  | 'privacy-policy'
  | 'terms'
  | 'copyright';

export type InfoGroupId = 'platform' | 'support' | 'legal';

export interface InfoPageMeta {
  id: InfoPageId;
  group: InfoGroupId;
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
  keywords: string[];
  related: InfoPageId[];
}

export interface InfoGroupMeta {
  id: InfoGroupId;
  labelBn: string;
  labelEn: string;
}

export const INFO_GROUPS: InfoGroupMeta[] = [
  { id: 'platform', labelBn: 'প্ল্যাটফর্ম পরিচিতি', labelEn: 'Platform & Credits' },
  { id: 'support', labelBn: 'যোগাযোগ', labelEn: 'Contact' },
  { id: 'legal', labelBn: 'নীতিমালা ও আইনগত', labelEn: 'Legal & Transparency' },
];

export const INFO_PAGES: InfoPageMeta[] = [
  {
    id: 'about',
    group: 'platform',
    labelBn: 'নূরুল কুরআন সম্পর্কে',
    labelEn: 'About Noorul Quran',
    descBn: 'লক্ষ্য, দর্শন, মূল সুবিধাসমূহ ও ডেভেলপার পরিচিতি',
    descEn: 'Mission, vision, core capabilities, and developer info',
    keywords: ['about', 'vision', 'mission', 'samir', 'সম্পর্কে', 'পরিচিতি', 'ডেভেলপার'],
    related: ['sources', 'contact', 'privacy-policy'],
  },
  {
    id: 'sources',
    group: 'platform',
    labelBn: 'তথ্যসূত্র ও কৃতজ্ঞতা',
    labelEn: 'Sources & Credits',
    descBn: 'কুরআন, অনুবাদ, তাফসীর, হাদীস ও অডিওর প্রামাণিক উৎস',
    descEn: 'Verified sources for Quran, Tafsir, Hadith, and Audio',
    keywords: ['sources', 'credits', 'api', 'tanzil', 'tafsir', 'hadith', 'তথ্যসূত্র', 'উৎস', 'কৃতজ্ঞতা'],
    related: ['copyright', 'about', 'contact'],
  },
  {
    id: 'contact',
    group: 'support',
    labelBn: 'যোগাযোগ করুন',
    labelEn: 'Contact Us',
    descBn: 'পরামর্শ, প্রশ্ন বা মতামতের জন্য বার্তা লিখুন',
    descEn: 'Prepare a message for questions or feedback',
    keywords: ['contact', 'message', 'support', 'email', 'যোগাযোগ', 'বার্তা'],
    related: ['about', 'sources', 'terms'],
  },
  {
    id: 'privacy-policy',
    group: 'legal',
    labelBn: 'প্রাইভেসি পলিসি',
    labelEn: 'Privacy Policy',
    descBn: 'স্থানীয় স্টোরেজ, গোপনীয়তা ও শূন্য-ট্র্যাকিং নীতি',
    descEn: 'Local storage, privacy practices, and zero-tracking policy',
    keywords: ['privacy', 'data', 'storage', 'cookie', 'location', 'প্রাইভেসি', 'গোপনীয়তা', 'তথ্য'],
    related: ['terms', 'copyright', 'about'],
  },
  {
    id: 'terms',
    group: 'legal',
    labelBn: 'ব্যবহারের শর্তাবলি',
    labelEn: 'Terms & Conditions',
    descBn: 'প্ল্যাটফর্ম ব্যবহারের সাধারণ নীতি ও দায়বদ্ধতা',
    descEn: 'Guidelines and conditions for using Noorul Quran',
    keywords: ['terms', 'conditions', 'rules', 'policy', 'শর্তাবলি', 'নীতিমালা'],
    related: ['privacy-policy', 'copyright', 'sources'],
  },
  {
    id: 'copyright',
    group: 'legal',
    labelBn: 'কপিরাইট ও লাইসেন্স',
    labelEn: 'Copyright & Licensing',
    descBn: 'স্বত্ব, ক্রেডিট ও ন্যায্য ব্যবহারের নিয়ম',
    descEn: 'Attribution matrix and licensing details',
    keywords: ['copyright', 'license', 'attribution', 'কপিরাইট', 'লাইসেন্স', 'স্বত্ব'],
    related: ['sources', 'terms', 'privacy-policy'],
  },
];

export const HEADER_HELP_IDS: InfoPageId[] = ['about', 'sources', 'contact'];

export interface SourceItem {
  category: 'quran' | 'translation' | 'tafsir' | 'audio' | 'hadith' | 'tech';
  titleBn: string;
  titleEn: string;
  provider: string;
  licenseBn: string;
  licenseEn: string;
  url?: string;
  descBn: string;
  descEn: string;
}

export const SOURCE_ITEMS: SourceItem[] = [
  {
    category: 'quran',
    titleBn: 'পবিত্র আল-কুরআন (আরবি টেক্সট)',
    titleEn: 'Holy Quran (Arabic Text)',
    provider: 'AlQuran Cloud & Tanzil Project',
    licenseBn: 'যাচাইকৃত উসমানি স্ক্রিপ্ট',
    licenseEn: 'Verified Uthmani Script',
    url: 'https://alquran.cloud',
    descBn: 'পূর্ণ হরকতযুক্ত (ভাউয়েল) নির্ভুল আরবি কুরআনিক আয়াত ও সূরা মেটাডেটা।',
    descEn: 'Fully vocalized Uthmani Arabic script and verified Surah/Ayah metadata.',
  },
  {
    category: 'translation',
    titleBn: 'বাংলা ও ইংরেজি অনুবাদ',
    titleEn: 'Bengali & English Translations',
    provider: 'Quran.com & AlQuran Cloud APIs',
    licenseBn: 'পাবলিক API সংযোগ',
    licenseEn: 'Open API Access',
    url: 'https://quran.com',
    descBn: 'সহজবোধ্য বাংলা ও ইংরেজি অনুবাদ এবং শব্দভিত্তিক অর্থ (Word-by-Word) সংযোগ।',
    descEn: 'Readable Bengali and English translations along with word-by-word glossary lookup.',
  },
  {
    category: 'tafsir',
    titleBn: 'তাফসীর ও তাফহীমুল কুরআন টীকা',
    titleEn: 'Tafsir & Tafhimul Quran Notes',
    provider: 'Offline Tafhimul Quran Archive & Tafsir API',
    licenseBn: 'বান্ডলকৃত ও উন্মুক্ত উৎস',
    licenseEn: 'Bundled & Open Source',
    descBn: 'আয়াতভিত্তিক বিস্তারিত তাফসীর ও তাফহীমুল কুরআনের ইনলাইন ফুটনোট আর্কাইভ।',
    descEn: 'Verse-level Tafsir commentary and bundled Tafhimul Quran inline footnotes.',
  },
  {
    category: 'audio',
    titleBn: 'কুরআন তিলাওয়াত ও অডিও স্ট্রিম',
    titleEn: 'Quran Audio Recitations',
    provider: 'EveryAyah & MP3Quran CDN',
    licenseBn: 'অডিও সিডিএন স্ট্রিমিং',
    licenseEn: 'Audio CDN Streaming',
    url: 'https://everyayah.com',
    descBn: `${toBnDigits(RECITERS.length)} জন প্রখ্যাত কারীর আয়াতভিত্তিক ও পূর্ণ সূরা অডিও স্ট্রিমিং উৎস।`,
    descEn: `Ayah-by-ayah and full-surah recitation streams for ${RECITERS.length} renowned reciters.`,
  },
  {
    category: 'hadith',
    titleBn: 'হাদীস কালেকশন (সিহাহ সিত্তাহ)',
    titleEn: 'Hadith Collections (Six Books)',
    provider: 'Fawaz Ahmed Hadith API',
    licenseBn: 'ওপেন JSON সংস্করণ',
    licenseEn: 'Open JSON Edition',
    descBn: 'সহীহ বুখারী, মুসলিম, আবূ দাউদ, তিরমিযী, নাসাঈ ও ইবনে মাজাহ-এর আরবি ও অনুবাদ।',
    descEn: 'Arabic text and translations across Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasai, and Ibn Majah.',
  },
  {
    category: 'tech',
    titleBn: 'ওয়েব প্রযুক্তি ও ওপেন-সোর্স লাইব্রেরি',
    titleEn: 'Web Stack & Open-Source Libraries',
    provider: 'React, Vite, Tailwind CSS, Lucide Icons',
    licenseBn: 'ওপেন-সোর্স লাইসেন্স',
    licenseEn: 'Open-Source Licenses',
    url: 'https://react.dev',
    descBn: 'দ্রুতগতির আধুনিক ইন্টারফেস, টাইপস্ক্রিপ্ট নিরাপত্তা ও রেসপন্সিভ PWA স্থাপত্য।',
    descEn: 'Modern reactive UI, TypeScript safety, icon system, and responsive PWA tooling.',
  },
];
