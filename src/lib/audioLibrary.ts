import type {
  AudioQueueItem,
  CustomAudioPlaylist,
  ListeningHistoryEntry,
  PlaybackCheckpoint,
} from '../types';

const STORAGE_FAV_RECITERS = 'noorul_audio_fav_reciters_v1';
const STORAGE_FAV_SURAHS = 'noorul_audio_fav_surahs_v1';
const STORAGE_HISTORY = 'noorul_audio_history_v1';
const STORAGE_CHECKPOINT = 'noorul_audio_checkpoint_v1';
const STORAGE_PLAYLISTS = 'noorul_audio_playlists_v1';
const STORAGE_VOLUME = 'noorul_audio_volume_v1';

const MAX_HISTORY_ENTRIES = 80;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota or privacy mode errors
  }
}

// --- Favorite Reciters (keyed by canonical profileId) ---
export function loadFavoriteReciterIds(): string[] {
  const arr = safeReadJson<unknown>(STORAGE_FAV_RECITERS, []);
  return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [];
}

export function toggleFavoriteReciterId(profileId: string): string[] {
  const current = loadFavoriteReciterIds();
  const next = current.includes(profileId)
    ? current.filter((id) => id !== profileId)
    : [profileId, ...current];
  safeWriteJson(STORAGE_FAV_RECITERS, next);
  return next;
}

// --- Favorite Surahs (keyed by Surah number 1..114) ---
export function loadFavoriteSurahNumbers(): number[] {
  const arr = safeReadJson<unknown>(STORAGE_FAV_SURAHS, []);
  return Array.isArray(arr)
    ? arr.filter((x): x is number => typeof x === 'number' && x >= 1 && x <= 114)
    : [];
}

export function toggleFavoriteSurahNumber(surahNumber: number): number[] {
  const current = loadFavoriteSurahNumbers();
  const next = current.includes(surahNumber)
    ? current.filter((n) => n !== surahNumber)
    : [surahNumber, ...current];
  safeWriteJson(STORAGE_FAV_SURAHS, next);
  return next;
}

// --- Listening History & Recently Played ---
export function loadListeningHistory(): ListeningHistoryEntry[] {
  const arr = safeReadJson<unknown>(STORAGE_HISTORY, []);
  return Array.isArray(arr) ? (arr as ListeningHistoryEntry[]) : [];
}

export function recordListeningHistory(
  entry: Omit<ListeningHistoryEntry, 'id' | 'playedAt'>
): ListeningHistoryEntry[] {
  const now = new Date().toISOString();
  const current = loadListeningHistory();
  const deduped = current.filter(
    (item) =>
      !(
        item.reciterId === entry.reciterId &&
        item.surahNumber === entry.surahNumber &&
        item.audioMode === entry.audioMode &&
        (item.ayahNumber ?? null) === (entry.ayahNumber ?? null)
      )
  );
  const next: ListeningHistoryEntry[] = [
    {
      ...entry,
      id: `${entry.reciterId}:${entry.surahNumber}:${entry.audioMode}:${entry.ayahNumber ?? 'full'}:${Date.now()}`,
      playedAt: now,
    },
    ...deduped,
  ].slice(0, MAX_HISTORY_ENTRIES);
  safeWriteJson(STORAGE_HISTORY, next);
  return next;
}

export function clearListeningHistory(): void {
  safeWriteJson(STORAGE_HISTORY, []);
}

// --- Continue Listening Checkpoint ---
export function loadPlaybackCheckpoint(): PlaybackCheckpoint | null {
  const raw = safeReadJson<PlaybackCheckpoint | null>(STORAGE_CHECKPOINT, null);
  if (
    !raw ||
    typeof raw.reciterId !== 'string' ||
    typeof raw.surahNumber !== 'number' ||
    !Number.isFinite(raw.currentTime)
  ) {
    return null;
  }
  return raw;
}

export function savePlaybackCheckpoint(checkpoint: PlaybackCheckpoint): void {
  safeWriteJson(STORAGE_CHECKPOINT, checkpoint);
}

export function clearPlaybackCheckpoint(): void {
  try {
    localStorage.removeItem(STORAGE_CHECKPOINT);
  } catch {
    // ignore
  }
}

// --- Volume Preference ---
export function loadAudioVolume(): { volume: number; muted: boolean } {
  const saved = safeReadJson<{ volume?: number; muted?: boolean }>(STORAGE_VOLUME, {});
  const volume =
    typeof saved.volume === 'number' && Number.isFinite(saved.volume)
      ? Math.max(0, Math.min(1, saved.volume))
      : 1;
  return { volume, muted: Boolean(saved.muted) };
}

export function saveAudioVolume(volume: number, muted: boolean): void {
  safeWriteJson(STORAGE_VOLUME, {
    volume: Math.max(0, Math.min(1, volume)),
    muted,
  });
}

// --- Custom Playlists ---
export function loadCustomPlaylists(): CustomAudioPlaylist[] {
  const arr = safeReadJson<unknown>(STORAGE_PLAYLISTS, []);
  return Array.isArray(arr) ? (arr as CustomAudioPlaylist[]) : [];
}

function saveCustomPlaylists(list: CustomAudioPlaylist[]): void {
  safeWriteJson(STORAGE_PLAYLISTS, list);
}

export function createCustomPlaylist(
  name: string,
  description?: string,
  initialItems: AudioQueueItem[] = []
): CustomAudioPlaylist[] {
  const trimmed = name.trim();
  if (!trimmed) return loadCustomPlaylists();
  const now = new Date().toISOString();
  const next: CustomAudioPlaylist[] = [
    {
      id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed,
      description: description?.trim() || undefined,
      items: initialItems,
      createdAt: now,
      updatedAt: now,
    },
    ...loadCustomPlaylists(),
  ];
  saveCustomPlaylists(next);
  return next;
}

export function renameCustomPlaylist(
  playlistId: string,
  name: string,
  description?: string
): CustomAudioPlaylist[] {
  const trimmed = name.trim();
  if (!trimmed) return loadCustomPlaylists();
  const now = new Date().toISOString();
  const next = loadCustomPlaylists().map((pl) =>
    pl.id === playlistId
      ? {
          ...pl,
          name: trimmed,
          description: description !== undefined ? description.trim() || undefined : pl.description,
          updatedAt: now,
        }
      : pl
  );
  saveCustomPlaylists(next);
  return next;
}

export function deleteCustomPlaylist(playlistId: string): CustomAudioPlaylist[] {
  const next = loadCustomPlaylists().filter((pl) => pl.id !== playlistId);
  saveCustomPlaylists(next);
  return next;
}

export function addItemToCustomPlaylist(
  playlistId: string,
  item: Omit<AudioQueueItem, 'id' | 'addedAt'>
): CustomAudioPlaylist[] {
  const nowIso = new Date().toISOString();
  const next = loadCustomPlaylists().map((pl) => {
    if (pl.id !== playlistId) return pl;
    const exists = pl.items.some(
      (existing) =>
        existing.reciterId === item.reciterId &&
        existing.surahNumber === item.surahNumber &&
        existing.audioMode === item.audioMode &&
        existing.ayahNumberInSurah === item.ayahNumberInSurah
    );
    if (exists) return pl;
    return {
      ...pl,
      items: [
        ...pl.items,
        {
          ...item,
          id: `qi_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          addedAt: Date.now(),
        },
      ],
      updatedAt: nowIso,
    };
  });
  saveCustomPlaylists(next);
  return next;
}

export function removeItemFromCustomPlaylist(
  playlistId: string,
  itemId: string
): CustomAudioPlaylist[] {
  const nowIso = new Date().toISOString();
  const next = loadCustomPlaylists().map((pl) =>
    pl.id === playlistId
      ? { ...pl, items: pl.items.filter((i) => i.id !== itemId), updatedAt: nowIso }
      : pl
  );
  saveCustomPlaylists(next);
  return next;
}

export function reorderCustomPlaylistItems(
  playlistId: string,
  fromIndex: number,
  toIndex: number
): CustomAudioPlaylist[] {
  const nowIso = new Date().toISOString();
  const next = loadCustomPlaylists().map((pl) => {
    if (pl.id !== playlistId) return pl;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= pl.items.length ||
      toIndex >= pl.items.length ||
      fromIndex === toIndex
    ) {
      return pl;
    }
    const items = [...pl.items];
    const [moved] = items.splice(fromIndex, 1);
    items.splice(toIndex, 0, moved);
    return { ...pl, items, updatedAt: nowIso };
  });
  saveCustomPlaylists(next);
  return next;
}
