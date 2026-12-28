import React from 'react';
import { BookOpen, MoonStar, HelpCircle, Code2, Globe } from 'lucide-react';
import type { AppTab, UiLang } from '../types';
import { HEADER_HELP_IDS, INFO_PAGES } from '../lib/infoCenterData';

interface FooterProps {
  uiLang: UiLang;
  onSelectTab: (tab: AppTab) => void;
  onOpenInfoPage: (pageId: string) => void;
}

export function Footer({ uiLang, onSelectTab, onOpenInfoPage }: FooterProps) {
  const bn = uiLang === 'bn';

  const helpLinks = HEADER_HELP_IDS
    .map((id) => INFO_PAGES.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <footer className="bg-[#052e24] text-[#f5f2ea] border-t border-[#d6b36a]/25 relative overflow-hidden font-bengali">
      {/* Subtle Islamic Geometric Pattern Overlay */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none islamic-pattern" />

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-[calc(7rem+env(safe-area-inset-bottom))] md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-12 border-b border-[#d6b36a]/15">
          
          {/* 1. Brand Introduction */}
          <div className="md:col-span-2 lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/icons/mipmap-xxxhdpi/ic_launcher.png"
                alt="Noorul Quran"
                className="w-12 h-12 rounded-xl shadow-md border-2 border-[#d6b36a]/40 object-cover"
              />
              <div>
                <h3 className={`text-xl sm:text-2xl font-bold text-[#f0d99a] ${bn ? 'font-bengali leading-snug' : 'tracking-wide'}`}>
                  {bn ? 'নূরুল কুরআন' : 'Noorul Quran'}
                </h3>
                <p className="text-xs text-[#a8b3aa] italic font-medium">
                  {bn ? 'কুরআনের আলোয় জীবন গড়ি।' : 'Illuminate your life with the light of Quran.'}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#f5f2ea]/80 leading-relaxed max-w-md">
              {bn
                ? 'নূরুল কুরআন একটি আধুনিক ইসলামিক প্ল্যাটফর্ম যা পবিত্র কুরআন, হাদীস, প্রামাণিক ইসলামিক জ্ঞান, তিলাওয়াত এবং শেখার সম্পদ সবার জন্য সহজলভ্য করার জন্য নিবেদিত।'
                : 'Noorul Quran is a digital Islamic platform dedicated to making the Holy Quran, Hadith, authentic Islamic knowledge, recitations, and learning resources accessible to everyone.'}
            </p>

            <div className="pt-2 flex items-center gap-2 text-xs text-[#f0d99a] bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 w-fit">
              <Globe className="w-4 h-4 text-[#d6b36a]" />
              <span>{bn ? 'বাংলা ও ইংরেজি উভয় ভাষায় উপলব্ধ' : 'Available in Bengali & English'}</span>
            </div>
          </div>

          {/* 2. Quran & Hadith */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#f0d99a] flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              {bn ? 'কুরআন ও হাদীস' : 'Quran & Hadith'}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#a8b3aa]">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('quran');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'আল-কুরআন' : 'Al-Quran'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('hadith');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'হাদীস কালেকশন' : 'Hadith Collection'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('quran');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'তাফসীর ও তাফহীম' : 'Tafsir'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('reciters');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? '৭১ জন কারী' : '71 Reciters'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('library');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'ইসলামিক লাইব্রেরি' : 'Islamic Library'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('bookmarks');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'বুকমার্কস' : 'Bookmarks'}
                </button>
              </li>
            </ul>
          </div>

          {/* 3. Islamic Lifestyle */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#f0d99a] flex items-center gap-2">
              <MoonStar className="w-4 h-4" />
              {bn ? 'ইসলামিক লাইফস্টাইল' : 'Islamic Lifestyle'}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#a8b3aa]">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('lifestyle');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'নামাজের সময়সূচি ও অ্যালার্ট' : 'Prayer Times'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('lifestyle');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'দোয়া ও আযকার' : 'Dua & Adhkar'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('lifestyle');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'কিবলা কম্পাস' : 'Qibla Finder'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('lifestyle');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'রমজান ও ইসলামিক ক্যালেন্ডার' : 'Ramadan & Calendar'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('lifestyle');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'যাকাত ক্যালকুলেটর' : 'Zakat Calculator'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('lifestyle');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                >
                  {bn ? 'আল্লাহর ৯৯ নাম' : '99 Names of Allah'}
                </button>
              </li>
            </ul>
          </div>

          {/* 4. Help & Information (সহায়তা ও তথ্য) */}
          <div className="space-y-4 lg:col-span-2">
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#f0d99a] flex items-center gap-2">
              <HelpCircle className="w-4 h-4" />
              {bn ? 'সহায়তা ও তথ্য' : 'Help & Information'}
            </h4>
            <ul className="space-y-2 text-sm text-[#a8b3aa]">
              {helpLinks.map((lnk) => (
                <li key={lnk.id}>
                  <button
                    type="button"
                    onClick={() => onOpenInfoPage(lnk.id)}
                    className="hover:text-[#f0d99a] transition cursor-pointer text-left"
                  >
                    {bn ? lnk.labelBn : lnk.labelEn}
                  </button>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Developer, Legal & Copyright Bottom Section */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-[#a8b3aa]">
          
          {/* Developer Credit */}
          <div className="flex items-center gap-2 bg-[#101b17] px-4 py-2.5 rounded-xl border border-[#d6b36a]/25 shadow-sm">
            <Code2 className="w-4 h-4 text-[#d6b36a]" />
            <span>
              {bn ? 'ডেভেলপার:' : 'Developed by'}{' '}
              <span className="text-[#f0d99a] font-semibold">
                Gazi Sayem Uddin Samir
              </span>
            </span>
          </div>

          {/* Legal Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 opacity-85">
            <button
              type="button"
              onClick={() => onOpenInfoPage('privacy-policy')}
              className="hover:text-[#f0d99a] cursor-pointer"
            >
              {bn ? 'প্রাইভেসি পলিসি' : 'Privacy Policy'}
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => onOpenInfoPage('terms')}
              className="hover:text-[#f0d99a] cursor-pointer"
            >
              {bn ? 'শর্তাবলী' : 'Terms & Conditions'}
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => onOpenInfoPage('copyright')}
              className="hover:text-[#f0d99a] cursor-pointer"
            >
              {bn ? 'কপিরাইট' : 'Copyright'}
            </button>
          </div>

        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-8 pt-6 border-t border-white/10 text-center space-y-2">
          <p className="text-xs text-[#f0d99a] font-semibold tracking-wide">
            © 2026 Noorul Quran. সর্বস্বত্ব সংরক্ষিত।
          </p>
          <p className="text-[11px] text-[#a8b3aa] italic font-serif">
            কুরআনের আলোয় আলোকিত হোক প্রতিটি জীবন।
          </p>
        </div>

      </div>
    </footer>
  );
}
