import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import {
  groupBooksBySeries,
  normalizeDigits,
  sortBooksSerially,
} from './src/lib/librarySeries.js';
import type { LibraryBook } from './src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MEDIA_HOSTS = new Set([
  'data2.dawateislami.net',
  'files.alislam.cloud',
  'files2.alislam.cloud',
  'www.ibook.au',
  '230644f6-3b38-4f58-aa5c-94b47d6c33fd.filesusr.com',
  'static.wixstatic.com',
  'icsbook.info',
  'www.icsbook.info',
  'shibircloud.com',
  'www.shibircloud.com',
  'muslim-library.com',
  'www.muslim-library.com',
  'allahsword.com',
  'www.allahsword.com',
  'understandquran.com',
  'www.understandquran.com',
  'download.understandquran.com',
  'dawateislamibd.net',
  'www.dawateislamibd.net',
  'kamela.info',
  'www.kamela.info',
  'library.shafiqul.org',
  'islamicpublishing.org',
  'www.islamicpublishing.org',
  'dosya.erkammedya.com',
  'islamiceboi.com',
  'www.islamiceboi.com',
  'drive.google.com',
  'drive.usercontent.google.com',
  'blogger.googleusercontent.com',
  'archive.org',
  'www.archive.org',
  'd1.islamhouse.com',
  'islamhouse.com',
  'www.islamhouse.com',
  'm.media-amazon.com',
  'images-na.ssl-images-amazon.com',
]);

const DI_SEARCH_URL = 'https://www.dawateislami.net/searchapi/book-library/search';
const ALISLAM_SITEMAP_URL = 'https://new.alislam.org/library/sitemap.xml';

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';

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
  source: 'dawateislami' | 'alislam' | 'ibook' | 'islamhouse';
  slug: string;
  title: string;
  altTitle?: string;
  description: string;
  author?: string;
  publisher?: string;
  language: string;
  languageCode: string;
  category: string;
  category25?: string;
  subcategory?: string;
  format?: string;
  edition?: string;
  canReadOnline?: boolean;
  canDownload?: boolean;
  coverUrl: string;
  pdfUrl: string;
  totalPages: number;
  sourcePageUrl: string;
  year?: string;
  bookComa?: number;
  collections?: string[];
  ibookSection?: string;
  ibookGroup?: string;
  ibookSectionOrder?: number;
  ibookSerial?: number;
  seriesKey?: string;
  seriesTitle?: string;
  volumeNumber?: number | null;
  volumeLabel?: string | null;
  seriesVolumes?: ServerLibraryBook[];
  seriesCount?: number;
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
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    const isAllowed =
      ALLOWED_MEDIA_HOSTS.has(host) ||
      host.endsWith('.archive.org') ||
      host.endsWith('.dawateislami.net') ||
      host.endsWith('.shibircloud.com') ||
      host.endsWith('.alislam.cloud') ||
      host.endsWith('.understandquran.com') ||
      host.endsWith('.erkammedya.com') ||
      host.endsWith('.googleusercontent.com') ||
      host.endsWith('.media-amazon.com');
    if (!isAllowed) return null;
    if (parsed.protocol === 'http:' && !host.includes('localhost')) {
      parsed.protocol = 'https:';
    }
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
      const rawImgUrl = s.img_url || '';
      // Prefer high-definition bt (big thumbnail, ~195x305) over low-res st (~150x180)
      const imgUrl = rawImgUrl.replace(/\/st(\d+\.(?:jpe?g|png))$/i, '/bt$1') || rawImgUrl;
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

// Verified offline-indexed catalog (~7,895 curated Bangla & English PDF books)
let cachedIbookCatalog: ServerLibraryBook[] | null = null;
let cachedIbookSections: Array<{
  slug: string;
  url: string;
  label: string;
  group: string;
  order: number;
  count: number;
}> | null = null;
let cachedIbookMeta: {
  total: number;
  categoryCounts: Record<string, number>;
  subcategoryCounts: Record<string, number>;
  languages: Array<{ code: string; label: string; count: number }>;
  topAuthors: Array<{ name: string; count: number }>;
  topPublishers: Array<{ name: string; count: number }>;
  years: Array<{ year: string; count: number }>;
  collections: Record<string, ServerLibraryBook[]>;
  collectionCounts: Record<string, number>;
  ibookSections: Array<{
    slug: string;
    url: string;
    label: string;
    group: string;
    order: number;
    count: number;
  }>;
} | null = null;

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

function getIbookSections() {
  if (cachedIbookSections) return cachedIbookSections;
  try {
    const filePath = path.join(__dirname, 'data', 'ibook-sections.json');
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as { sections?: typeof cachedIbookSections };
    cachedIbookSections = Array.isArray(parsed?.sections) ? parsed.sections : [];
  } catch {
    cachedIbookSections = [];
  }
  return cachedIbookSections;
}

function getIbookMeta() {
  if (cachedIbookMeta) return cachedIbookMeta;
  const catalog = getIbookCatalog();
  const categoryCounts: Record<string, number> = {};
  const subcategoryCounts: Record<string, number> = {};
  const langMap = new Map<string, { label: string; count: number }>();
  const authorCounts = new Map<string, number>();
  const pubCounts = new Map<string, number>();
  const yearCounts = new Map<string, number>();
  const collections: Record<string, ServerLibraryBook[]> = {
    featured: [],
    recent: [],
    editor: [],
    classical: [],
    children: [],
    research: [],
    recommended: [],
  };
  const collectionCounts: Record<string, number> = {
    featured: 0,
    recent: 0,
    editor: 0,
    classical: 0,
    children: 0,
    research: 0,
    recommended: 0,
  };

  // Sample recently added across newer verified providers first so collection shelf is rich & varied
  const recentOrder = catalog.slice().reverse();
  const seenRecentIds = new Set<string>();

  for (const b of catalog) {
    if (b.category25) {
      categoryCounts[b.category25] = (categoryCounts[b.category25] || 0) + 1;
    }
    if (b.category25 && b.subcategory) {
      const subKey = `${b.category25}:${b.subcategory}`;
      subcategoryCounts[subKey] = (subcategoryCounts[subKey] || 0) + 1;
    }
    const lc = (b.languageCode || 'bn').toLowerCase();
    const lEntry = langMap.get(lc) || { label: b.language || lc, count: 0 };
    lEntry.count += 1;
    langMap.set(lc, lEntry);

    if (b.author) {
      authorCounts.set(b.author, (authorCounts.get(b.author) || 0) + 1);
    }
    if (b.publisher) {
      pubCounts.set(b.publisher, (pubCounts.get(b.publisher) || 0) + 1);
    }
    if (b.year) {
      yearCounts.set(b.year, (yearCounts.get(b.year) || 0) + 1);
    }
    for (const col of b.collections || []) {
      if (col in collectionCounts) {
        collectionCounts[col] += 1;
        if (col !== 'recent' && collections[col].length < 10) {
          collections[col].push(b);
        }
      }
    }
  }

  for (const b of recentOrder) {
    if ((b.collections || []).includes('recent') && !seenRecentIds.has(b.id)) {
      seenRecentIds.add(b.id);
      collections.recent.push(b);
      if (collections.recent.length >= 10) break;
    }
  }

  cachedIbookMeta = {
    total: catalog.length,
    categoryCounts,
    subcategoryCounts,
    languages: Array.from(langMap.entries()).map(([code, v]) => ({
      code,
      label: v.label,
      count: v.count,
    })),
    topAuthors: Array.from(authorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 60)
      .map(([name, count]) => ({ name, count })),
    topPublishers: Array.from(pubCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40)
      .map(([name, count]) => ({ name, count })),
    years: Array.from(yearCounts.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([year, count]) => ({ year, count })),
    collections,
    collectionCounts,
    ibookSections: getIbookSections(),
  };
  return cachedIbookMeta;
}

export function handleIbookMeta(_req: Request, res: Response): void {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.json(getIbookMeta());
}

export function handleIbookSuggest(req: Request, res: Response): void {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  if (q.length < 2) {
    res.json({ books: [], authors: [] });
    return;
  }
  const catalog = getIbookCatalog();
  const terms = q.split(/\s+/).filter(Boolean);
  const matchedBooks: ServerLibraryBook[] = [];
  const authorSet = new Set<string>();

  for (const b of catalog) {
    const hay = `${b.title} ${b.altTitle || ''} ${b.author || ''} ${b.publisher || ''} ${b.category || ''}`.toLowerCase();
    if (terms.every((t) => hay.includes(t))) {
      if (matchedBooks.length < 6) matchedBooks.push(b);
      if (b.author && b.author.toLowerCase().includes(q) && authorSet.size < 4) {
        authorSet.add(b.author);
      }
      if (matchedBooks.length >= 6 && authorSet.size >= 4) break;
    }
  }
  res.setHeader('Cache-Control', 'public, max-age=600');
  res.json({ books: matchedBooks, authors: Array.from(authorSet) });
}

export function handleIbookRelated(req: Request, res: Response): void {
  const id = String(req.query.id ?? '').trim();
  const category25 = String(req.query.category25 ?? '').trim();
  const author = String(req.query.author ?? '').trim().toLowerCase();
  const lang = String(req.query.lang ?? '').trim().toLowerCase();
  const catalog = getIbookCatalog();

  const byAuthor: ServerLibraryBook[] = [];
  const byCategory: ServerLibraryBook[] = [];
  for (const b of catalog) {
    if (b.id === id) continue;
    if (author && b.author && b.author.toLowerCase() === author) {
      if (byAuthor.length < 6) byAuthor.push(b);
    } else if (category25 && b.category25 === category25) {
      if (!lang || b.languageCode === lang) {
        if (byCategory.length < 6) byCategory.push(b);
      }
    }
    if (byAuthor.length >= 6 && byCategory.length >= 6) break;
  }

  const combined = [...byAuthor, ...byCategory].slice(0, 6);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.json({ books: combined });
}

export function handleIbookSearch(req: Request, res: Response): void {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  const lang = String(req.query.lang ?? 'all').toLowerCase();
  const category = String(req.query.category ?? '').trim();
  const category25 = String(req.query.category25 ?? '').trim();
  const subcategory = String(req.query.subcategory ?? '').trim();
  const ibookSection = String(req.query.ibookSection ?? '').trim();
  const author = String(req.query.author ?? '').trim().toLowerCase();
  const publisher = String(req.query.publisher ?? '').trim().toLowerCase();
  const format = String(req.query.format ?? '').trim().toLowerCase();
  const year = String(req.query.year ?? '').trim();
  const collection = String(req.query.collection ?? '').trim();
  const onlineOnly = req.query.onlineOnly === '1';
  const downloadOnly = req.query.downloadOnly === '1';
  const sort = String(req.query.sort ?? 'serial');
  const groupSeries = req.query.groupSeries !== '0';
  const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
  const ps = Math.min(48, Math.max(6, Number.parseInt(String(req.query.ps ?? '24'), 10) || 24));

  const catalog = getIbookCatalog();
  const terms = q.split(/\s+/).filter(Boolean);

  let filtered = catalog.filter((b) => {
    if (lang !== 'all' && lang !== '' && b.languageCode !== lang) return false;
    if (category && b.category !== category) return false;
    if (category25 && b.category25 !== category25) return false;
    if (subcategory && b.subcategory !== subcategory) return false;
    if (ibookSection && (b.ibookSection || '').trim() !== ibookSection) return false;
    if (author && !(b.author || '').toLowerCase().includes(author)) return false;
    if (publisher && !(b.publisher || '').toLowerCase().includes(publisher)) return false;
    if (format && (b.format || 'pdf').toLowerCase() !== format) return false;
    if (year && b.year !== year) return false;
    if (collection && !(b.collections || []).includes(collection)) return false;
    if (onlineOnly && b.canReadOnline === false) return false;
    if (downloadOnly && b.canDownload === false) return false;
    if (terms.length > 0) {
      const hay = `${b.title} ${b.altTitle || ''} ${b.author || ''} ${b.publisher || ''} ${b.description} ${b.category} ${b.subcategory || ''} ${b.ibookSection || ''} ${b.ibookGroup || ''} ${b.slug}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  const totalVolumes = filtered.length;

  if (sort === 'alpha_asc') {
    filtered = [...filtered].sort((a, b) =>
      normalizeDigits(a.title).localeCompare(normalizeDigits(b.title), undefined, {
        numeric: true,
        sensitivity: 'base',
      })
    );
  } else if (sort === 'alpha_desc') {
    filtered = [...filtered].sort((a, b) =>
      normalizeDigits(b.title).localeCompare(normalizeDigits(a.title), undefined, {
        numeric: true,
        sensitivity: 'base',
      })
    );
  } else if (sort === 'pages_desc') {
    filtered = [...filtered].sort((a, b) => (b.totalPages || 0) - (a.totalPages || 0));
  } else if (sort === 'recent') {
    filtered = [...filtered].reverse();
  } else {
    filtered = sortBooksSerially(filtered as unknown as LibraryBook[]) as unknown as ServerLibraryBook[];
  }

  const finalList = groupSeries
    ? (groupBooksBySeries(filtered as unknown as LibraryBook[]) as unknown as ServerLibraryBook[])
    : filtered;

  const total = finalList.length;
  const books = finalList.slice((page - 1) * ps, page * ps);
  res.setHeader('Cache-Control', 'public, max-age=600');
  res.json({ total, totalVolumes, page, ps, books });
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

function isAllowedPdfPath(parsed: URL): boolean {
  const host = parsed.hostname.toLowerCase();
  const p = parsed.pathname.toLowerCase();
  if (p.endsWith('.pdf')) return true;
  if (host.endsWith('kamela.info') && (p === '/api/ia.php' || p === '/download.php')) return true;
  if (host === 'library.shafiqul.org' && p.startsWith('/api/ebook/file/')) return true;
  if (host.endsWith('islamicpublishing.org') && p.startsWith('/read/')) return true;
  if (host === 'drive.google.com' && p === '/uc') return true;
  if (host.endsWith('.googleusercontent.com') && p === '/download') return true;
  return false;
}

export async function handlePdfProxy(req: Request, res: Response): Promise<void> {
  try {
    const rawUrl = String(req.query.url ?? '');
    const parsed = isAllowedMediaUrl(rawUrl);
    if (!parsed || !isAllowedPdfPath(parsed)) {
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
    const supportsRanges =
      upstream.status === 206 ||
      Boolean(contentRange) ||
      (acceptRanges ? acceptRanges.toLowerCase() === 'bytes' : Boolean(contentLength) && !req.headers.range);
    res.setHeader('Accept-Ranges', supportsRanges ? 'bytes' : 'none');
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

function normalizeCoverUrl(rawUrl: string): { primary: string; fallback?: string } {
  const trimmed = rawUrl.trim();
  const gdriveFileMatch = trimmed.match(
    /^https?:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i
  );
  if (gdriveFileMatch) {
    return {
      primary: `https://drive.google.com/thumbnail?id=${gdriveFileMatch[1]}&sz=w600`,
    };
  }
  const shafiqulMatch = trimmed.match(
    /^https?:\/\/library\.shafiqul\.org\/api\/(?:ebook\/thumb|library\/cover)\/([A-Za-z0-9_-]+)/i
  );
  if (shafiqulMatch) {
    // Prefer fast global Google Drive thumbnail CDN first, falling back to shafiqul proxy
    return {
      primary: `https://drive.google.com/thumbnail?id=${shafiqulMatch[1]}&sz=w600`,
      fallback: trimmed,
    };
  }
  return { primary: trimmed };
}

function detectImageMimeFromBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return 'image/gif';
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

const COVER_CACHE_MAX_ENTRIES = 350;
const COVER_CACHE_MAX_BYTES = 28 * 1024 * 1024;
const COVER_CACHE_TTL_MS = 12 * 3600_000;
const coverMemoryCache = new Map<string, { buf: Buffer; ct: string; expiresAt: number }>();
let coverCacheBytes = 0;

function getCachedCover(key: string): { buf: Buffer; ct: string } | null {
  const hit = coverMemoryCache.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    coverMemoryCache.delete(key);
    coverCacheBytes -= hit.buf.length;
    return null;
  }
  // Refresh LRU order
  coverMemoryCache.delete(key);
  coverMemoryCache.set(key, hit);
  return { buf: hit.buf, ct: hit.ct };
}

function setCachedCover(key: string, buf: Buffer, ct: string): void {
  if (buf.length > 600 * 1024) return;
  const existing = coverMemoryCache.get(key);
  if (existing) {
    coverCacheBytes -= existing.buf.length;
    coverMemoryCache.delete(key);
  }
  while (
    coverMemoryCache.size >= COVER_CACHE_MAX_ENTRIES ||
    coverCacheBytes + buf.length > COVER_CACHE_MAX_BYTES
  ) {
    const oldestKey = coverMemoryCache.keys().next().value;
    if (!oldestKey) break;
    const oldest = coverMemoryCache.get(oldestKey);
    if (oldest) coverCacheBytes -= oldest.buf.length;
    coverMemoryCache.delete(oldestKey);
  }
  coverMemoryCache.set(key, { buf, ct, expiresAt: Date.now() + COVER_CACHE_TTL_MS });
  coverCacheBytes += buf.length;
}

function buildCoverRequestHeaders(parsed: URL): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': USER_AGENT,
    Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
  };
  const host = parsed.hostname.toLowerCase();
  if (
    host.includes('islamicpublishing.org') ||
    host.includes('islamiceboi.com') ||
    host.includes('kamela.info') ||
    host.includes('dawateislamibd.net') ||
    host.includes('muslim-library.com') ||
    host.includes('icsbook.info') ||
    host.includes('allahsword.com')
  ) {
    headers.Referer = `${parsed.protocol}//${parsed.hostname}/`;
  }
  return headers;
}

export async function handleCoverProxy(req: Request, res: Response): Promise<void> {
  try {
    const rawUrl = String(req.query.url ?? '');
    const { primary, fallback } = normalizeCoverUrl(rawUrl);
    const candidates = [primary, fallback].filter((u): u is string => Boolean(u));
    if (candidates.length === 0) {
      res.status(400).end();
      return;
    }

    const parsedPrimary = isAllowedMediaUrl(candidates[0]);
    if (!parsedPrimary) {
      res.status(400).end();
      return;
    }

    const cacheKey = candidates[0];
    const cached = getCachedCover(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', cached.ct);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.send(cached.buf);
      return;
    }

    for (const candidateUrl of candidates) {
      const parsed = isAllowedMediaUrl(candidateUrl);
      if (!parsed) continue;

      const reqHeaders = buildCoverRequestHeaders(parsed);
      for (let attempt = 0; attempt < 2; attempt++) {
        let upstream: globalThis.Response | null = null;
        try {
          upstream = await fetchAllowedMedia(parsed, reqHeaders, 12_000);
        } catch {
          upstream = null;
        }
        if (!upstream) continue;
        if (!upstream.ok) {
          if (upstream.status >= 500 && attempt === 0) continue;
          break;
        }

        const declaredLen = Number(upstream.headers.get('content-length') || 0);
        if (declaredLen > MAX_COVER_BYTES) break;

        const buf = Buffer.from(await upstream.arrayBuffer());
        if (buf.length === 0 || buf.length > MAX_COVER_BYTES) break;

        const rawCt = (upstream.headers.get('content-type') || '').toLowerCase();
        const resolvedCt = rawCt.startsWith('image/')
          ? rawCt
          : detectImageMimeFromBytes(buf);
        if (!resolvedCt) break;

        setCachedCover(cacheKey, buf, resolvedCt);
        res.setHeader('Content-Type', resolvedCt);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=604800');
        res.send(buf);
        return;
      }
    }

    res.status(404).end();
  } catch {
    if (!res.headersSent) res.status(502).end();
  }
}
