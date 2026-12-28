import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  HardDrive,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  WifiOff,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { detectBackendAvailable, isNativeApp } from '../lib/apiBase';
import {
  buildPdfProxyUrl,
  downloadBookPdf,
  fetchPdfBufferResilient,
  formatBytes,
  getBookLastPage,
  getOfflinePdfBuffer,
  removeOfflineBook,
  resolveEffectivePdfUrl,
  saveBookOffline,
  setBookLastPage,
} from '../lib/offlineLibrary';
import type { LibraryBook, OfflineBookMeta, UiLang } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

function getPdfDocAssets() {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return {
    wasmUrl: `${origin}/pdfjs/wasm/`,
    cMapUrl: `${origin}/pdfjs/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${origin}/pdfjs/standard_fonts/`,
  };
}

type ReaderTint = 'light' | 'sepia' | 'night';

interface PdfBookReaderProps {
  book: LibraryBook;
  uiLang: UiLang;
  dark: boolean;
  isOfflineSaved: boolean;
  offlineMeta?: OfflineBookMeta;
  onClose: () => void;
  onOfflineChanged: (meta: OfflineBookMeta | null, bookId: string) => void;
}

interface PdfPageSheetProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
  defaultAspect: number;
  tint: ReaderTint;
  scrollRoot: HTMLElement | null;
  activePage: number;
  bn: boolean;
  onBecameVisible: (pageNum: number, ratio: number) => void;
}

/**
 * Renders one real PDF page inside a continuous vertical scroll stream.
 * Uses IntersectionObserver to lazily render pages near the viewport and
 * releases canvas bitmaps when far offscreen so huge books stay fast.
 */
function PdfPageSheet({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
  defaultAspect,
  tint,
  scrollRoot,
  activePage,
  bn,
  onBecameVisible,
}: PdfPageSheetProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);

  const [inRenderWindow, setInRenderWindow] = useState(
    () => Math.abs(pageNumber - activePage) <= 2
  );
  const [pageAspect, setPageAspect] = useState(defaultAspect);
  const pageAspectRef = useRef(defaultAspect);
  const [renderedKey, setRenderedKey] = useState<string>('');
  const [isRendering, setIsRendering] = useState(false);

  const displayWidth = Math.max(240, Math.floor(containerWidth * zoom));
  const displayHeight = Math.max(300, Math.floor(displayWidth * pageAspect));
  const renderKey = `${pageNumber}@${displayWidth}@${tint}`;

  // Observe near-viewport visibility for lazy rendering + current-page tracking
  useEffect(() => {
    const el = sheetRef.current;
    if (!el || !scrollRoot) return;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInRenderWindow(true);
          }
        }
      },
      { root: scrollRoot, rootMargin: '950px 0px 950px 0px', threshold: 0.01 }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          onBecameVisible(pageNumber, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
      },
      {
        root: scrollRoot,
        rootMargin: '-12% 0px -12% 0px',
        threshold: [0, 0.15, 0.35, 0.55, 0.75, 1],
      }
    );

    preloadObserver.observe(el);
    activeObserver.observe(el);

    return () => {
      preloadObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [scrollRoot, pageNumber, onBecameVisible]);

  // Keep memory lean by unloading pages very far from the user's current position
  const shouldKeepRendered = inRenderWindow || Math.abs(pageNumber - activePage) <= 3;
  const shouldUnmountCanvas = Math.abs(pageNumber - activePage) > 8;

  useEffect(() => {
    if (shouldUnmountCanvas && renderedKey) {
      setInRenderWindow(false);
      setRenderedKey('');
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  }, [shouldUnmountCanvas, renderedKey]);

  // Render real PDF page onto high-DPI canvas
  useEffect(() => {
    if (!shouldKeepRendered || shouldUnmountCanvas) return;
    if (renderedKey === renderKey) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;

    (async () => {
      setIsRendering(true);
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseVp = page.getViewport({ scale: 1 });
        const exactAspect = baseVp.height / Math.max(1, baseVp.width);
        if (Math.abs(exactAspect - pageAspectRef.current) > 0.02) {
          pageAspectRef.current = exactAspect;
          setPageAspect(exactAspect);
        }

        const cssScale = displayWidth / Math.max(1, baseVp.width);
        const vp = page.getViewport({ scale: cssScale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2.0);

        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore cancel error
          }
        }

        canvas.width = Math.floor(vp.width * dpr);
        canvas.height = Math.floor(vp.height * dpr);
        canvas.style.width = `${Math.floor(vp.width)}px`;
        canvas.style.height = `${Math.floor(vp.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport: vp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        if (!cancelled) {
          setRenderedKey(renderKey);
        }
      } catch (err) {
        const name = (err as { name?: string })?.name;
        if (name !== 'RenderingCancelledException') {
          // silently allow retry on next scroll
        }
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    })();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [
    pdfDoc,
    pageNumber,
    displayWidth,
    shouldKeepRendered,
    shouldUnmountCanvas,
    renderedKey,
    renderKey,
  ]);

  const canvasFilter =
    tint === 'night'
      ? 'invert(0.92) hue-rotate(180deg) contrast(0.96)'
      : tint === 'sepia'
        ? 'sepia(0.32) contrast(0.98) brightness(0.97)'
        : 'none';

  return (
    <div
      ref={sheetRef}
      data-page-number={pageNumber}
      style={{ width: `${displayWidth}px`, minHeight: `${displayHeight}px` }}
      className="relative mx-auto rounded-sm shadow-[0_8px_28px_rgba(0,0,0,0.28)] overflow-hidden bg-white select-none shrink-0"
    >
      <canvas
        ref={canvasRef}
        style={{ filter: canvasFilter }}
        className="block w-full h-auto"
      />
      {(isRendering || !renderedKey) && (
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs ${
            tint === 'night'
              ? 'bg-[#101b17] text-[#a8b3aa]'
              : tint === 'sepia'
                ? 'bg-[#f4ead2] text-[#5e4d32]'
                : 'bg-[#fcfbf8] text-[#052e24]/60'
          }`}
        >
          {isRendering && <Loader2 className="w-5 h-5 animate-spin text-[#d6b36a]" />}
          <span className="font-semibold">
            {bn ? `পৃষ্ঠা ${pageNumber}` : `Page ${pageNumber}`}
          </span>
        </div>
      )}
      <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded bg-black/55 text-white text-[10px] font-semibold pointer-events-none">
        {pageNumber}
      </span>
    </div>
  );
}

export function PdfBookReader({
  book,
  uiLang,
  dark,
  isOfflineSaved,
  offlineMeta,
  onClose,
  onOfflineChanged,
}: PdfBookReaderProps) {
  const bn = uiLang === 'bn';

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [defaultAspect, setDefaultAspect] = useState(1.414);
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loadedFromOffline, setLoadedFromOffline] = useState(false);
  const [resolvedUrl, setResolvedUrl] = useState(book.pdfUrl);

  const initialPage = useMemo(() => getBookLastPage(book.id), [book.id]);
  const [activePage, setActivePage] = useState(initialPage);
  const [pageInput, setPageInput] = useState(String(initialPage));
  const [numPages, setNumPages] = useState(book.totalPages || 0);
  const [zoom, setZoom] = useState(1.0);
  const [tint, setTint] = useState<ReaderTint>(dark ? 'night' : 'light');
  const [containerWidth, setContainerWidth] = useState(720);

  const [savingOffline, setSavingOffline] = useState(false);
  const [savePct, setSavePct] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null);
  const visRatiosRef = useRef<Map<number, number>>(new Map());
  const jumpedInitialRef = useRef(false);

  const loadPdfFromUrl = async (url: string): Promise<PDFDocumentProxy> => {
    const loadingTask = pdfjsLib.getDocument({
      url,
      rangeChunkSize: 65536 * 4,
      ...getPdfDocAssets(),
    });
    loadingTask.onProgress = (p: { loaded: number; total: number }) => {
      if (p.total > 0) {
        setLoadProgress(Math.min(98, Math.round((p.loaded / p.total) * 100)));
      }
    };
    return await loadingTask.promise;
  };

  const loadDocument = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLoadProgress(5);
    setLoadedFromOffline(false);
    jumpedInitialRef.current = false;
    visRatiosRef.current.clear();

    try {
      // 1) Try IndexedDB offline copy first for instant 100% offline reading
      const offlineBuf = await getOfflinePdfBuffer(book.id);
      if (offlineBuf) {
        const doc = await pdfjsLib.getDocument({
          data: new Uint8Array(offlineBuf),
          ...getPdfDocAssets(),
        }).promise;
        const firstPage = await doc.getPage(1);
        const vp = firstPage.getViewport({ scale: 1 });
        setDefaultAspect(vp.height / Math.max(1, vp.width));
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        const startPage = Math.min(Math.max(1, getBookLastPage(book.id)), doc.numPages);
        setActivePage(startPage);
        setPageInput(String(startPage));
        setLoadedFromOffline(true);
        setLoadProgress(100);
        setLoading(false);
        return;
      }

      // 2) Resolve final PDF URL (using Express proxy when present, or client resolution on APK/static)
      const effectivePdfUrl = await resolveEffectivePdfUrl(book);
      setResolvedUrl(effectivePdfUrl);
      const hasBackend = await detectBackendAvailable();

      let doc: PDFDocumentProxy | null = null;

      // 3A) When Express server is live, stream through safe RFC 5987 server proxy first
      if (hasBackend) {
        try {
          const proxyUrl = buildPdfProxyUrl(effectivePdfUrl, book.slug || book.title, false);
          doc = await loadPdfFromUrl(proxyUrl);
        } catch {
          doc = null;
        }
      }

      // 3B) Direct URL stream (works natively for Al-Islam & all 241 iBook PDFs on mobile APK & web!)
      if (!doc) {
        try {
          doc = await loadPdfFromUrl(effectivePdfUrl);
        } catch {
          doc = null;
        }
      }

      // 3C) Native Capacitor HTTP fallback on Android APK (bypasses WebView CORS for Dawat-e-Islami etc.)
      if (!doc && isNativeApp()) {
        const buf = await fetchPdfBufferResilient(effectivePdfUrl, book, false, (pct) =>
          setLoadProgress(pct)
        );
        doc = await pdfjsLib.getDocument({
          data: new Uint8Array(buf),
          ...getPdfDocAssets(),
        }).promise;
      }

      if (!doc) {
        throw new Error('PDF could not be loaded');
      }

      const firstPage = await doc.getPage(1);
      const vp = firstPage.getViewport({ scale: 1 });
      setDefaultAspect(vp.height / Math.max(1, vp.width));
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      const startPage = Math.min(Math.max(1, getBookLastPage(book.id)), doc.numPages);
      setActivePage(startPage);
      setPageInput(String(startPage));
      setLoadProgress(100);
    } catch {
      setError(
        bn
          ? 'বইটি অ্যাপের ভেতরে সরাসরি লোড করা যায়নি। পুনরায় চেষ্টা করুন অথবা নিচের বাটন থেকে PDF খুলুন।'
          : 'Could not render this book inline. Please retry or open the PDF directly below.'
      );
    } finally {
      setLoading(false);
    }
  }, [book, bn]);

  useEffect(() => {
    loadDocument();
  }, [loadDocument]);

  useEffect(() => {
    return () => {
      if (pdfDoc) {
        pdfDoc.cleanup().catch(() => {});
      }
    };
  }, [pdfDoc]);

  // Measure available width for crisp page sizing
  useEffect(() => {
    if (!scrollEl) return;
    const measure = () => {
      const avail = Math.max(260, Math.min(scrollEl.clientWidth - 28, 860));
      setContainerWidth(avail);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(scrollEl);
    return () => ro.disconnect();
  }, [scrollEl]);

  const scrollToPage = useCallback(
    (target: number, behavior: ScrollBehavior = 'smooth') => {
      if (!scrollEl || numPages <= 0) return;
      const clamped = Math.min(Math.max(1, target), numPages);
      const el = scrollEl.querySelector(`[data-page-number="${clamped}"]`) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior, block: 'start' });
        setActivePage(clamped);
        setPageInput(String(clamped));
      }
    },
    [scrollEl, numPages]
  );

  // Jump once to saved last-read page when book opens
  useEffect(() => {
    if (!loading && pdfDoc && scrollEl && !jumpedInitialRef.current) {
      jumpedInitialRef.current = true;
      if (activePage > 1) {
        requestAnimationFrame(() => scrollToPage(activePage, 'auto'));
      }
    }
  }, [loading, pdfDoc, scrollEl, activePage, scrollToPage]);

  const handlePageVisibility = useCallback((pageNum: number, ratio: number) => {
    if (ratio > 0) {
      visRatiosRef.current.set(pageNum, ratio);
    } else {
      visRatiosRef.current.delete(pageNum);
    }
    let bestPage = pageNum;
    let bestRatio = -1;
    visRatiosRef.current.forEach((r, p) => {
      if (r > bestRatio || (r === bestRatio && p < bestPage)) {
        bestRatio = r;
        bestPage = p;
      }
    });
    if (bestRatio > 0) {
      setActivePage(bestPage);
    }
  }, []);

  // Persist reading progress
  useEffect(() => {
    if (numPages > 0 && activePage >= 1 && activePage <= numPages) {
      setBookLastPage(book.id, activePage);
      setPageInput(String(activePage));
    }
  }, [book.id, activePage, numPages]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSaveOffline = async () => {
    if (savingOffline) return;
    setSavingOffline(true);
    setSavePct(5);
    setActionMsg(null);
    try {
      const meta = await saveBookOffline(book, (pct) => setSavePct(pct));
      setLoadedFromOffline(true);
      onOfflineChanged(meta, book.id);
      setActionMsg(
        bn
          ? `অফলাইনে সংরক্ষিত হয়েছে (${formatBytes(meta.sizeBytes)})`
          : `Saved offline (${formatBytes(meta.sizeBytes)})`
      );
    } catch {
      setActionMsg(bn ? 'অফলাইনে সংরক্ষণ করা যায়নি।' : 'Could not save offline.');
    } finally {
      setSavingOffline(false);
    }
  };

  const handleRemoveOffline = async () => {
    try {
      await removeOfflineBook(book.id);
      onOfflineChanged(null, book.id);
      setLoadedFromOffline(false);
      setActionMsg(bn ? 'অফলাইন কপি মুছে ফেলা হয়েছে।' : 'Removed offline copy.');
    } catch {
      setActionMsg(bn ? 'মুছতে সমস্যা হয়েছে।' : 'Could not remove offline copy.');
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    setActionMsg(null);
    try {
      await downloadBookPdf(book);
      setActionMsg(bn ? 'সঠিক PDF ডাউনলোড সম্পন্ন হয়েছে।' : 'PDF downloaded successfully.');
    } catch {
      setActionMsg(
        bn ? 'PDF ডাউনলোড ব্যর্থ হয়েছে — পুনরায় চেষ্টা করুন।' : 'PDF download failed — please retry.'
      );
    } finally {
      setDownloading(false);
    }
  };

  const pageNumbers = useMemo(
    () => Array.from({ length: numPages }, (_, i) => i + 1),
    [numPages]
  );

  const bgClass =
    tint === 'night'
      ? 'bg-[#081510] text-[#f5f2ea]'
      : tint === 'sepia'
        ? 'bg-[#e3d7bc] text-[#2c2214]'
        : 'bg-[#dcd8cf] text-[#052e24]';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#080f0d] text-[#f5f2ea]">
      {/* Top Reader Toolbar */}
      <header className="shrink-0 bg-[#080f0d] border-b border-[#d6b36a]/25 px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{bn ? 'ফিরে যান' : 'Back'}</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-[#f0d99a] truncate">{book.title}</h2>
            <p className="text-[10px] sm:text-[11px] text-[#a8b3aa] flex items-center gap-1.5 truncate font-bengali">
              <span>{book.category || (bn ? 'ইসলামিক বই' : 'Islamic Book')}</span>
              <span>·</span>
              <span>{book.language}</span>
              {loadedFromOffline && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                    <WifiOff className="w-3 h-3" />
                    {bn ? 'অফলাইন' : 'Offline'}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right Reader Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              setTint((t) => (t === 'light' ? 'sepia' : t === 'sepia' ? 'night' : 'light'))
            }
            title={bn ? 'রিডিং মোড পরিবর্তন' : 'Switch reading tint'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            {tint === 'night' ? (
              <Moon className="w-3.5 h-3.5 text-[#f0d99a]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#f0d99a]" />
            )}
            <span className="hidden md:inline">
              {tint === 'light'
                ? bn
                  ? 'লাইট'
                  : 'Light'
                : tint === 'sepia'
                  ? bn
                    ? 'সেপিয়া'
                    : 'Sepia'
                  : bn
                    ? 'নাইট'
                    : 'Night'}
            </span>
          </button>

          {isOfflineSaved ? (
            <button
              type="button"
              onClick={handleRemoveOffline}
              title={
                bn
                  ? `অফলাইন কপি মুছুন (${formatBytes(offlineMeta?.sizeBytes || 0)})`
                  : `Remove offline copy (${formatBytes(offlineMeta?.sizeBytes || 0)})`
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600/30 hover:bg-red-500/30 border border-emerald-400/40 text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-emerald-200" />
              <span className="hidden sm:inline">{bn ? 'সংরক্ষিত' : 'Saved'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSaveOffline}
              disabled={savingOffline}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {savingOffline ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <HardDrive className="w-3.5 h-3.5" />
              )}
              <span>
                {savingOffline
                  ? `${savePct}%`
                  : bn
                    ? 'অফলাইন সেভ'
                    : 'Save Offline'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            title={bn ? 'PDF ডাউনলোড করুন' : 'Download PDF'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-[#d6b36a]/30 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 text-[#f0d99a]" />
            )}
            <span className="hidden md:inline">{bn ? 'ডাউনলোড' : 'Download'}</span>
          </button>
        </div>
      </header>

      {actionMsg && (
        <div className="bg-[#101b17] text-[#f0d99a] text-center text-xs py-1 px-3 font-medium">
          {actionMsg}
        </div>
      )}

      {/* Continuous Vertical Scroll Real-Page Viewport */}
      <div
        ref={setScrollEl}
        className={`flex-1 overflow-auto py-4 px-2 sm:px-4 transition-colors ${bgClass}`}
      >
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-center max-w-xs mx-auto">
            <Loader2 className="w-10 h-10 animate-spin text-[#d6b36a]" />
            <p className="text-sm font-semibold">
              {bn ? 'আসল বইয়ের পৃষ্ঠা লোড হচ্ছে...' : 'Loading real book pages...'}
            </p>
            <div className="w-56 h-2 rounded-full bg-black/20 overflow-hidden">
              <div
                className="h-full bg-[#d6b36a] transition-all duration-200"
                style={{ width: `${Math.max(8, loadProgress)}%` }}
              />
            </div>
            <p className="text-xs opacity-70">{loadProgress}%</p>
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center p-4">
            <div className="max-w-sm rounded-2xl border border-[#d6b36a]/30 bg-black/15 p-6 text-center space-y-3">
              <p className="text-sm font-semibold leading-relaxed">{error}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={loadDocument}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#d6b36a] text-[#052e24] text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {bn ? 'পুনরায় চেষ্টা করুন' : 'Retry'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-white/15 text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {bn ? 'ডাউনলোড' : 'Download'}
                </button>
                {resolvedUrl && (
                  <a
                    href={resolvedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-[#d6b36a]/40 text-xs font-semibold hover:bg-white/10"
                  >
                    {bn ? 'বাইরে PDF খুলুন' : 'Open PDF'}
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : pdfDoc ? (
          <div className="flex flex-col items-center gap-4 pb-8 w-full min-w-fit">
            {pageNumbers.map((pn) => (
              <PdfPageSheet
                key={pn}
                pdfDoc={pdfDoc}
                pageNumber={pn}
                containerWidth={containerWidth}
                zoom={zoom}
                defaultAspect={defaultAspect}
                tint={tint}
                scrollRoot={scrollEl}
                activePage={activePage}
                bn={bn}
                onBecameVisible={handlePageVisibility}
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* Bottom Sticky Page Jump & Zoom Bar */}
      <footer className="shrink-0 bg-[#080f0d] border-t border-[#d6b36a]/25 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activePage <= 1 || loading}
            onClick={() => scrollToPage(activePage - 1)}
            title={bn ? 'আগের পৃষ্ঠায় যান' : 'Scroll to previous page'}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-semibold cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number.parseInt(pageInput, 10);
              if (Number.isFinite(parsed)) scrollToPage(parsed);
            }}
            className="flex items-center gap-1.5 text-xs"
          >
            <span className="hidden sm:inline text-[#a8b3aa]">
              {bn ? 'পৃষ্ঠা' : 'Page'}
            </span>
            <input
              type="number"
              min={1}
              max={Math.max(1, numPages)}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-14 text-center px-2 py-1 rounded-lg bg-white/10 border border-[#d6b36a]/30 text-[#f5f2ea] font-semibold focus:outline-none focus:border-[#d6b36a]"
            />
            <span className="text-[#a8b3aa] font-medium">/ {numPages || '—'}</span>
          </form>

          <button
            type="button"
            disabled={activePage >= numPages || loading}
            onClick={() => scrollToPage(activePage + 1)}
            title={bn ? 'পরের পৃষ্ঠায় যান' : 'Scroll to next page'}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-semibold cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        <span className="hidden md:inline text-[11px] text-[#a8b3aa]">
          {bn ? 'নিচে স্ক্রল করে পুরো বই পড়ুন' : 'Scroll continuously through all pages'}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((s) => Math.max(0.65, Number((s - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1.0)}
            className="px-2 py-1 rounded-lg bg-white/10 text-xs font-semibold min-w-[50px] text-center cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
}
