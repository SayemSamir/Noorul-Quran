import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Bug,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  FolderKanban,
  Globe,
  Headphones,
  Heart,
  HelpCircle,
  Library,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MoonStar,
  Navigation,
  RefreshCw,
  ScrollText,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { HexBadge } from './HexBadge';
import type { LastReadEntry } from '../lib/quranCollections';
import { RECITERS } from '../data/reciters';
import { DAILY_AYAHS, getSurahBnMeaning, getSurahBnName, pad2Bn, toBnDigits } from '../lib/quranMeta';
import { loadTafhimDataset, type TafhimChapter } from '../lib/tafhimData';
import {
  ALL_TAFSIR_LANGS,
  TAFSIR_LANG_META,
  VERIFIED_TAFSIR_SOURCES,
} from '../lib/tafsirApi';
import { formatExactCatalogCount } from '../lib/libraryCatalogStats';
import { getOfflineValue, listOfflineKeys, setOfflineValue } from '../lib/offlineStore';
import type { AppTab, SurahSummary, UiLang } from '../types';

function PageHeader({ title, onBack, right }: { title: string; onBack: () => void; right?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-10 -mx-3 px-3 py-3 md:mx-0 md:px-0 bg-[var(--nq-bg)] flex items-center justify-between gap-2 border-b border-[var(--nq-border)]/70 mb-4">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold font-bengali text-[var(--nq-text)] truncate">{title}</h1>
      </div>
      {right}
    </div>
  );
}

/* 1. Daily Ayah View */
export function DailyAyahView({
  uiLang,
  surahs,
  onOpenSurah,
  onBack,
}: {
  uiLang: UiLang;
  surahs: SurahSummary[];
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
  onBack: () => void;
}) {
  const bn = uiLang === 'bn';
  const [idx, setIdx] = useState(() => Math.floor(Date.now() / 86400000) % DAILY_AYAHS.length);
  const item = DAILY_AYAHS[idx];
  const target = surahs.find((s) => s.number === item.surah);

  const handleShare = async () => {
    const text = `${item.arabic}\n\n"${bn ? item.bn : item.en}"\n— ${bn ? item.surahNameBn : item.surahNameEn} (${item.surah}:${item.ayah})\n\nNoorul Quran`;
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch {
      // ignore cancel
    }
  };

  return (
    <div className="max-w-2xl mx-auto pb-10">
      <PageHeader title={bn ? 'আজকের আয়াত' : 'Daily Ayah'} onBack={onBack} />
      <div className="py-8 px-5 sm:px-8 rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] text-center space-y-6 shadow-xs">
        <button
          type="button"
          onClick={() => target && onOpenSurah(target, item.ayah)}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--nq-sand)] text-xs font-bold font-bengali text-[var(--nq-brand)] cursor-pointer"
        >
          <span>
            {bn
              ? `${item.surahNameBn} ${toBnDigits(item.surah)}:${toBnDigits(item.ayah)}`
              : `${item.surahNameEn} ${item.surah}:${item.ayah}`}
          </span>
        </button>

        <p
          dir="rtl"
          lang="ar"
          className="font-arabic text-3xl sm:text-4xl leading-[2.25] text-[var(--nq-text)]"
        >
          {item.arabic}
        </p>

        <p className="font-bengali text-base sm:text-lg leading-[1.9] text-[var(--nq-text-secondary)] max-w-xl mx-auto">
          {bn ? item.bn : item.en}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="min-h-[44px] px-5 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-sm font-bold font-bengali inline-flex items-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[var(--nq-brand)]" />
            <span>{bn ? 'শেয়ার করুন' : 'Share'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIdx((i) => (i + 1) % DAILY_AYAHS.length)}
            className="min-h-[44px] px-5 rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{bn ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* 2. Last Read History View */
export function LastReadView({
  uiLang,
  surahs,
  history,
  onClearHistory,
  onOpenSurah,
  onBack,
}: {
  uiLang: UiLang;
  surahs: SurahSummary[];
  history: LastReadEntry[];
  onClearHistory: () => void;
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
  onBack: () => void;
}) {
  const bn = uiLang === 'bn';
  return (
    <div className="max-w-2xl mx-auto pb-10">
      <PageHeader
        title={bn ? 'সর্বশেষ পড়া' : 'Last Read'}
        onBack={onBack}
        right={
          history.length > 0 ? (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nq-sand)] text-xs font-bold font-bengali text-[var(--nq-brand)] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{bn ? 'মুছুন' : 'Clear'}</span>
            </button>
          ) : null
        }
      />

      {history.length === 0 ? (
        <div className="py-20 text-center space-y-2 text-[var(--nq-muted)] font-bengali">
          <Clock className="w-10 h-10 mx-auto opacity-35" />
          <p className="text-base font-bold text-[var(--nq-brand)]">
            {bn ? 'এখনো কোনো পড়ার ইতিহাস নেই' : 'No reading history yet'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--nq-border)]/70">
          {history.map((h, i) => {
            const target = surahs.find((s) => s.number === h.surahNumber);
            return (
              <button
                key={`${h.surahNumber}-${h.ayahNumber}-${i}`}
                type="button"
                onClick={() => target && onOpenSurah(target, h.ayahNumber)}
                className="w-full py-3.5 px-2 hover:bg-[var(--nq-sand)]/55 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <HexBadge label={bn ? pad2Bn(h.surahNumber) : String(h.surahNumber).padStart(2, '0')} />
                  <div className="min-w-0">
                    <p className="text-[15.5px] font-bold font-bengali truncate">
                      {bn ? h.surahNameBn || getSurahBnName(h.surahNumber, h.surahName) : h.surahName}
                    </p>
                    <p className="text-xs font-bengali text-[var(--nq-muted)]">
                      {bn
                        ? `আয়াত ${toBnDigits(h.ayahNumber)} · ${new Date(h.visitedAt).toLocaleDateString('bn-BD')}`
                        : `Ayah ${h.ayahNumber} · ${new Date(h.visitedAt).toLocaleDateString()}`}
                    </p>
                  </div>
                </div>
                <span dir="rtl" lang="ar" className="font-arabic text-xl text-[var(--nq-brand)] shrink-0">
                  {(h.surahArabicName || target?.name || '').replace('سُورَةُ ', '')}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const SAFE_SURAH_INTRO_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'p',
  'span',
  'br',
  'ul',
  'ol',
  'li',
  'sup',
  'sub',
  'hr',
  'b',
  'strong',
  'em',
  'i',
]);

function renderSafeHtmlNode(node: ChildNode, key: string): React.ReactNode {
  if (node.nodeType === 3) {
    return node.textContent;
  }
  if (node.nodeType !== 1) return null;

  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  const children = Array.from(el.childNodes).map((child, idx) =>
    renderSafeHtmlNode(child, `${key}-${idx}`)
  );

  if (!SAFE_SURAH_INTRO_TAGS.has(tag)) {
    return <React.Fragment key={key}>{children}</React.Fragment>;
  }

  switch (tag) {
    case 'h1':
      return (
        <h3 key={key} className="text-lg font-bold text-[var(--nq-text)] pt-2">
          {children}
        </h3>
      );
    case 'h2':
      return (
        <h4 key={key} className="text-base font-bold text-[var(--nq-brand)] pt-2">
          {children}
        </h4>
      );
    case 'h3':
    case 'h4':
      return (
        <h5 key={key} className="text-[15px] font-bold text-[var(--nq-text)] pt-1">
          {children}
        </h5>
      );
    case 'p':
      return (
        <p key={key} className="leading-[1.9]">
          {children}
        </p>
      );
    case 'br':
      return <br key={key} />;
    case 'hr':
      return <hr key={key} className="border-[var(--nq-border)] my-3" />;
    case 'ul':
      return (
        <ul key={key} className="list-disc pl-5 space-y-1.5">
          {children}
        </ul>
      );
    case 'ol':
      return (
        <ol key={key} className="list-decimal pl-5 space-y-1.5">
          {children}
        </ol>
      );
    case 'li':
      return <li key={key}>{children}</li>;
    case 'sup':
      return (
        <sup key={key} className="text-[11px] font-bold text-[var(--nq-brand)]">
          {children}
        </sup>
      );
    case 'sub':
      return (
        <sub key={key} className="text-[11px]">
          {children}
        </sub>
      );
    case 'b':
    case 'strong':
      return (
        <strong key={key} className="font-bold text-[var(--nq-text)]">
          {children}
        </strong>
      );
    case 'em':
    case 'i':
      return (
        <em key={key} className="italic">
          {children}
        </em>
      );
    default:
      return <span key={key}>{children}</span>;
  }
}

function renderSafeSurahIntro(rawHtml: string): React.ReactNode {
  if (!rawHtml.trim()) return null;
  if (typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
      doc.querySelectorAll('script, style, iframe, object, embed, link, meta').forEach((n) => n.remove());
      return Array.from(doc.body.childNodes).map((node, idx) =>
        renderSafeHtmlNode(node, `intro-${idx}`)
      );
    } catch {
      // fall through to safe plain text fallback
    }
  }
  const plain = rawHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return <p>{plain}</p>;
}

/* 3. Quran Info / Surah Introductions (Real offline Tafhimul Quran chapter data) */
export function QuranInfoView({
  uiLang,
  surahs,
  onOpenSurah,
  onBack,
}: {
  uiLang: UiLang;
  surahs: SurahSummary[];
  onOpenSurah: (surah: SurahSummary) => void;
  onBack: () => void;
}) {
  const bn = uiLang === 'bn';
  const [chapters, setChapters] = useState<TafhimChapter[]>([]);
  const [selected, setSelected] = useState<SurahSummary | null>(null);

  useEffect(() => {
    loadTafhimDataset()
      .then((d) => setChapters(d.chapters ?? []))
      .catch(() => {});
  }, []);

  if (selected) {
    const ch = chapters.find((c) => c.i === selected.number);
    return (
      <div className="max-w-2xl mx-auto pb-10">
        <PageHeader
          title={bn ? getSurahBnName(selected.number, selected.englishName) : selected.englishName}
          onBack={() => setSelected(null)}
        />
        <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-5 sm:p-7 space-y-4 font-bengali">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--nq-border)] pb-4">
            <div>
              <p className="text-lg font-bold">{bn ? getSurahBnName(selected.number, selected.englishName) : selected.englishName}</p>
              <p className="text-xs text-[var(--nq-muted)]">
                {bn ? getSurahBnMeaning(selected.number, selected.englishNameTranslation) : selected.englishNameTranslation}{' '}
                ·{' '}
                {selected.revelationType === 'Meccan' ? (bn ? 'মাক্কী' : 'Meccan') : bn ? 'মাদানী' : 'Medinan'}{' '}
                ·{' '}
                {bn ? `${toBnDigits(selected.numberOfAyahs)} আয়াত` : `${selected.numberOfAyahs} ayahs`}
              </p>
            </div>
            <span dir="rtl" lang="ar" className="font-arabic text-3xl text-[var(--nq-brand)]">
              {selected.name.replace('سُورَةُ ', '')}
            </span>
          </div>
          {ch?.d ? (
            <div className="text-[15px] leading-[1.9] text-[var(--nq-text-secondary)] space-y-3">
              {renderSafeSurahIntro(ch.d)}
            </div>
          ) : (
            <p className="text-sm text-[var(--nq-muted)]">
              {bn
                ? `সূরা ${getSurahBnName(selected.number)} পবিত্র কুরআনের ${toBnDigits(selected.number)}তম সূরা। এতে মোট ${toBnDigits(selected.numberOfAyahs)}টি আয়াত রয়েছে।`
                : `Surah ${selected.englishName} is chapter ${selected.number} of the Quran with ${selected.numberOfAyahs} ayahs.`}
            </p>
          )}
          <button
            type="button"
            onClick={() => onOpenSurah(selected)}
            className="w-full min-h-[46px] rounded-2xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-sm font-bold cursor-pointer"
          >
            {bn ? 'এই সূরা পড়ুন' : 'Read This Surah'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-10">
      <PageHeader title={bn ? 'কুরআনের তথ্য' : 'Quran Info'} onBack={onBack} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {surahs.map((s) => (
          <button
            key={s.number}
            type="button"
            onClick={() => setSelected(s)}
            className="p-3.5 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)]/80 hover:bg-[var(--nq-sand)]/60 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <HexBadge label={bn ? pad2Bn(s.number) : String(s.number).padStart(2, '0')} />
              <div className="min-w-0">
                <p className="text-[15px] font-bold font-bengali truncate">
                  {bn ? getSurahBnName(s.number, s.englishName) : s.englishName}
                </p>
                <p className="text-xs font-bengali text-[var(--nq-muted)] truncate">
                  {bn ? getSurahBnMeaning(s.number, s.englishNameTranslation) : s.englishNameTranslation}
                </p>
              </div>
            </div>
            <span dir="rtl" lang="ar" className="font-arabic text-xl text-[var(--nq-text)]/80 shrink-0">
              {s.name.replace('سُورَةُ ', '')}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* 4. Shaan-e-Nuzul View — 3-level drill-down (Surah List -> Full Filterable Ayah List -> Context Detail View) */
export function ShaanENuzulView({
  uiLang,
  surahs,
  onOpenSurah,
  onBack,
}: {
  uiLang: UiLang;
  surahs: SurahSummary[];
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
  onBack: () => void;
}) {
  const bn = uiLang === 'bn';
  const [selectedSurah, setSelectedSurah] = useState<SurahSummary | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<{ ayah: number; text: string } | null>(null);
  const [entries, setEntries] = useState<Array<{ ayah: number; text: string }>>([]);
  const [sourceKind, setSourceKind] = useState<'wahidi' | 'muyassar'>('wahidi');
  const [cachedSurahSet, setCachedSurahSet] = useState<Set<number>>(new Set());
  const [surahQuery, setSurahQuery] = useState('');
  const [ayahQuery, setAyahQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(40);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listOfflineKeys('tafsir_surahs')
      .then((keys) => {
        const nums = new Set<number>();
        for (const k of keys) {
          if (k.startsWith('asbab:')) {
            const n = Number(k.slice('asbab:'.length));
            if (Number.isFinite(n)) nums.add(n);
          }
        }
        setCachedSurahSet(nums);
      })
      .catch(() => {});
  }, []);

  const openSurahNuzul = async (s: SurahSummary) => {
    setSelectedSurah(s);
    setSelectedEntry(null);
    setEntries([]);
    setAyahQuery('');
    setVisibleLimit(40);
    setError(null);
    setLoading(true);
    const cacheKey = `asbab:${s.number}`;
    const metaKey = `asbab_src:${s.number}`;
    try {
      const [cached, cachedSrc] = await Promise.all([
        getOfflineValue<Array<{ ayah: number; text: string }>>('tafsir_surahs', cacheKey),
        getOfflineValue<'wahidi' | 'muyassar'>('tafsir_surahs', metaKey),
      ]);
      if (cached && cached.length > 0) {
        setEntries(cached);
        if (cachedSrc === 'muyassar' || cachedSrc === 'wahidi') {
          setSourceKind(cachedSrc);
        } else {
          // Infer Arabic vs English safely
          const sample = cached[0]?.text || '';
          setSourceKind(/[\u0600-\u06FF]/.test(sample) && !/[a-zA-Z]{4}/.test(sample) ? 'muyassar' : 'wahidi');
        }
        setLoading(false);
        return;
      }
      const wahidiRes = await fetch(
        `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/en-asbab-al-nuzul-by-al-wahidi/${s.number}.json`
      ).catch(() => null);
      const usedWahidi = Boolean(wahidiRes && wahidiRes.ok);
      const sourceRes = usedWahidi
        ? wahidiRes!
        : await fetch(
            `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafsir-muyassar/${s.number}.json`
          );
      if (!sourceRes.ok) throw new Error('Unavailable');
      const json = (await sourceRes.json()) as { ayahs?: Array<{ ayah: number; text: string }> };
      const list = (json.ayahs ?? []).filter((a) => typeof a.text === 'string' && a.text.trim().length > 20);
      const src: 'wahidi' | 'muyassar' = usedWahidi ? 'wahidi' : 'muyassar';
      setSourceKind(src);
      setEntries(list);
      if (list.length > 0) {
        setCachedSurahSet((prev) => new Set(prev).add(s.number));
        void setOfflineValue('tafsir_surahs', cacheKey, list);
        void setOfflineValue('tafsir_surahs', metaKey, src);
      }
    } catch {
      setError(
        bn
          ? 'এই সূরার শানে নুযূল এখন লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।'
          : 'Could not load revelation context for this Surah.'
      );
    } finally {
      setLoading(false);
    }
  };

  const sourceLabel =
    sourceKind === 'wahidi'
      ? bn
        ? 'আসবাবুন নুযূল · ইমাম আল-ওয়াহিদী (ইংরেজি মূল)'
        : 'Asbab al-Nuzul · Imam al-Wahidi (English)'
      : bn
      ? 'তাফসীরে মুয়াসসার (আরবি প্রাসঙ্গিক ব্যাখ্যা)'
      : 'Tafsir al-Muyassar (Arabic fallback)';

  /* Level 3: Ayah Context Detail View */
  if (selectedSurah && selectedEntry) {
    const surahTitle = bn ? getSurahBnName(selectedSurah.number) : selectedSurah.englishName;
    const copyKey = `${selectedSurah.number}:${selectedEntry.ayah}`;
    return (
      <div className="max-w-2xl mx-auto pb-10">
        <PageHeader
          title={
            bn
              ? `${surahTitle} · আয়াত ${toBnDigits(selectedEntry.ayah)}`
              : `${surahTitle} · Ayah ${selectedEntry.ayah}`
          }
          onBack={() => setSelectedEntry(null)}
        />

        <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-5 sm:p-7 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--nq-border)]/70 text-xs font-bengali">
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--nq-brand)]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              {bn
                ? `সূরা ${surahTitle} · ${toBnDigits(selectedSurah.number)}:${toBnDigits(selectedEntry.ayah)}`
                : `${selectedSurah.englishName} · ${selectedSurah.number}:${selectedEntry.ayah}`}
            </span>
            <span className="text-[11px] text-[var(--nq-muted)]">{sourceLabel}</span>
          </div>

          <p
            dir={sourceKind === 'muyassar' ? 'rtl' : 'ltr'}
            className="text-[15.5px] leading-[1.9] text-[var(--nq-text-secondary)] whitespace-pre-wrap"
          >
            {selectedEntry.text}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    `${surahTitle} (${selectedSurah.number}:${selectedEntry.ayah})\n\n${selectedEntry.text}`
                  );
                  setCopiedId(copyKey);
                  window.setTimeout(() => setCopiedId(null), 1500);
                } catch {
                  // ignore
                }
              }}
              className="min-h-[46px] rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[var(--nq-text)] text-sm font-bold font-bengali inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedId === copyKey ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4 text-[var(--nq-brand)]" />
              )}
              <span>{copiedId === copyKey ? (bn ? 'কপি হয়েছে' : 'Copied') : bn ? 'কপি করুন' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSurah(selectedSurah, selectedEntry.ayah)}
              className="min-h-[46px] rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>{bn ? 'সূরায় পড়ুন' : 'Read in Surah'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* Level 2: Ayah Number List inside selected Surah */
  if (selectedSurah) {
    const q = ayahQuery.trim().toLowerCase();
    const filteredEntries = q
      ? entries.filter(
          (e) =>
            String(e.ayah) === q ||
            toBnDigits(e.ayah) === q ||
            e.text.toLowerCase().includes(q)
        )
      : entries;
    const shownEntries = filteredEntries.slice(0, visibleLimit);

    return (
      <div className="max-w-2xl mx-auto pb-10 space-y-4">
        <PageHeader
          title={bn ? `শানে নুযূল · ${getSurahBnName(selectedSurah.number)}` : `Context · ${selectedSurah.englishName}`}
          onBack={() => setSelectedSurah(null)}
        />
        {loading ? (
          <div className="py-16 flex flex-col items-center gap-3 text-[var(--nq-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--nq-brand)]" />
            <p className="text-sm font-bengali">{bn ? 'তথ্য লোড হচ্ছে...' : 'Loading context...'}</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-[var(--nq-sand)] text-center space-y-3 font-bengali text-[var(--nq-text-secondary)]">
            <p className="text-sm">{error}</p>
            <button
              type="button"
              onClick={() => void openSurahNuzul(selectedSurah)}
              className="px-4 py-2 rounded-xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{bn ? 'আবার চেষ্টা করুন' : 'Retry'}</span>
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[var(--nq-sand)] text-center text-sm font-bengali text-[var(--nq-text-secondary)]">
            {bn
              ? 'এই সূরার পৃথক কোনো শানে নুযূল এন্ট্রি পাওয়া যায়নি।'
              : 'No individual revelation context entries found for this Surah.'}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bengali text-[var(--nq-muted)]">
              <span>{sourceLabel}</span>
              <span className="tabular-nums font-semibold text-[var(--nq-brand)]">
                {bn ? `মোট ${toBnDigits(filteredEntries.length)}টি এন্ট্রি` : `${filteredEntries.length} entries`}
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] pointer-events-none" />
              <input
                type="text"
                value={ayahQuery}
                onChange={(e) => {
                  setAyahQuery(e.target.value);
                  setVisibleLimit(40);
                }}
                placeholder={bn ? 'আয়াত নম্বর বা শব্দ দিয়ে খুঁজুন...' : 'Filter by ayah number or keyword...'}
                className="w-full h-10 pl-10 pr-9 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] focus:border-[var(--nq-brand)] text-sm font-bengali outline-none text-[var(--nq-text)] placeholder:text-[var(--nq-muted)]"
              />
              {ayahQuery && (
                <button
                  type="button"
                  onClick={() => setAyahQuery('')}
                  aria-label={bn ? 'মুছুন' : 'Clear'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] hover:text-[var(--nq-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {shownEntries.map((e) => (
                <button
                  key={e.ayah}
                  type="button"
                  onClick={() => setSelectedEntry(e)}
                  className="w-full p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] hover:bg-[var(--nq-sand)]/55 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold font-bengali text-[var(--nq-brand)]">
                      {bn
                        ? `আয়াত ${toBnDigits(selectedSurah.number)}:${toBnDigits(e.ayah)}`
                        : `Ayah ${selectedSurah.number}:${e.ayah}`}
                    </p>
                    <p
                      dir={sourceKind === 'muyassar' ? 'rtl' : 'ltr'}
                      className="text-xs text-[var(--nq-muted)] line-clamp-2"
                    >
                      {e.text}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--nq-muted)] shrink-0" />
                </button>
              ))}
            </div>

            {visibleLimit < filteredEntries.length && (
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((v) => v + 40)}
                  className="min-h-[42px] px-5 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-xs font-bold font-bengali text-[var(--nq-brand)] cursor-pointer"
                >
                  {bn
                    ? `আরও দেখুন (${toBnDigits(filteredEntries.length - visibleLimit)} বাকি)`
                    : `Show more (${filteredEntries.length - visibleLimit} remaining)`}
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleLimit(filteredEntries.length)}
                  className="min-h-[42px] px-4 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] text-xs font-semibold font-bengali text-[var(--nq-text-secondary)] cursor-pointer"
                >
                  {bn ? 'সব দেখুন' : 'Show all'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  /* Level 1: Surah Directory */
  const sq = surahQuery.trim().toLowerCase();
  const filteredSurahs = sq
    ? surahs.filter((s) => {
        const bnName = getSurahBnName(s.number, s.englishName).toLowerCase();
        return (
          String(s.number) === sq ||
          toBnDigits(s.number) === sq ||
          bnName.includes(sq) ||
          s.englishName.toLowerCase().includes(sq) ||
          s.name.includes(sq)
        );
      })
    : surahs;

  return (
    <div className="max-w-3xl mx-auto pb-10 space-y-4">
      <PageHeader title={bn ? 'শানে নুযূল' : 'Revelation Context'} onBack={onBack} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bengali text-[var(--nq-muted)]">
        <p>
          {bn
            ? 'আসবাবুন নুযূল (ইমাম আল-ওয়াহিদী · ইংরেজি, প্রয়োজনে আরবি মুয়াসসার) — একটি সূরা নির্বাচন করুন।'
            : 'Asbab al-Nuzul (Imam al-Wahidi, English with Arabic fallback) — select a Surah.'}
        </p>
        <span className="tabular-nums font-semibold text-[var(--nq-brand)]">
          {bn
            ? `অফলাইন ক্যাশড: ${toBnDigits(cachedSurahSet.size)}/১১৪ সূরা`
            : `Offline cached: ${cachedSurahSet.size}/114 Surahs`}
        </span>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] pointer-events-none" />
        <input
          type="text"
          value={surahQuery}
          onChange={(e) => setSurahQuery(e.target.value)}
          placeholder={bn ? 'সূরার নাম বা নম্বর লিখুন...' : 'Filter surahs by name or number...'}
          className="w-full h-11 pl-10 pr-10 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] focus:border-[var(--nq-brand)] text-sm font-bengali outline-none text-[var(--nq-text)] placeholder:text-[var(--nq-muted)]"
        />
        {surahQuery && (
          <button
            type="button"
            onClick={() => setSurahQuery('')}
            aria-label={bn ? 'মুছুন' : 'Clear'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] hover:text-[var(--nq-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {filteredSurahs.map((s) => {
          const isCached = cachedSurahSet.has(s.number);
          return (
            <button
              key={s.number}
              type="button"
              onClick={() => void openSurahNuzul(s)}
              className="p-3.5 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)]/80 hover:bg-[var(--nq-sand)]/60 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <HexBadge label={bn ? pad2Bn(s.number) : String(s.number).padStart(2, '0')} />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold font-bengali truncate">
                    {bn ? getSurahBnName(s.number, s.englishName) : s.englishName}
                  </p>
                  <p className="text-xs font-bengali text-[var(--nq-muted)]">
                    {bn ? `${toBnDigits(s.numberOfAyahs)} আয়াত` : `${s.numberOfAyahs} ayahs`}
                    {isCached ? (bn ? ' · অফলাইনে প্রস্তুত' : ' · Offline Ready') : ''}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--nq-muted)] shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* 5. Mosque Finder View (Live Geolocation + Overpass OSM + Qibla Direction) */
interface MosqueItem {
  id: number;
  name: string;
  lat: number;
  lon: number;
  distanceKm: number;
  address?: string;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function computeQiblaBearing(lat: number, lon: number): number {
  const kaabaLat = (21.4225 * Math.PI) / 180;
  const kaabaLon = (39.8262 * Math.PI) / 180;
  const uLat = (lat * Math.PI) / 180;
  const uLon = (lon * Math.PI) / 180;
  const y = Math.sin(kaabaLon - uLon);
  const x = Math.cos(uLat) * Math.tan(kaabaLat) - Math.sin(uLat) * Math.cos(kaabaLon - uLon);
  return Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
}

export function MosqueFinderView({ uiLang, onBack }: { uiLang: UiLang; onBack: () => void }) {
  const bn = uiLang === 'bn';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [mosques, setMosques] = useState<MosqueItem[]>(() => {
    try {
      const raw = localStorage.getItem('nq_cached_mosques_v1');
      return raw ? (JSON.parse(raw) as MosqueItem[]) : [];
    } catch {
      return [];
    }
  });

  const findNearby = () => {
    if (!navigator.geolocation) {
      setError(bn ? 'এই ডিভাইসে লোকেশন সাপোর্ট করে না।' : 'Geolocation is not supported on this device.');
      return;
    }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setCoords({ lat, lon });
        try {
          const query = `[out:json][timeout:18];(node["amenity"="place_of_worship"]["religion"="muslim"](around:3500,${lat},${lon});way["amenity"="place_of_worship"]["religion"="muslim"](around:3500,${lat},${lon}););out center 30;`;
          const res = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `data=${encodeURIComponent(query)}`,
          });
          if (!res.ok) throw new Error('Overpass error');
          const json = (await res.json()) as {
            elements?: Array<{
              id: number;
              lat?: number;
              lon?: number;
              center?: { lat: number; lon: number };
              tags?: Record<string, string>;
            }>;
          };
          const list: MosqueItem[] = (json.elements ?? [])
            .map((el): MosqueItem | null => {
              const mLat = el.lat ?? el.center?.lat;
              const mLon = el.lon ?? el.center?.lon;
              if (typeof mLat !== 'number' || typeof mLon !== 'number') return null;
              const tags = el.tags ?? {};
              return {
                id: el.id,
                name: tags['name:bn'] || tags.name || (bn ? 'মসজিদ' : 'Mosque'),
                lat: mLat,
                lon: mLon,
                distanceKm: haversineKm(lat, lon, mLat, mLon),
                address: tags['addr:street'] || tags['addr:city'] || undefined,
              };
            })
            .filter((x): x is MosqueItem => x !== null)
            .sort((a, b) => a.distanceKm - b.distanceKm);
          setMosques(list);
          try {
            localStorage.setItem('nq_cached_mosques_v1', JSON.stringify(list));
          } catch {
            // ignore
          }
        } catch {
          setError(
            bn
              ? 'নিকটস্থ মসজিদ তালিকা লোড করা যায়নি। গুগল ম্যাপস লিংকে দেখে নিন।'
              : 'Could not query nearby mosques right now. Use Google Maps link below.'
          );
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setError(
          bn
            ? 'লোকেশন অনুমতি পাওয়া যায়নি। ব্রাউজার/অ্যাপ সেটিংস থেকে লোকেশন চালু করুন।'
            : 'Location permission denied. Enable location access to find nearby mosques.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    findNearby();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const qiblaDeg = coords ? computeQiblaBearing(coords.lat, coords.lon) : null;

  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-4">
      <PageHeader
        title={bn ? 'নিকটস্থ মসজিদ খুঁজুন' : 'Mosque Finder'}
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={findNearby}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nq-sand)] text-xs font-bold font-bengali text-[var(--nq-brand)] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{bn ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        }
      />

      {coords && (
        <div className="p-4 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[var(--nq-surface)] text-[var(--nq-brand)] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold font-bengali text-[var(--nq-text)]">
                {bn ? `কিবলার দিক: ${toBnDigits(qiblaDeg ?? 0)}°` : `Qibla Bearing: ${qiblaDeg}°`}
              </p>
              <p className="text-xs text-[var(--nq-muted)]">
                {coords.lat.toFixed(4)}, {coords.lon.toFixed(4)}
              </p>
            </div>
          </div>
          <a
            href={`https://www.google.com/maps/search/mosque/@${coords.lat},${coords.lon},15z`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-xs font-bold font-bengali inline-flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{bn ? 'ম্যাপে দেখুন' : 'Open Map'}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {loading && mosques.length === 0 ? (
        <div className="py-16 flex flex-col items-center gap-3 text-[var(--nq-muted)]">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--nq-brand)]" />
          <p className="text-sm font-bengali">
            {bn ? 'আপনার আশেপাশের মসজিদ খোঁজা হচ্ছে...' : 'Searching nearby mosques...'}
          </p>
        </div>
      ) : error && mosques.length === 0 ? (
        <div className="p-6 rounded-2xl bg-[var(--nq-sand)] text-center space-y-3 font-bengali">
          <p className="text-sm text-[var(--nq-text-secondary)]">{error}</p>
          <a
            href="https://www.google.com/maps/search/mosque+near+me"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-xs font-bold"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{bn ? 'গুগল ম্যাপে খুঁজুন' : 'Search on Google Maps'}</span>
          </a>
        </div>
      ) : (
        <div className="space-y-2.5">
          {mosques.map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[var(--nq-sand)] text-[var(--nq-brand)] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold font-bengali text-[var(--nq-text)] truncate">
                    {m.name}
                  </p>
                  <p className="text-xs font-bengali text-[var(--nq-muted)] truncate">
                    {bn
                      ? `${toBnDigits(m.distanceKm.toFixed(2))} কিমি দূরে`
                      : `${m.distanceKm.toFixed(2)} km away`}
                    {m.address ? ` · ${m.address}` : ''}
                  </p>
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lon}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-xs font-bold font-bengali text-[var(--nq-brand)] inline-flex items-center gap-1.5 shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{bn ? 'পথনির্দেশ' : 'Directions'}</span>
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* 6. Support Us View */
export function SupportView({
  uiLang,
  onOpenShareQr,
  onBack,
}: {
  uiLang: UiLang;
  onOpenShareQr: () => void;
  onBack: () => void;
}) {
  const bn = uiLang === 'bn';
  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-5">
      <PageHeader title={bn ? 'সহযোগিতা ও সাদাকায়ে জারিয়াহ' : 'Support Noorul Quran'} onBack={onBack} />
      <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-6 space-y-4 font-bengali text-center">
        <span className="w-14 h-14 mx-auto rounded-2xl bg-[var(--nq-sand)] text-[var(--nq-brand)] flex items-center justify-center">
          <Heart className="w-7 h-7" />
        </span>
        <h2 className="text-xl font-bold text-[var(--nq-text)]">
          {bn ? 'সাদাকায়ে জারিয়াহ প্রকল্পে অংশ নিন' : 'Join This Sadaqah Jariyah'}
        </h2>
        <p className="text-sm leading-relaxed text-[var(--nq-text-secondary)]">
          {bn
            ? 'নূরুল কুরআন সম্পূর্ণ বিজ্ঞাপনমুক্ত, বিনামূল্যে ও অফলাইনে ব্যবহারযোগ্য একটি উম্মাহ-সেবামূলক উদ্যোগ। আপনি অ্যাপটি আপনার পরিবার ও বন্ধুদের মাঝে শেয়ার করে অথবা আমাদের জন্য দুআ করে এই কল্যাণকর কাজের অংশীদার হতে পারেন।'
            : 'Noorul Quran is an ad-free, open-access, offline-ready Quran & Hadith study companion. You can participate in this ongoing charity by sharing it with others and keeping the contributors in your prayers.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenShareQr}
            className="min-h-[46px] px-5 rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>{bn ? 'অ্যাপ শেয়ার করুন' : 'Share Noorul Quran'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* 7. Our Projects View */
export function ProjectsView({
  uiLang,
  onOpenTab,
  onOpenPage,
  onBack,
}: {
  uiLang: UiLang;
  onOpenTab: (tab: AppTab) => void;
  onOpenPage: (page: 'noorani' | 'hafezi' | 'quranic-duas') => void;
  onBack: () => void;
}) {
  const bn = uiLang === 'bn';
  const cards = [
    {
      title: bn ? 'অফলাইন আল-কুরআন ও ২৯ তাফসীর' : 'Offline Quran & 29 Tafsirs',
      desc: bn
        ? '১১৪টি সূরা, শব্দে শব্দে অর্থ, ৬ ভাষায় ২৯টি তাফসীর এবং একাধিক অনুবাদ।'
        : '114 Surahs, Word-by-Word meanings, 29 verified Tafsirs across 6 languages.',
      icon: <BookOpen className="w-5 h-5" />,
      action: () => onOpenTab('quran'),
    },
    {
      title: bn ? 'হাদীস শরীফ আর্কাইভ (২৫ কিতাব)' : 'Hadith Collection (25 Books)',
      desc: bn
        ? 'সহীহ বুখারী, মুসলিম, তিরমিযী, আবু দাউদসহ ২৫টি হাদীস গ্রন্থ অফলাইন-সক্ষম।'
        : '25 complete Hadith collections downloadable for 100% offline reading.',
      icon: <ScrollText className="w-5 h-5" />,
      action: () => onOpenTab('hadith'),
    },
    {
      title: bn
        ? `ইসলামিক বইয়ের লাইব্রেরি (${formatExactCatalogCount(true)})`
        : `Islamic E-Book Library (${formatExactCatalogCount(false)})`,
      desc: bn
        ? 'সীরাত, ফিকহ, আকীদাহ ও তাফসীরের বিশাল কিতাব ভান্ডার খণ্ড-ওয়ারী সাজানো।'
        : 'Multi-volume Islamic books library organized by serial volumes and categories.',
      icon: <Library className="w-5 h-5" />,
      action: () => onOpenTab('library'),
    },
    {
      title: bn ? 'নূরানী ও ১৫ লাইন হাফেজী মুসহাফ' : 'Noorani & 15-Line Hafezi Mushaf',
      desc: bn
        ? '৬০৪ পৃষ্ঠার ধারাবাহিক মুসহাফ ও কুরআনিক দোয়াসমূহ।'
        : '604-page Mushaf layout with quick Juz navigation and Quranic Duas.',
      icon: <FolderKanban className="w-5 h-5" />,
      action: () => onOpenPage('hafezi'),
    },
    {
      title: bn ? `${toBnDigits(RECITERS.length)} কারীর তিলাওয়াত স্টুডিও` : `${RECITERS.length} Reciters Studio`,
      desc: bn
        ? 'দ্বৈত-কারী প্লেয়ার, আয়াত রিপিট, স্লিপ টাইমার ও অফলাইন অডিও সেভ।'
        : 'Dual-reciter streaming & offline audio manager with lock-screen controls.',
      icon: <Headphones className="w-5 h-5" />,
      action: () => onOpenTab('reciters'),
    },
    {
      title: bn ? 'দৈনন্দিন ইসলামিক লাইফস্টাইল' : 'Islamic Lifestyle Tools',
      desc: bn
        ? 'নামাজের সময়সূচী, কিবলা কম্পাস, হিজরি ক্যালেন্ডার, তাসবীহ ও যাকাত ক্যালকুলেটর।'
        : 'Prayer times, Qibla compass, Hijri calendar, Tasbih, and Zakat calculator.',
      icon: <MoonStar className="w-5 h-5" />,
      action: () => onOpenTab('lifestyle'),
    },
  ];

  return (
    <div className="max-w-3xl mx-auto pb-10">
      <PageHeader title={bn ? 'আমাদের প্রজেক্টসমূহ' : 'Our Projects'} onBack={onBack} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {cards.map((c) => (
          <button
            key={c.title}
            type="button"
            onClick={c.action}
            className="p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] hover:bg-[var(--nq-sand)]/60 flex items-start gap-3.5 text-left cursor-pointer transition-colors"
          >
            <span className="w-11 h-11 rounded-xl bg-[var(--nq-sand)] text-[var(--nq-brand)] flex items-center justify-center shrink-0">
              {c.icon}
            </span>
            <div className="min-w-0 space-y-1 font-bengali">
              <p className="text-[15px] font-bold text-[var(--nq-text)]">{c.title}</p>
              <p className="text-xs text-[var(--nq-muted)] leading-relaxed">{c.desc}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* 8. Bug Report View */
export function BugReportView({ uiLang, onBack }: { uiLang: UiLang; onBack: () => void }) {
  const bn = uiLang === 'bn';
  const [category, setCategory] = useState('audio');
  const [details, setDetails] = useState('');
  const [copied, setCopied] = useState(false);

  const cats = [
    { id: 'audio', label: bn ? 'তিলাওয়াত / অডিও' : 'Audio / Playback' },
    { id: 'tafsir', label: bn ? 'তাফসীর / অনুবাদ' : 'Tafsir / Translation' },
    { id: 'offline', label: bn ? 'অফলাইন সংরক্ষণ' : 'Offline Sync' },
    { id: 'ui', label: bn ? 'ডিজাইন / অন্যান্য' : 'UI / Other' },
  ];

  const handleCopyReport = async () => {
    const payload = `[Noorul Quran Bug Report]\nCategory: ${category}\nTime: ${new Date().toISOString()}\nPlatform: ${navigator.userAgent}\nDetails:\n${details || '(none)'}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-4">
      <PageHeader title={bn ? 'সমস্যা / বাগ রিপোর্ট' : 'Report a Bug'} onBack={onBack} />
      <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-5 space-y-4 font-bengali">
        <div className="flex items-center gap-2.5 text-[var(--nq-brand)]">
          <Bug className="w-5 h-5" />
          <p className="text-sm font-bold">
            {bn ? 'সমস্যার ধরন নির্বাচন করে বিস্তারিত লিখুন' : 'Select category & describe the issue'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {cats.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`min-h-[42px] px-3 rounded-xl text-xs font-bold cursor-pointer border transition-colors ${
                category === c.id
                  ? 'bg-[var(--nq-brand)] border-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                  : 'bg-[var(--nq-sand)]/70 border-[var(--nq-border)] text-[var(--nq-text-secondary)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <textarea
          rows={5}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder={
            bn
              ? 'কোন সূরা, তাফসীর বা অপশনে সমস্যা হয়েছে তা লিখুন...'
              : 'Describe which Surah, Tafsir, or screen had an issue...'
          }
          className="w-full p-3.5 rounded-2xl bg-[var(--nq-sand)]/60 border border-[var(--nq-border)] text-sm outline-none focus:border-[var(--nq-brand)] resize-none"
        />

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopyReport()}
            className="flex-1 min-h-[46px] rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>
              {copied
                ? bn
                  ? 'রিপোর্ট কপি হয়েছে!'
                  : 'Report Copied!'
                : bn
                ? 'ডায়াগনস্টিক রিপোর্ট কপি করুন'
                : 'Copy Diagnostic Report'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* 9. Acknowledgements View */
export function AcknowledgementsView({ uiLang, onBack }: { uiLang: UiLang; onBack: () => void }) {
  const bn = uiLang === 'bn';
  const sources = [
    {
      name: 'Tanzil Quran Text & Uthmani Script',
      desc: bn ? 'প্রামাণিক আরবি কুরআন পাঠ্য ও উসমানী রসমূল খত।' : 'Verified Quran Arabic text and Uthmani script.',
    },
    {
      name: 'AlQuran Cloud & Quran.com v4 Open API',
      desc: bn ? 'সূরা বিন্যাস, অনুবাদ, অডিও টাইমস্ট্যাম্প ও শব্দে শব্দে অর্থ।' : 'Surah structure, translations, verse timings, and WBW morphology.',
    },
    {
      name: 'QuranEnc & Verified Islamic Tafsirs (29 Books)',
      desc: bn ? 'বাংলা, আরবি, ইংরেজি, ইন্দোনেশিয়ান, রাশিয়ান ও উর্দু তাফসীর ও অনুবাদ।' : 'Multilingual Tafsirs and scholarly translations.',
    },
    {
      name: 'Hadith JSON Open Archive (25 Collections)',
      desc: bn ? 'সহীহ বুখারী ও মুসলিমসহ ২৫টি হাদীস গ্রন্থ ও অধ্যায়ভিত্তিক তথ্য।' : '25 authentic Hadith books with Arabic & Bengali/English editions.',
    },
    {
      name: 'Islamic Digital Library Archive (ibook.au, Islamic Boi Somahar, IslamHouse)',
      desc: bn
        ? `${formatExactCatalogCount(true)}টি ইসলামিক বই ও খণ্ডভিত্তিক গ্রন্থ সংগ্রহ।`
        : `${formatExactCatalogCount(false)} Islamic literature books and multi-volume references.`,
    },
    {
      name: 'EveryAyah & MP3Quran Audio Streams',
      desc: bn ? `${toBnDigits(RECITERS.length)} জন বিশ্ববরেণ্য কারীর কুরআন তিলাওয়াত।` : `High-quality recitations from ${RECITERS.length} renowned Qaris.`,
    },
  ];

  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-3">
      <PageHeader title={bn ? 'কৃতজ্ঞতা ও উৎস' : 'Acknowledgements & Sources'} onBack={onBack} />
      {sources.map((src) => (
        <div
          key={src.name}
          className="p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] space-y-1 font-bengali"
        >
          <div className="flex items-center gap-2 text-[var(--nq-brand)]">
            <Award className="w-4 h-4 shrink-0" />
            <p className="text-[15px] font-bold text-[var(--nq-text)]">{src.name}</p>
          </div>
          <p className="text-xs text-[var(--nq-muted)] leading-relaxed">{src.desc}</p>
        </div>
      ))}
    </div>
  );
}

/* 10. Contact Us View (6-tile warm-sand grid matching screenshot + local message composer) */
export function ContactUsView({ uiLang, onBack }: { uiLang: UiLang; onBack: () => void }) {
  const bn = uiLang === 'bn';
  const [message, setMessage] = useState('');
  const [sentToast, setSentToast] = useState<string | null>(null);

  const channels = [
    {
      id: 'community',
      label: bn ? 'কমিউনিটি পেজ' : 'Community Page',
      icon: <Globe className="w-6 h-6 text-[#1877F2]" />,
      action: () =>
        setSentToast(
          bn
            ? 'নূরুল কুরআন কমিউনিটি প্যানেল — নিচে সরাসরি বার্তা পাঠাতে পারেন।'
            : 'Noorul Quran Community — send a direct note below.'
        ),
    },
    {
      id: 'direct',
      label: bn ? 'সরাসরি বার্তা' : 'Direct Message',
      icon: <MessageCircle className="w-6 h-6 text-[#7C3AED]" />,
      action: () =>
        document.getElementById('nq-contact-msg-box')?.focus(),
    },
    {
      id: 'email',
      label: bn ? 'ইমেইল সাপোর্ট' : 'Email Support',
      icon: <Mail className="w-6 h-6 text-[#EA4335]" />,
      action: () => {
        void navigator.clipboard?.writeText('contact@noorulquran.app');
        setSentToast(
          bn
            ? 'সাপোর্ট ইমেইল কপি হয়েছে: contact@noorulquran.app'
            : 'Copied support email: contact@noorulquran.app'
        );
      },
    },
    {
      id: 'forum',
      label: bn ? 'পাঠক ফোরাম' : 'Readers Forum',
      icon: <Users className="w-6 h-6 text-[#2563EB]" />,
      action: () =>
        setSentToast(
          bn ? 'আপনার পরামর্শ বা মতামত নিচের বক্সে লিখুন।' : 'Write your suggestion in the form below.'
        ),
    },
    {
      id: 'updates',
      label: bn ? 'আপডেট চ্যানেল' : 'Release Notes',
      icon: <Send className="w-6 h-6 text-[#0EA5E9]" />,
      action: () =>
        setSentToast(
          bn ? 'নূরুল কুরআন সংস্করণ ১.০ — সর্বশেষ আপডেট সচল রয়েছে।' : 'Noorul Quran v1.0 is up to date.'
        ),
    },
    {
      id: 'tutorials',
      label: bn ? 'অডিও ও গাইড' : 'Audio Guides',
      icon: <Video className="w-6 h-6 text-[#EF4444]" />,
      action: () =>
        setSentToast(
          bn
            ? `${toBnDigits(RECITERS.length)} জন কারী ও অফলাইন ব্যবহারের গাইড অ্যাপেই যুক্ত আছে।`
            : `${RECITERS.length} Reciters & offline guides are built into the app.`
        ),
    },
  ];

  const handleSaveFeedback = async () => {
    if (!message.trim()) return;
    const text = `[Noorul Quran Feedback]\n${message.trim()}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    setMessage('');
    setSentToast(
      bn
        ? 'ধন্যবাদ! আপনার বার্তাটি কপি ও সংরক্ষণ করা হয়েছে।'
        : 'Thank you! Your feedback message has been prepared.'
    );
    setTimeout(() => setSentToast(null), 3000);
  };

  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-5 font-bengali">
      <PageHeader title={bn ? 'যোগাযোগ করুন' : 'Contact Us'} onBack={onBack} />

      <div className="space-y-1.5">
        <h2 className="text-lg font-bold text-[var(--nq-text)]">
          {bn ? 'যোগাযোগ করুন' : 'Get in Touch'}
        </h2>
        <p className="text-sm text-[var(--nq-text-secondary)] leading-relaxed">
          {bn
            ? 'আমাদের সাথে যোগাযোগ করতে নিচের মাধ্যম ব্যবহার করুন অথবা যেকোনো পরামর্শ, ফিচার অনুরোধ কিংবা সমস্যার জন্য বার্তা লিখুন।'
            : 'Use any channel below to reach out, suggest new features, or share feedback about Noorul Quran.'}
        </p>
      </div>

      {/* Warm Sand 3×2 Channel Tile Grid matching screenshot */}
      <div className="grid grid-cols-3 gap-3">
        {channels.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={ch.action}
            className="min-h-[96px] p-3 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors"
          >
            <span className="w-10 h-10 rounded-full bg-[var(--nq-surface)] flex items-center justify-center shadow-xs">
              {ch.icon}
            </span>
            <span className="text-xs font-semibold text-[var(--nq-text)] leading-tight">
              {ch.label}
            </span>
          </button>
        ))}
      </div>

      {sentToast && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-700/12 border border-emerald-700/25 text-xs font-bold text-emerald-800 dark:text-emerald-200">
          {sentToast}
        </div>
      )}

      <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-4 sm:p-5 space-y-3">
        <p className="text-sm font-bold text-[var(--nq-text)]">
          {bn ? 'পরামর্শ বা বার্তা লিখুন' : 'Write a Message'}
        </p>
        <textarea
          id="nq-contact-msg-box"
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={bn ? 'আপনার মূল্যবান মতামত বা পরামর্শ লিখুন...' : 'Type your message or suggestion...'}
          className="w-full p-3.5 rounded-2xl bg-[var(--nq-sand)]/60 border border-[var(--nq-border)] text-sm outline-none focus:border-[var(--nq-brand)] resize-none"
        />
        <button
          type="button"
          onClick={() => void handleSaveFeedback()}
          className="w-full min-h-[46px] rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold cursor-pointer"
        >
          {bn ? 'বার্তা প্রস্তুত ও কপি করুন' : 'Prepare & Copy Message'}
        </button>
      </div>
    </div>
  );
}

/* 11. Help Us View */
export function HelpUsView({
  uiLang,
  onOpenShareQr,
  onOpenPage,
  onBack,
}: {
  uiLang: UiLang;
  onOpenShareQr: () => void;
  onOpenPage: (p: 'bug-report' | 'downloads') => void;
  onBack: () => void;
}) {
  const bn = uiLang === 'bn';
  const items = [
    {
      title: bn ? 'অন্যদের সাথে শেয়ার করুন' : 'Share with Family & Friends',
      desc: bn
        ? 'নূরুল কুরআনের QR কোড ও লিংক শেয়ার করে অন্যদের কুরআন অধ্যয়নে সাহায্য করুন।'
        : 'Share Noorul Quran QR code so others can read offline.',
      cta: bn ? 'শেয়ার QR খুলুন' : 'Open Share QR',
      onClick: onOpenShareQr,
    },
    {
      title: bn ? 'বানান বা অডিও ত্রুটি জানান' : 'Report Text or Audio Issues',
      desc: bn
        ? 'কোনো আয়াত, অনুবাদ বা তাফসীরে ত্রুটি নজরে পড়লে বাগ রিপোর্ট থেকে জানান।'
        : 'Help us maintain accuracy by reporting any issue you notice.',
      cta: bn ? 'রিপোর্ট করুন' : 'Report Issue',
      onClick: () => onOpenPage('bug-report'),
    },
    {
      title: bn ? 'অফলাইন সংরক্ষণ ব্যবহার করুন' : 'Use Offline Downloads',
      desc: bn
        ? 'সব তাফসীর, হাদীস ও অনুবাদ আগে থেকেই অফলাইনে সেভ করে রাখুন।'
        : 'Keep Tafsirs, Hadith, and Translations cached offline.',
      cta: bn ? 'ডাউনলোড ম্যানেজার' : 'Download Manager',
      onClick: () => onOpenPage('downloads'),
    },
  ];

  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-3 font-bengali">
      <PageHeader title={bn ? 'আমাদের সাহায্য করুন' : 'Help Us Grow'} onBack={onBack} />
      {items.map((it) => (
        <div
          key={it.title}
          className="p-5 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] space-y-3"
        >
          <div className="flex items-center gap-2 text-[var(--nq-brand)]">
            <HelpCircle className="w-5 h-5" />
            <h3 className="text-base font-bold text-[var(--nq-text)]">{it.title}</h3>
          </div>
          <p className="text-sm text-[var(--nq-text-secondary)] leading-relaxed">{it.desc}</p>
          <button
            type="button"
            onClick={it.onClick}
            className="px-4 py-2 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-xs font-bold text-[var(--nq-brand)] cursor-pointer"
          >
            {it.cta}
          </button>
        </div>
      ))}
    </div>
  );
}

/* 12. Privacy Policy View */
export function PrivacyPolicyView({ uiLang, onBack }: { uiLang: UiLang; onBack: () => void }) {
  const bn = uiLang === 'bn';
  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-4 font-bengali">
      <PageHeader title={bn ? 'প্রাইভেসি পলিসি' : 'Privacy Policy'} onBack={onBack} />
      <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-6 space-y-4 text-sm leading-relaxed text-[var(--nq-text-secondary)]">
        <div className="flex items-center gap-2.5 text-[var(--nq-brand)] font-bold text-base">
          <ShieldCheck className="w-5 h-5" />
          <span>{bn ? 'আপনার গোপনীয়তা সম্পূর্ণ সুরক্ষিত' : 'Your Privacy Comes First'}</span>
        </div>
        <p>
          {bn
            ? 'নূরুল কুরআন কোনো ব্যক্তিগত অ্যাকাউন্ট তথ্য সংগ্রহ করে না এবং কোনো বিজ্ঞাপন বা ট্র্যাকার ব্যবহার করে না।'
            : 'Noorul Quran does not collect personal account credentials, serve ads, or run third-party behavioral trackers.'}
        </p>
        <p>
          {bn
            ? 'আপনার সকল বুকমার্ক, পিন, নোট, হিফয প্ল্যান ও অফলাইন কুরআন-তাফসীর-হাদীস ডেটা সরাসরি আপনার নিজের ডিভাইসের ব্রাউজার স্টোরেজে (IndexedDB এবং localStorage) সংরক্ষিত থাকে।'
            : 'All your bookmarks, pins, notes, memorization plans, and offline Quran/Tafsir/Hadith caches stay locally on your device via IndexedDB and localStorage.'}
        </p>
        <p>
          {bn
            ? 'নামাজের সময়সূচী, কিবলা দিক ও নিকটস্থ মসজিদ দেখানোর ক্ষেত্রে কেবল আপনি অনুমতি দিলে লোকেশন ব্যবহার করা হয়।'
            : 'Location access is strictly optional and used only when you request Prayer Times, Qibla direction, or Nearby Mosques.'}
        </p>
      </div>
    </div>
  );
}

/* 13. About Noorul Quran & About Tafsirs */
export function AboutAppView({ uiLang, onBack }: { uiLang: UiLang; onBack: () => void }) {
  const bn = uiLang === 'bn';
  return (
    <div className="max-w-2xl mx-auto pb-10">
      <PageHeader title={bn ? 'আমাদের সম্পর্কে' : 'About Noorul Quran'} onBack={onBack} />
      <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-6 space-y-4 font-bengali text-center">
        <img
          src="/noorul-logo-round.png"
          alt="Noorul Quran"
          className="w-20 h-20 mx-auto rounded-full border-2 border-[var(--nq-brand)]/40 bg-[#052e24]"
        />
        <h2 className="text-xl font-bold text-[var(--nq-text)]">
          {bn ? 'নূরুল কুরআন' : 'Noorul Quran'}
        </h2>
        <p className="text-xs font-semibold text-[var(--nq-brand)]">
          {bn ? 'সংস্করণ ১.০ · সম্পূর্ণ অফলাইন সক্ষম' : 'Version 1.0 · Fully Offline Capable'}
        </p>
        <p className="text-sm leading-relaxed text-[var(--nq-text-secondary)]">
          {bn
            ? `নূরুল কুরআন একটি পরিপূর্ণ অফলাইন-সক্ষম ইসলামিক অ্যাপ। এতে রয়েছে পবিত্র কুরআনের ১১৪টি সূরা, ৬ ভাষায় ২৯টি প্রামাণিক তাফসীর, ২৫টি হাদীস গ্রন্থ, ${formatExactCatalogCount(true)}টি ইসলামিক বইয়ের লাইব্রেরি, নূরানী ও ১৫ লাইন হাফেজী মুসহাফ, ${toBnDigits(RECITERS.length)} জন কারীর তিলাওয়াত, দোয়া ও যিকির এবং দৈনন্দিন ইসলামিক লাইফস্টাইল টুলস।`
            : `Noorul Quran is a complete offline-ready Islamic companion featuring 114 Surahs, 29 verified Tafsirs across 6 languages, 25 Hadith books, a ${formatExactCatalogCount(false)}-book Islamic library, Noorani & 15-Line Hafezi Mushaf, ${RECITERS.length} Quran reciters, Dua & Adhkar, and daily lifestyle tools.`}
        </p>
      </div>
    </div>
  );
}

export function AboutTafsirView({ uiLang, onBack }: { uiLang: UiLang; onBack: () => void }) {
  const bn = uiLang === 'bn';
  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-4">
      <PageHeader
        title={bn ? 'তাফসীর সম্পর্কে (২৯টি)' : 'About Tafsirs (29)'}
        onBack={onBack}
      />
      {ALL_TAFSIR_LANGS.map((lc) => {
        const list = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === lc);
        return (
          <div
            key={lc}
            className="rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-4 space-y-2.5"
          >
            <h3 className="text-sm font-bold font-bengali text-[var(--nq-brand)] flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span>
                {bn ? TAFSIR_LANG_META[lc].labelBn : TAFSIR_LANG_META[lc].labelEn} ({list.length})
              </span>
            </h3>
            <div className="divide-y divide-[var(--nq-border)]/60">
              {list.map((src) => (
                <div key={src.id} className="py-2 font-bengali">
                  <p className="text-sm font-semibold text-[var(--nq-text)]">{src.shortName}</p>
                  <p className="text-xs text-[var(--nq-muted)]">
                    {src.author} · {src.provider}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
