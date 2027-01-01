import React, { useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Headphones,
  Image as ImageIcon,
  LayoutGrid,
  RotateCcw,
  Settings,
  Type,
  WholeWord,
  X,
} from 'lucide-react';
import {
  DEFAULT_APP_SETTINGS,
  type AppSettingsPrefs,
} from '../lib/quranCollections';
import {
  DEFAULT_READING_PREFS,
  getArabicFontStack,
  getBanglaFontStack,
  type ArabicFontOption,
  type BanglaFontOption,
  type LineSpacingOption,
  type ReadingPrefs,
} from '../lib/readingPrefs';
import {
  ALL_TAFSIR_LANGS,
  loadSelectedTafsirSourceId,
  saveSelectedTafsirSourceId,
  TAFSIR_LANG_META,
  VERIFIED_TAFSIR_SOURCES,
} from '../lib/tafsirApi';
import {
  enableDailyNotificationWithPermission,
  getLocalTimezoneName,
  sendTestDailyNotification,
} from '../lib/dailyReminder';
import { getNotificationSupport } from '../features/islamic-lifestyle/shared/notifications';
import { toBnDigits } from '../lib/quranMeta';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { ReadingTheme, Reciter, UiLang } from '../types';

type SectionId = 'general' | 'view' | 'wbw' | 'font' | 'theme' | 'notification';

interface SettingsViewProps {
  uiLang: UiLang;
  onChangeLang: (lang: UiLang) => void;
  theme: ReadingTheme;
  onChangeTheme: (theme: ReadingTheme) => void;
  readingPrefs: ReadingPrefs;
  onChangeReadingPrefs: (next: ReadingPrefs) => void;
  appSettings: AppSettingsPrefs;
  onChangeAppSettings: (next: AppSettingsPrefs) => void;
  primaryReciter: Reciter;
  onOpenQariPicker: () => void;
  onOpenTajweedGuide?: () => void;
  onBack: () => void;
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 cursor-pointer ${
        checked ? 'bg-[var(--nq-brand)] justify-end' : 'bg-[var(--nq-sand-strong)] justify-start'
      }`}
    >
      <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
    </button>
  );
}

export function SettingsView({
  uiLang,
  onChangeLang,
  theme,
  onChangeTheme,
  readingPrefs,
  onChangeReadingPrefs,
  appSettings,
  onChangeAppSettings,
  primaryReciter,
  onOpenQariPicker,
  onOpenTajweedGuide,
  onBack,
}: SettingsViewProps) {
  const bn = uiLang === 'bn';
  const [openSection, setOpenSection] = useState<SectionId | null>('view');
  const [wbwLangSheetOpen, setWbwLangSheetOpen] = useState(false);
  const [defaultBnTafsir, setDefaultBnTafsir] = useState(() => loadSelectedTafsirSourceId('bn'));
  const [defaultEnTafsir, setDefaultEnTafsir] = useState(() => loadSelectedTafsirSourceId('en'));
  const [anyTafsirId, setAnyTafsirId] = useState(() => loadSelectedTafsirSourceId(uiLang));
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetDoneMsg, setResetDoneMsg] = useState(false);
  const [notifSupport, setNotifSupport] = useState(() => getNotificationSupport());
  const [testSentMsg, setTestSentMsg] = useState<string | null>(null);
  const wbwSheetRef = React.useRef<HTMLDivElement | null>(null);
  const closeWbwSheet = React.useCallback(() => setWbwLangSheetOpen(false), []);

  useDialogA11y(wbwLangSheetOpen, wbwSheetRef, closeWbwSheet);

  const wbwLanguages: Array<{ code: AppSettingsPrefs['wbwLang']; label: string }> = [
    { code: 'bn', label: 'Bangla (বাংলা)' },
    { code: 'en', label: 'English' },
    { code: 'de', label: 'Deutsch (German)' },
    { code: 'hi', label: 'हिन्दी (Hindi)' },
    { code: 'id', label: 'Bahasa Indonesia' },
    { code: 'ru', label: 'Русский (Russian)' },
    { code: 'ta', label: 'தமிழ் (Tamil)' },
    { code: 'tr', label: 'Türkçe (Turkish)' },
    { code: 'ur', label: 'اردو (Urdu)' },
  ];
  const currentWbwLabel =
    wbwLanguages.find((l) => l.code === appSettings.wbwLang)?.label ?? 'Bangla (বাংলা)';

  const toggleSection = (id: SectionId) => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

  const handleWakeLockToggle = async () => {
    const nextVal = !appSettings.keepScreenOn;
    onChangeAppSettings({ ...appSettings, keepScreenOn: nextVal });
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nextVal && nav.wakeLock) {
        await nav.wakeLock.request('screen');
      }
    } catch {
      // wake lock unsupported or blocked by battery saver
    }
  };

  const sections: Array<{
    id: SectionId;
    titleBn: string;
    titleEn: string;
    icon: React.ReactNode;
    body: React.ReactNode;
  }> = [
    {
      id: 'general',
      titleBn: 'সাধারণ সেটিংস',
      titleEn: 'General Settings',
      icon: <Settings className="w-5 h-5" />,
      body: (
        <div className="space-y-4">
          {/* App language */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold font-bengali">
              {bn ? 'অ্যাপের ভাষা' : 'App Language'}
            </span>
            <div className="flex items-center p-1 rounded-xl bg-[var(--nq-sand)] text-xs font-bold">
              <button
                type="button"
                onClick={() => onChangeLang('bn')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  uiLang === 'bn' ? 'bg-[var(--nq-surface)] text-[var(--nq-text)] shadow-xs' : 'text-[var(--nq-text-secondary)]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  uiLang === 'en' ? 'bg-[var(--nq-surface)] text-[var(--nq-text)] shadow-xs' : 'text-[var(--nq-text-secondary)]'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Default Bangla & English Tafsirs + 29-source catalog */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-bengali text-[var(--nq-text)]">
                {bn ? 'ডিফল্ট বাংলা তাফসীর' : 'Default Bangla Tafsir'}
              </label>
              <select
                value={defaultBnTafsir}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setDefaultBnTafsir(nextId);
                  saveSelectedTafsirSourceId('bn', nextId);
                }}
                className="w-full h-11 px-3 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] focus:border-[var(--nq-brand)] text-xs sm:text-sm font-medium font-bengali text-[var(--nq-text)] outline-none"
              >
                {VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'bn').map((src) => (
                  <option key={src.id} value={src.id}>
                    {src.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-bengali text-[var(--nq-text)]">
                {bn ? 'ডিফল্ট ইংরেজি তাফসীর' : 'Default English Tafsir'}
              </label>
              <select
                value={defaultEnTafsir}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setDefaultEnTafsir(nextId);
                  saveSelectedTafsirSourceId('en', nextId);
                }}
                className="w-full h-11 px-3 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] focus:border-[var(--nq-brand)] text-xs sm:text-sm font-medium text-[var(--nq-text)] outline-none"
              >
                {VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'en').map((src) => (
                  <option key={src.id} value={src.id}>
                    {src.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold font-bengali text-[var(--nq-text-secondary)]">
              {bn ? 'অন্যান্য ভাষার তাফসীর নির্বাচন (৬ ভাষা · ২৯ উৎস)' : 'Set Any Language Tafsir (6 Languages · 29 Sources)'}
            </label>
            <select
              value={anyTafsirId}
              onChange={(e) => {
                const nextId = e.target.value;
                setAnyTafsirId(nextId);
                const meta = VERIFIED_TAFSIR_SOURCES.find((s) => s.id === nextId);
                if (meta) {
                  saveSelectedTafsirSourceId(meta.lang, meta.id);
                  if (meta.lang === 'bn') setDefaultBnTafsir(meta.id);
                  if (meta.lang === 'en') setDefaultEnTafsir(meta.id);
                }
              }}
              className="w-full h-10 px-3.5 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] focus:border-[var(--nq-brand)] text-xs sm:text-sm font-medium font-bengali text-[var(--nq-text)] outline-none"
            >
              {ALL_TAFSIR_LANGS.map((lc) => (
                <optgroup key={lc} label={`${TAFSIR_LANG_META[lc].labelBn} (${TAFSIR_LANG_META[lc].labelEn})`}>
                  {VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === lc).map((src) => (
                    <option key={src.id} value={src.id}>
                      {src.shortName}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Default Qari */}
          <button
            type="button"
            onClick={onOpenQariPicker}
            className="w-full px-4 py-3 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)]/70 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Headphones className="w-4 h-4 text-[var(--nq-brand)] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold font-bengali text-[var(--nq-text-secondary)]">
                  {bn ? 'ডিফল্ট কারী' : 'Default Reciter'}
                </p>
                <p className="text-sm font-bold font-bengali text-[var(--nq-text)] truncate">
                  {bn ? primaryReciter.nameBn || primaryReciter.name : primaryReciter.name}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--nq-text-secondary)] shrink-0" />
          </button>

          {/* Translation toggles */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold font-bengali">
              {bn ? 'বাংলা অনুবাদ' : 'Bangla Translation'}
            </span>
            <ToggleSwitch
              checked={appSettings.showBanglaTranslation}
              label="Toggle Bangla translation"
              onChange={() =>
                onChangeAppSettings({
                  ...appSettings,
                  showBanglaTranslation: !appSettings.showBanglaTranslation,
                })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold font-bengali">
              {bn ? 'ইংরেজি অনুবাদ' : 'English Translation'}
            </span>
            <ToggleSwitch
              checked={appSettings.showEnglishTranslation}
              label="Toggle English translation"
              onChange={() =>
                onChangeAppSettings({
                  ...appSettings,
                  showEnglishTranslation: !appSettings.showEnglishTranslation,
                })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold font-bengali">
              {bn ? 'বাংলা/ইংরেজি উচ্চারণ' : 'Transliteration'}
            </span>
            <ToggleSwitch
              checked={appSettings.showTransliteration}
              label="Toggle transliteration"
              onChange={() =>
                onChangeAppSettings({
                  ...appSettings,
                  showTransliteration: !appSettings.showTransliteration,
                })
              }
            />
          </div>
        </div>
      ),
    },
    {
      id: 'view',
      titleBn: 'ভিউ সেটিংস',
      titleEn: 'View Settings',
      icon: <ImageIcon className="w-5 h-5" />,
      body: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold font-bengali">
              {bn ? 'আরবি দেখুন' : 'Show Arabic'}
            </span>
            <ToggleSwitch
              checked={appSettings.showArabic}
              label="Show Arabic"
              onChange={() =>
                onChangeAppSettings({ ...appSettings, showArabic: !appSettings.showArabic })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold font-bengali">
              {bn ? 'অনুবাদ দেখুন' : 'Show Translation'}
            </span>
            <ToggleSwitch
              checked={appSettings.showTranslation}
              label="Show Translation"
              onChange={() =>
                onChangeAppSettings({
                  ...appSettings,
                  showTranslation: !appSettings.showTranslation,
                })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold font-bengali">
              {bn ? 'তাজবীদের কালার' : 'Tajweed Colors'}
            </span>
            <ToggleSwitch
              checked={appSettings.tajweedColors}
              label="Tajweed colors"
              onChange={() =>
                onChangeAppSettings({
                  ...appSettings,
                  tajweedColors: !appSettings.tajweedColors,
                })
              }
            />
          </div>
          {onOpenTajweedGuide && (
            <div className="flex justify-end -mt-1 pb-1">
              <button
                type="button"
                onClick={onOpenTajweedGuide}
                className="text-xs font-semibold text-[var(--nq-brand)] hover:underline inline-flex items-center gap-1 font-bengali cursor-pointer"
              >
                {bn ? 'তাজবীদ ও ওয়াক্‌ফ গাইড দেখুন →' : 'View Tajweed & Waqf Guide →'}
              </button>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold font-bengali">
              {bn ? 'অডিও ফলো-অ্যালং স্ক্রোল' : 'Auto-Scroll with Audio'}
            </span>
            <ToggleSwitch
              checked={readingPrefs.autoScrollFollow}
              label="Auto scroll follow audio"
              onChange={() =>
                onChangeReadingPrefs({
                  ...readingPrefs,
                  autoScrollFollow: !readingPrefs.autoScrollFollow,
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-semibold font-bengali text-[var(--nq-text-secondary)] block">
              {bn ? 'তাফসীর টীকা দেখানোর ধরন' : 'Tafsir Footnote Display'}
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)]/70">
              {(['popup', 'inline'] as const).map((styleOpt) => (
                <button
                  key={styleOpt}
                  type="button"
                  onClick={() => onChangeAppSettings({ ...appSettings, noteStyle: styleOpt })}
                  className={`py-2 rounded-xl text-xs font-bold font-bengali cursor-pointer transition-colors ${
                    appSettings.noteStyle === styleOpt
                      ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                      : 'text-[var(--nq-text-secondary)] hover:text-[var(--nq-text)]'
                  }`}
                >
                  {styleOpt === 'popup'
                    ? bn
                      ? 'পপআপ মোডাল'
                      : 'Popup Modal'
                    : bn
                    ? 'আয়াতের নিচে (ইনলাইন)'
                    : 'Inline Below Ayah'}
                </button>
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'wbw',
      titleBn: 'শব্দে শব্দে',
      titleEn: 'Word by Word',
      icon: <WholeWord className="w-5 h-5" />,
      body: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold font-bengali">
              {bn ? 'শব্দে শব্দে অর্থ' : 'Word-by-Word Mode'}
            </span>
            <ToggleSwitch
              checked={readingPrefs.wordByWordMode}
              label="Word by word"
              onChange={() =>
                onChangeReadingPrefs({
                  ...readingPrefs,
                  wordByWordMode: !readingPrefs.wordByWordMode,
                })
              }
            />
          </div>
          {readingPrefs.wordByWordMode && (
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold font-bengali">
                {bn ? 'শব্দের নিচে সরাসরি অর্থ দেখান' : 'Show Inline Meanings Under Words'}
              </span>
              <ToggleSwitch
                checked={appSettings.showInlineGloss}
                label="Show word inline meanings"
                onChange={() =>
                  onChangeAppSettings({
                    ...appSettings,
                    showInlineGloss: !appSettings.showInlineGloss,
                  })
                }
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => setWbwLangSheetOpen(true)}
            className="w-full px-4 py-3 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)]/70 flex items-center justify-between text-sm font-semibold font-bengali text-[var(--nq-text)] cursor-pointer transition-colors"
          >
            <span>{currentWbwLabel}</span>
            <ChevronRight className="w-4 h-4 text-[var(--nq-text-secondary)]" />
          </button>
        </div>
      ),
    },
    {
      id: 'font',
      titleBn: 'ফন্ট সেটিংস',
      titleEn: 'Font Settings',
      icon: <Type className="w-5 h-5" />,
      body: (
        <div className="space-y-5">
          {/* Live Preview */}
          <div className="p-4 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] space-y-2 shadow-xs">
            <p
              dir="rtl"
              lang="ar"
              style={{
                fontFamily: getArabicFontStack(readingPrefs.arabicFont),
                fontSize: `${readingPrefs.arabicSize}px`,
              }}
              className="text-right leading-[2] text-[var(--nq-text)]"
            >
              الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ
            </p>
            <p
              style={{
                fontFamily: bn ? getBanglaFontStack(readingPrefs.banglaFont) : undefined,
                fontSize: `${readingPrefs.banglaSize}px`,
              }}
              className={`text-[var(--nq-text)] leading-[1.75] ${bn ? '' : 'font-sans'}`}
            >
              {bn
                ? 'সমস্ত প্রশংসা আল্লাহর জন্য, যিনি সৃষ্টিকুলের রব।'
                : 'All praise is due to Allah, Lord of the worlds.'}
            </p>
          </div>

          {/* Arabic size slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold font-bengali">
              <span className="text-[var(--nq-text)]">{bn ? 'আরবি ফন্ট সাইজ' : 'Arabic Font Size'}</span>
              <span className="tabular-nums font-bold text-[var(--nq-brand)]">
                {bn ? toBnDigits(readingPrefs.arabicSize) : readingPrefs.arabicSize} px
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

          {/* Translation size slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold font-bengali">
              <span className="text-[var(--nq-text)]">{bn ? 'বাংলা অনুবাদ ফন্ট সাইজ' : 'Bangla Translation Size'}</span>
              <span className="tabular-nums font-bold text-[var(--nq-brand)]">
                {bn ? toBnDigits(readingPrefs.banglaSize) : readingPrefs.banglaSize} px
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

          {/* English Translation size slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold font-bengali">
              <span className="text-[var(--nq-text)]">{bn ? 'ইংরেজি অনুবাদ ফন্ট সাইজ' : 'English Translation Size'}</span>
              <span className="tabular-nums font-bold text-[var(--nq-brand)]">
                {bn ? toBnDigits(readingPrefs.englishSize) : readingPrefs.englishSize} px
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

          {/* Line spacing */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold font-bengali text-[var(--nq-text)] block">
              {bn ? 'লাইনের ফাঁকা (Line Spacing)' : 'Line Spacing'}
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)]/70">
              {(['compact', 'normal', 'spacious'] as LineSpacingOption[]).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onChangeReadingPrefs({ ...readingPrefs, lineSpacing: sp })}
                  className={`py-2 rounded-xl text-xs font-bold font-bengali cursor-pointer transition-colors ${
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

          {/* Tafsir size slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold font-bengali">
              <span className="text-[var(--nq-text)]">{bn ? 'তাফসীর ফন্ট সাইজ' : 'Tafsir Font Size'}</span>
              <span className="tabular-nums font-bold text-[var(--nq-brand)]">
                {bn ? toBnDigits(appSettings.tafsirSize) : appSettings.tafsirSize} px
              </span>
            </div>
            <input
              type="range"
              min={13}
              max={26}
              value={appSettings.tafsirSize}
              onChange={(e) =>
                onChangeAppSettings({ ...appSettings, tafsirSize: Number(e.target.value) })
              }
              className="w-full nq-slider"
            />
          </div>

          {/* Font family pickers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold font-bengali text-[var(--nq-text)]">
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
              <label className="text-xs font-semibold font-bengali text-[var(--nq-text)]">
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
        </div>
      ),
    },
    {
      id: 'theme',
      titleBn: 'থিম সেটিংস',
      titleEn: 'Theme Settings',
      icon: <LayoutGrid className="w-5 h-5" />,
      body: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold font-bengali">
              {bn ? 'স্ক্রিন অন রাখুন' : 'Keep Screen On'}
            </span>
            <ToggleSwitch
              checked={appSettings.keepScreenOn}
              label="Keep screen on"
              onChange={() => void handleWakeLockToggle()}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-bold font-bengali">{bn ? 'ইন্টারফেস থিম' : 'Interface Theme'}</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light', bn: 'লাইট', en: 'Parchment', swatch: '#FCF8F2', accent: '#6F4A31' },
                  { id: 'dark', bn: 'ডার্ক', en: 'Dark', swatch: '#171310', accent: '#D6B38A' },
                  { id: 'emerald', bn: 'এমেরাল্ড', en: 'Emerald', swatch: '#052E24', accent: '#D6B36A' },
                ] as Array<{ id: ReadingTheme; bn: string; en: string; swatch: string; accent: string }>
              ).map((t) => {
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeTheme(t.id)}
                    className={`p-3 rounded-2xl border text-center space-y-2 cursor-pointer transition-all ${
                      active
                        ? 'border-[var(--nq-brand)] bg-[var(--nq-sand)] ring-2 ring-[var(--nq-brand)]/25'
                        : 'border-[var(--nq-border)] bg-[var(--nq-surface)] hover:bg-[var(--nq-sand)]/50'
                    }`}
                  >
                    <span
                      className="mx-auto w-9 h-9 rounded-full border border-black/15 flex items-center justify-center"
                      style={{ backgroundColor: t.swatch }}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: t.accent }}
                      />
                    </span>
                    <span className="block text-xs font-bold font-bengali">
                      {bn ? t.bn : t.en}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'notification',
      titleBn: 'নোটিফিকেশন সেটিংস',
      titleEn: 'Notification Settings',
      icon: <Bell className="w-5 h-5" />,
      body: (
        <div className="space-y-4 font-bengali">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[15px] font-semibold block">
                {bn ? 'দৈনিক নোটিফিকেশন' : 'Daily Notification'}
              </span>
              <span className="text-xs text-[var(--nq-muted)]">
                {bn
                  ? `প্রতিদিন নির্ধারিত সময়ে একটি কুরআনের আয়াত`
                  : `Daily Quranic Ayah reminder at your local time`}
              </span>
            </div>
            <ToggleSwitch
              checked={appSettings.dailyNotification}
              label="Daily notification"
              onChange={async () => {
                const nextEnabled = !appSettings.dailyNotification;
                onChangeAppSettings({
                  ...appSettings,
                  dailyNotification: nextEnabled,
                });
                if (nextEnabled) {
                  await enableDailyNotificationWithPermission(
                    appSettings.dailyNotificationTime,
                    uiLang
                  );
                  setNotifSupport(getNotificationSupport());
                }
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">
              {bn ? 'সময় সেট করুন' : 'Reminder Time'}
            </span>
            <input
              type="time"
              value={appSettings.dailyNotificationTime}
              onChange={(e) =>
                onChangeAppSettings({ ...appSettings, dailyNotificationTime: e.target.value })
              }
              className="h-10 px-3.5 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] text-sm outline-none"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--nq-sand)]/80 border border-[var(--nq-border)] space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[var(--nq-text-secondary)]">
                {bn
                  ? `টাইমজোন: ${getLocalTimezoneName()}`
                  : `Timezone: ${getLocalTimezoneName()}`}
              </span>
              <span className="font-bold text-[var(--nq-brand)]">
                {notifSupport.capacitor || notifSupport.permission === 'granted'
                  ? bn
                    ? 'অনুমতি সক্রিয়'
                    : 'Permission Granted'
                  : notifSupport.permission === 'denied'
                  ? bn
                    ? 'ব্রাউজার অনুমতি ব্লক করা'
                    : 'Permission Blocked'
                  : notifSupport.web
                  ? bn
                    ? 'অনুমতি প্রয়োজন'
                    : 'Permission Needed'
                  : bn
                  ? 'ইন-অ্যাপ রিমাইন্ডার সক্রিয়'
                  : 'In-App Reminder Fallback'}
              </span>
            </div>

            {notifSupport.permission === 'default' && notifSupport.web && (
              <button
                type="button"
                onClick={async () => {
                  await enableDailyNotificationWithPermission(
                    appSettings.dailyNotificationTime,
                    uiLang
                  );
                  setNotifSupport(getNotificationSupport());
                }}
                className="px-3 py-2 rounded-xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] font-bold cursor-pointer"
              >
                {bn ? 'নোটিফিকেশন অনুমতি দিন' : 'Allow Notifications'}
              </button>
            )}

            {notifSupport.permission === 'denied' && (
              <p className="text-[var(--nq-muted)] leading-relaxed">
                {bn
                  ? 'ব্রাউজার সেটিংস থেকে নোটিফিকেশন ব্লক করা আছে। তবে অ্যাপ খোলা থাকলে নির্ধারিত সময়ে স্ক্রিনের ভেতরে রিমাইন্ডার দেখাবে।'
                  : 'System notifications are blocked in browser settings. In-app reminders will still appear as a fallback when the app is open.'}
              </p>
            )}

            {!notifSupport.capacitor && (
              <p className="text-[11px] text-[var(--nq-muted)] leading-relaxed">
                {bn
                  ? 'দ্রষ্টব্য: ওয়েবে ব্রাউজার ট্যাব/অ্যাপ চালু থাকলে রিমাইন্ডার আসে; সম্পূর্ণ ব্যাকগ্রাউন্ড অ্যালার্টের জন্য Android অ্যাপ ব্যবহার করুন।'
                  : 'Note: Web browsers deliver scheduled reminders while open or active in background; Android app delivers full offline alarms.'}
              </p>
            )}

            {(notifSupport.permission === 'granted' || notifSupport.capacitor) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await sendTestDailyNotification(uiLang);
                    setTestSentMsg(
                      ok
                        ? bn
                          ? 'পরীক্ষামূলক নোটিফিকেশন পাঠানো হয়েছে।'
                          : 'Test notification sent.'
                        : bn
                        ? 'সিস্টেম নোটিফিকেশন পাঠানো যায়নি।'
                        : 'System notification unavailable.'
                    );
                    window.setTimeout(() => setTestSentMsg(null), 3500);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] text-[var(--nq-brand)] font-bold cursor-pointer"
                >
                  {bn ? 'টেস্ট নোটিফিকেশন পাঠান' : 'Send Test Notification'}
                </button>
                {testSentMsg && <span className="text-[11px] text-[var(--nq-brand)]">{testSentMsg}</span>}
              </div>
            )}
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-1 pb-10">
      <div className="sticky top-0 z-10 -mx-3 px-3 py-3 md:mx-0 md:px-0 bg-[var(--nq-bg)] flex items-center gap-2 border-b border-[var(--nq-border)]/70 mb-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={bn ? 'ফিরে যান' : 'Back'}
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold font-bengali text-[var(--nq-text)]">
          {bn ? 'সেটিংস' : 'Settings'}
        </h1>
      </div>

      <div className="divide-y divide-[var(--nq-border)]/80">
        {sections.map((sec) => {
          const isOpen = openSection === sec.id;
          return (
            <div key={sec.id} className="py-1">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleSection(sec.id)}
                className="w-full min-h-[60px] px-2 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--nq-sand)]/40 rounded-xl transition-colors"
              >
                <span className="flex items-center gap-4 min-w-0">
                  <span className="text-[var(--nq-brand)] shrink-0">{sec.icon}</span>
                  <span className="text-[16px] font-bold font-bengali text-[var(--nq-text)]">
                    {bn ? sec.titleBn : sec.titleEn}
                  </span>
                </span>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-[var(--nq-brand)] shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[var(--nq-brand)] shrink-0" />
                )}
              </button>
              {isOpen && <div className="px-3 pb-5 pt-2">{sec.body}</div>}
            </div>
          );
        })}
      </div>

      {/* Non-blocking 2-step Reset to Default */}
      <div className="pt-4 mt-4 border-t border-[var(--nq-border)]/75">
        {!resetConfirmOpen ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)] text-xs font-bold font-bengali text-[var(--nq-text)] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4 text-[var(--nq-brand)]" />
              <span>{bn ? 'সব পড়ার সেটিংস রিসেট করুন' : 'Reset Reading Settings to Default'}</span>
            </button>
            {resetDoneMsg && (
              <span className="text-xs font-bold font-bengali text-emerald-700 dark:text-emerald-300">
                {bn ? 'ডিফল্ট সেটিংস পুনরুদ্ধার হয়েছে' : 'Defaults restored'}
              </span>
            )}
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-[var(--nq-sand)] border border-[var(--nq-border)] flex flex-wrap items-center justify-between gap-3 font-bengali">
            <p className="text-xs font-semibold text-[var(--nq-text)]">
              {bn
                ? 'ফন্ট, ডিসপ্লে ও পড়ার সব অপশন ডিফল্টে ফিরিয়ে নেবেন?'
                : 'Restore all reading, font & display options to defaults?'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] text-xs font-semibold cursor-pointer"
              >
                {bn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeReadingPrefs(DEFAULT_READING_PREFS);
                  onChangeAppSettings(DEFAULT_APP_SETTINGS);
                  onChangeTheme('light');
                  saveSelectedTafsirSourceId('bn', 'bn-tafhim');
                  saveSelectedTafsirSourceId('en', 'en-tafisr-ibn-kathir');
                  setDefaultBnTafsir('bn-tafhim');
                  setDefaultEnTafsir('en-tafisr-ibn-kathir');
                  setResetConfirmOpen(false);
                  setResetDoneMsg(true);
                  window.setTimeout(() => setResetDoneMsg(false), 3000);
                }}
                className="px-3 py-1.5 rounded-xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-xs font-bold cursor-pointer"
              >
                {bn ? 'হ্যাঁ, রিসেট করুন' : 'Yes, Reset'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 9-Language Word-by-Word Picker Bottom Sheet */}
      {wbwLangSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'শব্দার্থের ভাষা নির্বাচন' : 'Word-by-Word Language'}
          className="fixed inset-0 z-[75] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setWbwLangSheetOpen(false)}
            className="absolute inset-0 bg-black/45 cursor-pointer"
          />
          <div
            ref={wbwSheetRef}
            className="nq-sheet-up relative z-10 w-full md:max-w-md max-h-[80dvh] rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[var(--nq-sand)]/85 border-b border-[var(--nq-border)] flex items-center justify-between">
              <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
                {bn ? 'শব্দার্থের ভাষা নির্বাচন' : 'Word-by-Word Language'}
              </h3>
              <button
                type="button"
                onClick={() => setWbwLangSheetOpen(false)}
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand-strong)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {wbwLanguages.map((langOpt) => {
                const selected = appSettings.wbwLang === langOpt.code;
                return (
                  <button
                    key={langOpt.code}
                    type="button"
                    onClick={() => {
                      onChangeAppSettings({ ...appSettings, wbwLang: langOpt.code });
                      setWbwLangSheetOpen(false);
                    }}
                    className={`w-full px-4 py-3 rounded-2xl flex items-center justify-between text-left text-sm cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--nq-sand)] font-bold text-[var(--nq-text)]'
                        : 'hover:bg-[var(--nq-sand)]/55 text-[var(--nq-text-secondary)]'
                    }`}
                  >
                    <span>{langOpt.label}</span>
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        selected
                          ? 'bg-[var(--nq-brand)] border-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                          : 'border-[var(--nq-muted)]'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
