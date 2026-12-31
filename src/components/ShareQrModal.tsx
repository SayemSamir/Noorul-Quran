import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Share2, X } from 'lucide-react';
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
  const dialogPanelRef = useRef<HTMLDivElement | null>(null);

  useDialogA11y(open, dialogPanelRef, onClose);

  if (!open) return null;

  const shareUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://noorulquran.app';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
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
            ? 'নূরুল কুরআন — অফলাইন কুরআন, ২৯টি তাফসীর, ২৫টি হাদীস ও ইসলামিক লাইব্রেরি'
            : 'Noorul Quran — Offline Quran, 29 Tafsirs, 25 Hadith books & Islamic Library',
          url: shareUrl,
        });
      } else {
        await handleCopy();
      }
    } catch {
      // user cancelled
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={bn ? 'অ্যাপ শেয়ার করুন' : 'Share App'}
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label={bn ? 'বন্ধ করুন' : 'Close'}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-xs cursor-pointer"
      />

      <div ref={dialogPanelRef} className="nq-sheet-up relative z-10 w-full max-w-sm pt-10">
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
              {bn ? 'নূরুল কুরআন' : 'Noorul Quran'}
            </h3>
            <p className="text-xs text-[var(--nq-muted)] font-bengali">
              {bn
                ? 'কিউআর কোড স্ক্যান করে বন্ধুদের সাথে অ্যাপটি শেয়ার করুন'
                : 'Scan for Visit Noorul Quran'}
            </p>
          </div>

          <div className="mx-auto w-fit p-4 rounded-2xl bg-white border-2 border-[var(--nq-border)] shadow-sm">
            <QRCodeSVG
              value={shareUrl}
              size={188}
              level="M"
              fgColor="#6f4a31"
              bgColor="#ffffff"
            />
          </div>

          <p className="text-[11px] font-mono text-[var(--nq-brand)] bg-[var(--nq-sand)] px-3 py-1.5 rounded-full truncate">
            {shareUrl}
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="flex-1 min-h-[46px] px-4 rounded-full bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[var(--nq-text)] text-sm font-semibold font-bengali inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? (bn ? 'কপি হয়েছে' : 'Copied') : bn ? 'লিংক কপি' : 'Copy Link'}</span>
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
        </div>
      </div>
    </div>
  );
}
