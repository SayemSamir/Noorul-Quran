import React, { useEffect, useState } from 'react';
import { BookMarked, HardDrive, Plus, Trash2 } from 'lucide-react';
import { LibraryView } from '../../../components/LibraryView';
import { formatBytes, getBookLastPage, listOfflineBooks } from '../../../lib/offlineLibrary';
import type { OfflineBookMeta, UiLang } from '../../../types';
import { numLocal } from '../shared/formatters';
import { KEY_LIBRARY_NOTES, lsGet, lsSet } from '../shared/storage';

interface LifestyleLibraryModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface ReadingNote {
  id: string;
  bookTitle: string;
  note: string;
  createdAt: string;
}

/**
 * Reuses Noorul Quran's existing LibraryView & PdfBookReader directly
 * to avoid duplicating book collections, PDF engines, or offline storage.
 */
export function LifestyleLibraryModule({ uiLang, dark }: LifestyleLibraryModuleProps) {
  const bn = uiLang === 'bn';
  const [offlineBooks, setOfflineBooks] = useState<OfflineBookMeta[]>([]);
  const [notes, setNotes] = useState<ReadingNote[]>(() =>
    lsGet<ReadingNote[]>(KEY_LIBRARY_NOTES, [])
  );
  const [bookTitle, setBookTitle] = useState('');
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    listOfflineBooks().then(setOfflineBooks).catch(() => {});
  }, []);

  useEffect(() => {
    lsSet(KEY_LIBRARY_NOTES, notes);
  }, [notes]);

  const totalBytes = offlineBooks.reduce((s, b) => s + (b.sizeBytes || 0), 0);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setNotes((prev) => [
      {
        id: `ln_${Date.now()}`,
        bookTitle: bookTitle.trim() || (bn ? 'সাধারণ পাঠ নোট' : 'Reading Note'),
        note: noteText.trim(),
        createdAt: new Date().toLocaleDateString(bn ? 'bn-BD' : 'en-US'),
      },
      ...prev,
    ]);
    setBookTitle('');
    setNoteText('');
  };

  const card = dark
    ? 'bg-[#0c261c] border-[#d4af37]/20 text-[#f5efe2]'
    : 'bg-[#fffdf8] border-[#063120]/10 text-[#142921]';

  return (
    <div className="space-y-5 font-bengali">
      {/* Unified Summary */}
      <section className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <HardDrive className="w-4 h-4 text-[#d4af37]" />
            <span>
              {bn
                ? `অফলাইনে সংরক্ষিত বই: ${numLocal(offlineBooks.length, uiLang)}টি (${formatBytes(totalBytes)})`
                : `Offline Saved Books: ${offlineBooks.length} (${formatBytes(totalBytes)})`}
            </span>
          </div>
          <span className="text-[11px] opacity-75">
            {bn
              ? 'কুরআন, তাফসীর, হাদীস, সীরাত, ফিকহ, আকীদাহ ও অন্যান্য বই — মূল লাইব্রেরির সাথে সরাসরি সংযুক্ত।'
              : 'Connected directly to the main Noorul Quran Library & PDF Reader (no duplicate storage).'}
          </span>
        </div>

        {offlineBooks.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {offlineBooks.slice(0, 4).map((m) => (
              <span
                key={m.book.id}
                className="px-2.5 py-1 rounded-lg bg-[#d4af37]/10 border border-[#d4af37]/25 text-[11px]"
              >
                {m.book.title.slice(0, 28)} · {bn ? 'পৃষ্ঠা' : 'p.'} {getBookLastPage(m.book.id)}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Personal Reading Notes */}
      <section className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${card}`}>
        <h3 className="text-sm font-bold flex items-center gap-2">
          <BookMarked className="w-4 h-4 text-[#d4af37]" />
          {bn ? 'ব্যক্তিগত পাঠ নোট' : 'Personal Reading Notes'}
        </h3>
        <form onSubmit={handleAddNote} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            placeholder={bn ? 'বইয়ের নাম' : 'Book title'}
            value={bookTitle}
            onChange={(e) => setBookTitle(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-xs ${
              dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#063120]/15'
            }`}
          />
          <input
            type="text"
            required
            placeholder={bn ? 'নোট লিখুন...' : 'Write a brief note...'}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            className={`sm:col-span-2 rounded-xl border px-3 py-2 text-xs ${
              dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#063120]/15'
            }`}
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#d4af37] text-[#063120] font-bold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {bn ? 'নোট যোগ' : 'Add Note'}
          </button>
        </form>
        {notes.length > 0 && (
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {notes.map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-current/10 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[11px] text-[#d4af37]">
                    {n.bookTitle} <span className="font-normal opacity-60">· {n.createdAt}</span>
                  </p>
                  <p className="opacity-85 break-words">{n.note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotes((prev) => prev.filter((x) => x.id !== n.id))}
                  className="text-red-500 p-1 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Existing Full Library View */}
      <LibraryView uiLang={uiLang} dark={dark} />
    </div>
  );
}
