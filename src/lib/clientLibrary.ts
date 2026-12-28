import { FEATURED_ALISLAM_BOOKS } from '../data/featuredLibraryBooks';
import type { LibraryBook } from '../types';
import { isNativeApp, nativeHttpGetText, nativeHttpPostJson } from './apiBase';

const DI_SEARCH_URL = 'https://www.dawateislami.net/searchapi/book-library/search';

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
  };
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

let ibookCache: LibraryBook[] | null = null;
let ibookPromise: Promise<LibraryBook[]> | null = null;

async function loadIbookCatalog(): Promise<LibraryBook[]> {
  if (ibookCache) return ibookCache;
  if (ibookPromise) return ibookPromise;

  ibookPromise = (async () => {
    const res = await fetch('/data/ibook-catalog.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) {
      throw new Error('Unexpected HTML instead of ibook catalog JSON');
    }
    const parsed = (await res.json()) as LibraryBook[];
    ibookCache = Array.isArray(parsed) ? parsed : [];
    return ibookCache;
  })().finally(() => {
    ibookPromise = null;
  });

  return ibookPromise;
}

export async function searchClientIbook(opts: {
  q: string;
  lang: string;
  category: string;
  page: number;
  ps: number;
}): Promise<{ total: number; page: number; ps: number; books: LibraryBook[] }> {
  const catalog = await loadIbookCatalog();
  const q = opts.q.trim().toLowerCase();
  const lang = opts.lang.toLowerCase();
  const category = opts.category.trim();
  const page = Math.max(1, opts.page || 1);
  const ps = Math.min(48, Math.max(6, opts.ps || 24));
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

  return {
    total: filtered.length,
    page,
    ps,
    books: filtered.slice((page - 1) * ps, page * ps),
  };
}

export async function searchClientDi(opts: {
  q: string;
  lang: string;
  category: string;
  page: number;
  ps: number;
}): Promise<{ total: number; page: number; ps: number; books: LibraryBook[] }> {
  const q = opts.q.trim().slice(0, 120);
  const langRaw = opts.lang.toLowerCase();
  const allowedLangs = new Set(['bn', 'en', 'ur', 'ar', '']);
  const language = langRaw === 'all' ? '' : allowedLangs.has(langRaw) ? langRaw : '';
  const validCategory = /^\d+$/.test(opts.category.trim()) ? [opts.category.trim()] : [];
  const page = Math.max(1, opts.page || 1);
  const ps = Math.min(48, Math.max(6, opts.ps || 24));

  const payload = {
    keyword: q.toLowerCase(),
    language,
    categories: validCategory,
    pn: page,
    ps,
  };

  let data: { total?: { value?: number }; hits?: RawDiHit[] };
  if (isNativeApp()) {
    data = await nativeHttpPostJson<{ total?: { value?: number }; hits?: RawDiHit[] }>(
      DI_SEARCH_URL,
      payload
    );
  } else {
    throw new Error('DI_CORS_UNAVAILABLE');
  }

  const total = Number(data.total?.value ?? 0);
  const books: LibraryBook[] = [];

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
        ? 'https://arabicdawateislami.net/bookslibrary/'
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

  return { total, page, ps, books };
}

export function searchClientAlislam(opts: {
  q: string;
  lang: string;
  page: number;
  ps: number;
}): { total: number; page: number; ps: number; books: LibraryBook[] } {
  const q = opts.q.trim().toLowerCase();
  const lang = opts.lang.toLowerCase();
  const page = Math.max(1, opts.page || 1);
  const ps = Math.min(24, Math.max(6, opts.ps || 18));
  const terms = q.split(/\s+/).filter(Boolean);

  const filtered = FEATURED_ALISLAM_BOOKS.filter((b) => {
    if (lang !== 'all' && lang !== '' && b.languageCode !== lang) return false;
    if (terms.length > 0) {
      const hay = `${b.title} ${b.description} ${b.category} ${b.slug}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  return {
    total: filtered.length,
    page,
    ps,
    books: filtered.slice((page - 1) * ps, page * ps),
  };
}

export async function resolveClientDiPdfUrl(book: LibraryBook): Promise<string> {
  if (book.source !== 'dawateislami' || !book.slug || !isNativeApp()) {
    return book.pdfUrl;
  }
  const lang = (book.languageCode || 'en').toLowerCase();
  if (!/^[a-z]{2}$/.test(lang) || !/^[a-z0-9-]+$/i.test(book.slug)) {
    return book.pdfUrl;
  }
  try {
    const html = await nativeHttpGetText(
      `https://www.dawateislami.net/bookslibrary/${lang}/${encodeURIComponent(book.slug)}`
    );
    const found = html.match(/https?:\/\/data2\.dawateislami\.net\/[^\s"'<>]+\.pdf/i);
    if (found?.[0]) return found[0];
  } catch {
    // Keep candidate pdfUrl
  }
  return book.pdfUrl;
}
