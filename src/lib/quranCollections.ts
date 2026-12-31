import type { Bookmark } from '../types';

export interface BookmarkFolder {
  id: string;
  name: string;
  color: string;
  isDefault?: boolean;
  createdAt: string;
}

export interface FolderBookmark extends Bookmark {
  folderId: string;
}

export interface PinnedAyah {
  id: string; // `${surahNumber}:${ayahNumber}`
  surahNumber: number;
  surahName: string;
  surahNameBn?: string;
  ayahNumber: number;
  arabicSnippet: string;
  translationSnippet: string;
  pinnedAt: string;
}

export interface AyahNote {
  id: string; // `${surahNumber}:${ayahNumber}:${timestamp}`
  surahNumber: number;
  surahName: string;
  surahNameBn?: string;
  ayahNumber: number;
  title: string;
  body: string;
  updatedAt: string;
}

export interface LastReadEntry {
  surahNumber: number;
  surahName: string;
  surahNameBn?: string;
  surahArabicName?: string;
  revelationType?: string;
  numberOfAyahs?: number;
  ayahNumber: number;
  visitedAt: string;
}

export interface MemorizationPlan {
  id: string;
  name: string;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
  estimatedDays: number;
  notificationEnabled: boolean;
  notificationTime: string; // HH:mm
  completedAyahKeys: string[]; // `${surah}:${ayah}`
  createdAt: string;
  updatedAt: string;
}

export interface AppSettingsPrefs {
  showArabic: boolean;
  showTranslation: boolean;
  showBanglaTranslation: boolean;
  showEnglishTranslation: boolean;
  showTransliteration: boolean;
  tajweedColors: boolean;
  wbwEnabled: boolean;
  showInlineGloss: boolean;
  wbwLang: 'bn' | 'en' | 'de' | 'hi' | 'id' | 'ru' | 'ta' | 'tr' | 'ur';
  noteStyle: 'inline' | 'popup';
  tafsirSize: number;
  keepScreenOn: boolean;
  dailyNotification: boolean;
  dailyNotificationTime: string; // HH:mm
}

export const DEFAULT_APP_SETTINGS: AppSettingsPrefs = {
  showArabic: true,
  showTranslation: true,
  showBanglaTranslation: true,
  showEnglishTranslation: true,
  showTransliteration: false,
  tajweedColors: false,
  wbwEnabled: false,
  showInlineGloss: false,
  wbwLang: 'bn',
  noteStyle: 'popup',
  tafsirSize: 16,
  keepScreenOn: false,
  dailyNotification: false,
  dailyNotificationTime: '09:00',
};

export const FOLDER_COLORS = [
  { id: 'emerald', bg: '#E0F4EC', icon: '#0E9F6E', label: 'Green' },
  { id: 'brown', bg: '#EFE5DA', icon: '#6F4A31', label: 'Sepia' },
  { id: 'blue', bg: '#E3EEF9', icon: '#2563EB', label: 'Blue' },
  { id: 'amber', bg: '#FBF0D9', icon: '#B45309', label: 'Amber' },
  { id: 'rose', bg: '#FBE6EA', icon: '#BE123C', label: 'Rose' },
  { id: 'teal', bg: '#E0F2F1', icon: '#0F766E', label: 'Teal' },
] as const;

const KEY_FOLDERS = 'nq_folders_v1';
const KEY_FOLDER_BOOKMARKS = 'nq_folder_bookmarks_v1';
const KEY_LEGACY_BOOKMARKS = 'noorul_quran_bookmarks_v1';
const KEY_PINS = 'nq_pins_v1';
const KEY_NOTES = 'nq_notes_v1';
const KEY_QUICK_ACCESS = 'nq_quick_access_surahs_v1';
const KEY_LAST_READ = 'nq_last_read_history_v1';
const KEY_MEMO_PLANS = 'nq_memorization_plans_v1';
const KEY_APP_SETTINGS = 'nq_app_settings_v1';

export const DEFAULT_FAVOURITES_FOLDER: BookmarkFolder = {
  id: 'favourites',
  name: 'Favourites',
  color: 'emerald',
  isDefault: true,
  createdAt: '2025-01-01T00:00:00.000Z',
};

export const DEFAULT_QUICK_ACCESS_SURAHS = [112, 67, 56, 36, 18];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function loadFolders(): BookmarkFolder[] {
  const saved = readJson<BookmarkFolder[]>(KEY_FOLDERS, []);
  const hasDefault = saved.some((f) => f.id === 'favourites');
  return hasDefault ? saved : [DEFAULT_FAVOURITES_FOLDER, ...saved];
}

export function saveFolders(folders: BookmarkFolder[]): void {
  writeJson(KEY_FOLDERS, folders);
}

export function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

export function loadFolderBookmarks(): FolderBookmark[] {
  const saved = readJson<FolderBookmark[] | null>(KEY_FOLDER_BOOKMARKS, null);
  if (saved && Array.isArray(saved)) return dedupeById(saved);
  // Seamless migration from legacy bookmark array so nothing is lost
  const legacy = readJson<Bookmark[]>(KEY_LEGACY_BOOKMARKS, []);
  const migrated: FolderBookmark[] = dedupeById(
    legacy.map((b) => ({
      ...b,
      folderId: 'favourites',
    }))
  );
  if (migrated.length > 0) writeJson(KEY_FOLDER_BOOKMARKS, migrated);
  return migrated;
}

export function saveFolderBookmarks(items: FolderBookmark[]): void {
  const deduped = dedupeById(items);
  writeJson(KEY_FOLDER_BOOKMARKS, deduped);
  // Keep legacy key synced for backwards compatibility
  writeJson(
    KEY_LEGACY_BOOKMARKS,
    deduped.map(({ folderId: _unused, ...rest }) => rest)
  );
}

export function loadPins(): PinnedAyah[] {
  return dedupeById(readJson<PinnedAyah[]>(KEY_PINS, []));
}

export function savePins(pins: PinnedAyah[]): void {
  writeJson(KEY_PINS, dedupeById(pins));
}

export function loadNotes(): AyahNote[] {
  return dedupeById(readJson<AyahNote[]>(KEY_NOTES, []));
}

export function saveNotes(notes: AyahNote[]): void {
  writeJson(KEY_NOTES, dedupeById(notes));
}

export function loadQuickAccessSurahs(): number[] {
  const saved = readJson<number[]>(KEY_QUICK_ACCESS, DEFAULT_QUICK_ACCESS_SURAHS);
  if (!Array.isArray(saved) || saved.length === 0) return [...DEFAULT_QUICK_ACCESS_SURAHS];
  return saved.filter((n) => Number.isInteger(n) && n >= 1 && n <= 114);
}

export function saveQuickAccessSurahs(nums: number[]): void {
  writeJson(KEY_QUICK_ACCESS, Array.from(new Set(nums)).filter((n) => n >= 1 && n <= 114));
}

export function loadLastReadHistory(): LastReadEntry[] {
  return readJson<LastReadEntry[]>(KEY_LAST_READ, []);
}

export function recordLastRead(entry: Omit<LastReadEntry, 'visitedAt'>): LastReadEntry[] {
  const list = loadLastReadHistory();
  const nextItem: LastReadEntry = {
    ...entry,
    visitedAt: new Date().toISOString(),
  };
  const filtered = list.filter(
    (item) => !(item.surahNumber === entry.surahNumber && item.ayahNumber === entry.ayahNumber)
  );
  const updated = [nextItem, ...filtered].slice(0, 50);
  writeJson(KEY_LAST_READ, updated);
  return updated;
}

export function clearLastReadHistory(): void {
  writeJson(KEY_LAST_READ, []);
}

export function loadMemorizationPlans(): MemorizationPlan[] {
  return readJson<MemorizationPlan[]>(KEY_MEMO_PLANS, []);
}

export function saveMemorizationPlans(plans: MemorizationPlan[]): void {
  writeJson(KEY_MEMO_PLANS, plans);
}

const VALID_WBW_LANGS = new Set(['bn', 'en', 'de', 'hi', 'id', 'ru', 'ta', 'tr', 'ur']);

export function loadAppSettings(): AppSettingsPrefs {
  const saved = readJson<Partial<AppSettingsPrefs>>(KEY_APP_SETTINGS, {});
  const merged = {
    ...DEFAULT_APP_SETTINGS,
    ...saved,
  };
  return {
    ...merged,
    wbwLang: VALID_WBW_LANGS.has(merged.wbwLang) ? merged.wbwLang : DEFAULT_APP_SETTINGS.wbwLang,
    noteStyle: merged.noteStyle === 'inline' ? 'inline' : 'popup',
    tafsirSize:
      typeof merged.tafsirSize === 'number'
        ? Math.min(26, Math.max(13, merged.tafsirSize))
        : DEFAULT_APP_SETTINGS.tafsirSize,
  };
}

export function saveAppSettings(prefs: AppSettingsPrefs): void {
  writeJson(KEY_APP_SETTINGS, prefs);
}

export function resetAppSettings(): AppSettingsPrefs {
  saveAppSettings(DEFAULT_APP_SETTINGS);
  return DEFAULT_APP_SETTINGS;
}

export interface CollectionBackupPayload {
  app: 'noorul-quran';
  version: 1;
  exportedAt: string;
  folders: BookmarkFolder[];
  bookmarks: FolderBookmark[];
  pins: PinnedAyah[];
  notes: AyahNote[];
  quickAccessSurahs: number[];
  memorizationPlans: MemorizationPlan[];
}

export function buildCollectionBackup(): CollectionBackupPayload {
  return {
    app: 'noorul-quran',
    version: 1,
    exportedAt: new Date().toISOString(),
    folders: loadFolders(),
    bookmarks: loadFolderBookmarks(),
    pins: loadPins(),
    notes: loadNotes(),
    quickAccessSurahs: loadQuickAccessSurahs(),
    memorizationPlans: loadMemorizationPlans(),
  };
}

export function importCollectionBackup(rawJson: string): {
  ok: boolean;
  error?: string;
  counts?: { folders: number; bookmarks: number; pins: number; notes: number; plans: number };
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<CollectionBackupPayload>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid backup file format.' };
    }
    const folders = dedupeById(Array.isArray(parsed.folders) ? parsed.folders : []);
    const hasFav = folders.some((f) => f && f.id === 'favourites');
    const finalFolders = hasFav ? folders : [DEFAULT_FAVOURITES_FOLDER, ...folders];
    const bookmarks = dedupeById(Array.isArray(parsed.bookmarks) ? parsed.bookmarks : []);
    const pins = dedupeById(Array.isArray(parsed.pins) ? parsed.pins : []);
    const notes = dedupeById(Array.isArray(parsed.notes) ? parsed.notes : []);
    const plans = dedupeById(Array.isArray(parsed.memorizationPlans) ? parsed.memorizationPlans : []);
    const quick = Array.isArray(parsed.quickAccessSurahs)
      ? parsed.quickAccessSurahs
      : loadQuickAccessSurahs();

    saveFolders(finalFolders);
    saveFolderBookmarks(bookmarks);
    savePins(pins);
    saveNotes(notes);
    saveMemorizationPlans(plans);
    saveQuickAccessSurahs(quick);

    return {
      ok: true,
      counts: {
        folders: finalFolders.length,
        bookmarks: bookmarks.length,
        pins: pins.length,
        notes: notes.length,
        plans: plans.length,
      },
    };
  } catch {
    return { ok: false, error: 'Could not parse JSON backup file.' };
  }
}

export function getFolderColor(colorId: string) {
  return FOLDER_COLORS.find((c) => c.id === colorId) ?? FOLDER_COLORS[0];
}
