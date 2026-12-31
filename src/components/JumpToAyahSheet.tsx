import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { getSurahBnName, normalizeDigits, toBnDigits } from '../lib/quranMeta';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { SurahSummary, UiLang } from '../types';

interface JumpToAyahSheetProps {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
  surahs: SurahSummary[];
  initialSurahNumber?: number;
  onJump: (surah: SurahSummary, ayahNumber: number, openTafsir: boolean) => void;
}

export function JumpToAyahSheet({
  open,
  onClose,
  uiLang,
  surahs,
  initialSurahNumber = 1,
  onJump,
}: JumpToAyahSheetProps) {
  const bn = uiLang === 'bn';
  const [surahQuery, setSurahQuery] = useState('');
  const [ayahQuery, setAyahQuery] = useState('');
  const [pickedSurahNum, setPickedSurahNum] = useState(initialSurahNumber);
  const [pickedAyah, setPickedAyah] = useState(1);
  const dialogPanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setPickedSurahNum(initialSurahNumber);
      setPickedAyah(1);
      setSurahQuery('');
      setAyahQuery('');
    }
  }, [open, initialSurahNumber]);

  useDialogA11y(open, dialogPanelRef, onClose);

  const pickedSurah = useMemo(
    () => surahs.find((s) => s.number === pickedSurahNum) ?? surahs[0] ?? null,
    [surahs, pickedSurahNum]
  );

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    const qAscii = normalizeDigits(q);
    if (!q) return surahs;
    return surahs.filter((s) => {
      const bnName = getSurahBnName(s.number, s.englishName).toLowerCase();
      return (
        String(s.number).includes(qAscii) ||
        toBnDigits(s.number).includes(q) ||
        bnName.includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(q)
      );
    });
  }, [surahs, surahQuery]);

  const ayahNumbers = useMemo(() => {
    const count = pickedSurah?.numberOfAyahs ?? 7;
    const all = Array.from({ length: count }, (_, i) => i + 1);
    const q = ayahQuery.trim();
    const qAscii = normalizeDigits(q);
    if (!q) return all;
    return all.filter((n) => String(n).includes(qAscii) || toBnDigits(n).includes(q));
  }, [pickedSurah, ayahQuery]);

  const handleQuickEnterJump = () => {
    const targetSurah = filteredSurahs.find((s) => s.number === pickedSurahNum) ?? filteredSurahs[0] ?? pickedSurah;
    if (!targetSurah) return;
    const exactNum = Number(normalizeDigits(ayahQuery.trim()));
    const targetAyah =
      Number.isFinite(exactNum) && exactNum >= 1 && exactNum <= targetSurah.numberOfAyahs
        ? Math.round(exactNum)
        : ayahNumbers[0] ?? pickedAyah;
    onJump(targetSurah, targetAyah, false);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={bn ? 'আয়াতে যান' : 'Jump to Ayah'}
      className="fixed inset-0 z-[70] flex items-end md:items-center justify-center"
    >
      <button
        type="button"
        aria-label={bn ? 'বন্ধ করুন' : 'Close'}
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[1px] cursor-pointer"
      />

      <div
        ref={dialogPanelRef}
        className="nq-sheet-up relative z-10 w-full md:max-w-lg rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] text-[var(--nq-text)] border border-[var(--nq-border)] shadow-2xl flex flex-col max-h-[82dvh] overflow-hidden"
      >
        {/* Top handle & header */}
        <div className="shrink-0 bg-[var(--nq-sand)]/85 px-5 pt-2.5 pb-3.5 border-b border-[var(--nq-border)]">
          <div className="w-10 h-1 rounded-full bg-[var(--nq-border)] mx-auto mb-3 md:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
              {bn ? 'আয়াতে যান' : 'Jump to Ayah'}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label={bn ? 'বন্ধ করুন' : 'Close'}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--nq-text-secondary)] hover:bg-[var(--nq-sand-strong)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dual search inputs */}
        <div className="shrink-0 px-3 sm:px-4 pt-3.5 pb-2.5 grid grid-cols-[1fr_92px] sm:grid-cols-[1fr_118px] gap-2 sm:gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] pointer-events-none" />
            <input
              type="text"
              value={surahQuery}
              onChange={(e) => setSurahQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filteredSurahs[0]) {
                  e.preventDefault();
                  setPickedSurahNum(filteredSurahs[0].number);
                  setPickedAyah(1);
                }
              }}
              placeholder={bn ? 'সূরা সার্চ করুন' : 'Search surah'}
              className="w-full h-10 pl-9 pr-3 rounded-full bg-[var(--nq-sand)] border border-transparent focus:border-[var(--nq-brand)] text-sm font-bengali text-[var(--nq-text)] placeholder:text-[var(--nq-muted)] outline-none"
            />
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--nq-muted)] pointer-events-none" />
            <input
              type="text"
              inputMode="numeric"
              value={ayahQuery}
              onChange={(e) => {
                const next = e.target.value;
                setAyahQuery(next);
                const parsed = Number(normalizeDigits(next.trim()));
                if (pickedSurah && Number.isFinite(parsed) && parsed >= 1 && parsed <= pickedSurah.numberOfAyahs) {
                  setPickedAyah(Math.round(parsed));
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleQuickEnterJump();
                }
              }}
              placeholder={bn ? 'আয়াত' : 'Ayah'}
              className="w-full h-10 pl-9 pr-3 rounded-full bg-[var(--nq-sand)] border border-transparent focus:border-[var(--nq-brand)] text-sm font-bengali text-[var(--nq-text)] placeholder:text-[var(--nq-muted)] outline-none"
            />
          </div>
        </div>

        {/* Dual scrollable picker columns */}
        <div className="flex-1 min-h-[260px] px-3 sm:px-4 pb-3 grid grid-cols-[1fr_92px] sm:grid-cols-[1fr_118px] gap-2 sm:gap-2.5 overflow-hidden">
          <div className="overflow-y-auto pr-1 space-y-0.5">
            {filteredSurahs.length === 0 ? (
              <p className="py-8 text-center text-xs font-bengali text-[var(--nq-muted)]">
                {bn ? 'সূরা পাওয়া যায়নি' : 'No surah matched'}
              </p>
            ) : (
              filteredSurahs.map((s) => {
                const selected = s.number === pickedSurah?.number;
                const name = bn ? getSurahBnName(s.number, s.englishName) : s.englishName;
                return (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => {
                      setPickedSurahNum(s.number);
                      setPickedAyah(1);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-[14px] font-bengali transition-colors cursor-pointer truncate ${
                      selected
                        ? 'bg-[var(--nq-sand)] font-bold text-[var(--nq-text)]'
                        : 'text-[var(--nq-text-secondary)] hover:bg-[var(--nq-sand)]/55'
                    }`}
                  >
                    <span className="tabular-nums mr-1.5">
                      {bn ? toBnDigits(s.number) : s.number}.
                    </span>
                    {name}
                  </button>
                );
              })
            )}
          </div>

          <div className="overflow-y-auto pr-1 space-y-0.5">
            {ayahNumbers.length === 0 ? (
              <p className="py-8 text-center text-xs font-bengali text-[var(--nq-muted)]">
                {bn ? 'নেই' : 'None'}
              </p>
            ) : (
              ayahNumbers.map((num) => {
                const selected = num === pickedAyah;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPickedAyah(num)}
                    className={`w-full text-center px-2 py-2.5 rounded-xl text-[14px] tabular-nums font-bengali transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--nq-sand)] font-bold text-[var(--nq-text)]'
                        : 'text-[var(--nq-text-secondary)] hover:bg-[var(--nq-sand)]/55'
                    }`}
                  >
                    {bn ? toBnDigits(num) : num}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Bottom action buttons */}
        <div className="shrink-0 px-4 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] border-t border-[var(--nq-border)] bg-[var(--nq-bg)] grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!pickedSurah}
            onClick={() => {
              if (!pickedSurah) return;
              onJump(pickedSurah, pickedAyah, true);
              onClose();
            }}
            className="min-h-[46px] px-4 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-[var(--nq-text)] text-sm font-bold font-bengali cursor-pointer transition-colors disabled:opacity-45"
          >
            {bn ? 'তাফসীরে যান' : 'Open Tafsir'}
          </button>
          <button
            type="button"
            disabled={!pickedSurah}
            onClick={() => {
              if (!pickedSurah) return;
              onJump(pickedSurah, pickedAyah, false);
              onClose();
            }}
            className="min-h-[46px] px-4 rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali cursor-pointer transition-colors disabled:opacity-45 shadow-sm"
          >
            {bn ? 'আয়াতে যান' : 'Go to Ayah'}
          </button>
        </div>
      </div>
    </div>
  );
}
