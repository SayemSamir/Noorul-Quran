import { FEATURED_ALISLAM_BOOKS, FEATURED_ISLAMHOUSE_BOOKS } from '../data/featuredLibraryBooks';
import type { LibraryBook, LibraryCollectionId, LibrarySortOption } from '../types';
import { isNativeApp, nativeHttpGetText, nativeHttpPostJson } from './apiBase';
import {
  findAllSeriesVolumes,
  groupBooksBySeries,
  normalizeDigits,
  sortBooksSerially,
} from './librarySeries';
import { enrichBookRuntime } from './libraryTaxonomy';

const DI_SEARCH_URL = 'https://www.dawateislami.net/searchapi/book-library/search';
const IBOOK_OFFLINE_CACHE = 'noorul-ibook-catalog-v2';

export interface IbookSectionItem {
  slug: string;
  url: string;
  label: string;
  group: string;
  order: number;
  count: number;
}

export interface LibraryCatalogMeta {
  total: number;
  categoryCounts: Record<string, number>;
  subcategoryCounts: Record<string, number>;
  languages: Array<{ code: string; label: string; count: number }>;
  topAuthors: Array<{ name: string; count: number }>;
  topPublishers: Array<{ name: string; count: number }>;
  years: Array<{ year: string; count: number }>;
  collections: Record<LibraryCollectionId, LibraryBook[]>;
  collectionCounts: Record<LibraryCollectionId, number>;
  ibookSections?: IbookSectionItem[];
}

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
let ibookMetaCache: LibraryCatalogMeta | null = null;
let ibookSectionsCache: IbookSectionItem[] | null = null;

async function fetchJsonWithOfflineCache<T>(url: string): Promise<T> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) {
      throw new Error(`Unexpected HTML for ${url}`);
    }
    const clone = res.clone();
    if (typeof caches !== 'undefined') {
      caches
        .open(IBOOK_OFFLINE_CACHE)
        .then((cache) => cache.put(url, clone))
        .catch(() => {});
    }
    return (await res.json()) as T;
  } catch (err) {
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(IBOOK_OFFLINE_CACHE).catch(() => null);
      const cached = await cache?.match(url);
      if (cached && cached.ok) {
        return (await cached.json()) as T;
      }
    }
    throw err;
  }
}

export async function loadIbookCatalog(): Promise<LibraryBook[]> {
  if (ibookCache) return ibookCache;
  if (ibookPromise) return ibookPromise;

  ibookPromise = (async () => {
    const parsed = await fetchJsonWithOfflineCache<LibraryBook[]>('/data/ibook-catalog.json');
    ibookCache = Array.isArray(parsed) ? parsed : [];
    return ibookCache;
  })().finally(() => {
    ibookPromise = null;
  });

  return ibookPromise;
}

export async function loadIbookSections(): Promise<IbookSectionItem[]> {
  if (ibookSectionsCache) return ibookSectionsCache;
  try {
    const data = await fetchJsonWithOfflineCache<{ sections?: IbookSectionItem[] }>(
      '/data/ibook-sections.json'
    );
    ibookSectionsCache = Array.isArray(data?.sections) ? data.sections : [];
  } catch {
    // Derive fallback sections from catalog itself
    const catalog = await loadIbookCatalog().catch(() => []);
    const map = new Map<string, IbookSectionItem>();
    for (const b of catalog) {
      if (!b.ibookSection) continue;
      const key = b.ibookSection;
      const prev = map.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(key, {
          slug: key,
          url: b.sourcePageUrl || 'https://www.ibook.au/',
          label: key,
          group: b.ibookGroup || key,
          order: b.ibookSectionOrder ?? 999,
          count: 1,
        });
      }
    }
    ibookSectionsCache = Array.from(map.values()).sort(
      (a, b) => a.order - b.order || a.label.localeCompare(b.label)
    );
  }
  return ibookSectionsCache;
}

export async function getClientIbookMeta(): Promise<LibraryCatalogMeta> {
  if (ibookMetaCache) return ibookMetaCache;
  const [catalog, ibookSections] = await Promise.all([loadIbookCatalog(), loadIbookSections()]);
  const categoryCounts: Record<string, number> = {};
  const subcategoryCounts: Record<string, number> = {};
  const langMap = new Map<string, { label: string; count: number }>();
  const authorCounts = new Map<string, number>();
  const pubCounts = new Map<string, number>();
  const yearCounts = new Map<string, number>();
  const collections: Record<LibraryCollectionId, LibraryBook[]> = {
    featured: [],
    recent: [],
    editor: [],
    classical: [],
    children: [],
    research: [],
    recommended: [],
  };
  const collectionCounts: Record<LibraryCollectionId, number> = {
    featured: 0,
    recent: 0,
    editor: 0,
    classical: 0,
    children: 0,
    research: 0,
    recommended: 0,
  };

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

  for (let i = catalog.length - 1; i >= 0; i--) {
    const b = catalog[i];
    if ((b.collections || []).includes('recent')) {
      collections.recent.push(b);
      if (collections.recent.length >= 10) break;
    }
  }

  ibookMetaCache = {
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
    ibookSections,
  };
  return ibookMetaCache;
}

export async function suggestClientIbook(qRaw: string): Promise<{
  books: LibraryBook[];
  authors: string[];
}> {
  const q = qRaw.trim().toLowerCase();
  if (q.length < 2) return { books: [], authors: [] };
  const catalog = await loadIbookCatalog();
  const terms = q.split(/\s+/).filter(Boolean);
  const matchedBooks: LibraryBook[] = [];
  const authorSet = new Set<string>();

  for (const b of catalog) {
    const hay = `${b.title} ${b.altTitle || ''} ${b.author || ''} ${b.publisher || ''} ${b.category || ''} ${b.ibookSection || ''}`.toLowerCase();
    if (terms.every((t) => hay.includes(t))) {
      if (matchedBooks.length < 6) matchedBooks.push(b);
      if (b.author && b.author.toLowerCase().includes(q) && authorSet.size < 4) {
        authorSet.add(b.author);
      }
      if (matchedBooks.length >= 6 && authorSet.size >= 4) break;
    }
  }
  return { books: matchedBooks, authors: Array.from(authorSet) };
}

export async function getClientRelatedBooks(book: LibraryBook): Promise<LibraryBook[]> {
  const catalog = await loadIbookCatalog();
  const byAuthor: LibraryBook[] = [];
  const byCategory: LibraryBook[] = [];
  const targetAuthor = (book.author || '').toLowerCase();

  for (const b of catalog) {
    if (b.id === book.id) continue;
    if (targetAuthor && b.author && b.author.toLowerCase() === targetAuthor) {
      if (byAuthor.length < 6) byAuthor.push(b);
    } else if (book.category25 && b.category25 === book.category25) {
      if (b.languageCode === book.languageCode && byCategory.length < 6) {
        byCategory.push(b);
      }
    }
    if (byAuthor.length >= 6 && byCategory.length >= 6) break;
  }

  return [...byAuthor, ...byCategory].slice(0, 6);
}

/**
 * Returns ALL companion volumes for a book strictly sorted in serial order (1, 2, 3, ..., N)
 * with NO artificial cap so big sets (e.g. Tafhimul Quran 19 vols, Ibn Kathir 18 vols, Bukhari 9 vols)
 * are always displayed completely together.
 */
export async function getClientVolumeSeries(book: LibraryBook): Promise<LibraryBook[]> {
  const catalog = await loadIbookCatalog();
  return findAllSeriesVolumes(book, catalog);
}

export interface SearchIbookOpts {
  q: string;
  lang: string;
  category?: string;
  category25?: string;
  subcategory?: string;
  ibookSection?: string;
  author?: string;
  publisher?: string;
  format?: string;
  year?: string;
  collection?: LibraryCollectionId | '';
  onlineOnly?: boolean;
  downloadOnly?: boolean;
  sort?: LibrarySortOption;
  groupSeries?: boolean;
  page: number;
  ps: number;
}

export async function searchClientIbook(
  opts: SearchIbookOpts
): Promise<{ total: number; totalVolumes: number; page: number; ps: number; books: LibraryBook[] }> {
  const catalog = await loadIbookCatalog();
  const q = opts.q.trim().toLowerCase();
  const lang = opts.lang.toLowerCase();
  const category = (opts.category || '').trim();
  const category25 = (opts.category25 || '').trim();
  const subcategory = (opts.subcategory || '').trim();
  const ibookSection = (opts.ibookSection || '').trim();
  const author = (opts.author || '').trim().toLowerCase();
  const publisher = (opts.publisher || '').trim().toLowerCase();
  const format = (opts.format || '').trim().toLowerCase();
  const year = (opts.year || '').trim();
  const collection = (opts.collection || '').trim() as LibraryCollectionId | '';
  const page = Math.max(1, opts.page || 1);
  const ps = Math.min(48, Math.max(6, opts.ps || 24));
  const terms = q.split(/\s+/).filter(Boolean);
  const shouldGroup = opts.groupSeries !== false;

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
    if (opts.onlineOnly && b.canReadOnline === false) return false;
    if (opts.downloadOnly && b.canDownload === false) return false;
    if (terms.length > 0) {
      const hay = `${b.title} ${b.altTitle || ''} ${b.author || ''} ${b.publisher || ''} ${b.description} ${b.category} ${b.subcategory || ''} ${b.ibookSection || ''} ${b.ibookGroup || ''} ${b.slug}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  const totalVolumes = filtered.length;

  // Apply sorting strictly preserving serial order within multi-volume sets
  const sortMode = opts.sort || 'serial';
  if (sortMode === 'alpha_asc') {
    filtered = [...filtered].sort((a, b) =>
      normalizeDigits(a.title).localeCompare(normalizeDigits(b.title), undefined, {
        numeric: true,
        sensitivity: 'base',
      })
    );
  } else if (sortMode === 'alpha_desc') {
    filtered = [...filtered].sort((a, b) =>
      normalizeDigits(b.title).localeCompare(normalizeDigits(a.title), undefined, {
        numeric: true,
        sensitivity: 'base',
      })
    );
  } else if (sortMode === 'pages_desc') {
    filtered = [...filtered].sort((a, b) => (b.totalPages || 0) - (a.totalPages || 0));
  } else if (sortMode === 'recent') {
    filtered = [...filtered].reverse();
  } else {
    // Default: serial order mirroring ibook.au with all volumes of a book strictly together (1 -> 2 -> 3...)
    filtered = sortBooksSerially(filtered);
  }

  // Group multi-volume sets together into a single clean card with all volumes attached serially
  const finalList = shouldGroup ? groupBooksBySeries(filtered) : filtered;

  return {
    total: finalList.length,
    totalVolumes,
    page,
    ps,
    books: finalList.slice((page - 1) * ps, page * ps),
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
    const rawImgUrl = s.img_url || '';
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
        ? 'https://arabicdawateislami.net/bookslibrary/'
        : `https://www.dawateislami.net/bookslibrary/${langCode}/${encodeURIComponent(slug)}`;

    books.push(
      enrichBookRuntime({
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
      })
    );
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

  const enriched = FEATURED_ALISLAM_BOOKS.map((b) => enrichBookRuntime(b));
  const filtered = enriched.filter((b) => {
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

export function searchClientIslamhouse(opts: {
  q: string;
  lang: string;
  page: number;
  ps: number;
}): { total: number; page: number; ps: number; books: LibraryBook[] } {
  const q = opts.q.trim().toLowerCase();
  const lang = opts.lang.toLowerCase();
  const page = Math.max(1, opts.page || 1);
  const ps = Math.min(26, Math.max(6, opts.ps || 24));
  const terms = q.split(/\s+/).filter(Boolean);

  const enriched = FEATURED_ISLAMHOUSE_BOOKS.map((b) => enrichBookRuntime(b));
  const filtered = enriched.filter((b) => {
    if (lang !== 'all' && lang !== '' && b.languageCode !== lang) return false;
    if (terms.length > 0) {
      const hay = `${b.title} ${b.description} ${b.author || ''} ${b.category} ${b.slug}`.toLowerCase();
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
