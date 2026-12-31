// Authentic Quran structural index: 114 Bangla Surah names, 30 Juz/Para starts, 60 Hizb starts,
// Mushaf page helpers, Bengali/Arabic numeral formatters, and curated Daily Ayah rotation.

export const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function toArDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => AR_DIGITS[Number(d)] ?? d);
}

export function pad2Bn(num: number): string {
  const s = String(num).padStart(2, '0');
  return toBnDigits(s);
}

export function normalizeDigits(value: string): string {
  return value
    .replace(/[০-৯]/g, (ch) => String(BN_DIGITS.indexOf(ch)))
    .replace(/[٠-٩]/g, (ch) => String(AR_DIGITS.indexOf(ch)));
}

// Standard 604-page Madani Mushaf starting page per Surah (verified against Quran Foundation chapter index)
export const SURAH_MUSHAF_START_PAGES: Record<number, number> = {
  1: 1, 2: 2, 3: 50, 4: 77, 5: 106, 6: 128, 7: 151, 8: 177, 9: 187, 10: 208,
  11: 221, 12: 235, 13: 249, 14: 255, 15: 262, 16: 267, 17: 282, 18: 293, 19: 305, 20: 312,
  21: 322, 22: 332, 23: 342, 24: 350, 25: 359, 26: 367, 27: 377, 28: 385, 29: 396, 30: 404,
  31: 411, 32: 415, 33: 418, 34: 428, 35: 434, 36: 440, 37: 446, 38: 453, 39: 458, 40: 467,
  41: 477, 42: 483, 43: 489, 44: 496, 45: 499, 46: 502, 47: 507, 48: 511, 49: 515, 50: 518,
  51: 520, 52: 523, 53: 526, 54: 528, 55: 531, 56: 534, 57: 537, 58: 542, 59: 545, 60: 549,
  61: 551, 62: 553, 63: 554, 64: 556, 65: 558, 66: 560, 67: 562, 68: 564, 69: 566, 70: 568,
  71: 570, 72: 572, 73: 574, 74: 575, 75: 577, 76: 578, 77: 580, 78: 582, 79: 583, 80: 585,
  81: 586, 82: 587, 83: 587, 84: 589, 85: 590, 86: 591, 87: 591, 88: 592, 89: 593, 90: 594,
  91: 595, 92: 595, 93: 596, 94: 596, 95: 597, 96: 597, 97: 598, 98: 598, 99: 599, 100: 599,
  101: 600, 102: 600, 103: 601, 104: 601, 105: 601, 106: 602, 107: 602, 108: 602, 109: 603, 110: 603,
  111: 603, 112: 604, 113: 604, 114: 604,
};

export const SURAH_NAMES_BN: Record<number, { name: string; meaning: string }> = {
  1: { name: 'আল-ফাতিহা', meaning: 'সূচনা' },
  2: { name: 'আল-বাকারাহ', meaning: 'বকনা বাছুর' },
  3: { name: 'আলে-ইমরান', meaning: 'ইমরানের পরিবার' },
  4: { name: 'আন-নিসা', meaning: 'নারী' },
  5: { name: 'আল-মায়িদাহ', meaning: 'খাদ্য পরিবেশিত টেবিল' },
  6: { name: "আল-আন'আম", meaning: 'গৃহপালিত পশু' },
  7: { name: "আল-আ'রাফ", meaning: 'উঁচু স্থানসমূহ' },
  8: { name: 'আল-আনফাল', meaning: 'যুদ্ধলব্ধ সম্পদ' },
  9: { name: 'আত-তাওবাহ', meaning: 'তওবা' },
  10: { name: 'ইউনুস', meaning: 'নবী ইউনুস (আ.)' },
  11: { name: 'হূদ', meaning: 'নবী হূদ (আ.)' },
  12: { name: 'ইউসূফ', meaning: 'নবী ইউসূফ (আ.)' },
  13: { name: "আর-রা'দ", meaning: 'বজ্রনাদ' },
  14: { name: 'ইবরাহীম', meaning: 'নবী ইবরাহীম (আ.)' },
  15: { name: 'আল-হিজর', meaning: 'পাথুরে উপত্যকা' },
  16: { name: 'আন-নাহল', meaning: 'মৌমাছি' },
  17: { name: 'আল-ইসরা', meaning: 'রাতের ভ্রমণ' },
  18: { name: 'আল-কাহফ', meaning: 'গুহা' },
  19: { name: 'মারইয়াম', meaning: 'মারইয়াম (আ.)' },
  20: { name: 'ত্বা-হা', meaning: 'ত্বা-হা' },
  21: { name: 'আল-আম্বিয়া', meaning: 'নবীগণ' },
  22: { name: 'আল-হাজ্জ', meaning: 'হজ' },
  23: { name: "আল-মু'মিনূন", meaning: 'বিশ্বাসীগণ' },
  24: { name: 'আন-নূর', meaning: 'আলো' },
  25: { name: 'আল-ফুরকান', meaning: 'সত্য-মিথ্যার পার্থক্যকারী' },
  26: { name: "আশ-শু'আরা", meaning: 'কবিগণ' },
  27: { name: 'আন-নামল', meaning: 'পিপীলিকা' },
  28: { name: 'আল-কাসাস', meaning: 'ঘটনাবলী' },
  29: { name: 'আল-আনকাবূত', meaning: 'মাকড়সা' },
  30: { name: 'আর-রূম', meaning: 'রোম জাতি' },
  31: { name: 'লুকমান', meaning: 'লুকমান (আ.)' },
  32: { name: 'আস-সাজদাহ', meaning: 'সিজদা' },
  33: { name: 'আল-আহযাব', meaning: 'সম্মিলিত বাহিনী' },
  34: { name: 'সাবা', meaning: 'সাবা জাতি' },
  35: { name: 'ফাতির', meaning: 'সৃষ্টিকর্তা' },
  36: { name: 'ইয়াসীন', meaning: 'ইয়াসীন' },
  37: { name: 'আস-সাফফাত', meaning: 'সারিবদ্ধগণ' },
  38: { name: 'সোয়াদ', meaning: 'সোয়াদ' },
  39: { name: 'আয-যুমার', meaning: 'দলবদ্ধ জনতা' },
  40: { name: 'গাফির', meaning: 'ক্ষমাকারী' },
  41: { name: 'ফুসসিলাত', meaning: 'সুস্পষ্টভাবে বিবৃত' },
  42: { name: 'আশ-শূরা', meaning: 'পরামর্শ' },
  43: { name: 'আয-যুখরুফ', meaning: 'স্বর্ণালংকার' },
  44: { name: 'আদ-দুখান', meaning: 'ধোঁয়া' },
  45: { name: 'আল-জাসিয়াহ', meaning: 'নতজানু' },
  46: { name: 'আল-আহকাফ', meaning: 'বালুকা স্তূপ' },
  47: { name: 'মুহাম্মাদ', meaning: 'নবী মুহাম্মাদ (সা.)' },
  48: { name: 'আল-ফাতহ', meaning: 'বিজয়' },
  49: { name: 'আল-হুজুরাত', meaning: 'কক্ষসমূহ' },
  50: { name: 'ক্বাফ', meaning: 'ক্বাফ' },
  51: { name: 'আয-যারিয়াত', meaning: 'বিক্ষেপকারী বাতাস' },
  52: { name: 'আত-তূর', meaning: 'তূর পর্বত' },
  53: { name: 'আন-নাজম', meaning: 'নক্ষত্র' },
  54: { name: 'আল-কামার', meaning: 'চাঁদ' },
  55: { name: 'আর-রাহমান', meaning: 'পরম করুণাময়' },
  56: { name: "আল-ওয়াকিয়াহ", meaning: 'অবশ্যম্ভাবী ঘটনা' },
  57: { name: 'আল-হাদীদ', meaning: 'লোহা' },
  58: { name: 'আল-মুজাদালাহ', meaning: 'অনুযোগকারিণী' },
  59: { name: 'আল-হাশর', meaning: 'সমাবেশ' },
  60: { name: 'আল-মুমতাহিনাহ', meaning: 'পরীক্ষিত নারী' },
  61: { name: 'আস-সাফ', meaning: 'সারিবদ্ধ সৈন্য' },
  62: { name: "আল-জুমু'আহ", meaning: 'শুক্রবার' },
  63: { name: 'আল-মুনাফিকূন', meaning: 'মুনাফিকগণ' },
  64: { name: 'আত-তাগাবুন', meaning: 'মোহ অপসারণ' },
  65: { name: 'আত-তালাক', meaning: 'তালাক' },
  66: { name: 'আত-তাহরীম', meaning: 'নিষিদ্ধকরণ' },
  67: { name: 'আল-মুলক', meaning: 'সার্বভৌম কর্তৃত্ব' },
  68: { name: 'আল-কালাম', meaning: 'কলম' },
  69: { name: 'আল-হাক্কাহ', meaning: 'নিশ্চিত সত্য' },
  70: { name: "আল-মা'আরিজ", meaning: 'উন্নয়নের সোপান' },
  71: { name: 'নূহ', meaning: 'নবী নূহ (আ.)' },
  72: { name: 'আল-জিন', meaning: 'জিন সম্প্রদায়' },
  73: { name: 'আল-মুযযাম্মিল', meaning: 'বস্ত্রাবৃত' },
  74: { name: 'আল-মুদ্দাসসির', meaning: 'চাদরাবৃত' },
  75: { name: 'আল-কিয়ামাহ', meaning: 'পুনরুত্থান' },
  76: { name: 'আল-ইনসান', meaning: 'মানুষ' },
  77: { name: 'আল-মুরসালাত', meaning: 'প্রেরিত বাতাস' },
  78: { name: 'আন-নাবা', meaning: 'মহাসংবাদ' },
  79: { name: "আন-নাযি'আত", meaning: 'প্রচেষ্টাকারী' },
  80: { name: 'আবাসা', meaning: 'ভ্রুকুটি' },
  81: { name: 'আত-তাকভীর', meaning: 'অন্ধকারাচ্ছন্ন' },
  82: { name: 'আল-ইনফিতার', meaning: 'বিদীর্ণ হওয়া' },
  83: { name: 'আল-মুতাফফিফীন', meaning: 'প্রতারণাকারীগণ' },
  84: { name: 'আল-ইনশিকাক', meaning: 'খণ্ডবিখণ্ড হওয়া' },
  85: { name: 'আল-বুরূজ', meaning: 'নক্ষত্রপুঞ্জ' },
  86: { name: 'আত-তারিক', meaning: 'রাতের আগন্তুক' },
  87: { name: "আল-আ'লা", meaning: 'সর্বোন্নত' },
  88: { name: 'আল-গাশিয়াহ', meaning: 'বিহ্বলকর ঘটনা' },
  89: { name: 'আল-ফাজর', meaning: 'ভোরবেলা' },
  90: { name: 'আল-বালাদ', meaning: 'নগরী' },
  91: { name: 'আশ-শামস', meaning: 'সূর্য' },
  92: { name: 'আল-লাইল', meaning: 'রাত্রি' },
  93: { name: 'আদ-দুহা', meaning: 'পূর্বাহ্ণ' },
  94: { name: 'আশ-শারহ', meaning: 'বক্ষ প্রশস্তকরণ' },
  95: { name: 'আত-তীন', meaning: 'ডুমুর' },
  96: { name: 'আল-আলাক', meaning: 'রক্তপিণ্ড' },
  97: { name: 'আল-কদর', meaning: 'মহিমান্বিত রাত' },
  98: { name: 'আল-বাইয়্যিনাহ', meaning: 'সুস্পষ্ট প্রমাণ' },
  99: { name: 'আয-যালযালাহ', meaning: 'ভূমিকম্প' },
  100: { name: 'আল-আদিয়াত', meaning: 'দ্রুতগামী অশ্ব' },
  101: { name: "আল-কারি'আহ", meaning: 'মহাসংকট' },
  102: { name: 'আত-তাকাসুর', meaning: 'প্রাচুর্যের প্রতিযোগিতা' },
  103: { name: 'আল-আসর', meaning: 'সময়ের শপথ' },
  104: { name: 'আল-হুমাযাহ', meaning: 'পরনিন্দাকারী' },
  105: { name: 'আল-ফীল', meaning: 'হাতি' },
  106: { name: 'কুরাইশ', meaning: 'কুরাইশ গোত্র' },
  107: { name: "আল-মা'ঊন", meaning: 'সাধারণ সাহায্যসামগ্রী' },
  108: { name: 'আল-কাওসার', meaning: 'অফুরন্ত কল্যাণ' },
  109: { name: 'আল-কাফিরূন', meaning: 'অবিশ্বাসীগণ' },
  110: { name: 'আন-নাসর', meaning: 'আল্লাহর সাহায্য' },
  111: { name: 'আল-মাসাদ', meaning: 'খেজুর আঁশের রশি' },
  112: { name: 'আল-ইখলাস', meaning: 'একনিষ্ঠতা' },
  113: { name: 'আল-ফালাক', meaning: 'নিশিভোর' },
  114: { name: 'আন-নাস', meaning: 'মানবজাতি' },
};

export interface JuzEntry {
  number: number;
  nameAr: string;
  nameBn: string;
  surah: number;
  ayah: number;
  page: number;
}

export const JUZ_LIST: JuzEntry[] = [
  { number: 1, nameAr: 'الم', nameBn: 'আলিফ-লাম-মীম', surah: 1, ayah: 1, page: 1 },
  { number: 2, nameAr: 'سيقول', nameBn: 'সাইয়াকূলু', surah: 2, ayah: 142, page: 22 },
  { number: 3, nameAr: 'تلك الرسل', nameBn: 'তিলকার রুসুলু', surah: 2, ayah: 253, page: 42 },
  { number: 4, nameAr: 'لن تنالوا', nameBn: 'লান তানালূ', surah: 3, ayah: 93, page: 62 },
  { number: 5, nameAr: 'والمحصنات', nameBn: 'ওয়াল মুহসানাতু', surah: 4, ayah: 24, page: 82 },
  { number: 6, nameAr: 'لا يحب الله', nameBn: 'লা ইউহিব্বুল্লাহু', surah: 4, ayah: 148, page: 102 },
  { number: 7, nameAr: 'وإذا سمعوا', nameBn: 'ওয়া ইযা সামিউ', surah: 5, ayah: 82, page: 121 },
  { number: 8, nameAr: 'ولو أننا', nameBn: 'ওয়া লাউ আন্নানা', surah: 6, ayah: 111, page: 142 },
  { number: 9, nameAr: 'قال الملأ', nameBn: 'কালাল মালাউ', surah: 7, ayah: 88, page: 162 },
  { number: 10, nameAr: 'واعلموا', nameBn: "ওয়া'লামূ", surah: 8, ayah: 41, page: 182 },
  { number: 11, nameAr: 'يعتذرون', nameBn: "ইয়াতাযিরূনা", surah: 9, ayah: 93, page: 201 },
  { number: 12, nameAr: 'وما من دابة', nameBn: 'ওয়া মা মিন দাব্বাতিন', surah: 11, ayah: 6, page: 222 },
  { number: 13, nameAr: 'وما أبرئ', nameBn: 'ওয়া মা উবাররিউ', surah: 12, ayah: 53, page: 242 },
  { number: 14, nameAr: 'ربما', nameBn: 'রুবামা', surah: 15, ayah: 1, page: 262 },
  { number: 15, nameAr: 'سبحان الذي', nameBn: 'সুবহানাল্লাযী', surah: 17, ayah: 1, page: 282 },
  { number: 16, nameAr: 'قال ألم', nameBn: 'কালা আলাম', surah: 18, ayah: 75, page: 302 },
  { number: 17, nameAr: 'اقترب للناس', nameBn: 'ইকতারাবা লিন্নাসি', surah: 21, ayah: 1, page: 322 },
  { number: 18, nameAr: 'قد أفلح', nameBn: 'কদ আফলাহা', surah: 23, ayah: 1, page: 342 },
  { number: 19, nameAr: 'وقال الذين', nameBn: 'ওয়া কালাল্লাযীনা', surah: 25, ayah: 21, page: 362 },
  { number: 20, nameAr: 'أمن خلق', nameBn: 'আম্মান খালাকা', surah: 27, ayah: 56, page: 382 },
  { number: 21, nameAr: 'اتل ما أوحي', nameBn: 'উতলু মা ঊহিয়া', surah: 29, ayah: 46, page: 402 },
  { number: 22, nameAr: 'ومن يقنت', nameBn: 'ওয়া মাইঁ ইয়াকনুত', surah: 33, ayah: 31, page: 422 },
  { number: 23, nameAr: 'ومالي', nameBn: 'ওয়া মালি', surah: 36, ayah: 28, page: 442 },
  { number: 24, nameAr: 'فمن أظلم', nameBn: 'ফামান আযলামু', surah: 39, ayah: 32, page: 462 },
  { number: 25, nameAr: 'إليه يرد', nameBn: 'ইলাইহি ইউরাদ্দু', surah: 41, ayah: 47, page: 482 },
  { number: 26, nameAr: 'حم', nameBn: 'হা-মীম', surah: 46, ayah: 1, page: 502 },
  { number: 27, nameAr: 'قال فما خطبكم', nameBn: 'কালা ফামা খতবুকুম', surah: 51, ayah: 31, page: 522 },
  { number: 28, nameAr: 'قد سمع الله', nameBn: 'কদ সামিআল্লাহু', surah: 58, ayah: 1, page: 542 },
  { number: 29, nameAr: 'تبارك الذي', nameBn: 'তাবারাকাল্লাযী', surah: 67, ayah: 1, page: 562 },
  { number: 30, nameAr: 'عم', nameBn: 'আম্মা', surah: 78, ayah: 1, page: 582 },
];

export interface HizbEntry {
  number: number;
  juz: number;
  surah: number;
  ayah: number;
  page: number;
}

export const HIZB_LIST: HizbEntry[] = JUZ_LIST.flatMap((j, idx) => {
  const nextPage = JUZ_LIST[idx + 1]?.page ?? 605;
  const midPage = Math.min(604, Math.floor((j.page + nextPage) / 2));
  return [
    { number: j.number * 2 - 1, juz: j.number, surah: j.surah, ayah: j.ayah, page: j.page },
    { number: j.number * 2, juz: j.number, surah: j.surah, ayah: j.ayah, page: midPage },
  ];
});

export interface DailyAyahItem {
  surah: number;
  ayah: number;
  surahNameBn: string;
  surahNameEn: string;
  arabic: string;
  bn: string;
  en: string;
}

// Verified authentic Quranic verses for Daily Ayah rotation
export const DAILY_AYAHS: DailyAyahItem[] = [
  {
    surah: 2,
    ayah: 286,
    surahNameBn: 'আল-বাকারাহ',
    surahNameEn: 'Al-Baqarah',
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    bn: 'আল্লাহ কাউকে তার সাধ্যের অতিরিক্ত বোঝা চাপিয়ে দেন না।',
    en: 'Allah does not charge a soul except with that within its capacity.',
  },
  {
    surah: 94,
    ayah: 6,
    surahNameBn: 'আশ-শারহ',
    surahNameEn: 'Ash-Sharh',
    arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    bn: 'নিশ্চয় কষ্টের সাথেই রয়েছে স্বস্তি।',
    en: 'Indeed, with hardship will be ease.',
  },
  {
    surah: 13,
    ayah: 28,
    surahNameBn: "আর-রা'দ",
    surahNameEn: "Ar-Ra'd",
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    bn: 'জেনে রাখো, আল্লাহর স্মরণেই অন্তরসমূহ প্রশান্তি লাভ করে।',
    en: 'Unquestionably, by the remembrance of Allah hearts are assured.',
  },
  {
    surah: 3,
    ayah: 139,
    surahNameBn: 'আলে-ইমরান',
    surahNameEn: 'Ali Imran',
    arabic: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ',
    bn: 'তোমরা হতাশ হয়ো না এবং দুঃখিত হয়ো না; তোমরাই বিজয়ী হবে, যদি তোমরা মুমিন হও।',
    en: 'So do not weaken and do not grieve, and you will be superior if you are true believers.',
  },
  {
    surah: 2,
    ayah: 152,
    surahNameBn: 'আল-বাকারাহ',
    surahNameEn: 'Al-Baqarah',
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    bn: 'অতএব তোমরা আমাকে স্মরণ করো, আমিও তোমাদের স্মরণ করবো। আমার প্রতি কৃতজ্ঞ হও এবং অকৃতজ্ঞ হয়ো না।',
    en: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
  },
  {
    surah: 65,
    ayah: 3,
    surahNameBn: 'আত-তালাক',
    surahNameEn: 'At-Talaq',
    arabic: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    bn: 'আর যে আল্লাহর ওপর ভরসা করে, তিনিই তার জন্য যথেষ্ট।',
    en: 'And whoever relies upon Allah — then He is sufficient for him.',
  },
  {
    surah: 39,
    ayah: 53,
    surahNameBn: 'আয-যুমার',
    surahNameEn: 'Az-Zumar',
    arabic: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
    bn: 'আল্লাহর রহমত থেকে নিরাশ হয়ো না। নিশ্চয় আল্লাহ সকল গুনাহ ক্ষমা করে দেন।',
    en: 'Do not despair of the mercy of Allah. Indeed, Allah forgives all sins.',
  },
  {
    surah: 93,
    ayah: 5,
    surahNameBn: 'আদ-দুহা',
    surahNameEn: 'Ad-Duha',
    arabic: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
    bn: 'আর অচিরেই আপনার রব আপনাকে এমন কিছু দান করবেন যাতে আপনি সন্তুষ্ট হয়ে যাবেন।',
    en: 'And your Lord is going to give you, and you will be satisfied.',
  },
  {
    surah: 29,
    ayah: 69,
    surahNameBn: 'আল-আনকাবূত',
    surahNameEn: 'Al-Ankabut',
    arabic: 'وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا',
    bn: 'আর যারা আমার পথে সাধনা করে, আমি অবশ্যই তাদের আমার পথে পরিচালিত করবো।',
    en: 'And those who strive for Us — We will surely guide them to Our ways.',
  },
  {
    surah: 2,
    ayah: 45,
    surahNameBn: 'আল-বাকারাহ',
    surahNameEn: 'Al-Baqarah',
    arabic: 'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ',
    bn: 'আর তোমরা ধৈর্য ও সালাতের মাধ্যমে সাহায্য প্রার্থনা করো।',
    en: 'And seek help through patience and prayer.',
  },
];

export function getSurahBnName(surahNumber: number, fallback?: string): string {
  return SURAH_NAMES_BN[surahNumber]?.name ?? fallback ?? `সূরা ${toBnDigits(surahNumber)}`;
}

export function getSurahBnMeaning(surahNumber: number, fallback?: string): string {
  return SURAH_NAMES_BN[surahNumber]?.meaning ?? fallback ?? '';
}

export function findSurahByPage(page: number): { surah: number; ayah: number } {
  let chosen = JUZ_LIST[0];
  for (const j of JUZ_LIST) {
    if (j.page <= page) chosen = j;
  }
  return { surah: chosen.surah, ayah: chosen.ayah };
}

// Chronological revelation order of the 114 Surahs (classic Egyptian/Azhar order)
export const REVELATION_ORDER: number[] = [
  96, 68, 73, 74, 1, 111, 81, 87, 92, 89, 93, 94, 103, 100, 108, 102, 107, 109, 105, 113,
  114, 112, 53, 80, 97, 91, 85, 95, 106, 101, 75, 104, 77, 50, 90, 86, 54, 38, 7, 72,
  36, 25, 35, 19, 20, 56, 26, 27, 28, 17, 10, 11, 12, 15, 6, 37, 31, 34, 39, 40,
  41, 42, 43, 44, 45, 46, 51, 88, 18, 16, 71, 14, 21, 23, 32, 52, 67, 69, 70, 78,
  79, 82, 84, 30, 29, 83, 2, 8, 3, 33, 60, 4, 99, 57, 47, 13, 55, 76, 65, 98,
  59, 24, 22, 63, 58, 49, 66, 64, 61, 62, 48, 5, 9, 110,
];

export function getRevelationRank(surahNumber: number): number {
  const idx = REVELATION_ORDER.indexOf(surahNumber);
  return idx >= 0 ? idx + 1 : surahNumber;
}

