import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Library as LibraryIcon,
  RotateCcw,
  X,
} from 'lucide-react';
import { FEATURED_ALISLAM_BOOKS } from '../data/featuredLibraryBooks';
import { apiUrl, detectBackendAvailable, isNativeApp, markBackendUnavailable } from '../lib/apiBase';
import {
  addLibrarySearchHistory,
  clearLibrarySearchHistory,
  getLibrarySearchHistory,
  listFavoriteBooks,
  listRecentlyReadBooks,
  recordRecentlyReadBook,
  toggleFavoriteBook,
  updateRecentBookPages,
} from '../lib/bookshelf';
import {
  getClientIbookMeta,
  searchClientAlislam,
  searchClientDi,
  searchClientIbook,
  searchClientIslamhouse,
  suggestClientIbook,
  type LibraryCatalogMeta,
} from '../lib/clientLibrary';
import { CATALOG_BOOK_COUNT } from '../lib/libraryCatalogStats';
import { enrichBookRuntime, LIBRARY_CATEGORIES_25, type LibraryCategoryDef } from '../lib/libraryTaxonomy';
import {
  downloadBookPdf,
  formatBytes,
  getBookLastPage,
  listOfflineBooks,
  removeOfflineBook,
  saveBookOffline,
} from '../lib/offlineLibrary';
import type {
  LibraryBook,
  LibraryCollectionId,
  OfflineBookMeta,
  RecentReadBookMeta,
  UiLang,
} from '../types';
import { BookCard } from './library/BookCard';
import { BookDetailsModal } from './library/BookDetailsModal';
import { BookshelfSection } from './library/BookshelfSection';
import { CategoryDirectory } from './library/CategoryDirectory';
import { CollectionsShowcase } from './library/CollectionsShowcase';
import { FilterToolbar, type LibraryFilterState } from './library/FilterToolbar';
import { LibraryHero } from './library/LibraryHero';
const PdfBookReader = lazy(() =>
  import('./PdfBookReader').then((m) => ({ default: m.PdfBookReader }))
);

interface LibraryViewProps {
  uiLang: UiLang;
  dark: boolean;
}

const DEFAULT_FILTERS: LibraryFilterState = {
  sourceTab: 'all',
  langFilter: 'all',
  category25: '',
  subcategory: '',
  ibookSection: '',
  author: '',
  publisher: '',
  format: '',
  year: '',
  collection: '',
  onlineOnly: false,
  downloadOnly: false,
  sort: 'serial',
  groupSeries: true,
};

const DI_CAT25_TO_ID: Record<string, string> = {
  'quran-tafsir': '3',
  'hadith-sunnah': '4',
  'seerat-nabi': '6',
  'fiqh-masala': '5',
  'aqeedah-iman': '2',
  'tasawwuf-purification': '7',
  'adab-akhlaq': '10',
};

export function LibraryView({ uiLang, dark }: LibraryViewProps) {
  const bn = uiLang === 'bn';
  const catalogTopRef = useRef<HTMLDivElement | null>(null);

  const [viewMode, setViewMode] = useState<'browse' | 'bookshelf'>('browse');
  const [filters, setFilters] = useState<LibraryFilterState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [meta, setMeta] = useState<LibraryCatalogMeta | null>(null);
  const [searchHistory, setSearchHistory] = useState<string[]>(() => getLibrarySearchHistory());
  const [suggestions, setSuggestions] = useState<{
    books: LibraryBook[];
    authors: string[];
    categories: LibraryCategoryDef[];
  }>({ books: [], authors: [], categories: [] });

  const [diBooks, setDiBooks] = useState<LibraryBook[]>([]);
  const [diTotal, setDiTotal] = useState(0);
  const [diLoading, setDiLoading] = useState(false);

  const [alislamBooks, setAlislamBooks] = useState<LibraryBook[]>(() =>
    FEATURED_ALISLAM_BOOKS.map((b) => enrichBookRuntime(b))
  );
  const [alislamTotal, setAlislamTotal] = useState(FEATURED_ALISLAM_BOOKS.length);
  const [alislamLoading, setAlislamLoading] = useState(false);

  const [ibookBooks, setIbookBooks] = useState<LibraryBook[]>([]);
  const [ibookTotal, setIbookTotal] = useState(CATALOG_BOOK_COUNT);
  const [ibookTotalVolumes, setIbookTotalVolumes] = useState(CATALOG_BOOK_COUNT);
  const [ibookLoading, setIbookLoading] = useState(true);
  const [showAllIbookSections, setShowAllIbookSections] = useState(false);

  const [favorites, setFavorites] = useState<LibraryBook[]>(() => listFavoriteBooks());
  const [recentReads, setRecentReads] = useState<RecentReadBookMeta[]>(() =>
    listRecentlyReadBooks()
  );
  const [offlineMap, setOfflineMap] = useState<Record<string, OfflineBookMeta>>({});
  const [saveProgress, setSaveProgress] = useState<Record<string, number>>({});
  const [downloadingIds, setDownloadingIds] = useState<Record<string, boolean>>({});
  const [actionFeedback, setActionFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  const [detailsBook, setDetailsBook] = useState<LibraryBook | null>(null);
  const [activeBook, setActiveBook] = useState<LibraryBook | null>(null);

  const favoriteIdSet = useMemo(() => new Set(favorites.map((b) => b.id)), [favorites]);
  const offlineList = useMemo(
    () =>
      Object.values(offlineMap).sort((a, b) =>
        (b.savedAt || '').localeCompare(a.savedAt || '')
      ),
    [offlineMap]
  );
  const totalOfflineBytes = useMemo(
    () => offlineList.reduce((sum, x) => sum + (x.sizeBytes || 0), 0),
    [offlineList]
  );

  const hasNarrowFilter = Boolean(
    searchQuery ||
      filters.category25 ||
      filters.subcategory ||
      filters.ibookSection ||
      filters.author ||
      filters.publisher ||
      filters.format ||
      filters.year ||
      filters.collection ||
      filters.onlineOnly ||
      filters.downloadOnly
  );

  // 1. Load catalog metadata + offline IndexedDB state
  useEffect(() => {
    listOfflineBooks().then((list) => {
      const next: Record<string, OfflineBookMeta> = {};
      for (const item of list) next[item.book.id] = item;
      setOfflineMap(next);
    });

    let cancelled = false;
    (async () => {
      try {
        const hasBackend = await detectBackendAvailable();
        if (hasBackend) {
          const r = await fetch(apiUrl('/api/library/ibook/meta'));
          const ct = (r.headers.get('content-type') || '').toLowerCase();
          if (r.ok && ct.includes('application/json') && !cancelled) {
            const data = (await r.json()) as LibraryCatalogMeta;
            setMeta(data);
            return;
          }
        }
      } catch {
        // fallback below
      }
      try {
        const clientMeta = await getClientIbookMeta();
        if (!cancelled) setMeta(clientMeta);
      } catch {
        // ignore
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Debounced Search Query Sync (350ms) + Live Suggestions (220ms)
  useEffect(() => {
    const trimmed = searchInput.trim();
    const syncTimer = window.setTimeout(() => {
      setSearchQuery((prev) => {
        if (prev !== trimmed) {
          setPage(1);
        }
        return trimmed;
      });
    }, 350);

    if (trimmed.length < 2) {
      setSuggestions({ books: [], authors: [], categories: [] });
      return () => window.clearTimeout(syncTimer);
    }

    const qLower = trimmed.toLowerCase();
    const matchedCategories = LIBRARY_CATEGORIES_25.filter(
      (c) =>
        c.labelBn.toLowerCase().includes(qLower) ||
        c.labelEn.toLowerCase().includes(qLower) ||
        c.descriptionBn.toLowerCase().includes(qLower)
    ).slice(0, 3);

    const suggestTimer = window.setTimeout(async () => {
      try {
        const hasBackend = await detectBackendAvailable();
        if (hasBackend) {
          const r = await fetch(apiUrl(`/api/library/ibook/suggest?q=${encodeURIComponent(trimmed)}`));
          if (r.ok) {
            const data = (await r.json()) as { books?: LibraryBook[]; authors?: string[] };
            setSuggestions({
              books: data.books || [],
              authors: data.authors || [],
              categories: matchedCategories,
            });
            return;
          }
        }
        const local = await suggestClientIbook(trimmed);
        setSuggestions({
          books: local.books,
          authors: local.authors,
          categories: matchedCategories,
        });
      } catch {
        setSuggestions({ books: [], authors: [], categories: matchedCategories });
      }
    }, 220);

    return () => {
      window.clearTimeout(syncTimer);
      window.clearTimeout(suggestTimer);
    };
  }, [searchInput]);

  // 3. Fetch Enriched Full Book Catalog (serially sorted with grouped multi-volume series)
  const fetchIbookBooks = useCallback(async () => {
    if (
      filters.sourceTab !== 'all' &&
      filters.sourceTab !== 'ibook'
    ) {
      setIbookBooks([]);
      setIbookTotal(0);
      setIbookTotalVolumes(0);
      setIbookLoading(false);
      return;
    }
    if (filters.langFilter === 'ur' || filters.langFilter === 'ar') {
      setIbookBooks([]);
      setIbookTotal(0);
      setIbookTotalVolumes(0);
      setIbookLoading(false);
      return;
    }

    setIbookLoading(true);
    const ps = filters.sourceTab === 'all' && !hasNarrowFilter ? 16 : 24;
    try {
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        const params = new URLSearchParams({
          q: searchQuery,
          lang: filters.langFilter,
          category25: filters.category25,
          subcategory: filters.subcategory,
          ibookSection: filters.ibookSection,
          author: filters.author,
          publisher: filters.publisher,
          format: filters.format,
          year: filters.year,
          collection: filters.collection,
          onlineOnly: filters.onlineOnly ? '1' : '',
          downloadOnly: filters.downloadOnly ? '1' : '',
          sort: filters.sort,
          groupSeries: filters.groupSeries ? '1' : '0',
          page: String(page),
          ps: String(ps),
        });
        const r = await fetch(apiUrl(`/api/library/ibook/search?${params.toString()}`));
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (r.ok && ct.includes('application/json')) {
          const data = (await r.json()) as {
            total: number;
            totalVolumes?: number;
            books: LibraryBook[];
          };
          setIbookBooks((data.books || []).map((b) => enrichBookRuntime(b)));
          setIbookTotal(data.total || 0);
          setIbookTotalVolumes(data.totalVolumes ?? data.total ?? 0);
          return;
        }
        if (ct.includes('text/html')) markBackendUnavailable();
      }

      const clientRes = await searchClientIbook({
        q: searchQuery,
        lang: filters.langFilter,
        category25: filters.category25,
        subcategory: filters.subcategory,
        ibookSection: filters.ibookSection,
        author: filters.author,
        publisher: filters.publisher,
        format: filters.format,
        year: filters.year,
        collection: filters.collection,
        onlineOnly: filters.onlineOnly,
        downloadOnly: filters.downloadOnly,
        sort: filters.sort,
        groupSeries: filters.groupSeries,
        page,
        ps,
      });
      setIbookBooks(clientRes.books.map((b) => enrichBookRuntime(b)));
      setIbookTotal(clientRes.total);
      setIbookTotalVolumes(clientRes.totalVolumes);
    } catch {
      setIbookBooks([]);
      setIbookTotal(0);
      setIbookTotalVolumes(0);
    } finally {
      setIbookLoading(false);
    }
  }, [filters, searchQuery, page, hasNarrowFilter]);

  useEffect(() => {
    fetchIbookBooks();
  }, [fetchIbookBooks]);

  // 4. Fetch World Islamic Library (DawateIslami live)
  const fetchDiBooks = useCallback(async () => {
    if (filters.sourceTab !== 'dawateislami' && filters.sourceTab !== 'all') {
      return;
    }
    // If narrow collection/publisher/subcategory filters are set that DI API cannot match directly, skip extra DI load when in 'all' mode
    if (
      filters.sourceTab === 'all' &&
      (filters.collection || filters.publisher || filters.author)
    ) {
      setDiBooks([]);
      setDiTotal(0);
      return;
    }

    setDiLoading(true);
    const ps = filters.sourceTab === 'all' ? 8 : 24;
    const diCat = DI_CAT25_TO_ID[filters.category25] || '';
    try {
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        const params = new URLSearchParams({
          q: searchQuery,
          lang: filters.langFilter,
          category: diCat,
          page: String(page),
          ps: String(ps),
        });
        const r = await fetch(apiUrl(`/api/library/di/search?${params.toString()}`));
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (r.ok && ct.includes('application/json')) {
          const data = (await r.json()) as { total: number; books: LibraryBook[] };
          setDiBooks((data.books || []).map((b) => enrichBookRuntime(b)));
          setDiTotal(data.total || 0);
          return;
        }
        if (ct.includes('text/html')) markBackendUnavailable();
      }

      if (isNativeApp()) {
        const directData = await searchClientDi({
          q: searchQuery,
          lang: filters.langFilter,
          category: diCat,
          page,
          ps,
        });
        setDiBooks((directData.books || []).map((b) => enrichBookRuntime(b)));
        setDiTotal(directData.total || 0);
        return;
      }

      setDiBooks([]);
      setDiTotal(0);
    } catch {
      setDiBooks([]);
      setDiTotal(0);
    } finally {
      setDiLoading(false);
    }
  }, [filters.sourceTab, filters.langFilter, filters.category25, filters.collection, filters.publisher, filters.author, searchQuery, page]);

  useEffect(() => {
    fetchDiBooks();
  }, [fetchDiBooks]);

  // 5. Fetch Al Islam Digital Library
  const fetchAlislamBooks = useCallback(async () => {
    if (filters.sourceTab !== 'alislam' && filters.sourceTab !== 'all') {
      return;
    }
    setAlislamLoading(true);
    const ps = filters.sourceTab === 'all' ? 4 : 18;
    try {
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        const params = new URLSearchParams({
          q: searchQuery,
          lang: filters.langFilter,
          page: String(page),
          ps: String(ps),
        });
        const r = await fetch(apiUrl(`/api/library/alislam/search?${params.toString()}`));
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (r.ok && ct.includes('application/json')) {
          const data = (await r.json()) as { total: number; books: LibraryBook[] };
          const fetched = (data.books || []).map((b) => enrichBookRuntime(b));
          if (
            filters.sourceTab === 'alislam' &&
            !searchQuery &&
            page === 1 &&
            filters.langFilter === 'all'
          ) {
            const seen = new Set<string>();
            const merged: LibraryBook[] = [];
            for (const b of [
              ...FEATURED_ALISLAM_BOOKS.map((x) => enrichBookRuntime(x)),
              ...fetched,
            ]) {
              if (!seen.has(b.id)) {
                seen.add(b.id);
                merged.push(b);
              }
            }
            setAlislamBooks(merged);
          } else {
            setAlislamBooks(fetched);
          }
          setAlislamTotal(data.total || fetched.length);
          return;
        }
        if (ct.includes('text/html')) markBackendUnavailable();
      }

      const fallback = searchClientAlislam({
        q: searchQuery,
        lang: filters.langFilter,
        page,
        ps,
      });
      setAlislamBooks(fallback.books.map((b) => enrichBookRuntime(b)));
      setAlislamTotal(fallback.total);
    } catch {
      const fallback = searchClientAlislam({
        q: searchQuery,
        lang: filters.langFilter,
        page,
        ps,
      });
      setAlislamBooks(fallback.books.map((b) => enrichBookRuntime(b)));
      setAlislamTotal(fallback.total);
    } finally {
      setAlislamLoading(false);
    }
  }, [filters.sourceTab, filters.langFilter, searchQuery, page]);

  useEffect(() => {
    fetchAlislamBooks();
  }, [fetchAlislamBooks]);

  // Client-side post-filtering for DI & Al-Islam so combined filters remain 100% accurate
  const matchesNonIbookFilters = useCallback(
    (b: LibraryBook) => {
      if (filters.category25 && b.category25 !== filters.category25) return false;
      if (filters.subcategory && b.subcategory !== filters.subcategory) return false;
      if (
        filters.author &&
        !(b.author || '').toLowerCase().includes(filters.author.toLowerCase())
      ) {
        return false;
      }
      if (
        filters.publisher &&
        !(b.publisher || '').toLowerCase().includes(filters.publisher.toLowerCase())
      ) {
        return false;
      }
      if (filters.format && (b.format || 'pdf').toLowerCase() !== filters.format.toLowerCase()) {
        return false;
      }
      if (filters.year && b.year !== filters.year) return false;
      if (filters.collection && !(b.collections || []).includes(filters.collection)) return false;
      if (filters.onlineOnly && b.canReadOnline === false) return false;
      if (filters.downloadOnly && b.canDownload === false) return false;
      return true;
    },
    [filters]
  );

  const islamhouseResult = useMemo(() => {
    if (filters.sourceTab !== 'islamhouse' && filters.sourceTab !== 'all') {
      return { total: 0, books: [] as LibraryBook[] };
    }
    const res = searchClientIslamhouse({
      q: searchQuery,
      lang: filters.langFilter,
      page: 1,
      ps: 26,
    });
    const matched = res.books.filter(matchesNonIbookFilters);
    const slice =
      filters.sourceTab === 'islamhouse'
        ? matched.slice((page - 1) * 24, page * 24)
        : matched.slice(0, 6);
    return {
      total: matched.length,
      books: slice,
    };
  }, [filters.sourceTab, filters.langFilter, searchQuery, page, matchesNonIbookFilters]);

  const visibleBooks = useMemo(() => {
    let raw: LibraryBook[] = [];
    if (filters.sourceTab === 'ibook') {
      raw = ibookBooks;
    } else if (filters.sourceTab === 'islamhouse') {
      raw = islamhouseResult.books;
    } else if (filters.sourceTab === 'dawateislami') {
      raw = diBooks.filter(matchesNonIbookFilters);
    } else if (filters.sourceTab === 'alislam') {
      raw = alislamBooks.filter(matchesNonIbookFilters);
    } else {
      const seen = new Set<string>();
      const combined: LibraryBook[] = [];
      const filteredDi = diBooks.filter(matchesNonIbookFilters);
      const filteredAlislam = alislamBooks.filter(matchesNonIbookFilters);
      for (const b of [...ibookBooks, ...islamhouseResult.books, ...filteredDi, ...filteredAlislam]) {
        if (!seen.has(b.id)) {
          seen.add(b.id);
          combined.push(b);
        }
      }
      raw = combined;
    }

    if (filters.sort === 'alpha_asc') {
      return [...raw].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (filters.sort === 'alpha_desc') {
      return [...raw].sort((a, b) => b.title.localeCompare(a.title));
    }
    if (filters.sort === 'pages_desc') {
      return [...raw].sort((a, b) => (b.totalPages || 0) - (a.totalPages || 0));
    }
    return raw;
  }, [filters.sourceTab, filters.sort, ibookBooks, islamhouseResult.books, diBooks, alislamBooks, matchesNonIbookFilters]);

  const currentTotal =
    filters.sourceTab === 'ibook'
      ? ibookTotal
      : filters.sourceTab === 'islamhouse'
        ? islamhouseResult.total
        : filters.sourceTab === 'dawateislami'
          ? diTotal
          : filters.sourceTab === 'alislam'
            ? alislamTotal
            : ibookTotal + islamhouseResult.total + (hasNarrowFilter ? 0 : diTotal + alislamTotal);

  const totalPages =
    filters.sourceTab === 'ibook'
      ? Math.max(1, Math.ceil(ibookTotal / 24))
      : filters.sourceTab === 'islamhouse'
        ? Math.max(1, Math.ceil(islamhouseResult.total / 24))
        : filters.sourceTab === 'dawateislami'
          ? Math.max(1, Math.ceil(diTotal / 24))
          : filters.sourceTab === 'alislam'
            ? Math.max(1, Math.ceil(alislamTotal / 18))
            : Math.max(
                1,
                Math.ceil(ibookTotal / (hasNarrowFilter ? 24 : 16)),
                hasNarrowFilter ? 1 : Math.ceil(diTotal / 8)
              );

  const isLoading =
    (filters.sourceTab === 'ibook' && ibookLoading) ||
    (filters.sourceTab === 'dawateislami' && diLoading) ||
    (filters.sourceTab === 'alislam' && alislamLoading) ||
    (filters.sourceTab === 'all' && ibookLoading);

  const updateFilters = useCallback((patch: Partial<LibraryFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
    setViewMode('browse');
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  }, []);

  const handleOpenReader = useCallback((book: LibraryBook) => {
    setDetailsBook(null);
    setActiveBook(book);
    setRecentReads(recordRecentlyReadBook(book));
  }, []);

  const handleToggleFavorite = useCallback((book: LibraryBook) => {
    const res = toggleFavoriteBook(book);
    setFavorites(res.favorites);
  }, []);

  const handleSaveOffline = useCallback(
    async (book: LibraryBook) => {
      if (saveProgress[book.id] !== undefined) return;
      setActionFeedback(null);
      setSaveProgress((prev) => ({ ...prev, [book.id]: 5 }));
      try {
        const metaSaved = await saveBookOffline(book, (pct) => {
          setSaveProgress((prev) => ({ ...prev, [book.id]: pct }));
        });
        setOfflineMap((prev) => ({ ...prev, [book.id]: metaSaved }));
        setActionFeedback({
          type: 'ok',
          msg: bn
            ? `"${book.title}" অফলাইনে সংরক্ষিত হয়েছে (${formatBytes(metaSaved.sizeBytes)})`
            : `"${book.title}" saved offline (${formatBytes(metaSaved.sizeBytes)})`,
        });
      } catch {
        setActionFeedback({
          type: 'err',
          msg: bn
            ? `"${book.title}" অফলাইনে সংরক্ষণ করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।`
            : `Could not save "${book.title}" offline.`,
        });
      } finally {
        setSaveProgress((prev) => {
          const next = { ...prev };
          delete next[book.id];
          return next;
        });
      }
    },
    [bn, saveProgress]
  );

  const handleRemoveOffline = useCallback(async (bookId: string) => {
    try {
      await removeOfflineBook(bookId);
      setOfflineMap((prev) => {
        const next = { ...prev };
        delete next[bookId];
        return next;
      });
    } catch {
      // ignore
    }
  }, []);

  const handleDownloadBook = useCallback(
    async (book: LibraryBook) => {
      if (downloadingIds[book.id]) return;
      setActionFeedback(null);
      setDownloadingIds((prev) => ({ ...prev, [book.id]: true }));
      try {
        await downloadBookPdf(book);
        setActionFeedback({
          type: 'ok',
          msg: bn
            ? `"${book.title}" ডাউনলোড সম্পন্ন হয়েছে।`
            : `"${book.title}" downloaded successfully.`,
        });
      } catch {
        setActionFeedback({
          type: 'err',
          msg: bn
            ? `"${book.title}" ডাউনলোড করা যায়নি — অনুগ্রহ করে পুনরায় চেষ্টা করুন।`
            : `Could not download "${book.title}".`,
        });
      } finally {
        setDownloadingIds((prev) => {
          const next = { ...prev };
          delete next[book.id];
          return next;
        });
      }
    },
    [bn, downloadingIds]
  );

  const scrollToCatalog = () => {
    catalogTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pageNumbers = useMemo(() => {
    const nums: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    for (let i = start; i <= end; i++) nums.push(i);
    return nums;
  }, [page, totalPages]);

  const bookshelfCount = favorites.length + offlineList.length;

  return (
    <div className="space-y-6 pb-8">
      {/* 1. Premium Library Hero & Smart Global Search */}
      <LibraryHero
        bn={bn}
        dark={dark}
        totalCatalogBooks={meta?.total || CATALOG_BOOK_COUNT}
        languagesCount={meta?.languages.length || 4}
        offlineCount={offlineList.length}
        offlineBytes={totalOfflineBytes}
        searchInput={searchInput}
        searchHistory={searchHistory}
        suggestions={suggestions}
        onSearchInputChange={setSearchInput}
        onSearchSubmit={(overrideQ) => {
          const q = (overrideQ ?? searchInput).trim();
          setSearchQuery(q);
          setPage(1);
          setViewMode('browse');
          if (q.length >= 2) {
            setSearchHistory(addLibrarySearchHistory(q));
          }
          scrollToCatalog();
        }}
        onClearSearch={() => {
          setSearchInput('');
          setSearchQuery('');
          setPage(1);
        }}
        onClearHistory={() => setSearchHistory(clearLibrarySearchHistory())}
        onSelectSuggestionBook={(book) => setDetailsBook(book)}
        onSelectSuggestionAuthor={(auth) => {
          setSearchInput('');
          setSearchQuery('');
          updateFilters({ author: auth });
          scrollToCatalog();
        }}
        onSelectSuggestionCategory={(catId) => {
          setSearchInput('');
          setSearchQuery('');
          updateFilters({ category25: catId, subcategory: '' });
          scrollToCatalog();
        }}
        onOpenBookshelf={() =>
          setViewMode((prev) => (prev === 'bookshelf' ? 'browse' : 'bookshelf'))
        }
      />

      {/* 2. Top Library Mode Switcher: Browse vs Personal Bookshelf */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('browse')}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer transition font-bengali ${
              viewMode === 'browse'
                ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                : dark
                  ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea] hover:border-[#d6b36a]/45'
                  : 'bg-[#ffffff] border-[#052e24]/15 text-[#052e24] hover:border-[#052e24]/30'
            }`}
          >
            <LibraryIcon className="w-4 h-4 text-[#d6b36a]" />
            <span>{bn ? 'গ্রন্থাগার ও ২৫টি বিভাগ' : 'Browse Library'}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('bookshelf')}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer transition font-bengali ${
              viewMode === 'bookshelf'
                ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                : dark
                  ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea] hover:border-[#d6b36a]/45'
                  : 'bg-[#ffffff] border-[#052e24]/15 text-[#052e24] hover:border-[#052e24]/30'
            }`}
          >
            <BookMarked className="w-4 h-4 text-[#d6b36a]" />
            <span>
              {bn ? 'আমার বুকশেলফ' : 'My Bookshelf'}
              {bookshelfCount > 0 ? ` (${bookshelfCount})` : ''}
            </span>
          </button>
        </div>

        {actionFeedback && (
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs flex items-center gap-2 ${
              actionFeedback.type === 'ok'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-red-500/35 bg-red-500/10 text-red-500'
            }`}
          >
            <span className="font-bengali">{actionFeedback.msg}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              aria-label={bn ? 'বার্তা বন্ধ করুন' : 'Dismiss'}
              className="cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 3A. Personal Bookshelf View */}
      {viewMode === 'bookshelf' ? (
        <BookshelfSection
          bn={bn}
          dark={dark}
          favorites={favorites}
          recentReads={recentReads}
          offlineMap={offlineMap}
          saveProgress={saveProgress}
          downloadingIds={downloadingIds}
          onRead={handleOpenReader}
          onOpenDetails={(b) => setDetailsBook(b)}
          onToggleFavorite={handleToggleFavorite}
          onSaveOffline={handleSaveOffline}
          onRemoveOffline={handleRemoveOffline}
          onDownload={handleDownloadBook}
          onBrowseLibrary={() => setViewMode('browse')}
        />
      ) : (
        <div className="space-y-7">
          {/* 3A-extra. Complete ibook.au Serial Options Directory (51 sections from ibook.au) */}
          {meta?.ibookSections && meta.ibookSections.length > 0 && (
            <section
              className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 ${
                dark
                  ? 'bg-[#0e1814] border-[#d6b36a]/25'
                  : 'bg-[#ffffff] border-[#052e24]/12'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h2 className="text-sm sm:text-base font-bold font-bengali flex items-center gap-2">
                    <LibraryIcon className="w-4 h-4 text-[#d6b36a]" />
                    <span>
                      {bn
                        ? `ibook.au সূচী ও সকল বিভাগ (${meta.ibookSections.length}টি অপশন · সিরিয়াল ক্রম)`
                        : `ibook.au Complete Index (${meta.ibookSections.length} Sections · Serial Order)`}
                    </span>
                  </h2>
                  <p className="text-[11px] opacity-70 font-bengali">
                    {bn
                      ? 'প্রতিটি অপশনের সব বই সিরিয়াল অনুযায়ী সাজানো এবং খণ্ডভিত্তিক বইগুলো এক জায়গায় রাখা হয়েছে।'
                      : 'Every section from ibook.au arranged serially with multi-volume books grouped together.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {filters.ibookSection && (
                    <button
                      type="button"
                      onClick={() => updateFilters({ ibookSection: '' })}
                      className="text-xs font-bold text-[#d6b36a] hover:underline cursor-pointer font-bengali"
                    >
                      {bn ? 'অপশন মুছুন' : 'Clear section'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAllIbookSections((v) => !v)}
                    className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-bold cursor-pointer font-bengali transition ${
                      dark
                        ? 'border-[#d6b36a]/30 bg-white/5 hover:bg-white/10 text-[#f0d99a]'
                        : 'border-[#052e24]/15 bg-[#f8f6f0] hover:bg-[#ebe5d8] text-[#052e24]'
                    }`}
                  >
                    {showAllIbookSections
                      ? bn
                        ? 'কম দেখুন'
                        : 'Show less'
                      : bn
                        ? `সব ${meta.ibookSections.length}টি দেখুন`
                        : `View all ${meta.ibookSections.length}`}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                {(showAllIbookSections
                  ? meta.ibookSections
                  : meta.ibookSections.slice(0, 15)
                ).map((sec) => {
                  const active = filters.ibookSection === sec.label;
                  return (
                    <button
                      key={sec.slug}
                      type="button"
                      onClick={() => {
                        updateFilters({
                          ibookSection: active ? '' : sec.label,
                          sourceTab: active ? 'all' : 'ibook',
                          category25: '',
                          subcategory: '',
                        });
                        scrollToCatalog();
                      }}
                      className={`text-left px-3 py-2 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                          : dark
                            ? 'bg-[#101b17] border-white/10 text-[#f5f2ea] hover:border-[#d6b36a]/45'
                            : 'bg-[#f8f6f0] border-[#052e24]/10 text-[#052e24] hover:border-[#052e24]/30'
                      }`}
                    >
                      <span className="text-xs font-semibold truncate font-bengali">{sec.label}</span>
                      <span
                        className={`text-[10px] font-bold tabular-nums shrink-0 ${
                          active ? 'text-[#f0d99a]' : 'opacity-60'
                        }`}
                      >
                        {sec.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3B. Complete 25 Primary Categories Directory */}
          <CategoryDirectory
            bn={bn}
            dark={dark}
            selectedCategory25={filters.category25}
            selectedSubcategory={filters.subcategory}
            categoryCounts={meta?.categoryCounts || {}}
            subcategoryCounts={meta?.subcategoryCounts || {}}
            onSelectCategory25={(catId) => {
              updateFilters({ category25: catId, subcategory: '', ibookSection: '' });
            }}
            onSelectSubcategory={(subId) => {
              updateFilters({ subcategory: subId, ibookSection: '' });
            }}
          />

          {/* 3C. Curated Collections Showcase (shown cleanly when exploring main view) */}
          {!hasNarrowFilter && page === 1 && filters.sourceTab === 'all' && (
            <CollectionsShowcase
              bn={bn}
              dark={dark}
              meta={meta}
              favorites={favoriteIdSet}
              offlineMap={offlineMap}
              saveProgress={saveProgress}
              downloadingIds={downloadingIds}
              onRead={handleOpenReader}
              onOpenDetails={(b) => setDetailsBook(b)}
              onToggleFavorite={handleToggleFavorite}
              onSaveOffline={handleSaveOffline}
              onRemoveOffline={handleRemoveOffline}
              onDownload={handleDownloadBook}
              onExploreCollection={(colId: LibraryCollectionId) => {
                updateFilters({ collection: colId, sourceTab: 'ibook' });
                scrollToCatalog();
              }}
            />
          )}

          {/* 3D. Advanced Filter Toolbar + Results Catalog */}
          <div ref={catalogTopRef} className="space-y-4 scroll-mt-4">
            <FilterToolbar
              bn={bn}
              dark={dark}
              filters={filters}
              searchQuery={searchQuery}
              meta={meta}
              totalResults={currentTotal}
              totalVolumes={filters.sourceTab === 'all' || filters.sourceTab === 'ibook' ? ibookTotalVolumes : undefined}
              visibleCount={visibleBooks.length}
              page={page}
              totalPages={totalPages}
              onUpdateFilters={updateFilters}
              onClearAll={clearAllFilters}
              onClearSearch={() => {
                setSearchInput('');
                setSearchQuery('');
                setPage(1);
              }}
            />

            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl border overflow-hidden animate-pulse ${
                      dark
                        ? 'bg-[#101b17] border-[#d6b36a]/15'
                        : 'bg-[#ffffff] border-[#052e24]/10'
                    }`}
                  >
                    <div className="aspect-[3/4] sm:aspect-[4/5] bg-black/15 dark:bg-white/5" />
                    <div className="p-3.5 space-y-2.5">
                      <div className="h-3 w-2/3 rounded bg-black/10 dark:bg-white/10" />
                      <div className="h-4 w-full rounded bg-black/15 dark:bg-white/15" />
                      <div className="h-3 w-1/2 rounded bg-black/10 dark:bg-white/10" />
                      <div className="h-9 w-full rounded-xl bg-black/10 dark:bg-white/10 mt-2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleBooks.length === 0 ? (
              <div
                className={`rounded-2xl border p-10 sm:p-14 text-center space-y-3 ${
                  dark
                    ? 'bg-[#101b17] border-[#d6b36a]/20'
                    : 'bg-[#ffffff] border-[#052e24]/10'
                }`}
              >
                <BookOpen className="w-10 h-10 mx-auto text-[#d6b36a] opacity-75" />
                <h3 className="text-base font-bold font-bengali">
                  {bn ? 'আপনার অনুসন্ধান বা ফিল্টারের সাথে মিল পাওয়া যায়নি' : 'No Matching Books Found'}
                </h3>
                <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto font-bengali">
                  {bn
                    ? 'অনুগ্রহ করে ভিন্ন বানান, অন্য ভাষা অথবা ফিল্টার পরিবর্তন করে পুনরায় চেষ্টা করুন।'
                    : 'Try adjusting your keywords, selecting another language, or clearing active filters.'}
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{bn ? 'সব ফিল্টার মুছুন' : 'Clear All Filters'}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {visibleBooks.map((book) => {
                  const offlineMeta = offlineMap[book.id];
                  return (
                    <BookCard
                      key={book.id}
                      book={book}
                      bn={bn}
                      dark={dark}
                      isSaved={Boolean(offlineMeta)}
                      offlineSize={offlineMeta?.sizeBytes}
                      isSaving={saveProgress[book.id] !== undefined}
                      savePct={saveProgress[book.id] ?? 0}
                      isDownloading={Boolean(downloadingIds[book.id])}
                      isFavorite={favoriteIdSet.has(book.id)}
                      lastPage={getBookLastPage(book.id)}
                      onRead={() => handleOpenReader(book)}
                      onOpenDetails={() => setDetailsBook(book)}
                      onToggleFavorite={() => handleToggleFavorite(book)}
                      onSaveOffline={() => handleSaveOffline(book)}
                      onRemoveOffline={() => handleRemoveOffline(book.id)}
                      onDownload={() => handleDownloadBook(book)}
                    />
                  );
                })}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    scrollToCatalog();
                  }}
                  className={`inline-flex items-center justify-center gap-1 min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer ${
                    dark
                      ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                      : 'bg-[#ffffff] border-black/10 text-[#052e24]'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{bn ? 'আগের পাতা' : 'Previous'}</span>
                </button>

                {pageNumbers.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setPage(n);
                      scrollToCatalog();
                    }}
                    className={`min-w-[40px] min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-bold tabular-nums cursor-pointer transition ${
                      n === page
                        ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                        : dark
                          ? 'bg-[#101b17] border-white/10 text-[#a8b3aa] hover:border-[#d6b36a]/40'
                          : 'bg-[#ffffff] border-black/10 text-[#052e24] hover:border-[#052e24]/30'
                    }`}
                  >
                    {n}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    scrollToCatalog();
                  }}
                  className={`inline-flex items-center justify-center gap-1 min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer ${
                    dark
                      ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                      : 'bg-[#ffffff] border-black/10 text-[#052e24]'
                  }`}
                >
                  <span>{bn ? 'পরের পাতা' : 'Next'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Book Details Accession Modal */}
      {detailsBook && (
        <BookDetailsModal
          book={detailsBook}
          bn={bn}
          dark={dark}
          isFavorite={favoriteIdSet.has(detailsBook.id)}
          isSaved={Boolean(offlineMap[detailsBook.id])}
          offlineSize={offlineMap[detailsBook.id]?.sizeBytes}
          offlineMap={offlineMap}
          isSaving={saveProgress[detailsBook.id] !== undefined}
          savePct={saveProgress[detailsBook.id] ?? 0}
          isDownloading={Boolean(downloadingIds[detailsBook.id])}
          lastPage={getBookLastPage(detailsBook.id)}
          onClose={() => setDetailsBook(null)}
          onRead={handleOpenReader}
          onOpenRelated={(nextBook) => setDetailsBook(nextBook)}
          onToggleFavorite={handleToggleFavorite}
          onSaveOffline={handleSaveOffline}
          onRemoveOffline={handleRemoveOffline}
          onDownload={handleDownloadBook}
        />
      )}

      {/* Fullscreen Continuous-Scroll Online PDF Reader */}
      {activeBook && (
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="fixed inset-0 z-50 bg-[#f8f6f0] dark:bg-[#080f0d] flex flex-col items-center justify-center gap-3 font-bengali text-sm text-[var(--nq-brand)]"
            >
              <span className="w-8 h-8 rounded-full border-2 border-[var(--nq-border)] border-t-[var(--nq-brand)] animate-spin" />
              <span>{uiLang === 'bn' ? 'পিডিএফ রিডার লোড হচ্ছে…' : 'Loading PDF reader…'}</span>
            </div>
          }
        >
          <PdfBookReader
            book={activeBook}
            uiLang={uiLang}
            dark={dark}
            isOfflineSaved={Boolean(offlineMap[activeBook.id])}
            offlineMeta={offlineMap[activeBook.id]}
            isFavorite={favoriteIdSet.has(activeBook.id)}
            onToggleFavorite={() => handleToggleFavorite(activeBook)}
            onProgressUpdated={(currentPage, totalPgs) => {
              updateRecentBookPages(activeBook.id, currentPage, totalPgs);
              setRecentReads(listRecentlyReadBooks());
            }}
            onClose={() => setActiveBook(null)}
            onOfflineChanged={(metaSaved, bookId) => {
              setOfflineMap((prev) => {
                const next = { ...prev };
                if (metaSaved) next[bookId] = metaSaved;
                else delete next[bookId];
                return next;
              });
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
