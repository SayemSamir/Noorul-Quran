import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  HardDrive,
  Heart,
  ListMusic,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { RECITERS } from '../../data/reciters';
import { RECITER_PROFILES, type ReciterProfile } from '../../lib/reciterProfiles';
import { toBnDigits } from '../../lib/tafhimData';
import { ReciterAvatar } from './ReciterAvatar';
import type { OfflineSurahMeta } from '../../lib/offlineAudio';
import type {
  AudioQueueItem,
  CustomAudioPlaylist,
  ListeningHistoryEntry,
  PlaybackCheckpoint,
  Reciter,
  SurahSummary,
  UiLang,
} from '../../types';

interface PersonalAudioLibraryProps {
  uiLang: UiLang;
  dark: boolean;
  surahs: SurahSummary[];
  favoriteProfileIds: Set<string>;
  favoriteSurahNumbers: Set<number>;
  listeningHistory: ListeningHistoryEntry[];
  customPlaylists: CustomAudioPlaylist[];
  checkpoint: PlaybackCheckpoint | null;
  offlineItems: OfflineSurahMeta[];
  primaryReciter: Reciter;
  onResumeCheckpoint: () => void;
  onOpenProfile: (profile: ReciterProfile) => void;
  onPlaySurah: (surah: SurahSummary, reciter: Reciter) => void;
  onPlayPlaylist: (items: AudioQueueItem[]) => void;
  onToggleFavoriteReciter: (profileId: string) => void;
  onToggleFavoriteSurah: (surahNumber: number) => void;
  onClearHistory: () => void;
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onRemovePlaylistItem: (playlistId: string, itemId: string) => void;
  onMovePlaylistItem: (playlistId: string, fromIdx: number, toIdx: number) => void;
  onOpenOfflineManager: () => void;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function PersonalAudioLibrary({
  uiLang,
  dark,
  surahs,
  favoriteProfileIds,
  favoriteSurahNumbers,
  listeningHistory,
  customPlaylists,
  checkpoint,
  offlineItems,
  primaryReciter,
  onResumeCheckpoint,
  onOpenProfile,
  onPlaySurah,
  onPlayPlaylist,
  onToggleFavoriteReciter,
  onToggleFavoriteSurah,
  onClearHistory,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemovePlaylistItem,
  onMovePlaylistItem,
  onOpenOfflineManager,
}: PersonalAudioLibraryProps) {
  const bn = uiLang === 'bn';
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const favProfiles = RECITER_PROFILES.filter((p) => favoriteProfileIds.has(p.profileId));
  const favSurahs = surahs.filter((s) => favoriteSurahNumbers.has(s.number));

  const cpSurah = checkpoint ? surahs.find((s) => s.number === checkpoint.surahNumber) : null;
  const cpReciter = checkpoint ? RECITERS.find((r) => r.id === checkpoint.reciterId) : null;

  const surfaceClass = dark
    ? 'bg-[#101b17] border-white/10 text-[#f5f2ea]'
    : 'bg-white border-black/10 text-[#052e24]';

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewPlaylistName('');
  };

  return (
    <div className="space-y-6">
      {/* Continue Listening */}
      {checkpoint && cpSurah && cpReciter && (
        <section className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${surfaceClass}`}>
          <div className="flex items-center gap-3.5 min-w-0">
            <ReciterAvatar
              src={cpReciter.image}
              name={cpReciter.name}
              className="w-12 h-12 rounded-xl border border-[#d6b36a]/30"
              textClassName="text-sm font-semibold"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#d6b36a] font-bengali">
                {bn ? 'যেখান থেকে থেমেছিলেন' : 'Continue Listening'}
              </p>
              <p className="text-sm sm:text-base font-semibold truncate">
                {bn ? toBnDigits(cpSurah.number) : cpSurah.number}. {cpSurah.englishName}
              </p>
              <p className="text-xs opacity-65 truncate tabular-nums">
                {cpReciter.name} · {formatClock(checkpoint.currentTime)}
                {checkpoint.duration > 0 ? ` / ${formatClock(checkpoint.duration)}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onResumeCheckpoint}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="font-bengali">{bn ? 'পুনরায় চালান' : 'Resume'}</span>
          </button>
        </section>
      )}

      {/* Offline Shortcut Row */}
      <div className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${surfaceClass}`}>
        <div className="flex items-center gap-3">
          <HardDrive className="w-5 h-5 text-[#d6b36a] shrink-0" />
          <div>
            <p className="text-sm font-semibold font-bengali">
              {bn ? 'অফলাইন অডিও সংগ্রহ' : 'Offline Audio Downloads'}
            </p>
            <p className="text-xs opacity-65 tabular-nums font-bengali">
              {bn
                ? `${toBnDigits(offlineItems.length)}টি সূরা ডিভাইসে সংরক্ষিত`
                : `${offlineItems.length} Surahs saved on this device`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenOfflineManager}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#052e24] hover:bg-[#0b4635] text-[#f0d99a] border border-[#d6b36a]/30 text-xs font-medium cursor-pointer shrink-0 transition-colors font-bengali"
        >
          {bn ? 'পরিচালনা করুন' : 'Manage Downloads'}
        </button>
      </div>

      {/* Favorite Reciters */}
      <section className="space-y-3">
        <h3 className="text-base font-semibold flex items-center gap-2 font-bengali">
          <Heart className="w-4 h-4 text-[#d6b36a]" />
          {bn ? 'প্রিয় কারীগণ' : 'Favorite Reciters'}
          <span className="text-xs opacity-60 tabular-nums">({favProfiles.length})</span>
        </h3>
        {favProfiles.length === 0 ? (
          <div className={`rounded-2xl border p-6 text-center text-xs opacity-65 font-bengali ${surfaceClass}`}>
            {bn
              ? 'এখনও কোনো কারীকে প্রিয় তালিকায় যোগ করা হয়নি।'
              : 'No favorite reciters yet. Tap the heart icon on any reciter to save them here.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {favProfiles.map((p) => (
              <div
                key={p.profileId}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${surfaceClass}`}
              >
                <button
                  type="button"
                  onClick={() => onOpenProfile(p)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <ReciterAvatar
                    src={p.image}
                    name={p.name}
                    className="w-12 h-12 rounded-xl"
                    textClassName="text-sm font-semibold"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate font-bengali">
                      {bn && p.nameBn ? p.nameBn : p.name}
                    </p>
                    <p className="text-[11px] opacity-65 truncate">
                      {p.styles.join(' / ')} · {p.riwayahs[0]}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavoriteReciter(p.profileId)}
                  aria-label={bn ? 'প্রিয় থেকে সরান' : 'Remove favorite'}
                  className="w-9 h-9 rounded-lg hover:bg-current/8 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Heart className="w-4 h-4 fill-[#d6b36a] text-[#d6b36a]" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Favorite Surahs */}
      <section className="space-y-3">
        <h3 className="text-base font-semibold font-bengali">
          {bn ? 'প্রিয় সূরাসমূহ' : 'Favorite Surahs'}{' '}
          <span className="text-xs opacity-60 tabular-nums">({favSurahs.length})</span>
        </h3>
        {favSurahs.length === 0 ? (
          <div className={`rounded-2xl border p-6 text-center text-xs opacity-65 font-bengali ${surfaceClass}`}>
            {bn
              ? 'কোনো কারীর প্রোফাইল থেকে আপনার পছন্দের সূরাগুলো সেভ করুন।'
              : 'Save favorite Surahs from any reciter profile to access them quickly here.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {favSurahs.map((s) => (
              <div
                key={s.number}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${surfaceClass}`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    {bn ? toBnDigits(s.number) : s.number}. {s.englishName}
                  </p>
                  <p className="text-[11px] opacity-65 truncate tabular-nums">
                    {s.numberOfAyahs} {bn ? 'আয়াত' : 'ayahs'} · {s.revelationType}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPlaySurah(s, primaryReciter)}
                    aria-label={`Play ${s.englishName}`}
                    className="w-9 h-9 rounded-lg bg-[#052e24] text-[#f0d99a] flex items-center justify-center cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteSurah(s.number)}
                    aria-label="Remove favorite Surah"
                    className="w-9 h-9 rounded-lg hover:bg-current/8 flex items-center justify-center cursor-pointer"
                  >
                    <Heart className="w-4 h-4 fill-[#d6b36a] text-[#d6b36a]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Custom Playlists */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-semibold flex items-center gap-2 font-bengali">
            <ListMusic className="w-4 h-4 text-[#d6b36a]" />
            {bn ? 'কাস্টম প্লেলিস্ট' : 'Custom Playlists'}
          </h3>
          <form onSubmit={handleCreate} className="flex items-center gap-2">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder={bn ? 'নতুন প্লেলিস্টের নাম...' : 'New playlist name...'}
              className={`px-3 py-2 text-xs rounded-xl border outline-none min-w-[180px] ${
                dark
                  ? 'bg-[#101b17] border-white/15 focus:border-[#d6b36a] text-[#f5f2ea]'
                  : 'bg-white border-black/15 focus:border-[#052e24]'
              }`}
            />
            <button
              type="submit"
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="font-bengali">{bn ? 'তৈরি করুন' : 'Create'}</span>
            </button>
          </form>
        </div>

        {customPlaylists.length === 0 ? (
          <div className={`rounded-2xl border p-6 text-center text-xs opacity-65 font-bengali ${surfaceClass}`}>
            {bn
              ? 'সকালের বা রাতের তিলাওয়াতের জন্য আপনার নিজস্ব প্লেলিস্ট তৈরি করুন।'
              : 'Create a custom playlist to organize your favorite Surahs and reciters.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {customPlaylists.map((pl) => (
              <div key={pl.id} className={`rounded-2xl border p-4 space-y-3 ${surfaceClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate font-bengali">{pl.name}</p>
                    <p className="text-[11px] opacity-65 tabular-nums font-bengali">
                      {bn
                        ? `${toBnDigits(pl.items.length)}টি ট্র্যাক`
                        : `${pl.items.length} tracks`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={pl.items.length === 0}
                      onClick={() => onPlayPlaylist(pl.items)}
                      className="min-h-[34px] px-3 rounded-lg bg-[#052e24] text-[#f0d99a] text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{bn ? 'চালান' : 'Play'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlaylist(pl.id)}
                      aria-label={bn ? 'প্লেলিস্ট মুছুন' : 'Delete playlist'}
                      className="w-9 h-9 rounded-lg hover:bg-red-500/15 hover:text-red-500 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {pl.items.length > 0 && (
                  <div className="divide-y divide-current/8 border-t border-current/8 pt-1">
                    {pl.items.map((item, idx) => {
                      const s = surahs.find((x) => x.number === item.surahNumber);
                      const r = RECITERS.find((x) => x.id === item.reciterId);
                      return (
                        <div key={item.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium truncate">
                              {s ? `${s.number}. ${s.englishName}` : `Surah ${item.surahNumber}`}
                            </p>
                            <p className="text-[11px] opacity-60 truncate">
                              {r?.name ?? item.reciterId}
                            </p>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => onMovePlaylistItem(pl.id, idx, idx - 1)}
                              aria-label="Move up"
                              className="w-7 h-7 rounded hover:bg-current/10 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === pl.items.length - 1}
                              onClick={() => onMovePlaylistItem(pl.id, idx, idx + 1)}
                              aria-label="Move down"
                              className="w-7 h-7 rounded hover:bg-current/10 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemovePlaylistItem(pl.id, item.id)}
                              aria-label="Remove item"
                              className="w-7 h-7 rounded hover:bg-red-500/15 hover:text-red-500 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Listening History */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold flex items-center gap-2 font-bengali">
            <Clock className="w-4 h-4 text-[#d6b36a]" />
            {bn ? 'সম্প্রতি শোনা তিলাওয়াত' : 'Recently Played'}
          </h3>
          {listeningHistory.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs opacity-65 hover:opacity-100 underline cursor-pointer font-bengali"
            >
              {bn ? 'ইতিহাস মুছুন' : 'Clear History'}
            </button>
          )}
        </div>
        {listeningHistory.length === 0 ? (
          <div className={`rounded-2xl border p-6 text-center text-xs opacity-65 font-bengali ${surfaceClass}`}>
            {bn
              ? 'আপনার সম্প্রতি শোনা সূরাগুলো এখানে তালিকাভুক্ত হবে।'
              : 'Recitations you listen to will appear here.'}
          </div>
        ) : (
          <div className={`rounded-2xl border divide-y overflow-hidden ${surfaceClass} ${dark ? 'divide-white/8' : 'divide-black/6'}`}>
            {listeningHistory.slice(0, 16).map((h) => {
              const s = surahs.find((x) => x.number === h.surahNumber);
              const r = RECITERS.find((x) => x.id === h.reciterId);
              return (
                <div
                  key={h.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {h.surahNumber}. {h.surahName}
                      {h.ayahNumber ? ` (${h.surahNumber}:${h.ayahNumber})` : ''}
                    </p>
                    <p className="text-[11px] opacity-65 truncate">
                      {h.reciterName}
                    </p>
                  </div>
                  {s && r && (
                    <button
                      type="button"
                      onClick={() => onPlaySurah(s, r)}
                      aria-label={`Play ${h.surahName}`}
                      className="w-9 h-9 rounded-full bg-[#052e24]/10 dark:bg-white/10 hover:bg-[#d6b36a] hover:text-[#052e24] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
