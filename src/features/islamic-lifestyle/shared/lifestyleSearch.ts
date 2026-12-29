import type { LifestyleModuleId } from './types';

export type SearchResultGroup =
  | 'module'
  | 'dua'
  | 'asma'
  | 'halal'
  | 'hajj'
  | 'event'
  | 'dictionary'
  | 'learning';

export interface LifestyleSearchHit {
  id: string;
  group: SearchResultGroup;
  moduleId: Exclude<LifestyleModuleId, 'dashboard'>;
  titleBn: string;
  titleEn: string;
  subtitleAr?: string;
  snippetBn: string;
  snippetEn: string;
  keywords: string;
  deepLinkQuery?: string;
  deepLinkTab?: string;
}

export interface ResourceCounts {
  duas: number;
  duaCategories: number;
  asma: number;
  events: number;
  hajjSteps: number;
  umrahSteps: number;
  halalTopics: number;
  dictionaryWords: number;
  courses: number;
  janazahSections: number;
}

let cachedIndex: LifestyleSearchHit[] | null = null;
let cachedCounts: ResourceCounts | null = null;
let pendingPromise: Promise<{ index: LifestyleSearchHit[]; counts: ResourceCounts }> | null = null;

async function safeJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function loadLifestyleSearchIndex(): Promise<{
  index: LifestyleSearchHit[];
  counts: ResourceCounts;
}> {
  if (cachedIndex && cachedCounts) {
    return { index: cachedIndex, counts: cachedCounts };
  }
  if (pendingPromise) return pendingPromise;

  pendingPromise = (async () => {
    const [duasData, asmaData, eventsData, hajjData, halalData, dictData, coursesData, janazahData] =
      await Promise.all([
        safeJson<{
          categories?: Array<{ id: string }>;
          duas?: Array<{
            id: string;
            titleBn: string;
            titleEn: string;
            arabic: string;
            meaningBn: string;
            meaningEn: string;
            reference: string;
            tags?: string[];
          }>;
        }>('/data/islamic-lifestyle/dua/duas.json'),
        safeJson<{
          names?: Array<{
            number: number;
            arabic: string;
            transliterationBn: string;
            transliterationEn: string;
            meaningBn: string;
            meaningEn: string;
          }>;
        }>('/data/islamic-lifestyle/asma-ul-husna/names.json'),
        safeJson<{
          events?: Array<{
            id: string;
            nameBn: string;
            nameEn: string;
            nameAr: string;
            descBn: string;
            descEn: string;
          }>;
        }>('/data/islamic-lifestyle/calendar/events.json'),
        safeJson<{
          hajjSteps?: Array<{ id: string; titleBn: string; titleEn: string; summaryBn: string; summaryEn: string }>;
          umrahSteps?: Array<{ id: string; titleBn: string; titleEn: string; summaryBn: string; summaryEn: string }>;
        }>('/data/islamic-lifestyle/hajj-umrah/guide.json'),
        safeJson<{
          topics?: Array<{
            id: string;
            category: string;
            titleBn: string;
            titleEn: string;
            arabic?: string;
            summaryBn: string;
            summaryEn: string;
            ruling: string;
          }>;
        }>('/data/islamic-lifestyle/halal-haram/guide.json'),
        safeJson<{
          words?: Array<{
            id?: string;
            arabic?: string;
            wordAr?: string;
            transliterationBn?: string;
            meaningBn?: string;
            meaningEn?: string;
            termBn?: string;
            termEn?: string;
          }>;
        }>('/data/islamic-lifestyle/dictionary/words.json'),
        safeJson<{
          courses?: Array<{
            id: string;
            titleBn: string;
            titleEn: string;
            descBn: string;
            descEn: string;
          }>;
        }>('/data/islamic-lifestyle/learning/courses.json'),
        safeJson<{
          sections?: Array<{ id: string; titleBn?: string; titleEn?: string; summaryBn?: string; summaryEn?: string }>;
        }>('/data/islamic-lifestyle/janazah/guide.json'),
      ]);

    const hits: LifestyleSearchHit[] = [];

    for (const d of duasData?.duas ?? []) {
      hits.push({
        id: `dua_${d.id}`,
        group: 'dua',
        moduleId: 'dua-adhkar',
        titleBn: d.titleBn,
        titleEn: d.titleEn,
        subtitleAr: d.arabic.slice(0, 60),
        snippetBn: d.meaningBn.slice(0, 100),
        snippetEn: d.meaningEn.slice(0, 100),
        keywords: `${d.titleBn} ${d.titleEn} ${d.arabic} ${d.meaningBn} ${d.meaningEn} ${d.reference} ${(d.tags ?? []).join(' ')}`.toLowerCase(),
        deepLinkQuery: d.titleBn,
      });
    }

    for (const n of asmaData?.names ?? []) {
      hits.push({
        id: `asma_${n.number}`,
        group: 'asma',
        moduleId: 'asma-ul-husna',
        titleBn: `${n.number}. ${n.transliterationBn}`,
        titleEn: `${n.number}. ${n.transliterationEn}`,
        subtitleAr: n.arabic,
        snippetBn: n.meaningBn,
        snippetEn: n.meaningEn,
        keywords: `${n.number} ${n.arabic} ${n.transliterationBn} ${n.transliterationEn} ${n.meaningBn} ${n.meaningEn}`.toLowerCase(),
        deepLinkQuery: n.transliterationEn,
      });
    }

    for (const h of halalData?.topics ?? []) {
      hits.push({
        id: `halal_${h.id}`,
        group: 'halal',
        moduleId: 'halal-haram',
        titleBn: h.titleBn,
        titleEn: h.titleEn,
        subtitleAr: h.arabic,
        snippetBn: h.summaryBn,
        snippetEn: h.summaryEn,
        keywords: `${h.titleBn} ${h.titleEn} ${h.arabic ?? ''} ${h.summaryBn} ${h.summaryEn} ${h.category} ${h.ruling}`.toLowerCase(),
        deepLinkQuery: h.titleBn,
        deepLinkTab: h.category,
      });
    }

    for (const s of hajjData?.hajjSteps ?? []) {
      hits.push({
        id: `hajj_${s.id}`,
        group: 'hajj',
        moduleId: 'hajj-umrah',
        titleBn: s.titleBn,
        titleEn: s.titleEn,
        snippetBn: s.summaryBn,
        snippetEn: s.summaryEn,
        keywords: `hajj হজ ${s.titleBn} ${s.titleEn} ${s.summaryBn} ${s.summaryEn}`.toLowerCase(),
        deepLinkQuery: s.titleBn,
        deepLinkTab: 'hajj',
      });
    }

    for (const s of hajjData?.umrahSteps ?? []) {
      hits.push({
        id: `umrah_${s.id}`,
        group: 'hajj',
        moduleId: 'hajj-umrah',
        titleBn: s.titleBn,
        titleEn: s.titleEn,
        snippetBn: s.summaryBn,
        snippetEn: s.summaryEn,
        keywords: `umrah উমরাহ ${s.titleBn} ${s.titleEn} ${s.summaryBn} ${s.summaryEn}`.toLowerCase(),
        deepLinkQuery: s.titleBn,
        deepLinkTab: 'umrah',
      });
    }

    for (const e of eventsData?.events ?? []) {
      hits.push({
        id: `ev_${e.id}`,
        group: 'event',
        moduleId: 'islamic-calendar',
        titleBn: e.nameBn,
        titleEn: e.nameEn,
        subtitleAr: e.nameAr,
        snippetBn: e.descBn,
        snippetEn: e.descEn,
        keywords: `${e.nameBn} ${e.nameEn} ${e.nameAr} ${e.descBn} ${e.descEn}`.toLowerCase(),
      });
    }

    for (const w of dictData?.words ?? []) {
      const ar = w.arabic || w.wordAr || '';
      const tBn = w.termBn || w.transliterationBn || ar;
      const tEn = w.termEn || w.meaningEn || ar;
      hits.push({
        id: `dict_${w.id || ar}`,
        group: 'dictionary',
        moduleId: 'dictionary',
        titleBn: tBn,
        titleEn: tEn,
        subtitleAr: ar,
        snippetBn: w.meaningBn || '',
        snippetEn: w.meaningEn || '',
        keywords: `${ar} ${tBn} ${tEn} ${w.meaningBn || ''} ${w.meaningEn || ''}`.toLowerCase(),
        deepLinkQuery: ar || tEn,
      });
    }

    for (const c of coursesData?.courses ?? []) {
      hits.push({
        id: `learn_${c.id}`,
        group: 'learning',
        moduleId: 'islamic-learning',
        titleBn: c.titleBn,
        titleEn: c.titleEn,
        snippetBn: c.descBn,
        snippetEn: c.descEn,
        keywords: `${c.titleBn} ${c.titleEn} ${c.descBn} ${c.descEn}`.toLowerCase(),
      });
    }

    const counts: ResourceCounts = {
      duas: duasData?.duas?.length ?? 0,
      duaCategories: duasData?.categories?.length ?? 0,
      asma: asmaData?.names?.length ?? 0,
      events: eventsData?.events?.length ?? 0,
      hajjSteps: hajjData?.hajjSteps?.length ?? 0,
      umrahSteps: hajjData?.umrahSteps?.length ?? 0,
      halalTopics: halalData?.topics?.length ?? 0,
      dictionaryWords: dictData?.words?.length ?? 0,
      courses: coursesData?.courses?.length ?? 0,
      janazahSections: janazahData?.sections?.length ?? 0,
    };

    cachedIndex = hits;
    cachedCounts = counts;
    return { index: hits, counts };
  })();

  return pendingPromise;
}

export function getCachedResourceCounts(): ResourceCounts | null {
  return cachedCounts;
}
