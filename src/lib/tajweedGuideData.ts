export type TajweedCategory = 'all' | 'noon' | 'meem' | 'madd' | 'other';

export interface TajweedSegment {
  text: string;
  highlight?: boolean;
}

export interface WaqfSignItem {
  id: string;
  symbol: string;
  unicode: string;
  count: number;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  accentLight: string;
  accentDark: string;
  tintLight: string;
  tintDark: string;
  exampleSurah: number;
  exampleAyah: number;
  exampleSurahBn: string;
  exampleSurahEn: string;
  exampleText: string;
  audioUrl: string;
}

export interface TajweedRuleItem {
  id: string;
  category: Exclude<TajweedCategory, 'all'>;
  color: string;
  darkColor: string;
  tintLight: string;
  tintDark: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  surah: number;
  ayah: number;
  surahNameBn: string;
  surahNameEn: string;
  audioUrl: string;
  arabicText: string;
  /** Exact substrings from `arabicText` to color-highlight (no characters altered or dropped). */
  highlightTargets: string[];
  segments: TajweedSegment[];
}

function buildAudioUrl(surah: number, ayah: number): string {
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  return `https://everyayah.com/data/Alafasy_128kbps/${s}${a}.mp3`;
}

/**
 * Splits `text` into normal & highlighted segments by matching exact substrings
 * in left-to-right order. Always guarantees segments.map(s => s.text).join('') === text.
 */
export function buildSegments(text: string, targets: string[]): TajweedSegment[] {
  if (!targets.length) return [{ text }];
  const segments: TajweedSegment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    let bestIdx = -1;
    let bestTarget = '';
    for (const target of targets) {
      if (!target) continue;
      const idx = text.indexOf(target, cursor);
      if (idx !== -1 && (bestIdx === -1 || idx < bestIdx || (idx === bestIdx && target.length > bestTarget.length))) {
        bestIdx = idx;
        bestTarget = target;
      }
    }
    if (bestIdx === -1) {
      segments.push({ text: text.slice(cursor) });
      break;
    }
    if (bestIdx > cursor) {
      segments.push({ text: text.slice(cursor, bestIdx) });
    }
    segments.push({ text: bestTarget, highlight: true });
    cursor = bestIdx + bestTarget.length;
  }

  return segments;
}

/**
 * Verified Waqf stop sign counts derived directly from the Uthmani Quran text
 * (`api.alquran.cloud/v1/quran/quran-uthmani`).
 */
export const WAQF_SIGNS: WaqfSignItem[] = [
  {
    id: 'lazim',
    symbol: 'مـ',
    unicode: '\u06D8',
    count: 22,
    titleBn: 'ওয়াজিব ওয়াক্‌ফ',
    titleEn: 'Mandatory Stop (Waqf Lazim)',
    descBn: 'এখানে অবশ্যই থামতে হবে। না থামলে আয়াতের অর্থ বিকৃত হয়ে যাওয়ার সম্ভাবনা থাকে।',
    descEn: 'Stopping here is mandatory; continuing without pausing may distort the intended meaning.',
    accentLight: '#8a5a3c',
    accentDark: '#e2b58f',
    tintLight: '#f3ebe3',
    tintDark: 'rgba(226,181,143,0.12)',
    exampleSurah: 4,
    exampleAyah: 118,
    exampleSurahBn: 'আন-নিসা',
    exampleSurahEn: 'An-Nisa',
    exampleText: 'لَّعَنَهُ ٱللَّهُ ۘ وَقَالَ لَأَتَّخِذَنَّ مِنْ عِبَادِكَ نَصِيبًۭا مَّفْرُوضًۭا',
    audioUrl: buildAudioUrl(4, 118),
  },
  {
    id: 'waqf_awla',
    symbol: 'قلى',
    unicode: '\u06D7',
    count: 603,
    titleBn: 'থামা উত্তম',
    titleEn: 'Better to Stop (Al-Waqf Awla)',
    descBn: 'এখানে থেমে পড়া উত্তম, তবে প্রয়োজনে না থেমে চালিয়ে যাওয়াও জায়েয।',
    descEn: 'Stopping here is preferred, though continuing is permissible.',
    accentLight: '#8a5a3c',
    accentDark: '#e2b58f',
    tintLight: '#f3ebe3',
    tintDark: 'rgba(226,181,143,0.12)',
    exampleSurah: 2,
    exampleAyah: 13,
    exampleSurahBn: 'আল-বাকারা',
    exampleSurahEn: 'Al-Baqarah',
    exampleText:
      'وَإِذَا قِيلَ لَهُمْ ءَامِنُوا۟ كَمَآ ءَامَنَ ٱلنَّاسُ قَالُوٓا۟ أَنُؤْمِنُ كَمَآ ءَامَنَ ٱلسُّفَهَآءُ ۗ أَلَآ إِنَّهُمْ هُمُ ٱلسُّفَهَآءُ وَلَٰكِن لَّا يَعْلَمُونَ',
    audioUrl: buildAudioUrl(2, 13),
  },
  {
    id: 'muanaqah',
    symbol: '∴',
    unicode: '\u06DB',
    count: 12,
    titleBn: 'একটিতে থামুন',
    titleEn: 'Stop at One (Mu‘anaqah)',
    descBn: 'তিন ফোঁটা চিহ্ন জোড়া আকারে থাকে। যেকোনো একটি স্থানে থামতে হবে, দুই স্থানে একসাথে থামা যাবে না।',
    descEn: 'Appears in pairs. Pause at either one of the two marks, not at both.',
    accentLight: '#8a5a3c',
    accentDark: '#e2b58f',
    tintLight: '#f3ebe3',
    tintDark: 'rgba(226,181,143,0.12)',
    exampleSurah: 2,
    exampleAyah: 2,
    exampleSurahBn: 'আল-বাকারা',
    exampleSurahEn: 'Al-Baqarah',
    exampleText: 'ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًۭى لِّلْمُتَّقِينَ',
    audioUrl: buildAudioUrl(2, 2),
  },
  {
    id: 'saktah',
    symbol: 'س',
    unicode: '\u06DC',
    count: 7,
    titleBn: 'হালকা বিরতি',
    titleEn: 'Slight Pause (Saktah)',
    descBn: 'শ্বাস না ছেড়ে সামান্য সময় থেমে পরবর্তী শব্দ পড়া হয়। (উসমানী মুসহাফে এই চিহ্নটি নির্দিষ্ট ৭টি স্থানে আসে।)',
    descEn: 'A brief pause without taking a breath before continuing recitation.',
    accentLight: '#8a5a3c',
    accentDark: '#e2b58f',
    tintLight: '#f3ebe3',
    tintDark: 'rgba(226,181,143,0.12)',
    exampleSurah: 2,
    exampleAyah: 245,
    exampleSurahBn: 'আল-বাকারা',
    exampleSurahEn: 'Al-Baqarah',
    exampleText:
      'مَّن ذَا ٱلَّذِى يُقْرِضُ ٱللَّهَ قَرْضًا حَسَنًۭا فَيُضَٰعِفَهُۥ لَهُۥٓ أَضْعَافًۭا كَثِيرَةًۭ ۚ وَٱللَّهُ يَقْبِضُ وَيَبْصُۜطُ وَإِلَيْهِ تُرْجَعُونَ',
    audioUrl: buildAudioUrl(2, 245),
  },
  {
    id: 'jaiz',
    symbol: 'ج',
    unicode: '\u06DA',
    count: 1972,
    titleBn: 'থামা বা চালিয়ে যাওয়া',
    titleEn: 'Permissible Stop (Waqf Jaiz)',
    descBn: 'এখানে থামা এবং চালিয়ে যাওয়া—উভয়ই সমানভাবে জায়েয।',
    descEn: 'Both stopping and continuing here are equally permissible.',
    accentLight: '#8a5a3c',
    accentDark: '#e2b58f',
    tintLight: '#f3ebe3',
    tintDark: 'rgba(226,181,143,0.12)',
    exampleSurah: 2,
    exampleAyah: 27,
    exampleSurahBn: 'আল-বাকারা',
    exampleSurahEn: 'Al-Baqarah',
    exampleText:
      'ٱلَّذِينَ يَنقُضُونَ عَهْدَ ٱللَّهِ مِنۢ بَعْدِ مِيثَٰقِهِۦ وَيَقْطَعُونَ مَآ أَمَرَ ٱللَّهُ بِهِۦٓ أَن يُوصَلَ وَيُفْسِدُونَ فِى ٱلْأَرْضِ ۚ أُو۟لَٰٓئِكَ هُمُ ٱلْخَٰسِرُونَ',
    audioUrl: buildAudioUrl(2, 27),
  },
  {
    id: 'la_taqif',
    symbol: 'لا',
    unicode: '\u06D9',
    count: 68,
    titleBn: 'থামবেন না',
    titleEn: 'Do Not Stop (La Taqif)',
    descBn: 'এখানে থামা যাবে না; বাক্যের অর্থ সম্পূর্ণ করার জন্য মিলিয়ে পড়তে হবে।',
    descEn: 'Do not stop here; continue recitation to preserve the complete meaning.',
    accentLight: '#8a5a3c',
    accentDark: '#e2b58f',
    tintLight: '#f3ebe3',
    tintDark: 'rgba(226,181,143,0.12)',
    exampleSurah: 5,
    exampleAyah: 9,
    exampleSurahBn: 'আল-মায়েদা',
    exampleSurahEn: 'Al-Ma’idah',
    exampleText:
      'وَعَدَ ٱللَّهُ ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّٰلِحَٰتِ ۙ لَهُم مَّغْفِرَةٌۭ وَأَجْرٌ عَظِيمٌۭ',
    audioUrl: buildAudioUrl(5, 9),
  },
  {
    id: 'wasl_awla',
    symbol: 'صلى',
    unicode: '\u06D6',
    count: 1682,
    titleBn: 'চালিয়ে যাওয়া উত্তম',
    titleEn: 'Better to Continue (Al-Wasl Awla)',
    descBn: 'এখানে না থেমে চালিয়ে পড়া উত্তম, তবে শ্বাস না থাকলে থামাও জায়েয।',
    descEn: 'Continuing recitation is preferred here, though stopping is permissible.',
    accentLight: '#8a5a3c',
    accentDark: '#e2b58f',
    tintLight: '#f3ebe3',
    tintDark: 'rgba(226,181,143,0.12)',
    exampleSurah: 2,
    exampleAyah: 5,
    exampleSurahBn: 'আল-বাকারা',
    exampleSurahEn: 'Al-Baqarah',
    exampleText: 'أُو۟لَٰٓئِكَ عَلَىٰ هُدًۭى مِّن رَّبِّهِمْ ۖ وَأُو۟لَٰٓئِكَ هُمُ ٱلْمُفْلِحُونَ',
    audioUrl: buildAudioUrl(2, 5),
  },
];

function makeRule(
  rule: Omit<TajweedRuleItem, 'audioUrl' | 'segments'>
): TajweedRuleItem {
  return {
    ...rule,
    audioUrl: buildAudioUrl(rule.surah, rule.ayah),
    segments: buildSegments(rule.arabicText, rule.highlightTargets),
  };
}

/**
 * 17 authentic Tajweed rules with verified Uthmani Quranic examples and exact
 * color-highlighted target letters.
 */
export const TAJWEED_RULES: TajweedRuleItem[] = [
  makeRule({
    id: 'hamzatul_wasl',
    category: 'other',
    color: '#9aa4b2',
    darkColor: '#cbd5e1',
    tintLight: '#f2f4f6',
    tintDark: 'rgba(148,163,184,0.12)',
    titleBn: 'হামযাতুল ওয়াসল',
    titleEn: 'Hamzatul Wasl',
    descBn: 'হামযাতুল ওয়াসল আলিফের উপর ছোট (ص) দ্বারা চিহ্নিত থাকে এবং আয়াত শুরু করার সময় পড়া হয়; তবে শব্দের মাঝে এলে নীরব থাকে।',
    descEn: 'Marked with a small sad (ٱ) above Alif. It is pronounced when starting from the word, but dropped when connecting from the previous word.',
    surah: 2,
    ayah: 2,
    surahNameBn: 'আল-বাকারা',
    surahNameEn: 'Al-Baqarah',
    arabicText: 'ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًۭى لِّلْمُتَّقِينَ',
    highlightTargets: ['ٱ'],
  }),
  makeRule({
    id: 'idgham_bila_ghunnah',
    category: 'noon',
    color: '#0284c7',
    darkColor: '#38bdf8',
    tintLight: '#e6f4fb',
    tintDark: 'rgba(14,165,233,0.13)',
    titleBn: 'ইদগাম বিলা গুন্নাহ',
    titleEn: 'Idgham bila Ghunnah',
    descBn: 'নূন সাকিন বা তানবীনের পর (ل) বা (ر) এলে গুন্নাহ ছাড়া সরাসরি পরবর্তী হরফের সাথে মিলিয়ে পড়তে হয়।',
    descEn: 'When Noon Sakinah or Tanween is followed by Lam (ل) or Ra (ر), merge without nasalization (ghunnah).',
    surah: 2,
    ayah: 13,
    surahNameBn: 'আল-বাকারা',
    surahNameEn: 'Al-Baqarah',
    arabicText:
      'وَإِذَا قِيلَ لَهُمْ ءَامِنُوا۟ كَمَآ ءَامَنَ ٱلنَّاسُ قَالُوٓا۟ أَنُؤْمِنُ كَمَآ ءَامَنَ ٱلسُّفَهَآءُ ۗ أَلَآ إِنَّهُمْ هُمُ ٱلسُّفَهَآءُ وَلَٰكِن لَّا يَعْلَمُونَ',
    highlightTargets: ['ن لَّ'],
  }),
  makeRule({
    id: 'ghunnah',
    category: 'noon',
    color: '#0d9488',
    darkColor: '#2dd4bf',
    tintLight: '#e6f7f5',
    tintDark: 'rgba(20,184,166,0.13)',
    titleBn: 'গুন্নাহ',
    titleEn: 'Ghunnah (Nasalization)',
    descBn: 'তাশদীদযুক্ত নূন (نّ) বা মীম (مّ) এলে নাকের বাঁশি থেকে প্রায় ২ হরকত পরিমাণ সুর ও গুন্নাহসহ উচ্চারণ করতে হয়।',
    descEn: 'Noon Mushaddadah (نّ) or Meem Mushaddadah (مّ) is held with nasalization for approximately two counts.',
    surah: 2,
    ayah: 8,
    surahNameBn: 'আল-বাকারা',
    surahNameEn: 'Al-Baqarah',
    arabicText: 'وَمِنَ ٱلنَّاسِ مَن يَقُولُ ءَامَنَّا بِٱللَّهِ وَبِٱلْيَوْمِ ٱلْءَاخِرِ وَمَا هُم بِمُؤْمِنِينَ',
    highlightTargets: ['نَّ'],
  }),
  makeRule({
    id: 'qalqalah',
    category: 'other',
    color: '#dc2626',
    darkColor: '#f87171',
    tintLight: '#fbeaea',
    tintDark: 'rgba(220,38,38,0.13)',
    titleBn: 'কালকালাহ',
    titleEn: 'Qalqalah (Echoing)',
    descBn: 'কালকালাহ হরফ ৫টি: (ق ط ب ج د)। এই হরফগুলোতে সাকিন হলে বা থামলে হালকা প্রতিধ্বনিসহ উচ্চারণ করতে হয়।',
    descEn: 'The five letters (ق ط ب ج د) produce a slight echoing bounce when carrying a sukoon or when pausing on them.',
    surah: 4,
    ayah: 3,
    surahNameBn: 'আন-নিসা',
    surahNameEn: 'An-Nisa',
    arabicText:
      'وَإِنْ خِفْتُمْ أَلَّا تُقْسِطُوا۟ فِى ٱلْيَتَٰمَىٰ فَٱنكِحُوا۟ مَا طَابَ لَكُم مِّنَ ٱلنِّسَآءِ مَثْنَىٰ وَثُلَٰثَ وَرُبَٰعَ ۖ فَإِنْ خِفْتُمْ أَلَّا تَعْدِلُوا۟ فَوَٰحِدَةً أَوْ مَا مَلَكَتْ أَيْمَٰنُكُمْ ۚ ذَٰلِكَ أَدْنَىٰٓ أَلَّا تَعُولُوا۟',
    highlightTargets: ['قْ', 'دْ'],
  }),
  makeRule({
    id: 'ikhfa',
    category: 'noon',
    color: '#d97706',
    darkColor: '#fbbf24',
    tintLight: '#fdf3e3',
    tintDark: 'rgba(217,119,6,0.13)',
    titleBn: 'ইখফা',
    titleEn: 'Ikhfa (Concealment)',
    descBn: 'নূন সাকিন বা তানবীনের পর ইখফার ১৫টি হরফের কোনো একটি এলে নূনের ধ্বনি আংশিক গোপন করে গুন্নাহসহ পড়তে হয়।',
    descEn: 'Conceal the Noon Sakinah or Tanween sound with a nasalized tone when followed by any of the 15 Ikhfa letters.',
    surah: 2,
    ayah: 4,
    surahNameBn: 'আল-বাকারা',
    surahNameEn: 'Al-Baqarah',
    arabicText: 'وَٱلَّذِينَ يُؤْمِنُونَ بِمَآ أُنزِلَ إِلَيْكَ وَمَآ أُنزِلَ مِن قَبْلِكَ وَبِٱلْءَاخِرَةِ هُمْ يُوقِنُونَ',
    highlightTargets: ['نزِ', 'ن قَ'],
  }),
  makeRule({
    id: 'madd_munfasil',
    category: 'madd',
    color: '#8b5cf6',
    darkColor: '#c4b5fd',
    tintLight: '#f1edfd',
    tintDark: 'rgba(139,92,246,0.14)',
    titleBn: 'মাদ আল-মুনফাসিল (২, ৪, ৫ হরকত)',
    titleEn: 'Madd al-Munfasil (2, 4, or 5 Counts)',
    descBn: 'এক শব্দের শেষে মাদের হরফ এবং পরের শব্দের শুরুতে হামযা এলে ২, ৪ বা ৫ হরকত পরিমাণ টেনে পড়তে হয়।',
    descEn: 'When a madd letter ends one word and a hamzah starts the next word, elongate for 2, 4, or 5 counts.',
    surah: 108,
    ayah: 1,
    surahNameBn: 'আল-কাওসার',
    surahNameEn: 'Al-Kawthar',
    arabicText: 'إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ',
    highlightTargets: ['آ'],
  }),
  makeRule({
    id: 'madd_muttasil',
    category: 'madd',
    color: '#7c3aed',
    darkColor: '#a78bfa',
    tintLight: '#eee8fc',
    tintDark: 'rgba(124,58,237,0.14)',
    titleBn: 'মাদ আল-মুত্তাসিল',
    titleEn: 'Madd al-Muttasil (Connected Madd)',
    descBn: 'একই শব্দের মধ্যে মাদের হরফের পরপরই হামযা এলে ৪ বা ৫ হরকত টেনে পড়া ওয়াজিব।',
    descEn: 'When a madd letter is followed by a hamzah within the same word, elongate for 4 or 5 counts.',
    surah: 110,
    ayah: 1,
    surahNameBn: 'আন-নাসর',
    surahNameEn: 'An-Nasr',
    arabicText: 'إِذَا جَآءَ نَصْرُ ٱللَّهِ وَٱلْفَتْحُ',
    highlightTargets: ['آ'],
  }),
  makeRule({
    id: 'idgham_maal_ghunnah',
    category: 'noon',
    color: '#16a34a',
    darkColor: '#4ade80',
    tintLight: '#e8f7ee',
    tintDark: 'rgba(22,163,74,0.13)',
    titleBn: 'ইদগাম মা‘আল গুন্নাহ',
    titleEn: 'Idgham ma‘al Ghunnah',
    descBn: 'নূন সাকিন বা তানবীনের পর (ي ن م و) হরফগুলোর কোনো একটি এলে গুন্নাহসহ মিলিয়ে পড়তে হয়।',
    descEn: 'When Noon Sakinah or Tanween is followed by (ي ن م و), merge with nasalization (ghunnah) for two counts.',
    surah: 2,
    ayah: 5,
    surahNameBn: 'আল-বাকারা',
    surahNameEn: 'Al-Baqarah',
    arabicText: 'أُو۟لَٰٓئِكَ عَلَىٰ هُدًۭى مِّن رَّبِّهِمْ ۖ وَأُو۟لَٰٓئِكَ هُمُ ٱلْمُفْلِحُونَ',
    highlightTargets: ['ًۭى مِّ'],
  }),
  makeRule({
    id: 'iqlab',
    category: 'noon',
    color: '#c026d3',
    darkColor: '#e879f9',
    tintLight: '#f9eafb',
    tintDark: 'rgba(192,38,211,0.13)',
    titleBn: 'ইক্বলাব',
    titleEn: 'Iqlab (Conversion)',
    descBn: 'নূন সাকিন বা তানবীনের পর (ب) এলে নূনকে মীমে (م) রূপান্তরিত করে হালকা গুন্নাহসহ উচ্চারণ করতে হয়।',
    descEn: 'When Noon Sakinah or Tanween is followed by Ba (ب), convert the Noon sound into a nasalized Meem (م).',
    surah: 96,
    ayah: 15,
    surahNameBn: 'আল-আলাক',
    surahNameEn: 'Al-Alaq',
    arabicText: 'كَلَّا لَئِن لَّمْ يَنتَهِ لَنَسْفَعًۢا بِٱلنَّاصِيَةِ',
    highlightTargets: ['ًۢا بِ'],
  }),
  makeRule({
    id: 'meem_izhar',
    category: 'meem',
    color: '#0f766e',
    darkColor: '#5eead4',
    tintLight: '#e6f4f2',
    tintDark: 'rgba(15,118,110,0.14)',
    titleBn: 'মীম ইযহার (ইযহারে শাফাবী)',
    titleEn: 'Izhar Shafawi (Meem Sakinah)',
    descBn: 'মীম সাকিনের (مْ) পর (ب) ও (م) ব্যতীত অন্য যেকোনো হরফ এলে মীমকে স্পষ্ট ও গুন্নাহ ছাড়া উচ্চারণ করতে হয়।',
    descEn: 'When Meem Sakinah (مْ) is followed by any letter except Ba (ب) or Meem (م), pronounce the Meem clearly without extra ghunnah.',
    surah: 105,
    ayah: 1,
    surahNameBn: 'আল-ফীল',
    surahNameEn: 'Al-Fil',
    arabicText: 'أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَٰبِ ٱلْفِيلِ',
    highlightTargets: ['مْ تَ'],
  }),
  makeRule({
    id: 'meem_idgham',
    category: 'meem',
    color: '#059669',
    darkColor: '#34d399',
    tintLight: '#e6f7f0',
    tintDark: 'rgba(5,150,105,0.14)',
    titleBn: 'মীম ইদগাম (ইদগামে শাফাবী)',
    titleEn: 'Idgham Shafawi (Meem Merging)',
    descBn: 'মীম সাকিনের (مْ) পর আরেকটি মীম (م) এলে দুই মীমকে মিলিয়ে তাশদীদ ও গুন্নাহসহ ২ হরকত পড়তে হয়।',
    descEn: 'When Meem Sakinah is followed by another Meem, merge both together with nasalization for two counts.',
    surah: 2,
    ayah: 134,
    surahNameBn: 'আল-বাকারা',
    surahNameEn: 'Al-Baqarah',
    arabicText: 'تِلْكَ أُمَّةٌۭ قَدْ خَلَتْ ۖ لَهَا مَا كَسَبَتْ وَلَكُم مَّا كَسَبْتُمْ ۖ وَلَا تُسْـَٔلُونَ عَمَّا كَانُوا۟ يَعْمَلُونَ',
    highlightTargets: ['م مَّا'],
  }),
  makeRule({
    id: 'madd_arid',
    category: 'madd',
    color: '#0891b2',
    darkColor: '#22d3ee',
    tintLight: '#e5f5f9',
    tintDark: 'rgba(8,145,178,0.13)',
    titleBn: 'মাদ আল-‘আরিদ লিস সুকূন',
    titleEn: 'Madd al-‘Arid lis-Sukun',
    descBn: 'মাদের হরফের পর আয়াতের শেষে থামার কারণে সাকিন তৈরি হলে ২, ৪ বা ৬ হরকত পরিমাণ টেনে পড়া যায়।',
    descEn: 'When pausing on a word whose final letter creates a temporary sukoon right after a madd letter, stretch for 2, 4, or 6 counts.',
    surah: 1,
    ayah: 2,
    surahNameBn: 'আল-ফাতিহা',
    surahNameEn: 'Al-Fatihah',
    arabicText: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ',
    highlightTargets: ['ي'],
  }),
  makeRule({
    id: 'izhar',
    category: 'noon',
    color: '#e11d48',
    darkColor: '#fb7185',
    tintLight: '#fdebed',
    tintDark: 'rgba(225,29,72,0.12)',
    titleBn: 'ইযহার (ইযহারে হালকী)',
    titleEn: 'Izhar Halqi (Clear Pronunciation)',
    descBn: 'নূন সাকিন বা তানবীনের পর কণ্ঠনালীর ৬টি হরফ (ء ه ع ح غ خ) এলে গুন্নাহ ছাড়া স্পষ্টভাবে উচ্চারণ করতে হয়।',
    descEn: 'When Noon Sakinah or Tanween is followed by one of the six throat letters (ء ه ع ح غ خ), pronounce it clearly without ghunnah.',
    surah: 16,
    ayah: 97,
    surahNameBn: 'আন-নাহল',
    surahNameEn: 'An-Nahl',
    arabicText:
      'مَنْ عَمِلَ صَٰلِحًۭا مِّن ذَكَرٍ أَوْ أُنثَىٰ وَهُوَ مُؤْمِنٌۭ فَلَنُحْيِيَنَّهُۥ حَيَوٰةًۭ طَيِّبَةًۭ ۖ وَلَنَجْزِيَنَّهُمْ أَجْرَهُم بِأَحْسَنِ مَا كَانُوا۟ يَعْمَلُونَ',
    highlightTargets: ['نْ عَ', 'ٍ أَ'],
  }),
  makeRule({
    id: 'tafkheem',
    category: 'other',
    color: '#a21caf',
    darkColor: '#e879f9',
    tintLight: '#f6eaf8',
    tintDark: 'rgba(162,28,175,0.13)',
    titleBn: 'তাফখীম (মোটা উচ্চারণ)',
    titleEn: 'Tafkheem (Heavy Letters)',
    descBn: 'ভারী বা মোটা উচ্চারণের ৭টি হরফ হলো: (خ ص ض غ ط ق ظ)। এগুলো মুখ ভরে গম্ভীরভাবে উচ্চারণ করতে হয়; এছাড়া যবর/পেশের পর আল্লাহ শব্দের লামও মোটা হয়।',
    descEn: 'Heavy pronunciation applied to the seven elevated letters (خ ص ض غ ط ق ظ), and to the Lam in “Allah” when preceded by fatha or damma.',
    surah: 112,
    ayah: 1,
    surahNameBn: 'আল-ইখলাস',
    surahNameEn: 'Al-Ikhlas',
    arabicText: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ',
    highlightTargets: ['قُ', 'لَّ'],
  }),
  makeRule({
    id: 'hamzatul_qat',
    category: 'other',
    color: '#475569',
    darkColor: '#cbd5e1',
    tintLight: '#eff2f5',
    tintDark: 'rgba(100,116,139,0.15)',
    titleBn: 'হামযাতুল ক্বাত‘',
    titleEn: 'Hamzatul Qat‘',
    descBn: 'হামযাতুল ক্বাত‘ শুরুতে এবং শব্দের মাঝে—উভয় অবস্থাতেই স্পষ্টভাবে উচ্চারণ করতে হয়; এটি কখনো নীরব হয় না।',
    descEn: 'Always clearly pronounced whether at the beginning of a sentence or connected in the middle of recitation.',
    surah: 2,
    ayah: 6,
    surahNameBn: 'আল-বাকারা',
    surahNameEn: 'Al-Baqarah',
    arabicText: 'إِنَّ ٱلَّذِينَ كَفَرُوا۟ سَوَآءٌ عَلَيْهِمْ ءَأَنذَرْتَهُمْ أَمْ لَمْ تُنذِرْهُمْ لَا يُؤْمِنُونَ',
    highlightTargets: ['ءَ', 'إِ', 'أَ'],
  }),
  makeRule({
    id: 'idgham_mutajanisayn',
    category: 'other',
    color: '#15803d',
    darkColor: '#4ade80',
    tintLight: '#e7f5ec',
    tintDark: 'rgba(21,128,61,0.14)',
    titleBn: 'ইদগাম মুতাজানিসাইন',
    titleEn: 'Idgham Mutajanisayn',
    descBn: 'একই মাখরাজ কিন্তু ভিন্ন সিফাতবিশিষ্ট দুটি হরফ পাশাপাশি এলে প্রথমটি দ্বিতীয়টির সাথে মিলিয়ে পড়তে হয় (যেমন: د এরপর ت)।',
    descEn: 'Merging two letters that share the same articulation point (makhraj) but differ in characteristics, such as د followed by ت.',
    surah: 2,
    ayah: 256,
    surahNameBn: 'আল-বাকারা',
    surahNameEn: 'Al-Baqarah',
    arabicText:
      'لَآ إِكْرَاهَ فِى ٱلدِّينِ ۖ قَد تَّبَيَّنَ ٱلرُّشْدُ مِنَ ٱلْغَىِّ ۚ فَمَن يَكْفُرْ بِٱلطَّٰغُوتِ وَيُؤْمِنۢ بِٱللَّهِ فَقَدِ ٱسْتَمْسَكَ بِٱلْعُرْوَةِ ٱلْوُثْقَىٰ لَا ٱنفِصَامَ لَهَا ۗ وَٱللَّهُ سَمِيعٌ عَلِيمٌ',
    highlightTargets: ['د تَّ'],
  }),
  makeRule({
    id: 'idgham_mutaqaribayn',
    category: 'other',
    color: '#65a30d',
    darkColor: '#a3e635',
    tintLight: '#f0f7e6',
    tintDark: 'rgba(101,163,13,0.14)',
    titleBn: 'ইদগাম মুতাক্বারিবাইন',
    titleEn: 'Idgham Mutaqaribayn',
    descBn: 'কাছাকাছি মাখরাজবিশিষ্ট দুটি হরফ পাশাপাশি এলে (যেমন: ق এরপর ك বা ل এরপর ر) প্রথমটি দ্বিতীয়টির সাথে একীভূত করে পড়তে হয়।',
    descEn: 'Merging two letters with closely adjacent articulation points (such as ق into ك in Surah Al-Mursalat 77:20).',
    surah: 77,
    ayah: 20,
    surahNameBn: 'আল-মুরসালাত',
    surahNameEn: 'Al-Mursalat',
    arabicText: 'أَلَمْ نَخْلُقكُّم مِّن مَّآءٍۢ مَّهِينٍۢ',
    highlightTargets: ['قكُّ'],
  }),
];
