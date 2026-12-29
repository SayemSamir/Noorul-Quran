import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FolderOpen, Layers } from 'lucide-react';
import {
  CATEGORY_25_MAP,
  LIBRARY_CATEGORIES_25,
} from '../../lib/libraryTaxonomy';

interface CategoryDirectoryProps {
  bn: boolean;
  dark: boolean;
  selectedCategory25: string;
  selectedSubcategory: string;
  categoryCounts: Record<string, number>;
  subcategoryCounts: Record<string, number>;
  onSelectCategory25: (catId: string) => void;
  onSelectSubcategory: (subId: string) => void;
}

export function CategoryDirectory({
  bn,
  dark,
  selectedCategory25,
  selectedSubcategory,
  categoryCounts,
  subcategoryCounts,
  onSelectCategory25,
  onSelectSubcategory,
}: CategoryDirectoryProps) {
  const [expanded, setExpanded] = useState(false);

  const activeCategory = selectedCategory25 ? CATEGORY_25_MAP.get(selectedCategory25) : undefined;
  const visibleCategories = expanded
    ? LIBRARY_CATEGORIES_25
    : LIBRARY_CATEGORIES_25.slice(0, 10);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className={`text-base sm:text-lg font-bold font-bengali flex items-center gap-2 ${
              dark ? 'text-[#f5f2ea]' : 'text-[#052e24]'
            }`}
          >
            <Layers className="w-5 h-5 text-[#d6b36a]" />
            {bn ? '২৫টি মূল বিষয়ভিত্তিক বিভাগ' : '25 Islamic Knowledge Categories'}
          </h2>
          <p className={`text-xs font-bengali mt-0.5 ${dark ? 'text-[#a8b3aa]' : 'text-[#052e24]/70'}`}>
            {bn
              ? 'বিষয়ভিত্তিক বই খুঁজতে যেকোনো বিভাগ নির্বাচন করুন — প্রতিটি সংখ্যা আসল বইয়ের তথ্য অনুযায়ী গণনাকৃত।'
              : 'Select any subject to browse verified works—all book counts reflect real indexed items.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedCategory25 && (
            <button
              type="button"
              onClick={() => onSelectCategory25('')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                dark
                  ? 'border-[#d6b36a]/30 text-[#f0d99a] hover:bg-white/10'
                  : 'border-[#052e24]/20 text-[#052e24] hover:bg-[#ebe5d8]'
              }`}
            >
              {bn ? 'সব বিভাগ' : 'All Categories'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
              dark
                ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f0d99a] hover:bg-[#17251f]'
                : 'bg-[#ffffff] border-[#052e24]/15 text-[#052e24] hover:bg-[#f1ede2]'
            }`}
          >
            {expanded ? (
              <>
                <ChevronUp className="w-4 h-4" />
                <span>{bn ? 'সংক্ষিপ্ত করুন' : 'Show Fewer'}</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                <span>
                  {bn
                    ? `সব ${LIBRARY_CATEGORIES_25.length}টি বিষয় দেখুন`
                    : `View All ${LIBRARY_CATEGORIES_25.length} Categories`}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Category Tiles Grid (strictly 1-level surface, zero static pills) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
        {visibleCategories.map((cat) => {
          const active = selectedCategory25 === cat.id;
          const count = categoryCounts[cat.id] ?? 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory25(active ? '' : cat.id)}
              className={`min-h-[68px] p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                active
                  ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                  : dark
                    ? 'bg-[#101b17] border-[#d6b36a]/18 text-[#f5f2ea] hover:border-[#d6b36a]/45'
                    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24] hover:border-[#052e24]/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] opacity-70 tabular-nums">
                <span>{String(cat.number).padStart(2, '0')}.</span>
                <span className="font-semibold">{count.toLocaleString()}</span>
              </div>
              <span className="text-xs sm:text-[13px] font-bold font-bengali leading-snug line-clamp-2">
                {bn ? cat.labelBn : cat.labelEn}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Category Description, Subcategories & Related Categories */}
      {activeCategory && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
            dark
              ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
              : 'bg-[#ffffff] border-[#052e24]/15 text-[#052e24]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs opacity-75">
                <FolderOpen className="w-4 h-4 text-[#d6b36a]" />
                <span>
                  {bn ? `বিভাগ ${activeCategory.number}` : `Category ${activeCategory.number}`}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-semibold">
                  {(categoryCounts[activeCategory.id] ?? 0).toLocaleString()}{' '}
                  {bn ? 'টি বই' : 'books'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold font-bengali">
                {bn ? activeCategory.labelBn : activeCategory.labelEn}
                {bn && (
                  <span className="ml-2 text-xs font-medium opacity-70">
                    ({activeCategory.labelEn})
                  </span>
                )}
              </h3>
              <p className="text-xs sm:text-sm opacity-80 font-bengali max-w-3xl">
                {bn ? activeCategory.descriptionBn : activeCategory.descriptionEn}
              </p>
            </div>
          </div>

          {/* Subcategories */}
          {activeCategory.subcategories.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-current/10">
              <p className="text-[11px] font-semibold opacity-70 font-bengali">
                {bn ? 'উপ-বিষয়সমূহ' : 'Subcategories'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectSubcategory('')}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    !selectedSubcategory
                      ? 'bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/50'
                      : dark
                        ? 'bg-white/6 text-[#a8b3aa] hover:bg-white/12'
                        : 'bg-[#f8f6f0] text-[#052e24] hover:bg-[#ebe5d8]'
                  }`}
                >
                  {bn ? 'সব উপ-বিষয়' : 'All Subcategories'}
                </button>
                {activeCategory.subcategories.map((sub) => {
                  const subCount = subcategoryCounts[`${activeCategory.id}:${sub.id}`] ?? 0;
                  const isSubActive = selectedSubcategory === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => onSelectSubcategory(isSubActive ? '' : sub.id)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition flex items-center gap-1.5 ${
                        isSubActive
                          ? 'bg-[#d6b36a] text-[#052e24]'
                          : dark
                            ? 'bg-white/6 text-[#f5f2ea] hover:bg-white/12'
                            : 'bg-[#f8f6f0] text-[#052e24] hover:bg-[#ebe5d8]'
                      }`}
                    >
                      <span className="font-bengali">{bn ? sub.labelBn : sub.labelEn}</span>
                      <span className="opacity-70 tabular-nums text-[11px]">({subCount})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Related Categories */}
          {activeCategory.relatedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 border-t border-current/10 text-xs">
              <span className="opacity-65 font-bengali">
                {bn ? 'সম্পর্কিত বিভাগ:' : 'Related categories:'}
              </span>
              {activeCategory.relatedIds.map((rid) => {
                const rel = CATEGORY_25_MAP.get(rid);
                if (!rel) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => onSelectCategory25(rid)}
                    className="font-semibold text-[#d6b36a] hover:underline cursor-pointer font-bengali"
                  >
                    {bn ? rel.labelBn : rel.labelEn}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
