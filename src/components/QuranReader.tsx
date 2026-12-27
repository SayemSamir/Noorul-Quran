import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Loader2,
  Pause,
  Play,
  Search,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  cleanTranslationSegment,
  getTafhimSurahVerses,
  loadTafhimDataset,
  loadTafhimPrefs,
  saveTafhimPrefs,
  toBnDigits,
  type TafhimDataset,
  type TafhimNoteStyle,
} from '../lib/tafhimData';
import type { AyahItem, Bookmark as BookmarkType, SurahSummary, UiLang } from '../types';
import { TafhimArabicText } from './TafhimArabicText';
import { TafhimCommentary } from './TafhimCommentary';

interface QuranReaderProps {
  uiLang: UiLang;
  dark: boolean;
  surahs: SurahSummary[];
  selectedSurah: SurahSummary | null;
  onSelectSurah: (surah: SurahSummary) => void;
  ayahs: AyahItem[];
  loading: boolean;
  error: string | null;
  activeAyahNumber: number | null;
  isPlaying: boolean;
  onPlayAyah: (ayah: AyahItem) => void;
  onPlayFullSurah: () => void;
  bookmarks: BookmarkType[];
  onToggleBookmark: (surah: SurahSummary, ayah: AyahItem) => void;
  arabicSize: number;
  onChangeArabicSize: (size: number) => void;
  onBackToDirectory?: () => void;
}

export function QuranReader({
  uiLang,
  dark,
  surahs,
  selectedSurah,
  onSelectSurah,
  ayahs,
  loading,
  error,
  activeAyahNumber,
  isPlaying,
  onPlayAyah,
  onPlayFullSurah,
  bookmarks,
  onToggleBookmark,
  arabicSize,
  onChangeArabicSize,
  onBackToDirectory,
}: QuranReaderProps) {
  const [surahQuery, setSurahQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'all' | 'Meccan' | 'Medinan'>('all');
  const [showBangla, setShowBangla] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showTranslit, setShowTranslit] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [showControls, setShowControls] = useState(false);
  const [mobileSurahOpen, setMobileSurahOpen] = useState(false);

  // Offline Tafhimul Quran data for 100% accurate Arabic, Bangla meaning, and inline footnote badges
  const [tafhimData, setTafhimData] = useState<TafhimDataset | null>(null);
  const [noteStyle, setNoteStyle] = useState<TafhimNoteStyle>(() => loadTafhimPrefs().noteStyle);
  const [tajweed, setTajweed] = useState<boolean>(() => loadTafhimPrefs().tajweed);
  const [activeInlineNote, setActiveInlineNote] = useState<
    Record<number, { marker: string; clauseText: string; html: string }>
  >({});
  const [popupNote, setPopupNote] = useState<{
    marker: string;
    clauseText: string;
    html: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    loadTafhimDataset()
      .then((d) => {
        if (active) setTafhimData(d);
      })
      .catch(() => {
        // Silently fall back to API translation if offline gzip is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const tafhimVersesByNum = useMemo(() => {
    const map = new Map<number, { id: number; arabic: string; segments: Array<[number, string, string, string]> }>();
    if (!tafhimData || !selectedSurah) return map;
    const verses = getTafhimSurahVerses(tafhimData, selectedSurah.number);
    for (const v of verses) {
      map.set(v.n, {
        id: v.i,
        arabic: v.t,
        segments: tafhimData.expl[String(v.i)] ?? [],
      });
    }
    return map;
  }, [tafhimData, selectedSurah]);

  // Surah 1 (Al-Fatiha) in api.alquran.cloud puts Bismillah as Ayah 1 and combines verses 6+7 into Ayah 7,
  // whereas Tafhimul Quran puts Bismillah separately ('*') and numbers Al-Hamdu as 1 through Wala ad-Dallin as 7.
  const getTafhimEntryForAyah = (numberInSurah: number) => {
    if (!tafhimData || !selectedSurah) return null;
    if (selectedSurah.number === 1) {
      if (numberInSurah === 1) {
        return {
          arabic: tafhimData.bism[0],
          segments: [
            [1, tafhimData.bism[1], tafhimData.bism[2] || '*', tafhimData.bism[3]] as [
              number,
              string,
              string,
              string
            ],
          ],
        };
      }
      if (numberInSurah >= 2 && numberInSurah <= 6) {
        const entry = tafhimVersesByNum.get(numberInSurah - 1);
        return entry ? { arabic: entry.arabic, segments: entry.segments } : null;
      }
      if (numberInSurah === 7) {
        const v6 = tafhimVersesByNum.get(6);
        const v7 = tafhimVersesByNum.get(7);
        if (!v6 && !v7) return null;
        return {
          arabic: [v6?.arabic, v7?.arabic].filter(Boolean).join(' '),
          segments: [...(v6?.segments ?? []), ...(v7?.segments ?? [])],
        };
      }
      return null;
    }
    const entry = tafhimVersesByNum.get(numberInSurah);
    return entry ? { arabic: entry.arabic, segments: entry.segments } : null;
  };

  const handleFootnoteClick = (
    verseKey: number,
    note: { marker: string; clauseText: string; html: string }
  ) => {
    if (noteStyle === 'popup') {
      setPopupNote(note);
      return;
    }
    setActiveInlineNote((prev) => {
      const existing = prev[verseKey];
      if (existing && existing.marker === note.marker && existing.html === note.html) {
        const copy = { ...prev };
        delete copy[verseKey];
        return copy;
      }
      return { ...prev, [verseKey]: note };
    });
  };

  const handleSetNoteStyle = (next: TafhimNoteStyle) => {
    setNoteStyle(next);
    setActiveInlineNote({});
    setPopupNote(null);
    const cur = loadTafhimPrefs();
    saveTafhimPrefs({ ...cur, noteStyle: next });
  };

  const handleToggleTajweed = (next: boolean) => {
    setTajweed(next);
    const cur = loadTafhimPrefs();
    saveTafhimPrefs({ ...cur, tajweed: next });
  };

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    return surahs.filter((s) => {
      if (revelationFilter !== 'all' && s.revelationType !== revelationFilter) return false;
      if (!q) return true;
      return (
        String(s.number).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(q)
      );
    });
  }, [surahs, surahQuery, revelationFilter]);

  useEffect(() => {
    setActiveInlineNote({});
    setPopupNote(null);
  }, [selectedSurah?.number]);

  const handleCopy = (ayah: AyahItem) => {
    if (!selectedSurah) return;
    const tv = getTafhimEntryForAyah(ayah.numberInSurah);
    const bnText = tv
      ? tv.segments.map((s) => cleanTranslationSegment(s[1])).filter(Boolean).join(' ')
      : ayah.bangla;
    const text = [
      `${selectedSurah.englishName} (${selectedSurah.number}:${ayah.numberInSurah})`,
      tv?.arabic || ayah.arabic,
      showBangla ? bnText : '',
      showEnglish ? ayah.english : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(ayah.numberInSurah);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const bookmarkedKeys = useMemo(
    () => new Set(bookmarks.map((b) => `${b.surahNumber}:${b.ayahNumber}`)),
    [bookmarks]
  );

  const prevSurah = selectedSurah ? surahs.find((s) => s.number === selectedSurah.number - 1) : null;
  const nextSurah = selectedSurah ? surahs.find((s) => s.number === selectedSurah.number + 1) : null;

  const cardClass = dark
    ? 'bg-[#0c261c] border-[#d4af37]/20 text-[#f5efe2]'
    : 'bg-[#fffdf8] border-[#063120]/10 text-[#142921]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
      {/* Mobile/Tablet Quick Surah Picker Bar */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSurahOpen((v) => !v)}
          className={`w-full rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 shadow-xs cursor-pointer ${cardClass}`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#063120] text-[#f0d784] text-xs font-bold flex items-center justify-center shrink-0">
              {selectedSurah?.number ?? 1}
            </span>
            <span className="min-w-0 text-left">
              <span className="block text-sm font-bold truncate">
                {selectedSurah?.englishName ?? (uiLang === 'bn' ? 'সূরা নির্বাচন করুন' : 'Select Surah')}
              </span>
              <span className="block text-[11px] opacity-65 truncate">
                {selectedSurah
                  ? `${selectedSurah.englishNameTranslation} · ${selectedSurah.numberOfAyahs} ${
                      uiLang === 'bn' ? 'আয়াত' : 'ayahs'
                    }`
                  : ''}
              </span>
            </span>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#d4af37]/20 text-[#0b4b33] dark:text-[#f0d784] text-xs font-bold shrink-0">
            {mobileSurahOpen
              ? uiLang === 'bn'
                ? 'বন্ধ করুন'
                : 'Hide'
              : uiLang === 'bn'
                ? 'সূরা পরিবর্তন'
                : 'Change'}
          </span>
        </button>
      </div>

      {/* Sidebar: 114 Surahs Directory (always visible on Desktop >= lg, collapsible on Mobile/Tablet) */}
      <aside
        className={`${
          mobileSurahOpen ? 'block' : 'hidden lg:block'
        } lg:col-span-4 xl:col-span-3 rounded-2xl border overflow-hidden lg:sticky lg:top-20 ${cardClass} shadow-sm`}
      >
        <div className="p-4 border-b border-current/10 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={surahQuery}
              onChange={(e) => setSurahQuery(e.target.value)}
              placeholder={uiLang === 'bn' ? 'সূরা খুঁজুন (নাম বা নম্বর)...' : 'Search Surah name or #...'}
              className={`w-full pl-9 pr-3 py-2 text-sm rounded-xl border outline-none transition ${
                dark
                  ? 'bg-[#061811] border-white/15 focus:border-[#d4af37] text-white placeholder:text-white/40'
                  : 'bg-[#f6f2e8] border-[#063120]/15 focus:border-[#0b4b33] placeholder:text-[#142921]/45'
              }`}
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {(['all', 'Meccan', 'Medinan'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setRevelationFilter(f)}
                className={`flex-1 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                  revelationFilter === f
                    ? 'bg-[#0b4b33] text-[#f0d784]'
                    : dark
                    ? 'bg-white/5 hover:bg-white/10 opacity-75'
                    : 'bg-[#f6f2e8] hover:bg-[#e8e1d0] opacity-80'
                }`}
              >
                {f === 'all'
                  ? uiLang === 'bn'
                    ? 'সব (১১৪)'
                    : 'All'
                  : f === 'Meccan'
                  ? uiLang === 'bn'
                    ? 'মাক্কী'
                    : 'Meccan'
                  : uiLang === 'bn'
                  ? 'মাদানী'
                  : 'Medinan'}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[300px] lg:max-h-[calc(100vh-220px)] overflow-y-auto divide-y divide-current/8">
          {filteredSurahs.map((s) => {
            const active = selectedSurah?.number === s.number;
            return (
              <button
                key={s.number}
                type="button"
                onClick={() => {
                  onSelectSurah(s);
                  setMobileSurahOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition cursor-pointer ${
                  active
                    ? dark
                      ? 'bg-[#d4af37]/15 border-l-4 border-[#d4af37]'
                      : 'bg-[#063120] text-[#f8f4ea]'
                    : dark
                    ? 'hover:bg-white/5'
                    : 'hover:bg-[#f6f2e8]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                      active
                        ? 'bg-[#d4af37] text-[#063120]'
                        : dark
                        ? 'bg-white/10 text-[#f0d784]'
                        : 'bg-[#063120]/8 text-[#063120]'
                    }`}
                  >
                    {s.number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{s.englishName}</p>
                    <p
                      className={`text-xs truncate ${
                        active && !dark ? 'text-emerald-100/75' : 'opacity-60'
                      }`}
                    >
                      {s.englishNameTranslation} · {s.numberOfAyahs}{' '}
                      {uiLang === 'bn' ? 'আয়াত' : 'ayahs'}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-arabic text-base shrink-0 ${
                    active ? 'text-[#f0d784]' : dark ? 'text-[#d4af37]' : 'text-[#0b4b33]'
                  }`}
                >
                  {s.name.replace('سُورَةُ ', '')}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Ayah Reader */}
      <section className="lg:col-span-8 xl:col-span-9 space-y-5 min-w-0">
        {selectedSurah && (
          <div className="rounded-2xl overflow-hidden shadow-md bg-[#063120] text-[#f8f4ea] islamic-pattern border border-[#d4af37]/30">
            <div className="px-4 sm:px-6 py-5 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                {onBackToDirectory && (
                  <button
                    type="button"
                    onClick={onBackToDirectory}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 mb-3 rounded-xl bg-white/10 hover:bg-white/20 border border-[#d4af37]/30 text-xs font-semibold text-[#f0d784] cursor-pointer transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    {uiLang === 'bn' ? '১১৪ সূরার তালিকা' : 'All 114 Surahs'}
                  </button>
                )}
                <p className="text-xs uppercase tracking-[0.2em] text-[#f0d784] font-semibold">
                  {selectedSurah.revelationType === 'Meccan'
                    ? uiLang === 'bn'
                      ? 'মাক্কী সূরা'
                      : 'Meccan Surah'
                    : uiLang === 'bn'
                    ? 'মাদানী সূরা'
                    : 'Medinan Surah'}{' '}
                  · {selectedSurah.numberOfAyahs} {uiLang === 'bn' ? 'আয়াত' : 'Ayahs'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold mt-1 flex items-center gap-3 flex-wrap">
                  <span>
                    {selectedSurah.number}. {selectedSurah.englishName}
                  </span>
                  <span className="font-arabic text-[#f0d784] font-normal text-3xl">
                    {selectedSurah.name}
                  </span>
                </h2>
                <p className="text-sm text-emerald-100/80 mt-0.5">
                  {selectedSurah.englishNameTranslation}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={onPlayFullSurah}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#d4af37] hover:bg-[#f0d784] text-[#063120] text-sm font-semibold shadow transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {uiLang === 'bn' ? 'সম্পূর্ণ সূরা শুনুন' : 'Play Full Surah'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowControls((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span className="hidden sm:inline">{uiLang === 'bn' ? 'দর্শন' : 'Display'}</span>
                </button>
              </div>
            </div>

            {showControls && (
              <div className="px-6 py-3.5 bg-black/25 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showBangla}
                    onChange={(e) => setShowBangla(e.target.checked)}
                    className="accent-[#d4af37]"
                  />
                  <span>{uiLang === 'bn' ? 'বাংলা অনুবাদ' : 'Bangla Translation'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showEnglish}
                    onChange={(e) => setShowEnglish(e.target.checked)}
                    className="accent-[#d4af37]"
                  />
                  <span>{uiLang === 'bn' ? 'ইংরেজি অনুবাদ' : 'English Translation'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showTranslit}
                    onChange={(e) => setShowTranslit(e.target.checked)}
                    className="accent-[#d4af37]"
                  />
                  <span>{uiLang === 'bn' ? 'উচ্চারণ' : 'Transliteration'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tajweed}
                    onChange={(e) => handleToggleTajweed(e.target.checked)}
                    className="accent-[#d4af37]"
                  />
                  <span>{uiLang === 'bn' ? 'কালার-কোডেড তাজবীদ' : 'Tajweed Colors'}</span>
                </label>
                <div className="inline-flex items-center gap-1 bg-black/25 p-0.5 rounded-lg">
                  {(['inline', 'popup'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleSetNoteStyle(st)}
                      className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                        noteStyle === st
                          ? 'bg-[#d4af37] text-[#063120]'
                          : 'text-emerald-100/80 hover:text-white'
                      }`}
                    >
                      {st === 'inline'
                        ? uiLang === 'bn'
                          ? 'টীকা: ইনলাইন'
                          : 'Inline Notes'
                        : uiLang === 'bn'
                        ? 'টীকা: পপআপ'
                        : 'Popup Notes'}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  <span>{uiLang === 'bn' ? 'আরবি ফন্ট:' : 'Arabic Size:'}</span>
                  <input
                    type="range"
                    min={22}
                    max={44}
                    value={arabicSize}
                    onChange={(e) => onChangeArabicSize(Number(e.target.value))}
                    className="w-24 accent-[#d4af37]"
                  />
                  <span className="tabular-nums w-8">{arabicSize}px</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bismillah header (except At-Tawbah 9 and Al-Fatihah 1 where it's Ayah 1) with authentic Tafhim '*' footnote */}
        {selectedSurah && selectedSurah.number !== 1 && selectedSurah.number !== 9 && !loading && (
          <div className={`py-4 px-5 rounded-2xl border ${cardClass}`}>
            <TafhimArabicText
              text={tafhimData?.bism[0] ?? 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'}
              tajweed={tajweed}
              isDark={dark}
              fontFamily='"Scheherazade New", "Amiri", serif'
              fontSize={Math.max(24, arabicSize)}
              color={dark ? '#f0d784' : '#0b291e'}
              align="center"
            />
            <div className="text-sm mt-1.5 font-bengali text-center leading-relaxed">
              <span>
                {uiLang === 'bn'
                  ? tafhimData?.bism[1] ?? 'পরম করুণাময় ও অসীম দয়ালু আল্লাহ্‌র নামে শুরু করছি।'
                  : 'In the name of Allah, the Entirely Merciful, the Especially Merciful'}
              </span>
              {tafhimData?.bism[3] && uiLang === 'bn' && (
                <button
                  type="button"
                  title="বিসমিল্লাহর তাফসীর দেখুন"
                  onClick={() =>
                    handleFootnoteClick(0, {
                      marker: tafhimData.bism[2] || '*',
                      clauseText: tafhimData.bism[1],
                      html: tafhimData.bism[3],
                    })
                  }
                  className={`tafhim-badge border ${
                    activeInlineNote[0]
                      ? 'bg-[#063120] border-[#063120] text-[#f0d784]'
                      : dark
                      ? 'bg-[#d4af37]/15 border-[#d4af37]/60 text-[#f0d784]'
                      : 'bg-[#f8f3e4] border-[#c9a227] text-[#6d570f]'
                  }`}
                >
                  {tafhimData.bism[2] || '*'}
                </button>
              )}
            </div>
            {noteStyle === 'inline' && activeInlineNote[0] && (
              <div
                className={`mt-4 rounded-xl border p-4 text-left ${
                  dark
                    ? 'bg-[#061811] border-[#d4af37]/25'
                    : 'bg-[#f0eee8] border-[#d8d2c3]'
                }`}
              >
                <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-current/10">
                  <span className="font-semibold text-sm font-bengali">
                    তাফহীম টীকা {activeInlineNote[0].marker}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveInlineNote((prev) => {
                        const copy = { ...prev };
                        delete copy[0];
                        return copy;
                      })
                    }
                    className="text-xs opacity-70 hover:opacity-100 cursor-pointer font-bengali"
                  >
                    বন্ধ করুন
                  </button>
                </div>
                <TafhimCommentary
                  html={activeInlineNote[0].html}
                  fontFamily='"Hind Siliguri", "Noto Serif Bengali", serif'
                  fontSize={15}
                  textColor={dark ? '#e6efe9' : '#1e2b27'}
                  headingColor={dark ? '#f0d784' : '#0b4b33'}
                />
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className={`rounded-2xl border p-12 flex flex-col items-center justify-center gap-3 ${cardClass}`}>
            <Loader2 className="w-8 h-8 animate-spin text-[#d4af37]" />
            <p className="text-sm opacity-75">
              {uiLang === 'bn' ? 'আয়াত ও অনুবাদ লোড হচ্ছে...' : 'Loading verses and translations...'}
            </p>
          </div>
        )}

        {error && !loading && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 text-sm text-amber-800 dark:text-amber-200">
            {error}
          </div>
        )}

        {!loading && !error && ayahs.length > 0 && (
          <div className="space-y-4">
            {ayahs.map((ayah) => {
              const isCurrent = activeAyahNumber === ayah.numberInSurah;
              const isBookmarked = selectedSurah
                ? bookmarkedKeys.has(`${selectedSurah.number}:${ayah.numberInSurah}`)
                : false;

              return (
                <article
                  key={ayah.number}
                  className={`rounded-2xl border p-5 sm:p-6 transition-all ${cardClass} ${
                    isCurrent
                      ? 'ring-2 ring-[#d4af37] shadow-md'
                      : 'hover:border-[#d4af37]/45 shadow-sm'
                  }`}
                >
                  {/* Top action row */}
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-current/8">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center min-w-[2.2rem] h-8 px-2 rounded-lg bg-[#063120] text-[#f0d784] text-xs font-bold tabular-nums">
                        {selectedSurah?.number}:{ayah.numberInSurah}
                      </span>
                      <span className="text-[11px] opacity-55">
                        {uiLang === 'bn' ? `পারা ${ayah.juz} · পৃষ্ঠা ${ayah.page}` : `Juz ${ayah.juz} · Page ${ayah.page}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPlayAyah(ayah)}
                        title={uiLang === 'bn' ? 'আয়াত শুনুন' : 'Play Ayah'}
                        className={`p-2 rounded-lg transition cursor-pointer ${
                          isCurrent && isPlaying
                            ? 'bg-[#d4af37] text-[#063120]'
                            : dark
                            ? 'hover:bg-white/10 text-[#f0d784]'
                            : 'hover:bg-[#063120]/8 text-[#0b4b33]'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current" />
                        )}
                      </button>

                      {selectedSurah && (
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(selectedSurah, ayah)}
                          title={uiLang === 'bn' ? 'বুকমার্ক' : 'Bookmark'}
                          className={`p-2 rounded-lg transition cursor-pointer ${
                            isBookmarked
                              ? 'text-[#d4af37]'
                              : dark
                              ? 'hover:bg-white/10 opacity-70'
                              : 'hover:bg-[#063120]/8 opacity-70'
                          }`}
                        >
                          {isBookmarked ? (
                            <BookmarkCheck className="w-4 h-4 fill-current" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopy(ayah)}
                        title={uiLang === 'bn' ? 'কপি করুন' : 'Copy Ayah'}
                        className={`p-2 rounded-lg transition cursor-pointer ${
                          dark ? 'hover:bg-white/10 opacity-70' : 'hover:bg-[#063120]/8 opacity-70'
                        }`}
                      >
                        {copiedId === ayah.numberInSurah ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Arabic Text (Exact Tafhimul Quran Uthmani text when available) */}
                  <TafhimArabicText
                    text={getTafhimEntryForAyah(ayah.numberInSurah)?.arabic || ayah.arabic}
                    tajweed={tajweed}
                    isDark={dark}
                    fontFamily='"Scheherazade New", "Amiri", serif'
                    fontSize={arabicSize}
                    color={dark ? '#f8f3e6' : '#0b291e'}
                    align="right"
                    className="pt-5 pb-4"
                  />

                  {/* Transliteration */}
                  {showTranslit && ayah.transliteration && (
                    <p className="text-sm italic opacity-75 pb-3">{ayah.transliteration}</p>
                  )}

                  {/* Bangla translation (অর্থ) with exact inline clickable footnote circles */}
                  {showBangla && (() => {
                    const tv = getTafhimEntryForAyah(ayah.numberInSurah);
                    const inlineNote = activeInlineNote[ayah.numberInSurah];
                    if (tv && tv.segments.length > 0) {
                      return (
                        <div className="pb-3">
                          <div
                            className={`font-bengali text-[17px] sm:text-[18px] leading-[1.95] ${
                              dark ? 'text-emerald-50/92' : 'text-[#142921]'
                            }`}
                          >
                            {tv.segments.map((seg, idx) => {
                              const txt = cleanTranslationSegment(seg[1]);
                              const marker = String(seg[2] || '').trim();
                              const html = String(seg[3] || '').trim();
                              const hasNote = Boolean(marker && html);
                              const isActive =
                                !!inlineNote &&
                                inlineNote.marker === marker &&
                                inlineNote.html === html;
                              return (
                                <React.Fragment key={`${ayah.numberInSurah}-s-${idx}`}>
                                  <span>{txt}</span>
                                  {hasNote && (
                                    <button
                                      type="button"
                                      title={`টীকা ${marker}`}
                                      onClick={() =>
                                        handleFootnoteClick(ayah.numberInSurah, {
                                          marker,
                                          clauseText: txt,
                                          html,
                                        })
                                      }
                                      className={`tafhim-badge border ${
                                        isActive
                                          ? 'bg-[#063120] border-[#063120] text-[#f0d784]'
                                          : dark
                                          ? 'bg-[#d4af37]/15 border-[#d4af37]/60 text-[#f0d784]'
                                          : 'bg-[#f8f3e4] border-[#c9a227] text-[#6d570f]'
                                      }`}
                                    >
                                      {marker}
                                    </button>
                                  )}
                                  {idx < tv.segments.length - 1 ? ' ' : ''}
                                </React.Fragment>
                              );
                            })}
                          </div>

                          {/* Inline Tafhimul Quran Note Panel directly below the translation */}
                          {noteStyle === 'inline' && inlineNote && (
                            <div
                              className={`mt-3.5 rounded-xl border p-4 sm:p-5 ${
                                dark
                                  ? 'bg-[#061811] border-[#d4af37]/25'
                                  : 'bg-[#f0eee8] border-[#d8d2c3]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-current/10">
                                <span className="font-semibold text-sm font-bengali">
                                  তাফহীম টীকা {inlineNote.marker}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveInlineNote((prev) => {
                                      const copy = { ...prev };
                                      delete copy[ayah.numberInSurah];
                                      return copy;
                                    })
                                  }
                                  className="text-xs opacity-70 hover:opacity-100 cursor-pointer font-bengali px-2 py-1 rounded-lg hover:bg-black/5"
                                >
                                  বন্ধ করুন
                                </button>
                              </div>
                              <TafhimCommentary
                                html={inlineNote.html}
                                fontFamily='"Hind Siliguri", "Noto Serif Bengali", serif'
                                fontSize={15}
                                textColor={dark ? '#e6efe9' : '#1e2b27'}
                                headingColor={dark ? '#f0d784' : '#0b4b33'}
                              />
                            </div>
                          )}
                        </div>
                      );
                    }
                    return ayah.bangla ? (
                      <p
                        className={`font-bengali text-[17px] sm:text-[18px] pb-3 ${
                          dark ? 'text-emerald-50/90' : 'text-[#142921]'
                        }`}
                      >
                        {ayah.bangla}
                      </p>
                    ) : null;
                  })()}

                  {/* English translation */}
                  {showEnglish && ayah.english && (
                    <p
                      className={`text-[15px] leading-relaxed ${
                        dark ? 'text-emerald-100/70' : 'text-[#314a3f]'
                      }`}
                    >
                      {ayah.english}
                    </p>
                  )}
                </article>
              );
            })}

            {/* Surah Prev/Next Footer */}
            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                type="button"
                disabled={!prevSurah}
                onClick={() => prevSurah && onSelectSurah(prevSurah)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition disabled:opacity-35 cursor-pointer ${cardClass}`}
              >
                <ChevronLeft className="w-4 h-4" />
                {prevSurah ? `${prevSurah.number}. ${prevSurah.englishName}` : uiLang === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
              </button>

              <button
                type="button"
                disabled={!nextSurah}
                onClick={() => nextSurah && onSelectSurah(nextSurah)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition disabled:opacity-35 cursor-pointer ${cardClass}`}
              >
                {nextSurah ? `${nextSurah.number}. ${nextSurah.englishName}` : uiLang === 'bn' ? 'পরবর্তী' : 'Next'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Popup Tafhim Note Modal when noteStyle = 'popup' */}
      {popupNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setPopupNote(null)}
          />
          <div
            className={`relative z-10 w-full max-w-xl max-h-[82vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${cardClass}`}
          >
            <div className="bg-[#063120] text-[#f0d784] px-5 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <h3 className="font-bold text-base font-bengali">
                তাফহীম টীকা {toBnDigits(popupNote.marker)}
              </h3>
              <button
                type="button"
                onClick={() => setPopupNote(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Close note"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 font-bengali">
              {popupNote.clauseText && (
                <div
                  className={`rounded-xl border-l-4 border-[#d4af37] px-4 py-2.5 italic text-[15px] ${
                    dark ? 'bg-[#061811]' : 'bg-[#f6f2e8]'
                  }`}
                >
                  “{popupNote.clauseText}”
                </div>
              )}
              <TafhimCommentary
                html={popupNote.html}
                fontFamily='"Hind Siliguri", "Noto Serif Bengali", serif'
                fontSize={15}
                textColor={dark ? '#e6efe9' : '#1e2b27'}
                headingColor={dark ? '#f0d784' : '#0b4b33'}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
