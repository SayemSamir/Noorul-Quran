import type { AyahRepeatRange } from '../types';

export const ALLOWED_AB_LOOPS = [3, 5, 10, 0] as const;

export function createAyahRepeatRange(
  surahNumber: number,
  startAyah: number,
  endAyah: number,
  maxLoops: number,
  totalAyahsInSurah: number
): AyahRepeatRange | null {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) return null;
  const maxAyah = Math.max(1, totalAyahsInSurah || 286);
  const clampedStart = Math.min(maxAyah, Math.max(1, Math.trunc(startAyah) || 1));
  const clampedEnd = Math.min(maxAyah, Math.max(clampedStart, Math.trunc(endAyah) || clampedStart));
  const safeMaxLoops = Number.isInteger(maxLoops) && maxLoops >= 0 ? maxLoops : 3;

  return {
    surahNumber,
    startAyah: clampedStart,
    endAyah: clampedEnd,
    maxLoops: safeMaxLoops,
    completedLoops: 0,
  };
}

export type AyahLoopTransition =
  | { action: 'normal' }
  | { action: 'playAyah'; targetAyah: number; nextRange: AyahRepeatRange }
  | { action: 'stop'; nextRange: null };

export function resolveAyahLoopOnEnded(
  range: AyahRepeatRange | null,
  playingSurahNumber: number | null | undefined,
  activeAyahNumber: number | null
): AyahLoopTransition {
  if (!range || playingSurahNumber !== range.surahNumber || activeAyahNumber == null) {
    return { action: 'normal' };
  }

  if (activeAyahNumber < range.startAyah) {
    return {
      action: 'playAyah',
      targetAyah: range.startAyah,
      nextRange: range,
    };
  }

  if (activeAyahNumber < range.endAyah) {
    return {
      action: 'playAyah',
      targetAyah: activeAyahNumber + 1,
      nextRange: range,
    };
  }

  // Reached or passed endAyah — count one completed loop
  const nextCompleted = range.completedLoops + 1;
  if (range.maxLoops === 0 || nextCompleted < range.maxLoops) {
    return {
      action: 'playAyah',
      targetAyah: range.startAyah,
      nextRange: { ...range, completedLoops: nextCompleted },
    };
  }

  return {
    action: 'stop',
    nextRange: null,
  };
}
