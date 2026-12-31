import React, { useCallback, useRef, useState } from 'react';
import { Bell, Box, Check, ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { getNotificationSupport } from '../features/islamic-lifestyle/shared/notifications';
import { enableDailyNotificationWithPermission } from '../lib/dailyReminder';
import type { MemorizationPlan } from '../lib/quranCollections';
import { getSurahBnName, toBnDigits } from '../lib/quranMeta';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { SurahSummary, UiLang } from '../types';

const GRID_PAGE_SIZE = 120;

interface MemorizationViewProps {
  uiLang: UiLang;
  surahs: SurahSummary[];
  plans: MemorizationPlan[];
  onCreatePlan: (plan: Omit<MemorizationPlan, 'id' | 'completedAyahKeys' | 'createdAt' | 'updatedAt'>) => void;
  onToggleAyahComplete: (planId: string, ayahKey: string) => void;
  onDeletePlan: (planId: string) => void;
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
  onSyncReminder?: (enabled: boolean, time: string) => void;
}

export function MemorizationView({
  uiLang,
  surahs,
  plans,
  onCreatePlan,
  onToggleAyahComplete,
  onDeletePlan,
  onOpenSurah,
  onSyncReminder,
}: MemorizationViewProps) {
  const bn = uiLang === 'bn';
  const [sheetOpen, setSheetOpen] = useState(false);
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const [gridPageByPlan, setGridPageByPlan] = useState<Record<string, number>>({});

  const [name, setName] = useState('');
  const [startSurah, setStartSurah] = useState(1);
  const [startAyah, setStartAyah] = useState(1);
  const [endSurah, setEndSurah] = useState(1);
  const [endAyah, setEndAyah] = useState(7);
  const [estimatedDays, setEstimatedDays] = useState(7);
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [notificationTime, setNotificationTime] = useState('09:00');
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState(() => getNotificationSupport());

  const sheetPanelRef = useRef<HTMLDivElement | null>(null);
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  useDialogA11y(sheetOpen, sheetPanelRef, closeSheet);

  const startSurahMax = surahs.find((x) => x.number === startSurah)?.numberOfAyahs ?? 286;
  const endSurahMax = surahs.find((x) => x.number === endSurah)?.numberOfAyahs ?? 286;

  const openCreateSheet = () => {
    setName('');
    setStartSurah(1);
    setStartAyah(1);
    setEndSurah(1);
    setEndAyah(7);
    setEstimatedDays(7);
    setNotificationEnabled(false);
    setNotificationTime('09:00');
    setRangeError(null);
    setNotifStatus(getNotificationSupport());
    setSheetOpen(true);
  };

  const getPlanAyahKeys = (plan: MemorizationPlan): string[] => {
    const keys: string[] = [];
    for (let sNum = plan.startSurah; sNum <= plan.endSurah; sNum += 1) {
      const s = surahs.find((x) => x.number === sNum);
      const maxA = s?.numberOfAyahs ?? 7;
      const from = sNum === plan.startSurah ? Math.max(1, plan.startAyah) : 1;
      const to = sNum === plan.endSurah ? Math.min(plan.endAyah, maxA) : maxA;
      for (let a = from; a <= to; a += 1) {
        keys.push(`${sNum}:${a}`);
      }
    }
    return keys;
  };

  const handleCreate = () => {
    const sObj = surahs.find((x) => x.number === startSurah);
    const eObj = surahs.find((x) => x.number === endSurah);
    if (!sObj || !eObj) {
      setRangeError(bn ? 'অনুগ্রহ করে সঠিক সূরা নির্বাচন করুন।' : 'Please select valid Surahs.');
      return;
    }
    if (endSurah < startSurah) {
      setRangeError(
        bn
          ? 'শেষের সূরা শুরুর সূরার আগে হতে পারে না।'
          : 'End Surah cannot be earlier than Start Surah.'
      );
      return;
    }
    if (!Number.isInteger(startAyah) || startAyah < 1 || startAyah > sObj.numberOfAyahs) {
      setRangeError(
        bn
          ? `শুরুর আয়াত ১ থেকে ${toBnDigits(sObj.numberOfAyahs)} এর মধ্যে হতে হবে।`
          : `Start Ayah must be between 1 and ${sObj.numberOfAyahs}.`
      );
      return;
    }
    if (!Number.isInteger(endAyah) || endAyah < 1 || endAyah > eObj.numberOfAyahs) {
      setRangeError(
        bn
          ? `শেষের আয়াত ১ থেকে ${toBnDigits(eObj.numberOfAyahs)} এর মধ্যে হতে হবে।`
          : `End Ayah must be between 1 and ${eObj.numberOfAyahs}.`
      );
      return;
    }
    if (endSurah === startSurah && endAyah < startAyah) {
      setRangeError(
        bn
          ? 'শেষের আয়াত শুরুর আয়াতের আগে হতে পারে না।'
          : 'End Ayah cannot be earlier than Start Ayah.'
      );
      return;
    }

    setRangeError(null);
    const defaultTitle = bn
      ? `প্ল্যান: ${getSurahBnName(startSurah, sObj.englishName)}`
      : `Plan: ${sObj.englishName}`;
    onCreatePlan({
      name: name.trim() || defaultTitle,
      startSurah,
      startAyah,
      endSurah,
      endAyah,
      estimatedDays: Math.max(1, estimatedDays),
      notificationEnabled,
      notificationTime,
    });
    if (notificationEnabled) {
      onSyncReminder?.(true, notificationTime);
      void enableDailyNotificationWithPermission(notificationTime, uiLang).then(() => {
        setNotifStatus(getNotificationSupport());
      });
    }
    setSheetOpen(false);
  };

  return (
    <div className="relative min-h-[65dvh] space-y-5 pb-20">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold font-bengali text-[var(--nq-text)]">
          {bn ? 'মেমোরাইজেশন' : 'Memorization'}
        </h1>
        <button
          type="button"
          onClick={openCreateSheet}
          className="hidden md:inline-flex items-center gap-2 min-h-[42px] px-4 rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{bn ? 'নতুন প্ল্যান' : 'New Plan'}</span>
        </button>
      </div>

      {plans.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center text-center space-y-3">
          <span className="w-20 h-20 rounded-3xl bg-[var(--nq-sand)] flex items-center justify-center text-[var(--nq-brand)]/45">
            <Box className="w-10 h-10" />
          </span>
          <p className="text-base font-bold font-bengali text-[var(--nq-brand)]">
            {bn ? 'আপনার মেমোরাইজেশন প্ল্যান নেই' : 'No memorization plans yet'}
          </p>
          <p className="text-xs font-bengali text-[var(--nq-muted)] max-w-xs">
            {bn
              ? 'নিচের + বাটনে ট্যাপ করে আপনার হিফজ বা মুখস্থ করার প্ল্যান তৈরি করুন।'
              : 'Tap the + button below to start a custom memorization plan.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {plans.map((plan) => {
            const keys = getPlanAyahKeys(plan);
            const completed = keys.filter((k) => plan.completedAyahKeys.includes(k)).length;
            const pct = keys.length > 0 ? Math.round((completed / keys.length) * 100) : 0;
            const expanded = expandedPlanId === plan.id;
            const sTarget = surahs.find((x) => x.number === plan.startSurah);

            return (
              <div
                key={plan.id}
                className="rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedPlanId(expanded ? null : plan.id)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <h3 className="text-base font-bold font-bengali text-[var(--nq-text)] truncate">
                      {plan.name}
                    </h3>
                    <p className="text-xs font-bengali text-[var(--nq-muted)] mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>
                        {bn
                          ? `${getSurahBnName(plan.startSurah)} ${toBnDigits(plan.startAyah)} — ${getSurahBnName(plan.endSurah)} ${toBnDigits(plan.endAyah)} · ${toBnDigits(plan.estimatedDays)} দিন`
                          : `Surah ${plan.startSurah}:${plan.startAyah} — ${plan.endSurah}:${plan.endAyah} · ${plan.estimatedDays} days`}
                      </span>
                      {plan.notificationEnabled && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--nq-sand)] text-[11px] font-bold text-[var(--nq-brand)]">
                          <Bell className="w-3 h-3" />
                          <span>{bn ? toBnDigits(plan.notificationTime) : plan.notificationTime}</span>
                        </span>
                      )}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePlan(plan.id)}
                    aria-label={bn ? 'প্ল্যান মুছুন' : 'Delete plan'}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--nq-muted)] hover:text-red-600 hover:bg-red-500/10 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bengali">
                    <span className="text-[var(--nq-text-secondary)]">
                      {bn
                        ? `${toBnDigits(completed)} / ${toBnDigits(keys.length)} আয়াত সম্পন্ন`
                        : `${completed} / ${keys.length} ayahs completed`}
                    </span>
                    <span className="font-bold text-[var(--nq-brand)] tabular-nums">
                      {bn ? `${toBnDigits(pct)}%` : `${pct}%`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--nq-sand)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--nq-brand)] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setExpandedPlanId(expanded ? null : plan.id)}
                    className="text-xs font-bold font-bengali text-[var(--nq-brand)] hover:underline cursor-pointer"
                  >
                    {expanded
                      ? bn
                        ? 'আয়াত তালিকা লুকান'
                        : 'Hide Ayahs'
                      : bn
                        ? 'আয়াত চিহ্নিত করুন'
                        : 'Track Ayahs'}
                  </button>
                  {sTarget && (
                    <button
                      type="button"
                      onClick={() => onOpenSurah(sTarget, plan.startAyah)}
                      className="inline-flex items-center gap-1 text-xs font-bold font-bengali text-[var(--nq-text-secondary)] hover:text-[var(--nq-brand)] cursor-pointer"
                    >
                      <span>{bn ? 'পড়া শুরু করুন' : 'Open Reader'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {expanded && (() => {
                  const totalPages = Math.max(1, Math.ceil(keys.length / GRID_PAGE_SIZE));
                  const curPage = Math.min(totalPages - 1, gridPageByPlan[plan.id] ?? 0);
                  const slice = keys.slice(curPage * GRID_PAGE_SIZE, (curPage + 1) * GRID_PAGE_SIZE);
                  return (
                    <div className="pt-2 border-t border-[var(--nq-border)] space-y-2.5">
                      <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5 max-h-52 overflow-y-auto">
                        {slice.map((key) => {
                          const done = plan.completedAyahKeys.includes(key);
                          const [s, a] = key.split(':');
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => onToggleAyahComplete(plan.id, key)}
                              aria-pressed={done}
                              className={`min-h-[36px] rounded-xl text-[11px] font-bold tabular-nums font-bengali flex items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                                done
                                  ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                                  : 'bg-[var(--nq-sand)] text-[var(--nq-text-secondary)] hover:bg-[var(--nq-sand-strong)]'
                              }`}
                            >
                              {done && <Check className="w-3 h-3" />}
                              <span>{bn ? `${toBnDigits(s)}:${toBnDigits(a)}` : key}</span>
                            </button>
                          );
                        })}
                      </div>
                      {totalPages > 1 && (
                        <div className="flex items-center justify-between gap-2 text-xs font-bengali">
                          <button
                            type="button"
                            disabled={curPage === 0}
                            onClick={() =>
                              setGridPageByPlan((prev) => ({
                                ...prev,
                                [plan.id]: Math.max(0, curPage - 1),
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--nq-sand)] disabled:opacity-40 cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>{bn ? 'পূর্ববর্তী' : 'Prev'}</span>
                          </button>
                          <span className="tabular-nums text-[var(--nq-muted)]">
                            {bn
                              ? `পৃষ্ঠা ${toBnDigits(curPage + 1)} / ${toBnDigits(totalPages)}`
                              : `Page ${curPage + 1} / ${totalPages}`}
                          </span>
                          <button
                            type="button"
                            disabled={curPage >= totalPages - 1}
                            onClick={() =>
                              setGridPageByPlan((prev) => ({
                                ...prev,
                                [plan.id]: Math.min(totalPages - 1, curPage + 1),
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--nq-sand)] disabled:opacity-40 cursor-pointer"
                          >
                            <span>{bn ? 'পরবর্তী' : 'Next'}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      )}

      {/* Floating rounded-square brown + FAB matching reference screenshot */}
      <button
        type="button"
        onClick={openCreateSheet}
        aria-label={bn ? 'নতুন মেমোরাইজেশন প্ল্যান' : 'Create memorization plan'}
        className="md:hidden fixed right-5 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 w-14 h-14 rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer"
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Memorization Planner Bottom Sheet */}
      {sheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'মেমোরাইজেশন প্ল্যানার' : 'Memorization Planner'}
          className="fixed inset-0 z-[75] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0 bg-black/45 cursor-pointer"
          />
          <div
            ref={sheetPanelRef}
            className="nq-sheet-up relative z-10 w-full md:max-w-lg rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col"
          >
            <div className="px-5 py-4 bg-[var(--nq-sand)]/85 border-b border-[var(--nq-border)] flex items-center justify-between">
              <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
                {bn ? 'মেমোরাইজেশন প্ল্যানার' : 'Memorization Planner'}
              </h3>
              <button
                type="button"
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setSheetOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand-strong)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 font-bengali">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--nq-text-secondary)]">
                  {bn ? 'প্ল্যানের নাম' : 'Plan Name'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={bn ? 'যেমন: সূরা আল-মুলক মুখস্থ' : 'e.g. Memorize Surah Al-Mulk'}
                  className="w-full h-11 px-4 rounded-2xl bg-[var(--nq-sand)] border border-transparent focus:border-[var(--nq-brand)] text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-[1fr_84px] gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--nq-text-secondary)]">
                    {bn ? 'শুরুর সূরা' : 'Start Surah'}
                  </label>
                  <select
                    value={startSurah}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      const maxA = surahs.find((x) => x.number === v)?.numberOfAyahs ?? 7;
                      setStartSurah(v);
                      setStartAyah(1);
                      if (endSurah < v) {
                        setEndSurah(v);
                        setEndAyah(maxA);
                      }
                    }}
                    className="w-full h-11 px-3 rounded-2xl bg-[var(--nq-sand)] text-sm outline-none"
                  >
                    {surahs.map((s) => (
                      <option key={s.number} value={s.number}>
                        {bn ? `${toBnDigits(s.number)}. ${getSurahBnName(s.number)}` : `${s.number}. ${s.englishName}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--nq-text-secondary)]">
                    {bn ? 'আয়াত' : 'Ayah'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={startSurahMax}
                    value={startAyah}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      setStartAyah(raw);
                      setRangeError(null);
                    }}
                    className="w-full h-11 px-2 rounded-2xl bg-[var(--nq-sand)] text-sm text-center outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-[1fr_84px] gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--nq-text-secondary)]">
                    {bn ? 'শেষের সূরা' : 'End Surah'}
                  </label>
                  <select
                    value={endSurah}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setEndSurah(v);
                      setRangeError(null);
                      const maxA = surahs.find((x) => x.number === v)?.numberOfAyahs ?? 7;
                      setEndAyah(maxA);
                    }}
                    className="w-full h-11 px-3 rounded-2xl bg-[var(--nq-sand)] text-sm outline-none"
                  >
                    {surahs
                      .filter((s) => s.number >= startSurah)
                      .map((s) => (
                        <option key={s.number} value={s.number}>
                          {bn ? `${toBnDigits(s.number)}. ${getSurahBnName(s.number)}` : `${s.number}. ${s.englishName}`}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--nq-text-secondary)]">
                    {bn ? 'আয়াত' : 'Ayah'}
                  </label>
                  <input
                    type="number"
                    min={endSurah === startSurah ? Math.max(1, startAyah || 1) : 1}
                    max={endSurahMax}
                    value={endAyah}
                    onChange={(e) => {
                      setEndAyah(Number(e.target.value));
                      setRangeError(null);
                    }}
                    className="w-full h-11 px-2 rounded-2xl bg-[var(--nq-sand)] text-sm text-center outline-none"
                  />
                </div>
              </div>

              {rangeError && (
                <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300 bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2">
                  {rangeError}
                </p>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--nq-text-secondary)]">
                  {bn ? 'আনুমানিক দিন' : 'Estimated Days'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  value={estimatedDays}
                  onChange={(e) => setEstimatedDays(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-11 px-4 rounded-2xl bg-[var(--nq-sand)] text-sm outline-none"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--nq-sand)]/70 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5 text-sm font-semibold">
                  <Bell className="w-4 h-4 text-[var(--nq-brand)]" />
                  <span>{bn ? 'দৈনিক রিমাইন্ডার' : 'Daily Reminder'}</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notificationEnabled}
                  onClick={() => setNotificationEnabled((v) => !v)}
                  className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center cursor-pointer ${
                    notificationEnabled ? 'bg-[var(--nq-brand)] justify-end' : 'bg-[var(--nq-border)] justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </button>
              </div>

              {notificationEnabled && (
                <div className="space-y-2 px-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--nq-text-secondary)]">
                      {bn ? 'রিমাইন্ডার সময়' : 'Reminder Time'}
                    </span>
                    <input
                      type="time"
                      value={notificationTime}
                      onChange={(e) => setNotificationTime(e.target.value)}
                      className="h-9 px-3 rounded-xl bg-[var(--nq-sand)] text-sm outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-[var(--nq-muted)]">
                    {!notifStatus.web && !notifStatus.capacitor
                      ? bn
                        ? 'ইন-অ্যাপ রিমাইন্ডার ফলব্যাক সক্রিয় (ব্রাউজার নোটিফিকেশন সমর্থিত নয়)'
                        : 'In-app reminder fallback (Notifications unsupported)'
                      : notifStatus.permission === 'denied'
                        ? bn
                          ? 'নোটিফিকেশন অনুমতি ব্লক করা — ইন-অ্যাপ ফলব্যাক ব্যবহৃত হবে'
                          : 'Permission Blocked — In-app fallback'
                        : notifStatus.permission === 'granted'
                          ? bn
                            ? 'নোটিফিকেশন অনুমতি অনুমোদিত'
                            : 'Permission Granted'
                          : bn
                            ? 'সেভ করার সময় অনুমতি চাওয়া হবে'
                            : 'Permission will be requested on save'}
                  </p>
                </div>
              )}
            </div>

            <div className="shrink-0 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-[var(--nq-border)] grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="min-h-[46px] rounded-2xl bg-[var(--nq-sand)] text-[var(--nq-text)] text-sm font-bold font-bengali cursor-pointer"
              >
                {bn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="min-h-[46px] rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali cursor-pointer shadow-sm"
              >
                {bn ? 'নতুন তৈরি করুন' : 'Create Plan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
