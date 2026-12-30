import type { Request, Response } from 'express';
import { findReciterAudio } from './src/lib/reciterDuaAudio';

const MAX_TEXT_LENGTH = 900;
const CHUNK_MAX = 165;
const CACHE_LIMIT = 180;

const ttsCache = new Map<string, Buffer>();

function getCache(key: string): Buffer | null {
  const hit = ttsCache.get(key);
  if (!hit) return null;
  // Refresh LRU order
  ttsCache.delete(key);
  ttsCache.set(key, hit);
  return hit;
}

function setCache(key: string, buf: Buffer): void {
  if (ttsCache.size >= CACHE_LIMIT) {
    const oldest = ttsCache.keys().next().value;
    if (oldest) ttsCache.delete(oldest);
  }
  ttsCache.set(key, buf);
}

/**
 * Splits long Arabic text into TTS-friendly chunks on punctuation/spaces
 * so long Duas and Talbiyah play completely without upstream truncation.
 */
function splitArabicChunks(raw: string): string[] {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= CHUNK_MAX) return [clean];

  const segments = clean
    .split(/([،؛:.!؟ۚۗۖۘۙ])\s*/u)
    .reduce<string[]>((acc, part, idx) => {
      if (idx % 2 === 1 && acc.length > 0) {
        acc[acc.length - 1] += part;
      } else if (part.trim()) {
        acc.push(part.trim());
      }
      return acc;
    }, []);

  const chunks: string[] = [];
  let current = '';

  for (const seg of segments) {
    if (!current) {
      if (seg.length <= CHUNK_MAX) {
        current = seg;
      } else {
        // Hard wrap by words
        for (const word of seg.split(' ')) {
          if ((current + ' ' + word).trim().length > CHUNK_MAX && current) {
            chunks.push(current);
            current = word;
          } else {
            current = (current ? current + ' ' : '') + word;
          }
        }
      }
    } else if ((current + ' ' + seg).length <= CHUNK_MAX) {
      current = `${current} ${seg}`;
    } else {
      chunks.push(current);
      if (seg.length <= CHUNK_MAX) {
        current = seg;
      } else {
        current = '';
        for (const word of seg.split(' ')) {
          if ((current + ' ' + word).trim().length > CHUNK_MAX && current) {
            chunks.push(current);
            current = word;
          } else {
            current = (current ? current + ' ' : '') + word;
          }
        }
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.slice(0, 8);
}

async function fetchTtsChunk(chunk: string): Promise<Buffer> {
  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=ar&client=gtx&q=${encodeURIComponent(
    chunk
  )}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36',
        Accept: 'audio/mpeg,*/*',
      },
    });
    if (!res.ok) throw new Error(`Upstream TTS HTTP ${res.status}`);
    const arr = await res.arrayBuffer();
    const buf = Buffer.from(arr);
    if (buf.length < 128) throw new Error('Invalid short audio payload');
    return buf;
  } finally {
    clearTimeout(timer);
  }
}

export async function handleArabicTtsProxy(req: Request, res: Response): Promise<void> {
  const rawText = String(req.query.text ?? '').trim();
  const ref = String(req.query.ref ?? '').trim() || undefined;
  const reciterId = String(req.query.reciter ?? '').trim() || undefined;
  if (!rawText || !/[\u0600-\u06FF]/.test(rawText)) {
    res.status(400).json({ error: 'Invalid text parameter (Arabic text required)' });
    return;
  }
  const text = rawText.slice(0, MAX_TEXT_LENGTH).replace(/\s+/g, ' ').trim();
  const cacheKey = `${reciterId || 'default'}|${ref || ''}|${text}`;

  const cached = getCache(cacheKey);
  if (cached) {
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=2592000');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', String(cached.length));
    res.send(cached);
    return;
  }

  try {
    // Authentic Quranic and Hisnul Muslim studio recitations
    let mp3: Buffer | null = null;
    const reciter = findReciterAudio(text, ref, reciterId);
    if (reciter?.audioUrls?.length) {
      try {
        const fetchedParts: Buffer[] = [];
        for (const audioUrl of reciter.audioUrls.slice(0, 6)) {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 9000);
          try {
            const r = await fetch(audioUrl, {
              signal: ctrl.signal,
              headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'audio/mpeg,*/*' },
            });
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            const arr = await r.arrayBuffer();
            if (arr.byteLength <= 512) throw new Error('Short studio audio');
            fetchedParts.push(Buffer.from(arr));
          } finally {
            clearTimeout(t);
          }
        }
        if (fetchedParts.length > 0) {
          mp3 = Buffer.concat(fetchedParts);
        }
      } catch {
        mp3 = null;
      }
    }

    if (!mp3) {
      const chunks = splitArabicChunks(text);
      const parts: Buffer[] = [];
      for (const ch of chunks) {
        parts.push(await fetchTtsChunk(ch));
      }
      mp3 = Buffer.concat(parts);
    }

    setCache(cacheKey, mp3);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=2592000');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', String(mp3.length));
    res.send(mp3);
  } catch (err) {
    console.error('Arabic TTS error:', err);
    res.status(502).json({ error: 'Arabic TTS unavailable' });
  }
}

let cachedAdhanMp3: Buffer | null = null;
const ADHAN_SOURCES = [
  'https://www.islamcan.com/audio/adhan/azan1.mp3',
  'https://cdn.aladhan.com/audio/adhans/a1.mp3',
];

export async function handleAdhanAudioProxy(_req: Request, res: Response): Promise<void> {
  if (cachedAdhanMp3) {
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=2592000');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', String(cachedAdhanMp3.length));
    res.send(cachedAdhanMp3);
    return;
  }

  for (const url of ADHAN_SOURCES) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      const upstream = await fetch(url, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'audio/mpeg,*/*' },
      });
      clearTimeout(timer);
      if (!upstream.ok) continue;
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length < 4096) continue;
      cachedAdhanMp3 = buf;
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=2592000');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Length', String(buf.length));
      res.send(buf);
      return;
    } catch {
      // try next source
    }
  }

  res.status(502).json({ error: 'Adhan audio unavailable' });
}
