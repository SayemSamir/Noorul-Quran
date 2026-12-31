import React from 'react';
import { BookText, Bookmark, Home, Lightbulb, Menu } from 'lucide-react';
import type { AppTab, UiLang } from '../types';

interface MobileBottomNavProps {
  uiLang: UiLang;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenMenu: () => void;
}

export function MobileBottomNav({
  uiLang,
  activeTab,
  onSelectTab,
  onOpenMenu,
}: MobileBottomNavProps) {
  const bn = uiLang === 'bn';

  const items: Array<{
    id: 'home' | 'subjects' | 'collections' | 'memorization' | 'menu';
    labelBn: string;
    labelEn: string;
    icon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: 'home',
      labelBn: 'হোম',
      labelEn: 'Home',
      icon: (active) => <Home className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.9} />,
    },
    {
      id: 'subjects',
      labelBn: 'বিষয়',
      labelEn: 'Subjects',
      icon: (active) => <BookText className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.9} />,
    },
    {
      id: 'collections',
      labelBn: 'কালেকশন',
      labelEn: 'Saved',
      icon: (active) => <Bookmark className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.9} />,
    },
    {
      id: 'memorization',
      labelBn: 'মুখস্থ করুন',
      labelEn: 'Hifz',
      icon: (active) => <Lightbulb className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.9} />,
    },
    {
      id: 'menu',
      labelBn: 'মেনু',
      labelEn: 'More',
      icon: () => <Menu className="w-[21px] h-[21px]" strokeWidth={1.9} />,
    },
  ];

  const isItemActive = (id: string) => {
    if (id === 'home') return activeTab === 'home';
    if (id === 'collections') return activeTab === 'collections' || activeTab === 'bookmarks';
    return activeTab === id;
  };

  return (
    <nav
      aria-label={bn ? 'মোবাইল নেভিগেশন' : 'Mobile navigation'}
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--nq-border)] bg-[var(--nq-nav-bg)] backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(31,25,21,0.06)]"
    >
      <div className="grid grid-cols-5 items-center min-h-[62px] px-1">
        {items.map((item) => {
          const active = isItemActive(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'menu') {
                  onOpenMenu();
                } else {
                  onSelectTab(item.id);
                }
              }}
              aria-current={active ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-0.5 min-h-[54px] px-0.5 cursor-pointer transition-colors min-w-0"
            >
              <span
                className={`w-12 h-7 rounded-full flex items-center justify-center transition-colors ${
                  active
                    ? 'bg-[var(--nq-nav-pill)] text-[var(--nq-brand)]'
                    : 'text-[var(--nq-text-secondary)]'
                }`}
              >
                {item.icon(active)}
              </span>
              <span
                className={`text-[10.5px] leading-tight truncate max-w-full ${
                  bn ? 'font-bengali' : 'font-sans'
                } ${
                  active
                    ? 'font-bold text-[var(--nq-brand)]'
                    : 'font-medium text-[var(--nq-text-secondary)]'
                }`}
              >
                {bn ? item.labelBn : item.labelEn}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
