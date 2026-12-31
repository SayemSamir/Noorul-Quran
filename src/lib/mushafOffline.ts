// Batch 604-page Mushaf Offline Download Manager with Pause/Resume, Quota Checks & Progress Tracking

import { useEffect, useState } from 'react';
import {
  deleteOfflineKeysByPrefix,
  getDeviceStorageEstimate,
  listOfflineKeys,
  requestPersistentStorage,
  setOfflineValue,
} from './offlineStore';

export const MUSHAF_TOTAL_PAGES = 604;
const MUSHAF_KEY_PREFIX = 'mushaf:page:';
const BATCH_SIZE = 5;
const MIN_SAFE_HEADROOM_BYTES = 12 * 1024 * 1024; // ~12 MB headroom check before downloading

export type MushafDownloadStatus = 'idle' | 'downloading' | 'paused' | 'completed' | 'error';

export interface MushafOfflineState {
  status: MushafDownloadStatus;
  cachedPages: number;
  totalPages: number;
  failedPages: number[];
  errorMessage: string | null;
  storageWarning: string | null;
  usageBytes: number;
  quotaBytes: number;
}

interface MushafPageAyahPayload {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  page: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
}

let state: MushafOfflineState = {
  status: 'idle',
  cachedPages: 0,
  totalPages: MUSHAF_TOTAL_PAGES,
  failedPages: [],
  errorMessage: null,
  storageWarning: null,
  usageBytes: 0,
  quotaBytes: 0,
};

let activeController: AbortController | null = null;
const listeners = new Set<(s: MushafOfflineState) => void>();

function emit(patch: Partial<MushafOfflineState>) {
  state = { ...state, ...patch };
  for (const fn of listeners) fn(state);
}

export async function refreshMushafOfflineStats(): Promise<MushafOfflineState> {
  const [keys, est] = await Promise.all([
    listOfflineKeys('quran_surahs'),
    getDeviceStorageEstimate(),
  ]);
  const cachedPages = Math.min(
    MUSHAF_TOTAL_PAGES,
    keys.filter((k) => k.startsWith(MUSHAF_KEY_PREFIX)).length
  );
  const nextStatus: MushafDownloadStatus =
    state.status === 'downloading'
      ? 'downloading'
      : cachedPages >= MUSHAF_TOTAL_PAGES
      ? 'completed'
      : state.status === 'paused' && cachedPages > 0
      ? 'paused'
      : 'idle';

  emit({
    status: nextStatus,
    cachedPages,
    usageBytes: est.usageBytes,
    quotaBytes: est.quotaBytes,
  });
  return state;
}

async function fetchAndStoreSingleMushafPage(page: number, signal: AbortSignal): Promise<boolean> {
  const attempt = async () => {
    const res = await fetch(`https://api.alquran.cloud/v1/page/${page}/quran-uthmani`, { signal });
    if (!res.ok) return false;
    const json = (await res.json()) as {
      data?: { ayahs?: MushafPageAyahPayload[] };
    };
    const ayahs = json.data?.ayahs ?? [];
    if (ayahs.length === 0) return false;
    return await setOfflineValue('quran_surahs', `${MUSHAF_KEY_PREFIX}${page}`, ayahs);
  };

  try {
    if (await attempt()) return true;
    if (signal.aborted) return false;
    return await attempt();
  } catch {
    return false;
  }
}

export async function startOrResumeMushafDownload(): Promise<void> {
  if (state.status === 'downloading') return;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    emit({
      status: 'error',
      errorMessage: 'offline',
    });
    return;
  }

  void requestPersistentStorage();

  const est = await getDeviceStorageEstimate();
  const freeBytes = est.quotaBytes > 0 ? Math.max(0, est.quotaBytes - est.usageBytes) : Infinity;
  let storageWarning: string | null = null;
  if (Number.isFinite(freeBytes) && freeBytes < MIN_SAFE_HEADROOM_BYTES) {
    storageWarning = 'low-storage';
  }

  const existingKeys = new Set(
    (await listOfflineKeys('quran_surahs')).filter((k) => k.startsWith(MUSHAF_KEY_PREFIX))
  );

  const todo: number[] = [];
  for (let p = 1; p <= MUSHAF_TOTAL_PAGES; p++) {
    if (!existingKeys.has(`${MUSHAF_KEY_PREFIX}${p}`)) {
      todo.push(p);
    }
  }

  if (todo.length === 0) {
    emit({
      status: 'completed',
      cachedPages: MUSHAF_TOTAL_PAGES,
      failedPages: [],
      errorMessage: null,
      storageWarning,
      usageBytes: est.usageBytes,
      quotaBytes: est.quotaBytes,
    });
    return;
  }

  const ctrl = new AbortController();
  activeController = ctrl;
  const failed: number[] = [];
  let cachedCount = MUSHAF_TOTAL_PAGES - todo.length;

  emit({
    status: 'downloading',
    cachedPages: cachedCount,
    failedPages: [],
    errorMessage: null,
    storageWarning,
    usageBytes: est.usageBytes,
    quotaBytes: est.quotaBytes,
  });

  for (let i = 0; i < todo.length; i += BATCH_SIZE) {
    if (ctrl.signal.aborted) break;
    const chunk = todo.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      chunk.map(async (pageNum) => {
        const ok = await fetchAndStoreSingleMushafPage(pageNum, ctrl.signal);
        return { pageNum, ok };
      })
    );

    if (ctrl.signal.aborted) break;

    for (const r of results) {
      if (r.ok) cachedCount += 1;
      else failed.push(r.pageNum);
    }
    emit({
      cachedPages: Math.min(MUSHAF_TOTAL_PAGES, cachedCount),
      failedPages: [...failed],
    });
  }

  activeController = null;
  const finalEst = await getDeviceStorageEstimate();

  if (ctrl.signal.aborted) {
    emit({
      status: 'paused',
      usageBytes: finalEst.usageBytes,
      quotaBytes: finalEst.quotaBytes,
    });
    return;
  }

  if (cachedCount >= MUSHAF_TOTAL_PAGES && failed.length === 0) {
    emit({
      status: 'completed',
      cachedPages: MUSHAF_TOTAL_PAGES,
      failedPages: [],
      errorMessage: null,
      usageBytes: finalEst.usageBytes,
      quotaBytes: finalEst.quotaBytes,
    });
  } else {
    emit({
      status: failed.length > 0 ? 'paused' : 'idle',
      failedPages: [...failed],
      errorMessage: failed.length > 0 ? 'partial' : null,
      usageBytes: finalEst.usageBytes,
      quotaBytes: finalEst.quotaBytes,
    });
  }
}

export function pauseMushafDownload(): void {
  if (activeController) {
    activeController.abort();
    activeController = null;
    emit({ status: 'paused' });
  }
}

export async function clearMushafOfflineCache(): Promise<void> {
  if (activeController) {
    activeController.abort();
    activeController = null;
  }
  await deleteOfflineKeysByPrefix('quran_surahs', MUSHAF_KEY_PREFIX);
  const est = await getDeviceStorageEstimate();
  emit({
    status: 'idle',
    cachedPages: 0,
    failedPages: [],
    errorMessage: null,
    storageWarning: null,
    usageBytes: est.usageBytes,
    quotaBytes: est.quotaBytes,
  });
}

export function useMushafDownloadState(): MushafOfflineState {
  const [snap, setSnap] = useState<MushafOfflineState>(state);

  useEffect(() => {
    listeners.add(setSnap);
    void refreshMushafOfflineStats();
    return () => {
      listeners.delete(setSnap);
    };
  }, []);

  return snap;
}
