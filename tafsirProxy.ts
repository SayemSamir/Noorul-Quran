import type { Request, Response } from 'express';

// Exact Quran verse counts per Surah (1..114)
export const SURAH_AYAH_COUNTS: readonly number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6,
];

// Strict allowlist of authentic QuranMazid Tafsir slugs proxied by this server
const ALLOWED_QURANMAZID_SLUGS = new Set([
  'bn-tafsir-fathul-mazid',
  'bn-at-tafsir-muassar',
  'bn-be-kalamir-rahman',
  'bn-taisirul-quran',
  'bn-tafsir-abu-bakar-zakaria-old',
  'bn-ibn-kathir-full-old',
  'in-tafsir-ibn-kathir',
  'ur-tafsir-ahsanul-bayaan',
]);

// Bounded in-memory caches so repeat reads & offline downloads are instantaneous
const MAX_AYAH_CACHE = 4000;
const MAX_SURAH_CACHE = 250;
const ayahCache = new Map<string, string>();
const surahCache = new Map<string, Record<number, string>>();
const inflightSurah = new Map<string, Promise<Record<number, string>>>();

function setBounded<K, V>(map: Map<K, V>, key: K, val: V, max: number): void {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  if (map.size > max) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number.parseInt(n, 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, h) => {
      const code = Number.parseInt(h, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    });
}

function extractQuranMazidTafsirText(html: string): string {
  // Match QuranMazid's tafsir text spans in reading order (both Arabic quotes & commentary paragraphs)
  const re = /<span\s+id="(non-arabic-text|arabic-text)"[^>]*>([\s\S]*?)<\/span>/gi;
  const blocks: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const raw = match[2]
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?(p|div|li|h[1-6])[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '');
    const cleaned = decodeHtmlEntities(raw).replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').trim();
    if (!cleaned) continue;
    blocks.push(cleaned);
  }
  return blocks.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function fetchQuranMazidAyahText(slug: string, surah: number, ayah: number): Promise<string> {
  const key = `${slug}:${surah}:${ayah}`;
  const cached = ayahCache.get(key);
  if (cached !== undefined) return cached;

  const url = `https://quranmazid.com/${surah}:${ayah}/tafsirs/${encodeURIComponent(slug)}`;
  let lastErr: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NoorulQuran/2.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 404) {
        setBounded(ayahCache, key, '', MAX_AYAH_CACHE);
        return '';
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const html = await res.text();
      const text = extractQuranMazidTafsirText(html);
      setBounded(ayahCache, key, text, MAX_AYAH_CACHE);
      return text;
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Upstream unavailable');
}

async function fetchQuranMazidSurahMap(slug: string, surah: number): Promise<Record<number, string>> {
  const sKey = `${slug}:${surah}`;
  const cached = surahCache.get(sKey);
  if (cached) return cached;

  const existing = inflightSurah.get(sKey);
  if (existing) return existing;

  const totalAyahs = SURAH_AYAH_COUNTS[surah - 1] || 0;
  const promise = (async () => {
    const out: Record<number, string> = {};
    const CONCURRENCY = 6;
    let cursor = 1;
    let errors = 0;

    async function worker() {
      while (cursor <= totalAyahs) {
        const ayahNum = cursor++;
        try {
          const text = await fetchQuranMazidAyahText(slug, surah, ayahNum);
          if (text) out[ayahNum] = text;
        } catch {
          errors++;
        }
      }
    }

    const workers = Array.from({ length: Math.min(CONCURRENCY, totalAyahs) }, () => worker());
    await Promise.all(workers);

    // Only cache complete or near-complete surahs in RAM so failed fetches retry cleanly next time
    if (Object.keys(out).length > 0 && errors === 0) {
      setBounded(surahCache, sKey, out, MAX_SURAH_CACHE);
    }
    return out;
  })().finally(() => {
    inflightSurah.delete(sKey);
  });

  inflightSurah.set(sKey, promise);
  return promise;
}

function validateParams(req: Request): { slug: string; surah: number; ayah?: number } | null {
  const slug = String(req.query.slug ?? '').trim();
  if (!ALLOWED_QURANMAZID_SLUGS.has(slug)) return null;
  const surah = Number.parseInt(String(req.query.surah ?? ''), 10);
  if (!Number.isFinite(surah) || surah < 1 || surah > 114) return null;
  const maxAyah = SURAH_AYAH_COUNTS[surah - 1];
  if (req.query.ayah !== undefined) {
    const ayah = Number.parseInt(String(req.query.ayah), 10);
    if (!Number.isFinite(ayah) || ayah < 1 || ayah > maxAyah) return null;
    return { slug, surah, ayah };
  }
  return { slug, surah };
}

export async function handleQuranMazidAyah(req: Request, res: Response): Promise<void> {
  const params = validateParams(req);
  if (!params || !params.ayah) {
    res.status(400).json({ error: 'Invalid slug, surah, or ayah parameter.' });
    return;
  }
  try {
    const text = await fetchQuranMazidAyahText(params.slug, params.surah, params.ayah);
    res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
    res.json({
      slug: params.slug,
      surah: params.surah,
      ayah: params.ayah,
      text,
    });
  } catch (err) {
    console.error('QuranMazid ayah proxy error:', params.slug, params.surah, params.ayah, err);
    res.status(502).json({ error: 'Upstream Tafsir temporarily unavailable.' });
  }
}

export async function handleQuranMazidSurah(req: Request, res: Response): Promise<void> {
  const params = validateParams(req);
  if (!params) {
    res.status(400).json({ error: 'Invalid slug or surah parameter.' });
    return;
  }
  try {
    const ayahs = await fetchQuranMazidSurahMap(params.slug, params.surah);
    if (Object.keys(ayahs).length === 0) {
      res.status(502).json({ error: 'No Tafsir content returned for this surah.' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
    res.json({
      slug: params.slug,
      surah: params.surah,
      totalAyahs: SURAH_AYAH_COUNTS[params.surah - 1],
      ayahs,
    });
  } catch (err) {
    console.error('QuranMazid surah proxy error:', params.slug, params.surah, err);
    res.status(502).json({ error: 'Upstream Tafsir surah temporarily unavailable.' });
  }
}
