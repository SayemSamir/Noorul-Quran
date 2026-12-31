import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, ListVideo, Play, UserRound } from 'lucide-react';
import { toBnDigits } from '../../lib/tafhimData';
import type { ReciterProfile } from '../../lib/reciterProfiles';
import type { Reciter, UiLang } from '../../types';
import { ReciterAvatar } from './ReciterAvatar';

interface FeaturedRecitersHeroProps {
  uiLang: UiLang;
  dark: boolean;
  profiles: ReciterProfile[];
  favoriteProfileIds: Set<string>;
  onListenNow: (reciter: Reciter) => void;
  onPlayAll: (reciter: Reciter) => void;
  onOpenProfile: (profile: ReciterProfile) => void;
  onToggleFavorite: (profileId: string) => void;
}

export function FeaturedRecitersHero({
  uiLang,
  dark,
  profiles,
  favoriteProfileIds,
  onListenNow,
  onPlayAll,
  onOpenProfile,
  onToggleFavorite,
}: FeaturedRecitersHeroProps) {
  const bn = uiLang === 'bn';
  const [activeIdx, setActiveIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  const safeIdx = profiles.length > 0 ? activeIdx % profiles.length : 0;
  const active = profiles[safeIdx];

  useEffect(() => {
    setImgFailed(false);
  }, [active?.profileId]);

  if (!active) return null;

  const isFav = favoriteProfileIds.has(active.profileId);
  const bio = bn ? active.bioBn || active.bioEn : active.bioEn;
  const surahCountText = bn
    ? `${toBnDigits(active.maxSurahCount)}টি সূরা`
    : `${active.maxSurahCount} Surahs`;

  const goPrev = () => setActiveIdx((i) => (i - 1 + profiles.length) % profiles.length);
  const goNext = () => setActiveIdx((i) => (i + 1) % profiles.length);

  return (
    <section
      aria-label={bn ? 'নির্বাচিত কারীগণ' : 'Featured Reciters'}
      className={`rounded-2xl border overflow-hidden islamic-pattern ${
        dark
          ? 'bg-[#0b1f18] border-[#d6b36a]/25 text-[#f5f2ea]'
          : 'bg-[#052e24] border-[#d6b36a]/30 text-[#f5f2ea]'
      }`}
    >
      <div className="p-5 sm:p-6 lg:p-8 flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8">
        {/* Verified Portrait */}
        <div className="relative w-full sm:w-52 lg:w-56 shrink-0 flex items-center justify-center">
          <div className="w-40 h-40 sm:w-48 sm:h-48 lg:w-56 lg:h-56 aspect-square rounded-2xl overflow-hidden border border-[#d6b36a]/35 bg-[#081d14] shadow-xl">
            {!imgFailed && active.image ? (
              <img
                src={active.image}
                alt={active.name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl font-semibold text-[#f0d99a] bg-[#081d14]">
                {active.name
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')}
              </div>
            )}
          </div>
        </div>

        {/* Editorial Details */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#f0d99a] font-medium font-bengali">
                <span>{bn ? 'নির্বাচিত কারী' : 'Featured Reciter'}</span>
                {active.country && (
                  <>
                    <span aria-hidden="true" className="opacity-50">·</span>
                    <span className="text-[#f5f2ea]/75">{active.country}</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={bn ? 'আগের নির্বাচিত কারী' : 'Previous featured reciter'}
                  className="w-9 h-9 rounded-lg border border-white/15 bg-white/5 hover:bg-white/12 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 text-[#f0d99a]" />
                </button>
                <span className="text-[11px] tabular-nums text-[#f5f2ea]/65 px-1.5">
                  {bn
                    ? `${toBnDigits(safeIdx + 1)}/${toBnDigits(profiles.length)}`
                    : `${safeIdx + 1}/${profiles.length}`}
                </span>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={bn ? 'পরের নির্বাচিত কারী' : 'Next featured reciter'}
                  className="w-9 h-9 rounded-lg border border-white/15 bg-white/5 hover:bg-white/12 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-4 h-4 text-[#f0d99a]" />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight leading-tight text-[#f8f5ec]">
                {bn && active.nameBn ? active.nameBn : active.name}
              </h2>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                {bn && active.nameBn && (
                  <p className="text-sm text-[#f5f2ea]/75">{active.name}</p>
                )}
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-lg sm:text-xl text-[#d6b36a]"
                >
                  {active.arabicName}
                </p>
              </div>
            </div>

            {bio && (
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#f5f2ea]/80 max-w-2xl font-bengali">
                {bio}
              </p>
            )}

            {/* Clean unboxed metadata row */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-[#f5f2ea]/75 pt-0.5 font-bengali">
              <span>{active.styles.join(' / ')}</span>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span>{active.riwayahs.join(' / ')}</span>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span className="tabular-nums">{surahCountText}</span>
              {active.supportsAyahAudio && (
                <>
                  <span aria-hidden="true" className="opacity-45">·</span>
                  <span className="text-[#f0d99a]">
                    {bn ? 'আয়াত-ভিত্তিক তিলাওয়াত' : 'Ayah-by-ayah audio'}
                  </span>
                </>
              )}
              {active.versions.length > 1 && (
                <>
                  <span aria-hidden="true" className="opacity-45">·</span>
                  <span className="tabular-nums">
                    {bn
                      ? `${toBnDigits(active.versions.length)}টি সংস্করণ`
                      : `${active.versions.length} editions`}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Primary Action Controls */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onListenNow(active.defaultVersion)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span className="font-bengali">{bn ? 'এখনই শুনুন' : 'Listen Now'}</span>
            </button>

            <button
              type="button"
              onClick={() => onPlayAll(active.defaultVersion)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-[#f5f2ea] text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <ListVideo className="w-4 h-4 text-[#d6b36a]" />
              <span className="font-bengali">{bn ? 'সব সূরা চালান' : 'Play All'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenProfile(active)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/6 hover:bg-white/14 border border-white/15 text-[#f5f2ea] text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <UserRound className="w-4 h-4 text-[#f0d99a]" />
              <span className="font-bengali">{bn ? 'প্রোফাইল' : 'Profile'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(active.profileId)}
              aria-label={
                isFav
                  ? bn
                    ? 'প্রিয় তালিকা থেকে সরান'
                    : 'Remove from favorites'
                  : bn
                  ? 'প্রিয় তালিকায় যোগ করুন'
                  : 'Add to favorites'
              }
              className={`min-w-[44px] min-h-[44px] rounded-xl border inline-flex items-center justify-center cursor-pointer transition-colors ${
                isFav
                  ? 'bg-[#d6b36a]/20 border-[#d6b36a] text-[#f0d99a]'
                  : 'bg-white/6 border-white/15 text-[#f5f2ea]/80 hover:bg-white/12'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-[#d6b36a] text-[#d6b36a]' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Featured Switcher Rail */}
      <div className="px-5 sm:px-6 lg:px-8 py-3 border-t border-white/10 bg-black/15 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {profiles.map((p, idx) => {
          const isCurrent = idx === safeIdx;
          return (
            <button
              key={p.profileId}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                isCurrent
                  ? 'bg-[#d6b36a]/18 border-[#d6b36a]/60 text-[#f0d99a]'
                  : 'bg-transparent border-transparent text-[#f5f2ea]/70 hover:text-[#f5f2ea] hover:bg-white/6'
              }`}
            >
              <ReciterAvatar
                src={p.image}
                name={p.name}
                className="w-6 h-6 rounded-full"
                textClassName="text-[9px] font-semibold"
              />
              <span className="font-bengali">
                {(bn && p.nameBn ? p.nameBn : p.name).split(' ').slice(0, 2).join(' ')}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
