import React, { useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  HardDrive,
  Loader2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import type { Reciter, SurahSummary, UiLang } from '../types';
import { toBnDigits } from '../lib/tafhimData';

type AudioMode = 'ayah' | 'surah';

interface AudioPlayerBarProps {
  uiLang: UiLang;
  dark: boolean;
  surah: SurahSummary | null;
  activeAyahNumber: number | null;
  totalAyahs: number;
  audioMode: AudioMode;
  onChangeAudioMode: (mode: AudioMode) => void;
  primaryReciter: Reciter;
  secondaryReciter: Reciter;
  activeSlot: 'primary' | 'secondary';
  onSwitchSlot: (slot: 'primary' | 'secondary') => void;
  isPlaying: boolean;
  isLoading: boolean;
  errorMsg: string | null;
  currentTime: number;
  duration: number;
  playbackRate: number;
  repeatOne: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onChangeRate: (rate: number) => void;
  onToggleRepeat: () => void;
  onClose: () => void;
  playingFromOffline?: boolean;
  offlineCount?: number;
  onOpenOfflineManager?: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AudioPlayerBar({
  uiLang,
  dark,
  surah,
  activeAyahNumber,
  totalAyahs,
  audioMode,
  onChangeAudioMode,
  primaryReciter,
  secondaryReciter,
  activeSlot,
  onSwitchSlot,
  isPlaying,
  isLoading,
  errorMsg,
  currentTime,
  duration,
  playbackRate,
  repeatOne,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onChangeRate,
  onToggleRepeat,
  onClose,
  playingFromOffline = false,
  offlineCount = 0,
  onOpenOfflineManager,
}: AudioPlayerBarProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const activeReciter = activeSlot === 'primary' ? primaryReciter : secondaryReciter;
  const otherSlot = activeSlot === 'primary' ? 'secondary' : 'primary';
  const otherReciter = activeSlot === 'primary' ? secondaryReciter : primaryReciter;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      role="region"
      aria-label={uiLang === 'bn' ? 'কুরআন অডিও প্লেয়ার' : 'Quran audio player'}
      className={`fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-0 inset-x-0 z-30 border-t backdrop-blur-md transition-colors ${
        dark
          ? 'bg-[#080f0d]/98 border-[#d6b36a]/25 text-[#f5f2ea]'
          : 'bg-[#052e24]/98 border-[#d6b36a]/30 text-[#f5f2ea]'
      } shadow-[0_-8px_32px_rgba(0,0,0,0.45)]`}
    >
      {/* Interactive seek bar across top edge */}
      <div className="w-full h-2 md:h-1.5 bg-white/10 relative cursor-pointer">
        <input
          type="range"
          aria-label={uiLang === 'bn' ? 'অডিও সময় পরিবর্তন' : 'Audio seek bar'}
          min={0}
          max={duration > 0 ? duration : 100}
          value={duration > 0 ? Math.min(currentTime, duration) : 0}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="absolute inset-x-0 -top-2 h-6 w-full opacity-0 cursor-pointer z-10"
        />
        <div
          className="h-full bg-[#d6b36a] transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* MOBILE & PORTRAIT TABLET COMPACT PLAYER (< lg) */}
      <div className="lg:hidden px-3 sm:px-5 md:px-6 py-2 md:py-2.5 flex flex-col gap-2 md:pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileExpanded((v) => !v)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          >
            <img
              src={activeReciter.image}
              alt={activeReciter.name}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover ring-2 ring-[#d6b36a] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="text-sm font-semibold truncate text-[#f0d99a]">
                  {surah ? `${uiLang === 'bn' ? toBnDigits(surah.number) : surah.number}. ${surah.englishName}` : 'Noorul Quran'}
                </p>
                {audioMode === 'ayah' && activeAyahNumber != null && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#d6b36a]/20 text-[#f0d99a] shrink-0 tabular-nums">
                    {uiLang === 'bn' ? `${toBnDigits(activeAyahNumber)}/${toBnDigits(totalAyahs)}` : `${activeAyahNumber}/${totalAyahs}`}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#a8b3aa] min-w-0">
                <span className="truncate">{activeReciter.name}</span>
                {playingFromOffline && (
                  <span className="text-[10px] font-bold px-1.5 rounded bg-emerald-500/25 text-emerald-200 shrink-0 font-bengali">
                    {uiLang === 'bn' ? 'অফলাইন' : 'Offline'}
                  </span>
                )}
              </div>
              {errorMsg && <p className="text-[10px] text-amber-300 truncate">{errorMsg}</p>}
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? (uiLang === 'bn' ? 'বিরতি' : 'Pause') : (uiLang === 'bn' ? 'চালান' : 'Play')}
              className="w-11 h-11 rounded-full bg-[#d6b36a] text-[#052e24] flex items-center justify-center shadow-md cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={audioMode === 'surah' && (!surah || surah.number >= 114)}
              aria-label={uiLang === 'bn' ? 'পরবর্তী' : 'Next'}
              className="w-10 h-10 rounded-full text-[#f5f2ea] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
            >
              <SkipForward className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileExpanded((v) => !v)}
              aria-label={mobileExpanded ? (uiLang === 'bn' ? 'সংকুচিত করুন' : 'Collapse player') : (uiLang === 'bn' ? 'বিস্তারিত প্লেয়ার' : 'Expand player')}
              className="w-10 h-10 rounded-full text-[#f0d99a] hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              {mobileExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Expanded Controls */}
        {mobileExpanded && (
          <div className="pt-2 border-t border-white/10 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] tabular-nums text-[#a8b3aa] px-0.5">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>

            <div className="flex items-center justify-around gap-1">
              <button
                type="button"
                onClick={onToggleRepeat}
                aria-label={uiLang === 'bn' ? 'রিপিট' : 'Repeat'}
                className={`w-11 h-11 rounded-full flex items-center justify-center cursor-pointer ${
                  repeatOne ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#a8b3aa] hover:bg-white/10'
                }`}
              >
                <Repeat className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onPrev}
                disabled={audioMode === 'surah' && (!surah || surah.number <= 1)}
                aria-label={uiLang === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
                className="w-11 h-11 rounded-full text-[#f5f2ea] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const rates = [0.75, 1, 1.25, 1.5];
                  onChangeRate(rates[(rates.indexOf(playbackRate) + 1) % rates.length]);
                }}
                className="min-w-[44px] h-11 px-2.5 rounded-xl bg-white/10 text-xs font-bold text-[#f0d99a] tabular-nums cursor-pointer"
              >
                {playbackRate}x
              </button>
              {onOpenOfflineManager && (
                <button
                  type="button"
                  onClick={onOpenOfflineManager}
                  aria-label={uiLang === 'bn' ? 'অফলাইন অডিও' : 'Offline audio'}
                  className="min-w-[44px] h-11 px-2.5 rounded-xl bg-white/10 inline-flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer"
                >
                  <HardDrive className="w-4 h-4 text-[#d6b36a]" />
                  {offlineCount > 0 && <span className="tabular-nums">{offlineCount}</span>}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={uiLang === 'bn' ? 'প্লেয়ার লুকান' : 'Hide player'}
                className="w-11 h-11 rounded-full text-[#a8b3aa] hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSwitchSlot(otherSlot)}
                className="flex-1 min-h-[42px] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-[#d6b36a]/30 text-xs cursor-pointer min-w-0"
              >
                <img
                  src={otherReciter.image}
                  alt={otherReciter.name}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover shrink-0"
                />
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#d6b36a] shrink-0" />
                <span className="truncate text-[#f5f2ea]">
                  {otherReciter.name.split(' ').slice(0, 2).join(' ')}
                </span>
              </button>

              <div className="flex items-center rounded-xl bg-white/10 p-1 text-xs font-semibold shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeAudioMode('ayah')}
                  className={`min-h-[34px] px-3 rounded-lg transition cursor-pointer ${
                    audioMode === 'ayah' ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#f5f2ea]/80'
                  }`}
                >
                  {uiLang === 'bn' ? 'আয়াত' : 'Ayah'}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAudioMode('surah')}
                  className={`min-h-[34px] px-3 rounded-lg transition cursor-pointer ${
                    audioMode === 'surah' ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#f5f2ea]/80'
                  }`}
                >
                  {uiLang === 'bn' ? 'সূরা' : 'Surah'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* LANDSCAPE TABLET & DESKTOP FULL PLAYER (>= lg) */}
      <div className="hidden lg:flex max-w-[1440px] mx-auto px-5 lg:px-6 xl:px-8 py-3 items-center justify-between gap-3 lg:gap-4 xl:gap-6">
        {/* Active Reciter & Surah */}
        <div className="flex items-center gap-3 min-w-0 w-1/3">
          <img
            src={activeReciter.image}
            alt={activeReciter.name}
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-full object-cover ring-2 ring-[#d6b36a] shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold truncate text-[#f0d99a]">
                {surah ? `${uiLang === 'bn' ? toBnDigits(surah.number) : surah.number}. ${surah.englishName}` : 'Noorul Quran'}
              </p>
              {audioMode === 'ayah' && activeAyahNumber != null && (
                <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#d6b36a]/20 text-[#f0d99a] shrink-0">
                  {uiLang === 'bn' ? `আয়াত ${toBnDigits(activeAyahNumber)}/${toBnDigits(totalAyahs)}` : `Ayah ${activeAyahNumber}/${totalAyahs}`}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-[#a8b3aa] min-w-0">
              <span className="truncate">{activeReciter.name}</span>
              {playingFromOffline && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400/30 shrink-0 font-bengali">
                  {uiLang === 'bn' ? 'অফলাইন' : 'Offline'}
                </span>
              )}
            </div>
            {errorMsg && <p className="text-[11px] text-amber-300 truncate">{errorMsg}</p>}
          </div>
        </div>

        {/* Center transport controls */}
        <div className="flex items-center justify-center gap-3 w-1/3">
          <button
            type="button"
            onClick={onToggleRepeat}
            title={uiLang === 'bn' ? 'রিপিট' : 'Repeat'}
            className={`p-2 rounded-full transition cursor-pointer ${
              repeatOne ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#a8b3aa] hover:bg-white/10'
            }`}
          >
            <Repeat className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={audioMode === 'surah' && (!surah || surah.number <= 1)}
            title={uiLang === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
            className="p-2 rounded-full text-[#f5f2ea] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-11 h-11 rounded-full bg-[#d6b36a] text-[#052e24] hover:bg-[#f0d99a] flex items-center justify-center shadow-lg transition cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={audioMode === 'surah' && (!surah || surah.number >= 114)}
            title={uiLang === 'bn' ? 'পরবর্তী' : 'Next'}
            className="p-2 rounded-full text-[#f5f2ea] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            <SkipForward className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1 text-[11px] tabular-nums text-[#a8b3aa] ml-1">
            <span>{formatTime(currentTime)}</span>
            <span>/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Dual Reciter Switcher + Mode + Speed */}
        <div className="flex items-center justify-end gap-2 w-1/3">
          <button
            type="button"
            onClick={() => onSwitchSlot(otherSlot)}
            title={uiLang === 'bn' ? 'দ্বিতীয় কারীতে পরিবর্তন করুন' : 'Switch Dual Reciter'}
            className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-[#d6b36a]/30 text-xs transition cursor-pointer"
          >
            <img
              src={otherReciter.image}
              alt={otherReciter.name}
              referrerPolicy="no-referrer"
              className="w-5 h-5 rounded-full object-cover"
            />
            <ArrowLeftRight className="w-3 h-3 text-[#d6b36a]" />
            <span className="max-w-[72px] xl:max-w-[100px] truncate text-[#f5f2ea]">
              {otherReciter.name.split(' ').slice(0, 2).join(' ')}
            </span>
          </button>

          <div className="flex items-center rounded-full bg-white/10 p-0.5 text-[11px] font-medium shrink-0">
            <button
              type="button"
              onClick={() => onChangeAudioMode('ayah')}
              className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
                audioMode === 'ayah' ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#f5f2ea]/80'
              }`}
            >
              {uiLang === 'bn' ? 'আয়াত' : 'Ayah'}
            </button>
            <button
              type="button"
              onClick={() => onChangeAudioMode('surah')}
              className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
                audioMode === 'surah' ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#f5f2ea]/80'
              }`}
            >
              {uiLang === 'bn' ? 'সূরা' : 'Surah'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const rates = [0.75, 1, 1.25, 1.5];
              const next = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
              onChangeRate(next);
            }}
            className="text-[11px] font-semibold px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-[#f0d99a] cursor-pointer tabular-nums shrink-0"
          >
            {playbackRate}x
          </button>

          {onOpenOfflineManager && (
            <button
              type="button"
              onClick={onOpenOfflineManager}
              title={uiLang === 'bn' ? 'অফলাইন অডিও সংগ্রহ' : 'Offline Audio Library'}
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-[#f5f2ea] cursor-pointer shrink-0"
            >
              <HardDrive className="w-3.5 h-3.5 text-[#d6b36a]" />
              {offlineCount > 0 && <span className="tabular-nums">{offlineCount}</span>}
            </button>
          )}

          <Volume2 className="hidden xl:block w-4 h-4 text-[#a8b3aa] shrink-0" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Hide player"
            className="p-1.5 rounded-full text-[#a8b3aa] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
