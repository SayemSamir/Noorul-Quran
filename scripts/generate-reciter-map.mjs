import fs from 'node:fs';

const hisn = JSON.parse(fs.readFileSync('scripts/hisn_map.json', 'utf8'));
const duas = JSON.parse(fs.readFileSync('public/data/islamic-lifestyle/dua/duas.json', 'utf8')).duas;

function normalizeArabic(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[()[\]﴿﴾«»"'،.:;!?؟؛\-–—*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const dedup = new Map();
for (const entry of hisn) {
  const n = normalizeArabic(entry.text);
  const url = String(entry.audio || '').replace(/^http:/, 'https:').trim();
  if (!n || n.length < 8 || !url.endsWith('.mp3')) continue;
  // Keep concise yet sufficiently rich normalized text (up to 160 chars) for accurate matching
  const key = n.slice(0, 160);
  if (!dedup.has(key)) {
    dedup.set(key, url);
  }
}

const hisnEntries = [...dedup.entries()];

const fileContent = `// Auto-generated clean studio reciter audio lookup for Holy Quran & Hisnul Muslim Duas.
// Do not edit HISN_RECITER_MAP manually; run: node scripts/generate-reciter-map.mjs

export interface DuaReciterOption {
  id: string;
  edition: string;
  bitrate: 64 | 128;
  nameBn: string;
  nameEn: string;
  styleBn: string;
  styleEn: string;
}

export interface ReciterAudioMatch {
  audioUrl: string;
  audioUrls: string[];
  reciterId: string;
  reciterNameBn: string;
  reciterNameEn: string;
  type: 'quran' | 'hisn';
}

export const STORAGE_DUA_RECITER = 'noorul_dua_reciter_v1';
export const DEFAULT_DUA_RECITER_ID = 'alafasy';

// Verified HTTP 200 audio/mpeg reciters on cdn.islamic.network
export const DUA_RECITERS: DuaReciterOption[] = [
  {
    id: 'alafasy',
    edition: 'ar.alafasy',
    bitrate: 128,
    nameBn: 'মিশারী রশিদ আল-আফাসী',
    nameEn: 'Mishary Rashid Alafasy',
    styleBn: 'হৃদয়ছোঁয়া ও সুমধুর',
    styleEn: 'Melodious & Clear',
  },
  {
    id: 'mahermuaiqly',
    edition: 'ar.mahermuaiqly',
    bitrate: 128,
    nameBn: 'মাহের আল-মুআইকলী',
    nameEn: 'Maher Al-Muaiqly',
    styleBn: 'হারাম শরীফ, শান্ত কণ্ঠ',
    styleEn: 'Haram Makkah, Serene',
  },
  {
    id: 'husary',
    edition: 'ar.husary',
    bitrate: 128,
    nameBn: 'মাহমুদ খলীল আল-হুসারী',
    nameEn: 'Mahmoud Khalil Al-Husary',
    styleBn: 'স্পষ্ট তাজবীদ',
    styleEn: 'Crisp Tajweed',
  },
  {
    id: 'minshawi',
    edition: 'ar.minshawi',
    bitrate: 128,
    nameBn: 'মুহাম্মদ সিদ্দিক আল-মিনশাওয়ী',
    nameEn: 'Muhammad Siddiq Al-Minshawi',
    styleBn: 'আবেগঘন মুরাত্তাল',
    styleEn: 'Soulful Murattal',
  },
  {
    id: 'shaatree',
    edition: 'ar.shaatree',
    bitrate: 128,
    nameBn: 'আবু বকর আশ-শাতরী',
    nameEn: 'Abu Bakr Ash-Shatri',
    styleBn: 'মাধুর্যময় তিলাওয়াত',
    styleEn: 'Warm & Expressive',
  },
  {
    id: 'sudais',
    edition: 'ar.abdurrahmaansudais',
    bitrate: 64,
    nameBn: 'আব্দুর রহমান আস-সুদাইস',
    nameEn: 'Abdur Rahman As-Sudais',
    styleBn: 'কাবা শরীফ ইমাম',
    styleEn: 'Imam of Masjid al-Haram',
  },
  {
    id: 'abdulbasit',
    edition: 'ar.abdulbasitmurattal',
    bitrate: 64,
    nameBn: 'আব্দুল বাসিত আব্দুস সামাদ',
    nameEn: 'Abdul Basit Abdus Samad',
    styleBn: 'ক্লাসিক্যাল মুরাত্তাল',
    styleEn: 'Classic Murattal',
  },
];

// Standard 114-surah ayah counts (sum = 6236)
const SURAH_AYAH_COUNTS: number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6,
];

const SURAH_OFFSETS: number[] = (() => {
  const offsets: number[] = [];
  let acc = 0;
  for (const count of SURAH_AYAH_COUNTS) {
    offsets.push(acc);
    acc += count;
  }
  return offsets;
})();

export function getDuaReciter(id?: string): DuaReciterOption {
  const target = id || getSelectedDuaReciterId();
  return DUA_RECITERS.find((r) => r.id === target) || DUA_RECITERS[0];
}

export function getSelectedDuaReciterId(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_DUA_RECITER);
      if (saved && DUA_RECITERS.some((r) => r.id === saved)) {
        return saved;
      }
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
  return DEFAULT_DUA_RECITER_ID;
}

export function setSelectedDuaReciterId(id: string): void {
  if (!DUA_RECITERS.some((r) => r.id === id)) return;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_DUA_RECITER, id);
    }
  } catch {
    // ignore
  }
}

export function normalizeArabic(s: string): string {
  return String(s || '')
    .replace(/[\\u064B-\\u065F\\u0670\\u06D6-\\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[()[\\]﴿﴾«»"'،.:;!?؟؛\\-–—*]/g, ' ')
    .replace(/\\s+/g, ' ')
    .trim();
}

const BN_DIGIT_MAP: Record<string, string> = {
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

function toAsciiDigits(s: string): string {
  return s.replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch);
}

function buildQuranAyahUrl(globalAyah: number, reciter: DuaReciterOption): string {
  return \`https://cdn.islamic.network/quran/audio/\${reciter.bitrate}/\${reciter.edition}/\${globalAyah}.mp3\`;
}

export function parseQuranGlobalAyahs(reference?: string): number[] {
  if (!reference) return [];
  if (!/সূরা|surah|al-quran|quran|কুরআন/i.test(reference)) return [];
  // Normalize Bangla numerals and visarga separator (e.g. "৩ঃ১৭৩" -> "3:173")
  const normRef = toAsciiDigits(reference).replace(/ঃ/g, ':');
  const results: number[] = [];
  const seen = new Set<number>();
  const re = /(\\d{1,3})\\s*:\\s*(\\d{1,3})(?:\\s*[-–—]\\s*(\\d{1,3}))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(normRef)) !== null) {
    const surah = Number(m[1]);
    const startAyah = Number(m[2]);
    const endAyah = m[3] ? Number(m[3]) : startAyah;
    if (surah < 1 || surah > 114) continue;
    const maxAyah = SURAH_AYAH_COUNTS[surah - 1];
    if (startAyah < 1 || startAyah > maxAyah) continue;
    const clampedEnd = Math.min(maxAyah, Math.max(startAyah, endAyah));
    for (let a = startAyah; a <= clampedEnd && results.length < 12; a++) {
      const g = SURAH_OFFSETS[surah - 1] + a;
      if (!seen.has(g)) {
        seen.add(g);
        results.push(g);
      }
    }
  }
  return results;
}

// Curated Quranic Dua Arabic text fallbacks (works even when reference is absent)
const QURAN_TEXT_FALLBACKS: Array<[string, number[]]> = [
  ['الله لا اله الا هو الحي القيوم', [262]], // 2:255 Ayat al-Kursi
  ['قل هو الله احد', [6222, 6223, 6224, 6225]], // 112:1-4 Al-Ikhlas
  ['قل اعوذ برب الفلق', [6226, 6227, 6228, 6229, 6230]], // 113:1-5 Al-Falaq
  ['قل اعوذ برب الناس', [6231, 6232, 6233, 6234, 6235, 6236]], // 114:1-6 An-Nas
  ['امن الرسول بما انزل اليه', [292, 293]], // 2:285-286
  ['لا يكلف الله نفسا الا وسعها', [293]], // 2:286
  ['ربنا اتنا في الدنيا حسنه', [208]], // 2:201
  ['ربنا تقبل منا انك انت السميع', [134]], // 2:127
  ['ربنا افرغ علينا صبرا وثبت اقدامنا', [257]], // 2:250
  ['ربنا لا تزغ قلوبنا بعد اذ هديتنا', [301]], // 3:8
  ['ربنا ظلمنا انفسنا وان لم تغفر لنا', [977]], // 7:23
  ['رب اجعلني مقيم الصلاه', [1790]], // 14:40
  ['ربنا اغفر لي ولوالدي وللمومنين', [1791]], // 14:41
  ['رب ارحمهما كما ربياني صغيرا', [2053]], // 17:24
  ['رب زدني علما', [2462]], // 20:114
  ['لا اله الا انت سبحانك اني كنت من الظالمين', [2570]], // 21:87
  ['رب اني مسني الضر وانت ارحم الراحمين', [2566]], // 21:83
  ['رب لا تذرني فردا وانت خير الوارثين', [2572]], // 21:89
  ['ربنا هب لنا من ازواجنا وذرياتنا', [2929]], // 25:74
  ['ربنا لا تجعلنا فتنه للذين كفروا', [5155]], // 60:5
  ['رب اشرح لي صدري ويسر لي امري', [2373, 2374, 2375, 2376]], // 20:25-28
  ['ربنا اتنا من لدنك رحمه', [2150]], // 18:10
  ['حسبنا الله ونعم الوكيل', [466]], // 3:173
];

// [normalizedArabic (up to 160 chars), verified HTTPS Hisnul Muslim MP3 URL]
const HISN_RECITER_MAP: Array<[string, string]> = ${JSON.stringify(hisnEntries, null, 2)};

export function findReciterAudio(
  rawArabic: string,
  reference?: string,
  reciterId?: string
): ReciterAudioMatch | null {
  const norm = normalizeArabic(rawArabic);
  if (!norm) return null;

  const reciter = getDuaReciter(reciterId);

  // 1. Quranic dua matched by explicit Surah:Ayah reference (supports selected Qari + multi-ayah ranges!)
  const refAyahs = parseQuranGlobalAyahs(reference);
  if (refAyahs.length > 0) {
    const urls = refAyahs.map((g) => buildQuranAyahUrl(g, reciter));
    return {
      audioUrl: urls[0],
      audioUrls: urls,
      reciterId: reciter.id,
      reciterNameBn: reciter.nameBn,
      reciterNameEn: reciter.nameEn,
      type: 'quran',
    };
  }

  // 2. Quranic dua matched by Arabic opening text (handles calls without reference, e.g. /api/tts/ar)
  for (const [prefix, globalAyahs] of QURAN_TEXT_FALLBACKS) {
    const normPrefix = normalizeArabic(prefix);
    if (normPrefix.length >= 10 && norm.includes(normPrefix)) {
      const urls = globalAyahs.map((g) => buildQuranAyahUrl(g, reciter));
      return {
        audioUrl: urls[0],
        audioUrls: urls,
        reciterId: reciter.id,
        reciterNameBn: reciter.nameBn,
        reciterNameEn: reciter.nameEn,
        type: 'quran',
      };
    }
  }

  // 3. Authentic Hisnul Muslim studio Arabic recordings (CORS-enabled HTTPS MP3)
  if (norm.length >= 10) {
    const shortLead = norm.slice(0, 26);
    for (const [hisnNorm, audioUrl] of HISN_RECITER_MAP) {
      if (hisnNorm === norm) {
        return {
          audioUrl,
          audioUrls: [audioUrl],
          reciterId: 'hisnmuslim',
          reciterNameBn: 'হিসনুল মুসলিম (স্টুডিও কারী)',
          reciterNameEn: 'Hisnul Muslim (Studio Qari)',
          type: 'hisn',
        };
      }
      if (shortLead.length >= 18 && hisnNorm.includes(shortLead)) {
        return {
          audioUrl,
          audioUrls: [audioUrl],
          reciterId: 'hisnmuslim',
          reciterNameBn: 'হিসনুল মুসলিম (স্টুডিও কারী)',
          reciterNameEn: 'Hisnul Muslim (Studio Qari)',
          type: 'hisn',
        };
      }
      if (hisnNorm.length >= 18 && norm.length >= 18 && norm.includes(hisnNorm.slice(0, 26))) {
        return {
          audioUrl,
          audioUrls: [audioUrl],
          reciterId: 'hisnmuslim',
          reciterNameBn: 'হিসনুল মুসলিম (স্টুডিও কারী)',
          reciterNameEn: 'Hisnul Muslim (Studio Qari)',
          type: 'hisn',
        };
      }
    }
  }

  return null;
}
`;

fs.writeFileSync('src/lib/reciterDuaAudio.ts', fileContent, 'utf8');
console.log('Generated src/lib/reciterDuaAudio.ts with', hisnEntries.length, 'Hisnul Muslim studio mappings.');

// Measure coverage right away
let qCount = 0;
let hCount = 0;
let bothCount = 0;
for (const d of duas) {
  const isQ =
    d.source === 'Al-Quran' ||
    (/সূরা|surah|al-quran|quran|কুরআন/i.test(d.reference || '') &&
      /[0-9০-৯]+\s*[:ঃ]\s*[0-9০-৯]+/.test(d.reference || ''));
  const nd = normalizeArabic(d.arabic);
  const hHit =
    nd.length >= 10 &&
    hisnEntries.some(([k]) => {
      if (k === nd) return true;
      const lead = nd.slice(0, 26);
      if (lead.length >= 18 && k.includes(lead)) return true;
      if (k.length >= 18 && nd.length >= 18 && nd.includes(k.slice(0, 26))) return true;
      return false;
    });
  if (isQ) qCount++;
  if (hHit) hCount++;
  if (isQ || hHit) bothCount++;
}
console.log({ totalDuas: duas.length, quranDuas: qCount, hisnMatched: hCount, totalStudioMatched: bothCount });
