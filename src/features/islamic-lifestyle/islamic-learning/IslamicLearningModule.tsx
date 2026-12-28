import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  PlayCircle,
  RotateCcw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { numLocal, speakArabic } from '../shared/formatters';
import {
  idbGet,
  idbSet,
  KEY_LEARNING_PROGRESS,
  lsGet,
  lsSet,
  updateSyncMeta,
} from '../shared/storage';
import type { ArabicLetter, LearningCourse, QuizQuestion } from '../shared/types';

interface IslamicLearningModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface LearningProgress {
  completedLessons: string[];
  lastLessonId: string | null;
  lastCourseId: string | null;
  bestQuizScore: number;
  quizzesTaken: number;
  dailyGoal: number;
}

const DEFAULT_PROGRESS: LearningProgress = {
  completedLessons: [],
  lastLessonId: null,
  lastCourseId: null,
  bestQuizScore: 0,
  quizzesTaken: 0,
  dailyGoal: 2,
};

type SectionTab = 'dashboard' | 'alphabet' | 'qaida' | 'reading' | 'tajweed' | 'salah' | 'quiz';

export function IslamicLearningModule({ uiLang, dark }: IslamicLearningModuleProps) {
  const bn = uiLang === 'bn';
  const [section, setSection] = useState<SectionTab>('dashboard');
  const [letters, setLetters] = useState<ArabicLetter[]>([]);
  const [courses, setCourses] = useState<LearningCourse[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [selectedLetter, setSelectedLetter] = useState<ArabicLetter | null>(null);
  const [progress, setProgress] = useState<LearningProgress>(() =>
    lsGet<LearningProgress>(KEY_LEARNING_PROGRESS, DEFAULT_PROGRESS)
  );
  const [loading, setLoading] = useState(true);

  // Quiz state
  const [quizCat, setQuizCat] = useState<string>('all');
  const [quizPool, setQuizPool] = useState<QuizQuestion[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [quizDone, setQuizDone] = useState(false);

  useEffect(() => {
    lsSet(KEY_LEARNING_PROGRESS, progress);
  }, [progress]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const cachedA = await idbGet<{ letters: ArabicLetter[] }>('learn_alphabet_v1');
      const cachedC = await idbGet<{ courses: LearningCourse[] }>('learn_courses_v1');
      const cachedQ = await idbGet<{ questions: QuizQuestion[] }>('learn_quizzes_v1');
      if (active && cachedA && cachedC && cachedQ) {
        setLetters(cachedA.letters);
        setSelectedLetter(cachedA.letters[0] ?? null);
        setCourses(cachedC.courses);
        setQuestions(cachedQ.questions);
        setQuizPool(cachedQ.questions);
        setLoading(false);
      }
      try {
        const [aRes, cRes, qRes] = await Promise.all([
          fetch('/data/islamic-lifestyle/learning/alphabet.json').then((r) => r.json()),
          fetch('/data/islamic-lifestyle/learning/courses.json').then((r) => r.json()),
          fetch('/data/islamic-lifestyle/learning/quizzes.json').then((r) => r.json()),
        ]);
        await Promise.all([
          idbSet('learn_alphabet_v1', aRes),
          idbSet('learn_courses_v1', cRes),
          idbSet('learn_quizzes_v1', qRes),
        ]);
        updateSyncMeta({ learningLastSync: new Date().toISOString() });
        if (active) {
          setLetters(aRes.letters ?? []);
          setSelectedLetter((prev) => prev ?? aRes.letters?.[0] ?? null);
          setCourses(cRes.courses ?? []);
          setQuestions(qRes.questions ?? []);
          setQuizPool(qRes.questions ?? []);
        }
      } catch {
        // rely on IDB cache if offline
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const totalLessons = useMemo(
    () => courses.reduce((sum, c) => sum + c.lessons.length, 0),
    [courses]
  );

  const toggleLessonDone = (courseId: string, lessonId: string) => {
    setProgress((prev) => {
      const exists = prev.completedLessons.includes(lessonId);
      const nextCompleted = exists
        ? prev.completedLessons.filter((id) => id !== lessonId)
        : [...prev.completedLessons, lessonId];
      return {
        ...prev,
        completedLessons: nextCompleted,
        lastLessonId: lessonId,
        lastCourseId: courseId,
      };
    });
  };

  const startQuiz = (pool: QuizQuestion[], shuffle = false) => {
    const arr = shuffle ? [...pool].sort(() => Math.random() - 0.5) : [...pool];
    setQuizPool(arr);
    setQuizIdx(0);
    setSelectedOpt(null);
    setScore(0);
    setWrongIds([]);
    setQuizDone(false);
  };

  const handleChooseOption = (idx: number) => {
    if (selectedOpt !== null) return;
    const q = quizPool[quizIdx];
    if (!q) return;
    setSelectedOpt(idx);
    if (idx === q.answerIndex) {
      setScore((s) => s + 1);
    } else {
      setWrongIds((prev) => [...prev, q.id]);
    }
  };

  const handleNextQuestion = () => {
    if (quizIdx + 1 >= quizPool.length) {
      const pct = Math.round((score / Math.max(1, quizPool.length)) * 100);
      setProgress((prev) => ({
        ...prev,
        quizzesTaken: prev.quizzesTaken + 1,
        bestQuizScore: Math.max(prev.bestQuizScore, pct),
      }));
      setQuizDone(true);
      return;
    }
    setQuizIdx((i) => i + 1);
    setSelectedOpt(null);
  };

  const activeCourse = courses.find((c) => c.id === section) ?? null;
  const lastLessonLabel = useMemo(() => {
    if (!progress.lastLessonId) return bn ? 'এখনও শুরু হয়নি' : 'Not started yet';
    for (const c of courses) {
      const l = c.lessons.find((x) => x.id === progress.lastLessonId);
      if (l) return bn ? l.titleBn : l.titleEn;
    }
    return progress.lastLessonId;
  }, [courses, progress.lastLessonId, bn]);

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';
  const subtle = dark ? 'bg-[#080f0d] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10';
  const pctDone = Math.round((progress.completedLessons.length / Math.max(1, totalLessons)) * 100);

  if (loading && courses.length === 0) {
    return (
      <div className={`rounded-2xl border p-12 text-center font-bengali ${card}`}>
        {bn ? 'ইসলামিক শিক্ষা মডিউল লোড হচ্ছে...' : 'Loading Islamic Learning...'}
      </div>
    );
  }

  return (
    <div className="space-y-4 font-bengali">
      {/* Section Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'dashboard', bn: 'ড্যাশবোর্ড', en: 'Progress' },
            { id: 'alphabet', bn: 'আরবি বর্ণমালা (২৮)', en: 'Alphabet (28)' },
            { id: 'qaida', bn: 'নূরানী কায়দা', en: 'Noorani Qaida' },
            { id: 'reading', bn: 'কুরআন পাঠ', en: 'Basic Reading' },
            { id: 'tajweed', bn: 'তাজবীদ একাডেমি', en: 'Tajweed' },
            { id: 'salah', bn: 'নামাজ শিক্ষা', en: 'Salah' },
            { id: 'quiz', bn: 'কুইজ ও টেস্ট', en: 'Quiz' },
          ] as Array<{ id: SectionTab; bn: string; en: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
              section === t.id
                ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]/50'
                : dark
                ? 'bg-white/5 border-white/10'
                : 'bg-white border-[#052e24]/10'
            }`}
          >
            {bn ? t.bn : t.en}
          </button>
        ))}
      </div>

      {/* LEARNING DASHBOARD */}
      {section === 'dashboard' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`rounded-2xl border p-4 space-y-1 ${card}`}>
              <p className="text-[11px] opacity-65">{bn ? 'মোট পাঠ' : 'Total Lessons'}</p>
              <p className="text-2xl font-bold tabular-nums">{numLocal(totalLessons, uiLang)}</p>
            </div>
            <div className={`rounded-2xl border p-4 space-y-1 ${card}`}>
              <p className="text-[11px] opacity-65">{bn ? 'সম্পন্ন পাঠ' : 'Completed'}</p>
              <p className="text-2xl font-bold tabular-nums text-[#16a34a]">
                {numLocal(progress.completedLessons.length, uiLang)}
              </p>
            </div>
            <div className={`rounded-2xl border p-4 space-y-1 ${card}`}>
              <p className="text-[11px] opacity-65">{bn ? 'সর্বোচ্চ কুইজ স্কোর' : 'Best Quiz Score'}</p>
              <p className="text-2xl font-bold tabular-nums text-[#d6b36a]">
                {numLocal(progress.bestQuizScore, uiLang)}%
              </p>
            </div>
            <div className={`rounded-2xl border p-4 space-y-1 ${card}`}>
              <p className="text-[11px] opacity-65">{bn ? 'দৈনিক লক্ষ্য' : 'Daily Goal'}</p>
              <p className="text-2xl font-bold tabular-nums">
                {numLocal(progress.dailyGoal, uiLang)} {bn ? 'পাঠ' : 'lessons'}
              </p>
            </div>
          </div>

          <div className={`rounded-2xl border p-5 space-y-2.5 ${card}`}>
            <div className="flex items-center justify-between text-sm font-semibold">
              <span>{bn ? 'সামগ্রিক অগ্রগতি' : 'Overall Progress'}</span>
              <span className="text-[#d6b36a]">{numLocal(pctDone, uiLang)}%</span>
            </div>
            <div className="h-3 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0b4635] to-[#d6b36a] transition-all"
                style={{ width: `${pctDone}%` }}
              />
            </div>
            <p className="text-xs opacity-70">
              {bn ? 'সর্বশেষ পঠিত পাঠ:' : 'Last studied:'} <strong>{lastLessonLabel}</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {courses.map((c) => {
              const doneCount = c.lessons.filter((l) =>
                progress.completedLessons.includes(l.id)
              ).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSection(c.id as SectionTab)}
                  className={`rounded-2xl border p-4 text-left space-y-2 hover:border-[#d6b36a] transition cursor-pointer ${card}`}
                >
                  <div className="flex items-center justify-between">
                    <GraduationCap className="w-5 h-5 text-[#d6b36a]" />
                    <span className="text-xs font-bold text-[#d6b36a]">
                      {numLocal(doneCount, uiLang)}/{numLocal(c.lessons.length, uiLang)}
                    </span>
                  </div>
                  <h3 className="font-bold text-base">{bn ? c.titleBn : c.titleEn}</h3>
                  <p className="text-xs opacity-75 leading-relaxed">{bn ? c.descBn : c.descEn}</p>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSection('alphabet')}
              className={`rounded-2xl border p-4 text-left space-y-2 hover:border-[#d6b36a] transition cursor-pointer ${card}`}
            >
              <BookOpen className="w-5 h-5 text-[#d6b36a]" />
              <h3 className="font-bold text-base">{bn ? 'আরবি বর্ণমালা একাডেমি' : 'Arabic Alphabet Academy'}</h3>
              <p className="text-xs opacity-75 leading-relaxed">
                {bn ? '২৮টি হরফ, যুক্ত রূপ ও মাখরাজসহ উচ্চারণ।' : 'All 28 letters, connected forms, and Makharij.'}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setSection('quiz')}
              className={`rounded-2xl border p-4 text-left space-y-2 hover:border-[#d6b36a] transition cursor-pointer ${card}`}
            >
              <Award className="w-5 h-5 text-[#d6b36a]" />
              <h3 className="font-bold text-base">{bn ? 'কুইজ ও অনুশীলন পরীক্ষা' : 'Quiz & Practice Test'}</h3>
              <p className="text-xs opacity-75 leading-relaxed">
                {bn ? 'বর্ণমালা, তাজবীদ, কায়দা ও নামাজ বিষয়ক পরীক্ষা।' : 'Test your Arabic, Tajweed, Qaida, and Salah knowledge.'}
              </p>
            </button>
          </div>
        </div>
      )}

      {/* ARABIC ALPHABET ACADEMY */}
      {section === 'alphabet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-7 rounded-2xl border p-4 ${card}`}>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {letters.map((l) => {
                const active = selectedLetter?.id === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setSelectedLetter(l);
                      speakArabic(l.ar);
                    }}
                    className={`rounded-xl border p-2.5 flex flex-col items-center justify-center transition cursor-pointer ${
                      active
                        ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a] scale-105 shadow'
                        : subtle
                    }`}
                  >
                    <span dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-3xl leading-[1.7]">{l.ar}</span>
                    <span className="text-[10px] mt-1 opacity-75 truncate w-full text-center">
                      {bn ? l.nameBn.split(' ')[0] : l.nameEn.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedLetter && (
            <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 ${card}`}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-bold">{bn ? selectedLetter.nameBn : selectedLetter.nameEn}</h3>
                  <p className="text-xs opacity-70">{bn ? selectedLetter.nameEn : selectedLetter.nameBn}</p>
                </div>
                <button
                  type="button"
                  onClick={() => speakArabic(selectedLetter.ar)}
                  className="p-2.5 rounded-xl bg-[#101b17] text-[#f0d99a] cursor-pointer"
                  title={bn ? 'উচ্চারণ শুনুন' : 'Listen'}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <div className={`rounded-2xl border p-6 text-center ${subtle}`}>
                <p dir="rtl" lang="ar" className="font-arabic text-6xl leading-[1.85] text-[#d6b36a]">{selectedLetter.ar}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className={`rounded-xl border p-2.5 ${subtle}`}>
                  <p className="text-[10px] opacity-65">{bn ? 'শুরুতে' : 'Initial'}</p>
                  <p dir="rtl" lang="ar" className="font-arabic text-3xl leading-[1.8] mt-1">{selectedLetter.initial}</p>
                </div>
                <div className={`rounded-xl border p-2.5 ${subtle}`}>
                  <p className="text-[10px] opacity-65">{bn ? 'মাঝে' : 'Medial'}</p>
                  <p dir="rtl" lang="ar" className="font-arabic text-3xl leading-[1.8] mt-1">{selectedLetter.medial}</p>
                </div>
                <div className={`rounded-xl border p-2.5 ${subtle}`}>
                  <p className="text-[10px] opacity-65">{bn ? 'শেষে' : 'Final'}</p>
                  <p dir="rtl" lang="ar" className="font-arabic text-3xl leading-[1.8] mt-1">{selectedLetter.final}</p>
                </div>
              </div>

              <div className={`rounded-xl border p-3.5 text-xs space-y-1 ${subtle}`}>
                <p className="font-bold text-[#d6b36a]">{bn ? 'মাখরাজ (উচ্চারণ স্থান):' : 'Makhraj (Articulation):'}</p>
                <p>{bn ? selectedLetter.makhrajBn : selectedLetter.makhrajEn}</p>
                <p className="opacity-70 pt-1">
                  {bn ? 'যুক্ত হওয়ার ধরন:' : 'Connecting:'}{' '}
                  {selectedLetter.connectors === 'both'
                    ? bn
                      ? 'ডানে ও বামে উভয় দিকে যুক্ত হয়'
                      : 'Connects on both sides'
                    : bn
                    ? 'শুধু ডান দিকে যুক্ত হয়'
                    : 'Connects on right side only'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => speakArabic(selectedLetter.example)}
                className={`w-full rounded-xl border p-3 flex items-center justify-between cursor-pointer ${subtle}`}
              >
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <PlayCircle className="w-4 h-4 text-[#d6b36a]" />
                  {bn ? `উদাহরণ: ${selectedLetter.exampleBn}` : `Example: ${selectedLetter.exampleBn}`}
                </span>
                <span dir="rtl" lang="ar" className="font-arabic text-2xl leading-[1.8]">{selectedLetter.example}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* COURSE LESSONS (Qaida, Reading, Tajweed, Salah) */}
      {activeCourse && (
        <div className="space-y-4">
          <div className={`rounded-2xl border p-4 sm:p-5 ${card}`}>
            <h2 className="text-lg font-bold">{bn ? activeCourse.titleBn : activeCourse.titleEn}</h2>
            <p className="text-xs opacity-75 mt-1">{bn ? activeCourse.descBn : activeCourse.descEn}</p>
          </div>

          {activeCourse.lessons.map((lesson) => {
            const done = progress.completedLessons.includes(lesson.id);
            return (
              <article key={lesson.id} className={`rounded-2xl border p-5 space-y-3 ${card}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-base font-bold">{bn ? lesson.titleBn : lesson.titleEn}</h3>
                  <button
                    type="button"
                    onClick={() => toggleLessonDone(activeCourse.id, lesson.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      done
                        ? 'bg-[#16a34a] text-white border-[#16a34a]'
                        : 'bg-[#101b17]/10 border-[#052e24]/30 hover:bg-[#101b17]/20'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {done
                      ? bn
                        ? 'সম্পন্ন হয়েছে'
                        : 'Completed'
                      : bn
                      ? 'সম্পন্ন হিসেবে চিহ্নিত করুন'
                      : 'Mark Complete'}
                  </button>
                </div>

                <p className="text-sm leading-relaxed whitespace-pre-line opacity-90">
                  {bn ? lesson.contentBn : lesson.contentEn}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {lesson.examples.map((ex, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => speakArabic(ex.ar)}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:border-[#d6b36a]/60 ${subtle}`}
                    >
                      <span className="text-xs opacity-80">{ex.noteBn}</span>
                      <span dir="rtl" lang="ar" className="font-arabic text-2xl leading-[1.8] shrink-0">{ex.ar}</span>
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* INTERACTIVE QUIZ & PRACTICE TEST */}
      {section === 'quiz' && (
        <div className="space-y-4">
          <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-2.5 ${card}`}>
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              {['all', 'alphabet', 'qaida', 'tajweed', 'salah'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setQuizCat(cat);
                    const filtered = cat === 'all' ? questions : questions.filter((q) => q.category === cat);
                    startQuiz(filtered, false);
                  }}
                  className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer ${
                    quizCat === cat ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]/50' : subtle
                  }`}
                >
                  {cat === 'all'
                    ? bn
                      ? 'সব বিষয়'
                      : 'All'
                    : cat === 'alphabet'
                    ? bn
                      ? 'বর্ণমালা'
                      : 'Alphabet'
                    : cat === 'qaida'
                    ? bn
                      ? 'কায়দা'
                      : 'Qaida'
                    : cat === 'tajweed'
                    ? bn
                      ? 'তাজবীদ'
                      : 'Tajweed'
                    : bn
                    ? 'নামাজ'
                    : 'Salah'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                const filtered = quizCat === 'all' ? questions : questions.filter((q) => q.category === quizCat);
                startQuiz(filtered, true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#d6b36a] text-[#0b4635] text-xs font-bold cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {bn ? 'র‍্যান্ডম মোড' : 'Randomize'}
            </button>
          </div>

          {quizDone ? (
            <div className={`rounded-2xl border p-8 text-center space-y-4 ${card}`}>
              <Award className="w-12 h-12 mx-auto text-[#d6b36a]" />
              <h3 className="text-2xl font-bold">
                {bn ? 'কুইজ সম্পন্ন!' : 'Quiz Complete!'}
              </h3>
              <p className="text-lg">
                {bn
                  ? `আপনার স্কোর: ${numLocal(score, 'bn')} / ${numLocal(quizPool.length, 'bn')}`
                  : `Your Score: ${score} / ${quizPool.length}`}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {wrongIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const retry = questions.filter((q) => wrongIds.includes(q.id));
                      startQuiz(retry, false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {bn ? 'ভুল উত্তরগুলো আবার চেষ্টা করুন' : 'Retry Incorrect'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startQuiz(quizCat === 'all' ? questions : questions.filter((q) => q.category === quizCat), true)}
                  className="px-4 py-2 rounded-xl bg-[#101b17] text-[#f0d99a] text-xs font-bold cursor-pointer"
                >
                  {bn ? 'পুনরায় শুরু করুন' : 'Restart Quiz'}
                </button>
              </div>
            </div>
          ) : (
            quizPool[quizIdx] && (
              <div className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${card}`}>
                <div className="flex items-center justify-between text-xs opacity-70">
                  <span className="inline-flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-[#d6b36a]" />
                    {bn
                      ? `প্রশ্ন ${numLocal(quizIdx + 1, 'bn')} / ${numLocal(quizPool.length, 'bn')}`
                      : `Question ${quizIdx + 1} / ${quizPool.length}`}
                  </span>
                  <span>
                    {bn ? 'স্কোর:' : 'Score:'} {numLocal(score, uiLang)}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-bold">
                  {bn ? quizPool[quizIdx].questionBn : quizPool[quizIdx].questionEn}
                </h3>

                {quizPool[quizIdx].arabic && (
                  <div className={`rounded-xl border p-4 text-center ${subtle}`}>
                    <p dir="rtl" lang="ar" className="font-arabic text-4xl leading-[1.9] text-[#d6b36a]">{quizPool[quizIdx].arabic}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {quizPool[quizIdx].options.map((opt, idx) => {
                    const isPicked = selectedOpt === idx;
                    const isRight = idx === quizPool[quizIdx].answerIndex;
                    let cls = subtle;
                    if (selectedOpt !== null) {
                      if (isRight) cls = 'bg-[#16a34a]/20 border-[#16a34a] text-[#16a34a] font-bold';
                      else if (isPicked && !isRight) cls = 'bg-red-500/20 border-red-500 text-red-500';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleChooseOption(idx)}
                        className={`rounded-xl border p-3.5 text-left text-sm transition cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedOpt !== null && (
                  <div className="space-y-3 pt-2 border-t border-current/10">
                    <p className="text-xs leading-relaxed opacity-85">
                      <strong>{bn ? 'ব্যাখ্যা:' : 'Explanation:'}</strong> {quizPool[quizIdx].explanationBn}
                    </p>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="px-5 py-2.5 rounded-xl bg-[#101b17] text-[#f0d99a] text-xs font-bold cursor-pointer"
                    >
                      {quizIdx + 1 >= quizPool.length
                        ? bn
                          ? 'ফলাফল দেখুন'
                          : 'View Results'
                        : bn
                        ? 'পরবর্তী প্রশ্ন'
                        : 'Next Question'}
                    </button>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
