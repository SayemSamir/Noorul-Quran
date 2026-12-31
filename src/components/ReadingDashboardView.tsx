import React, { useState, useCallback, useRef } from 'react';
import { Award, BookOpen, Calendar, Check, Flame, Plus, Target, Trash2, X, Zap } from 'lucide-react';
import {
  getComprehensiveReadingStats,
  loadCustomReadingPlans,
  loadDailyGoalAyahs,
  saveCustomReadingPlans,
  saveDailyGoalAyahs,
  type CustomReadingPlan,
} from '../lib/readingStats';
import { toBnDigits, getSurahBnName } from '../lib/quranMeta';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { SurahSummary, UiLang } from '../types';

interface ReadingDashboardViewProps {
  uiLang: UiLang;
  surahs: SurahSummary[];
  onOpenSurah: (surah: SurahSummary, ayahNumber?: number) => void;
  onBack: () => void;
}

export function ReadingDashboardView({
  uiLang,
  surahs,
  onOpenSurah,
  onBack,
}: ReadingDashboardViewProps) {
  const bn = uiLang === 'bn';
  const [stats, setStats] = useState(() => getComprehensiveReadingStats());
  const [goalInput, setGoalInput] = useState(() => String(stats.goal));
  const [plans, setPlans] = useState<CustomReadingPlan[]>(() => loadCustomReadingPlans());
  const [newPlanModalOpen, setNewPlanModalOpen] = useState(false);
  const [planName, setPlanName] = useState(bn ? '৩০ দিনের কুরআন কোর্স' : '30-Day Quran Plan');
  const [planDuration, setPlanDuration] = useState<number>(30);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeModal = useCallback(() => setNewPlanModalOpen(false), []);
  useDialogA11y(newPlanModalOpen, modalRef, closeModal);

  const handleSaveGoal = (val: number) => {
    saveDailyGoalAyahs(val);
    setGoalInput(String(val));
    setStats(getComprehensiveReadingStats());
  };

  const handleCreatePlan = () => {
    if (!planName.trim()) return;
    const newPlan: CustomReadingPlan = {
      id: `plan_${Date.now()}`,
      name: planName.trim(),
      durationDays: planDuration,
      targetAyahsTotal: 6236,
      completedAyahKeys: [],
      startDate: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
    };
    const updated = [newPlan, ...plans];
    saveCustomReadingPlans(updated);
    setPlans(updated);
    setNewPlanModalOpen(false);
  };

  const handleDeletePlan = (id: string) => {
    const updated = plans.filter((p) => p.id !== id);
    saveCustomReadingPlans(updated);
    setPlans(updated);
  };

  const goalProgressPct = Math.min(
    100,
    Math.round((stats.todayAyahs / Math.max(1, stats.goal)) * 100)
  );

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-6 font-bengali">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--nq-text)]">
            {bn ? 'পড়ার প্রোগ্রেস ও ড্যাশবোর্ড' : 'Reading Progress & Dashboard'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--nq-muted)] mt-0.5">
            {bn
              ? 'আপনার ধারাবাহিকতা, দৈনিক লক্ষ্য এবং ব্যক্তিগত পড়ার পরিকল্পনা। යු'
              : 'Track your streak, daily goals, and personal study plans.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-xs font-bold text-[var(--nq-text)] cursor-pointer transition"
        >
          {bn ? 'ফিরে যান' : 'Back'}
        </button>
      </div>

      {/* Continue Reading Banner */}
      {stats.lastRead && (
        <div className="rounded-3xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] p-5 sm:p-6 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold tracking-wide text-[var(--nq-gold-soft,#f0d99a)]">
              <Zap className="w-3.5 h-3.5" />
              <span>{bn ? 'সর্বশেষ পঠিত (Continue Reading)' : 'Continue Reading'}</span>
            </span>
            <h2 className="text-lg sm:text-xl font-bold truncate">
              {bn
                ? `${getSurahBnName(stats.lastRead.surahNumber, stats.lastRead.surahName)} · আয়াত ${toBnDigits(stats.lastRead.ayahNumber)}`
                : `${stats.lastRead.surahName} · Ayah ${stats.lastRead.ayahNumber}`}
            </h2>
            <p className="text-xs opacity-80 truncate">
              {bn
                ? `পড়ার সময়: ${new Date(stats.lastRead.visitedAt).toLocaleDateString('bn-BD', { hour: '2-digit', minute: '2-digit' })}`
                : `Last read: ${new Date(stats.lastRead.visitedAt).toLocaleString()}`}
            </p>
          </div>
          {(() => {
            const matchSurah = surahs.find((s) => s.number === stats.lastRead?.surahNumber);
            if (!matchSurah) return null;
            return (
              <button
                type="button"
                onClick={() => onOpenSurah(matchSurah, stats.lastRead?.ayahNumber)}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#031F19] hover:bg-[#083528] text-[#f0d99a] text-sm font-bold shadow-md cursor-pointer transition shrink-0"
              >
                {bn ? 'এক ট্যাপে চালিয়ে যান' : 'Resume Reading'}
              </button>
            );
          })()}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-4 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-[var(--nq-brand)]">
            <span className="text-xs font-semibold">{bn ? 'ধারাবাহিকতা (Streak)' : 'Reading Streak'}</span>
            <Flame className="w-4 h-4 text-amber-600 fill-amber-500" />
          </div>
          <p className="text-2xl font-bold tabular-nums text-[var(--nq-text)]">
            {bn ? toBnDigits(stats.streak) : stats.streak} <span className="text-xs font-normal text-[var(--nq-muted)]">{bn ? 'দিন' : 'days'}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-4 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-[var(--nq-brand)]">
            <span className="text-xs font-semibold">{bn ? 'আজকের পঠিত' : 'Read Today'}</span>
            <BookOpen className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold tabular-nums text-[var(--nq-text)]">
            {bn ? toBnDigits(stats.todayAyahs) : stats.todayAyahs} <span className="text-xs font-normal text-[var(--nq-muted)]">{bn ? 'আয়াত' : 'ayahs'}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-4 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-[var(--nq-brand)]">
            <span className="text-xs font-semibold">{bn ? 'সর্বমোট সমাপ্তি' : 'Completion'}</span>
            <Award className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold tabular-nums text-[var(--nq-text)]">
            {bn ? toBnDigits(stats.completionPercentage) : stats.completionPercentage}%
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-4 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-[var(--nq-brand)]">
            <span className="text-xs font-semibold">{bn ? 'মোট সময়' : 'Total Time'}</span>
            <Calendar className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold tabular-nums text-[var(--nq-text)]">
            {bn ? toBnDigits(stats.totalMinutesLifetime) : stats.totalMinutesLifetime} <span className="text-xs font-normal text-[var(--nq-muted)]">{bn ? 'মিঃ' : 'mins'}</span>
          </p>
        </div>
      </div>

      {/* Daily Quran Goal Section */}
      <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-[var(--nq-sand)] text-[var(--nq-brand)] flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[var(--nq-text)]">
                {bn ? 'দৈনিক পড়ার লক্ষ্য (Daily Quran Goal)' : 'Daily Quran Goal'}
              </h3>
              <p className="text-xs text-[var(--nq-muted)]">
                {bn
                  ? `আজকের লক্ষ্য: ${toBnDigits(stats.todayAyahs)} / ${toBnDigits(stats.goal)} আয়াত সম্পন্ন`
                  : `Today's target: ${stats.todayAyahs} / ${stats.goal} ayahs completed`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={stats.goal}
              onChange={(e) => handleSaveGoal(Number(e.target.value))}
              className="h-10 px-3 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-xs font-bold text-[var(--nq-text)] outline-none cursor-pointer"
            >
              <option value={10}>{bn ? '১০ আয়াত' : '10 Ayahs'}</option>
              <option value={20}>{bn ? '২০ আয়াত' : '20 Ayahs'}</option>
              <option value={50}>{bn ? '৫০ আয়াত' : '50 Ayahs'}</option>
              <option value={100}>{bn ? '১০০ আয়াত' : '100 Ayahs'}</option>
            </select>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[var(--nq-muted)]">{bn ? 'আজকের প্রোগ্রেস' : 'Today Progress'}</span>
            <span className="text-[var(--nq-brand)] tabular-nums">{bn ? toBnDigits(goalProgressPct) : goalProgressPct}%</span>
          </div>
          <div className="h-3 rounded-full bg-[var(--nq-sand)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--nq-brand)] transition-all duration-500"
              style={{ width: `${goalProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Custom Reading Plans & Collections Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Custom Reading Plans */}
        <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--nq-text)]">
                {bn ? 'পড়ার পরিকল্পনা (Reading Plans)' : 'Custom Reading Plans'}
              </h3>
              <button
                type="button"
                onClick={() => setNewPlanModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{bn ? 'নতুন প্ল্যান' : 'New Plan'}</span>
              </button>
            </div>
            {plans.length === 0 ? (
              <p className="text-xs text-[var(--nq-muted)] py-4 text-center">
                {bn ? 'কোনো কাস্টম প্ল্যান নেই।' : 'No custom plans yet.'}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto">
                {plans.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-[var(--nq-sand)]/60 border border-[var(--nq-border)] flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--nq-text)]">{p.name}</p>
                      <p className="text-[11px] text-[var(--nq-muted)] mt-0.5">
                        {bn ? `${toBnDigits(p.durationDays)} দিনের টার্গেট` : `${p.durationDays}-day target`} · শুরু: {p.startDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(p.id)}
                      aria-label="Delete plan"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--nq-muted)] hover:text-red-600 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="text-[11px] text-[var(--nq-muted)] pt-2 border-t border-[var(--nq-border)]">
            {bn ? '৭, ৩০ বা ৬০ দিনের কাস্টম লক্ষ্য তৈরি করে কুরআন অধ্যয়ন সুশৃঙ্খল করুন।' : 'Organize your study with 7, 30, or 60-day custom goals.'}
          </p>
        </div>

        {/* Organized Collections & Notes Summary */}
        <div className="rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-base font-bold text-[var(--nq-text)]">
              {bn ? 'বুকমার্ক ও নোটস সারসংক্ষেপ' : 'Collections & Notes Summary'}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[var(--nq-sand)]/60 border border-[var(--nq-border)] space-y-1">
                <p className="text-xs text-[var(--nq-muted)]">{bn ? 'বুকমার্কস' : 'Bookmarks'}</p>
                <p className="text-lg font-bold text-[var(--nq-text)] tabular-nums">
                  {bn ? toBnDigits(stats.bookmarksCount) : stats.bookmarksCount}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--nq-sand)]/60 border border-[var(--nq-border)] space-y-1">
                <p className="text-xs text-[var(--nq-muted)]">{bn ? 'ব্যক্তিগত নোট' : 'Notes'}</p>
                <p className="text-lg font-bold text-[var(--nq-text)] tabular-nums">
                  {bn ? toBnDigits(stats.notesCount) : stats.notesCount}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--nq-sand)]/60 border border-[var(--nq-border)] space-y-1">
                <p className="text-xs text-[var(--nq-muted)]">{bn ? 'পিন করা আয়াত' : 'Pinned Ayahs'}</p>
                <p className="text-lg font-bold text-[var(--nq-text)] tabular-nums">
                  {bn ? toBnDigits(stats.pinsCount) : stats.pinsCount}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--nq-sand)]/60 border border-[var(--nq-border)] space-y-1">
                <p className="text-xs text-[var(--nq-muted)]">{bn ? 'হিফয প্ল্যান' : 'Memo Plans'}</p>
                <p className="text-lg font-bold text-[var(--nq-text)] tabular-nums">
                  {bn ? toBnDigits(stats.memoPlans) : stats.memoPlans}
                </p>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-[var(--nq-muted)] pt-2 border-t border-[var(--nq-border)]">
            {bn ? 'সকল নোট ও বুকমার্ক স্বয়ংক্রিয়ভাবে আপনার ব্রাউজারে সুরক্ষিত থাকে।' : 'All notes and bookmarks are securely stored locally on your device.'}
          </p>
        </div>
      </div>

      {/* New Custom Plan Modal */}
      {newPlanModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'নতুন পড়ার পরিকল্পনা' : 'New Reading Plan'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
        >
          <div
            ref={modalRef}
            className="w-full max-w-md rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] p-6 space-y-4 shadow-2xl font-bengali"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--nq-brand)]">
                {bn ? 'নতুন পড়ার পরিকল্পনা তৈরি করুন' : 'Create Custom Reading Plan'}
              </h3>
              <button
                type="button"
                onClick={() => setNewPlanModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--nq-text-secondary)]">
                {bn ? 'পরিকল্পনার নাম' : 'Plan Name'}
              </label>
              <input
                type="text"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full h-11 px-4 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm outline-none focus:border-[var(--nq-brand)]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--nq-text-secondary)]">
                {bn ? 'মেয়াদ (দিন)' : 'Duration (Days)'}
              </label>
              <select
                value={planDuration}
                onChange={(e) => setPlanDuration(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm font-medium outline-none cursor-pointer"
              >
                <option value={7}>{bn ? '৭ দিন (ফাস্ট স্টাডি)' : '7 Days'}</option>
                <option value={30}>{bn ? '৩০ দিন (মাসিক লক্ষ্য)' : '30 Days'}</option>
                <option value={60}>{bn ? '৬০ দিন (ধীর লয়)' : '60 Days'}</option>
                <option value={90}>{bn ? '৯০ দিন (আরামদায়ক)' : '90 Days'}</option>
              </select>
            </div>
            <div className="pt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setNewPlanModalOpen(false)}
                className="min-h-[46px] rounded-2xl bg-[var(--nq-sand)] text-[var(--nq-text)] text-sm font-bold cursor-pointer"
              >
                {bn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleCreatePlan}
                className="min-h-[46px] rounded-2xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-sm font-bold cursor-pointer shadow-sm"
              >
                {bn ? 'পরিকল্পনা তৈরি করুন' : 'Save Plan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
