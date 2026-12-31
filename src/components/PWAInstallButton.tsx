import React, { useCallback, useRef, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { UiLang } from '../types';

interface PWAInstallButtonProps {
  uiLang: UiLang;
  variant?: 'header' | 'drawer';
  dark?: boolean;
}

export function PWAInstallButton({
  uiLang,
  variant = 'header',
  dark = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const iosGuideRef = useRef<HTMLDivElement | null>(null);
  const closeIOSGuide = useCallback(() => setShowIOSGuide(false), []);
  useDialogA11y(showIOSGuide, iosGuideRef, closeIOSGuide);
  const bn = uiLang === 'bn';

  if (isInstalled) return null;

  if (!isInstallable && !isIOS) return null;

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'drawer' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`w-full rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 transition cursor-pointer shadow-xs ${
            dark
              ? 'bg-[#d6b36a]/15 border-[#d6b36a]/45 text-[#f0d99a] hover:bg-[#d6b36a]/25'
              : 'bg-[#101b17] border-[#d6b36a]/45 text-[#f5f2ea] hover:bg-[#17251f]'
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#d6b36a] text-[#0b4635] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </span>
            <span className="text-left min-w-0">
              <span className="block text-sm font-bold truncate font-bengali">
                {bn ? 'অ্যাপ ইনস্টল করুন' : 'Install App'}
              </span>
              <span className="block text-[11px] opacity-80 truncate font-bengali">
                {bn ? 'অফলাইনে দ্রুত ব্যবহারের জন্য' : 'Fast offline home-screen access'}
              </span>
            </span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title={bn ? 'অ্যাপ ইনস্টল করুন' : 'Install App'}
          aria-label={bn ? 'অ্যাপ ইনস্টল করুন' : 'Install App'}
          className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] sm:min-w-0 px-2 sm:px-3 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#0b4635] text-[11px] sm:text-xs font-bold shadow cursor-pointer transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d99a]"
        >
          <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span className="hidden sm:inline font-bengali">{bn ? 'ইনস্টল' : 'Install'}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'iPhone / iPad এ ইনস্টল করুন' : 'Install on iPhone / iPad'}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close install guide'}
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
          />
          <div
            ref={iosGuideRef}
            className="relative z-10 w-full max-w-sm rounded-2xl bg-[#ffffff] dark:bg-[#101b17] text-[#052e24] dark:text-[#f5f2ea] border border-[#d6b36a]/35 shadow-2xl overflow-hidden"
          >
            <div className="bg-[#101b17] text-[#f0d99a] px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm font-bengali">
                {bn ? 'iPhone / iPad এ ইনস্টল করুন' : 'Install on iPhone / iPad'}
              </h3>
              <button
                type="button"
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setShowIOSGuide(false)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm font-bengali leading-relaxed">
              <p className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#101b17] text-[#f0d99a] text-xs font-bold flex items-center justify-center shrink-0">
                  {bn ? '১' : '1'}
                </span>
                <span>
                  {bn ? 'Safari-এর নিচে ' : 'Tap the '}
                  <Share className="inline w-4 h-4 text-[#0b4635] dark:text-[#f0d99a] mx-0.5" />
                  <strong>{bn ? 'Share বাটনে' : 'Share button'}</strong>
                  {bn ? ' ট্যাপ করুন।' : ' in Safari toolbar.'}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#101b17] text-[#f0d99a] text-xs font-bold flex items-center justify-center shrink-0">
                  {bn ? '২' : '2'}
                </span>
                <span>
                  {bn ? 'নিচে স্ক্রল করে ' : 'Scroll down and tap '}
                  <strong>{bn ? '"Add to Home Screen"' : '"Add to Home Screen"'}</strong>
                  {bn ? ' নির্বাচন করুন।' : '.'}
                </span>
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-2 w-full py-2.5 rounded-xl bg-[#101b17] text-[#f0d99a] border border-[#d6b36a]/30 font-semibold cursor-pointer hover:bg-[#17251f] transition"
              >
                {bn ? 'ঠিক আছে' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
