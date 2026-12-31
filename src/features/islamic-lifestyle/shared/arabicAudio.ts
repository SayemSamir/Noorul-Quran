import { useEffect, useState } from 'react';
import { apiUrl, detectBackendAvailable, isNativeApp, markBackendUnavailable, nativeHttpGetBytes } from '../../../lib/apiBase';
import { findReciterAudio } from '../../../lib/reciterDuaAudio';
import { idbGet, idbSet } from './storage';

export interface PlayArabicOptions {
  id?: string;
  reference?: string;
  reciterId?: string;
}

export interface ArabicAudioSnapshot {
  status: 'idle' | 'loading' | 'playing' | 'error';
  text: string | null;
  audioKey: string | null;
  reciterNameBn: string | null;
  reciterNameEn: string | null;
  sourceType: 'quran' | 'hisn' | 'tts' | null;
  errorMsg: string | null;
}

let currentAudio: HTMLAudioElement | null = null;
let currentBlobUrl: string | null = null;
let playGeneration = 0;

let state: ArabicAudioSnapshot = {
  status: 'idle',
  text: null,
  audioKey: null,
  reciterNameBn: null,
  reciterNameEn: null,
  sourceType: null,
  errorMsg: null,
};
const listeners = new Set<(snap: ArabicAudioSnapshot) => void>();

function notify(next: ArabicAudioSnapshot) {
  state = next;
  listeners.forEach((fn) => fn(state));
}

function cleanupAudio() {
  if (currentAudio) {
    try {
      currentAudio.onplaying = null;
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio.pause();
      currentAudio.removeAttribute('src');
      currentAudio.load();
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  if (currentBlobUrl) {
    try {
      URL.revokeObjectURL(currentBlobUrl);
    } catch {
      // ignore
    }
    currentBlobUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function stopArabicAudio(): void {
  playGeneration += 1;
  cleanupAudio();
  notify({
    status: 'idle',
    text: null,
    audioKey: null,
    reciterNameBn: null,
    reciterNameEn: null,
    sourceType: null,
    errorMsg: null,
  });
}

function hashText(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = (h * 33) ^ s.charCodeAt(i);
  }
  return `ar_tts_v2_${(h >>> 0).toString(36)}_${s.length}`;
}

function playSingleStream(url: string, gen: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (gen !== playGeneration) {
      reject(new Error('cancelled'));
      return;
    }
    const audio = new Audio(url);
    audio.preload = 'auto';
    currentAudio = audio;

    audio.onplaying = () => {
      if (gen === playGeneration && currentAudio === audio) {
        notify({ ...state, status: 'playing', errorMsg: null });
      }
    };
    audio.onended = () => {
      if (gen === playGeneration && currentAudio === audio) {
        resolve();
      }
    };
    audio.onerror = () => {
      if (gen === playGeneration && currentAudio === audio) {
        reject(new Error('stream-error'));
      }
    };

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch((err) => {
        if (gen === playGeneration) reject(err);
      });
    }
  });
}

function tryBrowserSpeechFallback(clean: string, audioKey: string, gen: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (gen !== playGeneration || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve(false);
      return;
    }
    try {
      const synth = window.speechSynthesis;
      const voices = synth.getVoices();
      const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
      if (!arVoice) {
        resolve(false);
        return;
      }
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = arVoice.lang || 'ar-SA';
      utter.voice = arVoice;
      utter.rate = 0.85;
      utter.onstart = () => {
        if (gen === playGeneration) {
          notify({
            status: 'playing',
            text: clean,
            audioKey,
            reciterNameBn: 'ডিভাইস ভয়েস',
            reciterNameEn: 'Device Voice',
            sourceType: 'tts',
            errorMsg: null,
          });
        }
      };
      utter.onend = () => {
        if (gen === playGeneration) {
          notify({
            status: 'idle',
            text: null,
            audioKey: null,
            reciterNameBn: null,
            reciterNameEn: null,
            sourceType: null,
            errorMsg: null,
          });
        }
      };
      utter.onerror = () => {
        if (gen === playGeneration) {
          notify({
            status: 'idle',
            text: null,
            audioKey: null,
            reciterNameBn: null,
            reciterNameEn: null,
            sourceType: null,
            errorMsg: null,
          });
        }
        resolve(false);
      };
      setTimeout(() => {
        try {
          if (gen !== playGeneration) {
            resolve(false);
            return;
          }
          synth.speak(utter);
          resolve(true);
        } catch {
          resolve(false);
        }
      }, 30);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Plays authentic studio reciter Arabic audio for Quranic & Hisnul Muslim Duas directly
 * (works on web, static hosts, PWA, and Android Capacitor APK with zero robotic TTS).
 * Falls back smoothly to cached /api/tts/ar MP3 proxy -> native HTTP TTS -> browser SpeechSynthesis.
 */
export async function playArabicAudio(
  rawText: string,
  opts?: PlayArabicOptions
): Promise<boolean> {
  const clean = rawText.replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  const audioKey = opts?.id || clean;

  // Toggle off if the same item is already playing or loading
  if (state.audioKey === audioKey && (state.status === 'playing' || state.status === 'loading')) {
    stopArabicAudio();
    return true;
  }

  playGeneration += 1;
  const gen = playGeneration;
  cleanupAudio();

  const studioMatch = findReciterAudio(clean, opts?.reference, opts?.reciterId);

  notify({
    status: 'loading',
    text: clean,
    audioKey,
    reciterNameBn: studioMatch?.reciterNameBn ?? null,
    reciterNameEn: studioMatch?.reciterNameEn ?? null,
    sourceType: studioMatch?.type ?? 'tts',
    errorMsg: null,
  });

  // 1. Direct studio MP3 playback (Alafasy / Maher / Husary / Minshawi / Shaatree / Sudais / Abdul Basit / Hisnul Muslim)
  if (studioMatch && studioMatch.audioUrls.length > 0) {
    try {
      for (const url of studioMatch.audioUrls) {
        if (gen !== playGeneration) return true;
        await playSingleStream(url, gen);
      }
      if (gen === playGeneration) {
        cleanupAudio();
        notify({
          status: 'idle',
          text: null,
          audioKey: null,
          reciterNameBn: null,
          reciterNameEn: null,
          sourceType: null,
          errorMsg: null,
        });
      }
      return true;
    } catch {
      if (gen !== playGeneration) return true;
      cleanupAudio();
      // Fall through to cached proxy / TTS fallback if offline or CDN unreachable
    }
  }

  const idbKey = hashText(
    `${opts?.reciterId || 'default'}|${opts?.reference || ''}|${clean}`
  );
  let audioBuffer: ArrayBuffer | null = null;

  try {
    // 2. Check offline IndexedDB cache
    const cached = await idbGet<ArrayBuffer>(idbKey);
    if (cached && cached.byteLength > 128) {
      audioBuffer = cached;
    } else {
      let buf: ArrayBuffer | null = null;
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        try {
          const qs = new URLSearchParams({ text: clean });
          if (opts?.reference) qs.set('ref', opts.reference);
          if (opts?.reciterId) qs.set('reciter', opts.reciterId);
          const res = await fetch(apiUrl(`/api/tts/ar?${qs.toString()}`));
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (res.ok && !ct.includes('text/html')) {
            buf = await res.arrayBuffer();
          } else if (ct.includes('text/html')) {
            markBackendUnavailable();
          }
        } catch {
          buf = null;
        }
      }
      if (!buf && isNativeApp()) {
        const ttsUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=ar&client=gtx&q=${encodeURIComponent(
          clean.slice(0, 165)
        )}`;
        const bytes = await nativeHttpGetBytes(ttsUrl);
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        buf = copy.buffer;
      }
      if (!buf || buf.byteLength < 128) throw new Error('Short audio');
      audioBuffer = buf;
      idbSet(idbKey, buf).catch(() => {});
    }

    if (gen !== playGeneration) return true;

    const blob = new Blob([audioBuffer], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    currentBlobUrl = url;

    notify({
      status: 'loading',
      text: clean,
      audioKey,
      reciterNameBn: studioMatch?.reciterNameBn ?? 'আরবি অডিও',
      reciterNameEn: studioMatch?.reciterNameEn ?? 'Arabic Audio',
      sourceType: studioMatch?.type ?? 'tts',
      errorMsg: null,
    });

    await playSingleStream(url, gen);

    if (gen === playGeneration) {
      cleanupAudio();
      notify({
        status: 'idle',
        text: null,
        audioKey: null,
        reciterNameBn: null,
        reciterNameEn: null,
        sourceType: null,
        errorMsg: null,
      });
    }
    return true;
  } catch {
    if (gen !== playGeneration) return true;
    const speechOk = await tryBrowserSpeechFallback(clean, audioKey, gen);
    if (speechOk) return true;

    if (gen === playGeneration) {
      const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en';
      notify({
        status: 'error',
        text: clean,
        audioKey,
        reciterNameBn: null,
        reciterNameEn: null,
        sourceType: null,
        errorMsg: isEn
          ? 'An internet connection is required to play audio (cached offline after first play).'
          : 'অডিও চালু করতে ইন্টারনেট সংযোগ প্রয়োজন (একবার শুনলে অফলাইনে সংরক্ষিত থাকে)।',
      });
    }
    return false;
  }
}

export function useArabicAudio(): ArabicAudioSnapshot {
  const [snap, setSnap] = useState<ArabicAudioSnapshot>(state);
  useEffect(() => {
    listeners.add(setSnap);
    return () => {
      listeners.delete(setSnap);
    };
  }, []);
  return snap;
}
