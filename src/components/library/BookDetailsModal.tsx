import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  HardDrive,
  Heart,
  Layers,
  Loader2,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { apiUrl, detectBackendAvailable } from '../../lib/apiBase';
import { registerBackHandler } from '../../lib/backNavigation';
import { getClientRelatedBooks, getClientVolumeSeries } from '../../lib/clientLibrary';
import { compareVolumesSerially, formatVolumeBadge, toBanglaDigits } from '../../lib/librarySeries';
import { CATEGORY_25_MAP, getBookSourceLabel } from '../../lib/libraryTaxonomy';
import { formatBytes, getCoverCandidates } from '../../lib/offlineLibrary';
import type { LibraryBook, OfflineBookMeta } from '../../types';

interface BookDetailsModalProps {
  book: LibraryBook;
  bn: boolean;
  dark: boolean;
  isFavorite: boolean;
  isSaved: boolean;
  offlineSize?: number;
  offlineMap?: Record<string, OfflineBookMeta>;
  isSaving: boolean;
  savePct: number;
  isDownloading: boolean;
  lastPage: number;
  onClose: () => void;
  onRead: (targetBook: LibraryBook) => void;
  onOpenRelated: (targetBook: LibraryBook) => void;
  onToggleFavorite: (targetBook: LibraryBook) => void;
  onSaveOffline: (targetBook: LibraryBook) => void;
  onRemoveOffline: (bookId: string) => void;
  onDownload: (targetBook: LibraryBook) => void;
}

export function BookDetailsModal({
  book,
  bn,
  dark,
  isFavorite,
  isSaved,
  offlineSize,
  offlineMap,
  isSaving,
  savePct,
  isDownloading,
  lastPage,
  onClose,
  onRead,
  onOpenRelated,
  onToggleFavorite,
  onSaveOffline,
  onRemoveOffline,
  onDownload,
}: BookDetailsModalProps) {
  const coverCandidates = useMemo(() => getCoverCandidates(book.coverUrl), [book.coverUrl]);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [relatedBooks, setRelatedBooks] = useState<LibraryBook[]>([]);
  const [volumeSeries, setVolumeSeries] = useState<LibraryBook[]>(() =>
    book.seriesVolumes && book.seriesVolumes.length > 1
      ? [...book.seriesVolumes].sort(compareVolumesSerially)
      : []
  );
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    setCandidateIdx(0);
  }, [book.id, book.coverUrl]);

  // Register Android/Web back gesture handler
  useEffect(() => {
    return registerBackHandler(() => {
      onClose();
      return true;
    }, 28);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Load real related books & companion volumes from catalog
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const hasBackend = await detectBackendAvailable();
        if (hasBackend && book.source === 'ibook') {
          const params = new URLSearchParams({
            id: book.id,
            category25: book.category25 || '',
            author: book.author || '',
            lang: book.languageCode || '',
          });
          const r = await fetch(apiUrl(`/api/library/ibook/related?${params.toString()}`));
          if (r.ok && !cancelled) {
            const data = (await r.json()) as { books?: LibraryBook[] };
            setRelatedBooks(data.books || []);
          }
        } else {
          const rel = await getClientRelatedBooks(book);
          if (!cancelled) setRelatedBooks(rel);
        }
      } catch {
        // ignore
      }

      try {
        if (book.seriesVolumes && book.seriesVolumes.length > 1) {
          if (!cancelled) {
            setVolumeSeries([...book.seriesVolumes].sort(compareVolumesSerially));
          }
        }
        const vols = await getClientVolumeSeries(book);
        if (!cancelled && vols.length > 1) {
          setVolumeSeries(vols);
        } else if (!cancelled && (!book.seriesVolumes || book.seriesVolumes.length <= 1)) {
          setVolumeSeries([]);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [book]);

  const coverSrc = coverCandidates[candidateIdx] || '';
  const catDef = book.category25 ? CATEGORY_25_MAP.get(book.category25) : undefined;
  const subDef =
    catDef && book.subcategory
      ? catDef.subcategories.find((s) => s.id === book.subcategory)
      : undefined;
  const sourceLabel = getBookSourceLabel(book, bn);

  const handleShare = async () => {
    const shareText = `${book.title}${book.author ? ` — ${book.author}` : ''}\n${book.sourcePageUrl || book.pdfUrl}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: book.title,
          text: book.description || book.title,
          url: book.sourcePageUrl || book.pdfUrl,
        });
        return;
      }
    } catch {
      // fall through to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={book.title}
      className="fixed inset-0 z-40 overflow-y-auto bg-black/65 backdrop-blur-sm p-2.5 sm:p-6 flex items-start justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-5xl my-auto rounded-2xl border overflow-hidden shadow-2xl ${
          dark
            ? 'bg-[#0e1814] border-[#d6b36a]/30 text-[#f5f2ea]'
            : 'bg-[#f8f6f0] border-[#052e24]/15 text-[#052e24]'
        }`}
      >
        {/* Top Modal Header */}
        <div
          className={`px-4 sm:px-6 py-3 border-b flex items-center justify-between gap-3 ${
            dark ? 'bg-[#080f0d] border-[#d6b36a]/20' : 'bg-[#ffffff] border-[#052e24]/10'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/18 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{bn ? 'লাইব্রেরিতে ফিরুন' : 'Back to Library'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Archival Book Accession Layout */}
        <div className="p-4 sm:p-7 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Large Cover Showcase (4 cols) */}
            <div className="md:col-span-5 lg:col-span-4">
              <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-b from-[#07241c] via-[#051a14] to-[#03100c] border border-[#d6b36a]/25 p-4 flex items-center justify-center">
                {coverSrc ? (
                  <img
                    src={coverSrc}
                    alt={book.title}
                    referrerPolicy="no-referrer"
                    onError={() => setCandidateIdx((p) => p + 1)}
                    className="max-h-full max-w-full w-auto h-auto object-contain rounded shadow-[0_14px_32px_rgba(0,0,0,0.6)]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-br from-[#0c3a2e] to-[#041612] text-[#f0d99a] border border-[#d6b36a]/25 rounded">
                    <BookOpen className="w-10 h-10 mb-3 opacity-80" />
                    <p className="font-bold text-sm font-bengali leading-relaxed">{book.title}</p>
                    {book.author && (
                      <p className="text-xs text-[#d6b36a]/80 mt-2 font-bengali">{book.author}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Verified Bibliographic Details (8 cols) */}
            <div className="md:col-span-7 lg:col-span-8 space-y-5">
              <div className="space-y-2">
                <div className="text-xs font-medium opacity-75 flex flex-wrap items-center gap-2 font-bengali">
                  <span>{catDef ? (bn ? catDef.labelBn : catDef.labelEn) : book.category}</span>
                  {subDef && (
                    <>
                      <span aria-hidden="true">/</span>
                      <span>{bn ? subDef.labelBn : subDef.labelEn}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{book.language}</span>
                  <span aria-hidden="true">·</span>
                  <span>{book.format || 'PDF'}</span>
                </div>

                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold font-bengali leading-snug">
                  {book.title}
                </h2>

                {book.altTitle && (
                  <p dir="auto" className="text-sm sm:text-base font-medium text-[#d6b36a]">
                    {book.altTitle}
                  </p>
                )}
              </div>

              {/* Primary Actions Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onRead(book)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#052e24] hover:bg-[#0b4635] text-[#f0d99a] border border-[#d6b36a]/40 text-sm font-bold cursor-pointer transition"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>
                    {lastPage > 1
                      ? bn
                        ? `পড়া চালিয়ে যান (পৃষ্ঠা ${lastPage})`
                        : `Continue Reading (p. ${lastPage})`
                      : bn
                        ? 'অনলাইনে পড়ুন'
                        : 'Read Online'}
                  </span>
                </button>

                {book.canDownload !== false && (
                  <button
                    type="button"
                    onClick={() => onDownload(book)}
                    disabled={isDownloading}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer transition disabled:opacity-50 ${
                      dark
                        ? 'border-[#d6b36a]/35 bg-[#101b17] hover:bg-[#17251f] text-[#f0d99a]'
                        : 'border-[#052e24]/15 bg-[#ffffff] hover:bg-[#f1ede2] text-[#052e24]'
                    }`}
                  >
                    {isDownloading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4 text-[#d6b36a]" />
                    )}
                    <span>{bn ? 'PDF ডাউনলোড' : 'Download PDF'}</span>
                  </button>
                )}

                {isSaved ? (
                  <button
                    type="button"
                    onClick={() => onRemoveOffline(book.id)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-red-500/15 text-emerald-500 hover:text-red-500 text-xs font-bold cursor-pointer transition"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>
                      {bn
                        ? `অফলাইন মুছুন (${formatBytes(offlineSize || 0)})`
                        : `Remove Offline (${formatBytes(offlineSize || 0)})`}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSaveOffline(book)}
                    disabled={isSaving}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition disabled:opacity-50 ${
                      dark
                        ? 'border-[#d6b36a]/30 bg-white/5 hover:bg-white/10 text-[#f5f2ea]'
                        : 'border-[#052e24]/15 bg-[#ffffff] hover:bg-[#f1ede2] text-[#052e24]'
                    }`}
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <HardDrive className="w-4 h-4 text-[#d6b36a]" />
                    )}
                    <span>
                      {isSaving ? `${savePct}%` : bn ? 'অফলাইন সংরক্ষণ' : 'Save Offline'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onToggleFavorite(book)}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                    isFavorite
                      ? 'bg-[#d6b36a]/20 border-[#d6b36a] text-[#d6b36a]'
                      : dark
                        ? 'border-white/15 bg-white/5 hover:bg-white/10'
                        : 'border-[#052e24]/15 bg-[#ffffff] hover:bg-[#f1ede2]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#d6b36a] text-[#d6b36a]' : ''}`} />
                  <span>{isFavorite ? (bn ? 'প্রিয় তালিকায় আছে' : 'Favorited') : bn ? 'প্রিয়' : 'Favorite'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                    dark
                      ? 'border-white/15 bg-white/5 hover:bg-white/10'
                      : 'border-[#052e24]/15 bg-[#ffffff] hover:bg-[#f1ede2]'
                  }`}
                >
                  {copiedShare ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Share2 className="w-4 h-4 text-[#d6b36a]" />
                  )}
                  <span>{copiedShare ? (bn ? 'কপি হয়েছে' : 'Copied') : bn ? 'শেয়ার' : 'Share'}</span>
                </button>
              </div>

              {book.description && (
                <div className="space-y-1.5 pt-2">
                  <h3 className="text-xs font-bold opacity-70 font-bengali">
                    {bn ? 'গ্রন্থ পরিচিতি' : 'Description'}
                  </h3>
                  <p className="text-sm leading-relaxed opacity-90 font-bengali">
                    {book.description}
                  </p>
                </div>
              )}

              {/* Accession Definition List (`dl`) */}
              <dl
                className={`rounded-xl border divide-y text-xs sm:text-sm ${
                  dark
                    ? 'bg-[#101b17] border-[#d6b36a]/20 divide-white/8'
                    : 'bg-[#ffffff] border-[#052e24]/10 divide-black/6'
                }`}
              >
                {book.author && (
                  <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                    <dt className="opacity-65 font-bengali">{bn ? 'লেখক / অনুবাদক' : 'Author'}</dt>
                    <dd className="font-semibold text-right font-bengali">{book.author}</dd>
                  </div>
                )}
                {book.publisher && (
                  <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                    <dt className="opacity-65 font-bengali">{bn ? 'প্রকাশনা' : 'Publisher'}</dt>
                    <dd className="font-semibold text-right font-bengali">{book.publisher}</dd>
                  </div>
                )}
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <dt className="opacity-65 font-bengali">{bn ? 'বিষয় ও বিভাগ' : 'Category'}</dt>
                  <dd className="font-semibold text-right font-bengali">
                    {catDef ? (bn ? catDef.labelBn : catDef.labelEn) : book.category}
                    {subDef ? ` · ${bn ? subDef.labelBn : subDef.labelEn}` : ''}
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <dt className="opacity-65 font-bengali">{bn ? 'ভাষা ও ফরম্যাট' : 'Language & Format'}</dt>
                  <dd className="font-semibold text-right">
                    {book.language} · {book.format || 'PDF'}
                  </dd>
                </div>
                {book.totalPages > 0 && (
                  <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                    <dt className="opacity-65 font-bengali">{bn ? 'যাচাইকৃত পৃষ্ঠা সংখ্যা' : 'Verified Pages'}</dt>
                    <dd className="font-semibold tabular-nums">
                      {book.totalPages.toLocaleString()} {bn ? 'পৃষ্ঠা' : 'pages'}
                    </dd>
                  </div>
                )}
                {book.year && (
                  <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                    <dt className="opacity-65 font-bengali">{bn ? 'প্রকাশকাল' : 'Year'}</dt>
                    <dd className="font-semibold tabular-nums">{book.year}</dd>
                  </div>
                )}
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <dt className="opacity-65 font-bengali">{bn ? 'উৎস ও কপিরাইট তথ্য' : 'Source & Attribution'}</dt>
                  <dd className="font-semibold text-right flex items-center gap-1.5 font-bengali">
                    <span>{sourceLabel}</span>
                    {book.sourcePageUrl && (
                      <a
                        href={book.sourcePageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#d6b36a] hover:underline"
                        title={bn ? 'মূল উৎস পাতা দেখুন' : 'View original resource'}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Complete Serial Multi-Volume Switcher (all volumes strictly 1 -> 2 -> 3 -> ... -> N) */}
          {volumeSeries.length > 1 && (
            <div className="space-y-3.5 pt-4 border-t border-current/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold font-bengali flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#d6b36a]" />
                  <span>
                    {bn
                      ? `সব খণ্ড সিরিয়াল অনুযায়ী (${toBanglaDigits(volumeSeries.length)}টি খণ্ড)`
                      : `All Volumes in Serial Order (${volumeSeries.length} Volumes)`}
                  </span>
                </h3>
                {volumeSeries[0] && volumeSeries[0].id !== book.id && (
                  <button
                    type="button"
                    onClick={() => onRead(volumeSeries[0])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/40 text-xs font-bold cursor-pointer font-bengali"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{bn ? '১ম খণ্ড থেকে পড়ুন' : 'Start Vol 1'}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {volumeSeries.map((vol, idx) => {
                  const isCurrent = vol.id === book.id;
                  const volSaved = Boolean(offlineMap?.[vol.id]);
                  const serialText = vol.volumeNumber
                    ? formatVolumeBadge(vol.volumeNumber, bn)
                    : bn
                      ? `খণ্ড ${toBanglaDigits(idx + 1)}`
                      : `Vol ${idx + 1}`;
                  return (
                    <div
                      key={vol.id}
                      className={`p-3 rounded-xl border flex flex-col gap-2 transition ${
                        isCurrent
                          ? dark
                            ? 'bg-[#0b3a2e]/55 border-[#d6b36a] shadow-sm'
                            : 'bg-[#052e24]/8 border-[#052e24]/50 shadow-sm'
                          : dark
                            ? 'bg-[#101b17] border-white/10 hover:border-[#d6b36a]/45'
                            : 'bg-[#ffffff] border-black/10 hover:border-[#052e24]/30'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenRelated(vol)}
                        className="text-left flex items-start justify-between gap-2 cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold tabular-nums font-bengali ${
                              isCurrent
                                ? 'bg-[#d6b36a] text-[#052e24]'
                                : 'bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/30'
                            }`}
                          >
                            {serialText}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold line-clamp-2 font-bengali leading-snug">
                              {vol.title}
                            </p>
                            <p className="text-[10px] opacity-65 mt-0.5">
                              {vol.language}
                              {vol.totalPages > 0 ? ` · ${vol.totalPages} ${bn ? 'পৃ.' : 'p.'}` : ''}
                              {volSaved ? (bn ? ' · অফলাইন' : ' · Offline') : ''}
                            </p>
                          </div>
                        </div>
                        {volSaved && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        )}
                      </button>

                      <div className="flex items-center gap-1.5 pt-1 border-t border-current/8">
                        <button
                          type="button"
                          onClick={() => onRead(vol)}
                          className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg bg-[#052e24] hover:bg-[#0b4635] text-[#f0d99a] text-[11px] font-bold cursor-pointer transition font-bengali"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{bn ? 'পড়ুন' : 'Read'}</span>
                        </button>
                        {vol.canDownload !== false && (
                          <button
                            type="button"
                            onClick={() => onDownload(vol)}
                            className={`min-h-[34px] px-2.5 inline-flex items-center justify-center gap-1 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
                              dark
                                ? 'border-[#d6b36a]/30 bg-white/5 hover:bg-white/10 text-[#f0d99a]'
                                : 'border-[#052e24]/15 bg-[#f8f6f0] hover:bg-[#ebe5d8] text-[#052e24]'
                            }`}
                            title={bn ? 'ডাউনলোড PDF' : 'Download PDF'}
                          >
                            <Download className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Related Books */}
          {relatedBooks.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-current/10">
              <h3 className="text-sm sm:text-base font-bold font-bengali">
                {bn ? 'সম্পর্কিত ও একই বিষয়ের বই' : 'Related Books'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {relatedBooks.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onOpenRelated(rel)}
                    className={`p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition ${
                      dark
                        ? 'bg-[#101b17] border-white/10 hover:border-[#d6b36a]/45'
                        : 'bg-[#ffffff] border-black/8 hover:border-[#052e24]/30'
                    }`}
                  >
                    <div className="w-11 h-14 rounded bg-[#052e24] overflow-hidden shrink-0 flex items-center justify-center relative">
                      {rel.coverUrl ? (
                        <img
                          src={getCoverCandidates(rel.coverUrl)[0]}
                          data-cover-idx="0"
                          alt={rel.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const candidates = getCoverCandidates(rel.coverUrl);
                            const nextIdx = Number(e.currentTarget.dataset.coverIdx || '0') + 1;
                            if (nextIdx < candidates.length) {
                              e.currentTarget.dataset.coverIdx = String(nextIdx);
                              e.currentTarget.src = candidates[nextIdx];
                            } else {
                              e.currentTarget.style.display = 'none';
                            }
                          }}
                          className="w-full h-full object-cover relative z-10"
                        />
                      ) : null}
                      <BookOpen className="w-4 h-4 text-[#d6b36a] absolute" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold line-clamp-2 font-bengali leading-snug">
                        {rel.title}
                      </p>
                      <p className="text-[11px] opacity-65 truncate mt-0.5 font-bengali">
                        {[rel.author, rel.language].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
