export type AppTab = 'quran' | 'reciters' | 'hadith' | 'library' | 'lifestyle' | 'bookmarks';
export type UiLang = 'bn' | 'en';
export type ReadingTheme = 'light' | 'dark';

export type LibrarySource = 'dawateislami' | 'alislam' | 'ibook';

export interface LibraryBook {
  id: string;
  source: LibrarySource;
  slug: string;
  title: string;
  description: string;
  language: string;
  languageCode: 'bn' | 'en' | 'ur' | 'ar' | string;
  category: string;
  coverUrl: string;
  pdfUrl: string;
  totalPages: number;
  sourcePageUrl: string;
  year?: string;
  bookComa?: number;
}

export interface OfflineBookMeta {
  book: LibraryBook;
  sizeBytes: number;
  savedAt: string;
  lastPage: number;
}

export interface SurahSummary {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan' | string;
}

export interface AyahItem {
  number: number; // global ayah number 1..6236
  numberInSurah: number;
  arabic: string;
  bangla: string;
  english: string;
  transliteration: string;
  juz: number;
  page: number;
  tafhimVerseId?: number;
  tafhimSegments?: Array<[number, string, string, string]>;
}

export interface Reciter {
  id: string;
  name: string;
  arabicName: string;
  style: string;
  image: string;
  source: 'alquran' | 'qurancom' | 'mp3quran';
  edition?: string; // e.g. 'ar.alafasy' or 'ar.abdurrahmaansudais'
  ayahBitrate?: 64 | 128 | 192;
  surahCdnSlug?: string; // e.g. 'ar.abdulazizazzahrani'
  quranComId?: number; // e.g. 7 for Alafasy
  mp3quranServer?: string; // e.g. 'https://cdn.mp3quran.net/audio/maher-muaiqly/r3/'
  supportsAyahAudio: boolean;
}

export interface Bookmark {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  arabicSnippet: string;
  translationSnippet: string;
  savedAt: string;
}

export interface TafsirOption {
  slug: string;
  labelEn: string;
  labelBn: string;
  language: 'bn' | 'en' | 'ar';
}

export interface HadithBook {
  id: string;
  nameEn: string;
  nameBn: string;
  editionBn: string;
  editionEn: string;
  editionAr: string;
  maxSections: number;
}

export interface HadithEntry {
  hadithnumber: number;
  text: string;
  arabicText?: string;
  grades?: Array<{ name: string; grade: string }>;
}
