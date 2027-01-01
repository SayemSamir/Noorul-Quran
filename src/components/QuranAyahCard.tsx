import React, { memo } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  Copy,
  MoreHorizontal,
  NotebookPen,
  Pause,
  Pin,
  Play,
  Share2,
} from 'lucide-react';
import {
  cleanTranslationSegment,
  getTajweedColor,
  hasTafhimCommentary,
  toBnDigits,
  tokenizeTajweed,
} from '../lib/tafhimData';
import {
  AR_TAFSIR_SOURCES,
  BN_TAFSIR_SOURCES,
  EN_TAFSIR_SOURCES,
  getTafsirSourceMeta,
  getTafsirSourcesByLang,
  stripHtmlToPlainText,
  TAFSIR_LANG_META,
  type TafsirEntryResult,
  type TafsirLang,
} from '../lib/tafsirApi';
import { TRANSLATION_CATALOG } from '../lib/quranTranslations';
import type { WbwLang, WbwWord } from '../lib/wordByWordApi';
import type { AyahItem, SurahSummary, UiLang } from '../types';
import { AyahTafsirPanel } from './AyahTafsirPanel';
import { TafhimArabicText } from './TafhimArabicText';

export interface TafhimEntrySlice {
  arabic: string;
  segments: Array<[number, string, string, string]>;
}

export interface InlineNoteSlice {
  marker: string;
  clauseText: string;
  html: string;
  loading?: boolean;
  error?: string | null;
}

export interface ApiTafsirSlice {
  loading: boolean;
  entry?: TafsirEntryResult;
  error?: string | null;
}

export interface QuranAyahCardActions {
  setAyahRef: (ayahNumber: number, el: HTMLElement | null) => void;
  onPlayAyah: (ayah: AyahItem) => void;
  onOpenActionMenu: (ayah: AyahItem) => void;
  onToggleBookmark: (ayah: AyahItem) => void;
  onTogglePin?: (ayah: AyahItem) => void;
  onAddNote?: (ayah: AyahItem) => void;
  onToggleCopyMenu: (ayahNumber: number) => void;
  onCopy: (ayah: AyahItem, part: 'all' | 'ar' | 'bn' | 'en') => void;
  onShareAyah: (ayah: AyahItem) => void;
  onOpenFullTafsir: (ayahNumber: number, lang: TafsirLang, sourceId: string) => void;
  onToggleArTafsir: (ayahNumber: number) => void;
  onToggleMoreTafsirMenu: (ayahNumber: number) => void;
  onToggleExtraTafsir: (lang: 'id' | 'ru' | 'ur', ayahNumber: number) => void;
  onSelectWord: (ayahNumber: number, wordIdx: number) => void;
  onFootnoteClick: (
    ayahNumber: number,
    note: { marker: string; clauseText: string; html: string }
  ) => void;
  onToggleBnRef: (ayahNumber: number) => void;
  onToggleEnRef: (ayahNumber: number) => void;
  onChangeBnSource: (sourceId: string, ayahNumber: number) => void;
  onChangeEnSource: (sourceId: string, ayahNumber: number) => void;
  onChangeArSource: (sourceId: string, ayahNumber: number) => void;
  onChangeExtraSource: (lang: 'id' | 'ru' | 'ur', sourceId: string, ayahNumber: number) => void;
  onRetryBn: (ayahNumber: number) => void;
  onRetryEn: (ayahNumber: number) => void;
  onRetryAr: (ayahNumber: number) => void;
  onRetryExtra: (lang: 'id' | 'ru' | 'ur', ayahNumber: number) => void;
  onCloseBnPanel: (ayahNumber: number) => void;
  onCloseEnPanel: (ayahNumber: number) => void;
  onCloseArPanel: (ayahNumber: number) => void;
  onCloseExtraPanel: (lang: 'id' | 'ru' | 'ur', ayahNumber: number) => void;
  onOpenOfflineCenter?: () => void;
}

export interface QuranAyahCardProps {
  ayah: AyahItem;
  surah: SurahSummary | null;
  uiLang: UiLang;
  dark: boolean;
  cardClass: string;
  isCurrent: boolean;
  isAyahPlaying: boolean;
  activeStartWord: number | null;
  activeEndWord: number | null;
  isBookmarked: boolean;
  isPinned: boolean;
  hasPinAction: boolean;
  hasNoteAction: boolean;
  showArabic: boolean;
  showBangla: boolean;
  showEnglish: boolean;
  showTranslit: boolean;
  tajweed: boolean;
  wordByWordMode: boolean;
  showInlineGloss: boolean;
  wbwLang?: WbwLang;
  wbwLoading: boolean;
  verseWords?: WbwWord[];
  selectedWordIndex: number | null;
  tafhimEntry: TafhimEntrySlice | null;
  arabicSize: number;
  banglaSize: number;
  englishSize: number;
  arabicFontStack: string;
  banglaFontStack: string;
  bnLineHeight: number;
  enLineHeight: number;
  arLineHeight: number;
  noteStyle: 'inline' | 'popup';
  inlineNote?: InlineNoteSlice;
  bnApiState?: ApiTafsirSlice;
  enApiState?: ApiTafsirSlice;
  arApiState?: ApiTafsirSlice;
  extraIdState?: ApiTafsirSlice;
  extraRuState?: ApiTafsirSlice;
  extraUrState?: ApiTafsirSlice;
  bnTafsirSourceId: string;
  enTafsirSourceId: string;
  arTafsirSourceId: string;
  idTafsirSourceId: string;
  ruTafsirSourceId: string;
  urTafsirSourceId: string;
  selectedTranslationIds?: string[];
  extraTranslationsForAyah?: Record<string, string>;
  copiedForThisAyah: boolean;
  isShared: boolean;
  isCopyMenuOpen: boolean;
  isMoreTafsirOpen: boolean;
  actions: QuranAyahCardActions;
}

function getWbwWordMeaning(word: WbwWord, wbwLang: WbwLang, uiLang: UiLang): string {
  if (wbwLang !== 'bn' && wbwLang !== 'en') {
    if (word.meaningLocalized) return word.meaningLocalized;
  } else if (wbwLang === 'en') {
    if (word.meaningEn) return word.meaningEn;
  } else if (word.meaningBn) {
    return word.meaningBn;
  }
  return uiLang === 'bn'
    ? word.meaningBn || word.meaningEn || ''
    : word.meaningEn || word.meaningBn || '';
}

function renderArabicWordContent(wordArabic: string, tajweed: boolean, dark: boolean) {
  if (!tajweed) return wordArabic;
  const spans = tokenizeTajweed(wordArabic);
  return spans.map((sp, idx) => {
    const c = getTajweedColor(sp.rule, dark);
    return c ? (
      <span key={idx} className="nq-word-tajweed" style={{ color: c }}>
        {sp.text}
      </span>
    ) : (
      <React.Fragment key={idx}>{sp.text}</React.Fragment>
    );
  });
}

function QuranAyahCardInner({
  ayah,
  surah,
  uiLang,
  dark,
  cardClass,
  isCurrent,
  isAyahPlaying,
  activeStartWord,
  activeEndWord,
  isBookmarked,
  isPinned,
  hasPinAction,
  hasNoteAction,
  showArabic,
  showBangla,
  showEnglish,
  showTranslit,
  tajweed,
  wordByWordMode,
  showInlineGloss,
  wbwLang = 'bn',
  wbwLoading,
  verseWords,
  selectedWordIndex,
  tafhimEntry,
  arabicSize,
  banglaSize,
  englishSize,
  arabicFontStack,
  banglaFontStack,
  bnLineHeight,
  enLineHeight,
  arLineHeight,
  noteStyle,
  inlineNote,
  bnApiState,
  enApiState,
  arApiState,
  extraIdState,
  extraRuState,
  extraUrState,
  bnTafsirSourceId,
  enTafsirSourceId,
  arTafsirSourceId,
  idTafsirSourceId,
  ruTafsirSourceId,
  urTafsirSourceId,
  selectedTranslationIds,
  extraTranslationsForAyah,
  copiedForThisAyah,
  isShared,
  isCopyMenuOpen,
  isMoreTafsirOpen,
  actions,
}: QuranAyahCardProps) {
  const ayahNum = ayah.numberInSurah;
  const bnInline = noteStyle === 'inline' ? inlineNote : undefined;
  const isBnPanelOpen = Boolean(inlineNote || bnApiState);
  const bnRefLabel = surah
    ? toBnDigits(`${surah.number}:${ayahNum}`)
    : toBnDigits(ayahNum);

  const extraPanels = (
    [
      { lang: 'id' as const, state: extraIdState },
      { lang: 'ru' as const, state: extraRuState },
      { lang: 'ur' as const, state: extraUrState },
    ]
  ).filter((x) => Boolean(x.state));

  const hasBnPanel = Boolean(bnInline || bnApiState);
  const hasEnPanel = Boolean(enApiState);
  const hasArPanel = Boolean(arApiState);
  const openCount =
    Number(hasBnPanel) + Number(hasEnPanel) + Number(hasArPanel) + extraPanels.length;
  const bothOpen = openCount >= 2;

  return (
    <article
      ref={(el) => actions.setAyahRef(ayahNum, el)}
      className={`rounded-2xl border p-4 sm:p-6 lg:p-7 xl:p-8 transition-colors scroll-mt-24 ${cardClass} ${
        isCurrent
          ? dark
            ? 'border-[#d6b36a] bg-[#101b17] shadow-[0_4px_24px_rgba(0,0,0,0.45)]'
            : 'border-[#d6b36a] bg-[#f8f6f0] shadow-[0_4px_20px_rgba(214,179,106,0.18)]'
          : 'hover:border-[#d6b36a]/45 shadow-xs'
      }`}
    >
      {/* Top editorial action row: clean ayah badge + 3-dot sheet on mobile, full action strip on md+ */}
      <div className="flex items-center justify-between gap-2 pb-3 md:pb-4 border-b border-current/8">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center justify-center min-w-[2.1rem] h-7 sm:h-8 px-2.5 rounded-full bg-[var(--nq-sand)] text-[var(--nq-brand)] text-xs font-bold tabular-nums font-bengali">
            {uiLang === 'bn' ? `${toBnDigits(ayahNum)}` : `${ayahNum}`}
          </span>
          <span className="hidden sm:inline text-[11px] opacity-65 font-bengali">
            {uiLang === 'bn'
              ? `পারা ${toBnDigits(ayah.juz)} · পৃষ্ঠা ${toBnDigits(ayah.page)}`
              : `Juz ${ayah.juz} · Page ${ayah.page}`}
          </span>
          {isCurrent && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--nq-brand)]/15 text-[var(--nq-brand)] font-bengali">
              {isAyahPlaying
                ? uiLang === 'bn'
                  ? 'চলছে'
                  : 'Playing'
                : uiLang === 'bn'
                ? 'বিরত'
                : 'Paused'}
            </span>
          )}
        </div>

        {/* Mobile quick play + 3-dot sheet trigger (touch-friendly >=38px targets) */}
        <div className="flex md:hidden items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => actions.onPlayAyah(ayah)}
            aria-label={uiLang === 'bn' ? 'আয়াত শুনুন' : 'Play Ayah'}
            className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
              isCurrent && isAyahPlaying
                ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                : 'text-[var(--nq-brand)]/80 hover:bg-[var(--nq-sand)]'
            }`}
          >
            {isCurrent && isAyahPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={() => actions.onOpenActionMenu(ayah)}
            aria-label={uiLang === 'bn' ? 'আরও অপশন' : 'More ayah actions'}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>

        <div className="hidden md:flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => actions.onPlayAyah(ayah)}
            aria-label={uiLang === 'bn' ? 'আয়াত শুনুন' : 'Play Ayah'}
            title={uiLang === 'bn' ? 'আয়াত শুনুন' : 'Play Ayah'}
            className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
              isCurrent && isAyahPlaying
                ? 'bg-[#d6b36a] text-[#0b4635]'
                : dark
                ? 'hover:bg-white/10 text-[#f0d99a]'
                : 'hover:bg-[#101b17]/8 text-[#0b4635]'
            }`}
          >
            {isCurrent && isAyahPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>

          {surah && (
            <button
              type="button"
              onClick={() => actions.onToggleBookmark(ayah)}
              aria-label={uiLang === 'bn' ? 'বুকমার্ক' : 'Bookmark'}
              title={uiLang === 'bn' ? 'বুকমার্ক' : 'Bookmark'}
              className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                isBookmarked
                  ? 'text-[var(--nq-brand)]'
                  : dark
                  ? 'hover:bg-white/10 text-[#d8cbbe]'
                  : 'hover:bg-[var(--nq-sand)] text-[var(--nq-text-secondary)]'
              }`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 fill-current" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>
          )}

          {surah && hasPinAction && (
            <button
              type="button"
              onClick={() => actions.onTogglePin?.(ayah)}
              aria-label={uiLang === 'bn' ? 'পিন করুন' : 'Pin ayah'}
              title={uiLang === 'bn' ? 'পিন করুন' : 'Pin ayah'}
              className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                isPinned
                  ? 'text-[var(--nq-brand)] bg-[var(--nq-brand)]/10'
                  : dark
                  ? 'hover:bg-white/10 text-[#d8cbbe]'
                  : 'hover:bg-[var(--nq-sand)] text-[var(--nq-text-secondary)]'
              }`}
            >
              <Pin className="w-4 h-4" />
            </button>
          )}

          {surah && hasNoteAction && (
            <button
              type="button"
              onClick={() => actions.onAddNote?.(ayah)}
              aria-label={uiLang === 'bn' ? 'নোট লিখুন' : 'Add note'}
              title={uiLang === 'bn' ? 'নোট লিখুন' : 'Add note'}
              className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                dark
                  ? 'hover:bg-white/10 text-[#d8cbbe]'
                  : 'hover:bg-[var(--nq-sand)] text-[var(--nq-text-secondary)]'
              }`}
            >
              <NotebookPen className="w-4 h-4" />
            </button>
          )}

          <div className="relative" data-copy-menu-root>
            <button
              type="button"
              onClick={() => actions.onToggleCopyMenu(ayahNum)}
              aria-expanded={isCopyMenuOpen}
              aria-label={uiLang === 'bn' ? 'কপি অপশন' : 'Copy options'}
              title={
                uiLang === 'bn'
                  ? 'কপি করুন (আরবি/বাংলা/ইংরেজি)'
                  : 'Copy Arabic, Bengali, or English'
              }
              className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                dark
                  ? 'hover:bg-white/10 text-[#d8cbbe]'
                  : 'hover:bg-[#101b17]/8 text-[var(--nq-text-secondary)]'
              }`}
            >
              {copiedForThisAyah ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>

            {isCopyMenuOpen && (
              <div
                role="menu"
                className={`absolute right-0 mt-1.5 z-30 w-44 rounded-xl border shadow-xl overflow-hidden py-1 text-xs ${
                  dark
                    ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                    : 'bg-white border-[#052e24]/15 text-[#052e24]'
                }`}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => actions.onCopy(ayah, 'all')}
                  className="w-full px-3 py-2 text-left hover:bg-[#d6b36a]/15 cursor-pointer font-medium font-bengali"
                >
                  {uiLang === 'bn' ? 'সম্পূর্ণ আয়াত কপি' : 'Copy Full Ayah'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => actions.onCopy(ayah, 'ar')}
                  className="w-full px-3 py-2 text-left hover:bg-[#d6b36a]/15 cursor-pointer font-bengali"
                >
                  {uiLang === 'bn' ? 'শুধু আরবি কপি' : 'Copy Arabic'}
                </button>
                {showBangla && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => actions.onCopy(ayah, 'bn')}
                    className="w-full px-3 py-2 text-left hover:bg-[#d6b36a]/15 cursor-pointer font-bengali"
                  >
                    {uiLang === 'bn' ? 'শুধু বাংলা কপি' : 'Copy Bengali'}
                  </button>
                )}
                {showEnglish && ayah.english && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => actions.onCopy(ayah, 'en')}
                    className="w-full px-3 py-2 text-left hover:bg-[#d6b36a]/15 cursor-pointer font-bengali"
                  >
                    {uiLang === 'bn' ? 'শুধু ইংরেজি কপি' : 'Copy English'}
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => actions.onShareAyah(ayah)}
            aria-label={uiLang === 'bn' ? 'আয়াত শেয়ার করুন' : 'Share Ayah'}
            title={uiLang === 'bn' ? 'আয়াত শেয়ার করুন' : 'Share Ayah'}
            className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
              dark
                ? 'hover:bg-white/10 text-[#d8cbbe]'
                : 'hover:bg-[#101b17]/8 text-[var(--nq-text-secondary)]'
            }`}
          >
            {isShared ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              actions.onOpenFullTafsir(
                ayahNum,
                uiLang === 'en' ? 'en' : 'bn',
                uiLang === 'en' ? enTafsirSourceId : bnTafsirSourceId
              )
            }
            aria-label={uiLang === 'bn' ? 'পূর্ণ তাফসীর পড়ুন' : 'Read full Tafsir'}
            title={uiLang === 'bn' ? 'পূর্ণ তাফসীর পাঠক খুলুন' : 'Open full Tafsir reader'}
            className={`h-9 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition cursor-pointer font-bengali ${
              dark
                ? 'border-[#d6b36a]/35 bg-[#d6b36a]/12 hover:bg-[#d6b36a]/22 text-[#f0d99a]'
                : 'border-[#052e24]/20 bg-[#f6f1e4] hover:bg-[#ebe3ce] text-[#052e24]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{uiLang === 'bn' ? 'তাফসীর' : 'Tafsir'}</span>
          </button>

          <button
            type="button"
            onClick={() => actions.onToggleArTafsir(ayahNum)}
            aria-expanded={Boolean(arApiState)}
            aria-label={uiLang === 'bn' ? 'আরবি তাফসীর খুলুন' : 'Open Arabic Tafsir'}
            title={uiLang === 'bn' ? 'আরবি তাফসীর (১০টি গ্রন্থ)' : 'Arabic Tafsir (10 books)'}
            className={`h-9 px-2 rounded-xl border text-[11px] font-bold font-arabic transition cursor-pointer ${
              arApiState
                ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                : dark
                ? 'border-white/15 hover:bg-white/10 text-[#f0d99a]'
                : 'border-[#052e24]/15 hover:bg-[#052e24]/8 text-[#0b4635]'
            }`}
          >
            تفسير
          </button>

          <div className="relative" data-more-tafsir-root>
            <button
              type="button"
              onClick={() => actions.onToggleMoreTafsirMenu(ayahNum)}
              aria-expanded={isMoreTafsirOpen}
              aria-label={
                uiLang === 'bn'
                  ? 'অন্যান্য ভাষার তাফসীর (ইন্দোনেশিয়ান, রাশিয়ান, উর্দু)'
                  : 'More Tafsir languages (ID, RU, UR)'
              }
              title={
                uiLang === 'bn'
                  ? 'আরও তাফসীর (ID · RU · UR)'
                  : 'More Tafsirs (ID · RU · UR)'
              }
              className={`h-9 px-2 rounded-xl border text-[10px] font-bold transition cursor-pointer ${
                extraIdState || extraRuState || extraUrState || isMoreTafsirOpen
                  ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                  : dark
                  ? 'border-white/15 hover:bg-white/10 text-[#f0d99a]'
                  : 'border-[#052e24]/15 hover:bg-[#052e24]/8 text-[#0b4635]'
              }`}
            >
              +ID/UR
            </button>
            {isMoreTafsirOpen && (
              <div
                className={`absolute right-0 top-10 z-30 min-w-[170px] rounded-xl border shadow-xl p-1.5 space-y-1 font-bengali ${
                  dark
                    ? 'bg-[#0b1612] border-[#d6b36a]/35 text-[#f5f2ea]'
                    : 'bg-white border-[#052e24]/15 text-[#052e24]'
                }`}
              >
                {(['id', 'ru', 'ur'] as const).map((lc) => {
                  const isOpen =
                    lc === 'id'
                      ? Boolean(extraIdState)
                      : lc === 'ru'
                      ? Boolean(extraRuState)
                      : Boolean(extraUrState);
                  const lMeta = TAFSIR_LANG_META[lc];
                  return (
                    <button
                      key={lc}
                      type="button"
                      onClick={() => actions.onToggleExtraTafsir(lc, ayahNum)}
                      className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition ${
                        isOpen
                          ? 'bg-[#052e24] text-[#f0d99a]'
                          : dark
                          ? 'hover:bg-white/10'
                          : 'hover:bg-[#f8f6f0]'
                      }`}
                    >
                      <span>{uiLang === 'bn' ? lMeta.labelBn : lMeta.labelEn}</span>
                      <span className="text-[10px] opacity-75">
                        {lMeta.badge}
                        {isOpen ? ' ✓' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Arabic Text: Word-by-Word Tile View, Inline Word-Highlighted Reading View, or Plain Fallback */}
      {showArabic &&
        (wordByWordMode && verseWords && verseWords.length > 0 ? (
          <div className="pt-5 pb-4 space-y-2">
            <div
              dir="rtl"
              lang="ar"
              className="flex flex-wrap gap-x-2 gap-y-3 items-start justify-start max-w-full"
            >
              {verseWords.map((word, wIdx) => {
                const isWordSelected = selectedWordIndex === wIdx;
                const isWordHighlighted =
                  activeStartWord != null &&
                  activeEndWord != null &&
                  word.position >= activeStartWord &&
                  word.position <= activeEndWord;

                const localizedMeaning = getWbwWordMeaning(word, wbwLang, uiLang);

                return (
                  <button
                    key={`${ayahNum}-w-${word.position}`}
                    type="button"
                    data-active-word={isWordHighlighted ? 'true' : undefined}
                    onClick={() => actions.onSelectWord(ayahNum, wIdx)}
                    title={
                      uiLang === 'bn'
                        ? `${localizedMeaning} — বিস্তারিত দেখতে ক্লিক করুন`
                        : `${localizedMeaning} — tap for details`
                    }
                    className={`nq-word-tile group flex flex-col items-center rounded-xl px-2 py-1 transition-colors cursor-pointer border max-w-full ${
                      isWordHighlighted
                        ? 'nq-word-active'
                        : isWordSelected
                        ? 'bg-[#d6b36a]/25 border-[#d6b36a] shadow-xs'
                        : dark
                        ? 'border-transparent hover:bg-white/10 hover:border-[#d6b36a]/35'
                        : 'border-transparent hover:bg-[#101b17]/6 hover:border-[#052e24]/25'
                    }`}
                  >
                    <span
                      dir="rtl"
                      lang="ar"
                      style={{
                        fontFamily: arabicFontStack,
                        fontSize: `${arabicSize}px`,
                        lineHeight: Math.max(1.85, arLineHeight * 0.85),
                        letterSpacing: 0,
                        fontSynthesis: 'none',
                        fontSynthesisWeight: 'none',
                        fontSynthesisStyle: 'none',
                        fontFeatureSettings:
                          '"kern" 1, "liga" 1, "clig" 1, "calt" 1, "rlig" 1, "mark" 1, "mkmk" 1, "curs" 1',
                      }}
                      className={`font-arabic font-normal ${
                        isWordHighlighted
                          ? 'text-current'
                          : dark
                          ? 'text-[#f8f3e6] group-hover:text-[#f0d99a]'
                          : 'text-[#052e24] group-hover:text-[#0b4635]'
                      }`}
                    >
                      {tajweed ? renderArabicWordContent(word.arabic, true, dark) : word.arabic}
                    </span>
                    {showInlineGloss && (
                      <span
                        dir={wbwLang === 'ur' ? 'rtl' : 'ltr'}
                        lang={wbwLang}
                        style={wbwLang === 'bn' ? { fontFamily: banglaFontStack } : undefined}
                        className="text-[11px] leading-[1.5] opacity-80 mt-1 max-w-[120px] text-center font-bengali"
                      >
                        {localizedMeaning || (uiLang === 'bn' ? 'অর্থ নেই' : 'N/A')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {!wbwLoading && (
              <p className="text-[11.5px] text-[var(--nq-muted)] font-bengali text-right">
                {uiLang === 'bn'
                  ? 'যেকোনো আরবি শব্দে ক্লিক করুন — অর্থ, উচ্চারণ, মূল শব্দ ও অডিও'
                  : 'Tap any Arabic word for meaning, transliteration, root word & audio'}
              </p>
            )}
          </div>
        ) : verseWords && verseWords.length > 0 ? (
          <div className="pt-5 pb-4 max-w-full">
            <p
              dir="rtl"
              lang="ar"
              style={{
                fontFamily: arabicFontStack,
                fontSize: `${arabicSize}px`,
                color: dark ? '#f8f3e6' : '#052e24',
                textAlign: 'right',
                lineHeight: arLineHeight,
                letterSpacing: 0,
                fontSynthesisWeight: 'none',
                fontSynthesis: 'none',
                fontSynthesisStyle: 'none',
                fontFeatureSettings:
                  '"kern" 1, "liga" 1, "clig" 1, "calt" 1, "rlig" 1, "mark" 1, "mkmk" 1, "curs" 1',
              }}
              className="font-arabic font-normal not-italic tracking-normal select-text break-words"
            >
              {verseWords.map((word, wIdx) => {
                const isWordHighlighted =
                  activeStartWord != null &&
                  activeEndWord != null &&
                  word.position >= activeStartWord &&
                  word.position <= activeEndWord;
                const isWordSelected = selectedWordIndex === wIdx;
                const hoverHint =
                  getWbwWordMeaning(word, wbwLang, uiLang) ||
                  (uiLang === 'bn' ? 'অর্থ দেখুন' : 'Tap for word meaning');

                return (
                  <React.Fragment key={`${ayahNum}-iw-${word.position}`}>
                    <button
                      type="button"
                      data-active-word={isWordHighlighted ? 'true' : undefined}
                      onClick={() => actions.onSelectWord(ayahNum, wIdx)}
                      title={hoverHint}
                      aria-label={`${word.arabic}${hoverHint ? ` — ${hoverHint}` : ''}`}
                      className={`nq-word-inline font-normal not-italic ${
                        isWordHighlighted
                          ? 'nq-word-active'
                          : isWordSelected
                          ? 'border-[#d6b36a] bg-[#d6b36a]/20'
                          : ''
                      }`}
                    >
                      {tajweed ? renderArabicWordContent(word.arabic, true, dark) : word.arabic}
                    </button>
                    {wIdx < verseWords.length - 1 ? ' ' : ''}
                  </React.Fragment>
                );
              })}
            </p>
          </div>
        ) : (
          <TafhimArabicText
            text={tafhimEntry?.arabic || ayah.arabic}
            tajweed={tajweed}
            isDark={dark}
            fontFamily={arabicFontStack}
            fontSize={arabicSize}
            lineHeight={arLineHeight}
            color={dark ? '#f8f3e6' : '#052e24'}
            align="right"
            className="pt-5 pb-4"
          />
        ))}

      {/* Transliteration */}
      {(showTranslit || showBangla || showEnglish) && (
        <div className="border-t border-current/8 pt-4" />
      )}
      {showTranslit && ayah.transliteration && (
        <p
          style={{ lineHeight: enLineHeight }}
          className="text-sm italic text-[var(--nq-text-secondary)] pb-3"
        >
          {ayah.transliteration}
        </p>
      )}

      {/* Stacked Multi-Translations Display (matching IRD Foundation Al Quran layout) */}
      {(() => {
        const hasMulti = (selectedTranslationIds?.length ?? 0) > 1;

        // Render English if enabled
        const englishBlock = showEnglish && ayah.english && (
          <div key="tr-en-sahih" className="space-y-1 pb-3">
            {hasMulti && (
              <p className="text-xs font-semibold font-bengali text-[#0b4635] dark:text-[#f0d99a] opacity-90">
                {uiLang === 'bn' ? 'সহীহ ইন্টারন্যাশনাল (Sahih International)' : 'Sahih International'}
              </p>
            )}
            <p
              style={{
                fontSize: `${englishSize}px`,
                lineHeight: enLineHeight,
              }}
              className={dark ? 'text-[#c2ccc4]' : 'text-[#052e24]/85'}
            >
              <span>{ayah.english}</span>
              <button
                type="button"
                data-tafsir-en-ref={surah ? `${surah.number}:${ayahNum}` : String(ayahNum)}
                aria-expanded={Boolean(enApiState)}
                aria-label={`Open English Tafsir for Ayah ${surah ? `${surah.number}:${ayahNum}` : ayahNum}`}
                title={`Open English Tafsir (${surah ? `${surah.number}:${ayahNum}` : ayahNum})`}
                onClick={() => actions.onToggleEnRef(ayahNum)}
                className={`tafsir-ref-badge border tabular-nums ${
                  Boolean(enApiState)
                    ? 'bg-[#8a6a1f] border-[#8a6a1f] text-white shadow-xs'
                    : dark
                    ? 'bg-[#d6b36a]/15 border-[#d6b36a]/55 text-[#f0d99a] hover:bg-[#d6b36a]/28'
                    : 'bg-[#f8f3e4] border-[#c9a227]/80 text-[#6d570f] hover:bg-[#efe4c3]'
                }`}
              >
                {surah ? `${surah.number}:${ayahNum}` : String(ayahNum)}
              </button>
            </p>
          </div>
        );

        // Render Primary Bangla (Muhiuddin Khan / Tafhim) if enabled
        const banglaPrimaryBlock = showBangla && (
          <div key="tr-bn-bengali" className="space-y-1 pb-3">
            {hasMulti && (
              <p className="text-xs font-semibold font-bengali text-[#0b4635] dark:text-[#f0d99a] opacity-90">
                {uiLang === 'bn' ? 'মুহিউদ্দীন খান' : 'Muhiuddin Khan (Bangla)'}
              </p>
            )}
            {tafhimEntry && tafhimEntry.segments.length > 0 ? (
              <div
                style={{
                  fontFamily: banglaFontStack,
                  fontSize: `${banglaSize}px`,
                  lineHeight: bnLineHeight,
                }}
                className={dark ? 'text-emerald-50/92' : 'text-[#052e24]'}
              >
                {tafhimEntry.segments.map((seg, idx) => {
                  const txt = cleanTranslationSegment(seg[1]);
                  const marker = String(seg[2] || '').trim();
                  const html = String(seg[3] || '').trim();
                  const hasNote = hasTafhimCommentary(html);
                  const displayMarker = marker || '*';
                  const isActive =
                    !!inlineNote &&
                    inlineNote.marker === displayMarker &&
                    inlineNote.html === html;
                  return (
                    <React.Fragment key={`${ayahNum}-s-${idx}`}>
                      <span>{txt}</span>
                      {hasNote && (
                        <button
                          type="button"
                          aria-expanded={isActive}
                          aria-label={`বাংলা তাফসীর টীকা ${displayMarker} (${bnRefLabel})`}
                          title={`টীকা ${displayMarker} — বাংলা তাফসীর দেখুন`}
                          onClick={() =>
                            actions.onFootnoteClick(ayahNum, {
                              marker: displayMarker,
                              clauseText: txt,
                              html,
                            })
                          }
                          className={`tafhim-badge border ${
                            isActive
                              ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a] shadow-xs'
                              : dark
                              ? 'bg-[#d6b36a]/15 border-[#d6b36a]/65 text-[#f0d99a] hover:bg-[#d6b36a]/28'
                              : 'bg-[#f8f3e4] border-[#c9a227] text-[#6d570f] hover:bg-[#efe4c3]'
                          }`}
                        >
                          {displayMarker}
                        </button>
                      )}
                      {idx < tafhimEntry.segments.length - 1 ? ' ' : ''}
                    </React.Fragment>
                  );
                })}
                <button
                  type="button"
                  data-tafsir-bn-ref={`${surah?.number}:${ayahNum}`}
                  aria-expanded={isBnPanelOpen}
                  aria-label={`বাংলা তাফসীর খুলুন: আয়াত ${bnRefLabel}`}
                  title={`বাংলা তাফসীর দেখুন (${bnRefLabel})`}
                  onClick={() => actions.onToggleBnRef(ayahNum)}
                  className={`tafsir-ref-badge border font-bengali tabular-nums ${
                    isBnPanelOpen
                      ? 'bg-[#052e24] border-[#052e24] text-[#f0d99a] shadow-xs'
                      : dark
                      ? 'bg-emerald-900/35 border-emerald-400/45 text-emerald-200 hover:bg-emerald-900/55'
                      : 'bg-[#eef4f1] border-[#0b4635]/35 text-[#0b4635] hover:bg-[#dfece6]'
                  }`}
                >
                  {bnRefLabel}
                </button>
              </div>
            ) : ayah.bangla ? (
              <p
                style={{
                  fontFamily: banglaFontStack,
                  fontSize: `${banglaSize}px`,
                  lineHeight: bnLineHeight,
                }}
                className={dark ? 'text-emerald-50/90' : 'text-[#052e24]'}
              >
                <span>{ayah.bangla}</span>
                <button
                  type="button"
                  data-tafsir-bn-ref={`${surah?.number}:${ayahNum}`}
                  aria-expanded={isBnPanelOpen}
                  aria-label={`বাংলা তাফসীর খুলুন: আয়াত ${bnRefLabel}`}
                  title={`বাংলা তাফসীর দেখুন (${bnRefLabel})`}
                  onClick={() => actions.onToggleBnRef(ayahNum)}
                  className={`tafsir-ref-badge border font-bengali tabular-nums ${
                    isBnPanelOpen
                      ? 'bg-[#052e24] border-[#052e24] text-[#f0d99a] shadow-xs'
                      : dark
                      ? 'bg-emerald-900/35 border-emerald-400/45 text-emerald-200 hover:bg-emerald-900/55'
                      : 'bg-[#eef4f1] border-[#0b4635]/35 text-[#0b4635] hover:bg-[#dfece6]'
                  }`}
                >
                  {bnRefLabel}
                </button>
              </p>
            ) : null}
          </div>
        );

        // Additional selected translations (e.g. Fozlur Rahman, Abu Bakar Zakaria, Mujibur Rahman, etc.)
        const extraBlocks =
          selectedTranslationIds &&
          selectedTranslationIds
            .filter((id) => id !== 'bn.bengali' && id !== 'en.sahih')
            .map((edId) => {
              const meta = TRANSLATION_CATALOG.find((t) => t.id === edId);
              const txt = extraTranslationsForAyah?.[edId];
              if (!txt) return null;
              const isBnLang = meta?.lang === 'bn';
              return (
                <div key={`tr-extra-${edId}`} className="pb-3 space-y-1">
                  <p className="text-xs font-semibold font-bengali text-[#0b4635] dark:text-[#f0d99a] opacity-90">
                    {uiLang === 'bn' ? meta?.nameBn || meta?.translatorBn : meta?.nameEn || meta?.translatorEn}
                  </p>
                  <p
                    dir={meta?.lang === 'ur' || meta?.lang === 'ar' ? 'rtl' : 'ltr'}
                    style={{
                      fontFamily: isBnLang ? banglaFontStack : undefined,
                      fontSize: `${isBnLang ? banglaSize : englishSize}px`,
                      lineHeight: isBnLang ? bnLineHeight : enLineHeight,
                    }}
                    className={dark ? 'text-[#e5d9cc]' : 'text-[#1f1915]/90'}
                  >
                    {txt}
                  </p>
                </div>
              );
            });

        return (
          <>
            {englishBlock}
            {banglaPrimaryBlock}
            {extraBlocks}
          </>
        );
      })()}

      {/* Independent Expandable Multilingual Tafsir Panels */}
      {surah && openCount > 0 && (() => {
        const bnMeta = getTafsirSourceMeta(bnTafsirSourceId);
        const enMeta = getTafsirSourceMeta(enTafsirSourceId);
        const arMeta = getTafsirSourceMeta(arTafsirSourceId);

        return (
          <div
            className={`mt-4 grid gap-4 items-start ${
              bothOpen ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {hasBnPanel && (
              <AyahTafsirPanel
                lang="bn"
                dark={dark}
                surahName={surah.englishName}
                surahNumber={surah.number}
                ayahNumber={ayahNum}
                verseRangeLabel={bnApiState?.entry?.verseRangeLabel}
                bookName={
                  bnApiState?.entry?.bookName ||
                  bnMeta?.name ||
                  'তাফহীমুল কুরআন (অফলাইন)'
                }
                author={
                  bnApiState?.entry?.author ||
                  bnMeta?.author ||
                  "সাইয়েদ আবুল আ'লা মওদুদী"
                }
                provider={
                  bnApiState?.entry?.provider ||
                  bnMeta?.provider ||
                  'অফলাইন ডাটাবেস (Tafhimul Quran)'
                }
                markerLabel={bnInline?.marker || undefined}
                clauseText={bnInline?.clauseText || undefined}
                html={bnApiState ? bnApiState.entry?.html || '' : bnInline?.html || ''}
                plainText={
                  bnApiState
                    ? bnApiState.entry?.plainText || ''
                    : stripHtmlToPlainText(bnInline?.html || '')
                }
                fontFamily={banglaFontStack}
                baseFontSize={Math.max(14, banglaSize - 1)}
                loading={Boolean(bnApiState?.loading || bnInline?.loading)}
                error={bnApiState?.error ?? bnInline?.error ?? null}
                errorMessage={bnInline?.error ?? undefined}
                unavailable={
                  bnApiState
                    ? bnApiState.entry?.status === 'unavailable'
                    : Boolean(
                        bnInline &&
                          !bnInline.loading &&
                          !bnInline.error &&
                          !hasTafhimCommentary(bnInline.html)
                      )
                }
                unavailableMessage={
                  !bnApiState
                    ? 'এই আয়াতে তাফহীমুল কুরআনে আলাদা কোনো টীকা নেই। নিচের যেকোনো যাচাইকৃত বাংলা তাফসীর থেকে ব্যাখ্যা পড়ুন:'
                    : undefined
                }
                availableSources={BN_TAFSIR_SOURCES}
                selectedSourceId={bnTafsirSourceId}
                fromOffline={
                  bnTafsirSourceId === 'bn-tafhim' || Boolean(bnApiState?.entry?.fromOffline)
                }
                onOpenOfflineCenter={actions.onOpenOfflineCenter}
                onOpenFullReader={() =>
                  actions.onOpenFullTafsir(ayahNum, 'bn', bnTafsirSourceId)
                }
                onChangeSource={(nextId) => actions.onChangeBnSource(nextId, ayahNum)}
                onRetry={() => actions.onRetryBn(ayahNum)}
                onClose={() => actions.onCloseBnPanel(ayahNum)}
              />
            )}

            {hasEnPanel && enApiState && (
              <AyahTafsirPanel
                lang="en"
                dark={dark}
                surahName={surah.englishName}
                surahNumber={surah.number}
                ayahNumber={ayahNum}
                verseRangeLabel={enApiState.entry?.verseRangeLabel}
                bookName={
                  enApiState.entry?.bookName ||
                  enMeta?.name ||
                  'Tafsir Ibn Kathir (Abridged)'
                }
                author={
                  enApiState.entry?.author ||
                  enMeta?.author ||
                  'Hafiz Ibn Kathir'
                }
                provider={
                  enApiState.entry?.provider ||
                  enMeta?.provider ||
                  'Quran.com API'
                }
                html={enApiState.entry?.html || ''}
                plainText={enApiState.entry?.plainText || ''}
                fontFamily="var(--font-sans)"
                baseFontSize={Math.max(14, englishSize - 1)}
                loading={enApiState.loading}
                error={enApiState.error ?? null}
                unavailable={enApiState.entry?.status === 'unavailable'}
                availableSources={EN_TAFSIR_SOURCES}
                selectedSourceId={enTafsirSourceId}
                fromOffline={Boolean(enApiState.entry?.fromOffline)}
                onOpenOfflineCenter={actions.onOpenOfflineCenter}
                onOpenFullReader={() =>
                  actions.onOpenFullTafsir(ayahNum, 'en', enTafsirSourceId)
                }
                onChangeSource={(nextId) => actions.onChangeEnSource(nextId, ayahNum)}
                onRetry={() => actions.onRetryEn(ayahNum)}
                onClose={() => actions.onCloseEnPanel(ayahNum)}
              />
            )}

            {hasArPanel && arApiState && (
              <AyahTafsirPanel
                lang="ar"
                dark={dark}
                surahName={surah.englishName}
                surahNumber={surah.number}
                ayahNumber={ayahNum}
                verseRangeLabel={arApiState.entry?.verseRangeLabel}
                bookName={
                  arApiState.entry?.bookName ||
                  arMeta?.name ||
                  'التفسير الميسر — আল-মুয়াসসার'
                }
                author={
                  arApiState.entry?.author ||
                  arMeta?.author ||
                  'مجمع الملك فهد'
                }
                provider={
                  arApiState.entry?.provider ||
                  arMeta?.provider ||
                  'Tafsir API (jsDelivr)'
                }
                html={arApiState.entry?.html || ''}
                plainText={arApiState.entry?.plainText || ''}
                fontFamily={arabicFontStack}
                baseFontSize={Math.max(16, arabicSize - 6)}
                loading={arApiState.loading}
                error={arApiState.error ?? null}
                unavailable={arApiState.entry?.status === 'unavailable'}
                availableSources={AR_TAFSIR_SOURCES}
                selectedSourceId={arTafsirSourceId}
                fromOffline={Boolean(arApiState.entry?.fromOffline)}
                onOpenOfflineCenter={actions.onOpenOfflineCenter}
                onOpenFullReader={() =>
                  actions.onOpenFullTafsir(ayahNum, 'ar', arTafsirSourceId)
                }
                onChangeSource={(nextId) => actions.onChangeArSource(nextId, ayahNum)}
                onRetry={() => actions.onRetryAr(ayahNum)}
                onClose={() => actions.onCloseArPanel(ayahNum)}
              />
            )}

            {extraPanels.map(({ lang: lc, state }) => {
              if (!state) return null;
              const selectedId =
                lc === 'id'
                  ? idTafsirSourceId
                  : lc === 'ru'
                  ? ruTafsirSourceId
                  : urTafsirSourceId;
              const meta = getTafsirSourceMeta(selectedId);
              const sources = getTafsirSourcesByLang(lc);
              return (
                <AyahTafsirPanel
                  key={`${lc}-${ayahNum}`}
                  lang={lc}
                  dark={dark}
                  surahName={surah.englishName}
                  surahNumber={surah.number}
                  ayahNumber={ayahNum}
                  verseRangeLabel={state.entry?.verseRangeLabel}
                  bookName={state.entry?.bookName || meta?.name || TAFSIR_LANG_META[lc].nativeLabel}
                  author={state.entry?.author || meta?.author || ''}
                  provider={state.entry?.provider || meta?.provider || 'QuranMazid'}
                  html={state.entry?.html || ''}
                  plainText={state.entry?.plainText || ''}
                  fontFamily={lc === 'ur' ? arabicFontStack : 'var(--font-sans)'}
                  baseFontSize={
                    lc === 'ur'
                      ? Math.max(15, arabicSize - 7)
                      : Math.max(14, englishSize - 1)
                  }
                  loading={state.loading}
                  error={state.error ?? null}
                  unavailable={state.entry?.status === 'unavailable'}
                  availableSources={sources}
                  selectedSourceId={selectedId}
                  fromOffline={Boolean(state.entry?.fromOffline)}
                  onOpenOfflineCenter={actions.onOpenOfflineCenter}
                  onOpenFullReader={() => actions.onOpenFullTafsir(ayahNum, lc, selectedId)}
                  onChangeSource={(nextId) => actions.onChangeExtraSource(lc, nextId, ayahNum)}
                  onRetry={() => actions.onRetryExtra(lc, ayahNum)}
                  onClose={() => actions.onCloseExtraPanel(lc, ayahNum)}
                />
              );
            })}
          </div>
        );
      })()}
    </article>
  );
}

export const QuranAyahCard = memo(QuranAyahCardInner);
