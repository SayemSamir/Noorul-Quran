import React, { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Filter,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { registerBackHandler } from '../../lib/backNavigation';
import type { LibraryCatalogMeta } from '../../lib/clientLibrary';
import { toBanglaDigits } from '../../lib/librarySeries';
import { CATEGORY_25_MAP, LIBRARY_CATEGORIES_25 } from '../../lib/libraryTaxonomy';
import type { LibraryCollectionId, LibrarySortOption } from '../../types';

export type LibrarySourceTab = 'all' | 'ibook' | 'islamhouse' | 'dawateislami' | 'alislam';
export type LibraryLangFilter = 'all' | 'bn' | 'en' | 'ur' | 'ar';

export interface LibraryFilterState {
  sourceTab: LibrarySourceTab;
  langFilter: LibraryLangFilter;
  category25: string;
  subcategory: string;
  ibookSection: string;
  author: string;
  publisher: string;
  format: string;
  year: string;
  collection: LibraryCollectionId | '';
  onlineOnly: boolean;
  downloadOnly: boolean;
  sort: LibrarySortOption;
  groupSeries: boolean;
}

const COLLECTION_LABELS: Record<LibraryCollectionId, { bn: string; en: string }> = {
  featured: { bn: 'নির্বাচিত গ্রন্থ', en: 'Featured Books' },
  recent: { bn: 'সাম্প্রতিক সংযোজিত', en: 'Recently Added' },
  editor: { bn: 'সম্পাদকের পছন্দ', en: "Editor's Selection" },
  classical: { bn: 'ধ্রুপদী ইসলামী গ্রন্থ', en: 'Classical Islamic Books' },
  children: { bn: 'শিশু-কিশোর শিক্ষা', en: "Children's Books" },
  research: { bn: 'গবেষণা ও রেফারেন্স', en: 'Research & Reference' },
  recommended: { bn: 'সুপারিশকৃত সংগ্রহ', en: 'Recommended' },
};

interface FilterToolbarProps {
  bn: boolean;
  dark: boolean;
  filters: LibraryFilterState;
  searchQuery: string;
  meta: LibraryCatalogMeta | null;
  totalResults: number;
  totalVolumes?: number;
  visibleCount: number;
  page: number;
  totalPages: number;
  onUpdateFilters: (patch: Partial<LibraryFilterState>) => void;
  onClearAll: () => void;
  onClearSearch: () => void;
}

export function FilterToolbar({
  bn,
  dark,
  filters,
  searchQuery,
  meta,
  totalResults,
  totalVolumes,
  visibleCount,
  page,
  totalPages,
  onUpdateFilters,
  onClearAll,
  onClearSearch,
}: FilterToolbarProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    return registerBackHandler(() => {
      setMobileDrawerOpen(false);
      return true;
    }, 26);
  }, [mobileDrawerOpen]);

  const activeCategoryDef = filters.category25
    ? CATEGORY_25_MAP.get(filters.category25)
    : undefined;

  const activeSubcategoryDef =
    activeCategoryDef && filters.subcategory
      ? activeCategoryDef.subcategories.find((s) => s.id === filters.subcategory)
      : undefined;

  const activeFilterCount = [
    filters.sourceTab !== 'all',
    filters.langFilter !== 'all',
    Boolean(filters.category25),
    Boolean(filters.subcategory),
    Boolean(filters.ibookSection),
    Boolean(filters.author),
    Boolean(filters.publisher),
    Boolean(filters.format),
    Boolean(filters.year),
    Boolean(filters.collection),
    filters.onlineOnly,
    filters.downloadOnly,
    Boolean(searchQuery),
  ].filter(Boolean).length;

  const selectClass = `w-full min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium font-bengali focus:outline-none focus:border-[#d6b36a] ${
    dark
      ? 'bg-[#080f0d] border-[#d6b36a]/25 text-[#f5f2ea]'
      : 'bg-[#f8f6f0] border-[#052e24]/15 text-[#052e24]'
  }`;

  const renderAdvancedFields = (isMobile = false) => (
    <div className={isMobile ? 'space-y-4' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-current/10'}>
      {/* ibook.au Exact Section Select */}
      {meta?.ibookSections && meta.ibookSections.length > 0 && (
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold opacity-75 font-bengali">
            {bn ? 'ibook.au অপশন (সিরিয়াল)' : 'ibook.au Section (Serial)'}
          </span>
          <select
            value={filters.ibookSection}
            onChange={(e) =>
              onUpdateFilters({
                ibookSection: e.target.value,
                sourceTab: e.target.value ? 'ibook' : filters.sourceTab,
              })
            }
            className={selectClass}
          >
            <option value="">{bn ? 'সব ibook.au অপশন' : 'All ibook.au Options'}</option>
            {meta.ibookSections.map((sec) => (
              <option key={sec.slug} value={sec.label}>
                {sec.label} ({sec.count})
              </option>
            ))}
          </select>
        </label>
      )}

      {/* 25 Primary Category Select */}
      <label className="block space-y-1">
        <span className="text-[11px] font-semibold opacity-75 font-bengali">
          {bn ? 'বিষয় / বিভাগ (২৫টি)' : 'Category (25 Subjects)'}
        </span>
        <select
          value={filters.category25}
          onChange={(e) =>
            onUpdateFilters({
              category25: e.target.value,
              subcategory: '',
            })
          }
          className={selectClass}
        >
          <option value="">{bn ? 'সব বিভাগ' : 'All 25 Categories'}</option>
          {LIBRARY_CATEGORIES_25.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {String(cat.number).padStart(2, '0')}. {bn ? cat.labelBn : cat.labelEn}
              {meta?.categoryCounts[cat.id] !== undefined
                ? ` (${meta.categoryCounts[cat.id].toLocaleString()})`
                : ''}
            </option>
          ))}
        </select>
      </label>

      {/* Subcategory Select (enabled when category chosen) */}
      <label className="block space-y-1">
        <span className="text-[11px] font-semibold opacity-75 font-bengali">
          {bn ? 'উপ-বিষয়' : 'Subcategory'}
        </span>
        <select
          value={filters.subcategory}
          disabled={!activeCategoryDef}
          onChange={(e) => onUpdateFilters({ subcategory: e.target.value })}
          className={`${selectClass} disabled:opacity-50`}
        >
          <option value="">
            {activeCategoryDef
              ? bn
                ? 'সব উপ-বিষয়'
                : 'All Subcategories'
              : bn
                ? 'প্রথমে বিভাগ বাছাই করুন'
                : 'Select category first'}
          </option>
          {(activeCategoryDef?.subcategories || []).map((sub) => (
            <option key={sub.id} value={sub.id}>
              {bn ? sub.labelBn : sub.labelEn}
            </option>
          ))}
        </select>
      </label>

      {/* Verified Author Filter */}
      <label className="block space-y-1">
        <span className="text-[11px] font-semibold opacity-75 font-bengali">
          {bn ? 'লেখক / অনুবাদক' : 'Author / Translator'}
        </span>
        <select
          value={filters.author}
          onChange={(e) => onUpdateFilters({ author: e.target.value })}
          className={selectClass}
        >
          <option value="">{bn ? 'সব লেখক' : 'All Authors'}</option>
          {(meta?.topAuthors || []).map((a) => (
            <option key={a.name} value={a.name}>
              {a.name} ({a.count})
            </option>
          ))}
        </select>
      </label>

      {/* Verified Publisher Filter */}
      <label className="block space-y-1">
        <span className="text-[11px] font-semibold opacity-75 font-bengali">
          {bn ? 'প্রকাশনী / উৎস' : 'Publisher'}
        </span>
        <select
          value={filters.publisher}
          onChange={(e) => onUpdateFilters({ publisher: e.target.value })}
          className={selectClass}
        >
          <option value="">{bn ? 'সব প্রকাশনী' : 'All Publishers'}</option>
          {(meta?.topPublishers || []).map((p) => (
            <option key={p.name} value={p.name}>
              {p.name} ({p.count})
            </option>
          ))}
        </select>
      </label>

      {/* Format Filter */}
      <label className="block space-y-1">
        <span className="text-[11px] font-semibold opacity-75 font-bengali">
          {bn ? 'বইয়ের ফরম্যাট' : 'Book Format'}
        </span>
        <select
          value={filters.format}
          onChange={(e) => onUpdateFilters({ format: e.target.value })}
          className={selectClass}
        >
          <option value="">{bn ? 'সব ফরম্যাট' : 'All Formats'}</option>
          <option value="pdf">PDF (Digital Book)</option>
        </select>
      </label>

      {/* Publication Year Filter (shown only when real years exist) */}
      {meta && meta.years.length > 0 && (
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold opacity-75 font-bengali">
            {bn ? 'প্রকাশকাল' : 'Publication Year'}
          </span>
          <select
            value={filters.year}
            onChange={(e) => onUpdateFilters({ year: e.target.value })}
            className={selectClass}
          >
            <option value="">{bn ? 'সব বছর' : 'All Years'}</option>
            {meta.years.map((y) => (
              <option key={y.year} value={y.year}>
                {y.year} ({y.count})
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Collection Select */}
      <label className="block space-y-1">
        <span className="text-[11px] font-semibold opacity-75 font-bengali">
          {bn ? 'বিশেষ সংগ্রহ' : 'Curated Collection'}
        </span>
        <select
          value={filters.collection}
          onChange={(e) =>
            onUpdateFilters({
              collection: e.target.value as LibraryCollectionId | '',
            })
          }
          className={selectClass}
        >
          <option value="">{bn ? 'সব সংগ্রহ' : 'All Collections'}</option>
          {(Object.keys(COLLECTION_LABELS) as LibraryCollectionId[]).map((cid) => (
            <option key={cid} value={cid}>
              {bn ? COLLECTION_LABELS[cid].bn : COLLECTION_LABELS[cid].en}
            </option>
          ))}
        </select>
      </label>

      {/* Availability Checkboxes */}
      <div className="flex flex-col justify-end gap-2 pb-1">
        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer font-bengali">
          <input
            type="checkbox"
            checked={filters.onlineOnly}
            onChange={(e) => onUpdateFilters({ onlineOnly: e.target.checked })}
            className="w-4 h-4 accent-[#052e24] rounded cursor-pointer"
          />
          <span>{bn ? 'অনলাইনে পাঠযোগ্য' : 'Online Reading Available'}</span>
        </label>
        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer font-bengali">
          <input
            type="checkbox"
            checked={filters.downloadOnly}
            onChange={(e) => onUpdateFilters({ downloadOnly: e.target.checked })}
            className="w-4 h-4 accent-[#052e24] rounded cursor-pointer"
          />
          <span>{bn ? 'PDF ডাউনলোডযোগ্য' : 'PDF Download Available'}</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Main Filter & Sort Bar */}
      <div
        className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 ${
          dark ? 'bg-[#101b17] border-[#d6b36a]/20' : 'bg-[#ffffff] border-[#052e24]/10'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Source Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:flex-wrap pb-0.5 lg:pb-0">
            {(
              [
                { id: 'all', bn: 'সকল গ্রন্থাগার', en: 'All Sources' },
                { id: 'ibook', bn: 'বাংলা ও ইংরেজি আর্কাইভ', en: 'Curated Archive' },
                { id: 'islamhouse', bn: 'ইসলামহাউস', en: 'IslamHouse' },
                { id: 'dawateislami', bn: 'বিশ্ব ইসলামী গ্রন্থাগার', en: 'World Library' },
                { id: 'alislam', bn: 'আর্কাইভ ডিজিটাল', en: 'Digital Archive' },
              ] as Array<{ id: LibrarySourceTab; bn: string; en: string }>
            ).map((src) => (
              <button
                key={src.id}
                type="button"
                onClick={() => onUpdateFilters({ sourceTab: src.id })}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                  filters.sourceTab === src.id
                    ? 'bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/50'
                    : dark
                      ? 'bg-[#080f0d] text-[#a8b3aa] border border-white/10 hover:border-[#d6b36a]/40'
                      : 'bg-[#f8f6f0] text-[#052e24] border border-black/8 hover:border-[#052e24]/25'
                }`}
              >
                {bn ? src.bn : src.en}
              </button>
            ))}
          </div>

          {/* Language Pills + Sort + Advanced Filter Trigger */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2">
            {/* Language Switcher */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {(
                [
                  { code: 'all', label: bn ? 'সব ভাষা' : 'All' },
                  { code: 'bn', label: 'বাংলা' },
                  { code: 'en', label: 'English' },
                  { code: 'ar', label: 'العربية' },
                  { code: 'ur', label: 'اردو' },
                ] as Array<{ code: LibraryLangFilter; label: string }>
              ).map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onUpdateFilters({ langFilter: l.code })}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                    filters.langFilter === l.code
                      ? 'bg-[#d6b36a] text-[#052e24]'
                      : dark
                        ? 'bg-white/5 text-[#a8b3aa] border border-white/10 hover:bg-white/10'
                        : 'bg-[#f8f6f0] text-[#052e24] border border-black/8 hover:bg-[#ebe5d8]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Group Multi-Volume Series Toggle */}
              <button
                type="button"
                onClick={() => onUpdateFilters({ groupSeries: !filters.groupSeries })}
                title={
                  bn
                    ? 'একই বইয়ের সব খণ্ড একসাথে দেখুন অথবা আলাদা কার্ডে দেখুন'
                    : 'Toggle grouping multi-volume books together'
                }
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer transition font-bengali ${
                  filters.groupSeries
                    ? 'bg-[#052e24] border-[#d6b36a]/60 text-[#f0d99a]'
                    : dark
                      ? 'bg-white/5 border-white/15 text-[#a8b3aa] hover:border-[#d6b36a]/40'
                      : 'bg-[#f8f6f0] border-[#052e24]/15 text-[#052e24] hover:border-[#052e24]/30'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[#d6b36a]" />
                <span>
                  {filters.groupSeries
                    ? bn
                      ? 'খণ্ড একত্রিত'
                      : 'Grouped'
                    : bn
                      ? 'আলাদা খণ্ড'
                      : 'Individual'}
                </span>
              </button>

              {/* Sort Select */}
              <div className="relative inline-flex items-center">
                <ArrowUpDown className="w-3.5 h-3.5 absolute left-2.5 pointer-events-none text-[#d6b36a]" />
                <select
                  aria-label={bn ? 'সাজানোর ক্রম' : 'Sort books'}
                  value={filters.sort}
                  onChange={(e) =>
                    onUpdateFilters({ sort: e.target.value as LibrarySortOption })
                  }
                  className={`min-h-[38px] pl-8 pr-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer font-bengali focus:outline-none ${
                    dark
                      ? 'bg-[#080f0d] border-[#d6b36a]/25 text-[#f5f2ea]'
                      : 'bg-[#f8f6f0] border-[#052e24]/15 text-[#052e24]'
                  }`}
                >
                  <option value="serial">{bn ? 'সিরিয়াল ও খণ্ড অনুযায়ী' : 'Serial & Volume Order'}</option>
                  <option value="alpha_asc">{bn ? 'শিরোনাম (ক–হ / A–Z)' : 'Title (A–Z)'}</option>
                  <option value="alpha_desc">{bn ? 'শিরোনাম (হ–ক / Z–A)' : 'Title (Z–A)'}</option>
                  <option value="pages_desc">{bn ? 'সর্বাধিক পৃষ্ঠা' : 'Page Count'}</option>
                  <option value="recent">{bn ? 'সাম্প্রতিক সংযোজিত' : 'Recently Added'}</option>
                </select>
              </div>

              {/* Desktop Advanced Filters Toggle */}
              <button
                type="button"
                onClick={() => setAdvancedOpen((v) => !v)}
                className={`hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                  advancedOpen
                    ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/50'
                    : dark
                      ? 'bg-white/5 border-[#d6b36a]/25 text-[#f5f2ea] hover:bg-white/10'
                      : 'bg-[#f8f6f0] border-[#052e24]/15 text-[#052e24] hover:bg-[#ebe5d8]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#d6b36a]" />
                <span>{bn ? 'উন্নত ফিল্টার' : 'Filters'}</span>
              </button>

              {/* Mobile Filter Drawer Trigger */}
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="md:hidden inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/40 text-xs font-bold cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5" />
                <span>{bn ? 'ফিল্টার' : 'Filters'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Collapsible Advanced Filter Grid */}
        {advancedOpen && <div className="hidden md:block">{renderAdvancedFields(false)}</div>}

        {/* Active Filter Indicators & Clear All */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-current/10 text-xs">
            <span className="opacity-70 font-semibold font-bengali">
              {bn ? 'সক্রিয় ফিল্টার:' : 'Active filters:'}
            </span>

            {searchQuery && (
              <button
                type="button"
                onClick={onClearSearch}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#d6b36a]/18 border border-[#d6b36a]/40 text-xs font-semibold cursor-pointer"
              >
                <span>“{searchQuery}”</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.ibookSection && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ ibookSection: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#052e24] border border-[#d6b36a]/45 text-[#f0d99a] text-xs font-semibold cursor-pointer font-bengali"
              >
                <span>{filters.ibookSection}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.category25 && activeCategoryDef && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ category25: '', subcategory: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#052e24] text-[#f0d99a] text-xs font-semibold cursor-pointer font-bengali"
              >
                <span>{bn ? activeCategoryDef.labelBn : activeCategoryDef.labelEn}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {activeSubcategoryDef && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ subcategory: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0b4635] text-[#f0d99a] text-xs font-semibold cursor-pointer font-bengali"
              >
                <span>{bn ? activeSubcategoryDef.labelBn : activeSubcategoryDef.labelEn}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.collection && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ collection: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#d6b36a]/18 border border-[#d6b36a]/40 text-xs font-semibold cursor-pointer font-bengali"
              >
                <span>
                  {bn
                    ? COLLECTION_LABELS[filters.collection].bn
                    : COLLECTION_LABELS[filters.collection].en}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.author && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ author: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/8 dark:bg-white/10 text-xs font-semibold cursor-pointer font-bengali"
              >
                <span>{filters.author}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.publisher && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ publisher: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/8 dark:bg-white/10 text-xs font-semibold cursor-pointer font-bengali"
              >
                <span>{filters.publisher}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.langFilter !== 'all' && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ langFilter: 'all' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/8 dark:bg-white/10 text-xs font-semibold cursor-pointer"
              >
                <span>{filters.langFilter.toUpperCase()}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.format && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ format: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/8 dark:bg-white/10 text-xs font-semibold cursor-pointer"
              >
                <span>{filters.format.toUpperCase()}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.year && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ year: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/8 dark:bg-white/10 text-xs font-semibold cursor-pointer"
              >
                <span>{filters.year}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.onlineOnly && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ onlineOnly: false })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/8 dark:bg-white/10 text-xs font-semibold cursor-pointer font-bengali"
              >
                <span>{bn ? 'অনলাইনে পাঠযোগ্য' : 'Online Reading'}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.downloadOnly && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ downloadOnly: false })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/8 dark:bg-white/10 text-xs font-semibold cursor-pointer font-bengali"
              >
                <span>{bn ? 'ডাউনলোডযোগ্য' : 'Downloadable'}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            <button
              type="button"
              onClick={onClearAll}
              className="ml-auto inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold text-[#d6b36a] hover:underline cursor-pointer font-bengali"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{bn ? 'সব ফিল্টার মুছুন' : 'Clear All Filters'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Exact Result Counts Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs opacity-80 font-bengali">
        <span className="tabular-nums">
          {bn
            ? `পাতা ${toBanglaDigits(page)}/${toBanglaDigits(totalPages)} · প্রদর্শিত ${toBanglaDigits(visibleCount)}টি · মোট ${toBanglaDigits(totalResults)}টি ${filters.groupSeries ? 'বই/সিরিজ' : 'বই'}${
                totalVolumes && filters.groupSeries && totalVolumes > totalResults
                  ? ` (${toBanglaDigits(totalVolumes)}টি মোট খণ্ডসহ)`
                  : ''
              }`
            : `Page ${page}/${totalPages} · Showing ${visibleCount} · ${totalResults.toLocaleString()} ${filters.groupSeries ? 'titles/series' : 'books'}${
                totalVolumes && filters.groupSeries && totalVolumes > totalResults
                  ? ` (${totalVolumes.toLocaleString()} total volumes)`
                  : ''
              }`}
        </span>
      </div>

      {/* Mobile Slide-Up Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'ফিল্টার ও বাছাই' : 'Filters'}
          className="fixed inset-0 z-50 md:hidden bg-black/60 backdrop-blur-xs flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div
            className={`w-full max-h-[86vh] overflow-y-auto rounded-t-2xl border-t p-5 space-y-5 ${
              dark
                ? 'bg-[#0e1814] border-[#d6b36a]/30 text-[#f5f2ea]'
                : 'bg-[#ffffff] border-[#052e24]/15 text-[#052e24]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-current/10 pb-3">
              <h3 className="text-base font-bold font-bengali flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#d6b36a]" />
                {bn ? 'বই ফিল্টার ও বাছাই' : 'Filter & Sort Books'}
              </h3>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderAdvancedFields(true)}

            <div className="flex items-center gap-2.5 pt-2 sticky bottom-0 bg-inherit pb-1">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setMobileDrawerOpen(false);
                }}
                className={`flex-1 min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer ${
                  dark
                    ? 'border-white/15 bg-white/5 text-[#f5f2ea]'
                    : 'border-black/15 bg-[#f8f6f0] text-[#052e24]'
                }`}
              >
                {bn ? 'সব মুছুন' : 'Reset All'}
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold cursor-pointer"
              >
                {bn ? `ফলাফল দেখুন (${totalResults.toLocaleString()})` : `Show Results (${totalResults.toLocaleString()})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
