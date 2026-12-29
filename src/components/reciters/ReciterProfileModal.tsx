import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Heart,
  ListPlus,
  ListVideo,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { registerBackHandler } from '../../lib/backNavigation';
import { getCachedSurahDuration } from '../../lib/quranApi';
import {
  getAvailableSurahCount,
  getRelatedReciters,
  isSurahAvailableForReciter,
  type ReciterProfile,
} from '../../lib/reciterProfiles';
import { loadTafhimDataset, toBnDigits } from '../../lib/tafhimData';
import type { OfflineSurahMeta } from '../../lib/offlineAudio';
import type { CustomAudioPlaylist, Reciter, SurahSummary, UiLang } from '../../types';

interface ReciterProfileModalProps {
  open: boolean;
  profile: ReciterProfile | null;
  uiLang: UiLang;
  dark: boolean;
  surahs: SurahSummary[];
  primaryReciterId: string;
  secondaryReciterId: string;
  playingReciterId: string | null;
  playingSurahNumber: number | null;
  isPlaying: boolean;
  favoriteProfileIds: Set<string>;
  favoriteSurahNumbers: Set<number>;
  offlineItems: OfflineSurahMeta[];
  customPlaylists: CustomAudioPlaylist[];
  onClose: () => void;
  onSelectProfile: (profile: ReciterProfile) => void;
  onPlaySurah: (surah: SurahSummary, reciter: Reciter) => void;
  onTogglePlay: () => void;
  onPlayAll: (reciter: Reciter) => void;
  onToggleFavoriteReciter: (profileId: string) => void;
  onToggleFavoriteSurah: (surahNumber: number) => void;
  onSelectPrimary: (reciter: Reciter) => void;
  onSelectSecondary: (reciter: Reciter) => void;
  onAddToQueue: (surah: SurahSummary, reciter: Reciter) => void;
  onAddToPlaylist: (playlistId: string, surah: SurahSummary, reciter: Reciter) => void;
  onDownloadSurahOffline: (surah: SurahSummary, reciter: Reciter) => Promise<void>;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return `${h}:${String(remM).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ReciterProfileModal({
  open,
  profile,
  uiLang,
  dark,
  surahs,
  primaryReciterId,
  secondaryReciterId,
  playingReciterId,
  playingSurahNumber,
  isPlaying,
  favoriteProfileIds,
  favoriteSurahNumbers,
  offlineItems,
  customPlaylists,
  onClose,
  onSelectProfile,
  onPlaySurah,
  onTogglePlay,
  onPlayAll,
  onToggleFavoriteReciter,
  onToggleFavoriteSurah,
  onSelectPrimary,
  onSelectSecondary,
  onAddToQueue,
  onAddToPlaylist,
  onDownloadSurahOffline,
}: ReciterProfileModalProps) {
  const bn = uiLang === 'bn';
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [surahQuery, setSurahQuery] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [bnNames, setBnNames] = useState<Record<number, string>>({});
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [playlistMenuSurah, setPlaylistMenuSurah] = useState<number | null>(null);

  useEffect(() => {
    if (profile) {
      setSelectedVersionId(profile.defaultVersion.id);
      setSurahQuery('');
      setPlaylistMenuSurah(null);
    }
  }, [profile]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const unregister = registerBackHandler(() => {
      onClose();
      return true;
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      unregister();
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || Object.keys(bnNames).length > 0) return;
    let active = true;
    loadTafhimDataset()
      .then((d) => {
        if (!active || !d?.chapters) return;
        const map: Record<number, string> = {};
        for (const ch of d.chapters) {
          map[ch.i] = ch.n;
        }
        setBnNames(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, bnNames]);

  const activeVersion: Reciter | null = useMemo(() => {
    if (!profile) return null;
    return profile.versions.find((v) => v.id === selectedVersionId) ?? profile.defaultVersion;
  }, [profile, selectedVersionId]);

  const relatedProfiles = useMemo(() => {
    if (!profile) return [];
    return getRelatedReciters(profile, 6);
  }, [profile]);

  const offlineSurahSet = useMemo(() => {
    if (!activeVersion) return new Set<number>();
    return new Set(
      offlineItems
        .filter((item) => item.reciterId === activeVersion.id)
        .map((item) => item.surahNumber)
    );
  }, [offlineItems, activeVersion]);

  const filteredSurahs = useMemo(() => {
    if (!activeVersion) return [];
    const q = surahQuery.trim().toLowerCase();
    return surahs.filter((s) => {
      const available = isSurahAvailableForReciter(activeVersion, s.number);
      if (onlyAvailable && !available) return false;
      if (!q) return true;
      const bnName = (bnNames[s.number] || '').toLowerCase();
      return (
        String(s.number).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(q) ||
        bnName.includes(q)
      );
    });
  }, [surahs, activeVersion, surahQuery, onlyAvailable, bnNames]);

  if (!open || !profile || !activeVersion) return null;

  const isFavReciter = favoriteProfileIds.has(profile.profileId);
  const availableCount = getAvailableSurahCount(activeVersion);
  const isPrimary = primaryReciterId === activeVersion.id;
  const isSecondary = secondaryReciterId === activeVersion.id;
  const bio = bn ? activeVersion.bioBn || profile.bioBn || activeVersion.bioEn || profile.bioEn : activeVersion.bioEn || profile.bioEn;

  const handleDownload = async (s: SurahSummary) => {
    const k = `${activeVersion.id}:${s.number}`;
    if (downloadingKey) return;
    setDownloadingKey(k);
    try {
      await onDownloadSurahOffline(s, activeVersion);
    } finally {
      setDownloadingKey(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={profile.name}
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={bn ? 'বন্ধ করুন' : 'Close profile'}
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px] cursor-pointer"
      />

      <div
        className={`relative z-10 w-full sm:max-w-4xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border overflow-hidden shadow-2xl ${
          dark
            ? 'bg-[#080f0d] border-[#d6b36a]/25 text-[#f5f2ea]'
            : 'bg-[#f8f6f0] border-[#052e24]/15 text-[#052e24]'
        }`}
      >
        {/* Header Bar */}
        <div className="shrink-0 bg-[#052e24] text-[#f5f2ea] px-4 sm:px-6 py-4 border-b border-[#d6b36a]/25">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={activeVersion.image}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 aspect-square rounded-2xl object-cover object-top border border-[#d6b36a]/40 shrink-0 bg-[#081d14]"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-lg sm:text-2xl font-semibold leading-tight text-[#f8f5ec] truncate">
                  {bn && profile.nameBn ? profile.nameBn : profile.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm">
                  {bn && profile.nameBn && (
                    <span className="text-[#f5f2ea]/75 truncate">{profile.name}</span>
                  )}
                  <span dir="rtl" lang="ar" className="font-arabic text-[#d6b36a] text-base">
                    {activeVersion.arabicName}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#f5f2ea]/75 font-bengali">
                  <span>{activeVersion.style}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeVersion.riwayah || 'Hafs an Asim'}</span>
                  {profile.country && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{profile.country}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {bn
                      ? `${toBnDigits(availableCount)}টি সূরা`
                      : `${availableCount} Surahs`}
                  </span>
                  {activeVersion.supportsAyahAudio && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#f0d99a]">
                        {bn ? 'আয়াত-সিঙ্ক' : 'Ayah-sync'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={bn ? 'বন্ধ করুন' : 'Close'}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5 text-[#f5f2ea]" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-6">
          {/* Verified Biography & Note */}
          {(bio || activeVersion.ayahEditionNote) && (
            <div className="space-y-2 max-w-2xl">
              {bio && (
                <p className="text-sm leading-relaxed opacity-85 font-bengali">{bio}</p>
              )}
              {activeVersion.ayahEditionNote && (
                <p className="text-xs opacity-70 font-bengali">
                  {activeVersion.ayahEditionNote}
                </p>
              )}
            </div>
          )}

          {/* Edition Selector (for multi-version Qaris) */}
          {profile.versions.length > 1 && (
            <div className="space-y-2">
              <p className="text-xs font-medium opacity-65 font-bengali">
                {bn ? 'রেকর্ডিং সংস্করণ নির্বাচন করুন' : 'Select Recording Edition'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {profile.versions.map((ver) => {
                  const selected = ver.id === activeVersion.id;
                  const label = bn
                    ? ver.versionLabelBn || ver.versionLabel || ver.style
                    : ver.versionLabel || ver.style;
                  return (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => setSelectedVersionId(ver.id)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/50'
                          : dark
                          ? 'bg-[#101b17] border-white/10 hover:border-[#d6b36a]/35 text-[#f5f2ea]'
                          : 'bg-white border-black/10 hover:border-[#052e24]/30 text-[#052e24]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-2.5 pb-4 border-b border-current/10">
            <button
              type="button"
              onClick={() => onPlayAll(activeVersion)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <ListVideo className="w-4 h-4" />
              <span className="font-bengali">{bn ? 'সব সূরা চালান' : 'Play All Surahs'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavoriteReciter(profile.profileId)}
              className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                isFavReciter
                  ? 'bg-[#d6b36a]/15 border-[#d6b36a] text-[#052e24] dark:text-[#f0d99a]'
                  : dark
                  ? 'bg-[#101b17] border-white/12 hover:bg-white/8'
                  : 'bg-white border-black/12 hover:bg-[#efeae0]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavReciter ? 'fill-[#d6b36a] text-[#d6b36a]' : ''}`} />
              <span className="font-bengali">
                {isFavReciter
                  ? bn
                    ? 'প্রিয় কারী'
                    : 'Favorited'
                  : bn
                  ? 'প্রিয় করুন'
                  : 'Favorite'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectPrimary(activeVersion)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isPrimary
                  ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/45'
                  : dark
                  ? 'bg-[#101b17] border-white/12 hover:bg-white/8'
                  : 'bg-white border-black/12 hover:bg-[#efeae0]'
              }`}
            >
              {isPrimary && <CheckCircle2 className="w-3.5 h-3.5 text-[#d6b36a]" />}
              <span>{bn ? 'কারী A' : 'Set as A'}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSecondary(activeVersion)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isSecondary
                  ? 'bg-[#d6b36a]/25 border-[#d6b36a] text-[#052e24] dark:text-[#f0d99a]'
                  : dark
                  ? 'bg-[#101b17] border-white/12 hover:bg-white/8'
                  : 'bg-white border-black/12 hover:bg-[#efeae0]'
              }`}
            >
              {isSecondary && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{bn ? 'কারী B' : 'Set as B'}</span>
            </button>
          </div>

          {/* Complete Surah Playlist */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold font-bengali">
                  {bn ? 'সূরা তালিকা' : 'Surah Playlist'}
                </h3>
                <p className="text-xs opacity-65 tabular-nums font-bengali">
                  {bn
                    ? `${toBnDigits(filteredSurahs.length)}টি প্রদর্শিত · মোট উপলব্ধ ${toBnDigits(availableCount)}টি`
                    : `${filteredSurahs.length} shown · ${availableCount} available`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
                  <input
                    type="text"
                    value={surahQuery}
                    onChange={(e) => setSurahQuery(e.target.value)}
                    placeholder={bn ? 'সূরা খুঁজুন...' : 'Search Surah...'}
                    className={`w-full pl-8 pr-3 py-2 text-xs rounded-xl border outline-none ${
                      dark
                        ? 'bg-[#101b17] border-white/12 focus:border-[#d6b36a] text-[#f5f2ea]'
                        : 'bg-white border-black/12 focus:border-[#052e24]'
                    }`}
                  />
                </div>
                {availableCount < 114 && (
                  <button
                    type="button"
                    onClick={() => setOnlyAvailable((v) => !v)}
                    className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium whitespace-nowrap cursor-pointer ${
                      onlyAvailable
                        ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/40'
                        : dark
                        ? 'bg-[#101b17] border-white/12'
                        : 'bg-white border-black/12'
                    }`}
                  >
                    {onlyAvailable
                      ? bn
                        ? 'শুধু উপলব্ধ'
                        : 'Available only'
                      : bn
                      ? 'সব ১১৪'
                      : 'All 114'}
                  </button>
                )}
              </div>
            </div>

            <div
              className={`rounded-2xl border divide-y overflow-hidden ${
                dark
                  ? 'bg-[#101b17] border-white/10 divide-white/8'
                  : 'bg-white border-black/10 divide-black/6'
              }`}
            >
              {filteredSurahs.map((s) => {
                const available = isSurahAvailableForReciter(activeVersion, s.number);
                const isCurrentTrack =
                  playingReciterId === activeVersion.id && playingSurahNumber === s.number;
                const isFavSurah = favoriteSurahNumbers.has(s.number);
                const isOffline = offlineSurahSet.has(s.number);
                const cachedDur = getCachedSurahDuration(activeVersion.id, s.number);
                const dlKey = `${activeVersion.id}:${s.number}`;
                const isDownloading = downloadingKey === dlKey;

                return (
                  <div
                    key={s.number}
                    className={`px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                      !available
                        ? 'opacity-45'
                        : isCurrentTrack
                        ? dark
                          ? 'bg-[#d6b36a]/10'
                          : 'bg-[#052e24]/5'
                        : dark
                        ? 'hover:bg-white/4'
                        : 'hover:bg-[#f8f6f0]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        disabled={!available}
                        onClick={() => {
                          if (isCurrentTrack) onTogglePlay();
                          else onPlaySurah(s, activeVersion);
                        }}
                        aria-label={
                          isCurrentTrack && isPlaying
                            ? bn
                              ? 'বিরতি'
                              : 'Pause'
                            : bn
                            ? `${s.englishName} চালান`
                            : `Play ${s.englishName}`
                        }
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed transition-colors ${
                          isCurrentTrack
                            ? 'bg-[#d6b36a] text-[#052e24]'
                            : dark
                            ? 'bg-white/8 hover:bg-[#d6b36a] hover:text-[#052e24] text-[#f0d99a]'
                            : 'bg-[#052e24]/8 hover:bg-[#052e24] hover:text-[#f0d99a] text-[#052e24]'
                        }`}
                      >
                        {isCurrentTrack && isPlaying ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        )}
                      </button>

                      <span className="w-7 text-xs tabular-nums opacity-60 shrink-0 text-right">
                        {bn ? toBnDigits(s.number) : s.number}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <p className="text-sm font-medium truncate font-bengali">
                            {bn && bnNames[s.number] ? bnNames[s.number] : s.englishName}
                          </p>
                          <span dir="rtl" lang="ar" className="font-arabic text-sm text-[#d6b36a] shrink-0">
                            {s.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] opacity-65 tabular-nums font-bengali">
                          <span>{s.englishName}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {bn
                              ? `${toBnDigits(s.numberOfAyahs)} আয়াত`
                              : `${s.numberOfAyahs} ayahs`}
                          </span>
                          {cachedDur && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{formatDuration(cachedDur)}</span>
                            </>
                          )}
                          {isOffline && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-600 dark:text-emerald-300 font-medium">
                                {bn ? 'অফলাইন' : 'Offline'}
                              </span>
                            </>
                          )}
                          {!available && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{bn ? 'উপলব্ধ নয়' : 'Unavailable'}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {available && (
                      <div className="flex items-center gap-1 shrink-0 relative">
                        <button
                          type="button"
                          onClick={() => onAddToQueue(s, activeVersion)}
                          title={bn ? 'কিউতে যোগ করুন' : 'Add to Queue'}
                          aria-label={bn ? 'কিউতে যোগ করুন' : 'Add to Queue'}
                          className="w-9 h-9 rounded-lg hover:bg-current/8 flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          <ListPlus className="w-4 h-4" />
                        </button>

                        {customPlaylists.length > 0 && (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setPlaylistMenuSurah((prev) => (prev === s.number ? null : s.number))
                              }
                              title={bn ? 'প্লেলিস্টে যোগ করুন' : 'Add to Playlist'}
                              aria-label={bn ? 'প্লেলিস্টে যোগ করুন' : 'Add to Playlist'}
                              className="w-9 h-9 rounded-lg hover:bg-current/8 flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                            {playlistMenuSurah === s.number && (
                              <div
                                className={`absolute right-0 top-full mt-1 w-48 rounded-xl border shadow-xl py-1 z-20 ${
                                  dark
                                    ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                                    : 'bg-white border-black/12 text-[#052e24]'
                                }`}
                              >
                                {customPlaylists.map((pl) => (
                                  <button
                                    key={pl.id}
                                    type="button"
                                    onClick={() => {
                                      onAddToPlaylist(pl.id, s, activeVersion);
                                      setPlaylistMenuSurah(null);
                                    }}
                                    className="w-full text-left px-3 py-2 text-xs hover:bg-[#d6b36a]/15 truncate cursor-pointer font-bengali"
                                  >
                                    {pl.name}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => void handleDownload(s)}
                          disabled={isDownloading}
                          title={
                            isOffline
                              ? bn
                                ? 'অফলাইনে সংরক্ষিত'
                                : 'Saved offline'
                              : bn
                              ? 'অফলাইনে ডাউনলোড করুন'
                              : 'Save offline'
                          }
                          aria-label={bn ? 'অফলাইনে ডাউনলোড করুন' : 'Save offline'}
                          className={`w-9 h-9 rounded-lg hover:bg-current/8 flex items-center justify-center cursor-pointer disabled:opacity-50 ${
                            isOffline ? 'text-emerald-600 dark:text-emerald-300' : 'opacity-70 hover:opacity-100'
                          }`}
                        >
                          {isDownloading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : isOffline ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleFavoriteSurah(s.number)}
                          title={isFavSurah ? (bn ? 'প্রিয় সূরা থেকে সরান' : 'Remove favorite Surah') : (bn ? 'প্রিয় সূরা করুন' : 'Favorite Surah')}
                          aria-label={bn ? 'প্রিয় সূরা' : 'Favorite Surah'}
                          className="w-9 h-9 rounded-lg hover:bg-current/8 flex items-center justify-center cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isFavSurah ? 'fill-[#d6b36a] text-[#d6b36a]' : 'opacity-65'
                            }`}
                          />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredSurahs.length === 0 && (
                <div className="p-8 text-center text-xs opacity-65 font-bengali">
                  {bn ? 'কোনো সূরা পাওয়া যায়নি।' : 'No matching Surahs found.'}
                </div>
              )}
            </div>
          </div>

          {/* Related Reciters */}
          {relatedProfiles.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-base font-semibold font-bengali">
                {bn ? 'সমরূপ কারীগণ' : 'Related Reciters'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {relatedProfiles.map((rel) => (
                  <button
                    key={rel.profileId}
                    type="button"
                    onClick={() => onSelectProfile(rel)}
                    className={`p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                      dark
                        ? 'bg-[#101b17] border-white/10 hover:border-[#d6b36a]/40'
                        : 'bg-white border-black/10 hover:border-[#052e24]/30'
                    }`}
                  >
                    <img
                      src={rel.image}
                      alt={rel.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover object-top shrink-0 bg-[#052e24]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate font-bengali">
                        {bn && rel.nameBn ? rel.nameBn : rel.name}
                      </p>
                      <p className="text-[11px] opacity-65 truncate">
                        {rel.styles[0]} · {rel.riwayahs[0]}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
