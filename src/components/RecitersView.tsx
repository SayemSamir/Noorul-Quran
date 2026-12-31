import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Heart,
  Play,
  RotateCcw,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { RECITERS } from '../data/reciters';
import {
  filterReciterProfiles,
  getAvailableRiwayahs,
  getAvailableStyles,
  getFeaturedProfiles,
  RECITER_PROFILES,
  type ReciterFilterScope,
  type ReciterProfile,
} from '../lib/reciterProfiles';
import { toBnDigits } from '../lib/tafhimData';
import { ReciterAvatar } from './reciters/ReciterAvatar';
import type { OfflineSurahMeta } from '../lib/offlineAudio';
import type {
  AudioQueueItem,
  CustomAudioPlaylist,
  ListeningHistoryEntry,
  PlaybackCheckpoint,
  Reciter,
  SurahSummary,
  UiLang,
} from '../types';
import { FeaturedRecitersHero } from './reciters/FeaturedRecitersHero';
import { PersonalAudioLibrary } from './reciters/PersonalAudioLibrary';
import { ReciterProfileModal } from './reciters/ReciterProfileModal';

interface RecitersViewProps {
  uiLang: UiLang;
  dark: boolean;
  primaryReciter: Reciter;
  secondaryReciter: Reciter;
  onSelectPrimary: (r: Reciter) => void;
  onSelectSecondary: (r: Reciter) => void;
  onSwapReciters?: () => void;
  onAuditionReciter: (r: Reciter) => void;
  onPlaySurah?: (surah: SurahSummary, reciter: Reciter) => void;
  onPlayAllForReciter?: (reciter: Reciter) => void;
  onTogglePlay?: () => void;
  selectedSurah: SurahSummary | null;
  surahs?: SurahSummary[];
  playingReciterId?: string | null;
  playingSurahNumber?: number | null;
  isPlaying?: boolean;
  favoriteReciterIds?: string[];
  favoriteSurahNumbers?: number[];
  listeningHistory?: ListeningHistoryEntry[];
  customPlaylists?: CustomAudioPlaylist[];
  checkpoint?: PlaybackCheckpoint | null;
  offlineItems?: OfflineSurahMeta[];
  onToggleFavoriteReciter?: (profileId: string) => void;
  onToggleFavoriteSurah?: (surahNumber: number) => void;
  onResumeCheckpoint?: () => void;
  onClearHistory?: () => void;
  onAddToQueue?: (surah: SurahSummary, reciter: Reciter) => void;
  onPlayPlaylist?: (items: AudioQueueItem[]) => void;
  onCreatePlaylist?: (name: string) => void;
  onDeletePlaylist?: (playlistId: string) => void;
  onAddToPlaylist?: (playlistId: string, surah: SurahSummary, reciter: Reciter) => void;
  onRemovePlaylistItem?: (playlistId: string, itemId: string) => void;
  onMovePlaylistItem?: (playlistId: string, fromIdx: number, toIdx: number) => void;
  onDownloadSurahOffline?: (surah: SurahSummary, reciter: Reciter) => Promise<void>;
  onOpenOfflineManager?: () => void;
}

export function RecitersView({
  uiLang,
  dark,
  primaryReciter,
  secondaryReciter,
  onSelectPrimary,
  onSelectSecondary,
  onSwapReciters,
  onAuditionReciter,
  onPlaySurah,
  onPlayAllForReciter,
  onTogglePlay,
  selectedSurah,
  surahs = [],
  playingReciterId = null,
  playingSurahNumber = null,
  isPlaying = false,
  favoriteReciterIds = [],
  favoriteSurahNumbers = [],
  listeningHistory = [],
  customPlaylists = [],
  checkpoint = null,
  offlineItems = [],
  onToggleFavoriteReciter,
  onToggleFavoriteSurah,
  onResumeCheckpoint,
  onClearHistory,
  onAddToQueue,
  onPlayPlaylist,
  onCreatePlaylist,
  onDeletePlaylist,
  onAddToPlaylist,
  onRemovePlaylistItem,
  onMovePlaylistItem,
  onDownloadSurahOffline,
  onOpenOfflineManager,
}: RecitersViewProps) {
  const bn = uiLang === 'bn';
  const [viewMode, setViewMode] = useState<'browse' | 'library'>('browse');
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [styleFilter, setStyleFilter] = useState<string>('all');
  const [riwayahFilter, setRiwayahFilter] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<ReciterFilterScope>('all');
  const [surahFilter, setSurahFilter] = useState<number | null>(null);
  const [selectedVersions, setSelectedVersions] = useState<Record<string, string>>({});
  const [activeProfile, setActiveProfile] = useState<ReciterProfile | null>(null);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const featuredProfiles = useMemo(() => getFeaturedProfiles(), []);
  const styles = useMemo(() => ['all', ...getAvailableStyles()], []);
  const riwayahs = useMemo(() => ['all', ...getAvailableRiwayahs()], []);
  const favProfileSet = useMemo(() => new Set(favoriteReciterIds), [favoriteReciterIds]);
  const favSurahSet = useMemo(() => new Set(favoriteSurahNumbers), [favoriteSurahNumbers]);

  const filtered = useMemo(
    () =>
      filterReciterProfiles(RECITER_PROFILES, {
        query,
        style: styleFilter,
        riwayah: riwayahFilter,
        scope: scopeFilter,
        surahNumber: surahFilter,
        favoriteProfileIds: favProfileSet,
      }),
    [query, styleFilter, riwayahFilter, scopeFilter, surahFilter, favProfileSet]
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return filterReciterProfiles(RECITER_PROFILES, { query: q }).slice(0, 6);
  }, [query]);

  const hasActiveFilters =
    query.trim() !== '' ||
    styleFilter !== 'all' ||
    riwayahFilter !== 'all' ||
    scopeFilter !== 'all' ||
    surahFilter !== null;

  const clearAllFilters = () => {
    setQuery('');
    setStyleFilter('all');
    setRiwayahFilter('all');
    setScopeFilter('all');
    setSurahFilter(null);
  };

  const getActiveCardVersion = (profile: ReciterProfile): Reciter => {
    const chosenId = selectedVersions[profile.profileId];
    if (chosenId) {
      const found = profile.versions.find((v) => v.id === chosenId);
      if (found) return found;
    }
    return profile.defaultVersion;
  };

  const cardClass = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-white border-[#052e24]/10 text-[#052e24]';

  const handlePlayAll = (reciter: Reciter) => {
    if (onPlayAllForReciter) onPlayAllForReciter(reciter);
    else onAuditionReciter(reciter);
  };

  const handlePlaySurah = (surah: SurahSummary, reciter: Reciter) => {
    if (onPlaySurah) onPlaySurah(surah, reciter);
    else onAuditionReciter(reciter);
  };

  const scopeTabs: Array<{ id: ReciterFilterScope; bn: string; en: string }> = [
    { id: 'all', bn: 'সব কারী', en: 'All' },
    { id: 'featured', bn: 'নির্বাচিত', en: 'Featured' },
    { id: 'complete', bn: 'পূর্ণ কুরআন (১১৪)', en: 'Complete (114)' },
    { id: 'ayah_sync', bn: 'আয়াত-সিঙ্ক', en: 'Ayah-Sync' },
    { id: 'favorites', bn: `প্রিয় (${favProfileSet.size})`, en: `Favorites (${favProfileSet.size})` },
  ];

  const cpSurah = checkpoint ? surahs.find((s) => s.number === checkpoint.surahNumber) : null;
  const cpReciter = checkpoint ? RECITERS.find((r) => r.id === checkpoint.reciterId) : null;

  return (
    <div className="space-y-6">
      {/* Phase C: Featured Reciters Hero */}
      <FeaturedRecitersHero
        uiLang={uiLang}
        dark={dark}
        profiles={featuredProfiles}
        favoriteProfileIds={favProfileSet}
        onListenNow={onAuditionReciter}
        onPlayAll={handlePlayAll}
        onOpenProfile={(p) => setActiveProfile(p)}
        onToggleFavorite={(pid) => onToggleFavoriteReciter?.(pid)}
      />

      {/* Continue Listening Strip (compact, only when real checkpoint exists) */}
      {checkpoint && cpSurah && cpReciter && onResumeCheckpoint && viewMode === 'browse' && (
        <div
          className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 ${cardClass}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <ReciterAvatar
              src={cpReciter.image}
              name={cpReciter.name}
              className="w-10 h-10 rounded-full border border-[#d6b36a]/35"
              textClassName="text-xs font-semibold"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#d6b36a] font-bengali">
                {bn ? 'শোনা চালিয়ে যান' : 'Continue Listening'}
              </p>
              <p className="text-sm font-semibold truncate">
                {bn ? toBnDigits(cpSurah.number) : cpSurah.number}. {cpSurah.englishName} ·{' '}
                <span className="font-normal opacity-75">{cpReciter.name}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onResumeCheckpoint}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#052e24] hover:bg-[#0b4635] text-[#f0d99a] border border-[#d6b36a]/35 text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="font-bengali">{bn ? 'চালান' : 'Resume'}</span>
          </button>
        </div>
      )}

      {/* Dual Reciter A / B Comparison Bar */}
      <section aria-label={bn ? 'দ্বৈত কারী তুলনা' : 'Dual Reciter Comparison'} className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-stretch">
        {[
          { label: bn ? 'প্রাথমিক কারী (A)' : 'Primary Reciter (A)', reciter: primaryReciter },
          { label: bn ? 'দ্বিতীয় কারী (B)' : 'Secondary Reciter (B)', reciter: secondaryReciter },
        ].map((slot, idx) => (
          <React.Fragment key={slot.label}>
            {idx === 1 && (
              <button
                type="button"
                onClick={() => onSwapReciters?.()}
                title={bn ? 'কারী A ও B অদলবদল করুন' : 'Swap Reciter A and B'}
                aria-label={bn ? 'কারী A ও B অদলবদল করুন' : 'Swap Reciter A and B'}
                className={`hidden md:flex w-11 rounded-2xl border items-center justify-center cursor-pointer transition-colors ${cardClass} hover:border-[#d6b36a]/60`}
              >
                <ArrowLeftRight className="w-4 h-4 text-[#d6b36a]" />
              </button>
            )}
            <div
              className={`rounded-2xl p-4 border flex items-center justify-between gap-3 ${
                dark
                  ? 'bg-[#0b1f18] border-[#d6b36a]/25 text-[#f5f2ea]'
                  : 'bg-[#052e24] border-[#d6b36a]/30 text-[#f5f2ea]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <ReciterAvatar
                  src={slot.reciter.image}
                  name={slot.reciter.name}
                  className="w-12 h-12 rounded-full ring-1 ring-[#d6b36a]/70"
                  textClassName="text-sm font-semibold"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#f0d99a] font-bengali">
                    {slot.label}
                  </p>
                  <p className="font-semibold truncate text-sm">{slot.reciter.name}</p>
                  <p className="text-[11px] text-[#f5f2ea]/70 truncate">
                    {slot.reciter.style} · {slot.reciter.riwayah || 'Hafs an Asim'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAuditionReciter(slot.reciter)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{selectedSurah ? `#${selectedSurah.number}` : bn ? 'শুনুন' : 'Play'}</span>
              </button>
            </div>
          </React.Fragment>
        ))}
      </section>

      {/* Primary View Switcher: All Reciters vs My Library */}
      <div className="flex items-center justify-between gap-4 border-b border-current/10 pb-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('browse')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'browse'
                ? 'bg-[#052e24] text-[#f0d99a]'
                : dark
                ? 'text-[#f5f2ea]/75 hover:bg-white/8'
                : 'text-[#052e24]/75 hover:bg-black/5'
            }`}
          >
            <span className="font-bengali">
              {bn
                ? `সকল কারী (${toBnDigits(RECITER_PROFILES.length)})`
                : `All Reciters (${RECITER_PROFILES.length})`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('library')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'library'
                ? 'bg-[#052e24] text-[#f0d99a]'
                : dark
                ? 'text-[#f5f2ea]/75 hover:bg-white/8'
                : 'text-[#052e24]/75 hover:bg-black/5'
            }`}
          >
            <span className="font-bengali">
              {bn ? 'আমার অডিও লাইব্রেরি' : 'My Library'}
            </span>
          </button>
        </div>

        <p className="hidden sm:block text-xs opacity-65 tabular-nums font-bengali">
          {bn
            ? `${toBnDigits(RECITER_PROFILES.length)} জন কারী · ${toBnDigits(RECITERS.length)}টি রেকর্ডিং সংস্করণ`
            : `${RECITER_PROFILES.length} reciters · ${RECITERS.length} recording editions`}
        </p>
      </div>

      {viewMode === 'library' ? (
        <PersonalAudioLibrary
          uiLang={uiLang}
          dark={dark}
          surahs={surahs}
          favoriteProfileIds={favProfileSet}
          favoriteSurahNumbers={favSurahSet}
          listeningHistory={listeningHistory}
          customPlaylists={customPlaylists}
          checkpoint={checkpoint}
          offlineItems={offlineItems}
          primaryReciter={primaryReciter}
          onResumeCheckpoint={() => onResumeCheckpoint?.()}
          onOpenProfile={(p) => setActiveProfile(p)}
          onPlaySurah={handlePlaySurah}
          onPlayPlaylist={(items) => onPlayPlaylist?.(items)}
          onToggleFavoriteReciter={(pid) => onToggleFavoriteReciter?.(pid)}
          onToggleFavoriteSurah={(num) => onToggleFavoriteSurah?.(num)}
          onClearHistory={() => onClearHistory?.()}
          onCreatePlaylist={(name) => onCreatePlaylist?.(name)}
          onDeletePlaylist={(id) => onDeletePlaylist?.(id)}
          onRemovePlaylistItem={(plId, itemId) => onRemovePlaylistItem?.(plId, itemId)}
          onMovePlaylistItem={(plId, from, to) => onMovePlaylistItem?.(plId, from, to)}
          onOpenOfflineManager={() => onOpenOfflineManager?.()}
        />
      ) : (
        <>
          {/* Phase C: Smart Search & Multi-Dimension Filters */}
          <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${cardClass}`}>
            {/* Search Row + Suggestions */}
            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
              <div className="relative flex-1 max-w-xl">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    bn
                      ? 'নাম (বাংলা / ইংরেজি / আরবি), শৈলী বা রিওয়াত দিয়ে খুঁজুন...'
                      : 'Search by name (English / Arabic / Bengali), style, or Riwayah...'
                  }
                  className={`w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border outline-none transition-colors font-bengali ${
                    dark
                      ? 'bg-[#080f0d] border-white/15 focus:border-[#d6b36a] text-[#f5f2ea]'
                      : 'bg-[#f8f6f0] border-black/10 focus:border-[#052e24]'
                  }`}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={bn ? 'সার্চ মুছুন' : 'Clear search'}
                    className="w-8 h-8 rounded-lg hover:bg-current/10 flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-4 h-4 opacity-70" />
                  </button>
                )}

                {searchFocused && suggestions.length > 0 && (
                  <div
                    className={`absolute left-0 right-0 top-full mt-1.5 rounded-xl border shadow-xl overflow-hidden z-20 ${
                      dark
                        ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                        : 'bg-white border-black/12 text-[#052e24]'
                    }`}
                  >
                    {suggestions.map((sug) => (
                      <button
                        key={sug.profileId}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setActiveProfile(sug);
                          setSearchFocused(false);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-[#d6b36a]/12 text-left cursor-pointer transition-colors"
                      >
                        <ReciterAvatar
                          src={sug.image}
                          name={sug.name}
                          className="w-8 h-8 rounded-full"
                          textClassName="text-[10px] font-semibold"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate font-bengali">
                            {bn && sug.nameBn ? sug.nameBn : sug.name}
                          </p>
                          <p className="text-[11px] opacity-65 truncate">
                            {sug.styles.join(' / ')} · {sug.riwayahs[0]}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                {surahs.length > 0 && (
                  <select
                    aria-label={bn ? 'সূরা অনুযায়ী ফিল্টার' : 'Filter by available Surah'}
                    value={surahFilter ?? ''}
                    onChange={(e) =>
                      setSurahFilter(e.target.value ? Number(e.target.value) : null)
                    }
                    className={`min-h-[40px] px-3 py-2 text-xs rounded-xl border outline-none cursor-pointer font-bengali ${
                      dark
                        ? 'bg-[#080f0d] border-white/15 text-[#f5f2ea]'
                        : 'bg-[#f8f6f0] border-black/12 text-[#052e24]'
                    }`}
                  >
                    <option value="">{bn ? 'সব সূরা (উপলব্ধতা)' : 'Any Surah'}</option>
                    {surahs.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.englishName}
                      </option>
                    ))}
                  </select>
                )}

                <span className="text-xs opacity-70 tabular-nums whitespace-nowrap font-bengali">
                  {bn
                    ? `${toBnDigits(filtered.length)}টি ফলাফল`
                    : `${filtered.length} ${filtered.length === 1 ? 'reciter' : 'reciters'}`}
                </span>
              </div>
            </div>

            {/* Scope Filter Row */}
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              {scopeTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setScopeFilter(t.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap font-bengali ${
                    scopeFilter === t.id
                      ? 'bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/40'
                      : dark
                      ? 'bg-white/5 hover:bg-white/10 border border-white/8'
                      : 'bg-[#f8f6f0] hover:bg-[#ebe5d8] border border-black/6'
                  }`}
                >
                  {bn ? t.bn : t.en}
                </button>
              ))}
            </div>

            {/* Separate Style & Riwayah Dimensions */}
            <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between pt-2 border-t border-current/8">
              <div className="flex items-center gap-1.5 flex-wrap text-xs">
                <span className="text-[11px] opacity-60 mr-1 font-bengali">
                  {bn ? 'শৈলী:' : 'Style:'}
                </span>
                {styles.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStyleFilter(st)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      styleFilter === st
                        ? 'bg-[#d6b36a] text-[#052e24]'
                        : dark
                        ? 'bg-white/5 hover:bg-white/10 text-[#f5f2ea]/85'
                        : 'bg-[#f8f6f0] hover:bg-[#ebe5d8] text-[#052e24]/85'
                    }`}
                  >
                    {st === 'all' ? (bn ? 'সব' : 'All') : st}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap text-xs">
                <span className="text-[11px] opacity-60 mr-1 font-bengali">
                  {bn ? 'রিওয়াত:' : 'Riwayah:'}
                </span>
                {riwayahs.map((rw) => (
                  <button
                    key={rw}
                    type="button"
                    onClick={() => setRiwayahFilter(rw)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      riwayahFilter === rw
                        ? 'bg-[#d6b36a] text-[#052e24]'
                        : dark
                        ? 'bg-white/5 hover:bg-white/10 text-[#f5f2ea]/85'
                        : 'bg-[#f8f6f0] hover:bg-[#ebe5d8] text-[#052e24]/85'
                    }`}
                  >
                    {rw === 'all' ? (bn ? 'সব' : 'All') : rw}
                  </button>
                ))}
              </div>
            </div>

            {hasActiveFilters && (
              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <div className="flex items-center gap-2 flex-wrap opacity-75 font-bengali">
                  <span>{bn ? 'সক্রিয় ফিল্টার:' : 'Active:'}</span>
                  {styleFilter !== 'all' && <span>{styleFilter}</span>}
                  {riwayahFilter !== 'all' && <span>{riwayahFilter}</span>}
                  {scopeFilter !== 'all' && <span>{scopeFilter.replace('_', ' ')}</span>}
                  {surahFilter !== null && <span>Surah #{surahFilter}</span>}
                  {query.trim() && <span>“{query.trim()}”</span>}
                </div>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-medium text-[#d6b36a] hover:underline cursor-pointer whitespace-nowrap font-bengali"
                >
                  {bn ? 'সব ফিল্টার মুছুন' : 'Clear all'}
                </button>
              </div>
            )}
          </div>

          {/* Unified Qari Profile Cards */}
          {filtered.length === 0 ? (
            <div className={`rounded-2xl border p-12 text-center space-y-3 ${cardClass}`}>
              <p className="text-base font-semibold font-bengali">
                {bn ? 'কোনো কারী পাওয়া যায়নি' : 'No matching reciters found'}
              </p>
              <p className="text-xs opacity-65 font-bengali">
                {bn
                  ? 'অন্য নাম, শৈলী বা রিওয়াত দিয়ে চেষ্টা করুন।'
                  : 'Try adjusting your search query or clearing active filters.'}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-medium cursor-pointer"
              >
                {bn ? 'সব ফিল্টার মুছুন' : 'Reset filters'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5">
              {filtered.map((profile) => {
                const activeVersion = getActiveCardVersion(profile);
                const isPrimary = primaryReciter.id === activeVersion.id;
                const isSecondary = secondaryReciter.id === activeVersion.id;
                const isFav = favProfileSet.has(profile.profileId);
                const imgBroken = !activeVersion.image || failedImages.has(activeVersion.image);

                return (
                  <article
                    key={profile.profileId}
                    className={`rounded-2xl border p-4 h-full flex flex-col justify-between gap-3.5 transition-colors ${cardClass} ${
                      isPrimary || isSecondary
                        ? 'border-[#d6b36a]'
                        : 'hover:border-[#d6b36a]/45'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveProfile(profile)}
                          className="w-16 h-16 aspect-square rounded-2xl overflow-hidden shrink-0 border border-[#d6b36a]/30 bg-[#052e24] cursor-pointer"
                        >
                          {!imgBroken ? (
                            <img
                              src={activeVersion.image}
                              alt={profile.name}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => new Set(prev).add(activeVersion.image))
                              }
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <span className="w-full h-full flex items-center justify-center text-base font-semibold text-[#f0d99a]">
                              {profile.name
                                .split(' ')
                                .slice(0, 2)
                                .map((w) => w[0])
                                .join('')}
                            </span>
                          )}
                        </button>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-start justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => setActiveProfile(profile)}
                              className="text-left cursor-pointer group/name min-w-0"
                            >
                              <h3 className="font-semibold text-sm leading-snug line-clamp-2 group-hover/name:underline font-bengali">
                                {bn && profile.nameBn ? profile.nameBn : profile.name}
                              </h3>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleFavoriteReciter?.(profile.profileId)}
                              aria-label={isFav ? 'Remove favorite' : 'Favorite reciter'}
                              className="w-8 h-8 -mt-1 -mr-1 rounded-lg hover:bg-current/8 flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Heart
                                className={`w-4 h-4 ${
                                  isFav ? 'fill-[#d6b36a] text-[#d6b36a]' : 'opacity-45'
                                }`}
                              />
                            </button>
                          </div>

                          <p
                            dir="rtl"
                            lang="ar"
                            className="font-arabic text-sm text-[#d6b36a] truncate"
                          >
                            {profile.arabicName}
                          </p>

                          {/* Unboxed quiet metadata */}
                          <p className="text-[11px] opacity-70 truncate tabular-nums font-bengali">
                            {activeVersion.style} · {activeVersion.riwayah || 'Hafs an Asim'}
                          </p>
                          <p className="text-[11px] opacity-60 truncate tabular-nums font-bengali">
                            {bn
                              ? `${toBnDigits(activeVersion.availableSurahs?.length ?? activeVersion.totalSurahs ?? 114)}টি সূরা`
                              : `${activeVersion.availableSurahs?.length ?? activeVersion.totalSurahs ?? 114} Surahs`}
                            {activeVersion.supportsAyahAudio
                              ? bn
                                ? ' · আয়াত-সিঙ্ক'
                                : ' · Ayah-sync'
                              : ''}
                          </p>
                        </div>
                      </div>

                      {/* Inline Version Switcher for Multi-Edition Qaris */}
                      {profile.versions.length > 1 && (
                        <div className="flex items-center gap-1 flex-wrap pt-0.5">
                          {profile.versions.map((ver) => {
                            const selected = ver.id === activeVersion.id;
                            const shortLabel =
                              ver.style === 'Murattal' && ver.source === 'qurancom' && ver.id === 'q173'
                                ? 'HQ'
                                : ver.style === 'Murattal' && ver.source === 'alquran'
                                ? 'CDN'
                                : ver.style;
                            return (
                              <button
                                key={ver.id}
                                type="button"
                                onClick={() =>
                                  setSelectedVersions((prev) => ({
                                    ...prev,
                                    [profile.profileId]: ver.id,
                                  }))
                                }
                                className={`px-2 py-1 rounded-md text-[10px] font-medium cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-[#d6b36a]/25 text-[#052e24] dark:text-[#f0d99a] border border-[#d6b36a]/55'
                                    : dark
                                    ? 'bg-white/5 hover:bg-white/10 text-[#f5f2ea]/70'
                                    : 'bg-[#f8f6f0] hover:bg-[#ebe5d8] text-[#052e24]/70'
                                }`}
                              >
                                {shortLabel}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Card Actions */}
                    <div className="flex items-center gap-1.5 pt-2.5 border-t border-current/8">
                      <button
                        type="button"
                        onClick={() => onSelectPrimary(activeVersion)}
                        className={`flex-1 min-h-[38px] px-2 rounded-xl text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                          isPrimary
                            ? 'bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/45'
                            : dark
                            ? 'bg-white/6 hover:bg-white/12'
                            : 'bg-[#f8f6f0] hover:bg-[#ebe5d8]'
                        }`}
                      >
                        {isPrimary && <CheckCircle2 className="w-3 h-3 text-[#d6b36a]" />}
                        <span>A</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectSecondary(activeVersion)}
                        className={`flex-1 min-h-[38px] px-2 rounded-xl text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                          isSecondary
                            ? 'bg-[#d6b36a] text-[#052e24]'
                            : dark
                            ? 'bg-white/6 hover:bg-white/12'
                            : 'bg-[#f8f6f0] hover:bg-[#ebe5d8]'
                        }`}
                      >
                        {isSecondary && <CheckCircle2 className="w-3 h-3" />}
                        <span>B</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveProfile(profile)}
                        aria-label={bn ? `${profile.name} প্রোফাইল দেখুন` : `View ${profile.name} profile`}
                        title={bn ? 'প্রোফাইল' : 'Profile'}
                        className={`w-10 h-[38px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          dark
                            ? 'border-white/10 bg-white/5 hover:bg-white/12'
                            : 'border-black/8 bg-[#f8f6f0] hover:bg-[#ebe5d8]'
                        }`}
                      >
                        <UserRound className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onAuditionReciter(activeVersion)}
                        aria-label={bn ? `${profile.name} তিলাওয়াত শুনুন` : `Listen to ${profile.name}`}
                        title={bn ? 'শুনুন' : 'Listen'}
                        className="w-10 h-[38px] rounded-xl bg-[#052e24] text-[#f0d99a] hover:bg-[#0b4635] border border-[#d6b36a]/30 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Full Qari Profile & Complete Surah Playlist Modal */}
      <ReciterProfileModal
        open={Boolean(activeProfile)}
        profile={activeProfile}
        uiLang={uiLang}
        dark={dark}
        surahs={surahs}
        primaryReciterId={primaryReciter.id}
        secondaryReciterId={secondaryReciter.id}
        playingReciterId={playingReciterId}
        playingSurahNumber={playingSurahNumber}
        isPlaying={isPlaying}
        favoriteProfileIds={favProfileSet}
        favoriteSurahNumbers={favSurahSet}
        offlineItems={offlineItems}
        customPlaylists={customPlaylists}
        onClose={() => setActiveProfile(null)}
        onSelectProfile={(p) => setActiveProfile(p)}
        onPlaySurah={handlePlaySurah}
        onTogglePlay={() => onTogglePlay?.()}
        onPlayAll={handlePlayAll}
        onToggleFavoriteReciter={(pid) => onToggleFavoriteReciter?.(pid)}
        onToggleFavoriteSurah={(num) => onToggleFavoriteSurah?.(num)}
        onSelectPrimary={onSelectPrimary}
        onSelectSecondary={onSelectSecondary}
        onAddToQueue={(s, r) => onAddToQueue?.(s, r)}
        onAddToPlaylist={(plId, s, r) => onAddToPlaylist?.(plId, s, r)}
        onDownloadSurahOffline={
          onDownloadSurahOffline ?? (async () => {})
        }
      />
    </div>
  );
}
