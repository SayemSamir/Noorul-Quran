import { useEffect, useState } from 'react';
import { apiUrl, detectBackendAvailable, isNativeApp, markBackendUnavailable, nativeHttpGetBytes } from '../../../lib/apiBase';
import { idbGet, idbSet } from './storage';

export interface ArabicAudioSnapshot {
  status: 'idle' | 'loading' | 'playing' | 'error';
  text: string | null;
  errorMsg: string | null;
}

let currentAudio: HTMLAudioElement | null = null;
let currentBlobUrl: string | null = null;
let state: ArabicAudioSnapshot = { status: 'idle', text: null, errorMsg: null };
const listeners = new Set<(snap: ArabicAudioSnapshot) => void>();

function notify(next: ArabicAudioSnapshot) {
  state = next;
  listeners.forEach((fn) => fn(state));
}

function cleanupAudio() {
  if (currentAudio) {
    try {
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
  cleanupAudio();
  notify({ status: 'idle', text: null, errorMsg: null });
}

function hashText(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = (h * 33) ^ s.charCodeAt(i);
  }
  return `ar_tts_v1_${(h >>> 0).toString(36)}_${s.length}`;
}

function tryBrowserSpeechFallback(clean: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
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
      utter.onstart = () => notify({ status: 'playing', text: clean, errorMsg: null });
      utter.onend = () => notify({ status: 'idle', text: null, errorMsg: null });
      utter.onerror = () => {
        notify({ status: 'idle', text: null, errorMsg: null });
        resolve(false);
      };
      // Avoid immediate Chrome cancel-then-speak bug
      setTimeout(() => {
        try {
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
 * Plays authentic Arabic audio via our cached /api/tts/ar MP3 proxy,
 * persists played MP3 buffers into IndexedDB for offline replay,
 * and falls back gracefully to a local Arabic SpeechSynthesis voice if offline.
 */
export async function playArabicAudio(rawText: string): Promise<boolean> {
  const clean = rawText.replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  // Toggle off if the same item is already playing or loading
  if (state.text === clean && (state.status === 'playing' || state.status === 'loading')) {
    stopArabicAudio();
    return true;
  }

  cleanupAudio();
  notify({ status: 'loading', text: clean, errorMsg: null });

  const idbKey = hashText(clean);
  let audioBuffer: ArrayBuffer | null = null;

  try {
    // 1. Check offline IndexedDB cache first
    const cached = await idbGet<ArrayBuffer>(idbKey);
    if (cached && cached.byteLength > 128) {
      audioBuffer = cached;
    } else {
      let buf: ArrayBuffer | null = null;
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        try {
          const res = await fetch(apiUrl(`/api/tts/ar?text=${encodeURIComponent(clean)}`));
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
      // Save for offline playback in the background
      idbSet(idbKey, buf).catch(() => {});
    }

    // Abort if user clicked something else while loading
    if (state.text !== clean || state.status !== 'loading') return true;

    const blob = new Blob([audioBuffer], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    currentBlobUrl = url;

    const audio = new Audio(url);
    audio.preload = 'auto';
    currentAudio = audio;

    audio.onplaying = () => {
      if (currentAudio === audio) {
        notify({ status: 'playing', text: clean, errorMsg: null });
      }
    };
    audio.onended = () => {
      if (currentAudio === audio) {
        cleanupAudio();
        notify({ status: 'idle', text: null, errorMsg: null });
      }
    };
    audio.onerror = () => {
      if (currentAudio === audio) {
        cleanupAudio();
        notify({ status: 'error', text: clean, errorMsg: 'Audio playback error' });
      }
    };

    await audio.play();
    return true;
  } catch {
    // 3. Fallback: direct browser Arabic TTS voice if available
    const speechOk = await tryBrowserSpeechFallback(clean);
    if (speechOk) return true;

    if (state.text === clean) {
      notify({
        status: 'error',
        text: clean,
        errorMsg: 'অডিও চালু করতে ইন্টারনেট সংযোগ প্রয়োজন (একবার শুনলে অফলাইনে সংরক্ষিত থাকে)।',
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
