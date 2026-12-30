import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  HardDrive,
  Heart,
  Info,
  Layers,
  Loader2,
  Trash2,
} from 'lucide-react';
import { formatVolumeBadge, toBanglaDigits } from '../../lib/librarySeries';
import { CATEGORY_25_MAP } from '../../lib/libraryTaxonomy';
import { formatBytes, getCoverCandidates } from '../../lib/offlineLibrary';
import type { LibraryBook } from '../../types';

interface BookCardProps {
  book: LibraryBook;
  bn: boolean;
  dark: boolean;
  isSaved: boolean;
  offlineSize?: number;
  isSaving: boolean;
  savePct: number;
  isDownloading: boolean;
  isFavorite: boolean;
  lastPage: number;
  compact?: boolean;
  onRead: () => void;
  onOpenDetails: () => void;
  onToggleFavorite: () => void;
  onSaveOffline: () => void;
  onRemoveOffline: () => void;
  onDownload: () => void;
}

export function BookCard({
  book,
  bn,
  dark,
  isSaved,
  offlineSize,
  isSaving,
  savePct,
  isDownloading,
  isFavorite,
  lastPage,
  compact = false,
  onRead,
  onOpenDetails,
  onToggleFavorite,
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

  const catDef = book.category25 ? CATEGORY_25_MAP.get(book.category25) : undefined;
  const categoryLabel = catDef ? (bn ? catDef.labelBn : catDef.labelEn) : book.category;

  const progressPct =
    lastPage > 1 && book.totalPages > 0
      ? Math.min(100, Math.round((lastPage / book.totalPages) * 100))
      : 0;

  const isSeries = Boolean(book.seriesCount && book.seriesCount > 1);
  const displayTitle = isSeries ? book.seriesTitle || book.title : book.title;
  const volBadge = isSeries
    ? bn
      ? `${toBanglaDigits(book.seriesCount!)} খণ্ড একসাথে`
      : `${book.seriesCount} Volumes`
    : book.volumeNumber
      ? formatVolumeBadge(book.volumeNumber, bn)
      : '';

  return (
    <article
      className={`group relative rounded-2xl border overflow-hidden h-full flex flex-col transition-colors duration-150 ${
        isSeries
          ? dark
            ? 'bg-[#101b17] border-[#d6b36a]/45 hover:border-[#d6b36a]/75 shadow-[3px_3px_0_0_rgba(214,179,106,0.18)]'
            : 'bg-[#ffffff] border-[#052e24]/25 hover:border-[#052e24]/45 shadow-[3px_3px_0_0_rgba(5,46,36,0.12)]'
          : dark
            ? 'bg-[#101b17] border-[#d6b36a]/20 hover:border-[#d6b36a]/45'
            : 'bg-[#ffffff] border-[#052e24]/10 hover:border-[#052e24]/28'
      }`}
    >
      {/* Cover Frame — Clean archival emerald backdrop with zero pill clutter */}
      <div className={`relative w-full overflow-hidden bg-gradient-to-b from-[#07241c] via-[#051a14] to-[#03100c] ${compact ? 'aspect-[3/4]' : 'aspect-[3/4] sm:aspect-[4/5]'}`}>
        <button
          type="button"
          onClick={onOpenDetails}
          aria-label={bn ? `${book.title} বিস্তারিত` : `${book.title} details`}
          className="w-full h-full flex items-center justify-center p-2.5 sm:p-3.5 cursor-pointer text-left"
        >
          {!imgFailed && coverSrc ? (
            <img
              src={coverSrc}
              alt={book.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setCandidateIdx((prev) => prev + 1)}
              className="max-h-full max-w-full w-auto h-auto object-contain rounded-sm shadow-[0_10px_24px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-between p-3.5 text-center bg-gradient-to-br from-[#0c3a2e] to-[#041612] text-[#f0d99a] border border-[#d6b36a]/25 rounded-sm">
              <div className="w-full flex items-center justify-between opacity-65 text-[10px]">
                <span className="font-serif tracking-wider">NOORUL QURAN</span>
                <span>{book.language}</span>
              </div>
              <div className="my-auto space-y-1.5 px-1">
                <div className="w-9 h-9 mx-auto rounded-full bg-[#d6b36a]/15 border border-[#d6b36a]/40 flex items-center justify-center text-[#f0d99a]">
                  <BookOpen className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold line-clamp-3 font-bengali leading-snug text-[#f8f5ed]">
                  {book.title}
                </p>
                {book.author && (
                  <p className="text-[10px] text-[#d6b36a]/85 truncate font-bengali">{book.author}</p>
                )}
              </div>
              <div className="w-full pt-1.5 border-t border-[#d6b36a]/20 text-[10px] text-[#a8b3aa] truncate">
                {categoryLabel || (bn ? 'ইসলামিক বই' : 'Islamic Book')}
              </div>
            </div>
          )}
        </button>

        {/* Subtle Favorite Trigger on Top-Right */}
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={
            isFavorite
              ? bn
                ? 'প্রিয় থেকে সরান'
                : 'Remove favorite'
              : bn
                ? 'প্রিয় তালিকায় যোগ করুন'
                : 'Add to favorites'
          }
          title={
            isFavorite
              ? bn
                ? 'প্রিয় থেকে সরান'
                : 'Remove favorite'
              : bn
                ? 'প্রিয় তালিকায় যোগ করুন'
                : 'Add to favorites'
          }
          className={`absolute top-2 right-2 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-sm transition cursor-pointer ${
            isFavorite
              ? 'bg-[#052e24]/90 text-[#f0d99a] border border-[#d6b36a]/60'
              : 'bg-black/50 text-[#f5f2ea]/85 hover:bg-[#052e24]/85 hover:text-[#f0d99a]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#d6b36a] text-[#d6b36a]' : ''}`} />
        </button>

        {/* Multi-Volume Series / Volume Number Indicator (Top-Left) */}
        {volBadge && (
          <button
            type="button"
            onClick={onOpenDetails}
            className="absolute top-2 left-2 px-2 py-1 rounded-lg bg-[#052e24]/92 border border-[#d6b36a]/55 text-[#f0d99a] text-[10px] font-bold flex items-center gap-1 backdrop-blur-sm cursor-pointer shadow-sm font-bengali"
            title={isSeries ? (bn ? 'সব খণ্ড সিরিয়াল অনুযায়ী দেখুন' : 'View all volumes in serial order') : undefined}
          >
            <Layers className="w-3 h-3 shrink-0" />
            <span>{volBadge}</span>
          </button>
        )}

        {/* Subtle Saved Offline Ribbon (quiet bottom bar inside cover container) */}
        {isSaved && (
          <div className="absolute bottom-0 inset-x-0 bg-[#052e24]/92 text-[#f0d99a] px-2.5 py-1 text-[10px] font-semibold flex items-center justify-center gap-1 border-t border-[#d6b36a]/30">
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {bn ? 'অফলাইন সংরক্ষিত' : 'Offline Ready'}
              {offlineSize ? ` · ${formatBytes(offlineSize)}` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Unboxed Clean Typography & Metadata */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col gap-1.5">
        <div
          className={`flex items-center gap-1.5 text-[11px] truncate ${
            dark ? 'text-[#a8b3aa]' : 'text-[#052e24]/70'
          }`}
        >
          <span className="truncate font-medium font-bengali">{categoryLabel || (bn ? 'ইসলামিক' : 'Islamic')}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{book.language}</span>
          {book.totalPages > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 tabular-nums">
                {book.totalPages} {bn ? 'পৃ.' : 'p.'}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenDetails}
          className="text-left cursor-pointer group/title"
        >
          <h3
            className={`font-bold text-[13px] sm:text-sm leading-snug line-clamp-2 font-bengali group-hover/title:underline ${
              dark ? 'text-[#f5f2ea]' : 'text-[#052e24]'
            }`}
          >
            {displayTitle}
          </h3>
        </button>

        {book.altTitle && (
          <p
            dir="auto"
            className={`text-[11px] truncate ${dark ? 'text-[#d6b36a]/85' : 'text-[#0b4635]/80'}`}
          >
            {book.altTitle}
          </p>
        )}

        {book.author && (
          <p
            className={`text-[11px] truncate font-bengali ${
              dark ? 'text-[#a8b3aa]' : 'text-[#052e24]/75'
            }`}
          >
            {book.author}
          </p>
        )}

        {!compact && book.publisher && (
          <p
            className={`text-[10px] truncate font-bengali ${
              dark ? 'text-[#a8b3aa]/80' : 'text-[#052e24]/60'
            }`}
          >
            {book.publisher}
          </p>
        )}

        {!compact && (
          <div
            className={`text-[10px] flex items-center gap-1.5 pt-0.5 ${
              dark ? 'text-[#a8b3aa]/80' : 'text-[#052e24]/60'
            }`}
          >
            <span>{book.format || 'PDF'}</span>
            <span aria-hidden="true">·</span>
            <span>{bn ? 'অনলাইন পাঠ' : 'Read Online'}</span>
            {book.canDownload !== false && (
              <>
                <span aria-hidden="true">·</span>
                <span>{bn ? 'ডাউনলোডযোগ্য' : 'Download'}</span>
              </>
            )}
          </div>
        )}

        {lastPage > 1 && (
          <div className="pt-1 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-semibold text-[#d6b36a] tabular-nums">
              <span>{bn ? `পঠিত পৃষ্ঠা ${lastPage}` : `Page ${lastPage}`}</span>
              {progressPct > 0 && <span>{progressPct}%</span>}
            </div>
            {progressPct > 0 && (
              <div className="h-1 rounded-full bg-black/15 dark:bg-white/10 overflow-hidden">
                <div className="h-full bg-[#d6b36a]" style={{ width: `${progressPct}%` }} />
              </div>
            )}
          </div>
        )}

        {isSaving && (
          <div className="space-y-1 pt-0.5">
            <div className="h-1.5 rounded-full bg-black/15 overflow-hidden">
              <div
                className="h-full bg-[#d6b36a] transition-all duration-150"
                style={{ width: `${Math.max(8, savePct)}%` }}
              />
            </div>
            <p className="text-[10px] opacity-75 text-right tabular-nums">{savePct}%</p>
          </div>
        )}

        {/* Primary Action Row — 44px touch targets */}
        <div className="mt-auto pt-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={isSeries ? onOpenDetails : onRead}
            className="flex-1 min-h-[42px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#052e24] hover:bg-[#0b4635] text-[#f0d99a] border border-[#d6b36a]/30 text-xs font-bold whitespace-nowrap cursor-pointer transition"
          >
            {isSeries ? (
              <>
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {bn ? `সব খণ্ড (${toBanglaDigits(book.seriesCount!)})` : `Volumes (${book.seriesCount})`}
                </span>
              </>
            ) : (
              <>
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {lastPage > 1
                    ? bn
                      ? 'পড়া চালিয়ে যান'
                      : 'Continue'
                    : bn
                      ? 'পড়ুন'
                      : 'Read'}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenDetails}
            aria-label={bn ? 'বিস্তারিত দেখুন' : 'View Details'}
            title={bn ? 'বিস্তারিত' : 'Details'}
            className={`min-w-[40px] min-h-[42px] sm:min-w-[36px] sm:min-h-[38px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition ${
              dark
                ? 'border-[#d6b36a]/25 bg-white/5 hover:bg-[#d6b36a]/15 text-[#f5f2ea]'
                : 'border-black/10 bg-[#f8f6f0] hover:bg-[#ebe5d8] text-[#052e24]'
            }`}
          >
            <Info className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>

          {!compact &&
            (isSaved ? (
              <button
                type="button"
                onClick={onRemoveOffline}
                aria-label={bn ? 'অফলাইন কপি মুছুন' : 'Remove offline copy'}
                title={bn ? 'অফলাইন কপি মুছুন' : 'Remove offline copy'}
                className="min-w-[40px] min-h-[42px] sm:min-w-[36px] sm:min-h-[38px] rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-red-500/15 hover:border-red-500/40 text-emerald-500 hover:text-red-500 flex items-center justify-center shrink-0 cursor-pointer transition"
              >
                <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSaveOffline}
                disabled={isSaving}
                aria-label={bn ? 'অফলাইনে সংরক্ষণ করুন' : 'Save offline'}
                title={bn ? 'অফলাইনে সংরক্ষণ করুন' : 'Save offline'}
                className={`hidden sm:flex min-w-[36px] min-h-[38px] rounded-xl border items-center justify-center shrink-0 cursor-pointer transition disabled:opacity-50 ${
                  dark
                    ? 'border-[#d6b36a]/25 bg-white/5 hover:bg-[#d6b36a]/15 text-[#f0d99a]'
                    : 'border-black/10 bg-[#f8f6f0] hover:bg-[#ebe5d8] text-[#052e24]'
                }`}
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <HardDrive className="w-3.5 h-3.5" />
                )}
              </button>
            ))}

          {book.canDownload !== false && (
            <button
              type="button"
              onClick={onDownload}
              disabled={isDownloading}
              aria-label={bn ? 'PDF ডাউনলোড করুন' : 'Download PDF'}
              title={bn ? 'PDF ডাউনলোড করুন' : 'Download PDF'}
              className={`min-w-[40px] min-h-[42px] sm:min-w-[36px] sm:min-h-[38px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition disabled:opacity-50 ${
                dark
                  ? 'border-[#d6b36a]/25 bg-white/5 hover:bg-[#d6b36a]/15 text-[#f0d99a]'
                  : 'border-black/10 bg-[#f8f6f0] hover:bg-[#ebe5d8] text-[#052e24]'
              }`}
            >
              {isDownloading ? (
                <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin" />
              ) : (
                <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
