import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Info,
  Loader2,
  Search,
  Volume2,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { numLocal, speakArabic } from '../shared/formatters';
import {
  idbGet,
  idbSet,
  KEY_HAJJ_STATE,
  lsGet,
  lsSet,
  updateSyncMeta,
} from '../shared/storage';

interface HajjUmrahModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface GuideStep {
  id: string;
  order: number;
  dayLabelBn: string;
  dayLabelEn: string;
  ruling: 'obligatory' | 'essential' | 'sunnah' | 'recommended' | 'info';
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  detailsBn: string;
  fiqhNoteBn: string;
  dua: null | {
    arabic: string;
    pronunciationBn: string;
    meaningBn: string;
    meaningEn: string;
    reference: string;
  };
}

interface ChecklistCat {
  id: string;
  titleBn: string;
  titleEn: string;
  items: Array<{ id: string; bn: string; en: string }>;
}

interface GuideDataset {
  disclaimerBn: string;
  disclaimerEn: string;
  hajjSteps: GuideStep[];
  umrahSteps: GuideStep[];
  checklistCategories: ChecklistCat[];
}

interface HajjUserState {
  doneSteps: string[];
  checkedItems: string[];
}

const RULING_BADGE: Record<GuideStep['ruling'], { bn: string; en: string; cls: string }> = {
  obligatory: { bn: 'ফরজ / রুকন', en: 'Obligatory', cls: 'bg-emerald-600/20 text-emerald-500 border-emerald-500/35' },
  essential: { bn: 'ওয়াজিব / অপরিহার্য', en: 'Essential', cls: 'bg-amber-500/20 text-amber-500 border-amber-500/35' },
  sunnah: { bn: 'সুন্নত', en: 'Sunnah', cls: 'bg-sky-500/20 text-sky-500 border-sky-500/35' },
  recommended: { bn: 'মুস্তাহাব / প্রস্তুতি', en: 'Recommended', cls: 'bg-teal-500/20 text-teal-500 border-teal-500/35' },
  info: { bn: 'পরিচিতি', en: 'Info', cls: 'bg-slate-500/20 text-slate-400 border-slate-500/30' },
};

export function HajjUmrahModule({ uiLang, dark }: HajjUmrahModuleProps) {
  const bn = uiLang === 'bn';
  const [data, setData] = useState<GuideDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'hajj' | 'umrah' | 'checklist'>('hajj');
  const [query, setQuery] = useState('');
  const [state, setState] = useState<HajjUserState>(() =>
    lsGet<HajjUserState>(KEY_HAJJ_STATE, { doneSteps: [], checkedItems: [] })
  );

  useEffect(() => {
    lsSet(KEY_HAJJ_STATE, state);
  }, [state]);

  useEffect(() => {
    let active = true;
    (async () => {
      const cached = await idbGet<GuideDataset>('hajj_guide_v1');
      if (cached && active) {
        setData(cached);
        setLoading(false);
      }
      try {
        const res = await fetch('/data/islamic-lifestyle/hajj-umrah/guide.json');
        if (!res.ok) throw new Error('HTTP');
        const json = (await res.json()) as GuideDataset;
        await idbSet('hajj_guide_v1', json);
        updateSyncMeta({ hajjLastSync: new Date().toISOString() });
        if (active) setData(json);
      } catch {
        // fallback cache
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const activeSteps = useMemo(() => {
    const raw = tab === 'hajj' ? data?.hajjSteps ?? [] : data?.umrahSteps ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter(
      (s) =>
        s.titleBn.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.summaryBn.toLowerCase().includes(q) ||
        s.detailsBn.toLowerCase().includes(q)
    );
  }, [data, tab, query]);

  const toggleStep = (id: string) => {
    setState((prev) => ({
      ...prev,
      doneSteps: prev.doneSteps.includes(id)
        ? prev.doneSteps.filter((x) => x !== id)
        : [...prev.doneSteps, id],
    }));
  };

  const toggleCheck = (id: string) => {
    setState((prev) => ({
      ...prev,
      checkedItems: prev.checkedItems.includes(id)
        ? prev.checkedItems.filter((x) => x !== id)
        : [...prev.checkedItems, id],
    }));
  };

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  if (loading && !data) {
    return (
      <div className="py-16 flex flex-col items-center gap-3 opacity-75">
        <Loader2 className="w-7 h-7 animate-spin text-[#d6b36a]" />
        <p className="text-sm">{bn ? 'হজ ও উমরাহ গাইড লোড হচ্ছে...' : 'Loading Hajj & Umrah guide...'}</p>
      </div>
    );
  }

  const totalChecklist = data?.checklistCategories.reduce((s, c) => s + c.items.length, 0) ?? 0;

  return (
    <div className="space-y-5 font-bengali">
      {/* Disclaimer */}
      <div className={`rounded-2xl border p-4 text-xs leading-relaxed flex items-start gap-2.5 ${card}`}>
        <Info className="w-4 h-4 text-[#d6b36a] shrink-0 mt-0.5" />
        <p className="opacity-85">{bn ? data?.disclaimerBn : data?.disclaimerEn}</p>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'hajj', bn: `হজ গাইড (${data?.hajjSteps.length ?? 0})`, en: `Hajj Guide (${data?.hajjSteps.length ?? 0})` },
              { id: 'umrah', bn: `উমরাহ গাইড (${data?.umrahSteps.length ?? 0})`, en: `Umrah Guide (${data?.umrahSteps.length ?? 0})` },
              { id: 'checklist', bn: `প্রস্তুতি চেকলিস্ট (${state.checkedItems.length}/${totalChecklist})`, en: `Checklist (${state.checkedItems.length}/${totalChecklist})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer border ${
                tab === t.id
                  ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]/50'
                  : 'border-current/15 opacity-80 hover:opacity-100'
              }`}
            >
              {bn ? t.bn : t.en}
            </button>
          ))}
        </div>

        {tab !== 'checklist' && (
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={bn ? 'ধাপ খুঁজুন...' : 'Search steps...'}
              className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs ${
                dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
              }`}
            />
          </div>
        )}
      </div>

      {/* Steps */}
      {tab !== 'checklist' && (
        <div className="space-y-3">
          {activeSteps.map((s) => {
            const done = state.doneSteps.includes(s.id);
            const badge = RULING_BADGE[s.ruling];
            return (
              <article
                key={s.id}
                className={`rounded-2xl border p-5 space-y-3 transition ${
                  done ? 'border-emerald-500/45' : ''
                } ${card}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-bold text-[#d6b36a]">
                        {bn ? `ধাপ ${numLocal(s.order, uiLang)}` : `Step ${s.order}`} ·{' '}
                        {bn ? s.dayLabelBn : s.dayLabelEn}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md border font-semibold ${badge.cls}`}>
                        {bn ? badge.bn : badge.en}
                      </span>
                    </div>
                    <h3 className="text-base font-bold">{bn ? s.titleBn : s.titleEn}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleStep(s.id)}
                    className={`p-2 rounded-xl border cursor-pointer shrink-0 ${
                      done
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                        : 'border-current/15 opacity-60 hover:opacity-100'
                    }`}
                    title={bn ? 'সম্পন্ন চিহ্নিত করুন' : 'Mark step complete'}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-sm font-medium opacity-90">{bn ? s.summaryBn : s.summaryEn}</p>
                <p className="text-xs sm:text-sm opacity-80 leading-relaxed">{s.detailsBn}</p>

                {s.dua && (
                  <div className="rounded-xl bg-[#d6b36a]/10 border border-[#d6b36a]/25 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#d6b36a]">
                        {bn ? 'প্রমাণিত দোয়া' : 'Authentic Dua'}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakArabic(s.dua!.arabic)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#d6b36a] hover:underline cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        {bn ? 'শুনুন' : 'Listen'}
                      </button>
                    </div>
                    <p className="font-arabic text-2xl sm:text-3xl leading-[2.15] text-right" dir="rtl" lang="ar">
                      {s.dua.arabic}
                    </p>
                    <p className="text-xs font-semibold opacity-90">{s.dua.pronunciationBn}</p>
                    <p className="text-xs opacity-80">{bn ? s.dua.meaningBn : s.dua.meaningEn}</p>
                    <p className="text-[10px] opacity-65">{s.dua.reference}</p>
                  </div>
                )}

                <p className="text-[11px] opacity-75 pt-2 border-t border-current/10">
                  <strong>{bn ? 'ফিকহ নোট:' : 'Fiqh Note:'}</strong> {s.fiqhNoteBn}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {/* Preparation Checklist */}
      {tab === 'checklist' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data?.checklistCategories.map((cat) => (
            <section key={cat.id} className={`rounded-2xl border p-5 space-y-3 ${card}`}>
              <h3 className="font-bold text-sm flex items-center gap-2 text-[#d6b36a]">
                <ClipboardCheck className="w-4 h-4" />
                {bn ? cat.titleBn : cat.titleEn}
              </h3>
              <div className="space-y-2">
                {cat.items.map((item) => {
                  const checked = state.checkedItems.includes(item.id);
                  return (
                    <label key={item.id} className="flex items-start gap-2.5 text-xs sm:text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCheck(item.id)}
                        className="mt-0.5"
                      />
                      <span className={checked ? 'line-through opacity-55' : ''}>
                        {bn ? item.bn : item.en}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
