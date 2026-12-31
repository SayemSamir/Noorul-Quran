export interface TafhimChapter {
  i: number;
  n: string;
  d: string;
}

export interface TafhimVerse {
  i: number; // global ayah id 1..6236
  c: number; // surah number 1..114
  n: number; // ayah number within surah
  t: string; // exact Uthmani Arabic text
  s: string; // normalized search text
}

/** [order, bnTranslationSegment, noteMarker, tafsirHtml] */
export type TafhimExplTuple = [number, string, string, string];

export interface TafhimSubject {
  n: number;
  s: string;
}

/** [?, subjectNo, startVerseId, endVerseId] */
export type TafhimChartRange = [number, number, number, number];

export interface TafhimDataset {
  chapters: TafhimChapter[];
  verses: TafhimVerse[];
  expl: Record<string, TafhimExplTuple[]>;
  intro: string;
  bism: [string, string, string, string];
  subjects: TafhimSubject[];
  chart: TafhimChartRange[];
}

export type TafhimNoteStyle = 'inline' | 'popup';
export type TafhimThemeId = 'emerald' | 'ocean' | 'rose' | 'amoled';

export interface TafhimThemeConfig {
  id: TafhimThemeId;
  name: string;
  headerBg: string;
  headerText: string;
  headerSubBg: string;
  toggleActiveBg: string;
  toggleActiveText: string;
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  arabicColor: string;
  bodyText: string;
  mutedText: string;
  accent: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  badgeActiveBg: string;
  badgeActiveText: string;
  noteBoxBg: string;
  noteBoxBorder: string;
  swatchPrimary: string;
  swatchSecondary: string;
  isDark: boolean;
  drawerHeaderBg: string;
  drawerBg: string;
  drawerCardBg: string;
  modalBg: string;
  switchOn: string;
}

export const TAFHIM_THEMES: Record<TafhimThemeId, TafhimThemeConfig> = {
  emerald: {
    id: 'emerald',
    name: 'Emerald & Gold',
    headerBg: '#1c463c',
    headerText: '#ffffff',
    headerSubBg: 'rgba(0,0,0,0.22)',
    toggleActiveBg: '#c9a227',
    toggleActiveText: '#1a2e28',
    pageBg: '#f6f3eb',
    cardBg: '#ffffff',
    cardBorder: '#dfd8c8',
    arabicColor: '#111816',
    bodyText: '#1e2b27',
    mutedText: '#5e6b66',
    accent: '#c9a227',
    badgeBg: '#f8f3e4',
    badgeBorder: '#c9a227',
    badgeText: '#6d570f',
    badgeActiveBg: '#1c463c',
    badgeActiveText: '#f5df8e',
    noteBoxBg: '#f0eee8',
    noteBoxBorder: '#d8d2c3',
    swatchPrimary: '#0f4c3a',
    swatchSecondary: '#c9a227',
    isDark: false,
    drawerHeaderBg: '#163830',
    drawerBg: '#f3efe6',
    drawerCardBg: '#ffffff',
    modalBg: '#ffffff',
    switchOn: '#1c463c',
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean Blue & Turquoise',
    headerBg: '#0b4f6c',
    headerText: '#ffffff',
    headerSubBg: 'rgba(0,0,0,0.22)',
    toggleActiveBg: '#1aa6b7',
    toggleActiveText: '#ffffff',
    pageBg: '#eef6f8',
    cardBg: '#ffffff',
    cardBorder: '#cce0e6',
    arabicColor: '#0e242e',
    bodyText: '#183440',
    mutedText: '#52707d',
    accent: '#158a99',
    badgeBg: '#e8f5f7',
    badgeBorder: '#4ab2be',
    badgeText: '#0b5d69',
    badgeActiveBg: '#0b4f6c',
    badgeActiveText: '#ffffff',
    noteBoxBg: '#eaf2f5',
    noteBoxBorder: '#c6dce3',
    swatchPrimary: '#0b4f6c',
    swatchSecondary: '#1aa6b7',
    isDark: false,
    drawerHeaderBg: '#083a50',
    drawerBg: '#edf5f7',
    drawerCardBg: '#ffffff',
    modalBg: '#ffffff',
    switchOn: '#0b4f6c',
  },
  rose: {
    id: 'rose',
    name: 'Dusty Rose & Plum',
    headerBg: '#6e4758',
    headerText: '#ffffff',
    headerSubBg: 'rgba(0,0,0,0.24)',
    toggleActiveBg: '#c09aa5',
    toggleActiveText: '#2c1821',
    pageBg: '#f7f4f5',
    cardBg: '#ffffff',
    cardBorder: '#ddd3d7',
    arabicColor: '#191315',
    bodyText: '#2a2024',
    mutedText: '#6f5a63',
    accent: '#8d5b70',
    badgeBg: '#f1e7eb',
    badgeBorder: '#b28799',
    badgeText: '#5d3848',
    badgeActiveBg: '#6e4758',
    badgeActiveText: '#ffffff',
    noteBoxBg: '#f1ecef',
    noteBoxBorder: '#ddd0d6',
    swatchPrimary: '#6e4758',
    swatchSecondary: '#c49ba6',
    isDark: false,
    drawerHeaderBg: '#533241',
    drawerBg: '#f4eff1',
    drawerCardBg: '#ffffff',
    modalBg: '#ffffff',
    switchOn: '#6e4758',
  },
  amoled: {
    id: 'amoled',
    name: 'AMOLED Night Mode',
    headerBg: '#09090b',
    headerText: '#f5f2ea',
    headerSubBg: 'rgba(255,255,255,0.08)',
    toggleActiveBg: '#d4b483',
    toggleActiveText: '#111111',
    pageBg: '#000000',
    cardBg: '#0c0c0e',
    cardBorder: '#27272a',
    arabicColor: '#f8f5ec',
    bodyText: '#e4e0d8',
    mutedText: '#a1a1aa',
    accent: '#d4b483',
    badgeBg: '#1c1914',
    badgeBorder: '#a88a59',
    badgeText: '#f0d6ab',
    badgeActiveBg: '#d4b483',
    badgeActiveText: '#0a0a0a',
    noteBoxBg: '#141417',
    noteBoxBorder: '#303036',
    swatchPrimary: '#000000',
    swatchSecondary: '#d4b483',
    isDark: true,
    drawerHeaderBg: '#0d0d10',
    drawerBg: '#08080a',
    drawerCardBg: '#121216',
    modalBg: '#111114',
    switchOn: '#d4b483',
  },
};

export const ARABIC_FONT_OPTIONS = [
  { id: 'scheherazade', label: 'Scheherazade New (ডিফল্ট)', family: '"Scheherazade New", "Amiri", serif' },
  { id: 'amiri', label: 'Amiri', family: '"Amiri", "Traditional Arabic", serif' },
  { id: 'naskh', label: 'Noto Naskh Arabic', family: '"Noto Naskh Arabic", "Amiri", serif' },
] as const;

export const BANGLA_FONT_OPTIONS = [
  { id: 'hind', label: 'Hind Siliguri (ডিফল্ট)', family: '"Hind Siliguri", "SolaimanLipi", sans-serif' },
  { id: 'noto-serif', label: 'Noto Serif Bengali', family: '"Noto Serif Bengali", "SolaimanLipi", serif' },
  { id: 'noto-sans', label: 'Noto Sans Bengali', family: '"Noto Sans Bengali", "SolaimanLipi", sans-serif' },
] as const;

export interface TafhimPreferences {
  noteStyle: TafhimNoteStyle;
  themeId: TafhimThemeId;
  tajweed: boolean;
  resumeLastRead: boolean;
  quickSettingsBtn: boolean;
  arabicFontId: string;
  arabicSize: number;
  banglaFontId: string;
  banglaSize: number;
  lastSurah: number;
  lastVerseId: number;
}

export const DEFAULT_TAFHIM_PREFS: TafhimPreferences = {
  noteStyle: 'inline',
  themeId: 'emerald',
  tajweed: false,
  resumeLastRead: false,
  quickSettingsBtn: false,
  arabicFontId: 'scheherazade',
  arabicSize: 28,
  banglaFontId: 'hind',
  banglaSize: 15,
  lastSurah: 1,
  lastVerseId: 1,
};

const STORAGE_TAFHIM_PREFS = 'noorul_tafhim_prefs_v1';
const STORAGE_TAFHIM_BOOKMARKS = 'noorul_tafhim_bm_v1';

export function loadTafhimPrefs(): TafhimPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_TAFHIM_PREFS);
    if (!raw) return DEFAULT_TAFHIM_PREFS;
    const parsed = JSON.parse(raw) as Partial<TafhimPreferences>;
    return { ...DEFAULT_TAFHIM_PREFS, ...parsed };
  } catch {
    return DEFAULT_TAFHIM_PREFS;
  }
}

export function saveTafhimPrefs(prefs: TafhimPreferences): void {
  try {
    localStorage.setItem(STORAGE_TAFHIM_PREFS, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function loadTafhimBookmarks(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_TAFHIM_BOOKMARKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

export function saveTafhimBookmarks(ids: number[]): void {
  try {
    localStorage.setItem(STORAGE_TAFHIM_BOOKMARKS, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export function toBnDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

/**
 * Cleans translation clause text from Tafhim JSON (which may occasionally include `<p>` or `<br/>`).
 * Keeps exact Bangla words intact without injecting raw HTML.
 */
export function cleanTranslationSegment(raw: string): string {
  return String(raw || '')
    .replace(/<\/?p[^>]*>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses sanitized commentary HTML into plain text paragraphs/headings
 * so it can be rendered safely in React without dangerouslySetInnerHTML.
 */
export interface CommentaryBlock {
  type: 'heading' | 'paragraph' | 'quote' | 'listitem';
  text: string;
}

function isBoldOnlyParagraph(el: HTMLElement): boolean {
  const children = Array.from(el.childNodes).filter(
    (n) => !(n.nodeType === Node.TEXT_NODE && !(n.textContent || '').trim())
  );
  if (children.length === 0) return false;
  const allBold = children.every(
    (n) =>
      n.nodeType === Node.ELEMENT_NODE &&
      /^(b|strong)$/i.test((n as HTMLElement).tagName)
  );
  if (!allBold) return false;
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  return text.length > 0 && text.length <= 140;
}

export function parseCommentaryBlocks(raw: string): CommentaryBlock[] {
  const cleaned = String(raw || '').replace(/^\s*<\/p>\s*/i, '');
  if (!cleaned.trim()) return [];

  if (typeof DOMParser === 'undefined') {
    const stripped = cleaned.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return stripped ? [{ type: 'paragraph', text: stripped }] : [];
  }

  const doc = new DOMParser().parseFromString(`<div>${cleaned}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return [];

  // Strip dangerous nodes just in case
  root.querySelectorAll('script,style,iframe,object,embed,meta,link').forEach((n) => n.remove());

  const blocks: CommentaryBlock[] = [];
  let buffer = '';

  const flushParagraph = (type: 'paragraph' | 'quote' | 'listitem' = 'paragraph') => {
    const t = buffer.replace(/\s+/g, ' ').trim();
    if (t) blocks.push({ type, text: t });
    buffer = '';
  };

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      buffer += node.textContent || '';
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (/^h[1-6]$/.test(tag)) {
      flushParagraph();
      const headingText = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (headingText) blocks.push({ type: 'heading', text: headingText });
      return;
    }

    if (tag === 'p' && isBoldOnlyParagraph(el)) {
      flushParagraph();
      const headingText = (el.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\s*:\s*$/, '');
      if (headingText) blocks.push({ type: 'heading', text: headingText });
      return;
    }

    if (tag === 'blockquote') {
      flushParagraph();
      const quoteText = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (quoteText) blocks.push({ type: 'quote', text: quoteText });
      return;
    }

    if (tag === 'li') {
      flushParagraph();
      el.childNodes.forEach(walk);
      flushParagraph('listitem');
      return;
    }

    if (tag === 'p' || tag === 'div') {
      flushParagraph();
      el.childNodes.forEach(walk);
      flushParagraph();
      return;
    }

    if (tag === 'br') {
      flushParagraph();
      return;
    }

    el.childNodes.forEach(walk);
  };

  root.childNodes.forEach(walk);
  flushParagraph();

  if (blocks.length === 0) {
    const fallback = (root.textContent || '').replace(/\s+/g, ' ').trim();
    if (fallback) blocks.push({ type: 'paragraph', text: fallback });
  }

  return blocks;
}

/**
 * Splits a single verse's Tafhim commentary tuples into clean readable Bangla meaning text.
 */
export function getVerseBanglaPlain(dataset: TafhimDataset, globalVerseId: number): string {
  const ex = dataset.expl[String(globalVerseId)] ?? [];
  return ex
    .map((e) => cleanTranslationSegment(e[1]))
    .filter(Boolean)
    .join(' ');
}

import { isNativeApp, nativeHttpGetBytes } from './apiBase';
import { decodeMaybeGzipText } from './gzipDecode';

let cachedDataset: TafhimDataset | null = null;
let cachedSurahMap: Map<number, TafhimVerse[]> | null = null;
let inflightPromise: Promise<TafhimDataset> | null = null;

/**
 * Returns true if a Tafhimul Quran commentary string contains real readable text
 * (not empty HTML tags or whitespace).
 */
export function hasTafhimCommentary(html: string | null | undefined): boolean {
  if (!html) return false;
  return String(html).replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim().length > 0;
}

async function tryFetchTextPayload(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || ct.includes('text/html')) return null;
    const buf = await res.arrayBuffer();
    if (!buf || buf.byteLength < 100) return null;
    const text = await decodeMaybeGzipText(buf);
    const trimmed = text.trimStart();
    if (!trimmed.startsWith('{')) return null;
    return text;
  } catch {
    return null;
  }
}

export async function loadTafhimDataset(): Promise<TafhimDataset> {
  if (cachedDataset) return cachedDataset;
  if (inflightPromise) return inflightPromise;

  inflightPromise = (async () => {
    // 1) Prefer plain JSON first (100% reliable in Android Capacitor WebViewLocalServer, no .gz issues).
    // 2) Fall back to gzipped bundle with native DecompressionStream + pure-JS fflate fallback.
    const candidates = [
      '/data/tafhim.json',
      './data/tafhim.json',
      '/data/tafhim.json.gz',
      './data/tafhim.json.gz',
    ];

    let jsonText: string | null = null;
    for (const url of candidates) {
      jsonText = await tryFetchTextPayload(url);
      if (jsonText) break;
    }

    // Only attempt CapacitorHttp native fetch when an explicit remote API base URL is configured
    // (CapacitorHttp bypasses WebViewLocalServer and cannot read https://localhost/ bundled assets).
    const hasRemoteBase = Boolean((import.meta.env.VITE_API_BASE_URL ?? '').trim());
    if (!jsonText && isNativeApp() && hasRemoteBase) {
      try {
        const base = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
        const bytes = await nativeHttpGetBytes(`${base}/data/tafhim.json.gz`);
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        jsonText = await decodeMaybeGzipText(copy.buffer);
      } catch {
        // ignore
      }
    }

    if (!jsonText) {
      throw new Error('Failed to load Tafhimul Quran data');
    }

    const data = JSON.parse(jsonText) as TafhimDataset;
    if (!data || !Array.isArray(data.verses) || !data.expl) {
      throw new Error('Invalid Tafhimul Quran dataset');
    }

    cachedDataset = data;
    const map = new Map<number, TafhimVerse[]>();
    for (const v of data.verses) {
      const list = map.get(v.c);
      if (list) list.push(v);
      else map.set(v.c, [v]);
    }
    cachedSurahMap = map;
    return data;
  })().catch((err) => {
    inflightPromise = null;
    throw err;
  });

  return inflightPromise;
}

export function getTafhimSurahVerses(dataset: TafhimDataset, surahNumber: number): TafhimVerse[] {
  if (cachedSurahMap && cachedDataset === dataset) {
    return cachedSurahMap.get(surahNumber) ?? [];
  }
  return dataset.verses.filter((v) => v.c === surahNumber);
}

/**
 * Normalizes Arabic text for search (matches the offline HTML's normalization).
 */
const AR_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
export function normalizeForSearch(s: string): string {
  return String(s || '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(AR_DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
    .toLowerCase();
}

export interface TajweedSpan {
  text: string;
  rule: 'normal' | 'madd' | 'ghunnah' | 'qalqalah' | 'ikhfa';
}

const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const HARAKAT = /[\u064B-\u065F\u0670\u0653\u0654\u0655\u06D6-\u06ED]/;

/**
 * Tokenizes Arabic text into tajweed-colored spans WITHOUT modifying, reordering,
 * or dropping a single Unicode code point from the original Uthmani text.
 * Supports both standard sukoon (\u0652) and Uthmani jazm (\u06E1).
 */
export function tokenizeTajweed(arabic: string): TajweedSpan[] {
  const spans: TajweedSpan[] = [];
  const len = arabic.length;
  let i = 0;
  let plain = '';

  const flushPlain = () => {
    if (plain) {
      spans.push({ text: plain, rule: 'normal' });
      plain = '';
    }
  };

  while (i < len) {
    const ch = arabic[i];
    // Collect letter + any immediately following combining diacritics as one cluster
    let clusterEnd = i + 1;
    while (clusterEnd < len && HARAKAT.test(arabic[clusterEnd])) {
      clusterEnd++;
    }
    const cluster = arabic.slice(i, clusterEnd);
    const hasSukoon = cluster.includes('\u0652') || cluster.includes('\u06E1');

    let rule: TajweedSpan['rule'] = 'normal';
    // Madd (long maddah \u0653 or superscript alif \u0670)
    if (cluster.includes('\u0653') || cluster.includes('\u0670')) {
      rule = 'madd';
    } else if ((ch === 'ن' || ch === 'م') && cluster.includes('\u0651')) {
      // Ghunnah (shadda on noon or meem)
      rule = 'ghunnah';
    } else if (QALQALAH_LETTERS.has(ch) && hasSukoon) {
      // Qalqalah (sukoon or Uthmani jazm on ق ط ب ج د)
      rule = 'qalqalah';
    } else if (
      (ch === 'ن' && hasSukoon) ||
      cluster.includes('\u064B') ||
      cluster.includes('\u064C') ||
      cluster.includes('\u064D')
    ) {
      // Noon sakinah / tanween indicator
      rule = 'ikhfa';
    }

    if (rule === 'normal') {
      plain += cluster;
    } else {
      flushPlain();
      spans.push({ text: cluster, rule });
    }
    i = clusterEnd;
  }

  flushPlain();
  return spans;
}

export function getTajweedColor(rule: TajweedSpan['rule'], isDark: boolean): string | undefined {
  if (rule === 'madd') return isDark ? '#5eead4' : '#0f766e';
  if (rule === 'ghunnah') return isDark ? '#86efac' : '#15803d';
  if (rule === 'qalqalah') return isDark ? '#fbbf24' : '#c2410c';
  if (rule === 'ikhfa') return isDark ? '#93c5fd' : '#1d4ed8';
  return undefined;
}
