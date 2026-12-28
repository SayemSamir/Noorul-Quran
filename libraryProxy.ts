import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MEDIA_HOSTS = new Set([
  'data2.dawateislami.net',
  'files.alislam.cloud',
  'files2.alislam.cloud',
  'www.ibook.au',
  '230644f6-3b38-4f58-aa5c-94b47d6c33fd.filesusr.com',
  'static.wixstatic.com',
]);

const DI_SEARCH_URL = 'https://www.dawateislami.net/searchapi/book-library/search';
const ALISLAM_SITEMAP_URL = 'https://new.alislam.org/library/sitemap.xml';

const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

interface RawDiHit {
  _source?: {
    id?: number;
    title?: string;
    native_name?: string;
    normal_name?: string;
    roman_url?: string;
    description?: string;
    language?: string;
    language_code?: string;
    category_name?: string;
    img_url?: string;
    total_pages?: number;
    real_pages?: number;
    book_coma?: number;
    created_date?: string;
  };
}

export interface ServerLibraryBook {
  id: string;
  source: 'dawateislami' | 'alislam' | 'ibook';
  slug: string;
  title: string;
  description: string;
  language: string;
  languageCode: string;
  category: string;
  coverUrl: string;
  pdfUrl: string;
  totalPages: number;
  sourcePageUrl: string;
  year?: string;
  bookComa?: number;
}

function decodeHtml(s: string): string {
  return s
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/\s+/g, ' ')
    .trim();
}

function isAllowedMediaUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_MEDIA_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

const MAX_REDIRECT_HOPS = 3;
const MAX_COVER_BYTES = 5 * 1024 * 1024;

/**
 * Fetches an allowlisted media URL while validating every redirect hop against
 * ALLOWED_MEDIA_HOSTS and requiring HTTPS so upstream redirects cannot escape the allowlist.
 */
async function fetchAllowedMedia(
  initialUrl: URL,
  headers: Record<string, string>,
  timeoutMs: number
): Promise<globalThis.Response | null> {
  let currentUrl = initialUrl;
  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
    const res = await fetch(currentUrl.toString(), {
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) return null;
      const nextUrl = isAllowedMediaUrl(new URL(location, currentUrl).toString());
      if (!nextUrl) return null;
      currentUrl = nextUrl;
      continue;
    }
    return res;
  }
  return null;
}

/**
 * Builds an RFC 5987 safe Content-Disposition header value.
 * Always keeps `filename="..."` strictly printable ASCII so Node.js HTTP
 * never throws ERR_INVALID_CHAR for Bangla, Arabic, or Urdu book titles.
 */
function buildContentDisposition(rawName: string, download: boolean): string {
  const dispositionType = download ? 'attachment' : 'inline';
  const strippedUtf8 = rawName
    .replace(/[\r\n\t"\\/:\*\?<>\|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90);
  const utf8WithExt = strippedUtf8
    ? strippedUtf8.toLowerCase().endsWith('.pdf')
      ? strippedUtf8
      : `${strippedUtf8}.pdf`
    : 'islamic-book.pdf';

  const asciiBase = utf8WithExt
    .replace(/\.pdf$/i, '')
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/[^A-Za-z0-9._ -]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 70);
  const asciiFilename = `${asciiBase || 'islamic-book'}.pdf`;
  const encodedUtf8 = encodeURIComponent(utf8WithExt).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `${dispositionType}; filename="${asciiFilename}"; filename*=UTF-8''${encodedUtf8}`;
}

// Cache Al Islam sitemap slugs and hydrated metadata in memory
let cachedAlislamSlugs: string[] | null = null;
let cachedAlislamSlugsAt = 0;
const alislamBookCache = new Map<string, ServerLibraryBook>();

async function getAlislamSlugs(): Promise<string[]> {
  const now = Date.now();
  if (cachedAlislamSlugs && now - cachedAlislamSlugsAt < 6 * 3600_000) {
    return cachedAlislamSlugs;
  }
  const r = await fetch(ALISLAM_SITEMAP_URL, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(12_000),
  });
  if (!r.ok) {
    return cachedAlislamSlugs ?? [];
  }
  const xml = await r.text();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of xml.matchAll(
    /<loc>https:\/\/new\.alislam\.org\/library\/books\/([a-z0-9-]+)<\/loc>/gi
  )) {
    const slug = m[1].toLowerCase();
    if (!seen.has(slug)) {
      seen.add(slug);
      out.push(slug);
    }
  }
  cachedAlislamSlugs = out;
  cachedAlislamSlugsAt = now;
  return out;
}

export async function fetchAlislamBook(slugRaw: string): Promise<ServerLibraryBook | null> {
  const slug = slugRaw.toLowerCase().trim();
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const cached = alislamBookCache.get(slug);
  if (cached) return cached;

  const pageUrl = `https://new.alislam.org/library/books/${slug}`;
  const r = await fetch(pageUrl, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(12_000),
  });
  if (!r.ok) return null;
  const h = await r.text();
  const rawTitle = ((h.match(/<title>([^<]+)<\/title>/i) || [])[1] || '').replace(
    /\s*—\s*Read Online.*$/i,
    ''
  );
  const title = decodeHtml(rawTitle) || slug.replace(/-/g, ' ');
  const coverUrl = (h.match(/<meta property="og:image" content="([^"]+)"/i) || [])[1] || '';
  const pdfUrl =
    (h.match(/https?:\/\/files2?\.alislam\.cloud\/[^\s"'<>\\]+\.pdf/i) || [])[0] || '';
  const rawDesc = (h.match(/<meta name="description" content="([^"]+)"/i) || [])[1] || '';
  const description = decodeHtml(rawDesc).slice(0, 260);
  const pagesMatch =
    description.match(/(\d+)\s*pages/i) ||
    h.match(/"(?:totalPages|pages|pageCount)"\s*:\s*(\d+)/i);
  const totalPages = pagesMatch ? Number(pagesMatch[1]) : 0;

  let languageCode = 'en';
  let language = 'English';
  if (/arabic only|quran-arabic/i.test(slug + ' ' + title)) {
    languageCode = 'ar';
    language = 'العربية';
  } else if (/bangla|bengali/i.test(slug + ' ' + title)) {
    languageCode = 'bn';
    language = 'বাংলা';
  } else if (/urdu/i.test(slug) || /urdu/i.test(description) || /[\u0600-\u06FF]/.test(title)) {
    languageCode = 'ur';
    language = 'اردو';
  }

  const book: ServerLibraryBook = {
    id: `alislam:${slug}`,
    source: 'alislam',
    slug,
    title,
    description,
    language,
    languageCode,
    category: /quran|tafseer|tafsir/i.test(slug)
      ? 'Quran'
      : /bukhari|muslim|tirmidhi|hadith/i.test(slug)
        ? 'Hadith'
        : /prophet|muhammad|seerat/i.test(slug)
          ? 'Seerat'
          : 'Islamic Books',
    coverUrl,
    pdfUrl,
    totalPages,
    sourcePageUrl: pageUrl,
  };
  if (pdfUrl) {
    if (alislamBookCache.size >= 600) {
      const oldest = alislamBookCache.keys().next().value;
      if (oldest) alislamBookCache.delete(oldest);
    }
    alislamBookCache.set(slug, book);
  }
  return book;
}

export async function handleDiSearch(req: Request, res: Response): Promise<void> {
  try {
    const q = String(req.query.q ?? '').trim().slice(0, 120);
    const langRaw = String(req.query.lang ?? 'bn').toLowerCase();
    const allowedLangs = new Set(['bn', 'en', 'ur', 'ar', '']);
    const language = langRaw === 'all' ? '' : allowedLangs.has(langRaw) ? langRaw : '';
    const catRaw = String(req.query.category ?? '').trim();
    // Dawat-e-Islami API expects numeric category IDs (e.g. "3" = Quran-o-Tafseer)
    const validCategory = /^\d+$/.test(catRaw) ? [catRaw] : [];
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const ps = Math.min(48, Math.max(6, Number.parseInt(String(req.query.ps ?? '24'), 10) || 24));

    const upstream = await fetch(DI_SEARCH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': USER_AGENT,
      },
      body: JSON.stringify({
        keyword: q.toLowerCase(),
        language,
        categories: validCategory,
        pn: page,
        ps,
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (!upstream.ok) {
      res.status(502).json({ error: 'Could not reach Dawat-e-Islami library' });
      return;
    }

    const data = (await upstream.json()) as { total?: { value?: number }; hits?: RawDiHit[] };
    const total = Number(data.total?.value ?? 0);
    const books: ServerLibraryBook[] = [];

    for (const hit of data.hits ?? []) {
      const s = hit._source;
      if (!s) continue;
      const langCode = (s.language_code || language || 'en').toLowerCase();
      const imgUrl = s.img_url || '';
      const m = imgUrl.match(/\/Read\/([^/]+)\/(\d{4})\/(\d+)\//);
      const year = m ? m[2] : '';
      const folderLang = m ? m[1] : langCode;
      const folderId = m ? m[3] : s.book_coma ? String(s.book_coma) : '';
      const pdfUrl =
        year && folderId
          ? `https://data2.dawateislami.net/Data/Books/Download/${folderLang}/pdf/${year}/${folderId}-1.pdf`
          : '';
      const slug = (s.roman_url || String(s.id || '')).trim();
      const title = decodeHtml(
        langCode === 'ar'
          ? s.native_name || s.title || s.normal_name || ''
          : s.title || s.native_name || s.normal_name || ''
      );
      if (!title || !pdfUrl) continue;

      const sourcePageUrl =
        langCode === 'ar'
          ? `https://arabicdawateislami.net/bookslibrary/`
          : `https://www.dawateislami.net/bookslibrary/${langCode}/${encodeURIComponent(slug)}`;

      books.push({
        id: `di:${langCode}:${s.id ?? slug}`,
        source: 'dawateislami',
        slug,
        title,
        description: decodeHtml(s.description || '').slice(0, 240),
        language:
          langCode === 'bn'
            ? 'বাংলা'
            : langCode === 'ur'
              ? 'اردو'
              : langCode === 'ar'
                ? 'العربية'
                : s.language || 'English',
        languageCode: langCode,
        category: (s.category_name || 'Islamic Books').split(',')[0].trim(),
        coverUrl: imgUrl,
        pdfUrl,
        totalPages: Number(s.total_pages || s.real_pages || 0),
        sourcePageUrl,
        year,
        bookComa: s.book_coma,
      });
    }

    res.json({ total, page, ps, books });
  } catch (err) {
    console.error('DI search error:', err);
    res.status(502).json({ error: 'Dawat-e-Islami search unavailable' });
  }
}

export async function handleAlislamSearch(req: Request, res: Response): Promise<void> {
  try {
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const lang = String(req.query.lang ?? 'all').toLowerCase();
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const ps = Math.min(24, Math.max(6, Number.parseInt(String(req.query.ps ?? '18'), 10) || 18));

    const allSlugs = await getAlislamSlugs();
    const terms = q.split(/\s+/).filter(Boolean);
    let filtered =
      terms.length === 0
        ? allSlugs
        : allSlugs.filter((slug) => terms.every((t) => slug.includes(t)));

    // Apply helpful slug-level language narrowing when requested
    if (lang === 'bn') {
      filtered = filtered.filter((s) => /bangla|bengali/i.test(s));
    } else if (lang === 'ar') {
      filtered = filtered.filter((s) => /arabic|quran-arabic|tafseer.*ar/i.test(s));
    } else if (lang === 'ur') {
      filtered = filtered.filter((s) =>
        /urdu|bukhari|malfuzat|rk-|anwar|tafseer|tafsir|roohani|ruhani/i.test(s)
      );
    }

    const total = filtered.length;
    const slice = filtered.slice((page - 1) * ps, page * ps);

    const results = await Promise.all(
      slice.map((slug) => fetchAlislamBook(slug).catch(() => null))
    );
    const books = results.filter((b): b is ServerLibraryBook => Boolean(b && b.pdfUrl));

    res.json({ total, page, ps, books });
  } catch (err) {
    console.error('Al Islam catalog error:', err);
    res.status(502).json({ error: 'Al Islam catalog unavailable' });
  }
}

export async function handleAlislamBook(req: Request, res: Response): Promise<void> {
  try {
    const slug = String(req.params.slug ?? '');
    const book = await fetchAlislamBook(slug);
    if (!book) {
      res.status(404).json({ error: 'Book not found' });
      return;
    }
    res.json(book);
  } catch (err) {
    console.error('Al Islam book error:', err);
    res.status(502).json({ error: 'Failed to load book' });
  }
}

// Verified offline-indexed catalog from https://www.ibook.au/ (241 unique Bangla & English PDF books)
let cachedIbookCatalog: ServerLibraryBook[] | null = null;

function getIbookCatalog(): ServerLibraryBook[] {
  if (cachedIbookCatalog) return cachedIbookCatalog;
  try {
    const filePath = path.join(__dirname, 'data', 'ibook-catalog.json');
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as ServerLibraryBook[];
    cachedIbookCatalog = Array.isArray(parsed) ? parsed : [];
  } catch {
    cachedIbookCatalog = [];
  }
  return cachedIbookCatalog;
}

export function handleIbookSearch(req: Request, res: Response): void {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  const lang = String(req.query.lang ?? 'all').toLowerCase();
  const category = String(req.query.category ?? '').trim();
  const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
  const ps = Math.min(48, Math.max(6, Number.parseInt(String(req.query.ps ?? '24'), 10) || 24));

  const catalog = getIbookCatalog();
  const terms = q.split(/\s+/).filter(Boolean);

  const filtered = catalog.filter((b) => {
    if (lang !== 'all' && lang !== '' && b.languageCode !== lang) return false;
    if (category && b.category !== category) return false;
    if (terms.length > 0) {
      const hay = `${b.title} ${b.description} ${b.category}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  const total = filtered.length;
  const books = filtered.slice((page - 1) * ps, page * ps);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.json({ total, page, ps, books });
}

export async function handleDiResolvePdf(req: Request, res: Response): Promise<void> {
  try {
    const lang = String(req.query.lang ?? 'en').toLowerCase();
    const slug = String(req.query.slug ?? '').trim();
    const candidate = String(req.query.url ?? '').trim();

    if (candidate) {
      const parsed = isAllowedMediaUrl(candidate);
      if (parsed && parsed.hostname === 'data2.dawateislami.net') {
        const head = await fetch(parsed.toString(), {
          method: 'HEAD',
          headers: { 'User-Agent': USER_AGENT },
          signal: AbortSignal.timeout(8_000),
        }).catch(() => null);
        if (head && head.ok) {
          res.json({
            pdfUrl: parsed.toString(),
            contentLength: Number(head.headers.get('content-length') || 0),
          });
          return;
        }
      }
    }

    if (!/^[a-z]{2}$/.test(lang) || !/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: 'Invalid book parameters' });
      return;
    }
    const pageUrl = `https://www.dawateislami.net/bookslibrary/${lang}/${encodeURIComponent(slug)}`;
    const html = await (
      await fetch(pageUrl, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(10_000),
      })
    ).text();
    const found = html.match(/https?:\/\/data2\.dawateislami\.net\/[^\s"'<>]+\.pdf/i);
    if (!found) {
      res.status(404).json({ error: 'PDF not found for this book' });
      return;
    }
    res.json({ pdfUrl: found[0] });
  } catch (err) {
    console.error('DI resolve error:', err);
    res.status(502).json({ error: 'Resolve error' });
  }
}

export async function handlePdfProxy(req: Request, res: Response): Promise<void> {
  try {
    const rawUrl = String(req.query.url ?? '');
    const parsed = isAllowedMediaUrl(rawUrl);
    if (!parsed || !parsed.pathname.toLowerCase().endsWith('.pdf')) {
      res.status(400).json({ error: 'Invalid or disallowed PDF URL' });
      return;
    }
    const download = req.query.download === '1';
    const rawFilename = String(req.query.filename ?? 'islamic-book.pdf');
    const disposition = buildContentDisposition(rawFilename, download);

    const headers: Record<string, string> = { 'User-Agent': USER_AGENT };
    if (typeof req.headers.range === 'string') {
      headers.Range = req.headers.range;
    }

    const upstream = await fetchAllowedMedia(parsed, headers, 60_000);
    if (!upstream) {
      res.status(403).json({ error: 'Disallowed PDF redirect target' });
      return;
    }

    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status).json({ error: `Upstream PDF returned ${upstream.status}` });
      return;
    }

    const upstreamCt = (upstream.headers.get('content-type') || '').toLowerCase();
    if (upstreamCt.includes('text/html') || upstreamCt.includes('application/json')) {
      res.status(502).json({ error: 'Upstream did not return a valid PDF document' });
      return;
    }

    if (!upstream.body) {
      res.status(502).json({ error: 'Empty PDF response from upstream' });
      return;
    }

    // Prepare all headers BEFORE setting Content-Type: application/pdf
    res.setHeader('Content-Disposition', disposition);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    const acceptRanges = upstream.headers.get('accept-ranges');
    res.setHeader('Accept-Ranges', acceptRanges || 'bytes');
    res.status(upstream.status);

    const nodeStream = Readable.fromWeb(upstream.body as never);
    nodeStream.on('error', () => {
      if (!res.headersSent) res.status(502).json({ error: 'Stream error' });
      else res.destroy();
    });
    nodeStream.pipe(res);
  } catch (err) {
    console.error('PDF proxy error:', err);
    if (!res.headersSent) {
      res.status(502).json({ error: 'Failed to stream PDF' });
    }
  }
}

export async function handleCoverProxy(req: Request, res: Response): Promise<void> {
  try {
    const rawUrl = String(req.query.url ?? '');
    const parsed = isAllowedMediaUrl(rawUrl);
    if (!parsed) {
      res.status(400).end();
      return;
    }
    const upstream = await fetchAllowedMedia(parsed, { 'User-Agent': USER_AGENT }, 10_000);
    if (!upstream) {
      res.status(403).end();
      return;
    }
    if (!upstream.ok) {
      res.status(upstream.status).end();
      return;
    }
    const ct = upstream.headers.get('content-type') || 'image/jpeg';
    if (!ct.startsWith('image/')) {
      res.status(415).end();
      return;
    }
    const declaredLen = Number(upstream.headers.get('content-length') || 0);
    if (declaredLen > MAX_COVER_BYTES) {
      res.status(413).end();
      return;
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.length > MAX_COVER_BYTES) {
      res.status(413).end();
      return;
    }
    res.setHeader('Content-Type', ct);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.send(buf);
  } catch {
    if (!res.headersSent) res.status(502).end();
  }
}
