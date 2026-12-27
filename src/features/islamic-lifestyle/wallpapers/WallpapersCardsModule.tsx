import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Share2 } from 'lucide-react';
import type { UiLang } from '../../../types';

interface WallpapersCardsModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface CardTheme {
  id: string;
  nameBn: string;
  nameEn: string;
  bgFrom: string;
  bgVia: string;
  bgTo: string;
  accent: string;
  textColor: string;
  subColor: string;
  borderStyle: 'double' | 'classic' | 'minimal';
}

interface CardPreset {
  id: string;
  category: string;
  arabic: string;
  bn: string;
  en: string;
  reference: string;
}

const CATEGORIES = [
  { id: 'all', bn: 'সব', en: 'All' },
  { id: 'ayah', bn: 'আয়াত', en: 'Daily Ayah' },
  { id: 'dua', bn: 'দোয়া', en: 'Dua' },
  { id: 'hadith', bn: 'হাদীস', en: 'Hadith' },
  { id: 'ramadan', bn: 'রমজান', en: 'Ramadan' },
  { id: 'jumuah', bn: 'জুমুআ', en: 'Jumu\'ah' },
  { id: 'eid', bn: 'ঈদ', en: 'Eid' },
  { id: 'quote', bn: 'উক্তি', en: 'Quote' },
];

export function WallpapersCardsModule({ uiLang, dark }: WallpapersCardsModuleProps) {
  const bn = uiLang === 'bn';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [themes, setThemes] = useState<CardTheme[]>([]);
  const [presets, setPresets] = useState<CardPreset[]>([]);
  const [category, setCategory] = useState('all');
  const [selectedThemeId, setSelectedThemeId] = useState('emerald-gold');
  const [arabic, setArabic] = useState('فَإِنَّ مَعَ الْعُسْرِ يُسْرًا');
  const [translation, setTranslation] = useState('নিশ্চয়ই কষ্টের সাথেই রয়েছে স্বস্তি।');
  const [reference, setReference] = useState('সূরা আশ-শারহ ৯৪:৫');
  const [fontSize, setFontSize] = useState(52);
  const [align, setAlign] = useState<'center' | 'right' | 'left'>('center');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch('/data/islamic-lifestyle/wallpapers/presets.json')
      .then((r) => r.json())
      .then((j: { themes?: CardTheme[]; presets?: CardPreset[] }) => {
        if (j.themes?.length) {
          setThemes(j.themes);
          setSelectedThemeId(j.themes[0].id);
        }
        if (j.presets?.length) {
          setPresets(j.presets);
        }
      })
      .catch(() => {});
  }, []);

  const activeTheme = useMemo(
    () =>
      themes.find((t) => t.id === selectedThemeId) ?? {
        id: 'emerald-gold',
        nameBn: 'রয়েল এমেরাল্ড',
        nameEn: 'Royal Emerald',
        bgFrom: '#042417',
        bgVia: '#0b4b33',
        bgTo: '#062b1c',
        accent: '#e5c158',
        textColor: '#f8f4ea',
        subColor: '#d7e8de',
        borderStyle: 'double' as const,
      },
    [themes, selectedThemeId]
  );

  const visiblePresets = useMemo(
    () => (category === 'all' ? presets : presets.filter((p) => p.category === category)),
    [presets, category]
  );

  // Draw crisp 1080x1080 Canvas Share Card
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, activeTheme.bgFrom);
    grad.addColorStop(0.5, activeTheme.bgVia);
    grad.addColorStop(1, activeTheme.bgTo);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial light sheen
    const glow = ctx.createRadialGradient(W / 2, H * 0.35, 80, W / 2, H * 0.35, 580);
    glow.addColorStop(0, 'rgba(229,193,88,0.14)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Clean architectural border (no star/triangle motifs)
    ctx.strokeStyle = activeTheme.accent;
    if (activeTheme.borderStyle === 'double') {
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.6;
      ctx.strokeRect(66, 66, W - 132, H - 132);
      ctx.globalAlpha = 1;
    } else if (activeTheme.borderStyle === 'classic') {
      ctx.lineWidth = 3;
      ctx.strokeRect(56, 56, W - 112, H - 112);
    } else {
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.55;
      ctx.strokeRect(64, 64, W - 128, H - 128);
      ctx.globalAlpha = 1;
    }

    const xAnchor = align === 'left' ? 120 : align === 'right' ? W - 120 : W / 2;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';

    // Top ornament line
    ctx.fillStyle = activeTheme.accent;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('نور القرآن  ·  Noorul Quran', W / 2, 130);

    // Helper wrap
    const wrapLines = (text: string, maxWidth: number): string[] => {
      const words = text.split(/\s+/).filter(Boolean);
      const lines: string[] = [];
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      return lines;
    };

    // Arabic text
    ctx.fillStyle = activeTheme.textColor;
    ctx.direction = 'rtl';
    ctx.font = `700 ${fontSize}px "Amiri", "Noto Naskh Arabic", serif`;
    const arLines = wrapLines(arabic, W - 240);
    const arStep = fontSize * 1.65;
    let y = H * 0.42 - ((arLines.length - 1) * arStep) / 2;
    for (const l of arLines) {
      ctx.fillText(l, xAnchor, y);
      y += arStep;
    }

    // Divider bar
    ctx.direction = 'ltr';
    ctx.fillStyle = activeTheme.accent;
    ctx.fillRect(W / 2 - 70, y + 18, 140, 3);

    // Translation
    ctx.fillStyle = activeTheme.subColor;
    ctx.font = '500 34px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
    const trLines = wrapLines(translation, W - 240);
    let ty = y + 86;
    for (const l of trLines) {
      ctx.fillText(l, xAnchor, ty);
      ty += 52;
    }

    // Reference footer
    ctx.textAlign = 'center';
    ctx.fillStyle = activeTheme.accent;
    ctx.font = '600 28px "Hind Siliguri", sans-serif';
    ctx.fillText(reference, W / 2, H - 125);
  }, [activeTheme, arabic, translation, reference, fontSize, align]);

  const handleDownload = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const url = canvas.toDataURL(mime, 0.94);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noorul-quran-card.${format === 'png' ? 'png' : 'jpg'}`;
    a.click();
    setNotice(bn ? `${format.toUpperCase()} কার্ড ডাউনলোড হয়েছে।` : `Downloaded ${format.toUpperCase()} card.`);
    setTimeout(() => setNotice(null), 2200);
  };

  const handleCopy = async () => {
    const txt = `${arabic}\n\n${translation}\n— ${reference}`;
    try {
      await navigator.clipboard.writeText(txt);
      setNotice(bn ? 'লেখা কপি করা হয়েছে।' : 'Text copied.');
      setTimeout(() => setNotice(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (blob && navigator.share) {
        const file = new File([blob], 'noorul-quran-card.png', { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Noorul Quran Card', text: `${translation} — ${reference}` });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: 'Noorul Quran', text: `${arabic}\n${translation}\n— ${reference}` });
      }
    } catch {
      // ignore cancel
    }
  };

  const card = dark
    ? 'bg-[#0c261c] border-[#d4af37]/20 text-[#f5efe2]'
    : 'bg-[#fffdf8] border-[#063120]/10 text-[#142921]';

  return (
    <div className="space-y-5 font-bengali">
      {/* Presets Browser */}
      <section className={`rounded-2xl border p-5 space-y-3 ${card}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                category === c.id
                  ? 'bg-[#063120] text-[#f0d784] border border-[#d4af37]/40'
                  : 'border border-current/15 opacity-75 hover:opacity-100'
              }`}
            >
              {bn ? c.bn : c.en}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {visiblePresets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setArabic(p.arabic);
                setTranslation(bn ? p.bn : p.en);
                setReference(p.reference);
              }}
              className="rounded-xl border border-current/10 p-3 text-left hover:border-[#d4af37] transition cursor-pointer space-y-1"
            >
              <p className="font-arabic text-base line-clamp-1">{p.arabic}</p>
              <p className="text-xs opacity-80 line-clamp-2">{bn ? p.bn : p.en}</p>
              <p className="text-[10px] text-[#d4af37] font-semibold">{p.reference}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Editor & Live Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <section className={`rounded-2xl border p-5 space-y-4 ${card}`}>
          <h3 className="font-bold text-base">{bn ? 'কার্ড এডিটর' : 'Card Studio'}</h3>

          <div>
            <p className="text-xs font-semibold opacity-80 mb-2">{bn ? 'থিম নির্বাচন' : 'Theme'}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {themes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedThemeId(t.id)}
                  className={`rounded-xl border p-2.5 text-left text-[11px] font-semibold cursor-pointer ${
                    selectedThemeId === t.id ? 'border-[#d4af37] ring-1 ring-[#d4af37]' : 'border-current/15'
                  }`}
                  style={{ background: `linear-gradient(135deg, ${t.bgFrom}, ${t.bgVia})`, color: t.textColor }}
                >
                  {bn ? t.nameBn : t.nameEn}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-semibold">
              {bn ? 'আরবি লেখা' : 'Arabic Text'}
              <textarea
                rows={2}
                dir="rtl"
                value={arabic}
                onChange={(e) => setArabic(e.target.value)}
                className={`mt-1 w-full rounded-xl border p-2.5 font-arabic text-xl ${
                  dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#063120]/15'
                }`}
              />
            </label>
            <label className="block text-xs font-semibold">
              {bn ? 'বাংলা / ইংরেজি অনুবাদ' : 'Translation'}
              <textarea
                rows={2}
                value={translation}
                onChange={(e) => setTranslation(e.target.value)}
                className={`mt-1 w-full rounded-xl border p-2.5 text-sm ${
                  dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#063120]/15'
                }`}
              />
            </label>
            <label className="block text-xs font-semibold">
              {bn ? 'সূত্র / রেফারেন্স' : 'Source Reference'}
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${
                  dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#063120]/15'
                }`}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs flex items-center gap-2">
              {bn ? 'আরবি সাইজ:' : 'Size:'}
              <input
                type="range"
                min={34}
                max={74}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
              />
            </label>
            <div className="flex gap-1">
              {(['left', 'center', 'right'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAlign(a)}
                  className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                    align === a ? 'bg-[#d4af37] text-[#063120] border-[#d4af37] font-bold' : 'border-current/15'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleDownload('png')}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#d4af37] text-[#063120] font-bold text-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> PNG
            </button>
            <button
              type="button"
              onClick={() => handleDownload('jpeg')}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#063120] text-[#f0d784] font-bold text-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> JPG
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-current/15 text-xs font-semibold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> {bn ? 'কপি' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#d4af37]/30 text-xs font-semibold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" /> {bn ? 'শেয়ার' : 'Share'}
            </button>
          </div>
          {notice && <p className="text-xs font-semibold text-[#d4af37]">{notice}</p>}
        </section>

        <section className={`rounded-2xl border p-4 flex flex-col items-center gap-2 ${card}`}>
          <canvas
            ref={canvasRef}
            className="w-full max-w-[440px] aspect-square rounded-xl shadow-xl border border-[#d4af37]/25"
          />
          <p className="text-[11px] opacity-65">
            {bn ? '১০৮০ × ১০৮০ উচ্চ-মানের কার্ড (অফলাইনে ডাউনলোডযোগ্য)' : '1080 × 1080 export (works offline)'}
          </p>
        </section>
      </div>
    </div>
  );
}
