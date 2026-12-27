export interface WbwWord {
  position: number;
  arabic: string;
  transliteration: string;
  meaningBn: string;
  meaningEn: string;
  audioUrl: string | null;
  root?: string;
  lemma?: string;
  pos?: string;
}

export interface WbwSurahData {
  surah: number;
  verses: Record<number, WbwWord[]>;
}

const memoryCache = new Map<number, WbwSurahData>();
const inFlight = new Map<number, Promise<WbwSurahData>>();

export async function fetchSurahWbw(surahNumber: number): Promise<WbwSurahData> {
  const cached = memoryCache.get(surahNumber);
  if (cached) return cached;

  const existing = inFlight.get(surahNumber);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const res = await fetch(`/api/quran/wbw/${surahNumber}`);
      if (!res.ok) throw new Error(`Word-by-word unavailable (${res.status})`);
      const data = (await res.json()) as WbwSurahData;
      memoryCache.set(surahNumber, data);
      return data;
    } finally {
      inFlight.delete(surahNumber);
    }
  })();

  inFlight.set(surahNumber, promise);
  return promise;
}
