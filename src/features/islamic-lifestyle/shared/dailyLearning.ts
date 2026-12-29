/**
 * Deterministic daily Islamic learning entries with explicit, verifiable sources.
 * Never fabricates quotations or omits citations.
 */

export interface DailyAyahRef {
  surah: number;
  ayah: number;
  arabic: string;
  bn: string;
  en: string;
  refBn: string;
  refEn: string;
}

export interface DailyHadithEntry {
  arabic: string;
  bn: string;
  en: string;
  refBn: string;
  refEn: string;
}

export interface HistoricalFactEntry {
  eraBn: string;
  eraEn: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  source: string;
}

export interface CharacterLessonEntry {
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  source: string;
}

export interface StudyQuestionEntry {
  questionBn: string;
  questionEn: string;
  optionsBn: string[];
  optionsEn: string[];
  answerIndex: number;
  explanationBn: string;
  explanationEn: string;
  source: string;
}

export const DAILY_AYAHS: DailyAyahRef[] = [
  {
    surah: 2,
    ayah: 286,
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    bn: 'আল্লাহ কাউকে তার সাধ্যাতীত কোনো কাজের ভার দেন না।',
    en: 'Allah does not burden a soul beyond that it can bear.',
    refBn: 'সূরা আল-বাকারা ২:২৮৬',
    refEn: 'Surah Al-Baqarah 2:286',
  },
  {
    surah: 94,
    ayah: 6,
    arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    bn: 'নিশ্চয়ই কষ্টের সাথেই রয়েছে স্বস্তি।',
    en: 'Indeed, with hardship comes ease.',
    refBn: 'সূরা আশ-শারহ ৯৪:৬',
    refEn: 'Surah Ash-Sharh 94:6',
  },
  {
    surah: 13,
    ayah: 28,
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    bn: 'জেনে রেখো, আল্লাহর স্মরণেই অন্তরসমূহ প্রশান্ত হয়।',
    en: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    refBn: 'সূরা আর-রাদ ১৩:২৮',
    refEn: 'Surah Ar-Ra’d 13:28',
  },
  {
    surah: 39,
    ayah: 53,
    arabic: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
    bn: 'আল্লাহর রহমত থেকে নিরাশ হয়ো না; নিশ্চয়ই আল্লাহ সকল গুনাহ ক্ষমা করেন।',
    en: 'Do not despair of the mercy of Allah. Indeed, Allah forgives all sins.',
    refBn: 'সূরা আয-যুমার ৩৯:৫৩',
    refEn: 'Surah Az-Zumar 39:53',
  },
  {
    surah: 16,
    ayah: 90,
    arabic: 'إِنَّ اللَّهَ يَأْمُرُ بِالْعَدْلِ وَالْإِحْسَانِ',
    bn: 'নিশ্চয়ই আল্লাহ ন্যায়পরায়ণতা ও সৎকর্মের নির্দেশ দেন।',
    en: 'Indeed, Allah orders justice and good conduct.',
    refBn: 'সূরা আন-নাহল ১৬:৯০',
    refEn: 'Surah An-Nahl 16:90',
  },
  {
    surah: 2,
    ayah: 152,
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    bn: 'অতএব তোমরা আমাকে স্মরণ করো, আমিও তোমাদের স্মরণ করব; আমার কৃতজ্ঞতা আদায় করো, অকৃতজ্ঞ হয়ো না।',
    en: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    refBn: 'সূরা আল-বাকারা ২:১৫২',
    refEn: 'Surah Al-Baqarah 2:152',
  },
  {
    surah: 49,
    ayah: 13,
    arabic: 'إِنَّ أَكْرَمَكُمْ عِندَ اللَّهِ أَتْقَاكُمْ',
    bn: 'নিশ্চয়ই তোমাদের মধ্যে আল্লাহর নিকট সেই ব্যক্তিই অধিক সম্মানিত, যে তোমাদের মধ্যে অধিক মুত্তাকী।',
    en: 'Indeed, the most noble of you in the sight of Allah is the most righteous of you.',
    refBn: 'সূরা আল-হুজুরাত ৪৯:১৩',
    refEn: 'Surah Al-Hujurat 49:13',
  },
];

export const DAILY_HADITHS: DailyHadithEntry[] = [
  {
    arabic: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ',
    bn: 'নিশ্চয়ই প্রতিটি আমল নিয়তের ওপর নির্ভরশীল।',
    en: 'Actions are judged only by intentions.',
    refBn: 'সহীহ বুখারী ১; সহীহ মুসলিম ১৯০৭',
    refEn: 'Sahih al-Bukhari 1; Sahih Muslim 1907',
  },
  {
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    bn: 'তোমাদের মধ্যে সেই ব্যক্তি সর্বোত্তম, যে নিজে কুরআন শেখে এবং অন্যকে শেখায়।',
    en: 'The best among you are those who learn the Quran and teach it.',
    refBn: 'সহীহ বুখারী ৫০২৭',
    refEn: 'Sahih al-Bukhari 5027',
  },
  {
    arabic: 'أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    bn: 'আল্লাহর নিকট সবচেয়ে প্রিয় আমল হলো তা, যা নিয়মিত করা হয়—যদিও তা পরিমাণগতভাবে কম হয়।',
    en: 'The most beloved deeds to Allah are those done consistently, even if small.',
    refBn: 'সহীহ বুখারী ৬৪৬৪; সহীহ মুসলিম ৭৮৩',
    refEn: 'Sahih al-Bukhari 6464; Sahih Muslim 783',
  },
  {
    arabic: 'الدُّعَاءُ هُوَ الْعِبَادَةُ',
    bn: 'দোয়াই হলো ইবাদতের মূল।',
    en: 'Supplication (Dua) is worship.',
    refBn: 'জামে তিরমিযী ২৯৬৯; সুনানে আবূ দাউদ ১৪৭৯',
    refEn: 'Jami` at-Tirmidhi 2969; Sunan Abi Dawud 1479',
  },
  {
    arabic: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ',
    bn: 'তোমার ভাইয়ের দিকে মুচকি হাসাও তোমার জন্য সাদাকাহ।',
    en: 'Your smiling in the face of your brother is charity.',
    refBn: 'জামে তিরমিযী ১৯৫৬',
    refEn: 'Jami` at-Tirmidhi 1956',
  },
  {
    arabic: 'الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ',
    bn: 'প্রকৃত মুসলিম সেই ব্যক্তি, যার জিহ্বা ও হাত থেকে অন্য মুসলিমরা নিরাপদ থাকে।',
    en: 'A Muslim is one from whose tongue and hand other Muslims are safe.',
    refBn: 'সহীহ বুখারী ১০; সহীহ মুসলিম ৪০',
    refEn: 'Sahih al-Bukhari 10; Sahih Muslim 40',
  },
];

export const HISTORICAL_FACTS: HistoricalFactEntry[] = [
  {
    eraBn: 'হিজরি ১ম বর্ষ (৬২২ খ্রি.)',
    eraEn: '1 AH (622 CE)',
    titleBn: 'হিজরি সনের সূচনা',
    titleEn: 'Beginning of the Hijri Calendar',
    bodyBn: 'রাসূলুল্লাহ ﷺ-এর মক্কা থেকে মদীনায় হিজরত ইসলামী সমাজ ও রাষ্ট্রের ভিত্তি স্থাপন করে। খলীফা উমর ইবনুল খাত্তাব (রা.)-এর যুগে এই হিজরতের বছরকে কেন্দ্র করে হিজরি বর্ষপঞ্জি নির্ধারণ করা হয়।',
    bodyEn: 'The migration (Hijrah) of the Prophet ﷺ from Makkah to Madinah established the early community. During the caliphate of Umar ibn al-Khattab (RA), this year was formally adopted as Year 1 of the Hijri calendar.',
    source: 'আল-বিদায়াহ ওয়ান-নিহায়াহ (ইবনে কাসীর); তারিখুত তাবারী',
  },
  {
    eraBn: '৮ম–৯ম শতাব্দী খ্রি.',
    eraEn: '8th–9th Century CE',
    titleBn: 'বায়তুল হিকমাহ ও জ্ঞানচর্চার যুগ',
    titleEn: 'Bayt al-Hikmah & Scholarship',
    bodyBn: 'বাগদাদের বায়তুল হিকমাহ ছিল অনুবাদ, জ্যোতির্বিজ্ঞান, গণিত ও চিকিৎসাবিজ্ঞানের ঐতিহাসিক কেন্দ্র। মুসলিম, খ্রিস্টান ও অন্যান্য পণ্ডিতরা সেখানে যৌথভাবে প্রাচীন জ্ঞান সংরক্ষণ ও সম্প্রসারণ করেছিলেন।',
    bodyEn: 'Baghdad’s House of Wisdom served as a major center for translation, astronomy, mathematics, and medicine, where scholars preserved and expanded classical knowledge.',
    source: 'Encyclopaedia of Islam; Classical Historical Accounts',
  },
  {
    eraBn: '৮৫৯ খ্রি.',
    eraEn: '859 CE',
    titleBn: 'আল-কারাউইন বিশ্ববিদ্যালয়ের প্রতিষ্ঠা',
    titleEn: 'Founding of Al-Qarawiyyin',
    bodyBn: 'মরক্কোর ফেজ শহরে ফাতিমা আল-ফিহরি (রহ.) মসজিদ ও শিক্ষাকেন্দ্র হিসেবে আল-কারাউইন প্রতিষ্ঠা করেন, যা বিশ্বের প্রাচীনতম ধারাবাহিকভাবে চালু উচ্চশিক্ষা প্রতিষ্ঠানগুলোর একটি হিসেবে স্বীকৃত।',
    bodyEn: 'Founded by Fatima al-Fihri in Fez, Morocco, Al-Qarawiyyin is recognized as one of the oldest continuously operating institutions of higher learning in the world.',
    source: 'UNESCO World Heritage Centre — Medina of Fez',
  },
  {
    eraBn: '১ম হিজরি শতাব্দী',
    eraEn: '1st Century AH',
    titleBn: 'পবিত্র কুরআনের সংকলন',
    titleEn: 'Compilation of the Mushaf',
    bodyBn: 'খলীফা আবূ বকর (রা.)-এর সময়ে যায়দ ইবনে সাবিত (রা.)-এর নেতৃত্বে লিখিত পাণ্ডুলিপিগুলো একত্র করা হয় এবং খলীফা উসমান (রা.)-এর যুগে অভিন্ন কিরাআত-সম্মত মুসহাফের অনুলিপি বিভিন্ন প্রদেশে পাঠানো হয়।',
    bodyEn: 'Under Caliph Abu Bakr (RA), Zayd ibn Thabit (RA) compiled the written manuscripts into a single codex; under Caliph Uthman (RA), standardized copies were distributed to major regions.',
    source: 'সহীহ বুখারী ৪৯৮৬–৪৯৮৭',
  },
];

export const CHARACTER_LESSONS: CharacterLessonEntry[] = [
  {
    titleBn: 'কথাবার্তায় সত্যবাদিতা ও নম্রতা',
    titleEn: 'Truthfulness and Gentle Speech',
    bodyBn: 'ভুল-বোঝাবুঝি বা মতভেদের সময় উচ্চস্বরে না বলে শান্তভাবে সত্য উপস্থাপন করা মুমিনের শালীনতা। কুরআন আমাদের “উত্তম কথা” বলার নির্দেশ দেয়।',
    bodyEn: 'Presenting the truth calmly during disagreements reflects prophetic dignity. The Quran directs believers to speak kindly to all people.',
    source: 'সূরা আল-বাকারা ২:৮৩; সূরা আল-ইসরা ১৭:৫৩',
  },
  {
    titleBn: 'সময় ও আমানতের হেফাজত',
    titleEn: 'Honoring Time and Trusts',
    bodyBn: 'কাউকে দেওয়া প্রতিশ্রুতি রক্ষা করা, নির্ধারিত সময়ে কাজ সম্পন্ন করা এবং মানুষের গোপনীয় কথা সুরক্ষিত রাখা আমানতদারিতার অংশ।',
    bodyEn: 'Keeping promises, honoring commitments on time, and protecting others’ confidences are practical pillars of trustworthiness (Amanah).',
    source: 'সূরা আল-মুমিনূন ২৩:৮; সূরা আন-নিসা ৪:৫৮',
  },
  {
    titleBn: 'অল্পে তুষ্টি ও কৃতজ্ঞতা',
    titleEn: 'Contentment and Gratitude',
    bodyBn: 'অন্যের সম্পদ বা অর্জনের সাথে নিজেকে তুলনা না করে নিজের প্রতিদিনের নিয়ামতের জন্য আল্লাহর শুকরিয়া আদায় করলে মনে প্রশান্তি আসে।',
    bodyEn: 'Focusing on gratitude for daily blessings rather than comparing oneself to others cultivates quiet contentment.',
    source: 'সূরা ইবরাহীম ১৪:৭; সহীহ মুসলিম ২৯৬৩',
  },
  {
    titleBn: 'পিতামাতা ও প্রতিবেশীর প্রতি সদাচরণ',
    titleEn: 'Kindness to Parents and Neighbors',
    bodyBn: 'প্রতিদিনের ছোট একটি খোঁজখবর, সালাম ও সহানুভূতিশীল আচরণ পরিবার এবং সমাজে ভালোবাসার বন্ধন দৃঢ় করে।',
    bodyEn: 'Small acts of care, greeting, and patience strengthen bonds with parents, family members, and neighbors alike.',
    source: 'সূরা আল-ইসরা ১৭:২৩–২৪; সহীহ বুখারী ৬০১৪',
  },
];

export const STUDY_QUESTIONS: StudyQuestionEntry[] = [
  {
    questionBn: 'হিজরি বর্ষপঞ্জির প্রথম মাস কোনটি?',
    questionEn: 'Which month is the first month of the Hijri calendar?',
    optionsBn: ['সফর', 'মুহাররম', 'রমজান', 'যিলহজ'],
    optionsEn: ['Safar', 'Muharram', 'Ramadan', 'Dhu al-Hijjah'],
    answerIndex: 1,
    explanationBn: 'মুহাররম হলো হিজরি চান্দ্র বর্ষপঞ্জির প্রথম মাস এবং চারটি সম্মানিত (হারাম) মাসের একটি।',
    explanationEn: 'Muharram is the first month of the Hijri lunar calendar and one of the four sacred months.',
    source: 'সূরা আত-তাওবাহ ৯:৩৬',
  },
  {
    questionBn: 'পবিত্র কুরআনে মোট কতটি সূরা রয়েছে?',
    questionEn: 'How many Surahs are in the Holy Quran?',
    optionsBn: ['১১২টি', '১১৩টি', '১১৪টি', '১১৫টি'],
    optionsEn: ['112', '113', '114', '115'],
    answerIndex: 2,
    explanationBn: 'পবিত্র কুরআনে মোট ১১৪টি সূরা রয়েছে—সূরা আল-ফাতিহা থেকে সূরা আন-নাস পর্যন্ত।',
    explanationEn: 'The Holy Quran contains 114 Surahs, from Surah Al-Fatihah to Surah An-Nas.',
    source: 'মুসহাফুল কুরআন (উসমানি সংকলন)',
  },
  {
    questionBn: 'ইসলামে যাকাত ফরজ হওয়ার জন্য সাধারণত কী হার প্রযোজ্য?',
    questionEn: 'What standard annual percentage applies to eligible Zakat wealth?',
    optionsBn: ['১.৫%', '২.০%', '২.৫%', '৫.০%'],
    optionsEn: ['1.5%', '2.0%', '2.5%', '5.0%'],
    answerIndex: 2,
    explanationBn: 'নিসাব পরিমাণ সম্পদ পূর্ণ এক চান্দ্র বছর (হাওল) অতিবাহিত হলে সাধারণত ২.৫% (চল্লিশ ভাগের এক ভাগ) যাকাত আদায় করতে হয়।',
    explanationEn: 'On eligible wealth above Nisab held for one full lunar year (Hawl), the standard rate is 2.5% (one-fortieth).',
    source: 'সহীহ বুখারী ১৪৫৪; সুনানে আবূ দাউদ ১৫৭৩',
  },
  {
    questionBn: 'পাঁচ ওয়াক্ত ফরজ নামাজের মধ্যে আসরের “মিসলে সানি” (দ্বিগুণ ছায়া) মতটি কোন মাযহাবে প্রসিদ্ধ?',
    questionEn: 'Which school of jurisprudence commonly uses the double-shadow ratio for Asr?',
    optionsBn: ['শাফেঈ', 'মালিকী', 'হানাফি', 'হাম্বলী'],
    optionsEn: ['Shafi’i', 'Maliki', 'Hanafi', 'Hanbali'],
    answerIndex: 2,
    explanationBn: 'হানাফি মাযহাবে আসরের সময় শুরু হয় যখন কোনো বস্তুর ছায়া তার মূল দৈর্ঘ্যের দ্বিগুণ হয়; শাফেঈ, মালিকী ও হাম্বলী মাযহাবে একগুণ ছায়ায় শুরু হয়।',
    explanationEn: 'The Hanafi school calculates Asr when an object’s shadow reaches twice its length; the Shafi’i, Maliki, and Hanbali schools use one times its length.',
    source: 'আল-হিদায়াহ; ফিকহুল ইসলামী',
  },
];

export function getDayOfYearSeed(d = new Date()): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
}
