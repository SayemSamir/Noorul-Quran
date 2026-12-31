export type ArabicFontOption = 'Scheherazade New' | 'Amiri Quran' | 'Amiri' | 'Noto Naskh Arabic';
export type BanglaFontOption = 'Hind Siliguri' | 'Noto Sans Bengali' | 'Noto Serif Bengali';
export type LineSpacingOption = 'compact' | 'normal' | 'spacious';

export interface ReadingPrefs {
  arabicFont: ArabicFontOption;
  arabicSize: number;
  banglaFont: BanglaFontOption;
  banglaSize: number;
  englishSize: number;
  lineSpacing: LineSpacingOption;
  autoScrollFollow: boolean;
  wordByWordMode: boolean;
}

export const DEFAULT_READING_PREFS: ReadingPrefs = {
  arabicFont: 'Scheherazade New',
  arabicSize: 30,
  banglaFont: 'Hind Siliguri',
  banglaSize: 18,
  englishSize: 15,
  lineSpacing: 'normal',
  autoScrollFollow: true,
  wordByWordMode: true,
};

const STORAGE_READING_PREFS = 'noorul_quran_reading_prefs_v1';

export function loadReadingPrefs(): ReadingPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_READING_PREFS);
    if (!raw) return DEFAULT_READING_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReadingPrefs>;
    return {
      arabicFont:
        parsed.arabicFont === 'Amiri Quran' ||
        parsed.arabicFont === 'Amiri' ||
        parsed.arabicFont === 'Noto Naskh Arabic' ||
        parsed.arabicFont === 'Scheherazade New'
          ? parsed.arabicFont
          : DEFAULT_READING_PREFS.arabicFont,
      arabicSize:
        typeof parsed.arabicSize === 'number'
          ? Math.min(48, Math.max(20, parsed.arabicSize))
          : DEFAULT_READING_PREFS.arabicSize,
      banglaFont:
        parsed.banglaFont === 'Noto Sans Bengali' ||
        parsed.banglaFont === 'Noto Serif Bengali' ||
        parsed.banglaFont === 'Hind Siliguri'
          ? parsed.banglaFont
          : DEFAULT_READING_PREFS.banglaFont,
      banglaSize:
        typeof parsed.banglaSize === 'number'
          ? Math.min(28, Math.max(13, parsed.banglaSize))
          : DEFAULT_READING_PREFS.banglaSize,
      englishSize:
        typeof parsed.englishSize === 'number'
          ? Math.min(24, Math.max(12, parsed.englishSize))
          : DEFAULT_READING_PREFS.englishSize,
      lineSpacing:
        parsed.lineSpacing === 'compact' ||
        parsed.lineSpacing === 'spacious' ||
        parsed.lineSpacing === 'normal'
          ? parsed.lineSpacing
          : DEFAULT_READING_PREFS.lineSpacing,
      autoScrollFollow:
        typeof parsed.autoScrollFollow === 'boolean'
          ? parsed.autoScrollFollow
          : DEFAULT_READING_PREFS.autoScrollFollow,
      wordByWordMode:
        typeof parsed.wordByWordMode === 'boolean'
          ? parsed.wordByWordMode
          : DEFAULT_READING_PREFS.wordByWordMode,
    };
  } catch {
    return DEFAULT_READING_PREFS;
  }
}

export function hasSavedReadingPrefs(): boolean {
  try {
    return localStorage.getItem(STORAGE_READING_PREFS) !== null;
  } catch {
    return false;
  }
}

export function saveReadingPrefs(prefs: ReadingPrefs): void {
  try {
    localStorage.setItem(STORAGE_READING_PREFS, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}

export function resetReadingPrefs(): ReadingPrefs {
  saveReadingPrefs(DEFAULT_READING_PREFS);
  return DEFAULT_READING_PREFS;
}

export function getArabicFontStack(font: ArabicFontOption): string {
  if (font === 'Amiri Quran') return '"Amiri Quran", "Scheherazade New", "Amiri", serif';
  if (font === 'Amiri') return '"Amiri", "Scheherazade New", "Amiri Quran", serif';
  if (font === 'Noto Naskh Arabic') return '"Noto Naskh Arabic", "Scheherazade New", "Amiri Quran", serif';
  return '"Scheherazade New", "Amiri Quran", "Amiri", serif';
}

export function getBanglaFontStack(font: BanglaFontOption): string {
  if (font === 'Noto Sans Bengali') return '"Noto Sans Bengali", "Hind Siliguri", sans-serif';
  if (font === 'Noto Serif Bengali') return '"Noto Serif Bengali", "Hind Siliguri", serif';
  return '"Hind Siliguri", "Noto Sans Bengali", sans-serif';
}

export function getLineHeightValue(spacing: LineSpacingOption, lang: 'ar' | 'bn' | 'en'): number {
  if (lang === 'ar') {
    if (spacing === 'compact') return 1.95;
    if (spacing === 'spacious') return 2.55;
    return 2.25;
  }
  if (lang === 'bn') {
    if (spacing === 'compact') return 1.65;
    if (spacing === 'spacious') return 2.15;
    return 1.9;
  }
  if (spacing === 'compact') return 1.45;
  if (spacing === 'spacious') return 1.9;
  return 1.65;
}
