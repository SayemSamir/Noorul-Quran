import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Loader2,
  Volume2,
  X,
  BookOpen,
} from 'lucide-react';
import { WBW_LANGUAGE_NAMES, type WbwLang, type WbwWord } from '../lib/wordByWordApi';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { UiLang } from '../types';

interface WordDetailModalProps {
  uiLang: UiLang;
  wbwLang?: WbwLang;
  dark: boolean;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  words: WbwWord[];
  selectedIndex: number;
  arabicFontStack: string;
  banglaFontStack: string;
  onSelectIndex: (idx: number) => void;
  onClose: () => void;
}

function formatRootSpaced(root: string): string {
  return Array.from(root).join(' · ');
}

export function WordDetailModal({
  uiLang,
  wbwLang = 'bn',
  dark,
  surahNumber,
  surahName,
  ayahNumber,
  words,
  selectedIndex,
  arabicFontStack,
  banglaFontStack,
  onSelectIndex,
  onClose,
}: WordDetailModalProps) {
  const bn = uiLang === 'bn';
  const word = words[selectedIndex];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [audioErr, setAudioErr] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialogPanelRef = useRef<HTMLDivElement | null>(null);

  useDialogA11y(Boolean(word), dialogPanelRef, onClose);

  const playWordAudio = async (url: string | null) => {
    if (!url || !audioRef.current) return;
    window.dispatchEvent(new CustomEvent('noorul-pause-global-audio'));
    setAudioErr(false);
    setLoadingAudio(true);
    try {
      const el = audioRef.current;
      el.pause();
      el.currentTime = 0;
      el.src = url;
      await el.play();
      setPlayingAudio(true);
    } catch (err) {
      // Switching quickly between words aborts the prior play() promise; ignore AbortError
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setPlayingAudio(false);
      setAudioErr(true);
    } finally {
      setLoadingAudio(false);
    }
  };

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && selectedIndex > 0) onSelectIndex(selectedIndex - 1);
      if (e.key === 'ArrowLeft' && selectedIndex < words.length - 1) onSelectIndex(selectedIndex + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSelectIndex, selectedIndex, words.length]);

  useEffect(() => {
    setAudioErr(false);
    setPlayingAudio(false);
    if (word?.audioUrl) {
      void playWordAudio(word.audioUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word?.audioUrl, selectedIndex]);

  if (!word) return null;

  const showExtraLang = wbwLang !== 'bn' && wbwLang !== 'en';
  const extraLangMeta = WBW_LANGUAGE_NAMES[wbwLang];

  const handleCopy = () => {
    const parts = [
      `${word.arabic} (${surahName} ${surahNumber}:${ayahNumber})`,
      word.transliteration ? `${bn ? 'উচ্চারণ' : 'Transliteration'}: ${word.transliteration}` : '',
      bn && word.meaningBn ? `বাংলা অর্থ: ${word.meaningBn}` : '',
      word.meaningEn ? `English: ${word.meaningEn}` : '',
      showExtraLang && word.meaningLocalized
        ? `${bn ? extraLangMeta.bn : extraLangMeta.en}: ${word.meaningLocalized}`
        : '',
      word.root ? `${bn ? 'মূল শব্দ' : 'Root Word'}: ${word.root}` : '',
    ].filter(Boolean);
    navigator.clipboard?.writeText(parts.join('\n')).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <button
        type="button"
        aria-label={bn ? 'বন্ধ করুন' : 'Close word detail'}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
      />
      <audio
        ref={audioRef}
        onEnded={() => setPlayingAudio(false)}
        onPause={() => setPlayingAudio(false)}
        onError={() => {
          setPlayingAudio(false);
          setLoadingAudio(false);
          setAudioErr(true);
        }}
      />

      <div
        ref={dialogPanelRef}
        className={`relative z-10 w-full sm:max-w-md max-h-[86dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden ${
          dark
            ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
            : 'bg-[#ffffff] border-[#052e24]/15 text-[#052e24]'
        }`}
      >
        {/* Pinned Top Bar (always visible on mobile & desktop) */}
        <div className="shrink-0 bg-[#101b17] text-[#f0d99a] px-4 sm:px-5 pt-2.5 pb-3 border-b border-[#d6b36a]/25">
          <div className="sm:hidden w-10 h-1 rounded-full bg-white/30 mx-auto mb-2" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span className="text-xs sm:text-sm font-bold truncate font-bengali">
                {surahName} · {surahNumber}:{ayahNumber} ({bn ? `শব্দ ${word.position}` : `Word ${word.position}`})
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                title={bn ? 'কপি করুন' : 'Copy'}
                aria-label={bn ? 'কপি করুন' : 'Copy'}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 cursor-pointer transition"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/25 text-white border border-white/20 cursor-pointer transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* Arabic word & audio playback */}
          <div
            className={`rounded-2xl border py-4 px-4 text-center space-y-2.5 ${
              dark
                ? 'bg-[#080f0d] border-[#d6b36a]/20'
                : 'bg-[#f8f6f0] border-[#052e24]/10'
            }`}
          >
            <p
              dir="rtl"
              lang="ar"
              style={{
                fontFamily: arabicFontStack,
                letterSpacing: 0,
                fontSynthesis: 'none',
                fontSynthesisWeight: 'none',
                fontSynthesisStyle: 'none',
                fontVariantLigatures: 'normal',
                fontFeatureSettings:
                  '"kern" 1, "liga" 1, "clig" 1, "calt" 1, "rlig" 1, "mark" 1, "mkmk" 1, "curs" 1',
                textRendering: 'optimizeLegibility',
              }}
              className={`font-arabic inline-block text-4xl sm:text-5xl leading-[1.85] font-normal px-2 ${
                dark ? 'text-[#f0d99a]' : 'text-[#0b4635]'
              }`}
            >
              {word.arabic}
            </p>

            {word.transliteration && (
              <p className="text-sm sm:text-base italic opacity-80 font-medium">
                {word.transliteration}
              </p>
            )}

            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                disabled={!word.audioUrl}
                onClick={() => void playWordAudio(word.audioUrl)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#d6b36a] hover:bg-[#f0d99a] text-[#0b4635] font-bold text-xs sm:text-sm shadow transition cursor-pointer disabled:opacity-40"
              >
                {loadingAudio ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Volume2 className={`w-4 h-4 ${playingAudio ? 'animate-pulse' : ''}`} />
                )}
                <span className="font-bengali">
                  {loadingAudio
                    ? bn
                      ? 'লোড হচ্ছে...'
                      : 'Loading...'
                    : playingAudio
                    ? bn
                      ? 'চলছে...'
                      : 'Playing...'
                    : bn
                    ? 'উচ্চারণ শুনুন'
                    : 'Play Audio'}
                </span>
              </button>
            </div>
            {audioErr && (
              <p className="text-[11px] text-amber-600 dark:text-amber-300 font-bengali">
                {bn ? 'শব্দের অডিও লোড করা যায়নি — ইন্টারনেট সংযোগ পরীক্ষা করুন।' : 'Word audio unavailable offline.'}
              </p>
            )}
          </div>

          {/* Meanings grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {showExtraLang && (
              <div
                className={`sm:col-span-2 rounded-xl border p-3.5 ${
                  dark ? 'bg-[#d6b36a]/10 border-[#d6b36a]/30' : 'bg-[#eef6f2] border-[#052e24]/20'
                }`}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider opacity-70 font-bengali">
                  {bn ? `${extraLangMeta.bn} অর্থ` : `${extraLangMeta.en} Meaning`}
                </p>
                <p
                  dir={wbwLang === 'ur' ? 'rtl' : 'ltr'}
                  lang={wbwLang}
                  className="text-base sm:text-lg font-semibold mt-1 leading-snug"
                >
                  {word.meaningLocalized ? (
                    word.meaningLocalized
                  ) : (
                    <span className="text-xs sm:text-sm font-medium opacity-60 font-bengali">
                      {bn ? 'তথ্য উপলব্ধ নেই' : 'Unavailable'}
                    </span>
                  )}
                </p>
              </div>
            )}

            <div
              className={`rounded-xl border p-3.5 ${
                dark ? 'bg-white/5 border-white/10' : 'bg-[#f8f5ec] border-[#052e24]/10'
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-60 font-bengali">
                {bn ? 'বাংলা অর্থ' : 'Bangla Meaning'}
              </p>
              <p
                style={{ fontFamily: banglaFontStack }}
                className="text-base sm:text-lg font-semibold mt-1 leading-snug"
              >
                {word.meaningBn ? (
                  word.meaningBn
                ) : (
                  <span className="text-xs sm:text-sm font-medium opacity-60">
                    {bn ? 'যাচাইকৃত তথ্য উপলব্ধ নেই' : 'Unavailable'}
                  </span>
                )}
              </p>
            </div>

            <div
              className={`rounded-xl border p-3.5 ${
                dark ? 'bg-white/5 border-white/10' : 'bg-[#f8f5ec] border-[#052e24]/10'
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-60 font-bengali">
                {bn ? 'ইংরেজি অর্থ' : 'English Meaning'}
              </p>
              <p className="text-base sm:text-lg font-semibold mt-1 leading-snug">
                {word.meaningEn ? (
                  word.meaningEn
                ) : (
                  <span className="text-xs sm:text-sm font-medium opacity-60 font-bengali">
                    {bn ? 'তথ্য উপলব্ধ নেই' : 'Unavailable'}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Root Word & Morphology details */}
          <div
            className={`rounded-xl border p-4 space-y-2.5 ${
              dark ? 'bg-[#081d14] border-[#d6b36a]/20' : 'bg-[#eef4f0] border-[#052e24]/10'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold opacity-75 font-bengali">
                {bn ? 'মূল শব্দ (Root Word)' : 'Root Word'}
              </span>
              {word.root ? (
                <span
                  dir="rtl"
                  lang="ar"
                  style={{
                    fontFamily: arabicFontStack,
                    fontSynthesis: 'none',
                    fontSynthesisWeight: 'none',
                    fontFeatureSettings:
                      '"kern" 1, "liga" 1, "clig" 1, "calt" 1, "rlig" 1, "mark" 1, "mkmk" 1, "curs" 1',
                  }}
                  className="font-arabic text-xl leading-[1.6] font-normal text-[#0b4635] dark:text-[#f0d99a]"
                >
                  {formatRootSpaced(word.root)}
                </span>
              ) : word.pos ? (
                <span className="text-xs opacity-65 font-bengali">
                  {bn ? 'অব্যয় / মূল নেই' : 'Particle / No root'}
                </span>
              ) : (
                <span className="text-xs opacity-65 font-bengali">
                  {bn ? 'তথ্য উপলব্ধ নেই (অফলাইন)' : 'Unavailable offline'}
                </span>
              )}
            </div>

            {word.lemma && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-current/10">
                <span className="text-xs font-semibold opacity-75 font-bengali">
                  {bn ? 'মূল রূপ (Lemma)' : 'Lemma'}
                </span>
                <span
                  dir="rtl"
                  lang="ar"
                  style={{
                    fontFamily: arabicFontStack,
                    fontSynthesis: 'none',
                    fontSynthesisWeight: 'none',
                    fontFeatureSettings:
                      '"kern" 1, "liga" 1, "clig" 1, "calt" 1, "rlig" 1, "mark" 1, "mkmk" 1, "curs" 1',
                  }}
                  className="font-arabic text-lg leading-[1.6] font-normal"
                >
                  {word.lemma}
                </span>
              </div>
            )}

            {word.pos && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-current/10">
                <span className="text-xs font-semibold opacity-75 font-bengali">
                  {bn ? 'পদ (Grammar)' : 'Part of Speech'}
                </span>
                <span className="text-xs font-bold font-bengali">{word.pos}</span>
              </div>
            )}
          </div>

        </div>

        {/* Pinned Footer: Prev / Close / Next always reachable by thumb on mobile */}
        <div
          className={`shrink-0 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t flex items-center gap-2 ${
            dark
              ? 'bg-[#081d14] border-[#d6b36a]/20'
              : 'bg-[#f8f6f0] border-[#052e24]/10'
          }`}
        >
          <button
            type="button"
            disabled={selectedIndex <= 0}
            onClick={() => onSelectIndex(selectedIndex - 1)}
            className={`flex-1 inline-flex items-center justify-center gap-1 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer disabled:opacity-35 ${
              dark ? 'border-white/15 hover:bg-white/10' : 'bg-white border-[#052e24]/15 hover:bg-[#ede8dc]'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="font-bengali">{bn ? 'আগের' : 'Prev'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#101b17] hover:bg-[#17251f] text-[#f0d99a] border border-[#d6b36a]/30 text-xs font-bold shadow cursor-pointer transition"
          >
            <X className="w-4 h-4" />
            <span className="font-bengali">{bn ? 'বন্ধ করুন' : 'Close'}</span>
          </button>

          <button
            type="button"
            disabled={selectedIndex >= words.length - 1}
            onClick={() => onSelectIndex(selectedIndex + 1)}
            className={`flex-1 inline-flex items-center justify-center gap-1 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer disabled:opacity-35 ${
              dark ? 'border-white/15 hover:bg-white/10' : 'bg-white border-[#052e24]/15 hover:bg-[#ede8dc]'
            }`}
          >
            <span className="font-bengali">{bn ? 'পরের' : 'Next'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
