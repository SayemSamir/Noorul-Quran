import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, Share2, Smartphone, X } from 'lucide-react';
import { fetchLatestNoorulRelease, formatApkSize, type GithubReleaseInfo } from '../lib/githubRelease';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { UiLang } from '../types';

interface ShareQrModalProps {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
}

export function ShareQrModal({ open, onClose, uiLang }: ShareQrModalProps) {
  const bn = uiLang === 'bn';
  const [copied, setCopied] = useState(false);
  const [apkCopied, setApkCopied] = useState(false);
  const [release, setRelease] = useState<GithubReleaseInfo | null>(null);
  const dialogPanelRef = useRef<HTMLDivElement | null>(null);

  useDialogA11y(open, dialogPanelRef, onClose);

  useEffect(() => {
    if (open) {
      void fetchLatestNoorulRelease().then(setRelease).catch(() => {});
    }
  }, [open]);

  if (!open) return null;

  const shareUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://noorulquran.app';

  const apkUrl = release?.apkAsset?.browser_download_url || 'https://github.com/SayemSamir/Noorul-Quran/releases/download/v1.1.0/Noorul.Quran.v1.1.0.apk';
  const apkSize = release?.apkAsset ? formatApkSize(release.apkAsset.size) : '130.8 MB';
  const versionName = release?.tagName || 'v1.1.0';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback ignored
    }
  };

  const handleCopyApkLink = async () => {
    try {
      await navigator.clipboard.writeText(apkUrl);
      setApkCopied(true);
      window.setTimeout(() => setApkCopied(false), 1800);
    } catch {
      // fallback ignored
    }
  };

  const handleNativeShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: bn ? 'নূরুল কুরআন' : 'Noorul Quran',
          text: bn
            ? 'নূরুল কুরআন অ্যান্ড্রয়েড অ্যাপ ডাউনলোড করুন'
            : 'Download Noorul Quran Android App',
          url: apkUrl,
        });
      } else {
        await handleCopyApkLink();
      }
    } catch {
      // user cancelled
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={bn ? 'অ্যাপ শেয়ার ও ডাউনলোড' : 'Share & Download App'}
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 overflow-y-auto"
    >
      <button
        type="button"
        aria-label={bn ? 'বন্ধ করুন' : 'Close'}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-xs cursor-pointer"
      />

      <div ref={dialogPanelRef} className="nq-sheet-up relative z-10 w-full max-w-md pt-10 my-auto">
        <div className="relative rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl px-6 pt-14 pb-6 text-center space-y-5">
          {/* Overlapping circular Noorul Quran logo */}
          <img
            src="/noorul-logo-round.png"
            alt="Noorul Quran"
            className="w-20 h-20 rounded-full object-contain border-4 border-[var(--nq-bg)] bg-[#052e24] shadow-lg absolute -top-10 left-1/2 -translate-x-1/2"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            className="absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center text-[var(--nq-text-secondary)] hover:bg-[var(--nq-sand)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="space-y-1">
            <h3 className="text-xl font-bold font-bengali text-[var(--nq-text)]">
              {bn ? 'নূরুল কুরআন অ্যান্ড্রয়েড অ্যাপ' : 'Noorul Quran Android App'}
            </h3>
            <p className="text-xs text-[var(--nq-muted)] font-bengali">
              {bn
                ? 'কিউআর কোড স্ক্যান করলেই সরাসরি APK ডাউনলোড শুরু হবে'
                : 'Scan QR code to start direct APK download'}
            </p>
          </div>

          <div className="mx-auto w-fit p-4 rounded-2xl bg-white border-2 border-[var(--nq-border)] shadow-sm">
            {/* QR code points directly to the latest APK file URL so scanning triggers instant download */}
            <QRCodeSVG
              value={apkUrl}
              size={172}
              level="M"
              fgColor="#052e24"
              bgColor="#ffffff"
            />
          </div>

          <p className="text-[11px] font-mono text-[var(--nq-brand)] bg-[var(--nq-sand)] px-3 py-1.5 rounded-full truncate">
            {apkUrl}
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopyApkLink()}
              className="flex-1 min-h-[46px] px-4 rounded-full bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[var(--nq-text)] text-sm font-semibold font-bengali inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {apkCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{apkCopied ? (bn ? 'লিংক কপি হয়েছে!' : 'Link Copied!') : bn ? 'APK লিংক কপি' : 'Copy APK Link'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="flex-1 min-h-[46px] px-4 rounded-full bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-semibold font-bengali inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Share2 className="w-4 h-4" />
              <span>{bn ? 'শেয়ার করুন' : 'Share'}</span>
            </button>
          </div>

          {/* Dedicated Android APK Download Section */}
          <div className="pt-3 border-t border-[var(--nq-border)] space-y-2.5 text-left font-bengali">
            <div className="flex items-center justify-between text-xs text-[var(--nq-muted)] px-1">
              <span className="flex items-center gap-1.5 font-bold text-[var(--nq-text)]">
                <Smartphone className="w-4 h-4 text-[var(--nq-brand)]" />
                <span>{bn ? 'অ্যান্ড্রয়েড নেটিভ অ্যাপ' : 'Android Native App'}</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--nq-sand)] text-[var(--nq-brand)] font-mono font-bold text-[11px]">
                {versionName} ({apkSize})
              </span>
            </div>

            <a
              href={apkUrl}
              download
              className="w-full min-h-[46px] px-4 rounded-2xl bg-gradient-to-r from-emerald-800 to-[var(--nq-brand)] hover:from-emerald-900 hover:to-emerald-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>{bn ? `ডাউনলোড APK (${versionName})` : `Download APK (${versionName})`}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
