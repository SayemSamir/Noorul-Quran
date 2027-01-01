import React from 'react';
import {
  BookOpen,
  ChevronsUpDown,
  Languages,
  Pause,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AppSettingsPrefs } from '../lib/quranCollections';
import type {
  ArabicFontOption,
  BanglaFontOption,
  LineSpacingOption,
  ReadingPrefs,
} from '../lib/readingPrefs';
import {
  BN_TAFSIR_SOURCES,
  loadSelectedTafsirSourceId,
  saveSelectedTafsirSourceId,
} from '../lib/tafsirApi';
import { loadTafhimPrefs, saveTafhimPrefs } from '../lib/tafhimData';
import { toBnDigits } from '../lib/quranMeta';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { UiLang } from '../types';

export function ReaderBottomToolbar({
  uiLang,
  isPlaying,
  showTranslation,
  onOpenJump,
  onToggleTranslation,
  onTogglePlay,
  onOpenTafsirCenter,
  onOpenQuickTools,
}: {
  uiLang: UiLang;
  isPlaying: boolean;
  showTranslation: boolean;
  onOpenJump: () => void;
  onToggleTranslation: () => void;
  onTogglePlay: () => void;
  onOpenTafsirCenter: () => void;
  onOpenQuickTools: () => void;
}) {
  const bn = uiLang === 'bn';
  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-30 pb-[env(safe-area-inset-bottom)] bg-[var(--nq-sand)]/95 backdrop-blur-md border-t border-[var(--nq-border)] shadow-[0_-4px_18px_rgba(31,25,21,0.08)]">
      <div className="grid grid-cols-5 items-center gap-2 px-3 py-2">
        <button
          type="button"
          onClick={onOpenJump}
          aria-label={bn ? 'আয়াতে যান' : 'Jump to Ayah'}
          className="h-11 rounded-full border border-[var(--nq-border)] bg-[var(--nq-bg)]/85 hover:bg-[var(--nq-surface)] text-[var(--nq-brand)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
        >
          <ChevronsUpDown className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleTranslation}
          aria-label={bn ? 'অনুবাদ টগল' : 'Toggle Translation'}
          className={`h-11 rounded-full border flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
            showTranslation
              ? 'border-[var(--nq-brand)] bg-[var(--nq-brand)]/10 text-[var(--nq-brand)]'
              : 'border-[var(--nq-border)] bg-[var(--nq-bg)]/85 text-[var(--nq-muted)]'
          }`}
        >
          <Languages className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? (bn ? 'বিরতি' : 'Pause') : bn ? 'তিলাওয়াত চালান' : 'Play'}
          className="h-11 rounded-full border border-[var(--nq-brand)]/35 bg-[var(--nq-bg)] text-[var(--nq-brand)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-xs"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
        </button>

        <button
          type="button"
          onClick={onOpenTafsirCenter}
          aria-label={bn ? 'তাফসীর ও অফলাইন' : 'Tafsir & Offline'}
          className="h-11 rounded-full border border-[var(--nq-border)] bg-[var(--nq-bg)]/85 text-[var(--nq-brand)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
        >
          <BookOpen className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onOpenQuickTools}
          aria-label={bn ? 'কুইক টুলস' : 'Quick Tools'}
          className="h-11 rounded-full border border-[var(--nq-border)] bg-[var(--nq-bg)]/85 text-[var(--nq-brand)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

export function QuickToolsDrawer({
  open,
  onClose,
  uiLang,
  readingPrefs,
  onChangeReadingPrefs,
  appSettings,
  onChangeAppSettings,
  selectedTranslationIds,
  onOpenTranslationsManager,
  onOpenTajweedGuide,
  onOpenFullSettings,
}: {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
  readingPrefs: ReadingPrefs;
  onChangeReadingPrefs: (next: ReadingPrefs) => void;
  appSettings: AppSettingsPrefs;
  onChangeAppSettings: (next: AppSettingsPrefs) => void;
  selectedTranslationIds?: string[];
  onOpenTranslationsManager?: () => void;
  onOpenTajweedGuide?: () => void;
  onOpenFullSettings: () => void;
}) {
  const bn = uiLang === 'bn';
  const [openSec, setOpenSec] = React.useState<'view' | 'wbw' | 'font' | null>('view');
  const [bnTafsirId, setBnTafsirId] = React.useState(() => loadSelectedTafsirSourceId('bn'));
  const drawerRef = React.useRef<HTMLElement | null>(null);

  useDialogA11y(open, drawerRef, onClose);

  if (!open) return null;

  const wbwLanguageOptions: Array<{ code: AppSettingsPrefs['wbwLang']; label: string }> = [
    { code: 'bn', label: 'বাংলা (Bangla)' },
    { code: 'en', label: 'English' },
    { code: 'ar' as never, label: '' },
  ].filter((x) => x.label) as Array<{ code: AppSettingsPrefs['wbwLang']; label: string }>;

  const allWbwLanguages: Array<{ code: AppSettingsPrefs['wbwLang']; label: string }> = [
    { code: 'bn', label: 'বাংলা (Bangla)' },
    { code: 'en', label: 'English' },
    { code: 'de', label: 'Deutsch (German)' },
    { code: 'hi', label: 'हिन्दी (Hindi)' },
    { code: 'id', label: 'Bahasa Indonesia' },
    { code: 'ru', label: 'Русский (Russian)' },
    { code: 'ta', label: 'தமிழ் (Tamil)' },
    { code: 'tr', label: 'Türkçe (Turkish)' },
    { code: 'ur', label: 'اردو (Urdu)' },
  ];
  void wbwLanguageOptions;

  const ToggleRow = ({
    label,
    checked,
    onToggle,
  }: {
    label: string;
    checked: boolean;
    onToggle: () => void;
  }) => (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-sm font-semibold font-bengali text-[var(--nq-text)]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center cursor-pointer ${
          checked ? 'bg-[var(--nq-brand)] justify-end' : 'bg-[var(--nq-sand-strong)] justify-start'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
      </button>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={bn ? 'কুইক টুলস' : 'Quick Tools'}
      className="fixed inset-0 z-[70] flex justify-end"
    >
      <button
        type="button"
        aria-label={bn ? 'বন্ধ করুন' : 'Close'}
        onClick={onClose}
        className="absolute inset-0 bg-black/45 cursor-pointer"
      />
      <aside
        ref={drawerRef}
        className="nq-slide-right relative z-10 h-full w-[84vw] max-w-[340px] bg-[var(--nq-bg)] border-l border-[var(--nq-border)] shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-3.5 bg-[var(--nq-sand)]/80 border-b border-[var(--nq-border)] flex items-center justify-between">
          <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
            {bn ? 'কুইক টুলস' : 'Quick Tools'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand-strong)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 divide-y divide-[var(--nq-border)]/75 font-bengali">
          {/* Section 1: View Settings */}
          <div className="py-2">
            <button
              type="button"
              aria-expanded={openSec === 'view'}
              onClick={() => setOpenSec((s) => (s === 'view' ? null : 'view'))}
              className="w-full py-2 flex items-center justify-between text-left font-bold text-sm text-[var(--nq-text)] cursor-pointer"
            >
              <span>{bn ? 'ভিউ সেটিংস' : 'View Settings'}</span>
              <span className="text-xs text-[var(--nq-brand)]">{openSec === 'view' ? '−' : '+'}</span>
            </button>
            {openSec === 'view' && (
              <div className="pt-1 pb-2 space-y-1.5">
                <ToggleRow
                  label={bn ? 'আরবি দেখুন' : 'Show Arabic'}
                  checked={appSettings.showArabic}
                  onToggle={() =>
                    onChangeAppSettings({ ...appSettings, showArabic: !appSettings.showArabic })
                  }
                />
                <ToggleRow
                  label={bn ? 'অনুবাদ দেখুন' : 'Show Translation'}
                  checked={appSettings.showTranslation}
                  onToggle={() =>
                    onChangeAppSettings({
                      ...appSettings,
                      showTranslation: !appSettings.showTranslation,
                    })
                  }
                />
                <ToggleRow
                  label={bn ? 'বাংলা অনুবাদ' : 'Bangla Translation'}
                  checked={appSettings.showBanglaTranslation}
                  onToggle={() =>
                    onChangeAppSettings({
                      ...appSettings,
                      showBanglaTranslation: !appSettings.showBanglaTranslation,
                      showTranslation: !appSettings.showBanglaTranslation
                        ? true
                        : appSettings.showEnglishTranslation,
                    })
                  }
                />
                <ToggleRow
                  label={bn ? 'ইংরেজি অনুবাদ' : 'English Translation'}
                  checked={appSettings.showEnglishTranslation}
                  onToggle={() =>
                    onChangeAppSettings({
                      ...appSettings,
                      showEnglishTranslation: !appSettings.showEnglishTranslation,
                      showTranslation: !appSettings.showEnglishTranslation
                        ? true
                        : appSettings.showBanglaTranslation,
                    })
                  }
                />
                <ToggleRow
                  label={bn ? 'আরবি উচ্চারণ' : 'Transliteration'}
                  checked={appSettings.showTransliteration}
                  onToggle={() =>
                    onChangeAppSettings({
                      ...appSettings,
                      showTransliteration: !appSettings.showTransliteration,
                    })
                  }
                />
                <ToggleRow
                  label={bn ? 'তাজবীদের কালার' : 'Tajweed Colors'}
                  checked={appSettings.tajweedColors}
                  onToggle={() =>
                    onChangeAppSettings({
                      ...appSettings,
                      tajweedColors: !appSettings.tajweedColors,
                    })
                  }
                />
                {onOpenTajweedGuide && (
                  <div className="flex justify-end -mt-1 pb-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTajweedGuide();
                      }}
                      className="text-[11.5px] font-semibold text-[var(--nq-brand)] hover:underline inline-flex items-center gap-1 font-bengali cursor-pointer"
                    >
                      {bn ? 'তাজবীদ ও ওয়াক্‌ফ গাইড দেখুন →' : 'View Tajweed & Waqf Guide →'}
                    </button>
                  </div>
                )}
                <ToggleRow
                  label={bn ? 'অডিও ফলো-অ্যালং' : 'Auto-scroll Audio'}
                  checked={readingPrefs.autoScrollFollow}
                  onToggle={() =>
                    onChangeReadingPrefs({
                      ...readingPrefs,
                      autoScrollFollow: !readingPrefs.autoScrollFollow,
                    })
                  }
                />
                <div className="pt-1 space-y-1">
                  <span className="text-xs font-semibold text-[var(--nq-text-secondary)] block">
                    {bn ? 'টীকা দেখানোর ধরন' : 'Tafsir Note Display'}
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)]/70">
                    {(['popup', 'inline'] as const).map((styleOpt) => (
                      <button
                        key={styleOpt}
                        type="button"
                        onClick={() => {
                          onChangeAppSettings({ ...appSettings, noteStyle: styleOpt });
                          const cur = loadTafhimPrefs();
                          saveTafhimPrefs({ ...cur, noteStyle: styleOpt });
                        }}
                        className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          appSettings.noteStyle === styleOpt
                            ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                            : 'text-[var(--nq-text-secondary)] hover:text-[var(--nq-text)]'
                        }`}
                      >
                        {styleOpt === 'popup'
                          ? bn
                            ? 'পপআপ'
                            : 'Popup'
                          : bn
                          ? 'ইনলাইন'
                          : 'Inline'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="pt-1 space-y-1">
                  <label className="text-xs font-semibold text-[var(--nq-text-secondary)] block">
                    {bn ? 'ডিফল্ট বাংলা তাফসীর' : 'Default Bangla Tafsir'}
                  </label>
                  <select
                    value={bnTafsirId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setBnTafsirId(nextId);
                      saveSelectedTafsirSourceId('bn', nextId);
                    }}
                    className="w-full h-9 px-2.5 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-xs font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)]"
                  >
                    {BN_TAFSIR_SOURCES.map((src) => (
                      <option key={src.id} value={src.id}>
                        {src.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                {onOpenTranslationsManager && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTranslationsManager();
                    }}
                    className="mt-2 w-full px-3.5 py-2.5 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center justify-between text-xs font-bold text-[var(--nq-brand)] cursor-pointer"
                  >
                    <span>
                      {bn ? 'অনুবাদ সমূহ নির্বাচন' : 'Select Translations'}
                      {selectedTranslationIds?.length
                        ? ` (${bn ? toBnDigits(selectedTranslationIds.length) : selectedTranslationIds.length})`
                        : ''}
                    </span>
                    <Languages className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Section 2: Word by Word (9 languages) */}
          <div className="py-2">
            <button
              type="button"
              aria-expanded={openSec === 'wbw'}
              onClick={() => setOpenSec((s) => (s === 'wbw' ? null : 'wbw'))}
              className="w-full py-2 flex items-center justify-between text-left font-bold text-sm text-[var(--nq-text)] cursor-pointer"
            >
              <span>{bn ? 'শব্দে শব্দে' : 'Word by Word'}</span>
              <span className="text-xs text-[var(--nq-brand)]">{openSec === 'wbw' ? '−' : '+'}</span>
            </button>
            {openSec === 'wbw' && (
              <div className="pt-1 pb-2 space-y-2.5">
                <ToggleRow
                  label={bn ? 'শব্দে শব্দে অর্থ' : 'Word-by-Word Mode'}
                  checked={readingPrefs.wordByWordMode}
                  onToggle={() =>
                    onChangeReadingPrefs({
                      ...readingPrefs,
                      wordByWordMode: !readingPrefs.wordByWordMode,
                    })
                  }
                />
                {readingPrefs.wordByWordMode && (
                  <ToggleRow
                    label={bn ? 'শব্দের নিচে অর্থ দেখান' : 'Show Word Meanings'}
                    checked={appSettings.showInlineGloss}
                    onToggle={() =>
                      onChangeAppSettings({
                        ...appSettings,
                        showInlineGloss: !appSettings.showInlineGloss,
                      })
                    }
                  />
                )}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--nq-text)] block">
                    {bn ? 'শব্দার্থের ভাষা (৯টি)' : 'Word Meaning Language'}
                  </label>
                  <select
                    value={appSettings.wbwLang}
                    onChange={(e) =>
                      onChangeAppSettings({
                        ...appSettings,
                        wbwLang: e.target.value as AppSettingsPrefs['wbwLang'],
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)]"
                  >
                    {allWbwLanguages.map((langOpt) => (
                      <option key={langOpt.code} value={langOpt.code}>
                        {langOpt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Font Settings */}
          <div className="py-2">
            <button
              type="button"
              aria-expanded={openSec === 'font'}
              onClick={() => setOpenSec((s) => (s === 'font' ? null : 'font'))}
              className="w-full py-2 flex items-center justify-between text-left font-bold text-sm text-[var(--nq-text)] cursor-pointer"
            >
              <span>{bn ? 'ফন্ট সেটিংস' : 'Font Settings'}</span>
              <span className="text-xs text-[var(--nq-brand)]">{openSec === 'font' ? '−' : '+'}</span>
            </button>
            {openSec === 'font' && (
              <div className="pt-2 pb-2 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--nq-text)]">
                    <span>{bn ? 'আরবি ফন্ট সাইজ' : 'Arabic Size'}</span>
                    <span className="tabular-nums font-bold text-[var(--nq-brand)]">
                      {bn ? toBnDigits(readingPrefs.arabicSize) : readingPrefs.arabicSize}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={48}
                    value={readingPrefs.arabicSize}
                    onChange={(e) =>
                      onChangeReadingPrefs({ ...readingPrefs, arabicSize: Number(e.target.value) })
                    }
                    className="w-full nq-slider"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--nq-text)]">
                    <span>{bn ? 'বাংলা অনুবাদ সাইজ' : 'Bangla Size'}</span>
                    <span className="tabular-nums font-bold text-[var(--nq-brand)]">
                      {bn ? toBnDigits(readingPrefs.banglaSize) : readingPrefs.banglaSize}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={13}
                    max={28}
                    value={readingPrefs.banglaSize}
                    onChange={(e) =>
                      onChangeReadingPrefs({ ...readingPrefs, banglaSize: Number(e.target.value) })
                    }
                    className="w-full nq-slider"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--nq-text)]">
                    <span>{bn ? 'ইংরেজি ফন্ট সাইজ' : 'English Size'}</span>
                    <span className="tabular-nums font-bold text-[var(--nq-brand)]">
                      {bn ? toBnDigits(readingPrefs.englishSize) : readingPrefs.englishSize}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={24}
                    value={readingPrefs.englishSize}
                    onChange={(e) =>
                      onChangeReadingPrefs({ ...readingPrefs, englishSize: Number(e.target.value) })
                    }
                    className="w-full nq-slider"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--nq-text)] block">
                    {bn ? 'লাইনের ফাঁকা' : 'Line Spacing'}
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)]/70">
                    {(['compact', 'normal', 'spacious'] as LineSpacingOption[]).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() =>
                          onChangeReadingPrefs({ ...readingPrefs, lineSpacing: sp })
                        }
                        className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          readingPrefs.lineSpacing === sp
                            ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                            : 'text-[var(--nq-text-secondary)] hover:text-[var(--nq-text)]'
                        }`}
                      >
                        {sp === 'compact'
                          ? bn
                            ? 'কম'
                            : 'Tight'
                          : sp === 'normal'
                          ? bn
                            ? 'স্বাভাবিক'
                            : 'Normal'
                          : bn
                          ? 'বেশি'
                          : 'Wide'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--nq-text)] block">
                    {bn ? 'আরবি ফন্ট' : 'Arabic Script Font'}
                  </label>
                  <select
                    value={readingPrefs.arabicFont}
                    onChange={(e) =>
                      onChangeReadingPrefs({
                        ...readingPrefs,
                        arabicFont: e.target.value as ArabicFontOption,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)]"
                  >
                    <option value="Scheherazade New">Scheherazade New</option>
                    <option value="Amiri Quran">Amiri Quran</option>
                    <option value="Amiri">Amiri</option>
                    <option value="Noto Naskh Arabic">Noto Naskh Arabic</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--nq-text)] block">
                    {bn ? 'বাংলা ফন্ট' : 'Bangla Font'}
                  </label>
                  <select
                    value={readingPrefs.banglaFont}
                    onChange={(e) =>
                      onChangeReadingPrefs({
                        ...readingPrefs,
                        banglaFont: e.target.value as BanglaFontOption,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)]"
                  >
                    <option value="Hind Siliguri">Hind Siliguri</option>
                    <option value="Noto Sans Bengali">Noto Sans Bengali</option>
                    <option value="Noto Serif Bengali">Noto Serif Bengali</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-[var(--nq-border)]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullSettings();
            }}
            className="w-full min-h-[44px] rounded-2xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali cursor-pointer"
          >
            {bn ? 'সকল সেটিংস খুলুন' : 'All Settings'}
          </button>
        </div>
      </aside>
    </div>
  );
}
