import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  HelpCircle,
  Info,
  Loader2,
  Printer,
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
  initialQuery?: string;
  initialTab?: string;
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

const HAJJ_FAQS: Array<{
  id: string;
  qBn: string;
  qEn: string;
  aBn: string;
  aEn: string;
  ref: string;
  refEn: string;
}> = [
  {
    id: 'faq-types',
    qBn: 'হজের তিনটি প্রকার (ইফরাদ, কিরান ও তামাত্তু) কী কী?',
    qEn: 'What are the three types of Hajj (Ifrad, Qiran, Tamattu)?',
    aBn: 'ইফরাদ: শুধু হজের নিয়ত। কিরান: এক ইহরামে উমরাহ ও হজ একত্রে। তামাত্তু: হজের মাসে প্রথমে উমরাহ করে হালাল হওয়া, পরে ৮ যিলহজে পুনরায় হজের ইহরাম বাঁধা। কিরান ও তামাত্তুতে দমে শোকর (কুরবানি) ওয়াজিব হয়।',
    aEn: 'Ifrad is Hajj alone; Qiran combines Umrah and Hajj in one Ihram; Tamattu performs Umrah first, exits Ihram, then re-enters Ihram for Hajj on 8th Dhu al-Hijjah. Qiran and Tamattu require a sacrificial animal (Hady).',
    ref: 'সূরা আল-বাকারা ২:১৯৬; সহীহ বুখারী ১৫৬২',
    refEn: 'Surah al-Baqarah 2:196; Sahih al-Bukhari 1562',
  },
  {
    id: 'faq-miqat',
    qBn: 'মীকাত অতিক্রমের আগে ইহরাম না বাঁধলে কী করণীয়?',
    qEn: 'What if someone crosses the Miqat without entering Ihram?',
    aBn: 'সম্ভব হলে মীকাতে ফিরে এসে ইহরাম বাঁধা উচিত। তা না পারলে দম (পশু কুরবানি) আদায় করতে হবে বলে অধিকাংশ ফকীহ মত দিয়েছেন। বাংলাদেশ থেকে সরাসরি জেদ্দাগামী যাত্রীদের উড়োজাহাজ থেকেই মীকাতের আগেই (ইয়ালামলাম/কারনুল মানাযিল) ইহরাম বাঁধতে হয়।',
    aEn: 'The majority hold one should return to the Miqat if feasible; otherwise a sacrificial penalty (Dam) applies. Air travelers must enter Ihram before crossing the Miqat airspace.',
    ref: 'সহীহ বুখারী ১৫২৪; আল-মুগনী',
    refEn: 'Sahih al-Bukhari 1524; Al-Mughni',
  },
  {
    id: 'faq-women',
    qBn: 'মহিলাদের ইহরামের পোশাক ও মাথার চুল কাটার বিধান কী?',
    qEn: 'What are the rules for women’s Ihram and cutting hair (Taqsir)?',
    aBn: 'মহিলারা স্বাভাবিক শালীন পোশাক পরবেন; তবে মুখমণ্ডলে সরাসরি কাপড় লাগানো (নিকাব) ও হাতমোজা পরবেন না (হানাফি ও অধিকাংশ মত)। উমরাহ/হজ শেষে চুলের অগ্রভাগ থেকে প্রায় এক আঙুলের গিরা পরিমাণ কাটবেন।',
    aEn: 'Women wear modest regular attire without a stitched face-veil touching the face or gloves. For Taqsir, they trim approximately a fingertip length from the ends of their hair.',
    ref: 'সহীহ বুখারী ১৮৩৮; সুনানে আবূ দাউদ ১৯৮৪',
    refEn: 'Sahih al-Bukhari 1838; Sunan Abi Dawud 1984',
  },
  {
    id: 'faq-ramy',
    qBn: 'অসুস্থ বা বয়োবৃদ্ধ ব্যক্তি কি পাথর নিক্ষেপে প্রতিনিধি পাঠাতে পারেন?',
    qEn: 'Can elderly or ill pilgrims appoint a proxy for stoning (Ramy)?',
    aBn: 'যিনি নিজে জামারাতে পৌঁছাতে শারীরিকভাবে অক্ষম, তিনি অন্য কাউকে নিজের পক্ষ থেকে পাথর নিক্ষেপের প্রতিনিধি (ওকিল) নিযুক্ত করতে পারেন—এ বিষয়ে মাযহাবসমূহে প্রশস্ততা রয়েছে।',
    aEn: 'Pilgrims genuinely unable to reach the Jamarat due to illness or frailty may appoint a qualified proxy to perform Ramy on their behalf.',
    ref: 'আল-হিদায়াহ; আল-মাজমূ',
    refEn: "Al-Hidayah; Al-Majmu'",
  },
];

export function HajjUmrahModule({
  uiLang,
  dark,
  initialQuery = '',
  initialTab,
}: HajjUmrahModuleProps) {
  const bn = uiLang === 'bn';
  const [data, setData] = useState<GuideDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'hajj' | 'umrah' | 'checklist' | 'faq'>(
    initialTab === 'umrah' || initialTab === 'checklist' || initialTab === 'faq' ? initialTab : 'hajj'
  );
  const [query, setQuery] = useState(initialQuery);
  const [state, setState] = useState<HajjUserState>(() =>
    lsGet<HajjUserState>(KEY_HAJJ_STATE, { doneSteps: [], checkedItems: [] })
  );

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (initialTab === 'hajj' || initialTab === 'umrah' || initialTab === 'checklist' || initialTab === 'faq') {
      setTab(initialTab);
    }
  }, [initialTab]);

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
              { id: 'faq', bn: `সাধারণ প্রশ্নোত্তর (${HAJJ_FAQS.length})`, en: `FAQ (${HAJJ_FAQS.length})` },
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

        {(tab === 'hajj' || tab === 'umrah') && (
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
        {tab === 'checklist' && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#d6b36a] text-[#052e24] text-xs font-bold cursor-pointer w-fit"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{bn ? 'চেকলিস্ট প্রিন্ট করুন' : 'Print Checklist'}</span>
          </button>
        )}
      </div>

      {/* Steps */}
      {(tab === 'hajj' || tab === 'umrah') && (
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

      {/* Frequently Asked Questions */}
      {tab === 'faq' && (
        <div className="space-y-3">
          {HAJJ_FAQS.map((faq) => (
            <article key={faq.id} className={`rounded-2xl border p-5 space-y-2 ${card}`}>
              <h3 className="font-bold text-sm sm:text-base flex items-start gap-2">
                <HelpCircle className="w-4 h-4 text-[#d6b36a] shrink-0 mt-0.5" />
                <span>{bn ? faq.qBn : faq.qEn}</span>
              </h3>
              <p className="text-xs sm:text-sm opacity-85 leading-relaxed">{bn ? faq.aBn : faq.aEn}</p>
              <p className="text-[11px] opacity-65 pt-2 border-t border-current/10">
                {bn ? 'সূত্র:' : 'Reference:'} {bn ? faq.ref : faq.refEn}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
