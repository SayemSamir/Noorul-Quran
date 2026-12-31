import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileDown,
  FileUp,
  Folder,
  FolderPlus,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  buildCollectionBackup,
  dedupeById,
  FOLDER_COLORS,
  getFolderColor,
  importCollectionBackup,
  type AyahNote,
  type BookmarkFolder,
  type FolderBookmark,
  type PinnedAyah,
} from '../lib/quranCollections';
import { getSurahBnName, normalizeDigits, toBnDigits } from '../lib/quranMeta';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { SurahSummary, UiLang } from '../types';

type CollectionTab = 'bookmarks' | 'pins' | 'notes';

interface CollectionViewProps {
  uiLang: UiLang;
  surahs: SurahSummary[];
  folders: BookmarkFolder[];
  bookmarks: FolderBookmark[];
  pins: PinnedAyah[];
  notes: AyahNote[];
  onCreateFolder: (name: string, color: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onMoveBookmark?: (bookmarkId: string, folderId: string) => void;
  onRemoveBookmark: (id: string) => void;
  onRemovePin: (id: string) => void;
  onSaveNote: (note: Omit<AyahNote, 'id' | 'updatedAt'> & { id?: string }) => void;
  onDeleteNote: (id: string) => void;
  onRefreshAll: () => void;
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
}

export function CollectionView({
  uiLang,
  surahs,
  folders,
  bookmarks,
  pins,
  notes,
  onCreateFolder,
  onDeleteFolder,
  onMoveBookmark,
  onRemoveBookmark,
  onRemovePin,
  onSaveNote,
  onDeleteNote,
  onRefreshAll,
  onOpenSurah,
}: CollectionViewProps) {
  const bn = uiLang === 'bn';
  const [subTab, setSubTab] = useState<CollectionTab>('bookmarks');
  const [query, setQuery] = useState('');
  const [sortDesc, setSortDesc] = useState(true);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderColor, setFolderColor] = useState<string>('brown');
  const [ioSheetOpen, setIoSheetOpen] = useState(false);
  const [ioStatus, setIoStatus] = useState<string | null>(null);
  const [noteModal, setNoteModal] = useState<{
    id?: string;
    surahNumber: number;
    ayahNumber: number;
    ayahText: string;
    title: string;
    body: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ioSheetRef = useRef<HTMLDivElement | null>(null);
  const newFolderRef = useRef<HTMLDivElement | null>(null);
  const noteModalRef = useRef<HTMLDivElement | null>(null);

  const closeIoSheet = useCallback(() => setIoSheetOpen(false), []);
  const closeNewFolder = useCallback(() => setNewFolderOpen(false), []);
  const closeNoteModal = useCallback(() => setNoteModal(null), []);

  useDialogA11y(ioSheetOpen, ioSheetRef, closeIoSheet);
  useDialogA11y(newFolderOpen, newFolderRef, closeNewFolder);
  useDialogA11y(Boolean(noteModal), noteModalRef, closeNoteModal);

  const matchesBookmarkQuery = (b: FolderBookmark, q: string) => {
    if (!q) return true;
    const bnName = getSurahBnName(b.surahNumber, b.surahName).toLowerCase();
    const refAscii = `${b.surahNumber}:${b.ayahNumber}`;
    const refBn = `${toBnDigits(b.surahNumber)}:${toBnDigits(b.ayahNumber)}`;
    return (
      b.surahName.toLowerCase().includes(q) ||
      bnName.includes(q) ||
      refAscii.includes(q) ||
      refBn.includes(q) ||
      b.translationSnippet.toLowerCase().includes(q) ||
      b.arabicSnippet.includes(q)
    );
  };

  const matchedBookmarksAcrossFolders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const list = dedupeById(bookmarks.filter((b) => matchesBookmarkQuery(b, q)));
    return sortDesc ? list : [...list].reverse();
  }, [bookmarks, query, sortDesc]);

  const filteredFolders = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = folders.filter(
      (f) =>
        !q ||
        f.name.toLowerCase().includes(q) ||
        bookmarks.some((b) => b.folderId === f.id && matchesBookmarkQuery(b, q))
    );
    return sortDesc ? [...list] : [...list].reverse();
  }, [folders, bookmarks, query, sortDesc]);

  const activeFolder = selectedFolderId
    ? folders.find((f) => f.id === selectedFolderId) ?? null
    : null;

  const activeFolderBookmarks = useMemo(() => {
    if (!activeFolder) return [];
    const q = query.trim().toLowerCase();
    const list = dedupeById(
      bookmarks.filter((b) => b.folderId === activeFolder.id && (!q || matchesBookmarkQuery(b, q)))
    );
    return sortDesc ? list : [...list].reverse();
  }, [bookmarks, activeFolder, query, sortDesc]);

  const filteredPins = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = pins.filter(
      (p) =>
        !q ||
        p.surahName.toLowerCase().includes(q) ||
        (p.surahNameBn ?? '').toLowerCase().includes(q) ||
        `${p.surahNumber}:${p.ayahNumber}`.includes(q) ||
        p.translationSnippet.toLowerCase().includes(q)
    );
    return sortDesc ? list : [...list].reverse();
  }, [pins, query, sortDesc]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = notes.filter(
      (n) =>
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.surahName.toLowerCase().includes(q) ||
        (n.surahNameBn ?? '').toLowerCase().includes(q) ||
        `${n.surahNumber}:${n.ayahNumber}`.includes(q)
    );
    return sortDesc ? list : [...list].reverse();
  }, [notes, query, sortDesc]);

  const handleExport = () => {
    const payload = buildCollectionBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noorul-quran-collection-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setIoStatus(bn ? 'কালেকশন সফলভাবে এক্সপোর্ট হয়েছে।' : 'Collection exported successfully.');
    window.setTimeout(() => setIoStatus(null), 2600);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importCollectionBackup(text);
    if (res.ok && res.counts) {
      onRefreshAll();
      setIoStatus(
        bn
          ? `ইমপোর্ট সফল: ${toBnDigits(res.counts.bookmarks)} বুকমার্ক, ${toBnDigits(res.counts.pins)} পিন, ${toBnDigits(res.counts.notes)} নোট।`
          : `Imported ${res.counts.bookmarks} bookmarks, ${res.counts.pins} pins, ${res.counts.notes} notes.`
      );
      setIoSheetOpen(false);
    } else {
      setIoStatus(res.error ?? (bn ? 'ইমপোর্ট ব্যর্থ হয়েছে।' : 'Import failed.'));
    }
    e.target.value = '';
  };

  const handleJump = (surahNumber: number, ayahNumber: number) => {
    const target = surahs.find((s) => s.number === surahNumber);
    if (target) onOpenSurah(target, ayahNumber);
  };

  return (
    <div className="space-y-4 pb-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => void handleImportFile(e)}
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {activeFolder && (
            <button
              type="button"
              onClick={() => setSelectedFolderId(null)}
              aria-label={bn ? 'ফিরে যান' : 'Back'}
              className="w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <h1 className="text-xl sm:text-2xl font-bold font-bengali text-[var(--nq-text)] truncate">
            {activeFolder ? activeFolder.name : bn ? 'কালেকশন' : 'Collection'}
          </h1>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setSortDesc((v) => !v)}
            aria-label={bn ? 'ক্রম পরিবর্তন' : 'Sort order'}
            title={bn ? 'ক্রম পরিবর্তন' : 'Toggle sort order'}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
          >
            <ArrowUpDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setIoSheetOpen(true)}
            aria-label={bn ? 'ইমপোর্ট/এক্সপোর্ট' : 'Import/Export'}
            title={bn ? 'ইমপোর্ট/এক্সপোর্ট' : 'Import/Export'}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
          >
            <Download className="w-5 h-5" />
          </button>
        </div>
      </div>

      {ioStatus && (
        <div className="px-4 py-2.5 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-xs font-semibold font-bengali text-[var(--nq-text)]">
          {ioStatus}
        </div>
      )}

      {/* Segmented Control */}
      {!activeFolder && (
        <div className="p-1.5 rounded-2xl bg-[var(--nq-sand)] grid grid-cols-3 gap-1">
          {(
            [
              { id: 'bookmarks', bn: 'বুকমার্ক', en: 'Bookmarks' },
              { id: 'pins', bn: 'পিন', en: 'Pins' },
              { id: 'notes', bn: 'নোট', en: 'Notes' },
            ] as Array<{ id: CollectionTab; bn: string; en: string }>
          ).map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`min-h-[40px] rounded-xl text-sm font-bengali transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--nq-surface)] text-[var(--nq-text)] font-bold shadow-xs'
                    : 'text-[var(--nq-text-secondary)] font-medium'
                }`}
              >
                {bn ? t.bn : t.en}
              </button>
            );
          })}
        </div>
      )}

      {/* Search + Add action row */}
      {!activeFolder && (
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                subTab === 'bookmarks'
                  ? bn
                    ? 'ফোল্ডার বা বুকমার্ক সূরা খুঁজুন'
                    : 'Search folders or bookmarked ayahs...'
                  : subTab === 'pins'
                    ? bn
                      ? 'পিন সার্চ করুন'
                      : 'Search pins...'
                    : bn
                      ? 'নোট সার্চ করুন'
                      : 'Search notes...'
              }
              className="w-full h-11 pl-11 pr-10 rounded-full bg-[var(--nq-sand)] border border-transparent focus:border-[var(--nq-brand)] text-sm font-bengali text-[var(--nq-text)] placeholder:text-[var(--nq-muted)] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={bn ? 'সার্চ মুছুন' : 'Clear search'}
                className="w-7 h-7 rounded-full flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] hover:text-[var(--nq-text)] hover:bg-[var(--nq-sand-strong)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {subTab === 'bookmarks' && (
            <button
              type="button"
              onClick={() => {
                setFolderName('');
                setNewFolderOpen(true);
              }}
              aria-label={bn ? 'নতুন ফোল্ডার' : 'New folder'}
              className="w-11 h-11 rounded-full bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[var(--nq-brand)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <FolderPlus className="w-5 h-5" />
            </button>
          )}

          {subTab === 'notes' && (
            <button
              type="button"
              onClick={() =>
                setNoteModal({
                  surahNumber: 1,
                  ayahNumber: 1,
                  ayahText: bn ? toBnDigits(1) : '1',
                  title: '',
                  body: '',
                })
              }
              aria-label={bn ? 'নতুন নোট' : 'New note'}
              className="w-11 h-11 rounded-full bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[var(--nq-brand)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          )}
        </div>
      )}

      {/* Bookmarks Folder List + Matching Bookmarked Ayahs during search */}
      {!activeFolder && subTab === 'bookmarks' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredFolders.map((folder) => {
              const count = bookmarks.filter((b) => b.folderId === folder.id).length;
              const c = getFolderColor(folder.color);
              return (
                <div
                  key={folder.id}
                  className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)]/75 hover:bg-[var(--nq-sand)]/55 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedFolderId(folder.id)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: c.bg, color: c.icon }}
                    >
                      <Folder className="w-6 h-6 fill-current" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15.5px] font-bold font-bengali text-[var(--nq-text)] truncate">
                        {folder.name}
                      </p>
                      <p className="text-xs font-bengali text-[var(--nq-muted)] mt-0.5">
                        {count === 0
                          ? bn
                            ? 'কোনো বুকমার্ক যোগ করা হয়নি'
                            : 'No bookmarks added yet'
                          : bn
                            ? `${toBnDigits(count)}টি বুকমার্ক`
                            : `${count} bookmarks`}
                      </p>
                    </div>
                  </button>
                  {!folder.isDefault && (
                    <button
                      type="button"
                      onClick={() => onDeleteFolder(folder.id)}
                      aria-label={bn ? 'ফোল্ডার মুছুন' : 'Delete folder'}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--nq-muted)] hover:text-red-600 hover:bg-red-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {query.trim().length > 0 && matchedBookmarksAcrossFolders.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-bold font-bengali text-[var(--nq-brand)]">
                {bn
                  ? `মিলে যাওয়া বুকমার্ক (${toBnDigits(matchedBookmarksAcrossFolders.length)})`
                  : `Matching Bookmarks (${matchedBookmarksAcrossFolders.length})`}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {matchedBookmarksAcrossFolders.map((b) => {
                  const folderObj = folders.find((f) => f.id === b.folderId);
                  return (
                    <article
                      key={b.id}
                      className="p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleJump(b.surahNumber, b.ayahNumber)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold font-bengali text-[var(--nq-brand)] bg-[var(--nq-sand)] px-3 py-1.5 rounded-full cursor-pointer"
                        >
                          <span>
                            {bn ? getSurahBnName(b.surahNumber, b.surahName) : b.surahName}{' '}
                            {bn
                              ? `${toBnDigits(b.surahNumber)}:${toBnDigits(b.ayahNumber)}`
                              : `${b.surahNumber}:${b.ayahNumber}`}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                        {onMoveBookmark && folders.length > 1 ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <select
                              aria-label={bn ? 'ফোল্ডার পরিবর্তন' : 'Move to folder'}
                              value={b.folderId}
                              onChange={(e) => onMoveBookmark(b.id, e.target.value)}
                              className="h-8 max-w-[125px] px-2 rounded-lg bg-[var(--nq-sand)] border border-[var(--nq-border)] text-[11px] font-bengali text-[var(--nq-text)] outline-none cursor-pointer"
                            >
                              {folders.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => onRemoveBookmark(b.id)}
                              aria-label={bn ? 'মুছুন' : 'Remove'}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--nq-muted)] hover:text-red-600 hover:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          folderObj && (
                            <span className="text-[11px] font-bengali text-[var(--nq-muted)] truncate">
                              {folderObj.name}
                            </span>
                          )
                        )}
                      </div>
                      <p dir="rtl" lang="ar" className="font-arabic text-xl text-right leading-[2]">
                        {b.arabicSnippet}
                      </p>
                      <p className="font-bengali text-sm text-[var(--nq-text-secondary)] leading-relaxed">
                        {b.translationSnippet}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Inside Selected Folder */}
      {activeFolder && (
        <div className="space-y-3">
          {activeFolderBookmarks.length === 0 ? (
            <div className="py-16 text-center space-y-2 text-[var(--nq-muted)] font-bengali">
              <Folder className="w-12 h-12 mx-auto opacity-30" />
              <p className="text-base font-bold text-[var(--nq-brand)]">
                {bn ? 'এই ফোল্ডারে কোনো বুকমার্ক নেই' : 'No bookmarks in this folder'}
              </p>
              <p className="text-xs">
                {bn ? 'যেকোনো আয়াতের মেনু থেকে বুকমার্ক করুন।' : 'Bookmark any ayah from the reader.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeFolderBookmarks.map((b) => (
                <article
                  key={b.id}
                  className="p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleJump(b.surahNumber, b.ayahNumber)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold font-bengali text-[var(--nq-brand)] bg-[var(--nq-sand)] px-3 py-1.5 rounded-full cursor-pointer"
                    >
                      <span>
                        {bn ? getSurahBnName(b.surahNumber, b.surahName) : b.surahName}{' '}
                        {bn
                          ? `${toBnDigits(b.surahNumber)}:${toBnDigits(b.ayahNumber)}`
                          : `${b.surahNumber}:${b.ayahNumber}`}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {onMoveBookmark && folders.length > 1 && (
                        <select
                          aria-label={bn ? 'অন্য ফোল্ডারে সরান' : 'Move to folder'}
                          value={b.folderId}
                          onChange={(e) => onMoveBookmark(b.id, e.target.value)}
                          className="h-8 max-w-[125px] px-2 rounded-lg bg-[var(--nq-sand)] border border-[var(--nq-border)] text-[11px] font-bengali text-[var(--nq-text)] outline-none cursor-pointer"
                        >
                          {folders.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(b.id)}
                        aria-label={bn ? 'মুছুন' : 'Remove'}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--nq-muted)] hover:text-red-600 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p dir="rtl" lang="ar" className="font-arabic text-xl text-right leading-[2]">
                    {b.arabicSnippet}
                  </p>
                  <p className="font-bengali text-sm text-[var(--nq-text-secondary)] leading-relaxed">
                    {b.translationSnippet}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pins Tab */}
      {!activeFolder && subTab === 'pins' && (
        filteredPins.length === 0 ? (
          <div className="py-16 text-center space-y-2 font-bengali">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--nq-sand)] flex items-center justify-center text-[var(--nq-muted)]">
              <Pin className="w-7 h-7" />
            </div>
            <p className="text-base font-bold text-[var(--nq-brand)]">
              {bn ? 'এখনো কোনো পিন যোগ করা হয়নি' : 'No pins added yet'}
            </p>
            <p className="text-xs text-[var(--nq-muted)]">
              {bn ? 'আয়াত পড়ার সময় পিন করে দ্রুত ফিরে আসুন' : 'Pin any ayah while reading to jump back quickly'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredPins.map((p) => (
              <article
                key={p.id}
                className="p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleJump(p.surahNumber, p.ayahNumber)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold font-bengali text-[var(--nq-brand)] bg-[var(--nq-sand)] px-3 py-1.5 rounded-full cursor-pointer"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>
                      {bn ? p.surahNameBn || getSurahBnName(p.surahNumber, p.surahName) : p.surahName}{' '}
                      {bn
                        ? `${toBnDigits(p.surahNumber)}:${toBnDigits(p.ayahNumber)}`
                        : `${p.surahNumber}:${p.ayahNumber}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemovePin(p.id)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--nq-muted)] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p dir="rtl" lang="ar" className="font-arabic text-xl text-right leading-[2]">
                  {p.arabicSnippet}
                </p>
                <p className="font-bengali text-sm text-[var(--nq-text-secondary)]">
                  {p.translationSnippet}
                </p>
              </article>
            ))}
          </div>
        )
      )}

      {/* Notes Tab */}
      {!activeFolder && subTab === 'notes' && (
        filteredNotes.length === 0 ? (
          <div className="py-16 text-center space-y-2 font-bengali">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--nq-sand)] flex items-center justify-center text-[var(--nq-muted)]">
              <NotebookPen className="w-7 h-7" />
            </div>
            <p className="text-base font-bold text-[var(--nq-brand)]">
              {bn ? 'এখনো কোনো নোট যোগ করা হয়নি' : 'No notes added yet'}
            </p>
            <p className="text-xs text-[var(--nq-muted)]">
              {bn ? 'কালেকশনে ব্যক্তিগত নোট রাখুন' : 'Keep your personal reflections in Collections'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredNotes.map((n) => (
              <article
                key={n.id}
                className="p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold font-bengali text-[var(--nq-text)]">
                      {n.title || (bn ? 'ব্যক্তিগত নোট' : 'Personal Note')}
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleJump(n.surahNumber, n.ayahNumber)}
                      className="text-xs font-bengali text-[var(--nq-brand)] hover:underline cursor-pointer"
                    >
                      {bn ? n.surahNameBn || getSurahBnName(n.surahNumber, n.surahName) : n.surahName}{' '}
                      {bn
                        ? `${toBnDigits(n.surahNumber)}:${toBnDigits(n.ayahNumber)}`
                        : `${n.surahNumber}:${n.ayahNumber}`}
                    </button>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setNoteModal({
                          id: n.id,
                          surahNumber: n.surahNumber,
                          ayahNumber: n.ayahNumber,
                          ayahText: bn ? toBnDigits(n.ayahNumber) : String(n.ayahNumber),
                          title: n.title,
                          body: n.body,
                        })
                      }
                      aria-label={bn ? 'নোট সম্পাদনা' : 'Edit note'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--nq-muted)] hover:text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(n.id)}
                      aria-label={bn ? 'নোট মুছুন' : 'Delete note'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--nq-muted)] hover:text-red-600 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm font-bengali text-[var(--nq-text-secondary)] whitespace-pre-wrap leading-relaxed">
                  {n.body}
                </p>
              </article>
            ))}
          </div>
        )
      )}

      {/* Dismissible Local Backup Reminder Banner */}
      {!activeFolder && (
        <div className="mt-4 p-4 rounded-2xl bg-[var(--nq-sand)]/85 border border-[var(--nq-border)] flex items-center justify-between gap-3 font-bengali">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--nq-brand)]">
              {bn ? 'আপনার কালেকশন নিরাপদ রাখুন' : 'Keep your collections backed up'}
            </p>
            <p className="text-[11px] text-[var(--nq-muted)] mt-0.5">
              {bn
                ? 'বুকমার্ক, পিন ও নোটসমূহ JSON ফাইলে এক্সপোর্ট করে ডিভাইসে সংরক্ষণ করুন।'
                : 'Export bookmarks, pins, notes, and memorization plans anytime as JSON.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-xs font-bold cursor-pointer"
          >
            {bn ? 'ব্যাকআপ' : 'Backup'}
          </button>
        </div>
      )}

      {/* Import / Export Bottom Sheet */}
      {ioSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'ইমপোর্ট/এক্সপোর্ট কালেকশন' : 'Import / Export Collection'}
          className="fixed inset-0 z-[75] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setIoSheetOpen(false)}
            className="absolute inset-0 bg-black/45 cursor-pointer"
          />
          <div
            ref={ioSheetRef}
            className="nq-sheet-up relative z-10 w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-[var(--nq-sand)]/85 border-b border-[var(--nq-border)] flex items-center justify-between">
              <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
                {bn ? 'ইমপোর্ট/এক্সপোর্ট কালেকশন' : 'Import / Export Collection'}
              </h3>
              <button
                type="button"
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setIoSheetOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand-strong)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[52px] px-4 rounded-2xl hover:bg-[var(--nq-sand)] flex items-center gap-3.5 text-left font-bengali text-[15px] font-semibold cursor-pointer transition-colors"
              >
                <FileUp className="w-5 h-5 text-[var(--nq-brand)]" />
                <span>{bn ? 'আগের কালেকশন ইমপোর্ট করুন' : 'Import Previous Backup (JSON)'}</span>
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="w-full min-h-[52px] px-4 rounded-2xl hover:bg-[var(--nq-sand)] flex items-center gap-3.5 text-left font-bengali text-[15px] font-semibold cursor-pointer transition-colors"
              >
                <FileDown className="w-5 h-5 text-[var(--nq-brand)]" />
                <span>{bn ? 'কালেকশনটি এক্সপোর্ট করুন' : 'Export Collection Backup (JSON)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Folder Sheet */}
      {newFolderOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'নতুন ফোল্ডার তৈরি করুন' : 'Create Folder'}
          className="fixed inset-0 z-[75] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setNewFolderOpen(false)}
            className="absolute inset-0 bg-black/45 cursor-pointer"
          />
          <div
            ref={newFolderRef}
            className="nq-sheet-up relative z-10 w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl p-5 space-y-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
          >
            <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
              {bn ? 'নতুন ফোল্ডার তৈরি করুন' : 'Create Folder'}
            </h3>
            <input
              type="text"
              autoFocus
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder={bn ? 'ফোল্ডারের নাম লিখুন...' : 'Enter folder name...'}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm font-bengali outline-none focus:border-[var(--nq-brand)]"
            />
            <div className="flex items-center gap-2.5">
              {FOLDER_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFolderColor(c.id)}
                  aria-label={c.label}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition-transform ${
                    folderColor === c.id ? 'ring-2 ring-[var(--nq-brand)] scale-105' : ''
                  }`}
                  style={{ backgroundColor: c.bg, color: c.icon }}
                >
                  <Folder className="w-4 h-4 fill-current" />
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setNewFolderOpen(false)}
                className="min-h-[44px] rounded-2xl bg-[var(--nq-sand)] text-sm font-bold font-bengali cursor-pointer"
              >
                {bn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!folderName.trim()}
                onClick={() => {
                  onCreateFolder(folderName.trim(), folderColor);
                  setNewFolderOpen(false);
                }}
                className="min-h-[44px] rounded-2xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali cursor-pointer disabled:opacity-45"
              >
                {bn ? 'তৈরি করুন' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Note Sheet */}
      {noteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={noteModal.id ? (bn ? 'নোট সম্পাদনা' : 'Edit Note') : bn ? 'নতুন নোট লিখুন' : 'Add Note'}
          className="fixed inset-0 z-[75] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setNoteModal(null)}
            className="absolute inset-0 bg-black/45 cursor-pointer"
          />
          <div
            ref={noteModalRef}
            className="nq-sheet-up relative z-10 w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl p-5 space-y-3.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
          >
            <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
              {noteModal.id ? (bn ? 'নোট সম্পাদনা করুন' : 'Edit Note') : bn ? 'নতুন নোট লিখুন' : 'Add Note'}
            </h3>
            <div className="grid grid-cols-[1fr_92px] gap-2">
              <select
                value={noteModal.surahNumber}
                onChange={(e) =>
                  setNoteModal({
                    ...noteModal,
                    surahNumber: Number(e.target.value),
                    ayahNumber: 1,
                    ayahText: bn ? toBnDigits(1) : '1',
                  })
                }
                className="h-10 px-3 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm font-bengali outline-none"
              >
                {surahs.map((s) => (
                  <option key={s.number} value={s.number}>
                    {bn ? `${toBnDigits(s.number)}. ${getSurahBnName(s.number, s.englishName)}` : `${s.number}. ${s.englishName}`}
                  </option>
                ))}
              </select>
              <input
                type="text"
                inputMode="numeric"
                aria-label={bn ? 'আয়াত নম্বর' : 'Ayah number'}
                value={noteModal.ayahText}
                onChange={(e) => {
                  const raw = e.target.value;
                  const maxAyah = surahs.find((s) => s.number === noteModal.surahNumber)?.numberOfAyahs ?? 286;
                  const parsed = Number(normalizeDigits(raw.trim()));
                  const nextAyah =
                    Number.isFinite(parsed) && parsed >= 1
                      ? Math.min(maxAyah, Math.round(parsed))
                      : noteModal.ayahNumber;
                  setNoteModal({ ...noteModal, ayahText: raw, ayahNumber: nextAyah });
                }}
                onBlur={() => {
                  setNoteModal((prev) =>
                    prev
                      ? { ...prev, ayahText: bn ? toBnDigits(prev.ayahNumber) : String(prev.ayahNumber) }
                      : null
                  );
                }}
                className="h-10 px-3 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm font-bengali outline-none text-center"
              />
            </div>
            <input
              type="text"
              value={noteModal.title}
              onChange={(e) => setNoteModal({ ...noteModal, title: e.target.value })}
              placeholder={bn ? 'শিরোনাম (ঐচ্ছিক)' : 'Title (optional)'}
              className="w-full h-10 px-3.5 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm font-bengali outline-none"
            />
            <textarea
              rows={4}
              value={noteModal.body}
              onChange={(e) => setNoteModal({ ...noteModal, body: e.target.value })}
              placeholder={bn ? 'আপনার নোট লিখুন...' : 'Write your reflection...'}
              className="w-full p-3.5 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm font-bengali outline-none resize-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setNoteModal(null)}
                className="min-h-[44px] rounded-2xl bg-[var(--nq-sand)] text-sm font-bold font-bengali cursor-pointer"
              >
                {bn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!noteModal.body.trim()}
                onClick={() => {
                  const s = surahs.find((x) => x.number === noteModal.surahNumber);
                  onSaveNote({
                    id: noteModal.id,
                    surahNumber: noteModal.surahNumber,
                    surahName: s?.englishName ?? `Surah ${noteModal.surahNumber}`,
                    surahNameBn: getSurahBnName(noteModal.surahNumber, s?.englishName),
                    ayahNumber: noteModal.ayahNumber,
                    title: noteModal.title.trim(),
                    body: noteModal.body.trim(),
                  });
                  setNoteModal(null);
                }}
                className="min-h-[44px] rounded-2xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali cursor-pointer disabled:opacity-45"
              >
                {bn ? 'সংরক্ষণ করুন' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
