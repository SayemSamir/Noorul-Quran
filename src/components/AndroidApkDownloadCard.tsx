import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Loader2, RefreshCw, ShieldCheck, Smartphone } from 'lucide-react';
import { fetchLatestNoorulRelease, formatApkSize, type GithubReleaseInfo } from '../lib/githubRelease';
import type { UiLang } from '../types';

interface AndroidApkDownloadCardProps {
  uiLang: UiLang;
  dark?: boolean;
}

export function AndroidApkDownloadCard({ uiLang, dark = false }: AndroidApkDownloadCardProps) {
  const bn = uiLang === 'bn';
  const [release, setRelease] = useState<GithubReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRelease = async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await fetchLatestNoorulRelease(force);
      setRelease(data);
    } catch {
      setError(bn ? 'রিলিজ তথ্য লোড করতে সমস্যা হয়েছে।' : 'Failed to load release info.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadRelease();
  }, []);

  const apkUrl = release?.apkAsset?.browser_download_url || 'https://github.com/SayemSamir/Noorul-Quran/releases/download/v1.1.0/Noorul.Quran.v1.1.0.apk';
  const apkSize = release?.apkAsset ? formatApkSize(release.apkAsset.size) : '130.8 MB';
  const versionName = release?.tagName || 'v1.1.0';

  return (
    <div
      className={`rounded-3xl border p-5 sm:p-6 transition-all ${
        dark
          ? 'bg-[#0b1612] border-[#d6b36a]/35 text-[#f5f2ea]'
          : 'bg-[var(--nq-surface)] border-[var(--nq-border)] text-[var(--nq-text)]'
      } shadow-lg space-y-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <span className="w-12 h-12 rounded-2xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] flex items-center justify-center shrink-0 shadow-md">
            <Smartphone className="w-6 h-6" />
          </span>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-bold font-bengali">
                {bn ? 'অ্যান্ড্রয়েড অ্যাপ (APK)' : 'Android App (APK)'}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-[#d6b36a]/20 text-[#d6b36a] text-xs font-bold font-mono">
                {versionName}
              </span>
            </div>
            <p className="text-xs font-bengali text-[var(--nq-muted)] leading-relaxed">
              {bn
                ? 'মোবাইলে সরাসরি ইনস্টল করুন · ইন্টারনেট ছাড়াই সব ফিচার চলবে'
                : 'Direct native Android app installation · works fully offline'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadRelease(true)}
          disabled={refreshing}
          aria-label={bn ? 'রিফ্রেশ করুন' : 'Refresh'}
          className="w-9 h-9 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[var(--nq-brand)] flex items-center justify-center cursor-pointer transition"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs font-bengali">
        <div className="p-3 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)]/70">
          <p className="text-[var(--nq-muted)]">{bn ? 'ফাইলের আকার' : 'File Size'}</p>
          <p className="font-bold text-[var(--nq-text)] mt-0.5 tabular-nums">{apkSize}</p>
        </div>
        <div className="p-3 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)]/70">
          <p className="text-[var(--nq-muted)]">{bn ? 'প্ল্যাটফর্ম' : 'Platform'}</p>
          <p className="font-bold text-[var(--nq-text)] mt-0.5">Android 7.0+</p>
        </div>
        <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)]/70 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <p className="text-[var(--nq-muted)]">{bn ? 'নিরাপত্তা' : 'Security'}</p>
            <p className="font-bold text-emerald-700 dark:text-emerald-400 truncate">
              {bn ? 'অফিসিয়াল GitHub' : 'Official GitHub'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
        <a
          href={apkUrl}
          download
          className="flex-1 min-h-[48px] px-6 rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali inline-flex items-center justify-center gap-2 cursor-pointer transition shadow-md"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>
            {loading
              ? bn
                ? 'রিলিজ যাচাই হচ্ছে...'
                : 'Checking release...'
              : bn
              ? `ডাউনলোড APK (${versionName})`
              : `Download APK (${versionName})`}
          </span>
        </a>

        {release?.htmlUrl && (
          <a
            href={release.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-4 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[var(--nq-text)] text-xs font-semibold font-bengali inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <ExternalLink className="w-4 h-4 text-[var(--nq-brand)]" />
            <span>{bn ? 'GitHub রিলিজ' : 'GitHub Releases'}</span>
          </a>
        )}
      </div>

      {release?.isFallback && (
        <p className="text-[11px] text-amber-700 dark:text-amber-300 font-bengali">
          {bn
            ? 'নোট: লাইভ GitHub API সংযোগে সমস্যা হওয়ায় প্রাক-সংরক্ষিত রিলিজ দেখানো হচ্ছে।'
            : 'Note: Showing verified fallback release due to temporary API connectivity.'}
        </p>
      )}
    </div>
  );
}
