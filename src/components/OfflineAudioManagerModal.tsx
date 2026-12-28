import React, { useEffect } from 'react';
import { HardDrive, Play, Trash2, X } from 'lucide-react';
import { formatAudioSize, type OfflineSurahMeta } from '../lib/offlineAudio';
import type { UiLang } from '../types';

interface OfflineAudioManagerModalProps {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
  dark: boolean;
  items: OfflineSurahMeta[];
  onPlayOffline: (item: OfflineSurahMeta) => void;
  onDeleteOffline: (item: OfflineSurahMeta) => void;
}

export function OfflineAudioManagerModal({
  open,
  onClose,
  uiLang,
  dark,
  items,
  onPlayOffline,
  onDeleteOffline,
}: OfflineAudioManagerModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  const bn = uiLang === 'bn';
  const totalBytes = items.reduce((sum, x) => sum + x.totalSizeBytes, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <button
        type="button"
        aria-label={bn ? 'বন্ধ করুন' : 'Close offline audio manager'}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
      />
      <div
        className={`relative z-10 w-full sm:max-w-lg max-h-[86dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden ${
          dark
            ? 'bg-[#080f0d] border-[#d6b36a]/25 text-[#f5f2ea]'
            : 'bg-[#ffffff] border-black/10 text-[#052e24]'
        }`}
      >
        <div className="bg-[#080f0d] text-[#f0d99a] px-5 py-3.5 flex items-center justify-between gap-2 shrink-0 border-b border-[#d6b36a]/25">
          <div className="flex items-center gap-2 min-w-0">
            <HardDrive className="w-4 h-4 shrink-0" />
            <h3 className="font-bold text-sm sm:text-base font-bengali truncate">
              {bn ? 'অফলাইন অডিও সংগ্রহ' : 'Offline Audio Library'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-current/10 flex items-center justify-between text-xs font-bengali">
          <span className="opacity-75">
            {bn
              ? `${items.length}টি সূরা সংরক্ষিত`
              : `${items.length} surah(s) saved`}
          </span>
          <span className="font-bold tabular-nums">
            {bn ? `মোট: ${formatAudioSize(totalBytes)}` : `Total: ${formatAudioSize(totalBytes)}`}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {items.length === 0 ? (
            <div className="py-10 text-center space-y-2 opacity-70 font-bengali text-sm">
              <p>
                {bn
                  ? 'এখনও কোনো সূরার অডিও অফলাইনে সংরক্ষিত নেই।'
                  : 'No audio saved offline yet.'}
              </p>
              <p className="text-xs">
                {bn
                  ? 'যেকোনো সূরা খুলে "অফলাইনে সেভ" বাটনে ক্লিক করে ডাউনলোড করুন।'
                  : 'Open any surah and tap "Save Offline" to download its audio.'}
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                  dark ? 'bg-white/5 border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">
                    {item.surahNumber}. {item.surahName}
                  </p>
                  <p className="text-[11px] opacity-70 truncate font-bengali">
                    {item.reciterName} ·{' '}
                    {item.mode === 'surah'
                      ? bn
                        ? 'পূর্ণ সূরা'
                        : 'Full Surah'
                      : bn
                      ? `${item.itemCount} আয়াত`
                      : `${item.itemCount} ayahs`}{' '}
                    · {formatAudioSize(item.totalSizeBytes)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onPlayOffline(item);
                      onClose();
                    }}
                    title={bn ? 'অফলাইনে চালান' : 'Play Offline'}
                    className="p-2 rounded-lg bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] cursor-pointer transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteOffline(item)}
                    title={bn ? 'মুছে ফেলুন' : 'Delete'}
                    className="p-2 rounded-lg hover:bg-red-500/15 text-red-500 cursor-pointer transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div
          className={`shrink-0 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t ${
            dark ? 'bg-[#101b17] border-[#d6b36a]/20' : 'bg-[#f8f6f0] border-black/8'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-sm font-bold cursor-pointer transition"
          >
            <X className="w-4 h-4" />
            <span className="font-bengali">{bn ? 'বন্ধ করুন' : 'Close'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
