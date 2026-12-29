import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Coins,
  Globe,
  History,
  Info,
  Pencil,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Share2,
  Trash2,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { numLocal } from '../shared/formatters';
import { KEY_ZAKAT_HISTORY, KEY_ZAKAT_RATES_CACHE, lsGet, lsSet } from '../shared/storage';

interface ZakatCalculatorModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

type CurrencyCode = 'BDT' | 'USD' | 'SAR' | 'GBP' | 'EUR' | 'INR';

const CURRENCY_META: Record<CurrencyCode, { symbol: string; bn: string; en: string }> = {
  BDT: { symbol: '৳', bn: 'বাংলাদেশি টাকা (BDT)', en: 'Bangladeshi Taka (BDT)' },
  USD: { symbol: '$', bn: 'মার্কিন ডলার (USD)', en: 'US Dollar (USD)' },
  SAR: { symbol: 'SAR', bn: 'সৌদি রিয়াল (SAR)', en: 'Saudi Riyal (SAR)' },
  GBP: { symbol: '£', bn: 'ব্রিটিশ পাউন্ড (GBP)', en: 'British Pound (GBP)' },
  EUR: { symbol: '€', bn: 'ইউরো (EUR)', en: 'Euro (EUR)' },
  INR: { symbol: '₹', bn: 'ভারতীয় রুপি (INR)', en: 'Indian Rupee (INR)' },
};

interface SpotRatesCache {
  available: boolean;
  fetchedAt: string;
  source: string;
  goldUsdPerGram: number | null;
  silverUsdPerGram: number | null;
  rates: Record<string, number>;
  note: string;
}

interface ZakatInputs {
  label: string;
  currency?: CurrencyCode;
  cashInHand: number;
  bankSavings: number;
  fixedDeposits: number;
  goldWeightGrams: number;
  goldPurity: '24' | '22' | '21' | '18';
  goldPricePerGram: number;
  goldManualValue: number;
  silverWeightGrams: number;
  silverPurity: '999' | '925' | '800';
  silverPricePerGram: number;
  silverManualValue: number;
  businessInventory: number;
  businessCash: number;
  investmentsShares: number;
  receivables: number;
  otherAssets: number;
  immediateDebts: number;
  dueBills: number;
  otherLiabilities: number;
  nisabBasis: 'silver' | 'gold';
  calcDate: string;
}

interface ZakatRecord {
  id: string;
  savedAt: string;
  inputs: ZakatInputs;
  totalAssets: number;
  totalLiabilities: number;
  netWealth: number;
  nisabValue: number;
  eligible: boolean;
  zakatDue: number;
}

const GOLD_NISAB_GRAMS = 87.48;
const SILVER_NISAB_GRAMS = 612.36;

const PURITY_FACTOR_GOLD: Record<ZakatInputs['goldPurity'], number> = {
  '24': 1,
  '22': 22 / 24,
  '21': 21 / 24,
  '18': 18 / 24,
};

const PURITY_FACTOR_SILVER: Record<ZakatInputs['silverPurity'], number> = {
  '999': 0.999,
  '925': 0.925,
  '800': 0.8,
};

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

const DEFAULT_INPUTS: ZakatInputs = {
  label: '',
  currency: 'BDT',
  cashInHand: 0,
  bankSavings: 0,
  fixedDeposits: 0,
  goldWeightGrams: 0,
  goldPurity: '22',
  goldPricePerGram: 0,
  goldManualValue: 0,
  silverWeightGrams: 0,
  silverPurity: '999',
  silverPricePerGram: 0,
  silverManualValue: 0,
  businessInventory: 0,
  businessCash: 0,
  investmentsShares: 0,
  receivables: 0,
  otherAssets: 0,
  immediateDebts: 0,
  dueBills: 0,
  otherLiabilities: 0,
  nisabBasis: 'silver',
  calcDate: todayIso(),
};

function num(v: string): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function ZakatCalculatorModule({ uiLang, dark }: ZakatCalculatorModuleProps) {
  const bn = uiLang === 'bn';
  const [inputs, setInputs] = useState<ZakatInputs>(DEFAULT_INPUTS);
  const [history, setHistory] = useState<ZakatRecord[]>(() =>
    lsGet<ZakatRecord[]>(KEY_ZAKAT_HISTORY, [])
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [ratesLoading, setRatesLoading] = useState(false);
  const [spotRates, setSpotRates] = useState<SpotRatesCache | null>(() =>
    lsGet<SpotRatesCache | null>(KEY_ZAKAT_RATES_CACHE, null)
  );
  const [ratesNote, setRatesNote] = useState<string | null>(null);

  const activeCurrency: CurrencyCode = inputs.currency || 'BDT';

  useEffect(() => {
    lsSet(KEY_ZAKAT_HISTORY, history);
  }, [history]);

  const setField = <K extends keyof ZakatInputs>(key: K, val: ZakatInputs[K]) => {
    setInputs((prev) => ({ ...prev, [key]: val }));
  };

  const result = useMemo(() => {
    const pureGoldGrams = inputs.goldWeightGrams * PURITY_FACTOR_GOLD[inputs.goldPurity];
    const goldComputed =
      inputs.goldWeightGrams > 0 && inputs.goldPricePerGram > 0
        ? pureGoldGrams * inputs.goldPricePerGram
        : 0;
    const goldValue = goldComputed > 0 ? goldComputed : inputs.goldManualValue;

    const pureSilverGrams = inputs.silverWeightGrams * PURITY_FACTOR_SILVER[inputs.silverPurity];
    const silverComputed =
      inputs.silverWeightGrams > 0 && inputs.silverPricePerGram > 0
        ? pureSilverGrams * inputs.silverPricePerGram
        : 0;
    const silverValue = silverComputed > 0 ? silverComputed : inputs.silverManualValue;

    const totalAssets =
      inputs.cashInHand +
      inputs.bankSavings +
      inputs.fixedDeposits +
      goldValue +
      silverValue +
      inputs.businessInventory +
      inputs.businessCash +
      inputs.investmentsShares +
      inputs.receivables +
      inputs.otherAssets;

    const totalLiabilities = inputs.immediateDebts + inputs.dueBills + inputs.otherLiabilities;
    const netWealth = Math.max(0, totalAssets - totalLiabilities);

    const nisabValue =
      inputs.nisabBasis === 'gold'
        ? inputs.goldPricePerGram > 0
          ? GOLD_NISAB_GRAMS * inputs.goldPricePerGram
          : 0
        : inputs.silverPricePerGram > 0
        ? SILVER_NISAB_GRAMS * inputs.silverPricePerGram
        : 0;

    const hasNisabPrice = nisabValue > 0;
    const eligible = hasNisabPrice && netWealth >= nisabValue;
    const zakatDue = eligible ? netWealth * 0.025 : 0;

    return {
      goldValue,
      silverValue,
      totalAssets,
      totalLiabilities,
      netWealth,
      nisabValue,
      hasNisabPrice,
      eligible,
      zakatDue,
    };
  }, [inputs]);

  const fmtBDT = (v: number) => {
    const meta = CURRENCY_META[activeCurrency];
    const sym = meta.symbol;
    return `${sym} ${numLocal(Math.round(v).toLocaleString('en-US'), uiLang)}`;
  };

  const applySpotForCurrency = (data: SpotRatesCache, currency: CurrencyCode) => {
    const fx = currency === 'USD' ? 1 : data.rates?.[currency];
    if (!fx || !Number.isFinite(fx)) return false;
    setInputs((prev) => ({
      ...prev,
      currency,
      goldPricePerGram:
        data.goldUsdPerGram != null ? Number((data.goldUsdPerGram * fx).toFixed(2)) : prev.goldPricePerGram,
      silverPricePerGram:
        data.silverUsdPerGram != null ? Number((data.silverUsdPerGram * fx).toFixed(2)) : prev.silverPricePerGram,
    }));
    return true;
  };

  const handleFetchLiveRates = async () => {
    setRatesLoading(true);
    setRatesNote(null);
    try {
      const res = await fetch('/api/lifestyle/metals');
      if (!res.ok) throw new Error('HTTP');
      const data = (await res.json()) as SpotRatesCache;
      if (!data.available) {
        setRatesNote(
          bn
            ? 'লাইভ আন্তর্জাতিক বাজারদর এখন পাওয়া যাচ্ছে না। অনুগ্রহ করে স্থানীয় (যেমন বাজুস) দর ম্যানুয়ালি লিখুন।'
            : 'Live spot price feed is currently unavailable. Please enter your local per-gram rate manually.'
        );
        return;
      }
      setSpotRates(data);
      lsSet(KEY_ZAKAT_RATES_CACHE, data);
      const applied = applySpotForCurrency(data, activeCurrency);
      if (applied) {
        showNotice(
          bn
            ? `আন্তর্জাতিক স্পট রেফারেন্স দর (${activeCurrency}) বসানো হয়েছে—চাইলে পরিবর্তন করতে পারেন।`
            : `International spot reference (${activeCurrency}) applied. You may override manually.`
        );
      } else {
        setRatesNote(
          bn
            ? `${activeCurrency} এক্সচেঞ্জ রেট পাওয়া যায়নি; ম্যানুয়ালি দর লিখুন।`
            : `FX rate for ${activeCurrency} unavailable; please enter manually.`
        );
      }
    } catch {
      setRatesNote(
        bn
          ? 'অফলাইন বা নেটওয়ার্ক ত্রুটি। অনুগ্রহ করে স্থানীয় দর ম্যানুয়ালি লিখুন।'
          : 'Offline or network error. Please enter your local per-gram rate manually.'
      );
    } finally {
      setRatesLoading(false);
    }
  };

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

  const handleSave = () => {
    const rec: ZakatRecord = {
      id: editingId ?? `zakat_${Date.now()}`,
      savedAt: new Date().toISOString(),
      inputs: { ...inputs },
      totalAssets: result.totalAssets,
      totalLiabilities: result.totalLiabilities,
      netWealth: result.netWealth,
      nisabValue: result.nisabValue,
      eligible: result.eligible,
      zakatDue: result.zakatDue,
    };
    if (editingId) {
      setHistory((prev) => prev.map((x) => (x.id === editingId ? rec : x)));
      setEditingId(null);
      showNotice(bn ? 'হিসাব হালনাগাদ করা হয়েছে।' : 'Calculation updated.');
    } else {
      setHistory((prev) => [rec, ...prev].slice(0, 30));
      showNotice(bn ? 'হিসাব স্থানীয়ভাবে সংরক্ষিত হয়েছে।' : 'Calculation saved locally.');
    }
  };

  const handleEdit = (rec: ZakatRecord) => {
    setInputs(rec.inputs);
    setEditingId(rec.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = (id: string) => {
    setHistory((prev) => prev.filter((x) => x.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const handleShare = async () => {
    const lines = [
      bn ? 'নূরুল কুরআন — যাকাত হিসাব সারসংক্ষেপ' : 'Noorul Quran — Zakat Summary',
      `${bn ? 'তারিখ' : 'Date'}: ${inputs.calcDate}`,
      `${bn ? 'মোট সম্পদ' : 'Total Assets'}: ${fmtBDT(result.totalAssets)}`,
      `${bn ? 'মোট দায়' : 'Deductible Liabilities'}: ${fmtBDT(result.totalLiabilities)}`,
      `${bn ? 'নিট যাকাতযোগ্য সম্পদ' : 'Net Zakatable Wealth'}: ${fmtBDT(result.netWealth)}`,
      result.hasNisabPrice
        ? `${bn ? 'নিসাব সীমা' : 'Nisab Threshold'} (${inputs.nisabBasis}): ${fmtBDT(result.nisabValue)}`
        : bn
        ? 'নিসাব সীমা: স্বর্ণ/রুপার বর্তমান প্রতি-গ্রাম দর প্রদান করুন'
        : 'Nisab Threshold: Enter current gold/silver per-gram price',
      result.eligible
        ? `${bn ? 'আনুমানিক যাকাত (২.৫%)' : 'Estimated Zakat (2.5%)'}: ${fmtBDT(result.zakatDue)}`
        : bn
        ? 'স্ট্যাটাস: নিসাব পূর্ণ হয়নি বা দর প্রদান করা হয়নি'
        : 'Status: Below Nisab or market rate not provided',
    ].join('\n');

    if (navigator.share) {
      try {
        await navigator.share({ title: bn ? 'যাকাত হিসাব' : 'Zakat Calculation', text: lines });
        return;
      } catch {
        // fallback copy
      }
    }
    try {
      await navigator.clipboard.writeText(lines);
      showNotice(bn ? 'সারসংক্ষেপ কপি করা হয়েছে।' : 'Summary copied to clipboard.');
    } catch {
      showNotice(bn ? 'কপি করা যায়নি।' : 'Could not copy summary.');
    }
  };

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  const inputCls = `w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:border-[#d6b36a] ${
    dark
      ? 'bg-black/25 border-white/15 text-white placeholder:text-white/40'
      : 'bg-white border-[#052e24]/15 text-[#052e24]'
  }`;

  return (
    <div className="space-y-5 font-bengali">
      {/* Live Disclaimer */}
      <div className={`rounded-2xl border p-4 text-xs sm:text-sm leading-relaxed ${card}`}>
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#d6b36a] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              {bn ? 'গুরুত্বপূর্ণ বাজারদর ও ফিকহ নির্দেশনা' : 'Market Price & Fiqh Notice'}
            </p>
            <p className="opacity-80">
              {bn
                ? 'এই অ্যাপ কোনো অনুমানভিত্তিক স্বর্ণ বা রুপার বাজারদর ব্যবহার করে না। সঠিক হিসাবের জন্য বাংলাদেশের বাজুস (BAJUS) বা স্থানীয় নির্ভরযোগ্য সূত্র থেকে প্রতি গ্রাম ২৪ ক্যারেট স্বর্ণ বা খাঁটি রুপার বর্তমান দাম লিখুন। যাকাত ফরজ হওয়ার জন্য নিসাব পরিমাণ সম্পদ পূর্ণ এক চন্দ্রবছর (হাওল) মালিকানায় থাকা শর্ত।'
                : 'This calculator never invents live gold or silver prices. Enter the current per-gram 24K gold or pure silver rate in BDT from a reliable local source (such as BAJUS in Bangladesh). Zakat generally requires wealth above Nisab held for one full lunar year (Hawl).'}
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Form Area */}
        <div className="lg:col-span-2 space-y-5">
          {/* Meta */}
          <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#d6b36a]" />
                {bn ? 'হিসাবের তথ্য ও নিসাব নির্বাচন' : 'Calculation Details & Nisab Basis'}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="text-xs font-semibold text-[#d6b36a] hover:underline cursor-pointer"
              >
                {showGuide
                  ? bn
                    ? 'নিসাব ব্যাখ্যা লুকান'
                    : 'Hide Nisab Guide'
                  : bn
                  ? 'নিসাব ও মতপার্থক্য জানুন'
                  : 'Read Nisab & Fiqh Notes'}
              </button>
            </div>

            {showGuide && (
              <div className="rounded-xl bg-[#d6b36a]/10 border border-[#d6b36a]/25 p-3.5 text-xs leading-relaxed space-y-1.5">
                <p>
                  <strong>{bn ? 'স্বর্ণের নিসাব:' : 'Gold Nisab:'}</strong>{' '}
                  {bn
                    ? '৭.৫ তোলা বা প্রায় ৮৭.৪৮ গ্রাম (খাঁটি স্বর্ণ)।'
                    : '7.5 tola or approx. 87.48 grams of pure gold.'}
                </p>
                <p>
                  <strong>{bn ? 'রুপার নিসাব:' : 'Silver Nisab:'}</strong>{' '}
                  {bn
                    ? '৫২.৫ তোলা বা প্রায় ৬১২.৩৬ গ্রাম (খাঁটি রুপা)। দরিদ্রদের কল্যাণার্থে অধিকাংশ আলেম মিশ্র সম্পদের ক্ষেত্রে রুপার নিসাবকে সতর্ক ও উত্তম মনে করেন।'
                    : '52.5 tola or approx. 612.36 grams of pure silver. For mixed cash/assets, many scholars recommend the lower silver threshold as a precaution benefiting the poor.'}
                </p>
                <p className="opacity-85">
                  {bn
                    ? 'ব্যক্তিগত ব্যবহৃত গয়না, দীর্ঘমেয়াদি কিস্তি ঋণ, ও শেয়ারের যাকাত নির্ধারণে হানাফি ও শাফেঈ/অন্যান্য মাজহাবের মধ্যে ভিন্নমত রয়েছে। জটিল হিসাবের ক্ষেত্রে মুফতির পরামর্শ নিন।'
                    : 'Scholars differ on rulings regarding personal jewelry, long-term installment debts, and investment shares. Consult a qualified scholar for complex portfolios.'}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">
                  {bn ? 'হিসাবের শিরোনাম (ঐচ্ছিক)' : 'Title (optional)'}
                </label>
                <input
                  type="text"
                  value={inputs.label}
                  onChange={(e) => setField('label', e.target.value)}
                  placeholder={bn ? 'যেমন: রমজান যাকাত' : 'e.g. Ramadan Zakat'}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#d6b36a]" />
                  {bn ? 'মুদ্রা (Currency)' : 'Currency'}
                </label>
                <select
                  value={activeCurrency}
                  onChange={(e) => {
                    const nextCur = e.target.value as CurrencyCode;
                    setField('currency', nextCur);
                    if (spotRates?.available) {
                      applySpotForCurrency(spotRates, nextCur);
                    }
                  }}
                  className={inputCls}
                >
                  {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                    <option key={code} value={code}>
                      {bn ? CURRENCY_META[code].bn : CURRENCY_META[code].en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">
                  {bn ? 'হিসাবের তারিখ' : 'Calculation Date'}
                </label>
                <input
                  type="date"
                  value={inputs.calcDate}
                  onChange={(e) => setField('calcDate', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 opacity-80">
                  {bn ? 'নিসাব মানদণ্ড' : 'Nisab Standard'}
                </label>
                <select
                  value={inputs.nisabBasis}
                  onChange={(e) => setField('nisabBasis', e.target.value as 'silver' | 'gold')}
                  className={inputCls}
                >
                  <option value="silver">
                    {bn ? 'রুপা (৬১২.৩৬ গ্রাম — সতর্ক)' : 'Silver (612.36g — Cautious)'}
                  </option>
                  <option value="gold">
                    {bn ? 'স্বর্ণ (৮৭.৪৮ গ্রাম)' : 'Gold (87.48g)'}
                  </option>
                </select>
              </div>
            </div>

            {/* Optional Live International Spot Reference Lookup */}
            <div className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${dark ? 'bg-[#080f0d] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10'}`}>
              <div className="space-y-0.5 text-xs">
                <p className="font-semibold">
                  {bn ? 'আন্তর্জাতিক স্পট রেফারেন্স দর (ঐচ্ছিক)' : 'Optional Live Spot Reference Rates'}
                </p>
                <p className="opacity-75">
                  {spotRates?.available
                    ? bn
                      ? `সর্বশেষ রেফারেন্স: ${new Date(spotRates.fetchedAt).toLocaleString('bn-BD')} · উৎস: ${spotRates.source}`
                      : `Last fetched: ${new Date(spotRates.fetchedAt).toLocaleString('en-US')} · ${spotRates.source}`
                    : bn
                    ? 'স্থানীয় বাজারদর (যেমন বাজুস) সর্বদা অগ্রাধিকার পায়; প্রয়োজনে আন্তর্জাতিক রেফারেন্স দর আনতে ক্লিক করুন।'
                    : 'Local jeweler/BAJUS rates always take priority; optionally load international spot XAU/XAG rates as a reference.'}
                </p>
                {ratesNote && <p className="text-amber-600 dark:text-amber-400 font-medium pt-0.5">{ratesNote}</p>}
              </div>
              <button
                type="button"
                onClick={() => void handleFetchLiveRates()}
                disabled={ratesLoading}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/45 text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${ratesLoading ? 'animate-spin' : ''}`} />
                <span>
                  {ratesLoading
                    ? bn
                      ? 'লোড হচ্ছে...'
                      : 'Fetching...'
                    : bn
                    ? 'লাইভ রেফারেন্স আনুন'
                    : 'Fetch Spot Rates'}
                </span>
              </button>
            </div>
          </section>

          {/* Gold & Silver */}
          <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
            <h3 className="font-bold text-base flex items-center gap-2">
              <Coins className="w-5 h-5 text-[#d6b36a]" />
              {bn ? `স্বর্ণ ও রুপার হিসাব (${activeCurrency})` : `Gold & Silver (${activeCurrency})`}
            </h3>

            {/* Gold */}
            <div className="space-y-2 pb-3 border-b border-current/10">
              <p className="text-xs font-bold text-[#d6b36a]">
                {bn ? 'স্বর্ণ (Gold)' : 'Gold'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] opacity-80 mb-1">
                    {bn ? 'ওজন (গ্রাম)' : 'Weight (g)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={inputs.goldWeightGrams || ''}
                    onChange={(e) => setField('goldWeightGrams', num(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] opacity-80 mb-1">
                    {bn ? 'বিশুদ্ধতা (ক্যারেট)' : 'Purity'}
                  </label>
                  <select
                    value={inputs.goldPurity}
                    onChange={(e) =>
                      setField('goldPurity', e.target.value as ZakatInputs['goldPurity'])
                    }
                    className={inputCls}
                  >
                    <option value="24">24K (100%)</option>
                    <option value="22">22K (91.7%)</option>
                    <option value="21">21K (87.5%)</option>
                    <option value="18">18K (75.0%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] opacity-80 mb-1">
                    {bn ? '২৪K দর/গ্রাম (BDT)' : '24K Price/g (BDT)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={inputs.goldPricePerGram || ''}
                    onChange={(e) => setField('goldPricePerGram', num(e.target.value))}
                    placeholder="0"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] opacity-80 mb-1">
                    {bn ? 'অথবা সরাসরি মূল্য' : 'Or Direct Value'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={inputs.goldManualValue || ''}
                    onChange={(e) => setField('goldManualValue', num(e.target.value))}
                    placeholder="0"
                    className={inputCls}
                  />
                </div>
              </div>
              <p className="text-[11px] opacity-75">
                {bn ? 'গণনাকৃত স্বর্ণের মূল্য:' : 'Computed Gold Value:'} {fmtBDT(result.goldValue)}
              </p>
            </div>

            {/* Silver */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#d6b36a]">
                {bn ? 'রুপা (Silver)' : 'Silver'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] opacity-80 mb-1">
                    {bn ? 'ওজন (গ্রাম)' : 'Weight (g)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={inputs.silverWeightGrams || ''}
                    onChange={(e) => setField('silverWeightGrams', num(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] opacity-80 mb-1">
                    {bn ? 'বিশুদ্ধতা' : 'Purity'}
                  </label>
                  <select
                    value={inputs.silverPurity}
                    onChange={(e) =>
                      setField('silverPurity', e.target.value as ZakatInputs['silverPurity'])
                    }
                    className={inputCls}
                  >
                    <option value="999">999 (Fine)</option>
                    <option value="925">925 (Sterling)</option>
                    <option value="800">800</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] opacity-80 mb-1">
                    {bn ? 'দর/গ্রাম (BDT)' : 'Price/g (BDT)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={inputs.silverPricePerGram || ''}
                    onChange={(e) => setField('silverPricePerGram', num(e.target.value))}
                    placeholder="0"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] opacity-80 mb-1">
                    {bn ? 'অথবা সরাসরি মূল্য' : 'Or Direct Value'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={inputs.silverManualValue || ''}
                    onChange={(e) => setField('silverManualValue', num(e.target.value))}
                    placeholder="0"
                    className={inputCls}
                  />
                </div>
              </div>
              <p className="text-[11px] opacity-75">
                {bn ? 'গণনাকৃত রুপার মূল্য:' : 'Computed Silver Value:'} {fmtBDT(result.silverValue)}
              </p>
            </div>
          </section>

          {/* Other Assets */}
          <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
            <h3 className="font-bold text-base">
              {bn ? 'নগদ, ব্যাংক ও ব্যবসায়িক সম্পদ (BDT)' : 'Cash, Bank & Business Assets (BDT)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ['cashInHand', bn ? 'হাতে থাকা নগদ অর্থ' : 'Cash in hand'],
                  ['bankSavings', bn ? 'ব্যাংক সঞ্চয় / অ্যাকাউন্ট' : 'Bank savings'],
                  ['fixedDeposits', bn ? 'এফডিআর / যাকাতযোগ্য সঞ্চয়' : 'Fixed deposits & savings'],
                  ['businessInventory', bn ? 'ব্যবসায়িক বিক্রয়যোগ্য পণ্য' : 'Business inventory'],
                  ['businessCash', bn ? 'ব্যবসায়িক নগদ অর্থ' : 'Business cash'],
                  ['investmentsShares', bn ? 'বিনিয়োগ ও যাকাতযোগ্য শেয়ার' : 'Investments & shares'],
                  ['receivables', bn ? 'পাওনা টাকা (আদায়ের সম্ভাবনা আছে)' : 'Money receivable'],
                  ['otherAssets', bn ? 'অন্যান্য যাকাতযোগ্য সম্পদ' : 'Other eligible assets'],
                ] as Array<[keyof ZakatInputs, string]>
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs opacity-80 mb-1">{label}</label>
                  <input
                    type="number"
                    min={0}
                    value={(inputs[key] as number) || ''}
                    onChange={(e) => setField(key, num(e.target.value))}
                    placeholder="0"
                    className={inputCls}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Deductible Liabilities */}
          <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
            <div className="space-y-1">
              <h3 className="font-bold text-base">
                {bn ? 'বাদযোগ্য দায় ও ঋণ (BDT)' : 'Deductible Liabilities (BDT)'}
              </h3>
              <p className="text-[11px] opacity-75">
                {bn
                  ? 'হানাফি ও প্রচলিত মত অনুযায়ী তাৎক্ষণিক পরিশোধযোগ্য ঋণ ও বকেয়া বিল বাদ দেওয়া যায়। দীর্ঘমেয়াদি ঋণের ক্ষেত্রে কেবল চলতি বছরের/মাসের কিস্তি বাদ দেওয়ার পরামর্শ অনেক আলেম দিয়ে থাকেন।'
                  : 'Immediate debts and due bills are generally deductible. For long-term loans, many contemporary scholars advise deducting only currently due installments.'}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs opacity-80 mb-1">
                  {bn ? 'তাৎক্ষণিক ঋণ' : 'Immediate debts'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={inputs.immediateDebts || ''}
                  onChange={(e) => setField('immediateDebts', num(e.target.value))}
                  placeholder="0"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs opacity-80 mb-1">
                  {bn ? 'বকেয়া বিল ও কর' : 'Due bills'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={inputs.dueBills || ''}
                  onChange={(e) => setField('dueBills', num(e.target.value))}
                  placeholder="0"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs opacity-80 mb-1">
                  {bn ? 'অন্যান্য বকেয়া দায়' : 'Other due liabilities'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={inputs.otherLiabilities || ''}
                  onChange={(e) => setField('otherLiabilities', num(e.target.value))}
                  placeholder="0"
                  className={inputCls}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Result Summary */}
        <aside className="space-y-4">
          <div className="rounded-2xl bg-[#101b17] text-[#f5f2ea] p-5 border border-[#d6b36a]/30 space-y-4 sticky top-20">
            <h3 className="text-base font-bold text-[#f0d99a]">
              {bn ? 'যাকাতের সারসংক্ষেপ' : 'Zakat Summary'}
            </h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="opacity-80">{bn ? 'মোট সম্পদ' : 'Total Assets'}</span>
                <span className="font-bold">{fmtBDT(result.totalAssets)}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-80">{bn ? 'মোট দায়' : 'Liabilities'}</span>
                <span className="font-semibold text-amber-200">
                  - {fmtBDT(result.totalLiabilities)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/15">
                <span className="opacity-90 font-semibold">
                  {bn ? 'নিট যাকাতযোগ্য সম্পদ' : 'Net Wealth'}
                </span>
                <span className="font-bold text-[#f0d99a]">{fmtBDT(result.netWealth)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="opacity-75">
                  {bn ? `নিসাব (${inputs.nisabBasis === 'silver' ? 'রুপা' : 'স্বর্ণ'})` : `Nisab (${inputs.nisabBasis})`}
                </span>
                <span>
                  {result.hasNisabPrice
                    ? fmtBDT(result.nisabValue)
                    : bn
                    ? 'দর দিন'
                    : 'Enter rate'}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-black/25 border border-[#d6b36a]/30 p-3.5 text-center space-y-1">
              <p className="text-[11px] uppercase tracking-wider text-[#a8b3aa]">
                {bn ? 'আনুমানিক যাকাত (২.৫%)' : 'Estimated Zakat (2.5%)'}
              </p>
              <p className="text-2xl font-bold text-[#f0d99a]">{fmtBDT(result.zakatDue)}</p>
              <p className="text-[11px]">
                {!result.hasNisabPrice
                  ? bn
                    ? 'নিসাব যাচাই করতে প্রতি-গ্রাম স্বর্ণ/রুপার বর্তমান দর লিখুন'
                    : 'Enter per-gram rate above to verify Nisab eligibility'
                  : result.eligible
                  ? bn
                    ? 'নিসাব পূর্ণ হয়েছে — ১ চন্দ্রবছর অতিক্রান্ত হলে যাকাত ফরজ'
                    : 'Above Nisab — Zakat applies after one lunar year (Hawl)'
                  : bn
                  ? 'নিট সম্পদ নিসাবের কম — যাকাত ফরজ নয়'
                  : 'Below Nisab threshold — Not obligatory'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#0b4635] font-bold text-xs cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {editingId ? (bn ? 'হালনাগাদ' : 'Update') : bn ? 'সংরক্ষণ' : 'Save'}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/15 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                {bn ? 'শেয়ার' : 'Share'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/15 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {bn ? 'প্রিন্ট / PDF' : 'Print / PDF'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputs({ ...DEFAULT_INPUTS, calcDate: todayIso() });
                  setEditingId(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-amber-100 font-semibold text-xs border border-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {bn ? 'রিসেট' : 'Reset'}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* History */}
      <section className={`rounded-2xl border p-5 space-y-3 ${card}`}>
        <h3 className="font-bold text-base flex items-center gap-2">
          <History className="w-5 h-5 text-[#d6b36a]" />
          {bn ? `সংরক্ষিত হিসাবসমূহ (${numLocal(history.length, uiLang)})` : `Saved History (${history.length})`}
        </h3>
        {history.length === 0 ? (
          <p className="text-xs opacity-70">
            {bn
              ? 'এখনো কোনো হিসাব সংরক্ষিত হয়নি। উপরের "সংরক্ষণ" বাটনে ক্লিক করে আপনার হিসাব অফলাইনে রেখে দিতে পারেন।'
              : 'No saved calculations yet. Click Save above to store records locally on this device.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {history.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-current/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 text-xs">
                  <p className="font-bold text-sm">
                    {rec.inputs.label || (bn ? 'যাকাত হিসাব' : 'Zakat Record')}{' '}
                    <span className="text-[11px] font-normal opacity-65">({rec.inputs.calcDate})</span>
                  </p>
                  <p className="opacity-80">
                    {bn ? 'নিট সম্পদ:' : 'Net Wealth:'} {fmtBDT(rec.netWealth)} ·{' '}
                    <strong className="text-[#d6b36a]">
                      {bn ? 'যাকাত:' : 'Zakat:'} {fmtBDT(rec.zakatDue)}
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(rec)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#d6b36a]/30 text-xs font-semibold hover:bg-[#d6b36a]/15 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {bn ? 'সম্পাদনা' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(rec.id)}
                    className="p-1.5 rounded-lg border border-red-500/25 text-red-500 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
