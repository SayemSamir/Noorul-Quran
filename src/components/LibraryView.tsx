import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  HardDrive,
  Library,
  Loader2,
  Search,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { FEATURED_ALISLAM_BOOKS } from '../data/featuredLibraryBooks';
import { apiUrl, detectBackendAvailable, isNativeApp, markBackendUnavailable } from '../lib/apiBase';
import { searchClientAlislam, searchClientDi, searchClientIbook } from '../lib/clientLibrary';
import {
  downloadBookPdf,
  formatBytes,
  getBookLastPage,
  getCoverCandidates,
  listOfflineBooks,
  removeOfflineBook,
  saveBookOffline,
} from '../lib/offlineLibrary';
import type { LibraryBook, OfflineBookMeta, UiLang } from '../types';
import { PdfBookReader } from './PdfBookReader';

type SourceTab = 'all' | 'dawateislami' | 'ibook' | 'alislam' | 'offline';
type LangFilter = 'all' | 'bn' | 'en' | 'ur' | 'ar';

interface LibraryViewProps {
  uiLang: UiLang;
  dark: boolean;
}

// Verified numeric category IDs directly from dawateislami.net/bookslibrary
const DI_CATEGORIES = [
  { id: '', labelBn: 'সব বিষয়', labelEn: 'All' },
  { id: '3', labelBn: 'কুরআন ও তাফসীর', labelEn: 'Quran & Tafseer' },
  { id: '4', labelBn: 'হাদীস', labelEn: 'Hadith' },
  { id: '6', labelBn: 'সীরাত', labelEn: 'Seerat' },
  { id: '5', labelBn: 'ফিকহ', labelEn: 'Fiqh' },
  { id: '2', labelBn: 'আকাইদ', labelEn: 'Aqaid' },
  { id: '7', labelBn: 'তাসাওউফ', labelEn: 'Tasawwuf' },
  { id: '10', labelBn: 'আখলাক', labelEn: 'Ethics' },
  { id: '19', labelBn: 'ফাযায়েল', labelEn: 'Virtues' },
  { id: '45', labelBn: 'সাপ্তাহিক রিসালা', labelEn: 'Weekly Booklets' },
  { id: '24', labelBn: 'মাসিক ফয়যানে মদীনা', labelEn: 'Monthly Magazine' },
];

const IBOOK_CATEGORIES = [
  { id: '', labelBn: 'সব বিষয়', labelEn: 'All' },
  { id: 'Quran & Tafseer', labelBn: 'কুরআন ও তাফসীর', labelEn: 'Quran & Tafseer' },
  { id: 'Hadith', labelBn: 'হাদীস', labelEn: 'Hadith' },
  { id: 'Seerat', labelBn: 'সীরাত', labelEn: 'Seerat' },
  { id: 'Aqaid', labelBn: 'আক্বীদাহ', labelEn: 'Aqaid' },
  { id: 'Fiqh', labelBn: 'ফিকহ', labelEn: 'Fiqh' },
  { id: 'Ibadah', labelBn: 'ইবাদত', labelEn: 'Ibadah' },
  { id: 'Dawah', labelBn: 'দাওয়াহ', labelEn: 'Dawah' },
  { id: 'Biography', labelBn: 'জীবনী', labelEn: 'Biography' },
  { id: 'Economy', labelBn: 'অর্থনীতি', labelEn: 'Economy' },
  { id: 'State & History', labelBn: 'রাষ্ট্র ও ইতিহাস', labelEn: 'State & History' },
  { id: 'Family & Society', labelBn: 'সমাজ ও পরিবার', labelEn: 'Family & Society' },
  { id: 'Movement & Org', labelBn: 'আন্দোলন ও সংগঠন', labelEn: 'Movement & Org' },
];

export function LibraryView({ uiLang, dark }: LibraryViewProps) {
  const bn = uiLang === 'bn';

  const [sourceTab, setSourceTab] = useState<SourceTab>('all');
  const [langFilter, setLangFilter] = useState<LangFilter>('bn');
  const [category, setCategory] = useState<string>('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [diBooks, setDiBooks] = useState<LibraryBook[]>([]);
  const [diTotal, setDiTotal] = useState(0);
  const [diLoading, setDiLoading] = useState(false);
  const [diError, setDiError] = useState<string | null>(null);

  const [alislamBooks, setAlislamBooks] = useState<LibraryBook[]>(FEATURED_ALISLAM_BOOKS);
  const [alislamTotal, setAlislamTotal] = useState(1580);
  const [alislamLoading, setAlislamLoading] = useState(false);

  const [ibookBooks, setIbookBooks] = useState<LibraryBook[]>([]);
  const [ibookTotal, setIbookTotal] = useState(241);
  const [ibookLoading, setIbookLoading] = useState(false);
  const [ibookCategory, setIbookCategory] = useState<string>('');

  const [offlineMap, setOfflineMap] = useState<Record<string, OfflineBookMeta>>({});
  const [saveProgress, setSaveProgress] = useState<Record<string, number>>({});
  const [downloadingIds, setDownloadingIds] = useState<Record<string, boolean>>({});
  const [actionFeedback, setActionFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );
  const [activeBook, setActiveBook] = useState<LibraryBook | null>(null);

  // Load saved offline books from IndexedDB
  useEffect(() => {
    listOfflineBooks().then((list) => {
      const next: Record<string, OfflineBookMeta> = {};
      for (const item of list) next[item.book.id] = item;
      setOfflineMap(next);
    });
  }, []);

  const offlineList = useMemo(() => {
    return Object.values(offlineMap).sort((a, b) =>
      (b.savedAt || '').localeCompare(a.savedAt || '')
    );
  }, [offlineMap]);

  const totalOfflineBytes = useMemo(
    () => offlineList.reduce((sum, x) => sum + (x.sizeBytes || 0), 0),
    [offlineList]
  );

  // Fetch Dawat-e-Islami live books (server proxy OR direct CORS / CapacitorHttp)
  const fetchDiBooks = useCallback(async () => {
    setDiLoading(true);
    setDiError(null);
    const ps = sourceTab === 'all' ? 12 : 24;
    try {
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        const params = new URLSearchParams({
          q: searchQuery,
          lang: langFilter,
          category,
          page: String(page),
          ps: String(ps),
        });
        const r = await fetch(apiUrl(`/api/library/di/search?${params.toString()}`));
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (r.ok && ct.includes('application/json')) {
          const data = (await r.json()) as { total: number; books: LibraryBook[] };
          setDiBooks(data.books || []);
          setDiTotal(data.total || 0);
          return;
        }
        if (ct.includes('text/html')) markBackendUnavailable();
      }

      // On native Android/iOS APK, CapacitorHttp bypasses WebView CORS
      if (isNativeApp()) {
        const directData = await searchClientDi({
          q: searchQuery,
          lang: langFilter,
          category,
          page,
          ps,
        });
        setDiBooks(directData.books || []);
        setDiTotal(directData.total || 0);
        return;
      }

      setDiBooks([]);
      setDiTotal(0);
      if (sourceTab === 'dawateislami') {
        setDiError(
          bn
            ? 'ক্লাসিক অনলাইন সংগ্রহ এই ব্রাউজার মোডে সরাসরি অ্যাক্সেসযোগ্য নয়। বাংলা ও আর্কাইভ সংগ্রহ সম্পূর্ণ সচল রয়েছে।'
            : 'Classic online catalog is not directly accessible in static browser mode. Bangla & Archive collections remain active.'
        );
      }
    } catch {
      if (sourceTab === 'dawateislami') {
        setDiError(
          bn
            ? 'ক্লাসিক অনলাইন সংগ্রহের সাথে সংযোগ করা যায়নি। বাংলা ও অফলাইন সংগ্রহ দেখা যাচ্ছে।'
            : 'Could not reach the Classic online catalog. Other collections & saved books remain available.'
        );
      }
      setDiBooks([]);
      setDiTotal(0);
    } finally {
      setDiLoading(false);
    }
  }, [searchQuery, langFilter, category, page, sourceTab, bn]);

  useEffect(() => {
    if (sourceTab === 'dawateislami' || sourceTab === 'all') {
      fetchDiBooks();
    }
  }, [sourceTab, fetchDiBooks]);

  // Fetch Al Islam Digital Library (server catalog OR featured archive catalog)
  const fetchAlislamBooks = useCallback(async () => {
    setAlislamLoading(true);
    const effectiveLang = langFilter;
    const ps = sourceTab === 'all' ? 6 : 18;
    try {
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        const params = new URLSearchParams({
          q: searchQuery,
          lang: effectiveLang,
          page: String(page),
          ps: String(ps),
        });
        const r = await fetch(apiUrl(`/api/library/alislam/search?${params.toString()}`));
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (r.ok && ct.includes('application/json')) {
          const data = (await r.json()) as { total: number; books: LibraryBook[] };
          const fetched = data.books || [];

          if (sourceTab === 'alislam' && !searchQuery && page === 1 && langFilter === 'all') {
            const seen = new Set<string>();
            const merged: LibraryBook[] = [];
            for (const b of [...FEATURED_ALISLAM_BOOKS, ...fetched]) {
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
        lang: effectiveLang,
        page,
        ps,
      });
      setAlislamBooks(fallback.books);
      setAlislamTotal(fallback.total);
    } catch {
      const fallback = searchClientAlislam({
        q: searchQuery,
        lang: effectiveLang,
        page,
        ps,
      });
      setAlislamBooks(fallback.books);
      setAlislamTotal(fallback.total);
    } finally {
      setAlislamLoading(false);
    }
  }, [searchQuery, page, langFilter, sourceTab]);

  useEffect(() => {
    if (sourceTab === 'alislam' || sourceTab === 'all') {
      fetchAlislamBooks();
    }
  }, [sourceTab, fetchAlislamBooks]);

  // Fetch Bangla & English curated collection (server API OR offline /data/ibook-catalog.json)
  const fetchIbookBooks = useCallback(async () => {
    if (langFilter === 'ur' || langFilter === 'ar') {
      setIbookBooks([]);
      setIbookTotal(0);
      setIbookLoading(false);
      return;
    }
    setIbookLoading(true);
    const activeCat = sourceTab === 'ibook' ? ibookCategory : '';
    const ps = sourceTab === 'all' ? 12 : 24;
    try {
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        const params = new URLSearchParams({
          q: searchQuery,
          lang: langFilter,
          category: activeCat,
          page: String(page),
          ps: String(ps),
        });
        const r = await fetch(apiUrl(`/api/library/ibook/search?${params.toString()}`));
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (r.ok && ct.includes('application/json')) {
          const data = (await r.json()) as { total: number; books: LibraryBook[] };
          setIbookBooks(data.books || []);
          setIbookTotal(data.total || 0);
          return;
        }
        if (ct.includes('text/html')) markBackendUnavailable();
      }

      const clientRes = await searchClientIbook({
        q: searchQuery,
        lang: langFilter,
        category: activeCat,
        page,
        ps,
      });
      setIbookBooks(clientRes.books);
      setIbookTotal(clientRes.total);
    } catch {
      setIbookBooks([]);
      setIbookTotal(0);
    } finally {
      setIbookLoading(false);
    }
  }, [searchQuery, langFilter, ibookCategory, page, sourceTab]);

  useEffect(() => {
    if (sourceTab === 'ibook' || sourceTab === 'all') {
      fetchIbookBooks();
    }
  }, [sourceTab, fetchIbookBooks]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  };

  const handleSaveOffline = async (book: LibraryBook) => {
    if (saveProgress[book.id] !== undefined) return;
    setActionFeedback(null);
    setSaveProgress((prev) => ({ ...prev, [book.id]: 5 }));
    try {
      const meta = await saveBookOffline(book, (pct) => {
        setSaveProgress((prev) => ({ ...prev, [book.id]: pct }));
      });
      setOfflineMap((prev) => ({ ...prev, [book.id]: meta }));
      setActionFeedback({
        type: 'ok',
        msg: bn
          ? `"${book.title}" অফলাইনে সংরক্ষিত হয়েছে (${formatBytes(meta.sizeBytes)})`
          : `"${book.title}" saved offline (${formatBytes(meta.sizeBytes)})`,
      });
    } catch {
      setActionFeedback({
        type: 'err',
        msg: bn
          ? `"${book.title}" অফলাইনে সংরক্ষণ করা যায়নি। পুনরায় চেষ্টা করুন।`
          : `Could not save "${book.title}" offline.`,
      });
    } finally {
      setSaveProgress((prev) => {
        const next = { ...prev };
        delete next[book.id];
        return next;
      });
    }
  };

  const handleDownloadBook = async (book: LibraryBook) => {
    if (downloadingIds[book.id]) return;
    setActionFeedback(null);
    setDownloadingIds((prev) => ({ ...prev, [book.id]: true }));
    try {
      await downloadBookPdf(book);
      setActionFeedback({
        type: 'ok',
        msg: bn
          ? `"${book.title}" ডাউনলোড সম্পন্ন হয়েছে।`
          : `"${book.title}" downloaded successfully.`,
      });
    } catch {
      setActionFeedback({
        type: 'err',
        msg: bn
          ? `"${book.title}" ডাউনলোড করা যায়নি — পুনরায় চেষ্টা করুন।`
          : `Could not download "${book.title}".`,
      });
    } finally {
      setDownloadingIds((prev) => {
        const next = { ...prev };
        delete next[book.id];
        return next;
      });
    }
  };

  const handleRemoveOffline = async (bookId: string) => {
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
  };

  const visibleBooks = useMemo(() => {
    if (sourceTab === 'offline') {
      const q = searchQuery.toLowerCase();
      return offlineList
        .map((x) => x.book)
        .filter(
          (b) =>
            !q ||
            b.title.toLowerCase().includes(q) ||
            b.description.toLowerCase().includes(q)
        );
    }
    if (sourceTab === 'dawateislami') return diBooks;
    if (sourceTab === 'ibook') return ibookBooks;
    if (sourceTab === 'alislam') return alislamBooks;
    // 'all': show FULL current page from all three sources (12 DI + 6 iBook + 6 Al Islam = 24 per page!)
    const seen = new Set<string>();
    const combined: LibraryBook[] = [];
    for (const b of [...diBooks, ...ibookBooks, ...alislamBooks]) {
      if (!seen.has(b.id)) {
        seen.add(b.id);
        combined.push(b);
      }
    }
    return combined;
  }, [sourceTab, diBooks, ibookBooks, alislamBooks, offlineList, searchQuery]);

  const currentTotal =
    sourceTab === 'dawateislami'
      ? diTotal
      : sourceTab === 'ibook'
        ? ibookTotal
        : sourceTab === 'alislam'
          ? alislamTotal
          : sourceTab === 'offline'
            ? offlineList.length
            : diTotal + ibookTotal + alislamTotal;

  const totalPages =
    sourceTab === 'dawateislami'
      ? Math.max(1, Math.ceil(diTotal / 24))
      : sourceTab === 'ibook'
        ? Math.max(1, Math.ceil(ibookTotal / 24))
        : sourceTab === 'alislam'
          ? Math.max(1, Math.ceil(alislamTotal / 18))
          : sourceTab === 'offline'
            ? 1
            : Math.max(
                1,
                Math.ceil(diTotal / 12),
                Math.ceil(ibookTotal / 12),
                Math.ceil(alislamTotal / 6)
              );
  const isLoading =
    (sourceTab === 'dawateislami' && diLoading) ||
    (sourceTab === 'ibook' && ibookLoading) ||
    (sourceTab === 'alislam' && alislamLoading) ||
    (sourceTab === 'all' && diLoading && ibookLoading && alislamLoading);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section
        className={`rounded-2xl border p-5 sm:p-6 ${
          dark
            ? 'bg-gradient-to-br from-[#052e24] to-[#123d2e] border-[#d6b36a]/25 text-[#f5f2ea]'
            : 'bg-gradient-to-br from-[#0b4635] to-[#080f0d] border-[#d6b36a]/35 text-[#f5f2ea]'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2 text-[#f0d99a]">
              <Library className="w-6 h-6 text-[#d6b36a]" />
              {bn ? 'ইসলামিক বইয়ের লাইব্রেরি' : 'Islamic Books Library'}
            </h2>
            <p className="text-xs sm:text-sm text-[#a8b3aa] font-bengali max-w-2xl">
              {bn
                ? 'কুরআন, তাফসীর, হাদীস, সীরাত, ফিকহ ও ইসলামী জ্ঞানের হাজারো বই সরাসরি স্ক্রল করে আসল পৃষ্ঠায় পড়ুন, PDF ডাউনলোড করুন অথবা অফলাইনে সংরক্ষণ করে ইন্টারনেট ছাড়াই পড়ুন।'
                : 'Read thousands of Quran, Tafsir, Hadith, Seerat, and Fiqh books directly in continuous-scroll pages, download verified PDFs, or save them for offline reading.'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSourceTab('offline');
                setPage(1);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-[#d6b36a]/30 text-xs font-semibold text-[#f5f2ea] cursor-pointer"
            >
              <WifiOff className="w-4 h-4 text-[#f0d99a]" />
              <span>
                {bn
                  ? `অফলাইন (${offlineList.length}) · ${formatBytes(totalOfflineBytes)}`
                  : `Offline (${offlineList.length}) · ${formatBytes(totalOfflineBytes)}`}
              </span>
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="mt-4 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a8b3aa]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                bn
                  ? 'বইয়ের নাম বা বিষয় লিখে খুঁজুন (যেমন: নামায, কুরআন, bukhari, seerat)...'
                  : 'Search books by title or topic (e.g. wudu, quran, bukhari, seerat)...'
              }
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-[#a8b3aa] focus:outline-none focus:border-[#d6b36a]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                  setPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a8b3aa] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] font-bold text-sm cursor-pointer shrink-0"
          >
            {bn ? 'খুঁজুন' : 'Search'}
          </button>
        </form>
      </section>

      {/* Cohesive Filter Toolbar */}
      <div
        className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 ${
          dark ? 'bg-[#101b17] border-[#d6b36a]/20' : 'bg-[#ffffff] border-[#052e24]/10'
        }`}
      >
        {/* Source Tabs + Language Filter */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:flex-wrap pb-0.5 lg:pb-0">
            {(
              [
                {
                  id: 'all',
                  bn: `সব বই`,
                  en: 'All Sources',
                },
                {
                  id: 'dawateislami',
                  bn: `ক্লাসিক সংগ্রহ`,
                  en: 'Classic Collection',
                },
                {
                  id: 'ibook',
                  bn: `বাংলা সংগ্রহ`,
                  en: 'Bangla Collection',
                },
                {
                  id: 'alislam',
                  bn: `আর্কাইভ সংগ্রহ`,
                  en: 'Archive Collection',
                },
                {
                  id: 'offline',
                  bn: `অফলাইন (${offlineList.length})`,
                  en: `Saved Offline (${offlineList.length})`,
                },
              ] as Array<{ id: SourceTab; bn: string; en: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSourceTab(t.id);
                  setPage(1);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  sourceTab === t.id
                    ? 'bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/50 shadow-xs'
                    : dark
                      ? 'bg-[#080f0d] text-[#a8b3aa] border border-white/10 hover:border-[#d6b36a]/40'
                      : 'bg-[#f8f6f0] text-[#052e24] border border-black/8 hover:border-[#d6b36a]/40'
                }`}
              >
                {bn ? t.bn : t.en}
              </button>
            ))}
          </div>

          {sourceTab !== 'offline' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:flex-wrap pb-0.5 lg:pb-0">
              {(
                [
                  { code: 'all', label: bn ? 'সব ভাষা' : 'All Languages' },
                  { code: 'bn', label: 'বাংলা' },
                  { code: 'en', label: 'English' },
                  { code: 'ur', label: 'اردو' },
                  { code: 'ar', label: 'العربية' },
                ] as Array<{ code: LangFilter; label: string }>
              ).map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLangFilter(l.code);
                    setPage(1);
                  }}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    langFilter === l.code
                      ? 'bg-[#d6b36a] text-[#052e24]'
                      : dark
                        ? 'bg-white/5 text-[#a8b3aa] border border-white/10 hover:bg-white/10'
                        : 'bg-[#f8f6f0] text-[#052e24] border border-black/8 hover:bg-[#ebe5d8]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Category Filters */}
        {(sourceTab === 'dawateislami' || sourceTab === 'all') && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:flex-wrap pt-2.5 border-t border-current/8">
            {DI_CATEGORIES.map((c) => (
              <button
                key={c.id || 'all'}
                type="button"
                onClick={() => {
                  setCategory(c.id);
                  setPage(1);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  category === c.id
                    ? dark
                      ? 'bg-[#0b4635] text-[#f0d99a] border border-[#d6b36a]/40'
                      : 'bg-[#052e24] text-[#f5f2ea]'
                    : dark
                      ? 'bg-white/5 text-[#a8b3aa] hover:bg-white/10'
                      : 'bg-[#f1ede2] text-[#052e24]/80 hover:bg-[#e3dcc9]'
                }`}
              >
                {bn ? c.labelBn : c.labelEn}
              </button>
            ))}
          </div>
        )}

        {sourceTab === 'ibook' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:flex-wrap pt-2.5 border-t border-current/8">
            {IBOOK_CATEGORIES.map((c) => (
              <button
                key={c.id || 'all'}
                type="button"
                onClick={() => {
                  setIbookCategory(c.id);
                  setPage(1);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  ibookCategory === c.id
                    ? dark
                      ? 'bg-[#0b4635] text-[#f0d99a] border border-[#d6b36a]/40'
                      : 'bg-[#052e24] text-[#f5f2ea]'
                    : dark
                      ? 'bg-white/5 text-[#a8b3aa] hover:bg-white/10'
                      : 'bg-[#f1ede2] text-[#052e24]/80 hover:bg-[#e3dcc9]'
                }`}
              >
                {bn ? c.labelBn : c.labelEn}
              </button>
            ))}
          </div>
        )}
      </div>

      {actionFeedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs flex items-center justify-between gap-2 ${
            actionFeedback.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-500'
          }`}
        >
          <span>{actionFeedback.msg}</span>
          <button type="button" onClick={() => setActionFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {diError && sourceTab === 'dawateislami' && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-600 dark:text-amber-300">
          {diError}
        </div>
      )}

      {/* Results Count */}
      {sourceTab === 'offline' ? (
        <div
          className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
            dark ? 'bg-[#101b17] border-[#d6b36a]/20' : 'bg-[#ffffff] border-[#052e24]/10'
          }`}
        >
          <span className="font-semibold flex items-center gap-1.5">
            <HardDrive className="w-4 h-4 text-[#d6b36a]" />
            {bn
              ? `মোট ${offlineList.length}টি বই অফলাইনে সংরক্ষিত (${formatBytes(totalOfflineBytes)})`
              : `${offlineList.length} books saved offline (${formatBytes(totalOfflineBytes)})`}
          </span>
          <span className="opacity-70">
            {bn ? 'ইন্টারনেট ছাড়াই যেকোনো সময় পড়ুন' : 'Available anytime without internet'}
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs opacity-75 px-0.5 font-bengali">
          <span>
            {bn
              ? `পাতা ${page}/${totalPages} · প্রদর্শিত ${visibleBooks.length}টি বই`
              : `Page ${page}/${totalPages} · Showing ${visibleBooks.length} books`}
            {currentTotal > 0 &&
              (bn
                ? ` (মোট ${currentTotal.toLocaleString()}টি)`
                : ` (of ${currentTotal.toLocaleString()})`)}
          </span>
        </div>
      )}

      {/* Book Grid */}
      {isLoading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 opacity-75">
          <Loader2 className="w-8 h-8 animate-spin text-[#d6b36a]" />
          <p className="text-sm font-medium">{bn ? 'বই লোড হচ্ছে...' : 'Loading books...'}</p>
        </div>
      ) : visibleBooks.length === 0 ? (
        <div
          className={`rounded-2xl border p-12 text-center space-y-2 ${
            dark ? 'bg-[#101b17] border-[#d6b36a]/20' : 'bg-[#ffffff] border-[#052e24]/10'
          }`}
        >
          <BookOpen className="w-10 h-10 mx-auto text-[#d6b36a] opacity-70" />
          <p className="font-bold text-sm">
            {sourceTab === 'offline'
              ? bn
                ? 'এখনও কোনো বই অফলাইনে সংরক্ষণ করা হয়নি।'
                : 'No books saved offline yet.'
              : bn
                ? 'কোনো বই পাওয়া যায়নি। অন্য শব্দ বা ভাষা দিয়ে খুঁজুন।'
                : 'No books found. Try a different keyword or language.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5">
          {visibleBooks.map((book) => {
            const offlineMeta = offlineMap[book.id];
            const isSaved = Boolean(offlineMeta);
            const pct = saveProgress[book.id];
            const isSaving = pct !== undefined;
            const isDownloading = Boolean(downloadingIds[book.id]);
            const lastPage = getBookLastPage(book.id);

            return (
              <BookCard
                key={book.id}
                book={book}
                bn={bn}
                dark={dark}
                isSaved={isSaved}
                offlineSize={offlineMeta?.sizeBytes}
                isSaving={isSaving}
                savePct={pct ?? 0}
                isDownloading={isDownloading}
                lastPage={lastPage}
                onRead={() => setActiveBook(book)}
                onSaveOffline={() => handleSaveOffline(book)}
                onRemoveOffline={() => handleRemoveOffline(book.id)}
                onDownload={() => handleDownloadBook(book)}
              />
            );
          })}
        </div>
      )}

      {/* Pagination across ALL tabs */}
      {sourceTab !== 'offline' && totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`inline-flex items-center justify-center gap-1 min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer ${
              dark
                ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                : 'bg-[#ffffff] border-black/10 text-[#052e24]'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            {bn ? 'আগের পাতা' : 'Previous'}
          </button>
          <span className="text-xs font-semibold opacity-80 tabular-nums">
            {bn ? `পাতা ${page} / ${totalPages}` : `Page ${page} / ${totalPages}`}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`inline-flex items-center justify-center gap-1 min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer ${
              dark
                ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                : 'bg-[#ffffff] border-black/10 text-[#052e24]'
            }`}
          >
            {bn ? 'পরের পাতা' : 'Next'}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Fullscreen Continuous-Scroll Real-Page PDF Reader */}
      {activeBook && (
        <PdfBookReader
          book={activeBook}
          uiLang={uiLang}
          dark={dark}
          isOfflineSaved={Boolean(offlineMap[activeBook.id])}
          offlineMeta={offlineMap[activeBook.id]}
          onClose={() => setActiveBook(null)}
          onOfflineChanged={(meta, bookId) => {
            setOfflineMap((prev) => {
              const next = { ...prev };
              if (meta) next[bookId] = meta;
              else delete next[bookId];
              return next;
            });
          }}
        />
      )}
    </div>
  );
}

interface BookCardProps {
  book: LibraryBook;
  bn: boolean;
  dark: boolean;
  isSaved: boolean;
  offlineSize?: number;
  isSaving: boolean;
  savePct: number;
  isDownloading: boolean;
  lastPage: number;
  onRead: () => void;
  onSaveOffline: () => void;
  onRemoveOffline: () => void;
  onDownload: () => void;
}

function BookCard({
  book,
  bn,
  dark,
  isSaved,
  offlineSize,
  isSaving,
  savePct,
  isDownloading,
  lastPage,
  onRead,
  onSaveOffline,
  onRemoveOffline,
  onDownload,
}: BookCardProps) {
  const coverCandidates = useMemo(() => getCoverCandidates(book.coverUrl), [book.coverUrl]);
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [book.id, book.coverUrl]);

  const coverSrc = coverCandidates[candidateIdx] || '';
  const imgFailed = !coverSrc;

  return (
    <article
      className={`rounded-2xl border overflow-hidden h-full flex flex-col transition-all hover:shadow-lg hover:-translate-y-0.5 ${
        dark
          ? 'bg-[#101b17] border-[#d6b36a]/20 hover:border-[#d6b36a]/50'
          : 'bg-[#ffffff] border-[#052e24]/10 hover:border-[#052e24]/30'
      }`}
    >
      {/* Cover + Badges */}
      <button
        type="button"
        onClick={onRead}
        className="relative aspect-[3/4] lg:aspect-[4/5] w-full overflow-hidden bg-[#101b17] group cursor-pointer text-left"
      >
        {!imgFailed && coverSrc ? (
          <img
            src={coverSrc}
            alt={book.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setCandidateIdx((prev) => prev + 1)}
            className="w-full h-full object-contain p-2.5 transition-transform duration-300 group-hover:scale-105 bg-gradient-to-b from-[#0b4635] to-[#080f0d]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#0b4635] to-[#080f0d] text-[#f0d99a]">
            <BookOpen className="w-10 h-10 mb-2 opacity-80" />
            <span className="text-xs font-bold line-clamp-3 font-bengali">{book.title}</span>
          </div>
        )}

        <div className="absolute top-2 right-2 flex items-center gap-1">
          <span className="px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-semibold">
            {book.language}
          </span>
        </div>

        {isSaved && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600/95 text-white text-[10px] font-bold shadow">
            <CheckCircle2 className="w-3 h-3" />
            {bn ? 'অফলাইন' : 'Offline'} {offlineSize ? `· ${formatBytes(offlineSize)}` : ''}
          </span>
        )}
      </button>

      {/* Details */}
      <div className="p-3.5 flex-1 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-[10px] opacity-70">
          <span className="truncate font-medium">{book.category}</span>
          {book.totalPages > 0 && (
            <span className="shrink-0">
              {book.totalPages} {bn ? 'পৃষ্ঠা' : 'pages'}
            </span>
          )}
        </div>

        <h3 className="font-bold text-sm leading-snug line-clamp-2 font-bengali min-h-[2.4rem]">
          {book.title}
        </h3>

        {book.description && (
          <p className="text-[11px] opacity-75 line-clamp-2 font-bengali leading-relaxed">
            {book.description}
          </p>
        )}

        {lastPage > 1 && (
          <p className="text-[10px] font-semibold text-[#d6b36a]">
            {bn ? `সর্বশেষ পঠিত: পৃষ্ঠা ${lastPage}` : `Last read: page ${lastPage}`}
          </p>
        )}

        {/* Offline Download Progress */}
        {isSaving && (
          <div className="space-y-1">
            <div className="h-1.5 rounded-full bg-black/15 overflow-hidden">
              <div
                className="h-full bg-[#d6b36a] transition-all duration-150"
                style={{ width: `${Math.max(8, savePct)}%` }}
              />
            </div>
            <p className="text-[10px] opacity-75 text-right">{savePct}%</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-auto pt-2 flex items-center gap-2 xl:gap-1.5">
          <button
            type="button"
            onClick={onRead}
            className="flex-1 min-h-[42px] xl:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#052e24] hover:bg-[#0b4635] text-[#f0d99a] border border-[#d6b36a]/30 text-xs font-bold cursor-pointer transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {lastPage > 1
              ? bn
                ? 'পড়া চালিয়ে যান'
                : 'Continue'
              : bn
                ? 'অ্যাপে পড়ুন'
                : 'Read'}
          </button>

          {isSaved ? (
            <button
              type="button"
              onClick={onRemoveOffline}
              aria-label={bn ? 'অফলাইন কপি মুছুন' : 'Remove offline copy'}
              title={bn ? 'অফলাইন কপি মুছুন' : 'Remove offline copy'}
              className="w-11 h-11 xl:w-9 xl:h-9 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-red-500/15 hover:border-red-500/40 text-emerald-500 hover:text-red-500 flex items-center justify-center shrink-0 cursor-pointer transition"
            >
              <Trash2 className="w-4 h-4 xl:w-3.5 xl:h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSaveOffline}
              disabled={isSaving}
              aria-label={bn ? 'অফলাইনে সংরক্ষণ করুন' : 'Save for offline reading'}
              title={bn ? 'অফলাইনে সংরক্ষণ করুন' : 'Save for offline reading'}
              className={`w-11 h-11 xl:w-9 xl:h-9 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition disabled:opacity-50 ${
                dark
                  ? 'border-[#d6b36a]/30 bg-white/5 hover:bg-[#d6b36a]/20 text-[#f0d99a]'
                  : 'border-black/10 bg-[#f8f6f0] hover:bg-[#eae5d8] text-[#052e24]'
              }`}
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 xl:w-3.5 xl:h-3.5 animate-spin" />
              ) : (
                <HardDrive className="w-4 h-4 xl:w-3.5 xl:h-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onDownload}
            disabled={isDownloading}
            aria-label={bn ? 'PDF ডাউনলোড করুন' : 'Download PDF'}
            title={bn ? 'PDF ডাউনলোড করুন' : 'Download PDF'}
            className={`w-11 h-11 xl:w-9 xl:h-9 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition disabled:opacity-50 ${
              dark
                ? 'border-[#d6b36a]/30 bg-white/5 hover:bg-[#d6b36a]/20 text-[#f0d99a]'
                : 'border-black/10 bg-[#f8f6f0] hover:bg-[#eae5d8] text-[#052e24]'
            }`}
          >
            {isDownloading ? (
              <Loader2 className="w-4 h-4 xl:w-3.5 xl:h-3.5 animate-spin" />
            ) : (
              <Download className="w-4 h-4 xl:w-3.5 xl:h-3.5" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
