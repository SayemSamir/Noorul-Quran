import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { RECITERS } from '../data/reciters';
import { toBnDigits } from '../lib/tafhimData';
import type { UiLang } from '../types';
import bnDict from './bn.json';
import enDict from './en.json';

export const STORAGE_LANG_KEY = 'noorul_quran_lang_v1';
const LEGACY_PREFS_KEY = 'noorul_quran_prefs_v1';

type DictTree = { [key: string]: string | DictTree };

const DICTS: Record<UiLang, DictTree> = {
  bn: bnDict as DictTree,
  en: enDict as DictTree,
};

function resolveKey(tree: DictTree, key: string): string | null {
  const parts = key.split('.');
  let cur: string | DictTree | undefined = tree;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object') return null;
    cur = cur[part];
  }
  return typeof cur === 'string' ? cur : null;
}

export function getStoredLanguage(): UiLang {
  if (typeof window === 'undefined') return 'bn';
  try {
    const direct = localStorage.getItem(STORAGE_LANG_KEY);
    if (direct === 'bn' || direct === 'en') return direct;
    const rawPrefs = localStorage.getItem(LEGACY_PREFS_KEY);
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs) as { uiLang?: unknown };
      if (parsed.uiLang === 'bn' || parsed.uiLang === 'en') return parsed.uiLang;
    }
  } catch {
    // ignore storage failures
  }
  return 'bn';
}

export function saveStoredLanguage(lang: UiLang): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_LANG_KEY, lang);
    const rawPrefs = localStorage.getItem(LEGACY_PREFS_KEY);
    const parsed = rawPrefs ? (JSON.parse(rawPrefs) as Record<string, unknown>) : {};
    localStorage.setItem(LEGACY_PREFS_KEY, JSON.stringify({ ...parsed, uiLang: lang }));
  } catch {
    // ignore quota/private-mode errors
  }
}

export function formatLocaleDigits(value: number | string, lang: UiLang): string {
  return lang === 'bn' ? toBnDigits(value) : String(value);
}

export function translate(
  lang: UiLang,
  key: string,
  vars?: Record<string, string | number>
): string {
  const template = resolveKey(DICTS[lang], key) ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`
  );
}

export interface I18nContextValue {
  lang: UiLang;
  isBn: boolean;
  setLang: (next: UiLang) => void;
  toggleLang: () => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  formatDigits: (value: number | string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLang>(() => getStoredLanguage());

  const setLang = useCallback((next: UiLang) => {
    setLangState(next);
    saveStoredLanguage(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: UiLang = prev === 'bn' ? 'en' : 'bn';
      saveStoredLanguage(next);
      return next;
    });
  }, []);

  // Keep <html lang="...">, title, and storage synchronized on every switch without reload
  useEffect(() => {
    saveStoredLanguage(lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      const count = formatLocaleDigits(RECITERS.length, lang);
      document.title = translate(lang, 'app.title', { count });
    }
  }, [lang]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang]
  );

  const formatDigits = useCallback(
    (value: number | string) => formatLocaleDigits(value, lang),
    [lang]
  );

  const value = useMemo<I18nContextValue>(
    () => ({ lang, isBn: lang === 'bn', setLang, toggleLang, t, formatDigits }),
    [lang, setLang, toggleLang, t, formatDigits]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    const lang = getStoredLanguage();
    return {
      lang,
      isBn: lang === 'bn',
      setLang: saveStoredLanguage,
      toggleLang: () => saveStoredLanguage(lang === 'bn' ? 'en' : 'bn'),
      t: (key, vars) => translate(lang, key, vars),
      formatDigits: (value) => formatLocaleDigits(value, lang),
    };
  }
  return ctx;
}
