import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { toBnDigits } from '../lib/tafhimData';
import { TAFSIR_LANG_META, type TafsirLang, type TafsirSourceMeta } from '../lib/tafsirApi';
import { TafhimCommentary } from './TafhimCommentary';

export interface AyahTafsirPanelProps {
  lang: TafsirLang;
  dark: boolean;
  surahName: string;
  surahNumber: number;
  ayahNumber: number;
  verseRangeLabel?: string;
  bookName: string;
  author: string;
  provider: string;
  markerLabel?: string;
  clauseText?: string;
  html: string;
  plainText: string;
  fontFamily: string;
  baseFontSize: number;
  loading?: boolean;
  error?: string | null;
  unavailable?: boolean;
  unavailableMessage?: string;
  errorMessage?: string;
  availableSources?: TafsirSourceMeta[];
  selectedSourceId?: string;
  onChangeSource?: (sourceId: string) => void;
  onRetry?: () => void;
  onClose: () => void;
  fromOffline?: boolean;
  onOpenOfflineCenter?: () => void;
  onOpenFullReader?: () => void;
}

const PREVIEW_CHAR_LIMIT = 720;

function truncateHtmlSafely(raw: string, plainLengthLimit: number): string {
  const stripped = String(raw || '').replace(/^\s*<\/p>\s*/i, '');
  if (typeof DOMParser === 'undefined') {
    return stripped.slice(0, plainLengthLimit);
  }
  const doc = new DOMParser().parseFromString(`<div>${stripped}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return stripped;

  const chunks: string[] = [];
  let charCount = 0;

  const nodes = Array.from(root.childNodes);
  if (nodes.length <= 1) {
    const fullText = (root.textContent || '').replace(/\s+/g, ' ').trim();
    if (fullText.length <= plainLengthLimit) return stripped;
    const cut = fullText.slice(0, plainLengthLimit);
    const lastSpace = cut.lastIndexOf(' ');
    const safeCut = lastSpace > plainLengthLimit * 0.65 ? cut.slice(0, lastSpace) : cut;
    return `<p>${safeCut}…</p>`;
  }

  const MIN_PREVIEW_CHARS = 340;
  for (const node of nodes) {
    const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt) continue;
    const isHeading =
      node.nodeType === Node.ELEMENT_NODE &&
      /^h[1-6]$/.test((node as HTMLElement).tagName.toLowerCase());

    if (charCount + txt.length > plainLengthLimit) {
      if (charCount < MIN_PREVIEW_CHARS && !isHeading) {
        const remaining = Math.max(220, plainLengthLimit - charCount);
        const cut = txt.slice(0, remaining);
        const lastSpace = cut.lastIndexOf(' ');
        const safeCut = lastSpace > remaining * 0.65 ? cut.slice(0, lastSpace) : cut;
        chunks.push(`<p>${safeCut}…</p>`);
        break;
      }
      if (chunks.length > 0) break;
      const cut = txt.slice(0, plainLengthLimit);
      const lastSpace = cut.lastIndexOf(' ');
      const safeCut = lastSpace > plainLengthLimit * 0.65 ? cut.slice(0, lastSpace) : cut;
      chunks.push(`<p>${safeCut}…</p>`);
      break;
    }

    chunks.push(isHeading ? `<h3>${txt}</h3>` : `<p>${txt}</p>`);
    charCount += txt.length;
  }

  return chunks.length > 0 ? chunks.join('') : stripped;
}

export function AyahTafsirPanel({
  lang,
  dark,
  surahName,
  surahNumber,
  ayahNumber,
  verseRangeLabel,
  bookName,
  author,
  provider,
  markerLabel,
  clauseText,
  html,
  plainText,
  fontFamily,
  baseFontSize,
  loading = false,
  error = null,
  unavailable = false,
  unavailableMessage,
  errorMessage,
  availableSources,
  selectedSourceId,
  onChangeSource,
  onRetry,
  onClose,
  fromOffline = false,
  onOpenOfflineCenter,
  onOpenFullReader,
}: AyahTafsirPanelProps) {
  const [fontDelta, setFontDelta] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const isBn = lang === 'bn';
  const isAr = lang === 'ar';
  const isUr = lang === 'ur';
  const langMeta = TAFSIR_LANG_META[lang];
  const isRtl = langMeta.rtl;
  const effectiveFontSize = Math.max(13, Math.min(28, baseFontSize + fontDelta));
  const refLabel = verseRangeLabel || `${surahNumber}:${ayahNumber}`;
  const displayRef = isBn ? toBnDigits(refLabel) : refLabel;

  const isLengthy = plainText.length > PREVIEW_CHAR_LIMIT;
  const visibleHtml = useMemo(() => {
    if (!isLengthy || expanded) return html;
    return truncateHtmlSafely(html, PREVIEW_CHAR_LIMIT);
  }, [html, isLengthy, expanded]);

  const buildShareText = () => {
    const header = isBn
      ? `${surahName} (${displayRef}) — ${bookName}\nলেখক: ${author}`
      : `${surahName} (${refLabel}) — ${bookName}\nBy ${author}`;
    const footer = isBn ? `সূত্র: ${provider}` : `Source: ${provider}`;
    return `${header}\n\n${plainText}\n\n${footer}`;
  };

  const handleCopy = async () => {
    if (!plainText) return;
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleShare = async () => {
    if (!plainText) return;
    const payload = {
      title: `${surahName} (${refLabel}) — ${bookName}`,
      text: buildShareText(),
    };
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(payload);
        setShared(true);
        window.setTimeout(() => setShared(false), 1800);
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(payload.text);
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    } catch {
      // ignore
    }
  };

  const panelSurface = dark
    ? 'bg-[#0b1612] border-[#d6b36a]/25 text-[#f5f2ea]'
    : 'bg-[#fbf9f5] border-[#ded6c3] text-[#052e24]';

  const headerDivider = dark ? 'border-white/10' : 'border-[#052e24]/10';

  return (
    <section
      aria-label={
        isBn
          ? `বাংলা তাফসীর: ${bookName} (${displayRef})`
          : `${langMeta.nativeLabel}: ${bookName} (${refLabel})`
      }
      className={`rounded-2xl border ${panelSurface} overflow-hidden transition-all`}
    >
      {/* Clean hairline editorial header */}
      <div className={`px-4 sm:px-5 py-3.5 border-b ${headerDivider} space-y-2.5`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-semibold tracking-wider uppercase">
              <span
                className={
                  dark ? 'text-[#f0d99a]' : 'text-[#8a6a1f]'
                }
              >
                {isBn
                  ? 'বাংলা তাফসীর'
                  : isAr
                  ? 'আরবি তাফসীর · التفسير العربي'
                  : isUr
                  ? 'উর্দু তাফসীর · اردو تفسیر'
                  : langMeta.nativeLabel}
              </span>
              <span className="opacity-35">·</span>
              <span className="tabular-nums opacity-75">
                {isBn ? `আয়াত ${displayRef}` : `Ayah ${refLabel}`}
                {markerLabel ? (isBn ? ` · টীকা ${markerLabel}` : ` · Note ${markerLabel}`) : ''}
              </span>
              {fromOffline && (
                <>
                  <span className="opacity-35">·</span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold normal-case font-bengali">
                    {isBn || isAr || isUr ? 'অফলাইন সংরক্ষিত' : 'Offline Ready'}
                  </span>
                </>
              )}
            </div>

            <h4
              className={`text-sm sm:text-[15px] font-bold leading-snug ${
                isBn ? 'font-bengali' : ''
              }`}
            >
              {bookName}
            </h4>
            <p className={`text-xs opacity-70 leading-snug ${isBn ? 'font-bengali' : ''}`}>
              {author}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onOpenFullReader && (
              <button
                type="button"
                onClick={onOpenFullReader}
                aria-label={isBn ? 'সম্পূর্ণ তাফসীর ভিউ খুলুন' : 'Open full Tafsir reader'}
                title={isBn ? 'সম্পূর্ণ তাফসীর পড়ুন' : 'Full reading view'}
                className={`h-9 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  dark
                    ? 'bg-[#d6b36a]/15 text-[#f0d99a] hover:bg-[#d6b36a]/25'
                    : 'bg-[#052e24]/8 text-[#052e24] hover:bg-[#052e24]/14'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline font-bengali">
                  {isBn ? 'পূর্ণ ভিউ' : 'Full View'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isBn ? 'তাফসীর বন্ধ করুন' : 'Collapse Tafsir'}
              title={isBn ? 'বন্ধ করুন' : 'Collapse'}
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition cursor-pointer ${
                dark ? 'hover:bg-white/10 text-[#f0d99a]' : 'hover:bg-[#052e24]/8 text-[#052e24]'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Toolbar row: source switch + font size + copy + share */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {availableSources && availableSources.length > 1 && onChangeSource && selectedSourceId ? (
            <label className="inline-flex items-center gap-1.5 min-w-0">
              <BookOpen className="w-3.5 h-3.5 opacity-60 shrink-0" />
              <select
                value={selectedSourceId}
                onChange={(e) => {
                  setExpanded(false);
                  onChangeSource(e.target.value);
                }}
                aria-label={isBn ? 'তাফসীর গ্রন্থ নির্বাচন করুন' : 'Select Tafsir source'}
                className={`max-w-[215px] rounded-lg border px-2.5 py-1.5 text-xs outline-none cursor-pointer transition ${
                  isBn ? 'font-bengali' : ''
                } ${
                  dark
                    ? 'bg-[#101b17] border-white/15 text-[#f5f2ea] focus:border-[#d6b36a]'
                    : 'bg-white border-[#052e24]/15 text-[#052e24] focus:border-[#052e24]'
                }`}
              >
                {availableSources.map((src) => (
                  <option key={src.id} value={src.id}>
                    {src.shortName}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="text-[11px] opacity-60">{provider}</span>
          )}

          <div className="flex items-center gap-1">
            <div
              className={`inline-flex items-center rounded-lg border ${
                dark ? 'border-white/15 bg-[#101b17]' : 'border-[#052e24]/12 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => setFontDelta((d) => Math.max(-4, d - 1))}
                aria-label={isBn ? 'ফন্ট ছোট করুন' : 'Decrease tafsir font size'}
                title={isBn ? 'ফন্ট ছোট' : 'Smaller text'}
                className="w-8 h-8 flex items-center justify-center rounded-l-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] tabular-nums px-1.5 opacity-75">
                {effectiveFontSize}
              </span>
              <button
                type="button"
                onClick={() => setFontDelta((d) => Math.min(8, d + 1))}
                aria-label={isBn ? 'ফন্ট বড় করুন' : 'Increase tafsir font size'}
                title={isBn ? 'ফন্ট বড়' : 'Larger text'}
                className="w-8 h-8 flex items-center justify-center rounded-r-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={!plainText || loading}
              onClick={handleCopy}
              aria-label={isBn ? 'তাফসীর কপি করুন' : 'Copy Tafsir'}
              title={isBn ? 'তাফসীর কপি করুন' : 'Copy Tafsir'}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-35 ${
                dark ? 'hover:bg-white/10 text-[#f5f2ea]' : 'hover:bg-[#052e24]/8 text-[#052e24]'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              disabled={!plainText || loading}
              onClick={handleShare}
              aria-label={isBn ? 'তাফসীর শেয়ার করুন' : 'Share Tafsir'}
              title={isBn ? 'তাফসীর শেয়ার করুন' : 'Share Tafsir'}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-35 ${
                dark ? 'hover:bg-white/10 text-[#f5f2ea]' : 'hover:bg-[#052e24]/8 text-[#052e24]'
              }`}
            >
              {shared ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Body Content */}
      <div className="px-4 sm:px-5 py-4 space-y-3.5">
        {loading && (
          <div className="flex items-center gap-2.5 py-6 justify-center text-sm opacity-75">
            <Loader2 className="w-4 h-4 animate-spin text-[#d6b36a]" />
            <span className={isBn ? 'font-bengali' : ''}>
              {isBn ? 'তাফসীর লোড হচ্ছে...' : 'Loading authentic Tafsir...'}
            </span>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 flex items-start justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className={isBn ? 'font-bengali' : ''}>
                {errorMessage ||
                  (isBn
                    ? 'তাফসীর লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'
                    : 'Unable to load this Tafsir commentary right now. Please check your connection and try again.')}
              </p>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#052e24] text-[#f0d99a] text-xs font-semibold shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                {isBn ? 'আবার' : 'Retry'}
              </button>
            )}
          </div>
        )}

        {!loading && !error && unavailable && (
          <div className="space-y-2.5 py-2">
            <p className={`text-sm opacity-75 leading-relaxed ${isBn ? 'font-bengali' : ''}`}>
              {unavailableMessage ||
                (isBn
                  ? 'এই আয়াতের জন্য নির্বাচিত তাফসীর গ্রন্থে আলাদা কোনো ব্যাখ্যা পাওয়া যায়নি। নিচের যেকোনো যাচাইকৃত তাফসীর থেকে দেখুন:'
                  : 'No separate commentary is available for this verse in the selected Tafsir source. Switch to another verified source below:')}
            </p>
            {availableSources && onChangeSource && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {availableSources
                  .filter((src) => src.id !== selectedSourceId)
                  .slice(0, 3)
                  .map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => {
                        setExpanded(false);
                        onChangeSource(src.id);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                        isBn ? 'font-bengali' : ''
                      } ${
                        dark
                          ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f0d99a] hover:bg-[#172721]'
                          : 'bg-white border-[#052e24]/15 text-[#052e24] hover:bg-[#eef4f1]'
                      }`}
                    >
                      <BookOpen className="w-3 h-3 shrink-0 opacity-75" />
                      <span>{src.shortName}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}

        {!loading && !error && !unavailable && visibleHtml && (
          <>
            {clauseText && (
              <div
                className={`rounded-xl border border-[#d6b36a]/30 px-3.5 py-2 italic text-[13px] opacity-90 ${
                  isBn ? 'font-bengali' : ''
                } ${dark ? 'bg-white/[0.035]' : 'bg-[#f1ede2]/70'}`}
              >
                “{clauseText}”
              </div>
            )}

            <div className="relative" dir={isRtl ? 'rtl' : 'ltr'} lang={lang}>
              <TafhimCommentary
                html={visibleHtml}
                fontFamily={fontFamily}
                fontSize={effectiveFontSize}
                textColor={dark ? '#e6efe9' : '#1e2b27'}
                headingColor={dark ? '#f0d99a' : '#0b4635'}
              />
              {isLengthy && !expanded && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-14 ${
                    dark
                      ? 'bg-gradient-to-t from-[#0b1612] to-transparent'
                      : 'bg-gradient-to-t from-[#fbf9f5] to-transparent'
                  }`}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
              {isLengthy && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition ${
                    isBn ? 'font-bengali' : ''
                  } ${dark ? 'text-[#f0d99a] hover:text-white' : 'text-[#0b4635] hover:text-[#052e24]'}`}
                >
                  {expanded ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      {isBn ? 'সংক্ষেপে দেখুন' : 'Show Less'}
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      {isBn ? 'সম্পূর্ণ তাফসীর পড়ুন' : 'Read More'}
                    </>
                  )}
                </button>
              )}

              {onOpenFullReader && (
                <button
                  type="button"
                  onClick={onOpenFullReader}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 cursor-pointer transition ${
                    isBn ? 'font-bengali' : ''
                  } ${
                    dark
                      ? 'text-[#d6b36a] hover:text-[#f0d99a]'
                      : 'text-[#8a6a1f] hover:text-[#052e24]'
                  }`}
                >
                  <Maximize2 className="w-3 h-3" />
                  {isBn ? 'সম্পূর্ণ তাফসীর পৃষ্ঠায় খুলুন' : 'Open in full Tafsir reader'}
                </button>
              )}
            </div>
          </>
        )}

        {/* Source attribution footer */}
        <div
          className={`pt-2.5 border-t ${headerDivider} flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-75`}
        >
          <span className={isBn ? 'font-bengali' : ''}>
            {isBn ? `সূত্র: ${provider}` : `Source: ${provider}`}
          </span>
          <div className="flex items-center gap-2.5">
            {onOpenOfflineCenter && (
              <button
                type="button"
                onClick={onOpenOfflineCenter}
                className="font-semibold text-[#0b4635] dark:text-[#f0d99a] underline underline-offset-2 cursor-pointer font-bengali"
              >
                {isBn || isAr || isUr ? 'অফলাইনে সব সেভ করুন' : 'Save all offline'}
              </button>
            )}
            <span className="tabular-nums opacity-75">
              {surahName} · {isBn ? displayRef : refLabel}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

