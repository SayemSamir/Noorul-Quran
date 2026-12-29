import type { LibraryBook, RecentReadBookMeta } from '../types';
import { getBookLastPage } from './offlineLibrary';

const FAVORITES_KEY = 'noorul_quran_library_favorites_v1';
const RECENT_READ_KEY = 'noorul_quran_library_recent_v1';
const SEARCH_HISTORY_KEY = 'noorul_quran_library_search_history_v1';

const MAX_RECENT_READ = 36;
const MAX_SEARCH_HISTORY = 10;

export function listFavoriteBooks(): LibraryBook[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LibraryBook[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteBook(book: LibraryBook): { favorites: LibraryBook[]; added: boolean } {
  const existing = listFavoriteBooks();
  const idx = existing.findIndex((b) => b.id === book.id);
  let next: LibraryBook[];
  let added: boolean;
  if (idx >= 0) {
    next = existing.filter((b) => b.id !== book.id);
    added = false;
  } else {
    next = [book, ...existing];
    added = true;
  }
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return { favorites: next, added };
}

export function listRecentlyReadBooks(): RecentReadBookMeta[] {
  try {
    const raw = localStorage.getItem(RECENT_READ_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentReadBookMeta[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      lastPage: Math.max(1, getBookLastPage(item.book.id) || item.lastPage || 1),
    }));
  } catch {
    return [];
  }
}

export function recordRecentlyReadBook(book: LibraryBook, totalPages?: number): RecentReadBookMeta[] {
  const existing = listRecentlyReadBooks().filter((x) => x.book.id !== book.id);
  const currentLastPage = Math.max(1, getBookLastPage(book.id));
  const entry: RecentReadBookMeta = {
    book,
    lastReadAt: new Date().toISOString(),
    lastPage: currentLastPage,
    totalPages: totalPages && totalPages > 0 ? totalPages : book.totalPages || undefined,
  };
  const next = [entry, ...existing].slice(0, MAX_RECENT_READ);
  try {
    localStorage.setItem(RECENT_READ_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function updateRecentBookPages(bookId: string, lastPage: number, totalPages?: number): void {
  try {
    const existing = listRecentlyReadBooks();
    const idx = existing.findIndex((x) => x.book.id === bookId);
    if (idx < 0) return;
    existing[idx] = {
      ...existing[idx],
      lastPage: Math.max(1, lastPage),
      totalPages: totalPages && totalPages > 0 ? totalPages : existing[idx].totalPages,
      lastReadAt: new Date().toISOString(),
    };
    localStorage.setItem(RECENT_READ_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}

export function getLibrarySearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string' && x.trim()) : [];
  } catch {
    return [];
  }
}

export function addLibrarySearchHistory(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) return getLibrarySearchHistory();
  const next = [trimmed, ...getLibrarySearchHistory().filter((q) => q.toLowerCase() !== trimmed.toLowerCase())].slice(
    0,
    MAX_SEARCH_HISTORY
  );
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearLibrarySearchHistory(): string[] {
  try {
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  } catch {
    // ignore
  }
  return [];
}
