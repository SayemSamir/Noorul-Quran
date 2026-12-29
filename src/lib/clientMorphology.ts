const POS_LABELS_BN: Record<string, string> = {
  N: 'বিশেষ্য (Noun)',
  PN: 'নামবাচক বিশেষ্য (Proper Noun)',
  V: 'ক্রিয়া (Verb)',
  ADJ: 'বিশেষণ (Adjective)',
  P: 'অব্যয় / পদান্বয়ী (Preposition)',
  PRON: 'সর্বনাম (Pronoun)',
  DEM: 'নির্দেশক সর্বনাম (Demonstrative)',
  REL: 'সম্বন্ধবাচক (Relative)',
  CONJ: 'যোজক (Conjunction)',
  NEG: 'না-বোধক (Negative)',
  DET: 'নির্ধারক (Determiner)',
  ACC: 'সাপেক্ষ (Accusative)',
  INTG: 'প্রশ্নবোধক (Interrogative)',
  VOC: 'সম্বোধন (Vocative)',
  TIME: 'কালবাচক (Time)',
  LOC: 'স্থানবাচক (Location)',
  T: 'ক্রিয়াবিশেষণ (Time Adverb)',
  PRO: 'সর্বনাম (Pronoun)',
  NUM: 'সংখ্যা (Number)',
};

export interface ClientGlobalRootItem {
  root: string;
  normRoot: string;
  count: number;
  surahCount: number;
  lemmas: string[];
  normLemmas: string[];
  posTags: string[];
  samples: Array<{ surah: number; ayah: number; word: number }>;
}

interface ClientGlobalRootIndex {
  totalRoots: number;
  totalLemmas: number;
  totalOccurrences: number;
  items: ClientGlobalRootItem[];
}

let cachedRootIndex: ClientGlobalRootIndex | null = null;
let inflightIndexPromise: Promise<ClientGlobalRootIndex> | null = null;

function normalizeArabicForDict(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, '')
    .trim();
}

import { decodeMaybeGzipText } from './gzipDecode';

async function fetchMorphologyText(): Promise<string> {
  const candidates = ['/data/quran-morphology.txt.gz', './data/quran-morphology.txt.gz'];
  for (const url of candidates) {
    try {
      const gzRes = await fetch(url);
      if (gzRes.ok && !(gzRes.headers.get('content-type') || '').toLowerCase().includes('text/html')) {
        const buf = await gzRes.arrayBuffer();
        if (buf.byteLength > 100) {
          return await decodeMaybeGzipText(buf);
        }
      }
    } catch {
      // try next candidate
    }
  }

  for (const url of ['/data/quran-morphology.txt', './data/quran-morphology.txt']) {
    try {
      const txtRes = await fetch(url);
      if (txtRes.ok && !(txtRes.headers.get('content-type') || '').toLowerCase().includes('text/html')) {
        return txtRes.text();
      }
    } catch {
      // try next candidate
    }
  }

  throw new Error('Failed to load Quran morphology data');
}

async function ensureClientRootIndex(): Promise<ClientGlobalRootIndex> {
  if (cachedRootIndex) return cachedRootIndex;
  if (inflightIndexPromise) return inflightIndexPromise;

  inflightIndexPromise = fetchMorphologyText()
    .then((raw) => {
      const lines = raw.split(/\r?\n/);

      interface RootAcc {
        root: string;
        count: number;
        surahs: Set<number>;
        lemmas: Map<string, number>;
        posTags: Set<string>;
        samples: Array<{ surah: number; ayah: number; word: number }>;
        sampleKeys: Set<string>;
      }

      const byRoot = new Map<string, RootAcc>();
      const allLemmas = new Set<string>();
      const seenWords = new Set<string>();

      for (const line of lines) {
        if (!line) continue;
        const cols = line.split('\t');
        if (cols.length < 4) continue;
        const locParts = cols[0].split(':');
        if (locParts.length < 3) continue;

        const surah = Number.parseInt(locParts[0], 10);
        const ayah = Number.parseInt(locParts[1], 10);
        const word = Number.parseInt(locParts[2], 10);
        if (!Number.isFinite(surah) || !Number.isFinite(ayah) || !Number.isFinite(word)) continue;

        seenWords.add(`${surah}:${ayah}:${word}`);
        const pos = cols[2].trim();
        const features = cols[3];
        let root: string | undefined;
        let lemma: string | undefined;

        for (const feat of features.split('|')) {
          if (feat.startsWith('ROOT:')) root = feat.slice(5).trim();
          else if (feat.startsWith('LEM:')) lemma = feat.slice(4).trim();
        }

        if (lemma) allLemmas.add(lemma);
        if (!root) continue;

        let acc = byRoot.get(root);
        if (!acc) {
          acc = {
            root,
            count: 0,
            surahs: new Set<number>(),
            lemmas: new Map<string, number>(),
            posTags: new Set<string>(),
            samples: [],
            sampleKeys: new Set<string>(),
          };
          byRoot.set(root, acc);
        }

        acc.count += 1;
        acc.surahs.add(surah);
        if (lemma) acc.lemmas.set(lemma, (acc.lemmas.get(lemma) ?? 0) + 1);
        const mappedPos = POS_LABELS_BN[pos];
        if (mappedPos) acc.posTags.add(mappedPos);

        const wKey = `${surah}:${ayah}:${word}`;
        if (!acc.sampleKeys.has(wKey) && acc.samples.length < 18) {
          const alreadyHasSurah = acc.samples.some((s) => s.surah === surah);
          if (!alreadyHasSurah || acc.samples.length < 6) {
            acc.sampleKeys.add(wKey);
            acc.samples.push({ surah, ayah, word });
          }
        }
      }

      const items: ClientGlobalRootItem[] = Array.from(byRoot.values())
        .map((acc) => {
          const topLemmas = Array.from(acc.lemmas.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([l]) => l);
          return {
            root: acc.root,
            normRoot: normalizeArabicForDict(acc.root),
            count: acc.count,
            surahCount: acc.surahs.size,
            lemmas: topLemmas,
            normLemmas: topLemmas.map((l) => normalizeArabicForDict(l)),
            posTags: Array.from(acc.posTags).slice(0, 4),
            samples: acc.samples,
          };
        })
        .sort((a, b) => b.count - a.count);

      cachedRootIndex = {
        totalRoots: items.length,
        totalLemmas: allLemmas.size,
        totalOccurrences: seenWords.size,
        items,
      };
      return cachedRootIndex;
    })
    .finally(() => {
      inflightIndexPromise = null;
    });

  return inflightIndexPromise;
}

export async function queryClientQuranRoots(q: string, limit = 45) {
  const index = await ensureClientRootIndex();
  const rawQ = q.trim();

  let matched: ClientGlobalRootItem[];
  if (!rawQ) {
    matched = index.items.slice(0, limit);
  } else {
    const normQ = normalizeArabicForDict(rawQ);
    const spacedRemoved = rawQ.replace(/[-\s]+/g, '');
    const normSpaced = normalizeArabicForDict(spacedRemoved);

    const exact: ClientGlobalRootItem[] = [];
    const partial: ClientGlobalRootItem[] = [];

    for (const item of index.items) {
      if (
        item.root === rawQ ||
        item.normRoot === normQ ||
        item.normRoot === normSpaced ||
        item.lemmas.includes(rawQ) ||
        item.normLemmas.includes(normQ)
      ) {
        exact.push(item);
      } else if (
        (normSpaced && item.normRoot.includes(normSpaced)) ||
        (normQ && item.normLemmas.some((nl) => nl.includes(normQ)))
      ) {
        partial.push(item);
      }
    }

    matched = [...exact, ...partial].slice(0, limit);
  }

  return {
    totalSurahs: 114,
    totalRoots: index.totalRoots,
    totalLemmas: index.totalLemmas,
    totalOccurrences: index.totalOccurrences,
    items: matched.map(({ normRoot: _nr, normLemmas: _nl, ...rest }) => rest),
  };
}
