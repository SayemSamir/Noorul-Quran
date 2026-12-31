import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  HardDrive,
  ListMusic,
  Loader2,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { RECITERS } from '../data/reciters';
import { hasReciterWordSyncForMode } from '../lib/wordTimingSync';
import { createAyahRepeatRange } from '../lib/abLoop';
import { toBnDigits } from '../lib/tafhimData';
import { useDialogA11y } from '../lib/useDialogA11y';
import { ReciterAvatar } from './reciters/ReciterAvatar';
import type {
  AudioQueueItem,
  AudioRepeatMode,
  AyahRepeatRange,
  Reciter,
  SurahSummary,
  UiLang,
} from '../types';

type AudioMode = 'ayah' | 'surah';

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const SLEEP_PRESETS_MIN = [0, 15, 30, 45, 60, 90];

interface AudioPlayerBarProps {
  uiLang: UiLang;
  dark: boolean;
  surah: SurahSummary | null;
  surahs?: SurahSummary[];
  activeAyahNumber: number | null;
  totalAyahs: number;
  audioMode: AudioMode;
  onChangeAudioMode: (mode: AudioMode) => void;
  primaryReciter: Reciter;
  secondaryReciter: Reciter;
  activeSlot: 'primary' | 'secondary';
  onSwitchSlot: (slot: 'primary' | 'secondary') => void;
  onSelectReciter?: (reciter: Reciter) => void;
  wordSyncSupported?: boolean;
  wordSyncActive?: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  errorMsg: string | null;
  currentTime: number;
  duration: number;
  playbackRate: number;
  repeatOne: boolean;
  repeatMode?: AudioRepeatMode;
  onCycleRepeatMode?: () => void;
  volume?: number;
  isMuted?: boolean;
  onChangeVolume?: (v: number) => void;
  onToggleMute?: () => void;
  sleepTimerEndsAt?: number | null;
  onSetSleepTimer?: (minutes: number) => void;
  queue?: AudioQueueItem[];
  queueIndex?: number;
  onPlayQueueItem?: (item: AudioQueueItem, index: number) => void;
  onRemoveQueueItem?: (index: number) => void;
  onMoveQueueItem?: (fromIdx: number, toIdx: number) => void;
  onClearQueue?: () => void;
  ayahRepeatRange?: AyahRepeatRange | null;
  onSetAyahRepeatRange?: (range: AyahRepeatRange | null) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onPrevAyah?: () => void;
  onNextAyah?: () => void;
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
  surahs = [],
  activeAyahNumber,
  totalAyahs,
  audioMode,
  onChangeAudioMode,
  primaryReciter,
  secondaryReciter,
  activeSlot,
  onSwitchSlot,
  onSelectReciter,
  wordSyncSupported = false,
  wordSyncActive = false,
  isPlaying,
  isLoading,
  errorMsg,
  currentTime,
  duration,
  playbackRate,
  repeatOne,
  repeatMode,
  onCycleRepeatMode,
  volume = 1,
  isMuted = false,
  onChangeVolume,
  onToggleMute,
  sleepTimerEndsAt = null,
  onSetSleepTimer,
  queue = [],
  queueIndex = -1,
  onPlayQueueItem,
  onRemoveQueueItem,
  onMoveQueueItem,
  onClearQueue,
  ayahRepeatRange = null,
  onSetAyahRepeatRange,
  onTogglePlay,
  onPrev,
  onNext,
  onPrevAyah,
  onNextAyah,
  onSeek,
  onChangeRate,
  onToggleRepeat,
  onClose,
  playingFromOffline = false,
  offlineCount = 0,
  onOpenOfflineManager,
}: AudioPlayerBarProps) {
  const bn = uiLang === 'bn';
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
  const [abMenuOpen, setAbMenuOpen] = useState(false);
  const [reciterMenuOpen, setReciterMenuOpen] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [abStartInput, setAbStartInput] = useState<number>(activeAyahNumber ?? 1);
  const [abEndInput, setAbEndInput] = useState<number>(Math.min(totalAyahs || 7, (activeAyahNumber ?? 1) + 2));
  const [abLoopsInput, setAbLoopsInput] = useState<number>(3);
  const [sleepRemainingMin, setSleepRemainingMin] = useState<number>(0);
  const queuePanelRef = useRef<HTMLDivElement | null>(null);
  const sleepPanelRef = useRef<HTMLDivElement | null>(null);
  const abPanelRef = useRef<HTMLDivElement | null>(null);
  const reciterPanelRef = useRef<HTMLDivElement | null>(null);
  const speedPanelRef = useRef<HTMLDivElement | null>(null);

  const closeQueue = useCallback(() => setQueueOpen(false), []);
  const closeSleep = useCallback(() => setSleepMenuOpen(false), []);
  const closeAb = useCallback(() => setAbMenuOpen(false), []);
  const closeReciterMenu = useCallback(() => setReciterMenuOpen(false), []);
  const closeSpeedMenu = useCallback(() => setSpeedMenuOpen(false), []);

  useDialogA11y(queueOpen, queuePanelRef, closeQueue);
  useDialogA11y(sleepMenuOpen, sleepPanelRef, closeSleep);
  useDialogA11y(abMenuOpen && audioMode === 'ayah' && Boolean(surah), abPanelRef, closeAb);
  useDialogA11y(reciterMenuOpen, reciterPanelRef, closeReciterMenu);
  useDialogA11y(speedMenuOpen, speedPanelRef, closeSpeedMenu);

  const wordSyncReciters = RECITERS.filter((r) => hasReciterWordSyncForMode(r, audioMode));

  useEffect(() => {
    if (!surah || totalAyahs <= 0) return;
    if (ayahRepeatRange && ayahRepeatRange.surahNumber === surah.number) {
      setAbStartInput(ayahRepeatRange.startAyah);
      setAbEndInput(ayahRepeatRange.endAyah);
      setAbLoopsInput(ayahRepeatRange.maxLoops);
    } else {
      const start = Math.min(totalAyahs, Math.max(1, activeAyahNumber ?? 1));
      setAbStartInput(start);
      setAbEndInput(Math.min(totalAyahs, start + 2));
      setAbLoopsInput(3);
    }
  }, [surah?.number, totalAyahs, ayahRepeatRange?.surahNumber, ayahRepeatRange?.startAyah, ayahRepeatRange?.endAyah, ayahRepeatRange?.maxLoops]);

  useEffect(() => {
    if (!sleepTimerEndsAt) {
      setSleepRemainingMin(0);
      return;
    }
    const tick = () => {
      const remMs = sleepTimerEndsAt - Date.now();
      setSleepRemainingMin(remMs > 0 ? Math.ceil(remMs / 60_000) : 0);
    };
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, [sleepTimerEndsAt]);

  const effectiveRepeat: AudioRepeatMode = repeatMode ?? (repeatOne ? 'ayah' : 'none');
  const activeReciter = activeSlot === 'primary' ? primaryReciter : secondaryReciter;
  const otherSlot = activeSlot === 'primary' ? 'secondary' : 'primary';
  const otherReciter = activeSlot === 'primary' ? secondaryReciter : primaryReciter;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const handleRepeatClick = () => {
    if (onCycleRepeatMode) onCycleRepeatMode();
    else onToggleRepeat();
  };

  const toggleSpeedMenu = () => {
    setQueueOpen(false);
    setSleepMenuOpen(false);
    setAbMenuOpen(false);
    setReciterMenuOpen(false);
    setSpeedMenuOpen((v) => !v);
  };

  const repeatLabel =
    effectiveRepeat === 'ayah'
      ? bn
        ? 'আয়াত পুনরাবৃত্তি'
        : 'Repeat Ayah'
      : effectiveRepeat === 'surah'
      ? bn
        ? 'সূরা পুনরাবৃত্তি'
        : 'Repeat Surah'
      : effectiveRepeat === 'playlist'
      ? bn
        ? 'প্লেলিস্ট রিপিট'
        : 'Repeat Playlist'
      : bn
      ? 'রিপিট বন্ধ'
      : 'Repeat Off';

  const openAbConfigurator = () => {
    if (!surah || totalAyahs <= 0) return;
    setQueueOpen(false);
    setSleepMenuOpen(false);
    setSpeedMenuOpen(false);
    setReciterMenuOpen(false);
    if (ayahRepeatRange && ayahRepeatRange.surahNumber === surah.number) {
      setAbStartInput(ayahRepeatRange.startAyah);
      setAbEndInput(ayahRepeatRange.endAyah);
      setAbLoopsInput(ayahRepeatRange.maxLoops);
    } else {
      const start = Math.min(totalAyahs, Math.max(1, activeAyahNumber ?? 1));
      setAbStartInput(start);
      setAbEndInput(Math.min(totalAyahs, start + 2));
      setAbLoopsInput(3);
    }
    setAbMenuOpen((v) => !v);
  };

  const applyAbRange = () => {
    if (!onSetAyahRepeatRange || !surah || totalAyahs <= 0) return;
    const nextRange = createAyahRepeatRange(
      surah.number,
      abStartInput,
      abEndInput,
      abLoopsInput,
      totalAyahs
    );
    if (!nextRange) return;
    onSetAyahRepeatRange(nextRange);
    setAbMenuOpen(false);
  };

  return (
    <div
      role="region"
      aria-label={bn ? 'কুরআন অডিও প্লেয়ার' : 'Quran audio player'}
      className={`fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-0 inset-x-0 z-30 border-t backdrop-blur-md transition-colors ${
        dark
          ? 'bg-[#080f0d]/98 border-[#d6b36a]/25 text-[#f5f2ea]'
          : 'bg-[#052e24]/98 border-[#d6b36a]/30 text-[#f5f2ea]'
      } shadow-[0_-8px_32px_rgba(0,0,0,0.45)]`}
    >
      {/* Quick Qari Switcher Popover (Word-Sync Reciters) */}
      {reciterMenuOpen && onSelectReciter && (
        <div
          ref={reciterPanelRef}
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'কারী নির্বাচন করুন' : 'Select Qari'}
          className={`absolute left-3 sm:left-6 bottom-full mb-2 w-[min(360px,calc(100vw-1.5rem))] max-h-[58vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden z-40 ${
            dark
              ? 'bg-[#101b17] border-[#d6b36a]/35 text-[#f5f2ea]'
              : 'bg-[#052e24] border-[#d6b36a]/40 text-[#f5f2ea]'
          }`}
        >
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#f0d99a] font-bengali">
                {bn ? 'শব্দ-সিঙ্ক কারী নির্বাচন' : 'Word-Sync Qaris'}
              </p>
              <p className="text-[11px] text-[#a8b3aa] font-bengali">
                {bn
                  ? 'যাচাইকৃত শব্দ-ভিত্তিক টাইমস্ট্যাম্পসহ কারী'
                  : 'Qaris with verified word-level audio timings'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReciterMenuOpen(false)}
              aria-label={bn ? 'বন্ধ করুন' : 'Close'}
              className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-white/8 p-1.5 space-y-0.5">
            {wordSyncReciters.map((r) => {
              const selected = r.id === activeReciter.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onSelectReciter(r);
                    setReciterMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-left transition cursor-pointer ${
                    selected
                      ? 'bg-[#d6b36a] text-[#052e24]'
                      : 'hover:bg-white/10 text-[#f5f2ea]'
                  }`}
                >
                  <ReciterAvatar
                    src={r.image}
                    name={r.name}
                    className="w-9 h-9 rounded-full shrink-0"
                    textClassName="text-xs font-semibold"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate font-bengali">
                      {bn ? r.nameBn || r.name : r.name}
                    </p>
                    <p className={`text-[11px] truncate ${selected ? 'text-[#052e24]/80' : 'text-[#a8b3aa]'}`}>
                      {r.style} · {r.riwayah || 'Hafs'}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                      selected
                        ? 'bg-[#052e24] text-[#f0d99a]'
                        : 'bg-emerald-500/20 text-emerald-200'
                    }`}
                  >
                    {bn ? 'সিঙ্ক' : 'Sync'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Queue Drawer Popover */}
      {queueOpen && (
        <div
          ref={queuePanelRef}
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'প্লে কিউ' : 'Play Queue'}
          className={`absolute right-3 sm:right-6 bottom-full mb-2 w-[min(360px,calc(100vw-1.5rem))] max-h-[55vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden z-40 ${
            dark
              ? 'bg-[#101b17] border-[#d6b36a]/35 text-[#f5f2ea]'
              : 'bg-[#052e24] border-[#d6b36a]/40 text-[#f5f2ea]'
          }`}
        >
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold font-bengali">
              {bn ? `প্লে কিউ (${toBnDigits(queue.length)})` : `Play Queue (${queue.length})`}
            </p>
            <div className="flex items-center gap-2">
              {queue.length > 0 && onClearQueue && (
                <button
                  type="button"
                  onClick={onClearQueue}
                  className="text-[11px] text-[#f0d99a] hover:underline cursor-pointer font-bengali"
                >
                  {bn ? 'মুছুন' : 'Clear'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setQueueOpen(false)}
                aria-label={bn ? 'বন্ধ করুন' : 'Close queue'}
                className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/8">
            {queue.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#a8b3aa] font-bengali">
                {bn
                  ? 'কিউ খালি। কারী প্রোফাইল থেকে সূরা যোগ করুন।'
                  : 'Queue is empty. Add Surahs from any reciter profile.'}
              </p>
            ) : (
              queue.map((item, idx) => {
                const s = surahs.find((x) => x.number === item.surahNumber);
                const r = RECITERS.find((x) => x.id === item.reciterId);
                const active = idx === queueIndex;
                return (
                  <div
                    key={item.id}
                    className={`px-3.5 py-2.5 flex items-center gap-2.5 text-xs ${
                      active ? 'bg-[#d6b36a]/15' : 'hover:bg-white/5'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onPlayQueueItem?.(item, idx)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className={`font-medium truncate ${active ? 'text-[#f0d99a]' : ''}`}>
                        {s ? `${s.number}. ${s.englishName}` : `Surah ${item.surahNumber}`}
                      </p>
                      <p className="text-[11px] text-[#a8b3aa] truncate">
                        {r?.name ?? item.reciterId}
                      </p>
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveQueueItem?.(idx, idx - 1)}
                        aria-label={bn ? 'উপরে নিন' : 'Move up'}
                        className="w-7 h-7 rounded hover:bg-white/10 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === queue.length - 1}
                        onClick={() => onMoveQueueItem?.(idx, idx + 1)}
                        aria-label={bn ? 'নিচে নিন' : 'Move down'}
                        className="w-7 h-7 rounded hover:bg-white/10 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveQueueItem?.(idx)}
                        aria-label={bn ? 'কিউ থেকে মুছুন' : 'Remove from queue'}
                        className="w-7 h-7 rounded hover:bg-red-500/20 text-[#a8b3aa] hover:text-red-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Sleep Timer Popover */}
      {sleepMenuOpen && onSetSleepTimer && (
        <div
          ref={sleepPanelRef}
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'স্লিপ টাইমার' : 'Sleep Timer'}
          className={`absolute right-3 sm:right-24 lg:left-1/2 lg:-translate-x-1/2 bottom-full mb-2 w-48 rounded-2xl border shadow-2xl p-2 z-40 ${
            dark
              ? 'bg-[#101b17] border-[#d6b36a]/35 text-[#f5f2ea]'
              : 'bg-[#052e24] border-[#d6b36a]/40 text-[#f5f2ea]'
          }`}
        >
          <p className="px-2.5 py-1 text-[11px] font-medium text-[#f0d99a] font-bengali">
            {bn ? 'স্লিপ টাইমার' : 'Sleep Timer'}
          </p>
          <div className="space-y-0.5">
            {SLEEP_PRESETS_MIN.map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => {
                  onSetSleepTimer(min);
                  setSleepMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg text-xs hover:bg-white/10 cursor-pointer tabular-nums font-bengali"
              >
                {min === 0
                  ? bn
                    ? 'টাইমার বন্ধ'
                    : 'Off'
                  : bn
                  ? `${toBnDigits(min)} মিনিট`
                  : `${min} minutes`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* A-B Ayah Repeat Range Configurator Popover */}
      {abMenuOpen && audioMode === 'ayah' && onSetAyahRepeatRange && surah && (
        <div
          ref={abPanelRef}
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'A-B আয়াত রিপিট সেটিংস' : 'A-B Ayah Repeat Settings'}
          className={`absolute right-3 sm:right-16 bottom-full mb-2 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border shadow-2xl p-3.5 space-y-3 z-40 font-bengali ${
            dark
              ? 'bg-[#101b17] border-[#d6b36a]/35 text-[#f5f2ea]'
              : 'bg-[#052e24] border-[#d6b36a]/40 text-[#f5f2ea]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#f0d99a]">
              {bn ? 'A–B আয়াত পুনরাবৃত্তি' : 'A–B Ayah Repeat Loop'}
            </p>
            <button
              type="button"
              aria-label={bn ? 'বন্ধ করুন' : 'Close'}
              onClick={() => setAbMenuOpen(false)}
              className="w-6 h-6 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[11px] text-[#f0d99a]/85 block">
                {bn ? 'শুরুর আয়াত (A)' : 'Start Ayah (A)'}
              </span>
              <input
                type="number"
                min={1}
                max={totalAyahs || 286}
                value={abStartInput}
                onChange={(e) => {
                  const v = Math.max(1, Math.min(totalAyahs || 286, Number(e.target.value) || 1));
                  setAbStartInput(v);
                  if (abEndInput < v) setAbEndInput(v);
                }}
                className="w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-center text-white outline-none focus:border-[#d6b36a] tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[#f0d99a]/85 block">
                {bn ? 'শেষের আয়াত (B)' : 'End Ayah (B)'}
              </span>
              <input
                type="number"
                min={abStartInput}
                max={totalAyahs || 286}
                value={abEndInput}
                onChange={(e) => {
                  const v = Math.max(abStartInput, Math.min(totalAyahs || 286, Number(e.target.value) || abStartInput));
                  setAbEndInput(v);
                }}
                className="w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-center text-white outline-none focus:border-[#d6b36a] tabular-nums"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] text-[#f0d99a]/85 block">
              {bn ? 'কতবার পুনরাবৃত্তি' : 'Repeat Count'}
            </span>
            <div className="grid grid-cols-4 gap-1.5 text-xs">
              {[
                { val: 3, label: bn ? '৩×' : '3×' },
                { val: 5, label: bn ? '৫×' : '5×' },
                { val: 10, label: bn ? '১০×' : '10×' },
                { val: 0, label: bn ? '∞ অসীম' : '∞ Loop' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setAbLoopsInput(opt.val)}
                  className={`py-1.5 rounded-xl font-bold cursor-pointer transition ${
                    abLoopsInput === opt.val
                      ? 'bg-[#d6b36a] text-[#052e24]'
                      : 'bg-white/10 text-[#f5f2ea] hover:bg-white/15'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            {ayahRepeatRange && (
              <button
                type="button"
                onClick={() => {
                  onSetAyahRepeatRange(null);
                  setAbMenuOpen(false);
                }}
                className="px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 text-xs font-bold cursor-pointer"
              >
                {bn ? 'বন্ধ করুন' : 'Stop A–B'}
              </button>
            )}
            <button
              type="button"
              onClick={applyAbRange}
              className="flex-1 py-2 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-xs font-bold cursor-pointer"
            >
              {ayahRepeatRange
                ? bn
                  ? 'আপডেট করুন'
                  : 'Update Loop'
                : bn
                ? 'লুপ চালু করুন'
                : 'Start A–B Loop'}
            </button>
          </div>
        </div>
      )}

      {/* Playback Speed Selector Popover */}
      {speedMenuOpen && (
        <div
          ref={speedPanelRef}
          role="dialog"
          aria-modal="false"
          aria-label={bn ? 'প্লেব্যাক গতি' : 'Playback Speed'}
          className="fixed bottom-[132px] lg:bottom-[86px] right-4 lg:right-24 z-50 w-64 rounded-2xl border border-[#d6b36a]/40 bg-[#0d1f18] shadow-2xl p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#f0d99a] font-bengali">
              {bn ? 'তিলাওয়াতের গতি (Speed)' : 'Recitation Speed'}
            </p>
            <button
              type="button"
              onClick={() => setSpeedMenuOpen(false)}
              aria-label={bn ? 'বন্ধ' : 'Close'}
              className="p-1 rounded-full hover:bg-white/10 text-[#a8b3aa] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-xs">
            {PLAYBACK_RATES.map((rate) => {
              const active = Math.abs(playbackRate - rate) < 0.01;
              return (
                <button
                  key={rate}
                  type="button"
                  onClick={() => {
                    onChangeRate(rate);
                    setSpeedMenuOpen(false);
                  }}
                  className={`py-2 rounded-xl font-bold tabular-nums cursor-pointer transition ${
                    active
                      ? 'bg-[#d6b36a] text-[#052e24]'
                      : 'bg-white/10 text-[#f5f2ea] hover:bg-white/15'
                  }`}
                >
                  {rate}×
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive seek bar across top edge */}
      <div className="w-full h-2 md:h-1.5 bg-white/10 relative cursor-pointer">
        <input
          type="range"
          aria-label={bn ? 'অডিও সময় পরিবর্তন' : 'Audio seek bar'}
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
            <ReciterAvatar
              src={activeReciter.image}
              name={activeReciter.name}
              className="w-10 h-10 rounded-full ring-1 ring-[#d6b36a]"
              textClassName="text-xs font-semibold"
              loading="eager"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="text-sm font-semibold truncate text-[#f0d99a]">
                  {surah
                    ? `${bn ? toBnDigits(surah.number) : surah.number}. ${surah.englishName}`
                    : 'Noorul Quran'}
                </p>
                {activeAyahNumber != null && (
                  <span className="text-[11px] font-medium text-[#f0d99a]/85 shrink-0 tabular-nums">
                    {bn
                      ? `· ${toBnDigits(activeAyahNumber)}/${toBnDigits(totalAyahs)}`
                      : `· ${activeAyahNumber}/${totalAyahs}`}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#a8b3aa] min-w-0">
                <span className="truncate">{bn ? activeReciter.nameBn || activeReciter.name : activeReciter.name}</span>
                {wordSyncActive ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#f0d99a] shrink-0 font-bengali">
                    · <Sparkles className="w-2.5 h-2.5" /> {bn ? 'শব্দ সিঙ্ক' : 'Word Sync'}
                  </span>
                ) : !wordSyncSupported ? (
                  <span className="text-[10px] text-[#a8b3aa]/85 shrink-0 font-bengali">
                    · {bn ? 'শুধু অডিও' : 'No timings'}
                  </span>
                ) : null}
                {playingFromOffline && (
                  <span className="text-[10px] font-semibold text-emerald-300 shrink-0 font-bengali">
                    · {bn ? 'অফলাইন' : 'Offline'}
                  </span>
                )}
                {sleepRemainingMin > 0 && (
                  <span className="text-[10px] text-[#f0d99a] shrink-0 tabular-nums">
                    · {sleepRemainingMin}m
                  </span>
                )}
              </div>
              {errorMsg && (
                <div className="flex items-center gap-2 min-w-0">
                  <p className="text-[10px] text-amber-300 truncate">{errorMsg}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePlay();
                    }}
                    className="text-[10px] font-bold text-[#f0d99a] underline shrink-0 cursor-pointer"
                  >
                    {bn ? 'আবার চেষ্টা' : 'Retry'}
                  </button>
                </div>
              )}
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onPrevAyah ?? onPrev}
              aria-label={bn ? 'আগের আয়াত' : 'Previous Ayah'}
              title={bn ? 'আগের আয়াত' : 'Previous Ayah'}
              className="w-10 h-11 rounded-full text-[#f5f2ea] hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? (bn ? 'বিরতি' : 'Pause') : bn ? 'চালান' : 'Play'}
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
              onClick={onNextAyah ?? onNext}
              aria-label={bn ? 'পরের আয়াত' : 'Next Ayah'}
              title={bn ? 'পরের আয়াত' : 'Next Ayah'}
              className="w-10 h-11 rounded-full text-[#f5f2ea] hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileExpanded((v) => !v)}
              aria-label={
                mobileExpanded
                  ? bn
                    ? 'সংকুচিত করুন'
                    : 'Collapse player'
                  : bn
                  ? 'বিস্তারিত প্লেয়ার'
                  : 'Expand player'
              }
              className="w-10 h-11 rounded-full text-[#f0d99a] hover:bg-white/10 flex items-center justify-center cursor-pointer"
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
              {ayahRepeatRange && (
                <span className="text-[#f0d99a] tabular-nums">
                  A-B {ayahRepeatRange.startAyah}–{ayahRepeatRange.endAyah} ({ayahRepeatRange.completedLoops}/{ayahRepeatRange.maxLoops === 0 ? '∞' : ayahRepeatRange.maxLoops})
                </span>
              )}
              <span>{formatTime(duration)}</span>
            </div>

            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={handleRepeatClick}
                aria-label={repeatLabel}
                title={repeatLabel}
                className={`min-w-[44px] h-10 px-2 rounded-full flex items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer ${
                  effectiveRepeat !== 'none'
                    ? 'bg-[#d6b36a] text-[#052e24]'
                    : 'text-[#a8b3aa] hover:bg-white/10'
                }`}
              >
                {effectiveRepeat === 'ayah' ? (
                  <>
                    <Repeat1 className="w-4 h-4" />
                    <span className="font-bengali">{bn ? 'আ' : 'A'}</span>
                  </>
                ) : effectiveRepeat === 'surah' ? (
                  <>
                    <Repeat className="w-4 h-4" />
                    <span className="font-bengali">{bn ? 'সূ' : 'S'}</span>
                  </>
                ) : (
                  <Repeat className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onPrev}
                aria-label={bn ? 'আগের সূরা' : 'Previous Track'}
                title={bn ? 'আগের সূরা' : 'Previous Track'}
                className="w-10 h-10 rounded-full text-[#f5f2ea] hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label={bn ? 'পরের সূরা' : 'Next Track'}
                title={bn ? 'পরের সূরা' : 'Next Track'}
                className="w-10 h-10 rounded-full text-[#f5f2ea] hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleSpeedMenu}
                aria-expanded={speedMenuOpen}
                aria-label={bn ? 'প্লেব্যাক গতি' : 'Playback speed'}
                className={`min-w-[44px] h-10 px-2.5 rounded-xl text-xs font-semibold tabular-nums cursor-pointer ${
                  speedMenuOpen
                    ? 'bg-[#d6b36a] text-[#052e24]'
                    : 'bg-white/10 text-[#f0d99a]'
                }`}
              >
                {playbackRate}x
              </button>
              {onSetSleepTimer && (
                <button
                  type="button"
                  onClick={() => {
                    setQueueOpen(false);
                    setSleepMenuOpen((v) => !v);
                  }}
                  aria-label={bn ? 'স্লিপ টাইমার' : 'Sleep timer'}
                  aria-expanded={sleepMenuOpen}
                  className={`min-w-[40px] h-10 px-2 rounded-xl flex items-center justify-center gap-1 text-xs cursor-pointer ${
                    sleepRemainingMin > 0
                      ? 'bg-[#d6b36a] text-[#052e24]'
                      : 'bg-white/10 text-[#f5f2ea]'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  {sleepRemainingMin > 0 && <span className="tabular-nums">{sleepRemainingMin}</span>}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSleepMenuOpen(false);
                  setAbMenuOpen(false);
                  setQueueOpen((v) => !v);
                }}
                aria-label={bn ? 'প্লে কিউ' : 'Queue'}
                aria-expanded={queueOpen}
                className={`min-w-[40px] h-10 px-2 rounded-xl flex items-center justify-center gap-1 text-xs cursor-pointer ${
                  queueOpen ? 'bg-[#d6b36a] text-[#052e24]' : 'bg-white/10 text-[#f5f2ea]'
                }`}
              >
                <ListMusic className="w-4 h-4" />
                {queue.length > 0 && <span className="tabular-nums">{queue.length}</span>}
              </button>
              {onOpenOfflineManager && (
                <button
                  type="button"
                  onClick={onOpenOfflineManager}
                  aria-label={bn ? 'অফলাইন অডিও' : 'Offline audio'}
                  className="min-w-[40px] h-10 px-2 rounded-xl bg-white/10 inline-flex items-center justify-center gap-1 text-xs cursor-pointer"
                >
                  <HardDrive className="w-4 h-4 text-[#d6b36a]" />
                  {offlineCount > 0 && <span className="tabular-nums">{offlineCount}</span>}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={bn ? 'প্লেয়ার লুকান' : 'Hide player'}
                className="w-10 h-10 rounded-full text-[#a8b3aa] hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              {onSelectReciter ? (
                <button
                  type="button"
                  onClick={() => {
                    setQueueOpen(false);
                    setSleepMenuOpen(false);
                    setAbMenuOpen(false);
                    setReciterMenuOpen((v) => !v);
                  }}
                  className="flex-1 min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 border border-[#d6b36a]/30 text-xs cursor-pointer min-w-0"
                >
                  <ReciterAvatar
                    src={activeReciter.image}
                    name={activeReciter.name}
                    className="w-5 h-5 rounded-full"
                    textClassName="text-[8px] font-semibold"
                  />
                  <span className="truncate text-[#f5f2ea] font-bengali">
                    {bn ? 'কারী পরিবর্তন' : 'Qari'}
                  </span>
                  <ChevronUp className="w-3.5 h-3.5 text-[#d6b36a] shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSwitchSlot(otherSlot)}
                  className="flex-1 min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-[#d6b36a]/30 text-xs cursor-pointer min-w-0"
                >
                  <ReciterAvatar
                    src={otherReciter.image}
                    name={otherReciter.name}
                    className="w-5 h-5 rounded-full"
                    textClassName="text-[8px] font-semibold"
                  />
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#d6b36a] shrink-0" />
                  <span className="truncate text-[#f5f2ea]">
                    {otherReciter.name.split(' ').slice(0, 2).join(' ')}
                  </span>
                </button>
              )}

              {audioMode === 'ayah' && onSetAyahRepeatRange && (
                <button
                  type="button"
                  onClick={openAbConfigurator}
                  aria-expanded={abMenuOpen}
                  className={`min-h-[40px] px-2.5 rounded-xl text-xs font-medium cursor-pointer shrink-0 ${
                    ayahRepeatRange || abMenuOpen
                      ? 'bg-[#d6b36a] text-[#052e24]'
                      : 'bg-white/10 text-[#f5f2ea]/85'
                  }`}
                >
                  A-B
                </button>
              )}

              <div className="flex items-center rounded-xl bg-white/10 p-1 text-xs font-medium shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeAudioMode('ayah')}
                  className={`min-h-[32px] px-2.5 rounded-lg transition cursor-pointer ${
                    audioMode === 'ayah' ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#f5f2ea]/80'
                  }`}
                >
                  {bn ? 'আয়াত' : 'Ayah'}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAudioMode('surah')}
                  className={`min-h-[32px] px-2.5 rounded-lg transition cursor-pointer ${
                    audioMode === 'surah' ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#f5f2ea]/80'
                  }`}
                >
                  {bn ? 'সূরা' : 'Surah'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* LANDSCAPE TABLET & DESKTOP FULL PLAYER (>= lg) */}
      <div className="hidden lg:flex max-w-[1440px] mx-auto px-5 lg:px-6 xl:px-8 py-3 items-center justify-between gap-3 xl:gap-5">
        {/* Active Reciter & Surah */}
        <div className="flex items-center gap-3 min-w-0 w-[30%]">
          <button
            type="button"
            onClick={() => {
              if (!onSelectReciter) return;
              setQueueOpen(false);
              setSleepMenuOpen(false);
              setAbMenuOpen(false);
              setSpeedMenuOpen(false);
              setReciterMenuOpen((v) => !v);
            }}
            title={bn ? 'কারী পরিবর্তন করুন' : 'Change Reciter'}
            className="shrink-0 rounded-full cursor-pointer hover:ring-2 hover:ring-[#f0d99a] transition"
          >
            <ReciterAvatar
              src={activeReciter.image}
              name={activeReciter.name}
              className="w-11 h-11 rounded-full ring-1 ring-[#d6b36a]"
              textClassName="text-xs font-semibold"
              loading="eager"
            />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold truncate text-[#f0d99a]">
                {surah
                  ? `${bn ? toBnDigits(surah.number) : surah.number}. ${surah.englishName}`
                  : 'Noorul Quran'}
              </p>
              {activeAyahNumber != null && (
                <span className="text-[11px] font-medium text-[#f0d99a]/85 shrink-0 tabular-nums">
                  {bn
                    ? `· ${toBnDigits(activeAyahNumber)}/${toBnDigits(totalAyahs)}`
                    : `· ${activeAyahNumber}/${totalAyahs}`}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#a8b3aa] min-w-0">
              {onSelectReciter ? (
                <button
                  type="button"
                  onClick={() => {
                    setQueueOpen(false);
                    setSleepMenuOpen(false);
                    setAbMenuOpen(false);
                    setSpeedMenuOpen(false);
                    setReciterMenuOpen((v) => !v);
                  }}
                  title={bn ? 'কারী পরিবর্তন করুন' : 'Change Reciter'}
                  className="inline-flex items-center gap-1 truncate font-bengali hover:text-[#f0d99a] transition cursor-pointer min-w-0"
                >
                  <span className="truncate">
                    {bn ? activeReciter.nameBn || activeReciter.name : activeReciter.name}
                  </span>
                  <ChevronUp className={`w-3 h-3 shrink-0 transition-transform ${reciterMenuOpen ? 'rotate-180 text-[#f0d99a]' : ''}`} />
                </button>
              ) : (
                <span className="truncate font-bengali">
                  {bn ? activeReciter.nameBn || activeReciter.name : activeReciter.name}
                </span>
              )}
              {wordSyncActive ? (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#f0d99a] shrink-0 font-bengali">
                  · <Sparkles className="w-3 h-3" /> {bn ? 'শব্দ সিঙ্ক' : 'Word Sync'}
                </span>
              ) : !wordSyncSupported ? (
                <span className="text-[10px] text-[#a8b3aa]/85 shrink-0 font-bengali">
                  · {bn ? 'শুধু অডিও' : 'No word timings'}
                </span>
              ) : null}
              {playingFromOffline && (
                <span className="text-[11px] font-medium text-emerald-300 shrink-0 font-bengali">
                  · {bn ? 'অফলাইন' : 'Offline'}
                </span>
              )}
              {ayahRepeatRange && (
                <span className="text-[11px] text-[#f0d99a] shrink-0 tabular-nums">
                  · A-B {ayahRepeatRange.startAyah}–{ayahRepeatRange.endAyah} ({ayahRepeatRange.completedLoops}/{ayahRepeatRange.maxLoops === 0 ? '∞' : ayahRepeatRange.maxLoops})
                </span>
              )}
            </div>
            {errorMsg && (
              <div className="flex items-center gap-2 min-w-0">
                <p className="text-[11px] text-amber-300 truncate">{errorMsg}</p>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="text-[11px] font-bold text-[#f0d99a] underline shrink-0 cursor-pointer"
                >
                  {bn ? 'আবার চেষ্টা' : 'Retry'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Center transport controls */}
        <div className="flex items-center justify-center gap-1.5 xl:gap-2.5 w-[32%]">
          <button
            type="button"
            onClick={handleRepeatClick}
            title={repeatLabel}
            aria-label={repeatLabel}
            className={`h-9 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-bold transition cursor-pointer ${
              effectiveRepeat !== 'none'
                ? 'bg-[#d6b36a] text-[#052e24]'
                : 'text-[#a8b3aa] hover:bg-white/10'
            }`}
          >
            {effectiveRepeat === 'ayah' ? (
              <>
                <Repeat1 className="w-4 h-4" />
                <span className="font-bengali">{bn ? 'আয়াত' : 'Ayah'}</span>
              </>
            ) : effectiveRepeat === 'surah' ? (
              <>
                <Repeat className="w-4 h-4" />
                <span className="font-bengali">{bn ? 'সূরা' : 'Surah'}</span>
              </>
            ) : (
              <Repeat className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onPrev}
            title={bn ? 'পূর্ববর্তী সূরা / কিউ' : 'Previous Surah / Queue'}
            aria-label={bn ? 'পূর্ববর্তী সূরা' : 'Previous Track'}
            className="w-8 h-9 rounded-full text-[#a8b3aa] hover:text-[#f5f2ea] hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {onPrevAyah && (
            <button
              type="button"
              onClick={onPrevAyah}
              title={bn ? 'পূর্ববর্তী আয়াত' : 'Previous Ayah'}
              aria-label={bn ? 'পূর্ববর্তী আয়াত' : 'Previous Ayah'}
              className="w-9 h-9 rounded-full text-[#f5f2ea] hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? (bn ? 'বিরতি' : 'Pause') : bn ? 'চালান' : 'Play'}
            className="w-11 h-11 rounded-full bg-[#d6b36a] text-[#052e24] hover:bg-[#f0d99a] flex items-center justify-center shadow-lg transition cursor-pointer shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          {onNextAyah && (
            <button
              type="button"
              onClick={onNextAyah}
              title={bn ? 'পরবর্তী আয়াত' : 'Next Ayah'}
              aria-label={bn ? 'পরবর্তী আয়াত' : 'Next Ayah'}
              className="w-9 h-9 rounded-full text-[#f5f2ea] hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          <button
            type="button"
            onClick={onNext}
            title={bn ? 'পরবর্তী সূরা / কিউ' : 'Next Surah / Queue'}
            aria-label={bn ? 'পরবর্তী সূরা' : 'Next Track'}
            className="w-8 h-9 rounded-full text-[#a8b3aa] hover:text-[#f5f2ea] hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {onSetSleepTimer && (
            <button
              type="button"
              onClick={() => {
                setQueueOpen(false);
                setAbMenuOpen(false);
                setReciterMenuOpen(false);
                setSleepMenuOpen((v) => !v);
              }}
              title={bn ? 'স্লিপ টাইমার' : 'Sleep Timer'}
              aria-label={bn ? 'স্লিপ টাইমার' : 'Sleep Timer'}
              aria-expanded={sleepMenuOpen}
              className={`h-9 px-2 rounded-full flex items-center justify-center gap-1 transition cursor-pointer ${
                sleepRemainingMin > 0
                  ? 'bg-[#d6b36a]/20 text-[#f0d99a]'
                  : 'text-[#a8b3aa] hover:bg-white/10'
              }`}
            >
              <Moon className="w-4 h-4" />
              {sleepRemainingMin > 0 && (
                <span className="text-[11px] tabular-nums">{sleepRemainingMin}m</span>
              )}
            </button>
          )}

          <div className="flex items-center gap-1 text-[11px] tabular-nums text-[#a8b3aa] ml-1 whitespace-nowrap">
            <span>{formatTime(currentTime)}</span>
            <span>/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Dual Reciter Switcher + Mode + Speed + Queue + Volume + Offline */}
        <div className="flex items-center justify-end gap-1.5 xl:gap-2 w-[38%]">
          <button
            type="button"
            onClick={() => onSwitchSlot(otherSlot)}
            title={bn ? 'দ্বিতীয় কারীতে পরিবর্তন করুন' : 'Switch Dual Reciter'}
            className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-[#d6b36a]/30 text-xs transition cursor-pointer shrink-0"
          >
            <ReciterAvatar
              src={otherReciter.image}
              name={otherReciter.name}
              className="w-5 h-5 rounded-full"
              textClassName="text-[8px] font-semibold"
            />
            <ArrowLeftRight className="w-3 h-3 text-[#d6b36a]" />
            <span className="max-w-[70px] xl:max-w-[90px] truncate text-[#f5f2ea]">
              {otherReciter.name.split(' ').slice(0, 2).join(' ')}
            </span>
          </button>

          <div className="flex items-center rounded-full bg-white/10 p-0.5 text-[11px] font-medium shrink-0">
            <button
              type="button"
              onClick={() => onChangeAudioMode('ayah')}
              className={`px-2 py-1 rounded-full transition cursor-pointer ${
                audioMode === 'ayah' ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#f5f2ea]/80'
              }`}
            >
              {bn ? 'আয়াত' : 'Ayah'}
            </button>
            <button
              type="button"
              onClick={() => onChangeAudioMode('surah')}
              className={`px-2 py-1 rounded-full transition cursor-pointer ${
                audioMode === 'surah' ? 'bg-[#d6b36a] text-[#052e24]' : 'text-[#f5f2ea]/80'
              }`}
            >
              {bn ? 'সূরা' : 'Surah'}
            </button>
          </div>

          {audioMode === 'ayah' && onSetAyahRepeatRange && (
            <button
              type="button"
              onClick={openAbConfigurator}
              aria-expanded={abMenuOpen}
              title={bn ? 'A-B আয়াত রিপিট সেটিংস' : 'Configure A-B Ayah Repeat'}
              className={`text-[11px] font-medium px-2 py-1 rounded cursor-pointer shrink-0 ${
                ayahRepeatRange || abMenuOpen
                  ? 'bg-[#d6b36a] text-[#052e24]'
                  : 'bg-white/10 hover:bg-white/15 text-[#f5f2ea]'
              }`}
            >
              A-B
            </button>
          )}

          <button
            type="button"
            onClick={toggleSpeedMenu}
            aria-expanded={speedMenuOpen}
            title={bn ? 'প্লেব্যাক গতি নির্বাচন' : 'Select playback speed'}
            className={`text-[11px] font-semibold px-2 py-1 rounded cursor-pointer tabular-nums shrink-0 transition ${
              speedMenuOpen
                ? 'bg-[#d6b36a] text-[#052e24]'
                : 'bg-white/10 hover:bg-white/15 text-[#f0d99a]'
            }`}
          >
            {playbackRate}x
          </button>

          <button
            type="button"
            onClick={() => {
              setSleepMenuOpen(false);
              setAbMenuOpen(false);
              setQueueOpen((v) => !v);
            }}
            title={bn ? 'প্লে কিউ' : 'Queue'}
            aria-label={bn ? 'প্লে কিউ' : 'Queue'}
            aria-expanded={queueOpen}
            className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded cursor-pointer shrink-0 ${
              queueOpen ? 'bg-[#d6b36a] text-[#052e24]' : 'bg-white/10 hover:bg-white/15 text-[#f5f2ea]'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            {queue.length > 0 && <span className="tabular-nums">{queue.length}</span>}
          </button>

          {onOpenOfflineManager && (
            <button
              type="button"
              onClick={onOpenOfflineManager}
              title={bn ? 'অফলাইন অডিও সংগ্রহ' : 'Offline Audio Library'}
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-[#f5f2ea] cursor-pointer shrink-0"
            >
              <HardDrive className="w-3.5 h-3.5 text-[#d6b36a]" />
              {offlineCount > 0 && <span className="tabular-nums">{offlineCount}</span>}
            </button>
          )}

          {onToggleMute && (
            <div className="hidden xl:flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={
                  isMuted
                    ? bn
                      ? 'শব্দ চালু করুন'
                      : 'Unmute'
                    : bn
                    ? 'শব্দ বন্ধ করুন'
                    : 'Mute'
                }
                className="p-1.5 rounded-full text-[#a8b3aa] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-amber-300" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              {onChangeVolume && (
                <input
                  type="range"
                  aria-label={bn ? 'ভলিউম' : 'Volume'}
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => onChangeVolume(Number(e.target.value))}
                  className="w-16 accent-[#d6b36a] cursor-pointer"
                />
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label={bn ? 'প্লেয়ার লুকান' : 'Hide player'}
            className="p-1.5 rounded-full text-[#a8b3aa] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
