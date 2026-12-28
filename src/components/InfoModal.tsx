import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Code2,
  ExternalLink,
  FileText,
  Globe,
  Heart,
  HelpCircle,
  MessageSquare,
  Search,
  Send,
  Shield,
  Sparkles,
  Terminal,
  Workflow,
  X,
} from 'lucide-react';
import type { UiLang } from '../types';

interface InfoModalProps {
  pageId: string | null;
  uiLang: UiLang;
  onClose: () => void;
}

export function InfoModal({ pageId, uiLang, onClose }: InfoModalProps) {
  const bn = uiLang === 'bn';

  // State for interactive forms
  const [featureTitle, setFeatureTitle] = useState('');
  const [featureCategory, setFeatureCategory] = useState('Quran Reading');
  const [featureDesc, setFeatureDesc] = useState('');
  const [featureWhy, setFeatureWhy] = useState('');
  const [featureEmail, setFeatureEmail] = useState('');
  const [featureSubmitted, setFeatureSubmitted] = useState(false);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactCategory, setContactCategory] = useState('General Inquiry');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const [errorContentType, setErrorContentType] = useState('Arabic Quran Text');
  const [errorSurah, setErrorSurah] = useState('');
  const [errorAyah, setErrorAyah] = useState('');
  const [errorCurrent, setErrorCurrent] = useState('');
  const [errorDesc, setErrorDesc] = useState('');
  const [errorSuggested, setErrorSuggested] = useState('');
  const [errorEmail, setErrorEmail] = useState('');
  const [errorSubmitted, setErrorSubmitted] = useState(false);

  // FAQ state
  const [faqSearch, setFaqSearch] = useState('');
  const [faqCategory, setFaqCategory] = useState('all');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Help center accordion state
  const [openHelpSection, setOpenHelpSection] = useState<string | null>('getting-started');

  if (!pageId) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-fade-in font-bengali"
    >
      <div
        className="absolute inset-0 cursor-pointer"
        onClick={onClose}
        aria-label="Close overlay"
      />

      <div className="relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden bg-[#fffdf8] dark:bg-[#071c14] text-[#142921] dark:text-[#f5efe2] border-[#d4af37]/30">
        
        {/* Modal Header */}
        <div className="bg-[#063120] text-[#f8f4ea] px-6 py-4 flex items-center justify-between gap-3 border-b border-[#d4af37]/30 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#d4af37]/20 border border-[#d4af37]/40 text-[#f0d784] flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-bold text-base sm:text-lg text-[#f0d784]">
                {pageId === 'about' && (bn ? 'নূরুল কুরআন সম্পর্কে' : 'About Noorul Quran')}
                {pageId === 'updates' && (bn ? 'প্রজেক্ট আপডেট' : 'Project Updates')}
                {pageId === 'sources' && (bn ? 'তথ্যসূত্র ও কৃতজ্ঞতা' : 'Sources & Credits')}
                {pageId === 'help' && (bn ? 'সাহায্য কেন্দ্র' : 'Help Center')}
                {pageId === 'faq' && (bn ? 'জিজ্ঞাসা (FAQ)' : 'Frequently Asked Questions')}
                {pageId === 'feature-request' && (bn ? 'ফিচার অনুরোধ' : 'Request a Feature')}
                {pageId === 'contact' && (bn ? 'যোগাযোগ করুন' : 'Contact Us')}
                {pageId === 'report-error' && (bn ? 'কনটেন্ট সংশোধনের অনুরোধ' : 'Report a Content Error')}
                {pageId === 'privacy-policy' && (bn ? 'প্রাইভেসি পলিসি' : 'Privacy Policy')}
                {pageId === 'terms' && (bn ? 'ব্যবহারের শর্তাবলি' : 'Terms & Conditions')}
                {pageId === 'copyright' && (bn ? 'কপিরাইট ও লাইসেন্স' : 'Copyright & Licensing')}
              </h2>
              <p className="text-[11px] text-emerald-100/75">
                {bn ? 'নূরুল কুরআন · অফিসিয়াল ইনফরমেশন সেন্টার' : 'Noorul Quran · Official Information Center'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#f0d784] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 text-sm sm:text-base leading-relaxed">
          
          {/* 1. ABOUT PAGE */}
          {pageId === 'about' && (
            <div className="space-y-6">
              <div className="rounded-2xl p-6 bg-[#063120] text-[#f8f4ea] islamic-pattern border border-[#d4af37]/30 space-y-3">
                <p className="font-arabic text-2xl text-[#f0d784]">নُورُ الْقُرْآنِ الْكَرِيمِ</p>
                <h1 className="text-2xl sm:text-3xl font-bold">নূরুল কুরআন</h1>
                <p className="text-sm italic text-[#f0d784]">“কুরআনের আলোয় জীবন গড়ি।”</p>
                <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed pt-2">
                  নূরুল কুরআন একটি ইসলামিক ডিজিটাল প্ল্যাটফর্ম, যার উদ্দেশ্য হলো পবিত্র আল-কুরআন অধ্যয়ন, বোঝা এবং দৈনন্দিন জীবনে কুরআনের শিক্ষা অনুসরণের জন্য প্রয়োজনীয় ডিজিটাল সুবিধাগুলো সহজভাবে এক জায়গায় তুলে ধরা।
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-5 rounded-2xl border bg-black/5 dark:bg-white/5 border-current/10 space-y-2">
                  <h3 className="font-bold text-base text-[#0b4b33] dark:text-[#f0d784] flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    {bn ? 'আমাদের ভিশন' : 'Our Vision'}
                  </h3>
                  <p className="opacity-85 text-sm">
                    প্রযুক্তির সহায়তায় মানুষের কাছে কুরআন অধ্যয়নকে আরও সহজ, সুন্দর ও সহজলভ্য করে তোলা।
                  </p>
                </div>
                <div className="p-5 rounded-2xl border bg-black/5 dark:bg-white/5 border-current/10 space-y-2">
                  <h3 className="font-bold text-base text-[#0b4b33] dark:text-[#f0d784] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    {bn ? 'আমাদের মিশন' : 'Our Mission'}
                  </h3>
                  <ul className="list-disc list-inside space-y-1 text-sm opacity-85">
                    <li>কুরআন অধ্যয়নের জন্য সহজ ও ব্যবহারবান্ধব পরিবেশ তৈরি করা।</li>
                    <li>নির্ভরযোগ্য উৎস থেকে ইসলামিক কনটেন্ট উপস্থাপন করা।</li>
                    <li>বাংলা ভাষাভাষী ব্যবহারকারীদের জন্য সহজ অভিজ্ঞতা তৈরি করা।</li>
                    <li>কুরআন পড়া, শোনা ও শেখার অভিজ্ঞতাকে উন্নত করা।</li>
                  </ul>
                </div>
              </div>

              <div className="p-6 rounded-2xl border border-[#d4af37]/30 bg-[#0c261c] text-[#f5efe2] space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-[#d4af37] text-[#063120] font-bold text-xl flex items-center justify-center shadow-lg">
                    GS
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#f0d784]">Gazi Sayem Uddin Samir</h3>
                    <p className="text-xs text-emerald-200/80">Lead Software Engineer & Creator</p>
                  </div>
                </div>
                <p className="text-sm opacity-90">
                  নূরুল কুরআন প্রজেক্টের ডিজাইন, স্থাপত্য এবং সার্বিক কোডিং সম্পন্ন করেছেন গাজী ছায়েম উদ্দিন সামির।
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <a
                    href="https://github.com/SayemSamir"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#f0d784] transition"
                  >
                    <Code2 className="w-4 h-4" />
                    <span>GitHub Profile</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                  <a
                    href="https://github.com/SayemSamir/Noorul-Quran"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#d4af37] text-[#063120] hover:bg-[#f0d784] text-xs font-bold transition"
                  >
                    <Terminal className="w-4 h-4" />
                    <span>Repository</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* 2. UPDATES PAGE */}
          {pageId === 'updates' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-100 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base">v2.5.0 Release — Global & Audio Enhancement</h3>
                  <p className="text-xs opacity-80 mt-0.5">Released: December 2026</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-bold shrink-0">
                  Latest
                </span>
              </div>

              <div className="space-y-4">
                {[
                  {
                    version: 'v2.5.0',
                    date: 'December 2026',
                    title: 'গ্লোবাল ভাষা অনুবাদ ও তাফসীর সংযোজন',
                    badge: 'New Feature',
                    items: [
                      'বিশ্বের ৫৬+ ভাষার সমর্থনসহ রিয়েল-টাইম ডোমেন অনুবাদ ইঞ্জিন যুক্ত করা হয়েছে।',
                      'আইবন কাসীর ও তাফহীমুল কুরআন তাফসীর অন-ডিমান্ড অনুবাদ প্যানেল যুক্ত করা হয়েছে।',
                      'অফলাইন অডিও ম্যানেজার ও মেমোরি ক্যাশিং অপ্টিমাইজ করা হয়েছে।',
                    ],
                  },
                  {
                    version: 'v2.0.0',
                    date: 'November 2026',
                    title: '৭১ কারী অডিও ও ইসলামিক লাইফস্টাইল',
                    badge: 'Major Update',
                    items: [
                      '৭১ জন প্রখ্যাত কারীর তিলাওয়াত ও দ্বৈত কারী স্লট সিস্টেম চালু করা হয়েছে।',
                      'নামাজের সময়সূচি, কিবলা কম্পাস ও জাকাত ক্যালকুলেটর মডিউল তৈরি করা হয়েছে।',
                      'মোবাইল এবং ট্যাবলেটের জন্য আধুনিক সাইড-ওভার ড্রয়ার নেভিগেশন।',
                    ],
                  },
                  {
                    version: 'v1.0.0',
                    date: 'October 2026',
                    title: 'নূরুল কুরআন প্রাথমিক প্রকাশ',
                    badge: 'Initial Release',
                    items: [
                      '১১৪টি সূরা, বাংলা ও ইংরেজি অনুবাদ এবং শব্দভিত্তিক অর্থ সংযোগ।',
                      'সহীহ বুখারী, মুসলিম ও অন্যান্য প্রধান হাদীস কালেকশন ইন্টিগ্রেশন।',
                    ],
                  },
                ].map((rel, idx) => (
                  <div key={idx} className="p-5 rounded-2xl border bg-black/5 dark:bg-white/5 border-current/10 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#0b4b33] dark:text-[#f0d784]">{rel.version}</span>
                        <span className="text-xs opacity-60">· {rel.date}</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#d4af37]/20 text-[#0b4b33] dark:text-[#f0d784] text-[11px] font-bold">
                        {rel.badge}
                      </span>
                    </div>
                    <h4 className="font-bold text-base">{rel.title}</h4>
                    <ul className="list-disc list-inside space-y-1 text-sm opacity-85">
                      {rel.items.map((it, iIdx) => (
                        <li key={iIdx}>{it}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="p-5 rounded-2xl border text-center space-y-3 bg-black/5 dark:bg-white/5 border-current/10">
                <p className="text-sm opacity-85">
                  সরাসরি গিটহাব প্রজেক্টে রিলিজ ও কমিট দেখতে ভিজিট করুন:
                </p>
                <a
                  href="https://github.com/SayemSamir/Noorul-Quran/releases"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0b4b33] text-[#f0d784] text-xs font-bold hover:bg-[#063120] transition"
                >
                  <Code2 className="w-4 h-4" />
                  <span>View GitHub Releases</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}

          {/* 3. SOURCES & CREDITS PAGE */}
          {pageId === 'sources' && (
            <div className="space-y-6">
              <p className="text-sm opacity-85 leading-relaxed">
                নূরুল কুরআন প্রজেক্টে ব্যবহৃত সকল টেক্সট, অনুবাদ, তাফসীর, হাদীস এবং অডিওর প্রামাণিক উৎস নিচে স্বচ্ছভাবে তুলে ধরা হলো:
              </p>

              <div className="space-y-4">
                {[
                  {
                    title: 'এ. কুরআন টেক্সট (Quran Text)',
                    provider: 'Al Quran Cloud & Tanzil Project API',
                    url: 'https://alquran.cloud',
                    desc: 'উসমানি স্ক্রিপ্ট অনুযায়ী ভাউয়েলযুক্ত নির্ভুল আরবি কুরআনিক আয়াত ডাটা।',
                  },
                  {
                    title: 'বি. বাংলা ও আন্তর্জাতিক অনুবাদ (Translations)',
                    provider: 'King Fahd Complex & AlQuran Cloud Edition API',
                    url: 'https://quran.com',
                    desc: 'সহীহ বাংলা অনুবাদ এবং বিশ্বের বিভিন্ন ভাষার প্রামাণিক অনুবাদ সংস্করণ।',
                  },
                  {
                    title: 'সি. তাফসীর ও ব্যাখ্যা (Tafsir)',
                    provider: 'Tafsir API (spa5k/tafsir_api) & Tafhimul Quran Offline Archive',
                    url: 'https://github.com/spa5k/tafsir_api',
                    desc: 'তাফসীর ইবনে কাসীর, তাফসীর আল-মুয়স্সার ও মাওলানা মওদূদীর তাফহীমুল কুরআন টীকা।',
                  },
                  {
                    title: 'ডি. অডিও তিলাওয়াত (Audio Recitations)',
                    provider: 'Every Ayah & MP3Quran CDN',
                    url: 'https://everyayah.com',
                    desc: '৭১ জন প্রখ্যাত কারীর উচ্চমানের ডিজিটাল অডিও স্ট্রিম ও সূরা ফাইল।',
                  },
                  {
                    title: 'ই. হাদীস কালেকশন (Hadith Sources)',
                    provider: 'Fawaz Ahmed Hadith API (JSON Edition)',
                    url: 'https://github.com/fawazahmed0/hadith-api',
                    desc: 'সিহাহ সিত্তাহ ও অন্যান্য প্রধান হাদীস গ্রন্থের আরবি ও বাংলা/ইংরেজি অনুবাদ।',
                  },
                  {
                    title: 'এফ. টেকনোলজি ও লাইব্রেরি (Open Source Tech)',
                    provider: 'React, Vite, Tailwind CSS, Lucide Icons & Capacitor',
                    url: 'https://react.dev',
                    desc: 'আধুনিক ওয়েব ফ্রেমওয়ার্ক, ফাস্ট বিল্ড টুল এবং ইউআই কম্পোনেন্ট লাইব্রেরি।',
                  },
                ].map((src, idx) => (
                  <div key={idx} className="p-5 rounded-2xl border bg-black/5 dark:bg-white/5 border-current/10 space-y-2">
                    <h3 className="font-bold text-base text-[#0b4b33] dark:text-[#f0d784]">{src.title}</h3>
                    <p className="text-sm font-semibold">প্রদানকারী: {src.provider}</p>
                    <p className="text-sm opacity-80">{src.desc}</p>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#0b4b33] dark:text-[#f0d784] hover:underline pt-1"
                    >
                      <span>অফিসিয়াল সোর্স ভিজিট করুন</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>

              <div className="p-5 rounded-2xl border border-[#d4af37]/30 bg-[#063120] text-[#f8f4ea] text-center space-y-2">
                <p className="text-sm font-semibold text-[#f0d784]">কৃতজ্ঞতা স্বীকার</p>
                <p className="text-xs opacity-90">
                  নূরুল কুরআন প্রকল্পের উন্নয়নে অবদান রাখা সকল কনটেন্ট প্রদানকারী, গবেষক, অনুবাদক, প্রকাশক, ওপেন-সোর্স ডেভেলপার এবং সহযোগীদের প্রতি আমাদের আন্তরিক কৃতজ্ঞতা।
                </p>
              </div>
            </div>
          )}

          {/* 4. HELP CENTER PAGE */}
          {pageId === 'help' && (
            <div className="space-y-6">
              <p className="text-sm opacity-85">
                নূরুল কুরআন ওয়েবসাইট ও মোবাইল অ্যাপ ব্যবহারের নির্দেশিকা এবং সাধারণ সমস্যা সমাধান:
              </p>

              <div className="space-y-3">
                {[
                  {
                    id: 'getting-started',
                    title: '১. নেভিগেশন ও পরিচিতি (Getting Started)',
                    content: 'বামে বা উপরে থাকা নেভিগেশন মেনু ব্যবহার করে আপনি আল-কুরআন, কারীগণ, হাদীস শরীফ, লাইব্রেরি এবং ইসলামিক লাইফস্টাইল ট্যাবের মধ্যে যাতায়াত করতে পারেন।',
                  },
                  {
                    id: 'quran-reading',
                    title: '২. কুরআন পাঠ ও ফন্ট কাস্টমাইজেশন (Quran Reading)',
                    content: 'যেকোনো সূরায় প্রবেশ করার পর ওপরের সেটিংস আইকন ক্লিক করে আপনি আরবি ফন্ট (Scheherazade, Amiri), বাংলা ফন্ট, এবং ফন্ট সাইজ নিজের পছন্দমতো ছোট-বড় করতে পারবেন।',
                  },
                  {
                    id: 'audio-player',
                    title: '৩. অডিও প্লেব্যাক ও ব্যাকগ্রাউন্ড প্লে (Audio & Recitation)',
                    content: 'নিচে থাকা ফ্লোটিং অডিও প্লেয়ার থেকে প্লে/পজ, পরবর্তী আয়াত বা সূরা এবং কারী পরিবর্তন করতে পারবেন। লক-স্ক্রিন থেকেও মিডিয়া কন্ট্রোল কাজ করে।',
                  },
                  {
                    id: 'offline-mode',
                    title: '৪. অফলাইন অডিও সংরক্ষণ (Offline Storage)',
                    content: 'কোনো সূরার পাশে থাকা ডাউনলোড বাটনে ক্লিক করে আপনি সেই সূরার অডিও ফাইল ব্রাউজারের ইনডেক্সড-ডিবি (IndexedDB)-তে সংরক্ষণ করে ইন্টারনেট ছাড়াই শুনতে পারবেন।',
                  },
                  {
                    id: 'troubleshooting',
                    title: '৫. সাধারণ সমস্যা সমাধান (Troubleshooting)',
                    content: 'অডিও না চললে ইন্টারনেট সংযোগ পরীক্ষা করুন অথবা অন্য কোনো কারী নির্বাচন করুন। পেজ রিলোড করলে অধিকাংশ ক্যাশিং বা নেটওয়ার্ক ত্রুটি দূর হয়ে যায়।',
                  },
                ].map((hlp) => (
                  <div key={hlp.id} className="rounded-2xl border overflow-hidden bg-black/5 dark:bg-white/5 border-current/10">
                    <button
                      type="button"
                      onClick={() => setOpenHelpSection(openHelpSection === hlp.id ? null : hlp.id)}
                      className="w-full px-5 py-4 text-left font-bold text-sm sm:text-base flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span>{hlp.title}</span>
                      <ChevronRight className={`w-4 h-4 transition-transform ${openHelpSection === hlp.id ? 'rotate-90' : ''}`} />
                    </button>
                    {openHelpSection === hlp.id && (
                      <div className="px-5 pb-4 pt-1 text-sm opacity-85 border-t border-current/10 leading-relaxed">
                        {hlp.content}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. FAQ PAGE */}
          {pageId === 'faq' && (
            <div className="space-y-6">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  placeholder={bn ? 'জিজ্ঞাসা খুঁজুন...' : 'Search FAQ...'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                />
              </div>

              <div className="space-y-3">
                {[
                  {
                    q: 'নূরুল কুরআন কী?',
                    a: 'নূরুল কুরআন হলো একটি সম্পূর্ণ ফ্রি ইসলামিক ডিজিটাল প্ল্যাটফর্ম যা পবিত্র কুরআন, তাফসীর, হাদীস এবং ইসলামিক লাইফস্টাইল টুলস সরবরাহ করে।',
                    cat: 'general',
                  },
                  {
                    q: 'নূরুল কুরআন ব্যবহারের জন্য কি কোনো ফি দিতে হয়?',
                    a: 'না, নূরুল কুরআন সম্পূর্ণ অবৈতনিক এবং বিজ্ঞাপনমুক্ত একটি প্রজেক্ট।',
                    cat: 'general',
                  },
                  {
                    q: 'কুরআনের আরবি টেক্সটের উৎস কী?',
                    a: 'আল-কুরআন ক্লাউড এবং তানজিল প্রজেক্টের ভাউয়েলযুক্ত ভেরিফাইড টেক্সট ব্যবহার করা হয়।',
                    cat: 'quran',
                  },
                  {
                    q: 'কীভাবে কুরআন তিলাওয়াত শুনব?',
                    a: 'যেকোনো সূরার ওপরের প্লে বাটনে ক্লিক করে অথবা কারীগণ ট্যাব থেকে আপনার পছন্দের কারী নির্বাচন করে তিলাওয়াত শুনতে পারবেন।',
                    cat: 'audio',
                  },
                  {
                    q: 'মোবাইলে ওয়েবসাইট ব্যবহার করা যাবে?',
                    a: 'হ্যাঁ, এটি মোবাইল, ট্যাবলেট এবং ডেস্কটপ সব ডিভাইসেই চমৎকারভাবে কাজ করে এবং পিডব্লিউএ (PWA) হিসেবে ইনস্টল করা যায়।',
                    cat: 'technical',
                  },
                ]
                  .filter((item) => {
                    if (!faqSearch.trim()) return true;
                    return (
                      item.q.toLowerCase().includes(faqSearch.toLowerCase()) ||
                      item.a.toLowerCase().includes(faqSearch.toLowerCase())
                    );
                  })
                  .map((faq, idx) => {
                    const isOpn = openFaqIndex === idx;
                    return (
                      <div key={idx} className="rounded-2xl border overflow-hidden bg-black/5 dark:bg-white/5 border-current/10">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpn ? null : idx)}
                          className="w-full px-5 py-4 text-left font-bold text-sm sm:text-base flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <span>{faq.q}</span>
                          <ChevronRight className={`w-4 h-4 transition-transform ${isOpn ? 'rotate-90' : ''}`} />
                        </button>
                        {isOpn && (
                          <div className="px-5 pb-4 pt-1 text-sm opacity-85 border-t border-current/10 leading-relaxed">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* 6. FEATURE REQUEST PAGE */}
          {pageId === 'feature-request' && (
            <div className="space-y-6">
              {featureSubmitted ? (
                <div className="p-8 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h3 className="font-bold text-lg text-emerald-800 dark:text-emerald-200">
                    আপনার ফিচার অনুরোধ সফলভাবে গৃহীত হয়েছে!
                  </h3>
                  <p className="text-sm opacity-80">
                    নূরুল কুরআনকে উন্নত করতে আপনার মূল্যবান মতামতের জন্য ধন্যবাদ।
                  </p>
                  <button
                    type="button"
                    onClick={() => setFeatureSubmitted(false)}
                    className="px-4 py-2 rounded-xl bg-[#0b4b33] text-[#f0d784] text-xs font-bold mt-2 cursor-pointer"
                  >
                    আরেকটি অনুরোধ পাঠান
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!featureTitle.trim() || !featureDesc.trim()) return;
                    setFeatureSubmitted(true);
                  }}
                  className="space-y-4"
                >
                  <p className="text-sm opacity-85">
                    নূরুল কুরআনকে আরও সুন্দর ও কার্যকর করে তুলতে আপনার মতামত আমাদের কাছে গুরুত্বপূর্ণ। নতুন কোনো সুবিধা বা উন্নয়নের প্রস্তাব থাকলে জানান।
                  </p>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">ফিচারের নাম (Title) *</label>
                    <input
                      type="text"
                      required
                      value={featureTitle}
                      onChange={(e) => setFeatureTitle(e.target.value)}
                      placeholder="যেমন: ডার্ক মোড অটো শিডিউল"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">বিভাগ (Category)</label>
                    <select
                      value={featureCategory}
                      onChange={(e) => setFeatureCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-[#071c14] border-current/15 text-white outline-none focus:border-[#d4af37]"
                    >
                      <option value="Quran Reading">Quran Reading</option>
                      <option value="Translation & Tafsir">Translation & Tafsir</option>
                      <option value="Audio Recitation">Audio Recitation</option>
                      <option value="Search & Navigation">Search & Navigation</option>
                      <option value="Islamic Learning">Islamic Learning</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">বিস্তারিত বিবরণ (Description) *</label>
                    <textarea
                      required
                      rows={4}
                      value={featureDesc}
                      onChange={(e) => setFeatureDesc(e.target.value)}
                      placeholder="ফিচারটি কীভাবে কাজ করা উচিত..."
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">ইমেইল (ঐচ্ছিক)</label>
                    <input
                      type="email"
                      value={featureEmail}
                      onChange={(e) => setFeatureEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0b4b33] hover:bg-[#063120] text-[#f0d784] font-bold text-sm shadow cursor-pointer transition flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>ফিচার অনুরোধ জমা দিন</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* 7. CONTACT US PAGE */}
          {pageId === 'contact' && (
            <div className="space-y-6">
              {contactSubmitted ? (
                <div className="p-8 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h3 className="font-bold text-lg text-emerald-800 dark:text-emerald-200">
                    আপনার বার্তা পাঠানো হয়েছে!
                  </h3>
                  <p className="text-sm opacity-80">যোগাযোগ করার জন্য ধন্যবাদ।</p>
                  <button
                    type="button"
                    onClick={() => setContactSubmitted(false)}
                    className="px-4 py-2 rounded-xl bg-[#0b4b33] text-[#f0d784] text-xs font-bold mt-2 cursor-pointer"
                  >
                    আরেকটি বার্তা পাঠান
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!contactName.trim() || !contactMsg.trim()) return;
                    setContactSubmitted(true);
                  }}
                  className="space-y-4"
                >
                  <p className="text-sm opacity-85">
                    নূরুল কুরআন সম্পর্কে কোনো প্রশ্ন, পরামর্শ, সহযোগিতার প্রস্তাব অথবা প্রযুক্তিগত সমস্যার বিষয়ে যোগাযোগ করুন:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold">আপনার নাম *</label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="আপনার নাম"
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold">ইমেইল ঠিকানা</label>
                      <input
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="your@email.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">বিষয় (Subject)</label>
                    <input
                      type="text"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="বার্তার বিষয়"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">বার্তা (Message) *</label>
                    <textarea
                      required
                      rows={4}
                      value={contactMsg}
                      onChange={(e) => setContactMsg(e.target.value)}
                      placeholder="আপনার বার্তা এখানে লিখুন..."
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div className="p-4 rounded-xl border bg-black/5 dark:bg-white/5 border-current/10 text-xs space-y-1">
                    <p className="font-semibold text-[#0b4b33] dark:text-[#f0d784]">অফিসিয়াল যোগাযোগ:</p>
                    <p>ডেভেলপার: গাজী ছায়েম উদ্দিন সামির</p>
                    <p>গিটহাব: github.com/SayemSamir/Noorul-Quran</p>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0b4b33] hover:bg-[#063120] text-[#f0d784] font-bold text-sm shadow cursor-pointer transition flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>বার্তা পাঠান</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* 8. REPORT CONTENT ERROR PAGE */}
          {pageId === 'report-error' && (
            <div className="space-y-6">
              {errorSubmitted ? (
                <div className="p-8 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h3 className="font-bold text-lg text-emerald-800 dark:text-emerald-200">
                    ভুল সংশোধনের রিপোর্ট জমা হয়েছে!
                  </h3>
                  <p className="text-sm opacity-80">
                    কুরআন ও ইসলামিক কনটেন্টে নির্ভুলতা রক্ষায় সাহায্য করার জন্য জাজাকাল্লাহ খাইর।
                  </p>
                  <button
                    type="button"
                    onClick={() => setErrorSubmitted(false)}
                    className="px-4 py-2 rounded-xl bg-[#0b4b33] text-[#f0d784] text-xs font-bold mt-2 cursor-pointer"
                  >
                    আরেকটি রিপোর্ট পাঠান
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!errorSurah.trim() || !errorDesc.trim()) return;
                    setErrorSubmitted(true);
                  }}
                  className="space-y-4"
                >
                  <p className="text-sm opacity-85">
                    কুরআন ও ইসলামিক কনটেন্ট উপস্থাপনে নির্ভুলতা অত্যন্ত গুরুত্বপূর্ণ। কোনো তথ্য, অনুবাদ, রেফারেন্স বা অডিওতে ভুল লক্ষ্য করলে জানান।
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold">কনটেন্টের ধরণ</label>
                      <select
                        value={errorContentType}
                        onChange={(e) => setErrorContentType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-[#071c14] border-current/15 text-white outline-none focus:border-[#d4af37]"
                      >
                        <option value="Arabic Quran Text">Arabic Quran Text</option>
                        <option value="Bengali Translation">Bengali Translation</option>
                        <option value="Tafsir">Tafsir</option>
                        <option value="Hadith">Hadith</option>
                        <option value="Audio Recitation">Audio Recitation</option>
                        <option value="Reference">Reference</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold">সূরা / গ্রন্থ নাম *</label>
                      <input
                        type="text"
                        required
                        value={errorSurah}
                        onChange={(e) => setErrorSurah(e.target.value)}
                        placeholder="যেমন: সূরা আল-ফাতিহা বা বুখারী শরীফ"
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">ভুলের বিবরণ *</label>
                    <textarea
                      required
                      rows={3}
                      value={errorDesc}
                      onChange={(e) => setErrorDesc(e.target.value)}
                      placeholder="কোথায় এবং কী ধরনের ভুল রয়েছে..."
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">সঠিক তথ্য (যদি জানা থাকে)</label>
                    <textarea
                      rows={2}
                      value={errorSuggested}
                      onChange={(e) => setErrorSuggested(e.target.value)}
                      placeholder="সঠিক সংশোধন..."
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-black/5 dark:bg-white/5 border-current/15 outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0b4b33] hover:bg-[#063120] text-[#f0d784] font-bold text-sm shadow cursor-pointer transition flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>সংশোধনের রিপোর্ট জমা দিন</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* 9. PRIVACY POLICY */}
          {pageId === 'privacy-policy' && (
            <div className="space-y-4 text-sm opacity-90 leading-relaxed">
              <h3 className="font-bold text-base text-[#0b4b33] dark:text-[#f0d784]">প্রাইভেসি পলিসি (Privacy Policy)</h3>
              <p>
                নূরুল কুরআন ব্যবহারকারীদের গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দেয়। আমাদের এই প্ল্যাটফর্মে কোনো ইউজার একাউন্ট বা লগইন সিস্টেম নেই।
              </p>
              <h4 className="font-bold pt-2">তথ্য সংগ্রহ ও স্থানীয় সংরক্ষণ (LocalStorage):</h4>
              <p>
                আপনার বুকমার্ক, ফন্ট সাইজ, অডিও পছন্দ এবং পড়ার অগ্রগতি কেবল আপনার ব্রাউজারের স্থানীয় স্টোরেজ (LocalStorage ও IndexedDB)-এ সংরক্ষিত থাকে। কোনো ব্যক্তিগত তথ্য আমাদের সার্ভারে পাঠানো হয় না।
              </p>
              <h4 className="font-bold pt-2">কুকিজ ও থার্ড-পার্টি:</h4>
              <p>
                আমরা কোনো ট্র্যাকিং কুকিজ বা বিজ্ঞাপন নেটওয়ার্ক ব্যবহার করি না। অডিও এবং কুরআনিক ফন্ট লোড করার জন্য অনুমোদিত সিডিএন (CDN) ব্যবহার করা হয়।
              </p>
            </div>
          )}

          {/* 10. TERMS & CONDITIONS */}
          {pageId === 'terms' && (
            <div className="space-y-4 text-sm opacity-90 leading-relaxed">
              <h3 className="font-bold text-base text-[#0b4b33] dark:text-[#f0d784]">ব্যবহারের শর্তাবলি (Terms & Conditions)</h3>
              <p>
                নূরুল কুরআন ওয়েবসাইট ভিজিট করার মাধ্যমে আপনি নিচের শর্তাবলিতে সম্মত হচ্ছেন:
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>এই প্ল্যাটফর্মটি সম্পূর্ণ অবৈতনিক ও ব্যক্তিগত গবেষণামূলক ইসলামিক কাজের জন্য তৈরি।</li>
                <li>কুরআন ও হাদীসের টেক্সট অবিকৃত রেখে প্রচার ও অধ্যয়ন করা যাবে।</li>
                <li>ওয়েবসাইটের কোনো উপাদান বাণিজ্যিক উদ্দেশ্যে ব্যবহার করা নিষিদ্ধ।</li>
                <li>সেবার প্রাপ্যতা ও আপডেট সময়ের সাথে পরিবর্তিত হতে পারে।</li>
              </ul>
            </div>
          )}

          {/* 11. COPYRIGHT */}
          {pageId === 'copyright' && (
            <div className="space-y-4 text-sm opacity-90 leading-relaxed">
              <h3 className="font-bold text-base text-[#0b4b33] dark:text-[#f0d784]">কপিরাইট ও লাইসেন্স (Copyright & Attribution)</h3>
              <p>
                © ২০২৬ নূরুল কুরআন। সর্বস্বত্ব সংরক্ষিত।
              </p>
              <p>
                উৎস ও ক্রেডিট: কুরআনিক টেক্সট তানজিল প্রজেক্ট ও আল-কুরআন ক্লাউড থেকে সংগৃহীত। হাদীস ও তাফসীর উন্মুক্ত এপিআই (Open API) থেকে প্রাপ্ত। প্ল্যাটফর্মটির সোর্স কোড ও ইউআই ডিজাইন গাজী ছায়েম উদ্দিন সামিরের তত্ত্বাবধানে তৈরি।
              </p>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="bg-black/5 dark:bg-white/5 px-6 py-4 border-t border-current/10 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#0b4b33] hover:bg-[#063120] text-[#f0d784] font-bold text-sm shadow cursor-pointer transition"
          >
            {bn ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>

      </div>
    </div>
  );
}
