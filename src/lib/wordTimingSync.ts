import type { Reciter, VerseTimingSegment, WordTimingSegment } from '../types';

const VERIFIED_AYAH_RECITATION_IDS = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

/**
 * Normalizes Quran.com audio paths across protocol-relative (//mirrors...),
 * full HTTPS URLs, and relative verses.quran.com paths.
 */
export function normalizeQuranComAudioUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed.replace(/^http:\/\//i, 'https://');
  return `https://verses.quran.com/${trimmed.replace(/^\/+/, '')}`;
}

/**
 * Returns the verified Quran.com /recitations/{id} ID whose audio files and
 * word-level segments match 1:1, or null if unavailable for this reciter.
 */
export function getVerifiedAyahRecitationId(reciter: Reciter): number | null {
  if (typeof reciter.ayahRecitationId === 'number' && VERIFIED_AYAH_RECITATION_IDS.has(reciter.ayahRecitationId)) {
    return reciter.ayahRecitationId;
  }
  if (
    reciter.source === 'qurancom' &&
    typeof reciter.quranComId === 'number' &&
    VERIFIED_AYAH_RECITATION_IDS.has(reciter.quranComId)
  ) {
    return reciter.quranComId;
  }
  return null;
}

/**
 * Returns true if the reciter has verified matching word-level timestamps in the given mode.
 */
export function hasReciterWordSyncForMode(reciter: Reciter, mode: 'ayah' | 'surah'): boolean {
  if (mode === 'surah') {
    return reciter.source === 'qurancom' && typeof reciter.quranComId === 'number' && reciter.quranComId > 0;
  }
  return getVerifiedAyahRecitationId(reciter) !== null;
}

/**
 * Strictly validates that parsed word segments represent genuine, non-degenerate,
 * monotonic audio timestamps (rejecting corrupted 0ms / identical-timestamp tuples).
 */
export function validateWordSegments(segments: WordTimingSegment[]): boolean {
  if (!Array.isArray(segments) || segments.length === 0) return false;

  let minStart = Number.POSITIVE_INFINITY;
  let maxEnd = 0;
  let positiveSpanCount = 0;
  const uniqueWindows = new Set<string>();
  let monotonicErrors = 0;
  let prevStart = -1;

  for (const seg of segments) {
    if (
      !Number.isFinite(seg.startWord) ||
      !Number.isFinite(seg.endWord) ||
      !Number.isFinite(seg.startMs) ||
      !Number.isFinite(seg.endMs)
    ) {
      return false;
    }
    if (seg.startWord < 1 || seg.endWord < seg.startWord || seg.startMs < 0) {
      return false;
    }
    const span = seg.endMs - seg.startMs;
    if (span < 15) continue;
    positiveSpanCount += 1;
    if (seg.startMs < minStart) minStart = seg.startMs;
    if (seg.endMs > maxEnd) maxEnd = seg.endMs;
    uniqueWindows.add(`${Math.round(seg.startMs)}:${Math.round(seg.endMs)}`);
    if (prevStart >= 0 && seg.startMs + 60 < prevStart) {
      monotonicErrors += 1;
    }
    prevStart = seg.startMs;
  }

  if (positiveSpanCount === 0) return false;
  if (maxEnd - minStart < 120) return false;
  if (positiveSpanCount >= 3 && uniqueWindows.size < 2) return false;
  if (monotonicErrors > 0) return false;
  return true;
}

function finalizeSegments(rawParsed: WordTimingSegment[]): WordTimingSegment[] {
  if (rawParsed.length === 0) return [];
  const sorted = [...rawParsed].sort((a, b) =>
    a.startMs !== b.startMs ? a.startMs - b.startMs : a.startWord - b.startWord
  );
  return validateWordSegments(sorted) ? sorted : [];
}

/**
 * Parses chapter_recitations/{id}/{surah}?segments=true word segments:
 * Expected shape per tuple: [wordPos1Based, startMs, endMs]
 * Filters out corrupted short tuples (e.g. [1], [2]) cleanly.
 */
export function parseChapterWordSegments(rawSegments: unknown): WordTimingSegment[] {
  if (!Array.isArray(rawSegments) || rawSegments.length === 0) return [];
  const out: WordTimingSegment[] = [];
  for (const item of rawSegments) {
    if (!Array.isArray(item) || item.length < 3) continue;
    const pos = Number(item[0]);
    const startMs = Number(item[1]);
    const endMs = Number(item[2]);
    if (
      !Number.isFinite(pos) ||
      !Number.isFinite(startMs) ||
      !Number.isFinite(endMs) ||
      pos < 1 ||
      startMs < 0 ||
      endMs - startMs < 15
    ) {
      continue;
    }
    const wordPos = Math.floor(pos);
    out.push({
      startWord: wordPos,
      endWord: wordPos,
      startMs,
      endMs,
    });
  }
  return finalizeSegments(out);
}

/**
 * Parses recitations/{id}/by_chapter/{surah}?fields=segments word segments:
 * Expected shape: [wordIdx0Based, endWordPos1Based, startMs, endMs] (sometimes stringified)
 * Example: ["0","1","380","730"], ["1","4","740","3082"] -> words 1..1 and 2..4
 */
export function parseAyahWordSegments(rawSegments: unknown): WordTimingSegment[] {
  if (!Array.isArray(rawSegments) || rawSegments.length === 0) return [];
  const out: WordTimingSegment[] = [];
  for (const item of rawSegments) {
    if (!Array.isArray(item) || item.length < 3) continue;
    if (item.length >= 4) {
      const idx0 = Number(item[0]);
      const end1 = Number(item[1]);
      const startMs = Number(item[2]);
      const endMs = Number(item[3]);
      if (
        !Number.isFinite(idx0) ||
        !Number.isFinite(end1) ||
        !Number.isFinite(startMs) ||
        !Number.isFinite(endMs) ||
        idx0 < 0 ||
        end1 < 1 ||
        startMs < 0 ||
        endMs - startMs < 15
      ) {
        continue;
      }
      const startWord = Math.floor(idx0) + 1;
      const endWord = Math.max(startWord, Math.floor(end1));
      out.push({ startWord, endWord, startMs, endMs });
    } else {
      const pos = Number(item[0]);
      const startMs = Number(item[1]);
      const endMs = Number(item[2]);
      if (
        !Number.isFinite(pos) ||
        !Number.isFinite(startMs) ||
        !Number.isFinite(endMs) ||
        pos < 1 ||
        startMs < 0 ||
        endMs - startMs < 15
      ) {
        continue;
      }
      const wp = Math.floor(pos);
      out.push({ startWord: wp, endWord: wp, startMs, endMs });
    }
  }
  return finalizeSegments(out);
}

/**
 * O(log N) binary search for the active VerseTimingSegment at `ms` in Full-Surah mode.
 * Also handles cases where the first word segment of the next verse starts slightly earlier
 * than the verse's nominal `timestampFrom`.
 */
export function findVerseSegmentAtMs(
  timestamps: VerseTimingSegment[],
  ms: number
): VerseTimingSegment | null {
  if (!Array.isArray(timestamps) || timestamps.length === 0 || !Number.isFinite(ms) || ms < 0) {
    return null;
  }

  let lo = 0;
  let hi = timestamps.length - 1;
  let candidateIdx = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const seg = timestamps[mid];
    if (ms >= seg.timestampFrom) {
      candidateIdx = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (candidateIdx >= 0) {
    const cur = timestamps[candidateIdx];
    if (ms < cur.timestampTo) {
      return cur;
    }
    // Check if next verse's word timing already began just before nominal timestampFrom
    const next = timestamps[candidateIdx + 1];
    if (next?.wordSegments?.length && ms >= next.wordSegments[0].startMs && ms < next.timestampTo) {
      return next;
    }
    // Within exact end boundary of last verse
    if (candidateIdx === timestamps.length - 1 && ms <= cur.timestampTo + 150) {
      return cur;
    }
  }

  // Fallback check if playback is slightly before first nominal timestampFrom
  const first = timestamps[0];
  if (first?.wordSegments?.length && ms >= first.wordSegments[0].startMs && ms < first.timestampTo) {
    return first;
  }

  return null;
}

/**
 * O(log N) binary search for the active word range `{ startWord, endWord }` at `ms`.
 */
export function findWordRangeAtMs(
  segments: WordTimingSegment[] | undefined,
  ms: number
): { startWord: number; endWord: number } | null {
  if (!segments || segments.length === 0 || !Number.isFinite(ms) || ms < 0) return null;

  let lo = 0;
  let hi = segments.length - 1;
  let candidate = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (segments[mid].startMs <= ms) {
      candidate = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (candidate < 0) return null;
  const seg = segments[candidate];
  if (ms >= seg.startMs && ms <= seg.endMs) {
    return { startWord: seg.startWord, endWord: seg.endWord };
  }

  return null;
}
