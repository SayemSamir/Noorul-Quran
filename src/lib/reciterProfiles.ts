import { RECITERS } from '../data/reciters';
import type { Reciter } from '../types';

export interface ReciterProfile {
  profileId: string; // canonical groupId || defaultVersion.id
  defaultVersion: Reciter;
  versions: Reciter[];
  name: string;
  nameBn?: string;
  arabicName: string;
  image: string;
  styles: string[];
  riwayahs: string[];
  featured: boolean;
  country?: string;
  bioEn?: string;
  bioBn?: string;
  supportsAyahAudio: boolean;
  hasCompleteQuran: boolean;
  maxSurahCount: number;
}

export type ReciterFilterScope =
  | 'all'
  | 'featured'
  | 'complete'
  | 'partial'
  | 'ayah_sync'
  | 'favorites';

export interface ReciterProfileFilters {
  query?: string;
  style?: string; // 'all' | 'Murattal' | 'Mujawwad' | 'Muallim' | 'Tajweed'
  riwayah?: string; // 'all' | 'Hafs an Asim' | 'Warsh an Nafi'
  scope?: ReciterFilterScope;
  surahNumber?: number | null;
  favoriteProfileIds?: Set<string>;
}

export function getReciterProfileId(reciter: Reciter): string {
  return reciter.groupId || reciter.id;
}

export function isSurahAvailableForReciter(reciter: Reciter, surahNumber: number): boolean {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    return false;
  }
  if (Array.isArray(reciter.availableSurahs) && reciter.availableSurahs.length > 0) {
    return reciter.availableSurahs.includes(surahNumber);
  }
  return true;
}

export function getAvailableSurahCount(reciter: Reciter): number {
  if (Array.isArray(reciter.availableSurahs) && reciter.availableSurahs.length > 0) {
    return reciter.availableSurahs.length;
  }
  return reciter.totalSurahs ?? 114;
}

export function getAvailableSurahNumbers(reciter: Reciter): number[] {
  if (Array.isArray(reciter.availableSurahs) && reciter.availableSurahs.length > 0) {
    return [...reciter.availableSurahs];
  }
  return Array.from({ length: 114 }, (_, i) => i + 1);
}

function stripVariantSuffix(name: string): string {
  return name.replace(/\s*\((Murattal|Mujawwad|Muallim|Kids|CDN|High Quality)\)\s*$/i, '').trim();
}

function stripArabicVariantSuffix(name: string): string {
  return name.replace(/\s*-\s*(مجود|معلم|جودة عالية|المصحف المعلم)\s*$/i, '').trim();
}

function buildReciterProfiles(reciters: Reciter[]): ReciterProfile[] {
  const buckets = new Map<string, Reciter[]>();
  const order: string[] = [];

  for (const r of reciters) {
    const pid = getReciterProfileId(r);
    if (!buckets.has(pid)) {
      buckets.set(pid, []);
      order.push(pid);
    }
    buckets.get(pid)!.push(r);
  }

  return order.map((profileId) => {
    const versions = buckets.get(profileId)!;
    const defaultVersion =
      versions.find((v) => v.isDefaultVersion) ?? versions[0];

    const styles = Array.from(new Set(versions.map((v) => v.style).filter(Boolean)));
    const riwayahs = Array.from(
      new Set(versions.map((v) => v.riwayah || 'Hafs an Asim').filter(Boolean))
    );
    const maxSurahCount = Math.max(...versions.map((v) => getAvailableSurahCount(v)));
    const hasCompleteQuran = maxSurahCount >= 114;
    const featured = versions.some((v) => Boolean(v.featured));
    const supportsAyahAudio = versions.some((v) => v.supportsAyahAudio);

    const bioEn = versions.find((v) => v.bioEn)?.bioEn;
    const bioBn = versions.find((v) => v.bioBn)?.bioBn;
    const nameBn = versions.find((v) => v.nameBn)?.nameBn;
    const country = versions.find((v) => v.country)?.country;

    const cleanName = versions.length > 1
      ? stripVariantSuffix(defaultVersion.name)
      : defaultVersion.name;
    const cleanArabic = versions.length > 1
      ? stripArabicVariantSuffix(defaultVersion.arabicName)
      : defaultVersion.arabicName;

    return {
      profileId,
      defaultVersion,
      versions,
      name: cleanName,
      nameBn,
      arabicName: cleanArabic,
      image: defaultVersion.image,
      styles,
      riwayahs,
      featured,
      country,
      bioEn,
      bioBn,
      supportsAyahAudio,
      hasCompleteQuran,
      maxSurahCount,
    };
  });
}

export const RECITER_PROFILES: ReciterProfile[] = buildReciterProfiles(RECITERS);

export function getReciterProfileById(profileId: string): ReciterProfile | undefined {
  return RECITER_PROFILES.find(
    (p) => p.profileId === profileId || p.versions.some((v) => v.id === profileId)
  );
}

export function getAvailableStyles(): string[] {
  const preferred = ['Murattal', 'Mujawwad', 'Muallim', 'Tajweed'];
  const present = new Set<string>();
  for (const r of RECITERS) {
    if (r.style) present.add(r.style);
  }
  const ordered = preferred.filter((s) => present.has(s));
  for (const s of present) {
    if (!ordered.includes(s)) ordered.push(s);
  }
  return ordered;
}

export function getAvailableRiwayahs(): string[] {
  const preferred = ['Hafs an Asim', 'Warsh an Nafi'];
  const present = new Set<string>();
  for (const r of RECITERS) {
    if (r.riwayah) present.add(r.riwayah);
  }
  const ordered = preferred.filter((r) => present.has(r));
  for (const r of present) {
    if (!ordered.includes(r)) ordered.push(r);
  }
  return ordered;
}

export function getFeaturedProfiles(): ReciterProfile[] {
  return RECITER_PROFILES.filter((p) => p.featured);
}

export function filterReciterProfiles(
  profiles: ReciterProfile[],
  filters: ReciterProfileFilters
): ReciterProfile[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const styleFilter = filters.style && filters.style !== 'all' ? filters.style : null;
  const riwayahFilter = filters.riwayah && filters.riwayah !== 'all' ? filters.riwayah : null;
  const scope = filters.scope ?? 'all';
  const surahNum = filters.surahNumber ?? null;

  return profiles.filter((p) => {
    if (scope === 'featured' && !p.featured) return false;
    if (scope === 'complete' && !p.hasCompleteQuran) return false;
    if (scope === 'partial' && p.hasCompleteQuran) return false;
    if (scope === 'ayah_sync' && !p.supportsAyahAudio) return false;
    if (scope === 'favorites' && !(filters.favoriteProfileIds?.has(p.profileId))) {
      return false;
    }

    if (styleFilter && !p.styles.includes(styleFilter)) return false;
    if (riwayahFilter && !p.riwayahs.includes(riwayahFilter)) return false;

    if (
      surahNum !== null &&
      !p.versions.some((v) => isSurahAvailableForReciter(v, surahNum))
    ) {
      return false;
    }

    if (!q) return true;

    const haystacks: string[] = [
      p.name,
      p.nameBn ?? '',
      p.arabicName,
      p.country ?? '',
      ...p.styles,
      ...p.riwayahs,
      ...p.versions.map((v) => `${v.name} ${v.versionLabel ?? ''} ${v.versionLabelBn ?? ''}`),
    ];

    return haystacks.some((text) => text.toLowerCase().includes(q));
  });
}

export function getRelatedReciters(profile: ReciterProfile, limit = 6): ReciterProfile[] {
  const primaryRiwayah = profile.riwayahs[0];
  const primaryStyle = profile.styles[0];

  return RECITER_PROFILES.filter((p) => p.profileId !== profile.profileId)
    .map((candidate) => {
      let score = 0;
      if (candidate.riwayahs.includes(primaryRiwayah)) score += 3;
      if (candidate.styles.includes(primaryStyle)) score += 2;
      if (candidate.country && profile.country && candidate.country === profile.country) {
        score += 2;
      }
      if (candidate.supportsAyahAudio === profile.supportsAyahAudio) score += 1;
      if (candidate.featured) score += 1;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.candidate);
}
