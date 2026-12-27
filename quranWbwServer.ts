import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { Request, Response } from 'express';

export interface WordMorphology {
  root?: string;
  lemma?: string;
  pos?: string;
}

export interface WbwWord {
  position: number;
  arabic: string;
  transliteration: string;
  meaningBn: string;
  meaningEn: string;
  audioUrl: string | null;
  root?: string;
  lemma?: string;
  pos?: string;
}

export interface WbwVersePayload {
  surah: number;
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
const wbwResponseCache = new Map<number, { json: Buffer; gzip: Buffer; etag: string }>();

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

async function fetchChapterWbwByLang(surah: number, lang: 'bn' | 'en'): Promise<RawQcVerse[]> {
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

export async function handleQuranWbw(req: Request, res: Response, rootDir: string): Promise<void> {
  const surah = Number.parseInt(String(req.params.surah ?? ''), 10);
  if (!Number.isFinite(surah) || surah < 1 || surah > 114) {
    res.status(400).json({ error: 'Invalid surah number (must be 1..114).' });
    return;
  }

  const cached = wbwResponseCache.get(surah);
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
    const [bnVerses, enVerses] = await Promise.all([
      fetchChapterWbwByLang(surah, 'bn'),
      fetchChapterWbwByLang(surah, 'en'),
    ]);

    const enByVerse = new Map<number, Map<number, string>>();
    for (const v of enVerses) {
      const wm = new Map<number, string>();
      for (const w of v.words ?? []) {
        if (w.char_type_name !== 'end' && w.translation?.text) {
          wm.set(w.position, w.translation.text.trim());
        }
      }
      enByVerse.set(v.verse_number, wm);
    }

    const verses: Record<number, WbwWord[]> = {};
    for (const v of bnVerses) {
      const enMap = enByVerse.get(v.verse_number);
      const list: WbwWord[] = [];
      let wordIdx = 0;
      for (const w of v.words ?? []) {
        if (w.char_type_name === 'end') continue;
        wordIdx += 1;
        const morph = morphMap?.get(`${v.verse_number}:${wordIdx}`);
        const audioPath = w.audio_url?.trim();
        list.push({
          position: wordIdx,
          arabic: (w.text_uthmani || w.text || '').trim(),
          transliteration: (w.transliteration?.text || '').trim(),
          meaningBn: (w.translation?.text || '').trim(),
          meaningEn: enMap?.get(w.position) ?? '',
          audioUrl: audioPath ? `https://audio.qurancdn.com/${audioPath}` : null,
          root: morph?.root,
          lemma: morph?.lemma,
          pos: morph?.pos ? POS_LABELS_BN[morph.pos] || morph.pos : undefined,
        });
      }
      verses[v.verse_number] = list;
    }

    const payload: WbwVersePayload = { surah, verses };
    const json = Buffer.from(JSON.stringify(payload), 'utf8');
    const gzip = zlib.gzipSync(json, { level: 6 });
    const etag = `"wbw-v1-s${surah}-${json.length}"`;

    if (wbwResponseCache.size > 114) {
      wbwResponseCache.clear();
    }
    wbwResponseCache.set(surah, { json, gzip, etag });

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
    res.status(502).json({ error: 'Word-by-word data temporarily unavailable', detail: String(err) });
  }
}

function isAllowedAudioHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'cdn.islamic.network' ||
    host === 'download.quranicaudio.com' ||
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

    const upstream = await fetch(parsed.toString(), {
      headers: upstreamHeaders,
      redirect: 'follow',
    });

    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status).json({ error: 'Audio stream unavailable' });
      return;
    }

    const finalHost = upstream.url ? new URL(upstream.url).hostname : parsed.hostname;
    if (!isAllowedAudioHost(finalHost)) {
      res.status(403).json({ error: 'Redirect target not allowed' });
      return;
    }

    res.status(upstream.status);
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    const acceptRanges = upstream.headers.get('accept-ranges');
    if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('Access-Control-Allow-Origin', '*');

    const buf = Buffer.from(await upstream.arrayBuffer());
    res.send(buf);
  } catch (err) {
    res.status(502).json({ error: 'Failed to proxy audio', detail: String(err) });
  }
}
