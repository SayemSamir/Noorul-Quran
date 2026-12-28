import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Loader2,
  Scale,
  Search,
  Volume2,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { numLocal, speakArabic } from '../shared/formatters';
import {
  idbGet,
  idbSet,
  KEY_JANAZAH_STATE,
  lsGet,
  lsSet,
  updateSyncMeta,
} from '../shared/storage';

interface JanazahGuideModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface JanazahDua {
  titleBn: string;
  titleEn: string;
  arabic: string;
  pronunciationBn: string;
  meaningBn: string;
  meaningEn: string;
  reference: string;
}

interface JanazahSection {
  id: string;
  order: number;
  category:
    | 'after-death'
    | 'ghusl'
    | 'kafan'
    | 'janazah-salah'
    | 'janazah-dua'
    | 'dafan';
  titleBn: string;
  titleEn: string;
  badgeBn: string;
  badgeEn: string;
  summaryBn: string;
  summaryEn: string;
  stepsBn: string[];
  stepsEn: string[];
  fiqhDifferenceBn: string;
  fiqhDifferenceEn: string;
  reference: string;
  dua: JanazahDua | null;
  extraDuas?: JanazahDua[];
}

interface JanazahChecklistItem {
  id: string;
  bn: string;
  en: string;
}

interface JanazahDataset {
  disclaimerBn: string;
  disclaimerEn: string;
  sections: JanazahSection[];
  checklist: JanazahChecklistItem[];
}

interface JanazahUserState {
  checkedItems: string[];
}

type JanazahTab =
  | 'all'
  | 'after-death'
  | 'ghusl'
  | 'kafan'
  | 'janazah-salah'
  | 'janazah-dua'
  | 'dafan'
  | 'checklist';

const TABS: Array<{ id: JanazahTab; bn: string; en: string }> = [
  { id: 'all', bn: 'সকল নির্দেশনা', en: 'All Sections' },
  { id: 'after-death', bn: 'মৃত্যুর পর করণীয়', en: 'After Death' },
  { id: 'ghusl', bn: 'গোসলের নিয়ম', en: 'Ghusl' },
  { id: 'kafan', bn: 'কাফনের নিয়ম', en: 'Kafan' },
  { id: 'janazah-salah', bn: 'জানাজার নামাজ', en: 'Janazah Salah' },
  { id: 'janazah-dua', bn: 'জানাজার দোয়া', en: 'Janazah Duas' },
  { id: 'dafan', bn: 'দাফনের নিয়ম', en: 'Burial (Dafan)' },
  { id: 'checklist', bn: 'করণীয় চেকলিস্ট', en: 'Checklist' },
];

export function JanazahGuideModule({ uiLang, dark }: JanazahGuideModuleProps) {
  const bn = uiLang === 'bn';
  const [data, setData] = useState<JanazahDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<JanazahTab>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [state, setState] = useState<JanazahUserState>(() =>
    lsGet<JanazahUserState>(KEY_JANAZAH_STATE, { checkedItems: [] })
  );

  useEffect(() => {
    lsSet(KEY_JANAZAH_STATE, state);
  }, [state]);

  useEffect(() => {
    let active = true;
    (async () => {
      const cached = await idbGet<JanazahDataset>('janazah_guide_v1');
      if (cached && active) {
        setData(cached);
        setLoading(false);
      }
      try {
        const res = await fetch('/data/islamic-lifestyle/janazah/guide.json');
        if (!res.ok) throw new Error('HTTP');
        const json = (await res.json()) as JanazahDataset;
        await idbSet('janazah_guide_v1', json);
        updateSyncMeta({ janazahLastSync: new Date().toISOString() });
        if (active) setData(json);
      } catch {
        // use offline cache
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const visibleSections = useMemo(() => {
    const raw = data?.sections ?? [];
    const byTab = tab === 'all' ? raw : raw.filter((s) => s.category === tab);
    const q = query.trim().toLowerCase();
    if (!q) return byTab;
    return byTab.filter(
      (s) =>
        s.titleBn.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.summaryBn.toLowerCase().includes(q) ||
        s.fiqhDifferenceBn.toLowerCase().includes(q) ||
        s.stepsBn.some((st) => st.toLowerCase().includes(q)) ||
        (s.dua &&
          (s.dua.arabic.includes(q) ||
            s.dua.pronunciationBn.toLowerCase().includes(q) ||
            s.dua.meaningBn.toLowerCase().includes(q)))
    );
  }, [data, tab, query]);

  const toggleCheck = (id: string) => {
    setState((prev) => ({
      checkedItems: prev.checkedItems.includes(id)
        ? prev.checkedItems.filter((x) => x !== id)
        : [...prev.checkedItems, id],
    }));
  };

  const handleCopyDua = async (key: string, dua: JanazahDua) => {
    const txt = `${dua.arabic}\n\n${dua.pronunciationBn}\n${bn ? dua.meaningBn : dua.meaningEn}\n— ${dua.reference}`;
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  if (loading && !data) {
    return (
      <div className={`rounded-2xl border p-8 flex items-center justify-center gap-2 ${card}`}>
        <Loader2 className="w-5 h-5 animate-spin text-[#d6b36a]" />
        <span className="text-sm">{bn ? 'জানাজা ও দাফন গাইড লোড হচ্ছে...' : 'Loading Janazah Guide...'}</span>
      </div>
    );
  }

  const renderDuaBox = (dua: JanazahDua, keyId: string) => (
    <div
      key={keyId}
      className="rounded-xl border border-[#d6b36a]/30 bg-black/5 dark:bg-black/25 p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#d6b36a]">
          {bn ? dua.titleBn : dua.titleEn}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => speakArabic(dua.arabic)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#101b17] text-[#f0d99a] text-xs font-semibold cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" /> {bn ? 'শুনুন' : 'Listen'}
          </button>
          <button
            type="button"
            onClick={() => handleCopyDua(keyId, dua)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-current/15 text-xs font-semibold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />{' '}
            {copiedId === keyId ? (bn ? 'কপি হয়েছে' : 'Copied') : bn ? 'কপি' : 'Copy'}
          </button>
        </div>
      </div>

      <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-[26px] leading-[2.15] text-right">
        {dua.arabic}
      </p>
      <p className="text-xs sm:text-sm opacity-85">
        <strong className="text-[#d6b36a]">{bn ? 'উচ্চারণ:' : 'Pronunciation:'}</strong>{' '}
        {dua.pronunciationBn}
      </p>
      <p className="text-xs sm:text-sm leading-relaxed">
        <strong>{bn ? 'অর্থ:' : 'Meaning:'}</strong> {bn ? dua.meaningBn : dua.meaningEn}
      </p>
      <p className="text-[11px] opacity-70">{dua.reference}</p>
    </div>
  );

  return (
    <div className="space-y-5 font-bengali">
      {/* Fiqh Disclaimer Banner */}
      {data && (
        <section className={`rounded-2xl border p-4 flex items-start gap-3 ${card}`}>
          <Scale className="w-5 h-5 text-[#d6b36a] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[#d6b36a]">
              {bn ? 'যাচাইকৃত ফিকহি নির্দেশনা ও মাযহাবগত মতভেদ' : 'Verified Fiqh Guidance & Scholarly Differences'}
            </h2>
            <p className="text-xs sm:text-sm opacity-85 leading-relaxed">
              {bn ? data.disclaimerBn : data.disclaimerEn}
            </p>
          </div>
        </section>
      )}

      {/* Navigation Tabs + Search */}
      <section className={`rounded-2xl border p-4 space-y-3 ${card}`}>
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                tab === t.id
                  ? 'bg-[#101b17] text-[#f0d99a] border border-[#d6b36a]/40'
                  : 'border border-current/15 opacity-75 hover:opacity-100'
              }`}
            >
              {bn ? t.bn : t.en}
            </button>
          ))}
        </div>

        {tab !== 'checklist' && (
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                bn
                  ? 'গোসল, কাফন, ৪ তাকবীর, দোয়া বা ফিকহি মতভেদ খুঁজুন...'
                  : 'Search Ghusl, Kafan, 4 Takbirs, Duas, or Fiqh differences...'
              }
              className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#d6b36a] ${
                dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
              }`}
            />
          </div>
        )}
      </section>

      {/* Checklist Tab */}
      {tab === 'checklist' && data && (
        <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-base flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-[#d6b36a]" />
              {bn ? 'জানাজা ও দাফন প্রস্তুতি চেকলিস্ট' : 'Janazah & Burial Checklist'}
            </h3>
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="font-semibold text-[#d6b36a]">
                {numLocal(state.checkedItems.length, uiLang)} / {numLocal(data.checklist.length, uiLang)}{' '}
                {bn ? 'সম্পন্ন' : 'Done'}
              </span>
              {state.checkedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setState({ checkedItems: [] })}
                  className="px-2.5 py-1 rounded-lg border border-current/15 hover:border-[#d6b36a] cursor-pointer"
                >
                  {bn ? 'রিসেট' : 'Reset'}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {data.checklist.map((item) => {
              const checked = state.checkedItems.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleCheck(item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl border p-3.5 text-left text-xs sm:text-sm cursor-pointer transition ${
                    checked
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-current/10 hover:border-[#d6b36a]/40'
                  }`}
                >
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 ${checked ? 'text-emerald-500' : 'opacity-30'}`}
                  />
                  <span className={checked ? 'line-through opacity-70' : 'font-medium'}>
                    {bn ? item.bn : item.en}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Sections List */}
      {tab !== 'checklist' && (
        <div className="space-y-4">
          {visibleSections.length === 0 ? (
            <div className={`rounded-2xl border p-8 text-center text-sm opacity-75 ${card}`}>
              {bn ? 'কোনো মিল পাওয়া যায়নি। অন্য শব্দ লিখে খুঁজুন।' : 'No matching guidance found.'}
            </div>
          ) : (
            visibleSections.map((sec) => {
              const steps = bn ? sec.stepsBn : sec.stepsEn;
              return (
                <article key={sec.id} className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${card}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <p className="text-xs text-[#d6b36a] font-semibold">
                        {bn ? `অধ্যায় ${numLocal(sec.order, uiLang)}` : `Section ${sec.order}`} ·{' '}
                        {bn ? sec.badgeBn : sec.badgeEn}
                      </p>
                      <h3 className="text-lg sm:text-xl font-bold">
                        {bn ? sec.titleBn : sec.titleEn}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] opacity-75">
                      <BookOpen className="w-3.5 h-3.5 text-[#d6b36a]" />
                      {sec.reference}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm opacity-85 leading-relaxed">
                    {bn ? sec.summaryBn : sec.summaryEn}
                  </p>

                  {/* Numbered Step-by-Step Guide */}
                  <ol className="space-y-2.5">
                    {steps.map((stepText, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 rounded-xl border border-current/10 p-3 text-xs sm:text-sm leading-relaxed"
                      >
                        <span className="w-6 h-6 rounded-lg bg-[#101b17] text-[#f0d99a] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                          {numLocal(idx + 1, uiLang)}
                        </span>
                        <span>{stepText}</span>
                      </li>
                    ))}
                  </ol>

                  {/* Primary & Extra Duas */}
                  {sec.dua && renderDuaBox(sec.dua, `${sec.id}-main`)}
                  {sec.extraDuas?.map((ed, i) => renderDuaBox(ed, `${sec.id}-extra-${i}`))}

                  {/* Verified Fiqh Differences Box */}
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 sm:p-4 space-y-1">
                    <p className="text-xs font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5 shrink-0" />
                      {bn ? 'ফিকহি নির্দেশনা ও বৈধ মতভেদ:' : 'Fiqh Rulings & Scholarly Differences:'}
                    </p>
                    <p className="text-xs sm:text-sm leading-relaxed opacity-90">
                      {bn ? sec.fiqhDifferenceBn : sec.fiqhDifferenceEn}
                    </p>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
