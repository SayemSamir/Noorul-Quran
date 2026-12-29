import React from 'react';
import { BookOpen, Clock, HardDrive, Heart, PlayCircle } from 'lucide-react';
import { formatBytes, getBookLastPage } from '../../lib/offlineLibrary';
import type { LibraryBook, OfflineBookMeta, RecentReadBookMeta } from '../../types';
import { BookCard } from './BookCard';

interface BookshelfSectionProps {
  bn: boolean;
  dark: boolean;
  favorites: LibraryBook[];
  recentReads: RecentReadBookMeta[];
  offlineMap: Record<string, OfflineBookMeta>;
  saveProgress: Record<string, number>;
  downloadingIds: Record<string, boolean>;
  onRead: (book: LibraryBook) => void;
  onOpenDetails: (book: LibraryBook) => void;
  onToggleFavorite: (book: LibraryBook) => void;
  onSaveOffline: (book: LibraryBook) => void;
  onRemoveOffline: (bookId: string) => void;
  onDownload: (book: LibraryBook) => void;
  onBrowseLibrary: () => void;
}

export function BookshelfSection({
  bn,
  dark,
  favorites,
  recentReads,
  offlineMap,
  saveProgress,
  downloadingIds,
  onRead,
  onOpenDetails,
  onToggleFavorite,
  onSaveOffline,
  onRemoveOffline,
  onDownload,
  onBrowseLibrary,
}: BookshelfSectionProps) {
  const favoriteIds = new Set(favorites.map((b) => b.id));
  const offlineList = Object.values(offlineMap).sort((a, b) =>
    (b.savedAt || '').localeCompare(a.savedAt || '')
  );
  const totalOfflineBytes = offlineList.reduce((sum, x) => sum + (x.sizeBytes || 0), 0);

  const continueReading = recentReads.filter((x) => {
    const lp = getBookLastPage(x.book.id) || x.lastPage || 1;
    return lp > 1;
  });

  const isEmpty =
    favorites.length === 0 && recentReads.length === 0 && offlineList.length === 0;

  if (isEmpty) {
    return (
      <div
        className={`rounded-2xl border p-10 sm:p-14 text-center space-y-3 ${
          dark ? 'bg-[#101b17] border-[#d6b36a]/20' : 'bg-[#ffffff] border-[#052e24]/10'
        }`}
      >
        <BookOpen className="w-10 h-10 mx-auto text-[#d6b36a] opacity-80" />
        <h2 className="text-base sm:text-lg font-bold font-bengali">
          {bn ? 'আপনার ব্যক্তিগত বুকশেলফ এখন খালি' : 'Your Personal Bookshelf Is Empty'}
        </h2>
        <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto font-bengali">
          {bn
            ? 'যেকোনো বইয়ের "প্রিয়" বাটনে ক্লিক করুন, অনলাইনে পড়ুন অথবা অফলাইনে সংরক্ষণ করুন—সবগুলো এখানে সাজানো থাকবে।'
            : 'Favorite books, start reading online, or save PDFs offline and they will appear organized here.'}
        </p>
        <button
          type="button"
          onClick={onBrowseLibrary}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold cursor-pointer"
        >
          {bn ? 'লাইব্রেরি ঘুরে দেখুন' : 'Explore Library'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Continue Reading */}
      {continueReading.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold font-bengali flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-[#d6b36a]" />
              {bn
                ? `পড়া চালিয়ে যান (${continueReading.length})`
                : `Continue Reading (${continueReading.length})`}
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {continueReading.slice(0, 8).map((entry) => {
              const b = entry.book;
              const lp = getBookLastPage(b.id) || entry.lastPage;
              const off = offlineMap[b.id];
              return (
                <BookCard
                  key={`cont-${b.id}`}
                  book={b}
                  bn={bn}
                  dark={dark}
                  isSaved={Boolean(off)}
                  offlineSize={off?.sizeBytes}
                  isSaving={saveProgress[b.id] !== undefined}
                  savePct={saveProgress[b.id] ?? 0}
                  isDownloading={Boolean(downloadingIds[b.id])}
                  isFavorite={favoriteIds.has(b.id)}
                  lastPage={lp}
                  onRead={() => onRead(b)}
                  onOpenDetails={() => onOpenDetails(b)}
                  onToggleFavorite={() => onToggleFavorite(b)}
                  onSaveOffline={() => onSaveOffline(b)}
                  onRemoveOffline={() => onRemoveOffline(b.id)}
                  onDownload={() => onDownload(b)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Favorite Books */}
      {favorites.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold font-bengali flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#d6b36a] fill-[#d6b36a]" />
            {bn ? `প্রিয় বইসমূহ (${favorites.length})` : `Favorite Books (${favorites.length})`}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {favorites.map((b) => {
              const off = offlineMap[b.id];
              return (
                <BookCard
                  key={`fav-${b.id}`}
                  book={b}
                  bn={bn}
                  dark={dark}
                  isSaved={Boolean(off)}
                  offlineSize={off?.sizeBytes}
                  isSaving={saveProgress[b.id] !== undefined}
                  savePct={saveProgress[b.id] ?? 0}
                  isDownloading={Boolean(downloadingIds[b.id])}
                  isFavorite={true}
                  lastPage={getBookLastPage(b.id)}
                  onRead={() => onRead(b)}
                  onOpenDetails={() => onOpenDetails(b)}
                  onToggleFavorite={() => onToggleFavorite(b)}
                  onSaveOffline={() => onSaveOffline(b)}
                  onRemoveOffline={() => onRemoveOffline(b.id)}
                  onDownload={() => onDownload(b)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Recently Read */}
      {recentReads.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold font-bengali flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#d6b36a]" />
            {bn ? `সম্প্রতি পঠিত (${recentReads.length})` : `Recently Read (${recentReads.length})`}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {recentReads.slice(0, 12).map((entry) => {
              const b = entry.book;
              const off = offlineMap[b.id];
              return (
                <BookCard
                  key={`rec-${b.id}`}
                  book={b}
                  bn={bn}
                  dark={dark}
                  isSaved={Boolean(off)}
                  offlineSize={off?.sizeBytes}
                  isSaving={saveProgress[b.id] !== undefined}
                  savePct={saveProgress[b.id] ?? 0}
                  isDownloading={Boolean(downloadingIds[b.id])}
                  isFavorite={favoriteIds.has(b.id)}
                  lastPage={getBookLastPage(b.id) || entry.lastPage}
                  onRead={() => onRead(b)}
                  onOpenDetails={() => onOpenDetails(b)}
                  onToggleFavorite={() => onToggleFavorite(b)}
                  onSaveOffline={() => onSaveOffline(b)}
                  onRemoveOffline={() => onRemoveOffline(b.id)}
                  onDownload={() => onDownload(b)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Saved Offline Books */}
      {offlineList.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold font-bengali flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-[#d6b36a]" />
              {bn
                ? `অফলাইনে সংরক্ষিত (${offlineList.length}টি · ${formatBytes(totalOfflineBytes)})`
                : `Saved Offline (${offlineList.length} · ${formatBytes(totalOfflineBytes)})`}
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {offlineList.map((meta) => {
              const b = meta.book;
              return (
                <BookCard
                  key={`off-${b.id}`}
                  book={b}
                  bn={bn}
                  dark={dark}
                  isSaved={true}
                  offlineSize={meta.sizeBytes}
                  isSaving={false}
                  savePct={100}
                  isDownloading={Boolean(downloadingIds[b.id])}
                  isFavorite={favoriteIds.has(b.id)}
                  lastPage={getBookLastPage(b.id)}
                  onRead={() => onRead(b)}
                  onOpenDetails={() => onOpenDetails(b)}
                  onToggleFavorite={() => onToggleFavorite(b)}
                  onSaveOffline={() => onSaveOffline(b)}
                  onRemoveOffline={() => onRemoveOffline(b.id)}
                  onDownload={() => onDownload(b)}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
