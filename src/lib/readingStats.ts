// Personal Reading Statistics, Streaks, Daily Goals & Custom Reading Plans Engine

import { loadLastReadHistory, loadFolderBookmarks, loadNotes, loadPins, loadMemorizationPlans } from './quranCollections';

const KEY_READING_SESSIONS = 'nq_reading_sessions_v1';
const KEY_DAILY_GOAL_AYAH = 'nq_daily_goal_ayah_v1';
const KEY_CUSTOM_PLANS = 'nq_custom_reading_plans_v1';

export interface ReadingSessionRecord {
  dateKey: string; // YYYY-MM-DD
  ayahsReadCount: number;
  minutesSpent: number;
}

export interface CustomReadingPlan {
  id: string;
  name: string;
  durationDays: number; // 7, 30, 60
  targetAyahsTotal: number;
  completedAyahKeys: string[]; // `${surah}:${ayah}`
  startDate: string; // YYYY-MM-DD
  createdAt: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadReadingSessions(): ReadingSessionRecord[] {
  return readJson<ReadingSessionRecord[]>(KEY_READING_SESSIONS, []);
}

export function recordReadingProgress(ayahCountDelta = 1, minutesDelta = 1): {
  streakDays: number;
  todayReadCount: number;
  goalAyahs: number;
} {
  const sessions = loadReadingSessions();
  const todayKey = getTodayDateKey();
  let found = sessions.find((s) => s.dateKey === todayKey);
  if (!found) {
    found = { dateKey: todayKey, ayahsReadCount: 0, minutesSpent: 0 };
    sessions.push(found);
  }
  found.ayahsReadCount = Math.max(0, found.ayahsReadCount + ayahCountDelta);
  found.minutesSpent = Math.max(0, found.minutesSpent + minutesDelta);

  // Keep last 365 days
  const trimmed = sessions.slice(-365);
  writeJson(KEY_READING_SESSIONS, trimmed);

  const streakDays = computeReadingStreak(trimmed);
  const goalAyahs = loadDailyGoalAyahs();
  return {
    streakDays,
    todayReadCount: found.ayahsReadCount,
    goalAyahs,
  };
}

export function computeReadingStreak(sessions?: ReadingSessionRecord[]): number {
  const list = sessions ?? loadReadingSessions();
  if (list.length === 0) return 0;
  
  const map = new Map<string, number>();
  for (const s of list) {
    map.set(s.dateKey, s.ayahsReadCount);
  }

  let streak = 0;
  const d = new Date();
  // Check today first, if 0 try yesterday as start
  let todayKey = getTodayDateKey(d);
  let todayCount = map.get(todayKey) ?? 0;
  if (todayCount === 0) {
    d.setDate(d.getDate() - 1);
    todayKey = getTodayDateKey(d);
    if ((map.get(todayKey) ?? 0) === 0) {
      return 0;
    }
  }

  while (true) {
    const count = map.get(todayKey) ?? 0;
    if (count > 0) {
      streak++;
      d.setDate(d.getDate() - 1);
      todayKey = getTodayDateKey(d);
    } else {
      break;
    }
  }
  return streak;
}

export function loadDailyGoalAyahs(): number {
  const val = readJson<number>(KEY_DAILY_GOAL_AYAH, 20);
  return Number.isFinite(val) && val > 0 ? val : 20;
}

export function saveDailyGoalAyahs(target: number): void {
  writeJson(KEY_DAILY_GOAL_AYAH, Math.max(5, Math.min(500, target)));
}

export function loadCustomReadingPlans(): CustomReadingPlan[] {
  return readJson<CustomReadingPlan[]>(KEY_CUSTOM_PLANS, [
    {
      id: 'default_30',
      name: '৩০ দিনের কুরআন সমাপ্তি প্ল্যান',
      durationDays: 30,
      targetAyahsTotal: 6236,
      completedAyahKeys: [],
      startDate: getTodayDateKey(),
      createdAt: new Date().toISOString(),
    },
  ]);
}

export function saveCustomReadingPlans(plans: CustomReadingPlan[]): void {
  writeJson(KEY_CUSTOM_PLANS, plans);
}

export function getComprehensiveReadingStats() {
  const sessions = loadReadingSessions();
  const streak = computeReadingStreak(sessions);
  const goal = loadDailyGoalAyahs();
  const todayKey = getTodayDateKey();
  const todayRecord = sessions.find((s) => s.dateKey === todayKey);
  const todayAyahs = todayRecord ? todayRecord.ayahsReadCount : 0;
  const todayMinutes = todayRecord ? todayRecord.minutesSpent : 0;

  const totalAyahsReadLifetime = sessions.reduce((sum, s) => sum + s.ayahsReadCount, 0);
  const totalMinutesLifetime = sessions.reduce((sum, s) => sum + s.minutesSpent, 0);

  const lastReadHistory = loadLastReadHistory();
  const bookmarksCount = loadFolderBookmarks().length;
  const notesCount = loadNotes().length;
  const pinsCount = loadPins().length;
  const memoPlans = loadMemorizationPlans().length;

  const totalQuranAyahs = 6236;
  // Estimate unique read ayahs from history or session records
  const uniqueReadApprox = Math.min(totalQuranAyahs, totalAyahsReadLifetime);
  const completionPercentage = Math.round((uniqueReadApprox / totalQuranAyahs) * 100);

  return {
    streak,
    goal,
    todayAyahs,
    todayMinutes,
    totalAyahsReadLifetime,
    totalMinutesLifetime,
    completionPercentage,
    lastRead: lastReadHistory[0] ?? null,
    bookmarksCount,
    notesCount,
    pinsCount,
    memoPlans,
  };
}
