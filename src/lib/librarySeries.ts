import type { LibraryBook } from '../types';

const BN_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

const AR_DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

const BN_ORDINALS: Record<string, number> = {
  'প্রথম': 1,
  'দ্বিতীয়': 2,
  'দ্বিতীয়': 2,
  'তৃতীয়': 3,
  'তৃতীয়': 3,
  'চতুর্থ': 4,
  'পঞ্চম': 5,
  'ষষ্ঠ': 6,
  'সপ্তম': 7,
  'অষ্টম': 8,
  'নবম': 9,
  'দশম': 10,
  'একাদশ': 11,
  'দ্বাদশ': 12,
  'ত্রয়োদশ': 13,
  'ত্রয়োদশ': 13,
  'চতুর্দশ': 14,
  'পঞ্চদশ': 15,
  'ষোড়শ': 16,
  'ষোড়শ': 16,
  'সপ্তদশ': 17,
  'অষ্টাদশ': 18,
  'ঊনবিংশ': 19,
  'বিংশ': 20,
};

const EN_WORDS: Record<string, number> = {
  first: 1,
  one: 1,
  second: 2,
  two: 2,
  third: 3,
  three: 3,
  fourth: 4,
  four: 4,
  fifth: 5,
  five: 5,
  sixth: 6,
  six: 6,
  seventh: 7,
  seven: 7,
  eighth: 8,
  eight: 8,
  ninth: 9,
  nine: 9,
  tenth: 10,
  ten: 10,
};

const ROMAN_MAP: Record<string, number> = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
  xi: 11,
  xii: 12,
  xiii: 13,
  xiv: 14,
  xv: 15,
  xvi: 16,
  xvii: 17,
  xviii: 18,
  xix: 19,
  xx: 20,
};

const BN_DIGIT_ARR = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => BN_DIGIT_ARR[Number(d)] || d);
}

export function normalizeDigits(input: string): string {
  return input
    .replace(/[০-৯]/g, (ch) => BN_DIGITS[ch] ?? ch)
    .replace(/[٠-٩۰-۹]/g, (ch) => AR_DIGITS[ch] ?? ch);
}

function parseTokenToNumber(raw: string): number | null {
  if (!raw) return null;
  const cleaned = normalizeDigits(raw.trim().toLowerCase())
    .replace(/(?:st|nd|rd|th|ম|য়|য়|র্থ|ষ্ঠ|তম)$/gi, '')
    .trim();
  if (/^\d{1,3}$/.test(cleaned)) {
    const n = Number(cleaned);
    // Reject obvious years or absurdly huge numbers
    if (n >= 1 && n <= 120) return n;
    return null;
  }
  if (cleaned in ROMAN_MAP) return ROMAN_MAP[cleaned];
  if (raw.trim() in BN_ORDINALS) return BN_ORDINALS[raw.trim()];
  if (cleaned in EN_WORDS) return EN_WORDS[cleaned];
  return null;
}

export function formatVolumeBadge(num: number | null | undefined, bn: boolean): string {
  if (!num || num < 1) return '';
  if (!bn) return `Vol ${num}`;
  const bNum = toBanglaDigits(num);
  if (num === 1) return `${bNum}ম খণ্ড`;
  if (num === 2 || num === 3) return `${bNum}য় খণ্ড`;
  if (num === 4) return `${bNum}র্থ খণ্ড`;
  if (num === 6) return `${bNum}ষ্ঠ খণ্ড`;
  if (num >= 5 && num <= 10) return `${bNum}ম খণ্ড`;
  return `${bNum}তম খণ্ড`;
}

export interface ParsedSeriesInfo {
  seriesKey: string;
  seriesTitle: string;
  volumeNumber: number | null;
  volumeLabel: string | null;
}

// Unified volume regex patterns ordered from most specific to least specific
const BN_ORD_WORDS = Object.keys(BN_ORDINALS).join('|');
const VOL_KEYWORDS = '(?:volume|vol\\.?|part|pt\\.?|jild|juz|book|খণ্ড|খন্ড|পর্ব|অংশ|ভলিউম|ভল্যুম|খঃ)';

function normalizeKey(raw: string): string {
  return normalizeDigits(raw)
    .toLowerCase()
    .replace(/খন্ড/g, 'খণ্ড')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[“”"'`’‘]/g, '')
    .replace(/[–—_]+/g, ' ')
    .replace(/\s*[-:।|/\\]\s*/g, ' ')
    .replace(/[()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeBasicEntities(raw: string): string {
  return raw
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/&nbsp;/g, ' ');
}

function cleanDisplaySeriesTitle(raw: string): string {
  return decodeBasicEntities(raw)
    .replace(/\s*[-–—:|/\\]\s*$/g, '')
    .replace(/^\s*[-–—:|/\\]\s*/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\[\s*\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Parses a book title into its canonical series base title/key and serial volume number.
 * Accurately handles Bangla ordinals, Bangla/Arabic/English digits, Roman numerals,
 * middle-position markers (e.g. "সহীহ মুসলিম খন্ড ১ - বাংলাদেশ ইসলামিক সেন্টার"),
 * and parenthetical markers (e.g. "আবু দাঊদ শরীফ (ইসলামিক ফাউন্ডেশন) ( ১ম খন্ড )").
 */
export function parseBookSeries(book: Pick<LibraryBook, 'title' | 'languageCode' | 'author'>): ParsedSeriesInfo {
  const original = String(book.title || '').trim();
  if (!original) {
    return { seriesKey: '', seriesTitle: '', volumeNumber: null, volumeLabel: null };
  }

  let base = original;
  let volNum: number | null = null;
  let matchedRaw = '';

  // Pattern A: Ignore range sets like "(1-10th Part) — Sahih Bukhari (6th part)" by focusing after em-dash when present
  const dashSplit = original.match(/^(.+?)\s+[—–]\s+(.+)$/);
  if (dashSplit && /\(\s*[0-9০-৯]+\s*[-–]\s*[0-9০-৯]+/.test(dashSplit[1])) {
    base = dashSplit[2].trim();
  }

  // Pattern 0: Trailing numeric range (e.g. "তাফসীর ইবনে কাসীর ১ - ৩", "তাফসীর ইবনে কাসীর ৪ - ৭", "Tafsir Vol 1-2")
  if (volNum === null) {
    const pRange = new RegExp(
      `\\s*(?:${VOL_KEYWORDS}\\s*[-–:.]?\\s*)?\\(?\\s*([0-9০-৯]{1,2})\\s*[-–]\\s*([0-9০-৯]{1,2})\\s*\\)?\\s*$`,
      'i'
    );
    const m = base.match(pRange);
    if (m) {
      const startN = parseTokenToNumber(m[1]);
      const endN = parseTokenToNumber(m[2]);
      const candidateBase = base.slice(0, m.index).trim();
      if (
        startN !== null &&
        endN !== null &&
        endN > startN &&
        endN <= 60 &&
        candidateBase.length >= 5
      ) {
        volNum = startN;
        matchedRaw = m[0];
        base = candidateBase;
      }
    }
  }

  // Pattern 1: Parenthesized "<number/ordinal> <keyword>" or "<keyword> <number/ordinal>"
  if (volNum === null) {
    const p1 = new RegExp(
      `\\(\\s*(?:${VOL_KEYWORDS}\\s*[-–:.]?\\s*([0-9০-৯]+(?:st|nd|rd|th|ম|য়|য়|র্থ|ষ্ঠ|তম)?|[ivx]{1,5}|${BN_ORD_WORDS})|([0-9০-৯]+(?:st|nd|rd|th|ম|য়|য়|র্থ|ষ্ঠ|তম)?|${BN_ORD_WORDS})\\s*[-–:.]?\\s*${VOL_KEYWORDS})\\s*\\)`,
      'i'
    );
    const m = base.match(p1);
    if (m) {
      const n = parseTokenToNumber(m[1] || m[2]);
      if (n !== null) {
        volNum = n;
        matchedRaw = m[0];
        base = base.replace(m[0], ' ');
      }
    }
  }

  // Pattern 2: "<keyword> <number/ordinal>" anywhere (handles middle like "সহীহ মুসলিম খন্ড ১ - বাংলাদেশ ইসলামিক সেন্টার")
  if (volNum === null) {
    const p2 = new RegExp(
      `(?:^|[\\s,\\-–:([./])${VOL_KEYWORDS}\\s*[-–:.#]?\\s*([0-9০-৯]+(?:st|nd|rd|th|ম|য়|য়|র্থ|ষ্ঠ|তম)?|[ivx]{1,5}|${BN_ORD_WORDS})(?=$|[\\s,\\-–:)\\]./])`,
      'i'
    );
    const m = base.match(p2);
    if (m) {
      const n = parseTokenToNumber(m[1]);
      if (n !== null) {
        volNum = n;
        matchedRaw = m[0];
        // Keep a separator if removing middle marker
        base = base.replace(m[0], ' ');
      }
    }
  }

  // Pattern 3: "<number/ordinal> <keyword>" anywhere (e.g., "তাফসীর ইবনে কাসীর ১ম খণ্ড", "Sahih Bukhari 6th part")
  if (volNum === null) {
    const p3 = new RegExp(
      `(?:^|[\\s,\\-–:([./])([0-9০-৯]+(?:st|nd|rd|th|ম|য়|য়|র্থ|ষ্ঠ|তম)?|${BN_ORD_WORDS})\\s*[-–:.]?\\s*${VOL_KEYWORDS}(?=$|[\\s,\\-–:)\\]./])`,
      'i'
    );
    const m = base.match(p3);
    if (m) {
      const n = parseTokenToNumber(m[1]);
      if (n !== null) {
        volNum = n;
        matchedRaw = m[0];
        base = base.replace(m[0], ' ');
      }
    }
  }

  // Pattern 4: Trailing ordinal without keyword (e.g. "সিরাত ইবনে হিশাম ১ম")
  if (volNum === null) {
    const p4 = /\s*[-–:,]?\s*([0-9০-৯]+(?:ম|য়|য়|র্থ|ষ্ঠ|তম|st|nd|rd|th))\s*$/i;
    const m = base.match(p4);
    if (m) {
      const n = parseTokenToNumber(m[1]);
      if (n !== null) {
        volNum = n;
        matchedRaw = m[0];
        base = base.slice(0, m.index).trim();
      }
    }
  }

  // Pattern 5: Trailing dash + number or standalone small number (e.g. "তাফহীমুল কোরআন - ১", "মুয়াত্তা ইমাম মালিক (রঃ) ২", "তাফসীরে জালালাইন ৭")
  if (volNum === null) {
    const p5 = /(?:\s*[-–:]\s*|\s+)([0-9০-৯]{1,2})\s*$/;
    const m = base.match(p5);
    if (m) {
      const n = parseTokenToNumber(m[1]);
      const candidateBase = base.slice(0, m.index).trim();
      if (n !== null && n >= 1 && n <= 60 && candidateBase.length >= 6) {
        // Avoid stripping numbers that are clearly part of a title like "সহীহ বুখারী ১" -> valid volume!
        // Only avoid standalone "Part-less" phrases like "পারা" or "surah"
        if (!/(?:সুরা|সূরা|surah|para|পারা|হাদীস|hadith|আয়াত|ayah|বয়স|বছর|year|edition)$/i.test(candidateBase)) {
          volNum = n;
          matchedRaw = m[0];
          base = candidateBase;
        }
      }
    }
  }

  const cleanedTitle = cleanDisplaySeriesTitle(base);
  const norm = normalizeKey(cleanedTitle);

  // Use languageCode in key so Bangla "তাফহীমুল কোরআন" and English "Tafhimul Quran" stay cleanly organized
  const lang = (book.languageCode || 'bn').toLowerCase();
  const seriesKey = norm.length >= 3 ? `${lang}:${norm}` : `${lang}:${normalizeKey(original)}`;

  return {
    seriesKey,
    seriesTitle: cleanedTitle || original,
    volumeNumber: volNum,
    volumeLabel: volNum !== null ? (matchedRaw.trim() || formatVolumeBadge(volNum, lang === 'bn')) : null,
  };
}

/**
 * Compares two books strictly in serial volume order:
 * - First by series volumeNumber ascending (1, 2, 3, ..., 19)
 * - Then by ibookSerial ascending
 * - Then by Bangla/English numeric-aware locale title order
 */
export function compareVolumesSerially(a: LibraryBook, b: LibraryBook): number {
  const pa = a.volumeNumber !== undefined ? a.volumeNumber : parseBookSeries(a).volumeNumber;
  const pb = b.volumeNumber !== undefined ? b.volumeNumber : parseBookSeries(b).volumeNumber;

  if (pa !== null && pb !== null && pa !== pb) return pa - pb;
  if (pa !== null && pb === null) return -1;
  if (pa === null && pb !== null) return 1;

  const sa = a.ibookSerial ?? 999999;
  const sb = b.ibookSerial ?? 999999;
  if (sa !== sb) return sa - sb;

  return normalizeDigits(a.title).localeCompare(normalizeDigits(b.title), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

/**
 * Default serial sort for the entire Library catalog:
 * 1. ibook.au curated books in their EXACT website option serial order (`ibookSectionOrder`)
 * 2. Grouped by `seriesKey` so ALL volumes of a multi-volume book stay together in ONE spot
 * 3. Inside every multi-volume series, sorted strictly 1 -> 2 -> 3 -> ... -> N!
 */
export function sortBooksSerially(books: LibraryBook[]): LibraryBook[] {
  const parsedMap = new Map<string, ParsedSeriesInfo>();
  const seriesMinOrder = new Map<string, { secOrder: number; serial: number; title: string }>();

  for (const b of books) {
    const info = parseBookSeries(b);
    parsedMap.set(b.id, info);
    const secOrder = b.ibookSectionOrder ?? 9999;
    const serial = b.ibookSerial ?? 99999;
    const prev = seriesMinOrder.get(info.seriesKey);
    if (
      !prev ||
      secOrder < prev.secOrder ||
      (secOrder === prev.secOrder && serial < prev.serial)
    ) {
      seriesMinOrder.set(info.seriesKey, {
        secOrder,
        serial,
        title: info.seriesTitle,
      });
    }
  }

  return [...books].sort((a, b) => {
    const pa = parsedMap.get(a.id)!;
    const pb = parsedMap.get(b.id)!;

    // Same series -> strictly ascending volume order!
    if (pa.seriesKey === pb.seriesKey) {
      if (pa.volumeNumber !== null && pb.volumeNumber !== null && pa.volumeNumber !== pb.volumeNumber) {
        return pa.volumeNumber - pb.volumeNumber;
      }
      if (pa.volumeNumber !== null && pb.volumeNumber === null) return -1;
      if (pa.volumeNumber === null && pb.volumeNumber !== null) return 1;
      const sa = a.ibookSerial ?? 99999;
      const sb = b.ibookSerial ?? 99999;
      if (sa !== sb) return sa - sb;
      return normalizeDigits(a.title).localeCompare(normalizeDigits(b.title), undefined, {
        numeric: true,
        sensitivity: 'base',
      });
    }

    const ma = seriesMinOrder.get(pa.seriesKey)!;
    const mb = seriesMinOrder.get(pb.seriesKey)!;

    if (ma.secOrder !== mb.secOrder) return ma.secOrder - mb.secOrder;
    if (ma.secOrder < 9999 && ma.serial !== mb.serial) return ma.serial - mb.serial;

    return normalizeDigits(ma.title).localeCompare(normalizeDigits(mb.title), undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  });
}

/**
 * Groups all volumes of multi-volume books into ONE clean representative card
 * whose `seriesVolumes` array contains ALL volumes strictly sorted 1 -> 2 -> 3 -> ... -> N.
 * Single-volume books remain untouched.
 */
export function groupBooksBySeries(books: LibraryBook[]): LibraryBook[] {
  const groups = new Map<string, { info: ParsedSeriesInfo; items: LibraryBook[] }>();
  const orderedKeys: string[] = [];

  for (const b of books) {
    const info = parseBookSeries(b);
    let grp = groups.get(info.seriesKey);
    if (!grp) {
      grp = { info, items: [] };
      groups.set(info.seriesKey, grp);
      orderedKeys.push(info.seriesKey);
    }
    grp.items.push({
      ...b,
      seriesKey: info.seriesKey,
      seriesTitle: info.seriesTitle,
      volumeNumber: info.volumeNumber,
      volumeLabel: info.volumeLabel,
    });
  }

  const output: LibraryBook[] = [];
  for (const key of orderedKeys) {
    const grp = groups.get(key)!;
    // Always sort volumes strictly in serial order: 1, 2, 3, ..., N
    const sortedRaw = grp.items.sort(compareVolumesSerially);

    // Deduplicate exact same mirror volume ONLY when title + volumeNumber + language match identically
    // (preferring ibook.au / filesusr.com official copy over external mirrors)
    const sortedItems: LibraryBook[] = [];
    const seenVolKey = new Map<string, number>();
    for (const item of sortedRaw) {
      if (item.volumeNumber !== null && item.volumeNumber !== undefined) {
        const vk = `${normalizeKey(item.title)}:${item.volumeNumber}`;
        const existingIdx = seenVolKey.get(vk);
        if (existingIdx !== undefined) {
          const prev = sortedItems[existingIdx];
          const curIsOfficial = (item.pdfUrl || '').includes('filesusr.com');
          const prevIsOfficial = (prev.pdfUrl || '').includes('filesusr.com');
          if (curIsOfficial && !prevIsOfficial) {
            sortedItems[existingIdx] = item;
          }
          continue;
        }
        seenVolKey.set(vk, sortedItems.length);
      }
      sortedItems.push(item);
    }

    // Deduplicate identical mirrors ONLY when exact same volume number + language + source is ibook.au vs mirror
    if (sortedItems.length === 1) {
      const only = sortedItems[0];
      output.push({
        ...only,
        seriesCount: 1,
        seriesVolumes: undefined,
      });
      continue;
    }

    // Representative book = first valid volume (usually Vol 1), preferring one with a cover
    const representative =
      sortedItems.find((x) => (x.volumeNumber === 1 || x.volumeNumber === sortedItems[0].volumeNumber) && x.coverUrl) ||
      sortedItems[0];

    output.push({
      ...representative,
      seriesKey: key,
      seriesTitle: grp.info.seriesTitle,
      seriesVolumes: sortedItems,
      seriesCount: sortedItems.length,
    });
  }

  return output;
}

/**
 * Finds ALL companion volumes for any given book across the entire catalog,
 * strictly sorted in ascending serial order (1, 2, 3, ...), with NO artificial cap.
 */
export function findAllSeriesVolumes(book: LibraryBook, catalog: LibraryBook[]): LibraryBook[] {
  const target = parseBookSeries(book);
  if (!target.seriesKey) return [];

  const matches: LibraryBook[] = [];
  for (const b of catalog) {
    const parsed = parseBookSeries(b);
    if (parsed.seriesKey === target.seriesKey) {
      matches.push({
        ...b,
        seriesKey: parsed.seriesKey,
        seriesTitle: parsed.seriesTitle,
        volumeNumber: parsed.volumeNumber,
        volumeLabel: parsed.volumeLabel,
      });
    }
  }

  if (matches.length <= 1) return [];
  matches.sort(compareVolumesSerially);
  return matches;
}
