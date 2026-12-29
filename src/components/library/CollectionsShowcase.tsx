import React, { useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  ChevronRight,
  Clock,
  Compass,
  FlaskConical,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import type { LibraryCatalogMeta } from '../../lib/clientLibrary';
import { getBookLastPage } from '../../lib/offlineLibrary';
import type { LibraryBook, LibraryCollectionId, OfflineBookMeta } from '../../types';
import { BookCard } from './BookCard';

interface CollectionTabMeta {
  id: LibraryCollectionId;
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
  icon: React.ComponentType<{ className?: string }>;
}

const COLLECTION_TABS: CollectionTabMeta[] = [
  {
    id: 'featured',
    labelBn: 'নির্বাচিত ও বিশিষ্ট গ্রন্থ',
    labelEn: 'Featured Books',
    descBn: 'কুরআন-তাফসির, সিহাহ সিত্তাহ ও বিশ্বব্যাপী সমাদৃত মৌলিক ইসলামী গ্রন্থাবলি।',
    descEn: 'Landmark Tafsir, Hadith compilations, and foundational Islamic works.',
    icon: Sparkles,
  },
  {
    id: 'recent',
    labelBn: 'সাম্প্রতিক সংযোজিত',
    labelEn: 'Recently Added',
    descBn: 'ডিজিটাল আর্কাইভে সর্বশেষ যুক্ত হওয়া নির্ভরযোগ্য বাংলা ও ইংরেজি বই।',
    descEn: 'Newly cataloged and verified titles recently added to the library.',
    icon: Clock,
  },
  {
    id: 'editor',
    labelBn: 'সম্পাদকের পছন্দ',
    labelEn: "Editor's Selection",
    descBn: 'প্রামাণ্যতা, উপস্থাপনা ও পাঠযোগ্যতার বিচারে বাছাইকৃত বিশেষ সংস্করণ।',
    descEn: 'Curated landmark editions selected for scholarship and clarity.',
    icon: Award,
  },
  {
    id: 'classical',
    labelBn: 'ধ্রুপদী ইসলামী গ্রন্থ',
    labelEn: 'Classical Islamic Books',
    descBn: 'প্রাচীন ও ধ্রুপদী মুফাসসির, মুহাদ্দিস ও ফকীহগণের কালজয়ী রচনা।',
    descEn: 'Timeless classical works of Tafsir, Hadith, Fiqh, and spirituality.',
    icon: ScrollText,
  },
  {
    id: 'children',
    labelBn: 'শিশু-কিশোর শিক্ষা',
    labelEn: "Children's Books",
    descBn: 'ছোটদের জন্য সহজ ইসলামী শিক্ষা, গল্প ও আদর্শ চরিত্র গঠনের বই।',
    descEn: 'Engaging primers, stories, and Islamic lessons for young readers.',
    icon: BookOpen,
  },
  {
    id: 'research',
    labelBn: 'গবেষণা ও রেফারেন্স',
    labelEn: 'Research & Reference',
    descBn: 'অভিধান, উসুল, তুলনামূলক ধর্মতত্ত্ব ও ইসলামী বিজ্ঞান বিষয়ক গবেষণা গ্রন্থ।',
    descEn: 'Dictionaries, Usul texts, comparative religion, and research works.',
    icon: FlaskConical,
  },
  {
    id: 'recommended',
    labelBn: 'সুপারিশকৃত সংগ্রহ',
    labelEn: 'Recommended Collections',
    descBn: 'প্রত্যেক মুসলিম পাঠকের ব্যক্তিগত পাঠাগারে রাখার মতো মৌলিক সংগ্রহ।',
    descEn: 'Essential readings across Quran, Hadith, Seerat, Salah, and Dua.',
    icon: Compass,
  },
];

interface CollectionsShowcaseProps {
  bn: boolean;
  dark: boolean;
  meta: LibraryCatalogMeta | null;
  favorites: Set<string>;
  offlineMap: Record<string, OfflineBookMeta>;
  saveProgress: Record<string, number>;
  downloadingIds: Record<string, boolean>;
  onRead: (book: LibraryBook) => void;
  onOpenDetails: (book: LibraryBook) => void;
  onToggleFavorite: (book: LibraryBook) => void;
  onSaveOffline: (book: LibraryBook) => void;
  onRemoveOffline: (bookId: string) => void;
  onDownload: (book: LibraryBook) => void;
  onExploreCollection: (collectionId: LibraryCollectionId) => void;
}

export function CollectionsShowcase({
  bn,
  dark,
  meta,
  favorites,
  offlineMap,
  saveProgress,
  downloadingIds,
  onRead,
  onOpenDetails,
  onToggleFavorite,
  onSaveOffline,
  onRemoveOffline,
  onDownload,
  onExploreCollection,
}: CollectionsShowcaseProps) {
  const [activeCollection, setActiveCollection] = useState<LibraryCollectionId>('featured');

  if (!meta) return null;

  const currentTab =
    COLLECTION_TABS.find((t) => t.id === activeCollection) || COLLECTION_TABS[0];
  const books = (meta.collections[activeCollection] || []).slice(0, 4);
  const count = meta.collectionCounts[activeCollection] ?? books.length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            className={`text-base sm:text-lg font-bold font-bengali flex items-center gap-2 ${
              dark ? 'text-[#f5f2ea]' : 'text-[#052e24]'
            }`}
          >
            <BookMarked className="w-5 h-5 text-[#d6b36a]" />
            {bn ? 'বিশেষ ইসলামী গ্রন্থ সংগ্রহ' : 'Curated Library Collections'}
          </h2>
          <p className={`text-xs font-bengali mt-0.5 ${dark ? 'text-[#a8b3aa]' : 'text-[#052e24]/70'}`}>
            {bn ? currentTab.descBn : currentTab.descEn}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onExploreCollection(activeCollection)}
          className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#052e24] hover:bg-[#0b4635] text-[#f0d99a] border border-[#d6b36a]/35 text-xs font-bold cursor-pointer transition"
        >
          <span>
            {bn
              ? `সব দেখুন (${count.toLocaleString()})`
              : `Explore Collection (${count.toLocaleString()})`}
          </span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* 7 Real Collection Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {COLLECTION_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeCollection;
          const tabCount = meta.collectionCounts[tab.id] ?? 0;
          if (tabCount === 0 && (meta.collections[tab.id] || []).length === 0) return null;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCollection(tab.id)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                active
                  ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                  : dark
                    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea] hover:border-[#d6b36a]/45'
                    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24] hover:border-[#052e24]/28'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#d6b36a]' : 'opacity-75'}`} />
              <span className="font-bengali">{bn ? tab.labelBn : tab.labelEn}</span>
              <span className="text-[10px] opacity-65 tabular-nums">
                ({tabCount.toLocaleString()})
              </span>
            </button>
          );
        })}
      </div>

      {/* Curated 4-Card Showcase for Selected Collection */}
      {books.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {books.map((book) => {
            const off = offlineMap[book.id];
            return (
              <BookCard
                key={`col-${activeCollection}-${book.id}`}
                book={book}
                bn={bn}
                dark={dark}
                compact={true}
                isSaved={Boolean(off)}
                offlineSize={off?.sizeBytes}
                isSaving={saveProgress[book.id] !== undefined}
                savePct={saveProgress[book.id] ?? 0}
                isDownloading={Boolean(downloadingIds[book.id])}
                isFavorite={favorites.has(book.id)}
                lastPage={getBookLastPage(book.id)}
                onRead={() => onRead(book)}
                onOpenDetails={() => onOpenDetails(book)}
                onToggleFavorite={() => onToggleFavorite(book)}
                onSaveOffline={() => onSaveOffline(book)}
                onRemoveOffline={() => onRemoveOffline(book.id)}
                onDownload={() => onDownload(book)}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
