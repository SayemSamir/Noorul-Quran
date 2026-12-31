import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import zlib from 'node:zlib';
import type { Request, Response } from 'express';

export interface WordMorphology {
  root?: string;
  lemma?: string;
  pos?: string;
}

export type WbwServerLang = 'bn' | 'en' | 'de' | 'hi' | 'id' | 'ru' | 'ta' | 'tr' | 'ur';

export interface WbwWord {
  position: number;
  arabic: string;
  transliteration: string;
  meaningBn: string;
  meaningEn: string;
  meaningLocalized?: string;
  localizedLang?: string;
  audioUrl: string | null;
  root?: string;
  lemma?: string;
  pos?: string;
}

export interface WbwVersePayload {
  surah: number;
  lang?: WbwServerLang;
  verses: Record<number, WbwWord[]>;
}

const POS_LABELS_BN: Record<string, string> = {
  N: 'বিশেষ্য (Noun)',
  PN: 'নামবাচক বিশেষ্য (Proper Noun)',
  V: 'ক্রিয়া (Verb)',
  ADJ: 'বিশেষণ (Adjective)',
  P: 'অব্যয় / পদান্বয়ী (Preposition)',
  PRON: 'সর্বনাম (Pronoun)',
  DEM: 'নির্দেশক সর্বনাম (Demonstrative)',
  REL: 'সম্বন্ধবাচক (Relative)',
  CONJ: 'যোজক (Conjunction)',
  NEG: 'না-বোধক (Negative)',
  DET: 'নির্ধারক (Determiner)',
  ACC: 'সাপেক্ষ (Accusative)',
  INTG: 'প্রশ্নবোধক (Interrogative)',
  VOC: 'সম্বোধন (Vocative)',
  TIME: 'কালবাচক (Time)',
  LOC: 'স্থানবাচক (Location)',
  T: 'ক্রিয়াবিশেষণ (Time Adverb)',
  PRO: 'সর্বনাম (Pronoun)',
  NUM: 'সংখ্যা (Number)',
};

// Map: surah -> Map<"ayah:word", WordMorphology>
let morphologyIndex: Map<number, Map<string, WordMorphology>> | null = null;
const wbwResponseCache = new Map<string, { json: Buffer; gzip: Buffer; etag: string }>();
const VALID_WBW_LANGS = new Set<WbwServerLang>(['bn', 'en', 'de', 'hi', 'id', 'ru', 'ta', 'tr', 'ur']);

export interface GlobalRootItem {
  root: string;
  normRoot: string;
  count: number;
  surahCount: number;
  lemmas: string[];
  normLemmas: string[];
  posTags: string[];
  samples: Array<{ surah: number; ayah: number; word: number }>;
}

interface GlobalRootIndex {
  totalRoots: number;
  totalLemmas: number;
  totalOccurrences: number;
  items: GlobalRootItem[];
}

let globalRootIndexCache: GlobalRootIndex | null = null;

function normalizeArabicForDict(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, '')
    .trim();
}

function ensureMorphologyLoaded(rootDir: string): Map<number, Map<string, WordMorphology>> {
  if (morphologyIndex) return morphologyIndex;

  const index = new Map<number, Map<string, WordMorphology>>();
  const filePath = path.join(rootDir, 'data', 'quran-morphology.txt');
  if (!fs.existsSync(filePath)) {
    morphologyIndex = index;
    return index;
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);

  for (const line of lines) {
    if (!line) continue;
    const cols = line.split('\t');
    if (cols.length < 4) continue;

    const locParts = cols[0].split(':');
    if (locParts.length < 3) continue;

    const surah = Number.parseInt(locParts[0], 10);
    const ayah = locParts[1];
    const word = locParts[2];
    if (!Number.isFinite(surah) || surah < 1 || surah > 114) continue;

    const pos = cols[2].trim();
    const features = cols[3];

    let root: string | undefined;
    let lemma: string | undefined;
    for (const feat of features.split('|')) {
      if (feat.startsWith('ROOT:')) {
        root = feat.slice(5).trim();
      } else if (feat.startsWith('LEM:')) {
        lemma = feat.slice(4).trim();
      }
    }

    let surahMap = index.get(surah);
    if (!surahMap) {
      surahMap = new Map<string, WordMorphology>();
      index.set(surah, surahMap);
    }

    const key = `${ayah}:${word}`;
    const existing = surahMap.get(key) ?? {};

    // Prefer root/lemma from content segments (nouns/verbs) over prefix particles like ال or بِ
    if (root && !existing.root) {
      existing.root = root;
    }
    if (lemma && (!existing.lemma || existing.pos === 'DET' || existing.pos === 'P')) {
      if (pos !== 'DET' && pos !== 'P' && !features.includes('PREF')) {
        existing.lemma = lemma;
      } else if (!existing.lemma) {
        existing.lemma = lemma;
      }
    }
    if (
      !existing.pos ||
      ((existing.pos === 'P' || existing.pos === 'DET') && pos !== 'P' && pos !== 'DET')
    ) {
      const isAdj = features.includes('|ADJ');
      existing.pos = isAdj ? 'ADJ' : pos;
    }

    surahMap.set(key, existing);
  }

  morphologyIndex = index;
  return index;
}

interface RawQcWord {
  position: number;
  char_type_name?: string;
  text_uthmani?: string;
  text?: string;
  audio_url?: string | null;
  translation?: { text?: string | null };
  transliteration?: { text?: string | null };
}

interface RawQcVerse {
  verse_number: number;
  words?: RawQcWord[];
}

interface RawQcResponse {
  verses?: RawQcVerse[];
  pagination?: { total_pages?: number };
}

async function fetchChapterWbwByLang(surah: number, lang: WbwServerLang): Promise<RawQcVerse[]> {
  const firstUrl = `https://api.quran.com/api/v4/verses/by_chapter/${surah}?words=true&language=${lang}&word_fields=text_uthmani,audio_url,translation,transliteration&per_page=50&page=1`;
  const firstRes = await fetch(firstUrl, {
    headers: { Accept: 'application/json' },
  });
  if (!firstRes.ok) {
    throw new Error(`Quran word API returned ${firstRes.status}`);
  }
  const firstJson = (await firstRes.json()) as RawQcResponse;
  const allVerses: RawQcVerse[] = [...(firstJson.verses ?? [])];
  const totalPages = Math.min(8, Math.max(1, firstJson.pagination?.total_pages ?? 1));

  if (totalPages > 1) {
    const restPromises: Array<Promise<RawQcResponse>> = [];
    for (let page = 2; page <= totalPages; page++) {
      const url = `https://api.quran.com/api/v4/verses/by_chapter/${surah}?words=true&language=${lang}&word_fields=text_uthmani,audio_url,translation,transliteration&per_page=50&page=${page}`;
      restPromises.push(
        fetch(url, { headers: { Accept: 'application/json' } }).then((r) => {
          if (!r.ok) throw new Error(`Quran word API page ${page} returned ${r.status}`);
          return r.json() as Promise<RawQcResponse>;
        })
      );
    }
    const rest = await Promise.all(restPromises);
    for (const chunk of rest) {
      allVerses.push(...(chunk.verses ?? []));
    }
  }

  return allVerses;
}

function buildVerseTextMap(rawVerses: RawQcVerse[]): Map<number, Map<number, string>> {
  const byVerse = new Map<number, Map<number, string>>();
  for (const v of rawVerses) {
    const wm = new Map<number, string>();
    for (const w of v.words ?? []) {
      if (w.char_type_name !== 'end' && w.translation?.text) {
        wm.set(w.position, w.translation.text.trim());
      }
    }
    byVerse.set(v.verse_number, wm);
  }
  return byVerse;
}

export async function handleQuranWbw(req: Request, res: Response, rootDir: string): Promise<void> {
  const surah = Number.parseInt(String(req.params.surah ?? ''), 10);
  if (!Number.isFinite(surah) || surah < 1 || surah > 114) {
    res.status(400).json({ error: 'Invalid surah number (must be 1..114).' });
    return;
  }

  const rawLang = String(req.query.lang ?? 'bn').trim().toLowerCase() as WbwServerLang;
  const reqLang: WbwServerLang = VALID_WBW_LANGS.has(rawLang) ? rawLang : 'bn';
  const extraLang = reqLang !== 'bn' && reqLang !== 'en' ? reqLang : null;
  const cacheKey = extraLang ? `${surah}:${extraLang}` : `${surah}:base`;

  const cached = wbwResponseCache.get(cacheKey);
  if (cached) {
    res.setHeader('ETag', cached.etag);
    if (req.headers['if-none-match'] === cached.etag) {
      res.status(304).end();
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
    res.setHeader('Vary', 'Accept-Encoding');
    if (String(req.headers['accept-encoding'] ?? '').includes('gzip')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.send(cached.gzip);
    } else {
      res.send(cached.json);
    }
    return;
  }

  try {
    const morphMap = ensureMorphologyLoaded(rootDir).get(surah);
    const [bnVerses, enVerses, extraVerses] = await Promise.all([
      fetchChapterWbwByLang(surah, 'bn'),
      fetchChapterWbwByLang(surah, 'en'),
      extraLang ? fetchChapterWbwByLang(surah, extraLang).catch(() => []) : Promise.resolve([]),
    ]);

    const enByVerse = buildVerseTextMap(enVerses);
    const extraByVerse = extraLang ? buildVerseTextMap(extraVerses) : null;

    const verses: Record<number, WbwWord[]> = {};
    for (const v of bnVerses) {
      const enMap = enByVerse.get(v.verse_number);
      const extraMap = extraByVerse?.get(v.verse_number);
      const list: WbwWord[] = [];
      let wordIdx = 0;
      for (const w of v.words ?? []) {
        if (w.char_type_name === 'end') continue;
        wordIdx += 1;
        const morph = morphMap?.get(`${v.verse_number}:${wordIdx}`);
        const audioPath = w.audio_url?.trim();
        const localizedText = extraLang ? extraMap?.get(w.position) ?? '' : '';
        list.push({
          position: wordIdx,
          arabic: (w.text_uthmani || w.text || '').trim(),
          transliteration: (w.transliteration?.text || '').trim(),
          meaningBn: (w.translation?.text || '').trim(),
          meaningEn: enMap?.get(w.position) ?? '',
          ...(extraLang && localizedText
            ? { meaningLocalized: localizedText, localizedLang: extraLang }
            : extraLang
            ? { localizedLang: extraLang }
            : {}),
          audioUrl: audioPath ? `https://audio.qurancdn.com/${audioPath}` : null,
          root: morph?.root,
          lemma: morph?.lemma,
          pos: morph?.pos ? POS_LABELS_BN[morph.pos] || morph.pos : undefined,
        });
      }
      verses[v.verse_number] = list;
    }

    const payload: WbwVersePayload = {
      surah,
      ...(extraLang ? { lang: extraLang } : {}),
      verses,
    };
    const json = Buffer.from(JSON.stringify(payload), 'utf8');
    const gzip = zlib.gzipSync(json, { level: 6 });
    const etag = `"wbw-v2-s${surah}-${extraLang ?? 'base'}-${json.length}"`;

    if (wbwResponseCache.size > 240) {
      wbwResponseCache.clear();
    }
    wbwResponseCache.set(cacheKey, { json, gzip, etag });

    res.setHeader('ETag', etag);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
    res.setHeader('Vary', 'Accept-Encoding');
    if (String(req.headers['accept-encoding'] ?? '').includes('gzip')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.send(gzip);
    } else {
      res.send(json);
    }
  } catch (err) {
    console.error('Quran WBW error:', err);
    res.status(502).json({ error: 'Word-by-word data temporarily unavailable' });
  }
}

function isAllowedAudioHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'cdn.islamic.network' ||
    host === 'download.quranicaudio.com' ||
    host === 'mirrors.quranicaudio.com' ||
    host === 'verses.quran.com' ||
    host === 'audio.qurancdn.com' ||
    host === 'cdn.mp3quran.net' ||
    host === 'everyayah.com' ||
    host === 'www.everyayah.com'
  ) {
    return true;
  }
  return /^server\d+\.mp3quran\.net$/.test(host);
}

export async function handleAudioProxy(req: Request, res: Response): Promise<void> {
  const rawUrl = String(req.query.url ?? '').trim();
  if (!rawUrl) {
    res.status(400).json({ error: 'Missing url parameter' });
    return;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    res.status(400).json({ error: 'Invalid audio URL' });
    return;
  }

  if (parsed.protocol !== 'https:' || !isAllowedAudioHost(parsed.hostname)) {
    res.status(403).json({ error: 'Audio host not allowed' });
    return;
  }

  try {
    const upstreamHeaders: Record<string, string> = {};
    if (typeof req.headers.range === 'string') {
      upstreamHeaders.Range = req.headers.range;
    }

    let currentUrl = parsed;
    let upstream: globalThis.Response | null = null;
    for (let hop = 0; hop <= 3; hop++) {
      const candidate = await fetch(currentUrl.toString(), {
        headers: upstreamHeaders,
        redirect: 'manual',
        signal: AbortSignal.timeout(25_000),
      });
      if (candidate.status >= 300 && candidate.status < 400) {
        const loc = candidate.headers.get('location');
        if (!loc) {
          res.status(403).json({ error: 'Invalid audio redirect' });
          return;
        }
        let nextParsed: URL;
        try {
          nextParsed = new URL(loc, currentUrl);
        } catch {
          res.status(403).json({ error: 'Invalid audio redirect' });
          return;
        }
        if (nextParsed.protocol !== 'https:' || !isAllowedAudioHost(nextParsed.hostname)) {
          res.status(403).json({ error: 'Redirect target not allowed' });
          return;
        }
        currentUrl = nextParsed;
        continue;
      }
      upstream = candidate;
      break;
    }

    if (!upstream) {
      res.status(502).json({ error: 'Too many audio redirects' });
      return;
    }

    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status).json({ error: 'Audio stream unavailable' });
      return;
    }

    const MAX_AUDIO_BYTES = 200 * 1024 * 1024;
    const declaredLen = Number(upstream.headers.get('content-length') || 0);
    if (declaredLen > MAX_AUDIO_BYTES) {
      res.status(413).json({ error: 'Audio file exceeds size limit' });
      return;
    }

    const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
    if (contentType.toLowerCase().includes('text/html')) {
      res.status(502).json({ error: 'Upstream returned invalid audio response' });
      return;
    }

    res.status(upstream.status);
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (declaredLen > 0) {
      res.setHeader('Content-Length', String(declaredLen));
    }
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    const acceptRanges = upstream.headers.get('accept-ranges');
    if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (!upstream.body) {
      res.end();
      return;
    }

    const nodeStream = Readable.fromWeb(upstream.body as unknown as WebReadableStream);
    let streamedBytes = 0;

    nodeStream.on('data', (chunk: Buffer) => {
      streamedBytes += chunk.length;
      if (streamedBytes > MAX_AUDIO_BYTES) {
        nodeStream.destroy(new Error('Audio stream exceeded size limit'));
      }
    });

    nodeStream.on('error', (streamErr) => {
      console.error('Audio stream pipe error:', streamErr);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Audio stream interrupted' });
      } else {
        res.destroy();
      }
    });

    res.on('close', () => {
      if (!nodeStream.destroyed) nodeStream.destroy();
    });

    nodeStream.pipe(res);
  } catch (err) {
    console.error('Audio proxy error:', err);
    if (!res.headersSent) {
      res.status(502).json({ error: 'Failed to proxy audio' });
    }
  }
}

function ensureGlobalRootIndex(rootDir: string): GlobalRootIndex {
  if (globalRootIndexCache) return globalRootIndexCache;

  const filePath = path.join(rootDir, 'data', 'quran-morphology.txt');
  if (!fs.existsSync(filePath)) {
    globalRootIndexCache = { totalRoots: 0, totalLemmas: 0, totalOccurrences: 0, items: [] };
    return globalRootIndexCache;
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);

  interface RootAcc {
    root: string;
    count: number;
    surahs: Set<number>;
    lemmas: Map<string, number>;
    posTags: Set<string>;
    samples: Array<{ surah: number; ayah: number; word: number }>;
    sampleKeys: Set<string>;
  }

  const byRoot = new Map<string, RootAcc>();
  const allLemmas = new Set<string>();
  const seenWords = new Set<string>();

  for (const line of lines) {
    if (!line) continue;
    const cols = line.split('\t');
    if (cols.length < 4) continue;

    const locParts = cols[0].split(':');
    if (locParts.length < 3) continue;

    const surah = Number.parseInt(locParts[0], 10);
    const ayah = Number.parseInt(locParts[1], 10);
    const word = Number.parseInt(locParts[2], 10);
    if (!Number.isFinite(surah) || !Number.isFinite(ayah) || !Number.isFinite(word)) continue;

    seenWords.add(`${surah}:${ayah}:${word}`);

    const pos = cols[2].trim();
    const features = cols[3];
    let root: string | undefined;
    let lemma: string | undefined;

    for (const feat of features.split('|')) {
      if (feat.startsWith('ROOT:')) root = feat.slice(5).trim();
      else if (feat.startsWith('LEM:')) lemma = feat.slice(4).trim();
    }

    if (lemma) allLemmas.add(lemma);
    if (!root) continue;

    let acc = byRoot.get(root);
    if (!acc) {
      acc = {
        root,
        count: 0,
        surahs: new Set<number>(),
        lemmas: new Map<string, number>(),
        posTags: new Set<string>(),
        samples: [],
        sampleKeys: new Set<string>(),
      };
      byRoot.set(root, acc);
    }

    acc.count += 1;
    acc.surahs.add(surah);
    if (lemma) acc.lemmas.set(lemma, (acc.lemmas.get(lemma) ?? 0) + 1);
    const mappedPos = POS_LABELS_BN[pos];
    if (mappedPos) acc.posTags.add(mappedPos);

    const wKey = `${surah}:${ayah}:${word}`;
    if (!acc.sampleKeys.has(wKey) && acc.samples.length < 18) {
      // Spread samples across different Surahs if possible
      const alreadyHasSurah = acc.samples.some((s) => s.surah === surah);
      if (!alreadyHasSurah || acc.samples.length < 6) {
        acc.sampleKeys.add(wKey);
        acc.samples.push({ surah, ayah, word });
      }
    }
  }

  const items: GlobalRootItem[] = Array.from(byRoot.values())
    .map((acc) => {
      const topLemmas = Array.from(acc.lemmas.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([l]) => l);
      return {
        root: acc.root,
        normRoot: normalizeArabicForDict(acc.root),
        count: acc.count,
        surahCount: acc.surahs.size,
        lemmas: topLemmas,
        normLemmas: topLemmas.map((l) => normalizeArabicForDict(l)),
        posTags: Array.from(acc.posTags).slice(0, 4),
        samples: acc.samples,
      };
    })
    .sort((a, b) => b.count - a.count);

  globalRootIndexCache = {
    totalRoots: items.length,
    totalLemmas: allLemmas.size,
    totalOccurrences: seenWords.size,
    items,
  };
  return globalRootIndexCache;
}

export function handleQuranDictionaryRoots(req: Request, res: Response, rootDir: string): void {
  const index = ensureGlobalRootIndex(rootDir);
  const rawQ = String(req.query.q ?? '').trim();
  const limit = Math.min(80, Math.max(10, Number.parseInt(String(req.query.limit ?? '40'), 10) || 40));

  let matched: GlobalRootItem[];
  if (!rawQ) {
    matched = index.items.slice(0, limit);
  } else {
    const normQ = normalizeArabicForDict(rawQ);
    const spacedRemoved = rawQ.replace(/[-\s]+/g, '');
    const normSpaced = normalizeArabicForDict(spacedRemoved);

    const exact: GlobalRootItem[] = [];
    const partial: GlobalRootItem[] = [];

    for (const item of index.items) {
      if (
        item.root === rawQ ||
        item.normRoot === normQ ||
        item.normRoot === normSpaced ||
        item.lemmas.includes(rawQ) ||
        item.normLemmas.includes(normQ)
      ) {
        exact.push(item);
      } else if (
        (normSpaced && item.normRoot.includes(normSpaced)) ||
        (normQ && item.normLemmas.some((nl) => nl.includes(normQ)))
      ) {
        partial.push(item);
      }
    }

    matched = [...exact, ...partial].slice(0, limit);
  }

  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.json({
    totalSurahs: 114,
    totalRoots: index.totalRoots,
    totalLemmas: index.totalLemmas,
    totalOccurrences: index.totalOccurrences,
    items: matched.map(({ normRoot: _nr, normLemmas: _nl, ...rest }) => rest),
  });
}

