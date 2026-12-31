import { getOfflineValue, setOfflineValue } from './offlineStore';
import { toBnDigits } from './tafhimData';
import type { UiLang } from '../types';

export type EnglishSectionsMap = Record<string, Record<string, string>>;

/** Maps Noorul Quran book slugs to fawazahmed0/hadith-api@1 info.json collection keys. */
const INFO_KEY_BY_SLUG: Record<string, string> = {
  bukhari: 'bukhari',
  muslim: 'muslim',
  nasai: 'nasai',
  'abu-dawud': 'abudawud',
  tirmidhi: 'tirmidhi',
  'ibn-majah': 'ibnmajah',
  'muwatta-malik': 'malik',
  '40-hadith': 'nawawi',
  'sahih-hadise-qudsi': 'qudsi',
};

const INFO_JSON_URL = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/info.json';
const IDB_STORE = 'hadith_books';
const IDB_KEY = '__en_sections_v1__';

/**
 * Instant offline seed of verified English chapter titles (from fawazahmed0/hadith-api@1)
 * so English mode renders cleanly with zero delay even before info.json finishes loading.
 */
const OFFLINE_SECTIONS_SEED: EnglishSectionsMap = {
  bukhari: {
    '1': 'Revelation',
    '2': 'Belief',
    '3': 'Knowledge',
    '4': "Ablutions (Wudu')",
    '5': 'Bathing (Ghusl)',
    '6': 'Menstrual Periods',
    '7': 'Rubbing hands and feet with dust (Tayammum)',
    '8': 'Prayers (Salat)',
    '9': 'Times of the Prayers',
    '10': 'Call to Prayers (Adhaan)',
    '11': 'Friday Prayer',
    '12': 'Fear Prayer',
    '13': 'The Two Festivals (Eids)',
    '14': 'Witr Prayer',
    '15': 'Invoking Allah for Rain (Istisqaa)',
    '16': 'Eclipses',
    '17': 'Prostration During Recital of Qur’an',
    '18': 'Shortening the Prayers (At-Taqseer)',
    '19': 'Prayer at Night (Tahajjud)',
    '20': 'Virtues of Prayer at Masjid Makkah and Madinah',
  },
  muslim: {
    '0': 'Introduction',
    '1': 'The Book of Faith',
    '2': 'The Book of Purification',
    '3': 'The Book of Menstruation',
    '4': 'The Book of Prayers',
    '5': 'The Book of Mosques and Places of Prayer',
    '6': "The Book of Prayer - Travellers",
    '7': 'The Book of Prayer - Friday',
    '8': 'The Book of Prayer - Two Eids',
    '9': 'The Book of Prayer - Rain',
    '10': 'The Book of Prayer - Eclipses',
  },
  'ibn-majah': {
    '0': 'Introduction',
    '1': 'The Book of Purification and its Sunnah',
    '2': 'The Book of the Prayer',
    '3': 'The Book of the Adhan and the Sunnah Regarding It',
  },
  '40-hadith': {
    '1': 'Forty Hadith of an-Nawawi',
  },
  'sahih-hadise-qudsi': {
    '1': 'Forty Hadith Qudsi',
  },
};

let memorySections: EnglishSectionsMap | null = null;
let inflightSections: Promise<EnglishSectionsMap> | null = null;

export function getCachedEnglishSections(): EnglishSectionsMap {
  return memorySections ?? OFFLINE_SECTIONS_SEED;
}

export async function loadEnglishBookSections(): Promise<EnglishSectionsMap> {
  if (memorySections) return memorySections;
  if (inflightSections) return inflightSections;

  inflightSections = (async (): Promise<EnglishSectionsMap> => {
    try {
      const cached = await getOfflineValue<EnglishSectionsMap>(IDB_STORE, IDB_KEY);
      if (cached && cached.bukhari && Object.keys(cached.bukhari).length > 50) {
        memorySections = cached;
        return cached;
      }

      const res = await fetch(INFO_JSON_URL, {
        signal:
          typeof AbortSignal !== 'undefined' && AbortSignal.timeout
            ? AbortSignal.timeout(12000)
            : undefined,
      });
      if (!res.ok) return OFFLINE_SECTIONS_SEED;

      const raw = (await res.json()) as Record<
        string,
        { metadata?: { sections?: Record<string, string> } }
      >;
      const built: EnglishSectionsMap = { ...OFFLINE_SECTIONS_SEED };

      for (const [slug, infoKey] of Object.entries(INFO_KEY_BY_SLUG)) {
        const secs = raw[infoKey]?.metadata?.sections;
        if (secs && typeof secs === 'object') {
          const clean: Record<string, string> = { ...(built[slug] ?? {}) };
          for (const [num, title] of Object.entries(secs)) {
            if (typeof title === 'string' && title.trim()) {
              clean[num] = title.trim();
            }
          }
          if (slug === 'muslim' || slug === 'ibn-majah') {
            clean['0'] = clean['0'] || 'Introduction';
          }
          built[slug] = clean;
        }
      }

      memorySections = built;
      void setOfflineValue(IDB_STORE, IDB_KEY, built);
      return built;
    } catch {
      return OFFLINE_SECTIONS_SEED;
    } finally {
      inflightSections = null;
    }
  })();

  return inflightSections;
}

/**
 * Returns the localized book chapter title.
 * In English mode, returns the verified English section title from fawazahmed0/hadith-api@1
 * when available, or a clean numbered label rather than leaking raw Bengali.
 */
export function getLocalizedBookChapterName(
  bookSlug: string,
  chapterNo: number,
  bnName: string,
  uiLang: UiLang,
  sectionsMap: EnglishSectionsMap = getCachedEnglishSections()
): string {
  if (uiLang === 'bn') return bnName;
  if (chapterNo === 0 && (bookSlug === 'muslim' || bookSlug === 'ibn-majah')) {
    return 'Introduction';
  }
  const verified = sectionsMap[bookSlug]?.[String(chapterNo)];
  if (verified) return verified;
  const fallback = OFFLINE_SECTIONS_SEED[bookSlug]?.[String(chapterNo)];
  if (fallback) return fallback;
  return `Chapter ${chapterNo}`;
}

/**
 * Factual English compiler summaries for Hadith collections (displayed in EN mode).
 */
export const BOOK_INTROS_EN: Record<string, string> = {
  bukhari:
    'Compiler: Imam Abu Abdullah Muhammad ibn Ismail al-Bukhari. Sahih al-Bukhari is widely regarded as the most authentic Hadith collection and the most reliable book after the Holy Quran.',
  muslim:
    'Compiler: Imam Abu al-Husayn Muslim ibn al-Hajjaj al-Qushayri. Sahih Muslim is the second most authentic Hadith collection in Sunni Islam, renowned for its meticulous chains of transmission and organization.',
  nasai:
    'Compiler: Imam Ahmad ibn Shuayb an-Nasai. One of the six canonical collections (Kutub al-Sittah), recognized for its strict criteria regarding narrators and jurisprudence chapters.',
  'abu-dawud':
    'Compiler: Imam Abu Dawud Sulayman ibn al-Ashath al-Sijistani. One of the six canonical Hadith collections, focused especially on narrations related to Islamic law and daily practice.',
  tirmidhi:
    'Compiler: Imam Abu Isa Muhammad ibn Isa at-Tirmidhi. Known for grading narrations and summarizing juristic opinions of early scholars alongside each chapter.',
  'ibn-majah':
    'Compiler: Imam Abu Abdullah Muhammad ibn Yazid Ibn Majah al-Qazwini. The sixth of the canonical Kutub al-Sittah collections, valued for its well-structured legal chapters.',
  'muwatta-malik':
    'Compiler: Imam Malik ibn Anas. One of the earliest surviving compilations of Hadith and juristic practice from Madinah.',
  'riyadus-salihin':
    'Compiler: Imam Yahya ibn Sharaf an-Nawawi. A beloved thematic collection of Hadiths on sincerity, character, worship, remembrance, and righteous conduct.',
  'bulugul-maram':
    'Compiler: Al-Hafiz Ibn Hajar al-Asqalani. A classic legal anthology of Hadiths serving as primary evidence for Islamic jurisprudence rulings.',
  'luluwal-marjan':
    'Compiler: Muhammad Fuad Abd al-Baqi. A curated compilation of narrations jointly agreed upon by both Imam al-Bukhari and Imam Muslim (Muttafaqun Alayh).',
  'mishkatul-masabih':
    'Compiler: Imam Wali ad-Din Muhammad ibn Abdullah al-Khatib at-Tabrizi. An expanded, graded edition of al-Baghawi’s Masabih as-Sunnah.',
  '40-hadith':
    'Compiler: Imam Yahya ibn Sharaf an-Nawawi. A foundational selection of forty concise Prophetic narrations encapsulating core principles of Islam.',
  'adabul-mufrad':
    'Compiler: Imam Muhammad ibn Ismail al-Bukhari. A dedicated treatise compiling narrations on Islamic manners, family ties, and social ethics.',
  'sahih-hadise-qudsi':
    'A verified selection of Sacred Hadiths (Hadith Qudsi) in which the Prophet (peace be upon him) conveys the words of Allah outside the Quran.',
  'shamayele-tirmidhi':
    'Compiler: Imam at-Tirmidhi. A classical collection describing the noble character, appearance, worship, and daily habits of the Prophet (peace be upon him).',
  'silsila-sahiha':
    'Compiler: Shaykh Muhammad Nasiruddin al-Albani. A curated collection of authenticated Hadiths drawn from multiple classical sources.',
  'targib-wattarhib':
    'Compiler: Imam al-Mundhiri. Authentic narrations focused on encouragement toward good deeds and caution against wrongdoing.',
  '100-hadith':
    'A concise collection of one hundred authenticated Prophetic narrations selected for study and memorization.',
  'hadis-somvar':
    'A Bengali compilation of authentic Prophetic narrations grouped by key themes of faith and practice.',
  'jujul-rafayel-yadain':
    'Compiler: Imam al-Bukhari. A specialized monograph on raising the hands during prayer (Raf al-Yadayn).',
  'fazayele-amal':
    'A verified Bengali selection of narrations concerning the virtues of righteous deeds.',
  upodesh:
    'A thematic collection of Prophetic counsels and practical moral guidance.',
  'dhaif-hadis-sirij':
    'Reference archive of weak (Da’if) and fabricated (Mawdu’) narrations documented solely for scholarly awareness and caution.',
  'miskate-dhaif-hadis':
    'Reference list of weak narrations identified within Mishkat al-Masabih for scholarly caution.',
  'ramadaner-durbol-hadis':
    'Reference archive of weak narrations commonly circulated about Ramadan, documented for awareness and caution.',
};

export function getLocalizedBookIntro(
  bookSlug: string,
  bnIntro: string,
  uiLang: UiLang
): string {
  if (uiLang === 'bn') return bnIntro;
  return BOOK_INTROS_EN[bookSlug] ?? '';
}

/**
 * Verified English labels for subject-wise Hadith chapter titles.
 */
const SUBJECT_CHAPTER_EN: Record<string, string> = {
  // Salah (58)
  'নামাজের আমলসমূহ': 'Amal in Prayer',
  'আজান ও ইকামত': 'Adhan and Iqamah',
  'আসরের নামাজ': 'Asr Prayer',
  'নামাজে রুকু': 'Ruku in Salah',
  'মসজিদ নির্মাণ': 'Building Mosques',
  'জামাতে নামাজ': 'Congregational Prayer',
  'নামাজের কিবলা': 'Qiblah Direction',
  'নামাজে মনোযোগ': 'Focus and Distractions in Salah',
  'চাশতের নামাজ': 'Duha Prayer',
  'গ্রহণের নামাজ': 'Eclipse Prayer',
  'মসজিদের আদব': 'Mosque Etiquette',
  'কিবলামুখী হওয়ার বিধান': 'Facing the Kaaba',
  'ফজরের নামাজ': 'Fajr Prayer',
  'ভীতির নামাজ': 'Fear Prayer',
  'ইমামের অনুসরণ': 'Following the Imam',
  'নামাজের নিষিদ্ধ সময়': 'Forbidden Times for Prayer',
  'এশার নামাজের সময়': 'Isha Prayer Time',
  'ইস্তিখারার নামাজ': 'Istikhara Prayer',
  'কাজা নামাজের বিধান': 'Making Up Missed Prayers',
  'নামাজে ভুলের বিধান': 'Mistakes in Prayer',
  'মসজিদ সম্পর্কিত': 'Regarding Mosques',
  'রাতের নামাজ': 'Night Prayer (Tahajjud)',
  'রমজানের রাতের নামাজ': 'Night Prayer in Ramadan (Tarawih)',
  'নামাজির সামনে দিয়ে যাওয়া': 'Passing in Front of a Worshipper',
  'নামাজে সুতরা': 'Sutrah in Prayer',
  'বৃষ্টির নামাজের বিধান': 'Prayer for Rain (Istisqa)',
  'নামাজ সম্পর্কিত হাদিস': 'Hadiths on Prayer',
  'নামাজের সময়': 'Times of Prayer',
  'বসে নামাজ পড়ার বিধান': 'Praying While Seated',
  'বাড়িতে নামাজ পড়ার বিধান': 'Praying at Home',
  'কাবার ভেতরে নামাজ': 'Praying Inside the Kaaba',
  'ওয়াক্তমতো নামাজ পড়া': 'Praying on Time',
  'নামাজের প্রস্তুতি': 'Preparation for Prayer',
  'সিজদায়ে সাহু': 'Prostration of Forgetfulness (Sujud as-Sahw)',
  'কুনুতের দোয়া': 'Qunut Supplication',
  'নামাজে কোরআন তিলাওয়াত': 'Reciting Quran in Prayer',
  'নামাজে রফে ইয়াদাইন': 'Raising Hands in Prayer (Raf al-Yadayn)',
  'নামাজের বিধান': 'Rulings on Prayer',
  'নামাজের কাতার সোজা করা': 'Straightening the Prayer Rows',
  'শুকরিয়ার সিজদা': 'Prostration of Gratitude',
  'সুন্নাত ও নফল নামাজ': 'Sunnah and Voluntary Prayers',
  'নামাজে দোয়া': 'Supplication in Prayer',
  'সিজদায় দোয়া': 'Supplication in Prostration',
  'নামাজে দোয়াসমূহ': 'Supplications in Salah',
  'তাশাহহুদ': 'Tashahhud',
  'বিতর নামাজ': 'Witr Prayer',
  'সফরের নামাজ': 'Prayer During Travel',
  'নামাজের ফজিলত': 'Virtues of Prayer',
  'মসজিদে হেঁটে যাওয়া': 'Walking to the Mosque',
  'নামাজ পড়ার স্থান': 'Places of Prayer',
  'মসজিদে নারীর বিধান': 'Women in the Mosque',
  'রাফউল ইয়াদাইন': 'Raf al-Yadayn',
  'আমিন বলা': 'Saying Ameen',
  'সূরা ফাতিহা পাঠ করা': 'Reciting Surah Al-Fatihah',
  'কাতার সম্পর্কে': 'Regarding Prayer Rows',
  'রুকুর নিয়ম': 'Method of Ruku',
  'হাত বাঁধা': 'Placing the Hands in Prayer',
  'ইমামের ভুল হলে সুবহানআল্লাহ বলা': 'Saying SubhanAllah When the Imam Errs',

  // Ramadan (11)
  'রোজার কাফফারা': 'Expiation for Fasting (Kaffarah)',
  'রোজা সম্পর্কিত': 'Regarding Fasting',
  'সফরের সময় রোজার বিধান': 'Fasting While Travelling',
  'রমজানে ইতিকাফ': "I'tikaf in Ramadan",
  'রমজানের শেষ দশ দিন': 'Last Ten Nights of Ramadan',
  'শবে কদর': 'Laylat al-Qadr (Night of Decree)',
  'ইতিকাফের বিধান': "Rulings of I'tikaf",
  'রোজার নিষিদ্ধ দিনসমূহ': 'Forbidden Days for Fasting',
  'রমজানের নামাজ': 'Prayers in Ramadan',
  'রমজানের পুরস্কার': 'Rewards of Ramadan',
  'রোজার ফজিলত': 'Virtues of Fasting',

  // Zakat & Charity (6)
  'দান ও যাকাতের বিধান': 'Rulings of Charity and Zakat',
  'পরিবারের জন্য দান': 'Charity for Family',
  'দান ও উপহারের নিয়ম': 'Rules of Charity and Gifts',
  'সাদাকায়ে জারিয়া': 'Sadaqah Jariyah (Ongoing Charity)',
  'দান ফেরত নেওয়ার বিধান': 'Taking Back a Gift or Charity',
  'সদকাতুল ফিতর': 'Zakat al-Fitr',

  // Hajj & Umrah (21)
  'হজে পশু কোরবানির বিধান': 'Sacrifice in Hajj (Hady)',
  'উমরার ফজিলত': 'Virtues of Umrah',
  'জিলহজ মাস': 'Month of Dhul-Hijjah',
  'হজ ও উমরা সম্পর্কিত': 'Regarding Hajj and Umrah',
  'বদলি হজ': 'Hajj on Behalf of Another',
  'উমরার পদ্ধতি': 'Method of Umrah',
  'মসজিদে নববী': 'Al-Masjid an-Nabawi',
  'হজে ঋতুস্রাবের বিধান': 'Menstruation During Hajj',
  'তাওয়াফে রমল': 'Ramal in Tawaf',
  'ইহরামের নিয়মাবলি': 'Rules of Ihram',
  'সাফা ও মারওয়া': 'Safa and Marwa',
  'মক্কা ও মদিনার পবিত্রতা': 'Sanctity of Makkah and Madinah',
  'হজে মাথা মুণ্ডনের বিধান': 'Shaving the Head in Hajj',
  'ইহরামে মাথা মুণ্ডনের বিধান': 'Shaving the Head in Ihram',
  'মুজদালিফায় রাত যাপন': 'Staying Overnight in Muzdalifah',
  'আরাফাতের ময়দানে অবস্থান': 'Standing at Arafat',
  'জামারাতে পাথর নিক্ষেপ': 'Stoning the Jamarat',
  'কাবা তাওয়াফ': 'Tawaf Around the Kaaba',
  'তিনটি পবিত্র মসজিদ': 'The Three Sacred Mosques',
  'হজ ও উমরার ফজিলত': 'Virtues of Hajj and Umrah',
  'হজে হাঁটার বিধান': 'Walking During Hajj',

  // Major Sins (25)
  'জ্যোতিষশাস্ত্রের বিধান': 'Rulings on Astrology',
  'কুলক্ষণের বিধান': 'Rulings on Bad Omens',
  'বিশ্বাসঘাতকতার বিধান': 'Rulings on Betrayal',
  'মিথ্যা সাক্ষ্য ও শপথ': 'False Testimony and Oaths',
  'নিষিদ্ধ কাজসমূহ': 'Prohibited Acts',
  'ভাগ্য গণনার বিধান': 'Rulings on Fortune-Telling',
  'মিথ্যা সাক্ষ্যের বিধান': 'Rulings on False Testimony',
  'বিদআতের বিধান': 'Rulings on Religious Innovation',
  'নবীর নামে মিথ্যা বলার শাস্তি': 'Fabricating Against the Prophet',
  'কবিরা গুনাহ': 'Major Sins',
  'লক্ষণ ও কুসংস্কার': 'Omens and Superstition',
  'বিশ্বাসঘাতকতার নিষেধাজ্ঞা': 'Prohibition of Betrayal',
  'মুসলিম হত্যার নিষেধাজ্ঞা': 'Prohibition of Killing a Muslim',
  'জাদুর নিষেধাজ্ঞা': 'Prohibition of Magic (Sihr)',
  'হত্যার নিষেধাজ্ঞা': 'Prohibition of Murder',
  'সমকামিতার নিষিদ্ধতা': 'Prohibition of Same-Sex Acts',
  'আত্মহত্যার নিষেধাজ্ঞা': 'Prohibition of Suicide',
  'কবর পূজার নিষেধাজ্ঞা': 'Prohibition of Grave Worship',
  'মুসলিম রক্তের পবিত্রতা': 'Sanctity of a Muslim’s Blood',
  'শিরক সম্পর্কিত': 'Regarding Shirk (Polytheism)',
  'পাপ সম্পর্কিত': 'Regarding Sins',
  'সতী সাধ্বী নারীদের বিরুদ্ধে অপবাদ': 'Slandering Chaste Women',
  'অপবাদ ও গীবত': 'Slander and Backbiting',
  'অপবাদ ও মিথ্যা অভিযোগ': 'Slander and False Accusation',
  'কুসংস্কারের বিধান': 'Rulings on Superstition',

  // Day of Judgement (20)
  'তুর্কিদের সাথে যুদ্ধ': 'Reports on Future Conflicts',
  'ইমাম মাহদীর বৈশিষ্ট্য': 'Descriptions of Imam Mahdi',
  'দাজ্জাল': 'The Dajjal',
  'ঈসা (আঃ)-এর অবতরণ': 'Descent of Prophet Isa (AS)',
  'ভণ্ড নবী': 'False Claimants to Prophethood',
  'ইয়াজুজ ও মাজুজ': 'Gog and Magog (Ya’juj and Ma’juj)',
  'ইবনে সাইয়্যাদ': 'Ibn Sayyad',
  'ইমাম মাহদী': 'Imam Mahdi',
  'ঈসা (আঃ)': 'Prophet Isa (AS)',
  'ইমাম মাহদীর বংশপরিচয়': 'Lineage of Imam Mahdi',
  'দাজ্জাল থেকে আশ্রয়': 'Seeking Refuge from the Dajjal',
  'ফিতনা': 'Trials and Tribulations (Fitan)',
  'ওয়াহন': 'Al-Wahn',
  'মৃত্যু ও কবর সম্পর্কিত': 'Death and the Grave',
  'জান্নাত ও জাহান্নাম সম্পর্কিত': 'Paradise and Hellfire',
  'জান্নাতে প্রবেশের উপায়': 'Paths to Paradise',
  'মৃত্যুর পর জীবন সম্পর্কিত': 'Life After Death',
  'জান্নাত ও জাহান্নামের বর্ণনা': 'Descriptions of Paradise and Hellfire',
  'মৃত্যুকে স্মরণ করা': 'Remembering Death',
  'কিয়ামতের দিন মুক্তি': 'Salvation on the Day of Judgement',

  // Supplications & Dhikr (20)
  'নবীর ওপর দরুদ': 'Sending Salawat upon the Prophet',
  'নামাজের পর জিকির': 'Dhikr After Prayer',
  'ঘুমানোর আগে জিকির': 'Dhikr Before Sleeping',
  'ঘুমানোর আগের দোয়া': 'Supplication Before Sleeping',
  'ক্ষমার দোয়া': 'Supplications for Forgiveness',
  'ঘর থেকে বের হওয়ার দোয়া': 'Dua When Leaving the Home',
  'জান্নাতের দোয়া': 'Supplication for Paradise',
  'সিজদার দোয়া': 'Supplication in Prostration',
  'সুরক্ষার দোয়া': 'Supplications for Protection',
  'প্রয়োজনের দোয়া': 'Supplication in Times of Need',
  'সফরের দোয়া': 'Supplication for Travel',
  'ঝড়-বৃষ্টির দোয়া': 'Supplication During Rain and Storms',
  'নামাজ ও দোয়া': 'Prayer and Supplication',
  'সাহায্যের নামাজ': 'Prayer for Help',
  'দোয়ার ক্ষমতা': 'Virtue and Power of Dua',
  'সাহায্যের জন্য শক্তিশালী দোয়া': 'Supplications for Aid',
  'আল্লাহর জিকির সম্পর্কিত': 'Regarding Remembrance of Allah',
  'আল্লাহর কাছে ক্ষমা প্রার্থনা': 'Seeking Forgiveness from Allah',
  'হেদায়েতের জন্য দোয়া': 'Supplication for Guidance',
  'লা ইলাহা ইল্লাল্লাহ উচ্চারণ': 'Saying La ilaha illallah',

  // Purification (33)
  'ওজুর বিধান': 'Rulings of Wudu (Ablution)',
  'গোসলের নিয়ম': 'Method of Ghusl (Ritual Bath)',
  'তায়াম্মুমের পদ্ধতি': 'Method of Tayammum',
  'অপবিত্রতা সম্পর্কিত': 'Regarding Impurity',
  'শিশুর প্রস্রাব পবিত্র করার বিধান': 'Purifying Infant Urine',
  'পানির পবিত্রতা': 'Purity of Water',
  'অপবিত্র অবস্থায় ঘুমানোর বিধান': 'Sleeping in a State of Impurity',
  'ওজু ভঙ্গের কারণসমূহ': 'Nullifiers of Wudu',
  'পানি সম্পর্কিত': 'Regarding Water',
  'মোজার ওপর মাসেহের বিধান': 'Wiping Over Socks (Khuffayn)',
  'খাওয়ার পর ওজুর বিধান': 'Ablution After Eating',
  'ওজু ও নামাজ': 'Ablution and Prayer',
  'ওজু ও পবিত্রতা': 'Ablution and Purification',
  'মেসওয়াকের ফজিলত': 'Virtues of the Miswak',
  'চুল রাঙানো': 'Dyeing Hair',
  'দাড়ি রাখার বিধান': 'Rulings on the Beard',
  'চুল ও নখের সুন্নাত': 'Sunnahs of Hair and Nails',
  'চুলের যত্ন': 'Hair Care',
  'সুগন্ধি সম্পর্কিত': 'Regarding Fragrance',
  'ব্যক্তিগত পরিচ্ছন্নতা': 'Personal Cleanliness',
  'কাজা চুল কাটার বিধান': 'Ruling on Partial Hair Shaving (Qaza)',
  'গণস্নানাগারের বিধান': 'Rulings on Public Baths',
  'ফিতরাতের সুন্নাতসমূহ': 'Sunnahs of Fitrah',
  'চুলের সুন্নাত': 'Sunnahs of Hair',
  'আংটি পরার সুন্নাত': 'Sunnah of Wearing a Ring',
  'ঊল্কি ও পরচুলার বিধান': 'Rulings on Tattoos and Wigs',
  'শৌচাগারের শিষ্টাচার': 'Etiquette of Relieving Oneself',
  'মেহেদির ব্যবহার': 'Use of Henna',
  'মেসওয়াকের ব্যবহার': 'Use of the Miswak',
  'সুগন্ধির ব্যবহার': 'Use of Fragrance',
  'মিসওয়াক': 'Miswak',
  'নাপাকি': 'Impurities',
  'হায়েজ নেফাস সম্পর্কে': 'Menstruation and Postpartum Bleeding',

  // Smaller topics
  'ইসলামের পাঁচটি স্তম্ভ': 'The Five Pillars of Islam',
  'ঈদুল আজহার কোরবানি': 'Sacrifice of Eid al-Adha',
  'ঈদ উদযাপন': 'Celebrating Eid',
  'ঈদের নামাজ': 'Eid Prayer',
  'ঈদের নামাজের সুন্নাত': 'Sunnahs of Eid Prayer',
  'ঈদের নামাজে নারীর বিধান': 'Women Attending Eid Prayer',
  'জুমার নামাজের গোসল': 'Ghusl for Friday Prayer',
  'জুমার নামাজের বিধান': 'Rulings of Friday Prayer',
  'জুমার সুন্নাত নামাজ': 'Sunnah Prayers on Friday',
  'জুমার দিনে কোরআন তিলাওয়াত': 'Reciting Quran on Friday',
  'জুমার দিনের ফজিলত': 'Virtues of Friday',
  'ইসলামের রুকন বা খুঁটি': 'Pillars of Islam',
  'মুমিনের গুণাবলী': 'Qualities of a Believer',
  'ঈমানের স্বাদ': 'Sweetness of Faith',
  'সন্দেহ সংশয়': 'Doubts and Whispers',
  'জানাজার নামাজ': 'Funeral Prayer (Janazah)',
  'কবর জিয়ারত': 'Visiting Graves',
  'পরিবারের জন্য ব্যয়': 'Spending on One’s Family',
  'ক্রয়-বিক্রয়': 'Buying and Selling',
  'আমলের ফযিলত': 'Virtues of Good Deeds',
  'অধিক পছন্দনীয় আমল': 'Most Beloved Deeds to Allah',
  'পশু পাখির অধিকার': 'Rights of Animals',
  'মিথ্যা শপথ': 'False Oaths',
  'শপথ ও ঐশী ইচ্ছা': 'Oaths and Divine Will',
  'শপথ সম্পর্কিত': 'Regarding Oaths',
  'নবীর স্বপ্ন': 'Dreams of the Prophet',
  'স্বপ্নে নবীকে দেখা': 'Seeing the Prophet in a Dream',
  'বিয়ে-শাদী': 'Marriage',
  'তালাক': 'Divorce',
  'জাল হাদিস': 'Fabricated Hadiths',
  'ইসলামের দিকে দাওয়াত': 'Calling to Islam (Dawah)',
  'কবিতা ও শয়তান': 'Poetry and Distraction',
  'সাধারণ ইসলামী বিষয়াবলি': 'General Islamic Topics',
  'ইসলামী বিধানসমূহ': 'Islamic Rulings',
  'নবীগণ সম্পর্কিত': 'Regarding the Prophets',
  'নবীদের কাহিনী': 'Stories of the Prophets',

  // Islamic Finance (32)
  'ব্যবসা সম্পর্কিত': 'Regarding Business',
  'ব্যবসায়িক অংশীদারিত্ব': 'Business Partnerships',
  'বেচাকেনা': 'Buying and Selling',
  'ঋণ আদায়': 'Repaying Debts',
  'ঋণ সম্পর্কিত': 'Regarding Debts',
  'জীবিকা উপার্জন': 'Earning a Livelihood',
  'কর্মসংস্থান ও মজুরি': 'Employment and Wages',
  'ওয়াকফ সম্পর্কিত': 'Endowments (Waqf)',
  'কৃষিকাজ সম্পর্কিত': 'Agriculture',
  'নিষিদ্ধ উপার্জন': 'Forbidden Earnings',
  'ব্যবসায়িক লেনদেনে সততা': 'Honesty in Business Dealings',
  'সুদ সম্পর্কিত': 'Regarding Interest (Riba)',
  'বাতিল শর্তাবলি': 'Invalid Conditions',
  'অগ্রক্রয়াধিকার আইন': 'Right of Pre-emption (Shuf’ah)',
  'জমির মালিকানা': 'Land Ownership',
  'কৃষি জমি ইজারা দেওয়া': 'Leasing Agricultural Land',
  'আজীবন দান': 'Life Gifts (Umra)',
  'হারানো সম্পত্তি': 'Lost Property (Luqatah)',
  'ক্রয়-বিক্রয় বাতিলের অধিকার': 'Option to Cancel a Sale (Khiyar)',
  'দারিদ্র্য সম্পর্কিত': 'Regarding Poverty',
  'সুদের নিষেধাজ্ঞা': 'Prohibition of Interest (Riba)',
  'সম্পত্তির অধিকার': 'Property Rights',
  'রাষ্ট্রীয় সম্পদ': 'Public Treasury and State Wealth',
  'মুদ্রা বিনিময়ের নিয়ম': 'Rules of Currency Exchange (Sarf)',
  'পাকার আগে ফল বিক্রির বিধান': 'Selling Fruit Before Ripening',
  'হস্তগত করার আগে পণ্য বিক্রির বিধান': 'Selling Goods Before Possession',
  'বর্গাচাষ': 'Sharecropping (Muzara’ah)',
  'আমানত ও গচ্ছিত সম্পদ': 'Trusts and Deposits (Amanah)',
  'পানির অধিকার': 'Water Rights',
  'সম্পদ ও অর্থ': 'Wealth and Money',
  'সম্পদ বণ্টন': 'Distribution of Wealth',
  'সম্পদ সম্পর্কিত': 'Regarding Wealth',

  // Family Law (41)
  'স্ত্রীকে ব্যভিচারের অপবাদের বিধান': 'Ruling on Accusing a Spouse (Li’an)',
  'আকিকা সম্পর্কিত': 'Regarding Aqiqah',
  'দুধপান করানোর বিধান': 'Rulings on Nursing (Rada’ah)',
  'বিয়েতে সম্মতির বিধান': 'Consent in Marriage',
  'তালাক ও লিয়ান আইন': 'Divorce and Li’an Laws',
  'ঋতুস্রাব চলাকালীন তালাক': 'Divorce During Menstruation',
  'তালাকের বিধান': 'Rulings on Divorce',
  'যৌতুক ও মোহরানা': 'Dower (Mahr)',
  'সন্তানদের প্রতি সমান আচরণ': 'Equal Treatment of Children',
  'স্ত্রীদের মধ্যে সমতা': 'Equality Among Wives',
  'পারিবারিক আইন': 'Family Law',
  'পারিবারিক অধিকার': 'Family Rights',
  'স্বামী ও স্ত্রী': 'Husband and Wife',
  'শিশুদের নামকরণ': 'Naming Children',
  'বিবাহ চুক্তি': 'Marriage Contract',
  'স্ত্রীদের মধ্যে ঈর্ষা': 'Jealousy Among Wives',
  'ঈর্ষা': 'Jealousy',
  'বংশপরিচয় ও পিতৃত্বের নিয়ম': 'Lineage and Paternity Rules',
  'তিন তালাকের পর বিবাহ': 'Remarriage After Three Divorces',
  'বিবাহ ও পারিবারিক অধিকার': 'Marriage and Family Rights',
  'বিবাহের বিধান': 'Rulings on Marriage',
  'বিবাহ বিষয়ক পরামর্শ': 'Advice on Marriage',
  'পিতৃপরিচয়': 'Paternity',
  'নিষিদ্ধ বিবাহ': 'Prohibited Marriages',
  'অস্থায়ী বিবাহের নিষেধাজ্ঞা': 'Prohibition of Temporary Marriage',
  'এতিমের অধিকার': 'Rights of Orphans',
  'স্ত্রীদের অধিকার': 'Rights of Wives',
  'সন্তানের পিতৃপরিচয়ের নিয়ম': 'Rules of Child Paternity',
  'বিছানা ভাগ করা': 'Division of Time Among Wives',
  'পরিবারের জন্য ব্যয়': 'Spending on the Family',
  'নবজাতকের সুন্নাত': 'Sunnahs for a Newborn',
  'বিধবাদের অপেক্ষার সময় (ইদ্দত)': 'Waiting Period of Widows (Iddah)',
  'পরিবারকে সতর্ক করা': 'Warning One’s Family',
  'ঋণ এবং উত্তরাধিকার': 'Debts and Inheritance',
  'নবীদের উত্তরাধিকার': 'Inheritance of the Prophets',
  'উত্তরাধিকার আইন': 'Laws of Inheritance',
  'অমুসলিমদের উত্তরাধিকার': 'Inheritance of Non-Muslims',
  'নবী মুহাম্মদের উত্তরাধিকার': 'Inheritance of Prophet Muhammad',
  'নবী মুহাম্মদের শেষ ওসিয়ত': 'Final Will of Prophet Muhammad',
  'ওসিয়ত সম্পর্কিত': 'Regarding Wills (Wasiyyah)',
  'ওসিয়ত লেখার বিধান': 'Rulings on Writing a Will',

  // Political Law (13)
  'খিলাফত সম্পর্কিত': 'Regarding the Caliphate',
  'নিরাপত্তার নিশ্চয়তা': 'Guarantee of Protection',
  'নেতৃত্ব সম্পর্কিত': 'Regarding Leadership',
  'জিজিয়া কর': 'Jizyah Tax',
  'অগ্নিউপাসকদের কাছ থেকে জিজিয়া': 'Jizyah from Magians',
  'নেতৃত্ব ও কর্তৃত্ব': 'Leadership and Authority',
  'অমুসলিমদের মাঝে বসবাস': 'Living Among Non-Muslims',
  'শান্তি স্থাপন': 'Making Peace',
  'নেতাদের আনুগত্য': 'Obedience to Leaders',
  'শাসকদের আনুগত্য': 'Obedience to Rulers',
  'আনুগত্যের শপথ (বাইয়াত)': 'Pledge of Allegiance (Bay’ah)',
  'জালিম শাসকের সামনে সত্য বলা': 'Speaking Truth to a Tyrant Ruler',
  'অমুসলিমদের সম্পদ': 'Property of Non-Muslims',

  // Medicine (8)
  'হিজামার উপকারিতা': 'Benefits of Cupping (Hijama)',
  'ছোঁয়াচে রোগ': 'Contagious Diseases',
  'ওষুধ ও চিকিৎসা': 'Medicine and Treatment',
  'মহামারী ও ছোঁয়াচে রোগ': 'Plagues and Contagious Diseases',
  'মহামারী ও কোয়ারেন্টাইন': 'Plagues and Quarantine',
  'নববী চিকিৎসা': 'Prophetic Medicine',
  'কোরআনের মাধ্যমে রুকিয়াহ': 'Ruqyah with the Quran',
  'রুকিয়াহ': 'Spiritual Healing (Ruqyah)',

  // Islamic Theology (26)
  'আল্লাহর ৯৯টি নাম': 'The 99 Names of Allah',
  'ফেরেশতা সম্পর্কিত': 'Regarding Angels',
  'আল্লাহর গুণাবলি': 'Attributes of Allah',
  'আল্লাহর প্রতি বিশ্বাস': 'Belief in Allah',
  'আল্লাহর রহমত': 'Mercy of Allah',
  'আল্লাহর নির্দেশাবলি': 'Commands of Allah',
  'সৃষ্টিতত্ত্ব সম্পর্কিত': 'Creation and Cosmology',
  'মানব সৃষ্টি': 'Creation of Humankind',
  'মুসলমানের সংজ্ঞা': 'Definition of a Muslim',
  'ভাগ্য (তাকদির)': 'Divine Decree (Qadar)',
  'ঈমান ও বিশ্বাস': 'Faith and Belief',
  'মুমিনের ঈমান': 'Faith of a Believer',
  'ফিতরাত সম্পর্কিত': 'Natural Disposition (Fitrah)',
  'ঈমানের অর্থ': 'Meaning of Faith (Iman)',
  'আল্লাহর দয়া': 'Kindness of Allah',
  'ইসলামের পূর্ণতা': 'Perfection of Islam',
  'আল্লাহর আশ্রয়': 'Seeking Refuge in Allah',
  'শয়তান সম্পর্কিত': 'Regarding Satan',
  'আল্লাহর নিদর্শনাবলি': 'Signs of Allah',
  'ঈমানের মিষ্টতা': 'Sweetness of Faith',
  'শয়তানের প্ররোচনা': 'Whispers of Satan',
  'আল্লাহ কোথায় আছেন': 'Where Is Allah',
  'আল্লাহর বিশেষ গুণাবলি': 'Special Attributes of Allah',
  'রাসূল (সা) সর্বশেষ নবী': 'The Prophet Is the Final Messenger',
  'আল্লাহ্‌ কে দেখা': 'Seeing Allah',
  'গায়েব বা অদৃশ্যের জ্ঞান': 'Knowledge of the Unseen (Ghayb)',

  // Quranic Studies (19)
  'কোরআন আঁকড়ে ধরা': 'Holding Fast to the Quran',
  'সুন্দর কোরআন তিলাওয়াত': 'Beautifying Quran Recitation',
  'কোরআন নাজিলের প্রেক্ষাপট': 'Context of Revelation (Asbab al-Nuzul)',
  'কোরআন সংকলনের ইতিহাস': 'History of Quran Compilation',
  'কোরআন মুখস্থ করার পদ্ধতি': 'Memorizing the Quran',
  'জ্ঞান এবং কোরআন': 'Knowledge and the Quran',
  'কোরআন শেখা ও শেখানো': 'Learning and Teaching the Quran',
  'কোরআনে সিজদা': 'Prostration in the Quran (Sujud al-Tilawah)',
  'কোরআন ও সুন্নাহ': 'The Quran and the Sunnah',
  'কোরআনের তাফসির': 'Exegesis of the Quran (Tafsir)',
  'কোরআন তিলাওয়াত ও শিক্ষা': 'Reciting and Teaching the Quran',
  'কোরআন তিলাওয়াতের নিয়ম': 'Rules of Quran Recitation',
  'কোরআন তিলাওয়াতের ধরন': 'Modes of Quran Recitation',
  'কোরআন নাজিল': 'Revelation of the Quran',
  'কোরআনের গল্প ও ইতিহাস': 'Stories and History in the Quran',
  'সূরা তাহরীম নাজিলের কারণ': 'Reason for Revealing Surah at-Tahrim',
  'কোরআনের সিজদার নিয়ম': 'Rules of Prostration in the Quran',
  'সূরা আল-ফালাক ও নাস': 'Surah al-Falaq and an-Nas',
  'কোরআনের সূরাসমূহের ফজিলত': 'Virtues of Quranic Surahs',

  // Islamic Ethics (43)
  'উপহার গ্রহণ': 'Accepting Gifts',
  'প্রাণীর অধিকার': 'Rights of Animals',
  'জীবনে ভারসাম্য': 'Balance in Life',
  'সমাবেশের শিষ্টাচার': 'Etiquette of Gatherings',
  'সালামের শিষ্টাচার': 'Etiquette of Greetings (Salam)',
  'কথা বলার শিষ্টাচার': 'Etiquette of Speech',
  'পাপের কাফফারা': 'Expiation of Sins',
  'সমাবেশ': 'Gatherings',
  'উপহার দেওয়া': 'Giving Gifts',
  'অমুসলিমদের কাছ থেকে উপহার': 'Gifts from Non-Muslims',
  'নেক আমল': 'Good Deeds',
  'অমুসলিমদের অভিবাদন': 'Greeting Non-Muslims',
  'মেহমানের অধিকার': 'Rights of Guests',
  'সততা সম্পর্কিত': 'Regarding Honesty',
  'নিয়তের গুরুত্ব': 'Importance of Intention',
  'সত্যবাদিতার গুরুত্ব': 'Importance of Truthfulness',
  'ভ্রমণের শিষ্টাচার': 'Etiquette of Travel',
  'জ্ঞান সম্পর্কিত': 'Regarding Knowledge',
  'আজীবন উপহার': 'Lifetime Gifts',
  'দয়া সম্পর্কিত': 'Regarding Kindness',
  'শপথ নেওয়া': 'Taking Oaths',
  'ধৈর্য সম্পর্কিত': 'Regarding Patience',
  'ভিক্ষাবৃত্তি নিষিদ্ধের বিধান': 'Prohibition of Begging',
  'মুসলমানের গুণাবলি': 'Qualities of a Muslim',
  'তওবা ও ক্ষমা': 'Repentance and Forgiveness',
  'তওবা ও রহমত': 'Repentance and Mercy',
  'উপহার ফেরত দেওয়া': 'Returning Gifts',
  'নিয়তের পুরস্কার': 'Reward of Intention',
  'ধৈর্য ধারণের পুরস্কার': 'Reward of Patience',
  'অধিকার ও শিষ্টাচার': 'Rights and Etiquette',
  'একজন মুসলমানের অধিকার': 'Rights of a Muslim',
  'মুসলমানদের অধিকার': 'Rights of Muslims',
  'প্রতিবেশীর অধিকার': 'Rights of Neighbors',
  'অমুসলিমদের অধিকার': 'Rights of Non-Muslims',
  'রাস্তার অধিকার': 'Rights of the Road',
  'মুসলিম জীবনের পবিত্রতা': 'Sanctity of a Muslim’s Life',
  'ইনশাআল্লাহ বলার বিধান': 'Ruling on Saying Insha’Allah',
  'জ্ঞান অন্বেষণ': 'Seeking Knowledge',
  'আন্তরিকতা ও নিয়ত': 'Sincerity and Intention',
  'ঘুমের নিয়ম': 'Etiquette of Sleeping',
  'সত্যবাদিতা ও মিথ্যাচার': 'Truthfulness and Falsehood',
  'মৃত্যু কামনার বিধান': 'Ruling on Wishing for Death',
  'পার্থিব জীবন': 'The Worldly Life',

  // Rules for Women (4)
  'নারী নেতৃত্বের বিধান': 'Rulings on Women’s Leadership',
  'নারীদের ভ্রমণের বিধান': 'Rulings on Women Traveling',
  'নারীদের প্রতি আচরণ': 'Treatment of Women',
  'নারী সম্পর্কিত': 'Regarding Women',

  // Modesty and Hijab (7)
  'জুতা পরার শিষ্টাচার': 'Etiquette of Wearing Shoes',
  'শালীনতার গুরুত্ব': 'Importance of Modesty',
  'নামাজের পোশাকবিধি': 'Dress Code for Prayer',
  'শালীনতা ও সামাজিক নিয়ম': 'Modesty and Social Norms',
  'নারীদের শালীনতা': 'Modesty for Women',
  'জুতা পরে নামাজ পড়া': 'Praying in Shoes',
  'রেশম পরার বিধান': 'Rulings on Wearing Silk',

  // Slavery (9)
  'স্বাধীনতা কেনার চুক্তি': 'Contract of Emancipation (Mukatabah)',
  'দাস মুক্ত করার বিধান': 'Rulings on Freeing Slaves',
  'মুক্ত দাস': 'Freed Slaves',
  'অংশীদারি দাস মুক্তির বিধান': 'Freeing a Jointly Owned Slave',
  'মৃত্যুর পর দাস মুক্তির বিধান': 'Manumission After Death (Mudabbar)',
  'মুক্ত দাসের উত্তরাধিকার': 'Inheritance of a Freed Slave (Wala)',
  'দাসদের অধিকার': 'Rights of Slaves',
  'দাসপ্রথা': 'Historical Slavery',
  'দাসদের প্রতি আচরণ': 'Treatment of Slaves',

  // Prophet Muhammad (12)
  'নবীর ব্যবহার্য জিনিসপত্র': 'Belongings of the Prophet',
  'নবী মুহাম্মদ ﷺ-এর জীবনী': 'Biography of Prophet Muhammad ﷺ',
  'মুহাম্মদ ﷺ-এর পরিবার': 'Family of Prophet Muhammad ﷺ',
  'মুহাম্মদ ﷺ-এর হজ': 'Hajj of Prophet Muhammad ﷺ',
  'মায়মুনার সাথে বিবাহ': 'Marriage to Maymunah',
  'নবীর ওপর নির্যাতন': 'Persecution of the Prophet',
  'মুহাম্মদ ﷺ-এর দৈহিক গঠন': 'Physical Appearance of Prophet Muhammad ﷺ',
  'মুহাম্মদ ﷺ-এর চরিত্র': 'Character of Prophet Muhammad ﷺ',
  'নবী মুহাম্মদ ﷺ-এর সুন্নাহ': 'Sunnah of Prophet Muhammad ﷺ',
  'মুহাম্মদ ﷺ-এর মর্যাদা': 'Status of Prophet Muhammad ﷺ',
  'নবী মুহাম্মদ ﷺ-এর রাতের রুটিন': 'Night Routine of Prophet Muhammad ﷺ',
  'নবীকে অভ্যর্থনা': 'Receiving the Prophet',

  // Criminal Law (7)
  'ব্যভিচারের বিধান': 'Rulings on Adultery',
  'আইন ও ন্যায়বিচার': 'Law and Justice',
  'আইন ও দণ্ডবিধি': 'Laws and Penalties (Hudud)',
  'প্রতিশোধের আইন (কিসাস)': 'Law of Retribution (Qisas)',
  'ব্যাভিচারের শাস্তি': 'Punishment for Adultery',
  'মিথ্যা শপথের শাস্তি': 'Punishment for False Oaths',
  'ব্যভিচারের সাক্ষী': 'Witnesses in Adultery Cases',

  // Food and Drink (16)
  'শিকারের নিয়ম': 'Rules of Hunting',
  'কোরবানির ফজিলত': 'Virtues of Sacrifice (Udhiyah)',
  'নিষিদ্ধ কোরবানি': 'Invalid Sacrifices',
  'গাধার মাংসের নিষেধাজ্ঞা': 'Prohibition of Donkey Meat',
  'হিংস্র প্রাণীর চামড়া ব্যবহারের নিষেধাজ্ঞা': 'Prohibition of Predator Skins',
  'প্রাণীর পবিত্রতা': 'Purity of Animals',
  'কোরবানির পশুর বয়সের শর্ত': 'Age Requirements for Sacrificial Animals',
  'কোরবানির পশু নির্বাচন': 'Choosing a Sacrificial Animal',
  'কোরবানির পশুতে অংশীদারিত্ব': 'Sharing in a Sacrificial Animal',
  'কোরবানির মাংস সংরক্ষণ': 'Storing Sacrificial Meat',
  'খাবারে বরকত': 'Blessings in Food',
  'খাওয়ার আদব': 'Etiquette of Eating',
  'পান করার আদব': 'Etiquette of Drinking',
  'নামাজ ও খাওয়া': 'Prayer and Eating',
  'মদের নিষেধাজ্ঞা': 'Prohibition of Intoxicants',
  'নবী মুহাম্মদ ﷺ-এর খাদ্যাভ্যাস': 'Dietary Habits of Prophet Muhammad ﷺ',

  // Companions (8)
  'নবী মুহাম্মদ ﷺ-এর সাহাবীগণ': 'Companions of Prophet Muhammad ﷺ',
  'আবু বকরের মর্যাদা': 'Virtues of Abu Bakr',
  'আবু উবাইদাহর মর্যাদা': 'Virtues of Abu Ubaydah',
  'আয়েশা (রা.)-এর মর্যাদা': 'Virtues of Aishah (RA)',
  'আলীর মর্যাদা': 'Virtues of Ali',
  'সাহাবীদের মর্যাদা': 'Virtues of the Companions',
  'ইবনে মাসউদের মর্যাদা': 'Virtues of Ibn Mas’ud',
  'উসমান বিন আফফানের মর্যাদা': 'Virtues of Uthman bin Affan',

  // Islamic History (23)
  'আওতাসের যুদ্ধ': 'Battle of Awtas',
  'বদরের যুদ্ধ সম্পর্কিত': 'Regarding the Battle of Badr',
  'যাতুর রিকার যুদ্ধ': 'Expedition of Dhat al-Riqa',
  'যাতু কারাদের যুদ্ধ': 'Expedition of Dhat al-Qarad',
  'হুনায়নের যুদ্ধ': 'Battle of Hunayn',
  'খায়বারের যুদ্ধ': 'Battle of Khaybar',
  'খন্দকের যুদ্ধ': 'Battle of the Trench (Khandaq)',
  'মুতার যুদ্ধ': 'Battle of Mu’tah',
  'তাবুকের যুদ্ধ': 'Expedition of Tabuk',
  'তায়েফের যুদ্ধ': 'Siege of Ta’if',
  'ওহুদের যুদ্ধ': 'Battle of Uhud',
  'ইসলামের যুদ্ধসমূহ': 'Military Expeditions in Islam',
  'মক্কা বিজয়': 'Conquest of Makkah',
  'মুসলমানদের মধ্যে যুদ্ধ': 'Conflicts Among Muslims',
  'ইসলামের ইতিহাস': 'Islamic History',
  'কাবার ইতিহাস': 'History of the Ka’bah',
  'কাবের হত্যা': 'Incident of Ka’b ibn al-Ashraf',
  'উসামার নেতৃত্ব': 'Leadership of Usamah',
  'আল্লাহর জন্য হিজরত': 'Migration for the Sake of Allah',
  'মদিনায় হিজরত': 'Migration to Madinah',
  'নবী মুহাম্মদের গোত্র': 'Tribe of Prophet Muhammad',
  'বনু তামিমের মর্যাদা': 'Virtues of Banu Tamim',
  'ইয়েমেনীদের মর্যাদা': 'Virtues of the People of Yemen',

  // Islamic Warfare (8)
  'যুদ্ধের সর্বোত্তম সময়': 'Best Times for Warfare',
  'বন্দী নারী': 'Captive Women',
  'গনিমতের মাল বণ্টন': 'Distribution of War Spoils',
  'যুদ্ধে নারী ও শিশু হত্যার নিষেধাজ্ঞা': 'Prohibition of Killing Women and Children',
  'লুটতরাজের নিষেধাজ্ঞা': 'Prohibition of Plundering',
  'অমুসলিমদের সাহায্য নেওয়া': 'Seeking Help from Non-Muslims',
  'বিজয়ের জন্য দোয়া': 'Supplication for Victory',
  'জিহাদে নারী': 'Women in Jihad',

  // Hadith Stories (29)
  'কা‘ব ইব্‌নু আশরাফের হত্যা': 'Incident of Ka’b ibn al-Ashraf',
  'তিন জন লোকের গুহায় আশ্রয় নেবার ঘটনা': 'Story of the Three Men in the Cave',
  'নিরানব্বইটি মানুষ হত্যা ও আল্লাহর ক্ষমা': 'Story of the Man Who Killed Ninety-Nine',
  'কুষ্ঠরোগী, টাক মাথা বিশিষ্ট এবং অন্ধের কাহিনী': 'Story of the Leper, the Bald Man, and the Blind Man',
  'আসিম ইব্‌নু সাবিত আনসারীর শহীদ হওয়ার ঘটনা': 'Martyrdom of Asim ibn Thabit al-Ansari',
  'অনুপম তওবা': 'A Remarkable Repentance',
  'ঋণ ফেরতের অলৌকিক ঘটনা': 'Miraculous Repayment of a Debt',
  'অসাধারণ মীমাংসা': 'A Remarkable Settlement',
  'কা\'ব ইবনু মালিকের ঘটনা': 'Story of Ka’b ibn Malik',
  'যমযম কূপের ঘটনা': 'Story of the Well of Zamzam',
  'তিনজন শিশুর দোলনায় থেকে কথা বলা': 'Three Infants Who Spoke in the Cradle',
  'ইবরাহীম (আঃ) ও সারা (আঃ) এর ঘটনা': 'Story of Ibrahim (AS) and Sarah (RA)',
  'মালাকুল মাওত ও মূসা (‘আঃ) এর ঘটনা': 'Story of Musa (AS) and the Angel of Death',
  'দু’জন মহিলা ও দু’টি সন্তান': 'Story of the Two Women and Two Children',
  'মূসা (‘আঃ)-এর সম্পর্কিত খাযির (‘আঃ)-এর ঘটনা': 'Story of Musa (AS) and Khidr (AS)',
  'আবু তালিবের ঘটনা': 'Account of Abu Talib',
  'বানু হানীফার প্রতিনিধি দল এবং সুমামাহ ইবনু উসাল (রাঃ)-এর ঘটনা': 'Delegation of Banu Hanifah and Thumamah ibn Uthal',
  'কিয়ামতের দিন শাফায়াত': 'Intercession on the Day of Judgement',
  'রাসূল (সাঃ)-এর অলৌকিক মুজেযা': 'Miracles of the Messenger ﷺ',
  'রাজা হিরাক্লিয়াস এর ঘটনা': 'Encounter with Emperor Heraclius',
  'ব্যভিচারিণী ও একটি কুকুরের কাহিনী': 'Story of the Woman Who Gave Water to a Dog',
  'কিয়ামতের দিন সর্বপ্রথম জাহান্নামী তিন ব্যক্তি': 'The First Three to Be Judged',
  'আবু বকর (রাঃ) ও উমার (রাঃ) এর ঘটনা': 'Account of Abu Bakr (RA) and Umar (RA)',
  'আবূ যার (রাঃ) -এর ইসলাম গ্রহণের ঘটনা': 'Story of Abu Dharr (RA) Accepting Islam',
  'উত্তম সিয়াম পালন': 'The Best Fasting',
  'উয়াইস ক্বারনী (রহঃ)': 'Account of Uways al-Qarni',
  'এক ব্যক্তির বাগান ও অলৌকিক ঘটনা': 'Story of the Man and His Garden',
  'মি’রাজে কীভাবে সালাত ফরয হলো': 'How Prayer Was Prescribed During the Mi’raj',
  'নবী (সাল্লাল্লাহু ‘আলাইহি ওয়া সাল্লাম) সাফিয়্যা (রাঃ)-কে বিয়ে ও ওলিমা': 'Marriage and Walimah of the Prophet ﷺ to Safiyyah (RA)',

  // Final exact-match entries
  'বংশপরিচয়': 'Lineage',
  'কোরআন তিলাওয়াত': 'Reciting the Quran',
  'ক্ষমা': 'Forgiveness',
  'আংটি পরা': 'Wearing a Ring',
  'পশু কোরবানি': 'Animal Sacrifice',
};

export function getLocalizedSubjectChapterName(
  bnName: string,
  chapterNo: number,
  uiLang: UiLang
): string {
  if (uiLang === 'bn') return bnName;
  const trimmed = bnName.trim();
  if (SUBJECT_CHAPTER_EN[trimmed]) return SUBJECT_CHAPTER_EN[trimmed];
  // Avoid leaking Bengali script into English UI if a rare chapter isn't mapped yet
  return `Topic Chapter ${chapterNo}`;
}

/**
 * Formats a chapter Hadith range identically to ihadis.com:
 * EN -> "01 - 07", BN -> "১ থেকে ৭".
 */
export function formatBookRangeLabel(
  first: number,
  last: number,
  uiLang: UiLang
): string {
  if (first < 0 || last < 0) {
    return uiLang === 'bn' ? 'ভূমিকা' : 'Introduction';
  }
  if (uiLang === 'bn') {
    return first === last
      ? toBnDigits(first)
      : `${toBnDigits(first)} থেকে ${toBnDigits(last)}`;
  }
  const pad2 = (n: number) => (n >= 0 && n < 10 ? `0${n}` : String(n));
  return first === last ? pad2(first) : `${pad2(first)} - ${pad2(last)}`;
}

/**
 * Splits a verified English Hadith string into an optional narrator attribution line
 * (e.g., "Narrated 'Umar bin Al-Khattab:") and the remaining verbatim Hadith body.
 * Never alters or drops a single word of the original verified translation.
 */
export function splitEnglishNarrator(rawText: string): {
  narrator: string | null;
  body: string;
} {
  const text = (rawText || '').trim();
  if (!text) return { narrator: null, body: '' };

  const match = text.match(
    /^((?:Narrated|It was narrated (?:from|that)|It is narrated on the authority of|Reported by|Abu [A-Z][A-Za-z'\- ]+ reported)\s+[^:\n]{2,110}:)\s*([\s\S]+)$/
  );
  if (match && match[1] && match[2]) {
    return {
      narrator: match[1].trim(),
      body: match[2].trim(),
    };
  }
  return { narrator: null, body: text };
}
