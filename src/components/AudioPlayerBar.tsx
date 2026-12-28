import React from 'react';
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Repeat,
  Volume2,
  X,
  ArrowLeftRight,
  Loader2,
  HardDrive,
} from 'lucide-react';
import type { Reciter, SurahSummary, UiLang } from '../types';

interface AudioPlayerBarProps {
  uiLang: UiLang;
  dark: boolean;
  surah: SurahSummary | null;
  activeAyahNumber: number | null;
  totalAyahs: number;
  audioMode: 'ayah' | 'surah';
  onChangeAudioMode: (mode: 'ayah' | 'surah') => void;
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

function formatTime(secs: number): string {
  if (!Number.isFinite(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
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
  const activeReciter = activeSlot === 'primary' ? primaryReciter : secondaryReciter;
  const otherSlot = activeSlot === 'primary' ? 'secondary' : 'primary';
  const otherReciter = activeSlot === 'primary' ? secondaryReciter : primaryReciter;

  return (
    <div
      className={`fixed bottom-16 md:bottom-0 inset-x-0 z-30 border-t backdrop-blur-md transition-colors ${
        dark
          ? 'bg-[#080f0d]/98 border-[#d6b36a]/25 text-[#f5f2ea]'
          : 'bg-[#052e24]/98 border-[#d6b36a]/30 text-[#f5f2ea]'
      } shadow-[0_-8px_32px_rgba(0,0,0,0.45)]`}
    >
      {/* Thin seek bar across top edge */}
      <div className="w-full h-1.5 bg-white/10 relative group cursor-pointer">
        <input
          type="range"
          aria-label="Audio seek bar"
          min={0}
          max={duration > 0 ? duration : 100}
          value={duration > 0 ? Math.min(currentTime, duration) : 0}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <div
          className="h-full bg-[#d6b36a] transition-[width] duration-150"
          style={{ width: duration > 0 ? `${Math.min(100, (currentTime / duration) * 100)}%` : '0%' }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 md:py-2.5 flex flex-col gap-1.5 md:gap-2 md:flex-row md:items-center md:justify-between">
        {/* Active Reciter & Surah */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 md:w-1/3">
          <img
            src={activeReciter.image}
            alt={activeReciter.name}
            referrerPolicy="no-referrer"
            className="w-9 h-9 md:w-11 md:h-11 rounded-full object-cover ring-2 ring-[#d6b36a] shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold truncate text-[#f0d99a]">
                {surah ? `${surah.number}. ${surah.englishName}` : 'Noorul Quran'}
              </p>
              {audioMode === 'ayah' && activeAyahNumber != null && (
                <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#d6b36a]/20 text-[#f0d99a] shrink-0">
                  {uiLang === 'bn' ? `আয়াত ${activeAyahNumber}/${totalAyahs}` : `Ayah ${activeAyahNumber}/${totalAyahs}`}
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
        <div className="flex items-center justify-center gap-2 sm:gap-3 md:w-1/3">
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

          <div className="hidden sm:flex items-center gap-1 text-[11px] tabular-nums text-[#a8b3aa] ml-1">
            <span>{formatTime(currentTime)}</span>
            <span>/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Dual Reciter Switcher + Mode + Speed */}
        <div className="flex items-center justify-between sm:justify-end gap-2 md:w-1/3 flex-wrap">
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
            <span className="max-w-[90px] truncate text-[#f5f2ea]">
              {otherReciter.name.split(' ').slice(0, 2).join(' ')}
            </span>
          </button>

          <div className="flex items-center rounded-full bg-white/10 p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => onChangeAudioMode('ayah')}
              className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
                audioMode === 'ayah' ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#f5f2ea]/80'
              }`}
            >
              {uiLang === 'bn' ? 'আয়াত' : 'Ayah'}
            </button>
            <button
              type="button"
              onClick={() => onChangeAudioMode('surah')}
              className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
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
            className="text-[11px] font-semibold px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-[#f0d99a] cursor-pointer tabular-nums"
          >
            {playbackRate}x
          </button>

          {onOpenOfflineManager && (
            <button
              type="button"
              onClick={onOpenOfflineManager}
              title={uiLang === 'bn' ? 'অফলাইন অডিও সংগ্রহ' : 'Offline Audio Library'}
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-[#f5f2ea] cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5 text-[#d6b36a]" />
              {offlineCount > 0 && <span className="tabular-nums">{offlineCount}</span>}
            </button>
          )}

          <Volume2 className="hidden lg:block w-4 h-4 text-[#a8b3aa]" />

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
