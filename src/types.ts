export type AppTab =
  | 'home'
  | 'subjects'
  | 'collections'
  | 'memorization'
  | 'quran'
  | 'reciters'
  | 'hadith'
  | 'library'
  | 'lifestyle'
  | 'bookmarks';
export type UiLang = 'bn' | 'en';
export type ReadingTheme = 'light' | 'dark' | 'emerald';

export type LibrarySource = 'dawateislami' | 'alislam' | 'ibook' | 'islamhouse';

export type LibraryCollectionId =
  | 'featured'
  | 'recent'
  | 'editor'
  | 'classical'
  | 'children'
  | 'research'
  | 'recommended';

export type LibrarySortOption = 'serial' | 'recent' | 'alpha_asc' | 'alpha_desc' | 'pages_desc';

export interface LibraryBook {
  id: string;
  source: LibrarySource;
  slug: string;
  title: string;
  altTitle?: string;
  description: string;
  author?: string;
  publisher?: string;
  language: string;
  languageCode: 'bn' | 'en' | 'ur' | 'ar' | string;
  category: string;
  category25?: string;
  subcategory?: string;
  format?: string;
  edition?: string;
  canReadOnline?: boolean;
  canDownload?: boolean;
  coverUrl: string;
  pdfUrl: string;
  totalPages: number;
  sourcePageUrl: string;
  year?: string;
  bookComa?: number;
  collections?: LibraryCollectionId[];
  ibookSection?: string;
  ibookGroup?: string;
  ibookSectionOrder?: number;
  ibookSerial?: number;
  /** Runtime fields populated by serial volume grouping */
  seriesKey?: string;
  seriesTitle?: string;
  volumeNumber?: number | null;
  volumeLabel?: string | null;
  seriesVolumes?: LibraryBook[];
  seriesCount?: number;
}

export interface OfflineBookMeta {
  book: LibraryBook;
  sizeBytes: number;
  savedAt: string;
  lastPage: number;
}

export interface RecentReadBookMeta {
  book: LibraryBook;
  lastReadAt: string;
  lastPage: number;
  totalPages?: number;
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
  nameBn?: string;
  arabicName: string;
  style: string;
  riwayah?: 'Hafs an Asim' | 'Warsh an Nafi' | string;
  groupId?: string;
  versionLabel?: string;
  versionLabelBn?: string;
  isDefaultVersion?: boolean;
  featured?: boolean;
  country?: string;
  bioEn?: string;
  bioBn?: string;
  availableSurahs?: number[];
  totalSurahs?: number;
  ayahEditionNote?: string;
  image: string;
  source: 'alquran' | 'qurancom' | 'mp3quran';
  edition?: string; // e.g. 'ar.alafasy' or 'ar.abdurrahmaansudais'
  ayahBitrate?: 64 | 128 | 192;
  surahCdnSlug?: string; // e.g. 'ar.abdulazizazzahrani'
  quranComId?: number; // e.g. 7 for Alafasy
  ayahRecitationId?: number; // verified Quran.com /recitations/{id} endpoint with matched audio & word segments
  mp3quranServer?: string; // e.g. 'https://cdn.mp3quran.net/audio/maher-muaiqly/r3/'
  supportsAyahAudio: boolean;
}

export type AudioRepeatMode = 'none' | 'ayah' | 'surah' | 'playlist';

export interface AudioQueueItem {
  id: string;
  reciterId: string;
  surahNumber: number;
  audioMode: 'surah' | 'ayah';
  ayahNumberInSurah?: number;
  addedAt: number;
}

export interface CustomAudioPlaylist {
  id: string;
  name: string;
  description?: string;
  items: AudioQueueItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ListeningHistoryEntry {
  id: string;
  reciterId: string;
  reciterName: string;
  surahNumber: number;
  surahName: string;
  audioMode: 'surah' | 'ayah';
  ayahNumber?: number | null;
  playedAt: string;
}

export interface PlaybackCheckpoint {
  reciterId: string;
  surahNumber: number;
  audioMode: 'surah' | 'ayah';
  ayahNumber: number | null;
  currentTime: number;
  duration: number;
  updatedAt: string;
}

export interface WordTimingSegment {
  startWord: number; // 1-based inclusive word index inside Ayah
  endWord: number; // 1-based inclusive word index inside Ayah
  startMs: number;
  endMs: number;
}

export interface VerseTimingSegment {
  verseKey: string; // e.g. '1:1'
  verseNumber: number; // ayah number in surah
  timestampFrom: number; // ms
  timestampTo: number; // ms
  durationMs: number;
  wordSegments?: WordTimingSegment[];
  hasValidWordSync?: boolean;
}

export interface AyahAudioTimingEntry {
  verseKey: string;
  verseNumber: number;
  audioUrl: string;
  wordSegments: WordTimingSegment[];
  hasValidWordSync: boolean;
}

export interface AyahRepeatRange {
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  maxLoops: number; // 0 = infinite
  completedLoops: number;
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
  language: 'bn' | 'en' | 'ar' | 'id' | 'ru' | 'ur';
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
