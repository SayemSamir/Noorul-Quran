// Auto-generated clean studio reciter audio lookup for Holy Quran & Hisnul Muslim Duas.
// Do not edit HISN_RECITER_MAP manually; run: node scripts/generate-reciter-map.mjs

export interface DuaReciterOption {
  id: string;
  edition: string;
  bitrate: 64 | 128;
  nameBn: string;
  nameEn: string;
  styleBn: string;
  styleEn: string;
}

export interface ReciterAudioMatch {
  audioUrl: string;
  audioUrls: string[];
  reciterId: string;
  reciterNameBn: string;
  reciterNameEn: string;
  type: 'quran' | 'hisn';
}

export const STORAGE_DUA_RECITER = 'noorul_dua_reciter_v1';
export const DEFAULT_DUA_RECITER_ID = 'alafasy';

// Verified HTTP 200 audio/mpeg reciters on cdn.islamic.network
export const DUA_RECITERS: DuaReciterOption[] = [
  {
    id: 'alafasy',
    edition: 'ar.alafasy',
    bitrate: 128,
    nameBn: 'মিশারী রশিদ আল-আফাসী',
    nameEn: 'Mishary Rashid Alafasy',
    styleBn: 'হৃদয়ছোঁয়া ও সুমধুর',
    styleEn: 'Melodious & Clear',
  },
  {
    id: 'mahermuaiqly',
    edition: 'ar.mahermuaiqly',
    bitrate: 128,
    nameBn: 'মাহের আল-মুআইকলী',
    nameEn: 'Maher Al-Muaiqly',
    styleBn: 'হারাম শরীফ, শান্ত কণ্ঠ',
    styleEn: 'Haram Makkah, Serene',
  },
  {
    id: 'husary',
    edition: 'ar.husary',
    bitrate: 128,
    nameBn: 'মাহমুদ খলীল আল-হুসারী',
    nameEn: 'Mahmoud Khalil Al-Husary',
    styleBn: 'স্পষ্ট তাজবীদ',
    styleEn: 'Crisp Tajweed',
  },
  {
    id: 'minshawi',
    edition: 'ar.minshawi',
    bitrate: 128,
    nameBn: 'মুহাম্মদ সিদ্দিক আল-মিনশাওয়ী',
    nameEn: 'Muhammad Siddiq Al-Minshawi',
    styleBn: 'আবেগঘন মুরাত্তাল',
    styleEn: 'Soulful Murattal',
  },
  {
    id: 'shaatree',
    edition: 'ar.shaatree',
    bitrate: 128,
    nameBn: 'আবু বকর আশ-শাতরী',
    nameEn: 'Abu Bakr Ash-Shatri',
    styleBn: 'মাধুর্যময় তিলাওয়াত',
    styleEn: 'Warm & Expressive',
  },
  {
    id: 'sudais',
    edition: 'ar.abdurrahmaansudais',
    bitrate: 64,
    nameBn: 'আব্দুর রহমান আস-সুদাইস',
    nameEn: 'Abdur Rahman As-Sudais',
    styleBn: 'কাবা শরীফ ইমাম',
    styleEn: 'Imam of Masjid al-Haram',
  },
  {
    id: 'abdulbasit',
    edition: 'ar.abdulbasitmurattal',
    bitrate: 64,
    nameBn: 'আব্দুল বাসিত আব্দুস সামাদ',
    nameEn: 'Abdul Basit Abdus Samad',
    styleBn: 'ক্লাসিক্যাল মুরাত্তাল',
    styleEn: 'Classic Murattal',
  },
];

// Standard 114-surah ayah counts (sum = 6236)
const SURAH_AYAH_COUNTS: number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6,
];

const SURAH_OFFSETS: number[] = (() => {
  const offsets: number[] = [];
  let acc = 0;
  for (const count of SURAH_AYAH_COUNTS) {
    offsets.push(acc);
    acc += count;
  }
  return offsets;
})();

export function getDuaReciter(id?: string): DuaReciterOption {
  const target = id || getSelectedDuaReciterId();
  return DUA_RECITERS.find((r) => r.id === target) || DUA_RECITERS[0];
}

export function getSelectedDuaReciterId(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_DUA_RECITER);
      if (saved && DUA_RECITERS.some((r) => r.id === saved)) {
        return saved;
      }
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
  return DEFAULT_DUA_RECITER_ID;
}

export function setSelectedDuaReciterId(id: string): void {
  if (!DUA_RECITERS.some((r) => r.id === id)) return;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_DUA_RECITER, id);
    }
  } catch {
    // ignore
  }
}

export function normalizeArabic(s: string): string {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[()[\]﴿﴾«»"'،.:;!?؟؛\-–—*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function toAsciiDigits(s: string): string {
  return s.replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch);
}

function buildQuranAyahUrl(globalAyah: number, reciter: DuaReciterOption): string {
  return `https://cdn.islamic.network/quran/audio/${reciter.bitrate}/${reciter.edition}/${globalAyah}.mp3`;
}

export function parseQuranGlobalAyahs(reference?: string): number[] {
  if (!reference) return [];
  if (!/সূরা|surah|al-quran|quran|কুরআন/i.test(reference)) return [];
  // Normalize Bangla numerals and visarga separator (e.g. "৩ঃ১৭৩" -> "3:173")
  const normRef = toAsciiDigits(reference).replace(/ঃ/g, ':');
  const results: number[] = [];
  const seen = new Set<number>();
  const re = /(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(normRef)) !== null) {
    const surah = Number(m[1]);
    const startAyah = Number(m[2]);
    const endAyah = m[3] ? Number(m[3]) : startAyah;
    if (surah < 1 || surah > 114) continue;
    const maxAyah = SURAH_AYAH_COUNTS[surah - 1];
    if (startAyah < 1 || startAyah > maxAyah) continue;
    const clampedEnd = Math.min(maxAyah, Math.max(startAyah, endAyah));
    for (let a = startAyah; a <= clampedEnd && results.length < 12; a++) {
      const g = SURAH_OFFSETS[surah - 1] + a;
      if (!seen.has(g)) {
        seen.add(g);
        results.push(g);
      }
    }
  }
  return results;
}

// Curated Quranic Dua Arabic text fallbacks (works even when reference is absent)
const QURAN_TEXT_FALLBACKS: Array<[string, number[]]> = [
  ['الله لا اله الا هو الحي القيوم', [262]], // 2:255 Ayat al-Kursi
  ['قل هو الله احد', [6222, 6223, 6224, 6225]], // 112:1-4 Al-Ikhlas
  ['قل اعوذ برب الفلق', [6226, 6227, 6228, 6229, 6230]], // 113:1-5 Al-Falaq
  ['قل اعوذ برب الناس', [6231, 6232, 6233, 6234, 6235, 6236]], // 114:1-6 An-Nas
  ['امن الرسول بما انزل اليه', [292, 293]], // 2:285-286
  ['لا يكلف الله نفسا الا وسعها', [293]], // 2:286
  ['ربنا اتنا في الدنيا حسنه', [208]], // 2:201
  ['ربنا تقبل منا انك انت السميع', [134]], // 2:127
  ['ربنا افرغ علينا صبرا وثبت اقدامنا', [257]], // 2:250
  ['ربنا لا تزغ قلوبنا بعد اذ هديتنا', [301]], // 3:8
  ['ربنا ظلمنا انفسنا وان لم تغفر لنا', [977]], // 7:23
  ['رب اجعلني مقيم الصلاه', [1790]], // 14:40
  ['ربنا اغفر لي ولوالدي وللمومنين', [1791]], // 14:41
  ['رب ارحمهما كما ربياني صغيرا', [2053]], // 17:24
  ['رب زدني علما', [2462]], // 20:114
  ['لا اله الا انت سبحانك اني كنت من الظالمين', [2570]], // 21:87
  ['رب اني مسني الضر وانت ارحم الراحمين', [2566]], // 21:83
  ['رب لا تذرني فردا وانت خير الوارثين', [2572]], // 21:89
  ['ربنا هب لنا من ازواجنا وذرياتنا', [2929]], // 25:74
  ['ربنا لا تجعلنا فتنه للذين كفروا', [5155]], // 60:5
  ['رب اشرح لي صدري ويسر لي امري', [2373, 2374, 2375, 2376]], // 20:25-28
  ['ربنا اتنا من لدنك رحمه', [2150]], // 18:10
  ['حسبنا الله ونعم الوكيل', [466]], // 3:173
];

// [normalizedArabic (up to 160 chars), verified HTTPS Hisnul Muslim MP3 URL]
const HISN_RECITER_MAP: Array<[string, string]> = [
  [
    "اعوذ بالله من الشيطان الرجيم الله لا اله الا هو الحي القيوم لا تاخذه سنه ولا نوم له ما في السموات وما في الارض من ذا الذي يشفع عنده الا باذنه يعلم ما بين ايديهم",
    "https://www.hisnmuslim.com/audio/ar/75.mp3"
  ],
  [
    "بسم الله الرحمن الرحيم قل هو الله احد الله الصمد لم يلد ولم يولد ولم يكن له كفوا احد بسم الله الرحمن الرحيم قل اعوذ برب الفلق من شر ما خلق ومن شر غاسق اذا وقب و",
    "https://www.hisnmuslim.com/audio/ar/76.mp3"
  ],
  [
    "اصبحنا واصبح الملك لله والحمد لله لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير رب اسالك خير ما في هذا اليوم وخير ما بعده واعوذ بك من ش",
    "https://www.hisnmuslim.com/audio/ar/77.mp3"
  ],
  [
    "اللهم بك اصبحنا وبك امسينا وبك نحيا وبك نموت واليك النشور واذا امسي قال اللهم بك امسينا وبك اصبحنا وبك نحيا وبك نموت واليك المصير",
    "https://www.hisnmuslim.com/audio/ar/78.mp3"
  ],
  [
    "اللهم انت ربي لا اله الا انت خلقتني وانا عبدك وانا علي عهدك ووعدك ما استطعت اعوذ بك من شر ما صنعت ابوء لك بنعمتك علي وابوء بذنبي فاغفر لي فانه لا يغفر الذنوب ال",
    "https://www.hisnmuslim.com/audio/ar/79.mp3"
  ],
  [
    "اللهم اني اصبحت اشهدك واشهد حمله عرشك وملائكتك وجميع خلقك انك انت الله لا اله الا انت وحدك لا شريك لك وان محمدا عبدك ورسولك اربع مرات واذا امسي قال اللهم اني ام",
    "https://www.hisnmuslim.com/audio/ar/80.mp3"
  ],
  [
    "اللهم ما اصبح بي من نعمه او باحد من خلقك فمنك وحدك لا شريك لك فلك الحمد ولك الشكر واذا امسي قال اللهم ما امسي بي",
    "https://www.hisnmuslim.com/audio/ar/81.mp3"
  ],
  [
    "اللهم عافني في بدني اللهم عافني في سمعي اللهم عافني في بصري لا اله الا انت اللهم اني اعوذ بك من الكفر والفقر واعوذ بك من عذاب القبر لا اله الا انت ثلاث مرات",
    "https://www.hisnmuslim.com/audio/ar/82.mp3"
  ],
  [
    "حسبي الله لا اله الا هو عليه توكلت وهو رب العرش العظيم سبع مرات",
    "https://www.hisnmuslim.com/audio/ar/83.mp3"
  ],
  [
    "اللهم اني اسالك العفو والعافيه في الدنيا والاخره اللهم اني اسالك العفو والعافيه في ديني ودنياي واهلي ومالي اللهم استر عوراتي وامن روعاتي اللهم احفظني من بين يدي",
    "https://www.hisnmuslim.com/audio/ar/84.mp3"
  ],
  [
    "اللهم عالم الغيب والشهاده فاطر السموات والارض رب كل شيء ومليكه اشهد ان لا اله الا انت اعوذ بك من شر نفسي ومن شر الشيطان وشركه وان اقترف علي نفسي سوءا او اجره ال",
    "https://www.hisnmuslim.com/audio/ar/85.mp3"
  ],
  [
    "بسم الله الذي لا يضر مع اسمه شيء في الارض ولا في السماء وهو السميع العليم ثلاث مرات",
    "https://www.hisnmuslim.com/audio/ar/86.mp3"
  ],
  [
    "رضيت بالله ربا وبالاسلام دينا وبمحمد صلي الله عليه وسلم نبيا ثلاث مرات",
    "https://www.hisnmuslim.com/audio/ar/87.mp3"
  ],
  [
    "يا حي يا قيوم برحمتك استغيث اصلح لي شاني كله ولا تكلني الي نفسي طرفه عين",
    "https://www.hisnmuslim.com/audio/ar/88.mp3"
  ],
  [
    "اصبحنا واصبح الملك لله رب العالمين اللهـم اني اسالك خير هذا اليوم فتحه ونصره ونوره وبركته وهداه واعوذ بك من شر ما فيه وشر ما بعده واذا امسي قال امسينا وامسي الم",
    "https://www.hisnmuslim.com/audio/ar/89.mp3"
  ],
  [
    "اصبحنا علي فطره الاسلام وعلي كلمه الاخلاص وعلي دين نبينا محمد صلي الله عليه وسلم وعلي مله ابينا ابراهيم حنيفا مسلما وما كان من المشركين واذا امسي قال امسينا علي",
    "https://www.hisnmuslim.com/audio/ar/90.mp3"
  ],
  [
    "سبحان الله وبحمده مائه مره",
    "https://www.hisnmuslim.com/audio/ar/91.mp3"
  ],
  [
    "لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير عشر مرات او مره واحده عند الكسل",
    "https://www.hisnmuslim.com/audio/ar/92.mp3"
  ],
  [
    "لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير مائه مره اذا اصبح",
    "https://www.hisnmuslim.com/audio/ar/93.mp3"
  ],
  [
    "سبحان الله وبحمده عدد خلقه ورضا نفسه وزنه عرشه ومداد كلماته ثلاث مرات اذا اصبح",
    "https://www.hisnmuslim.com/audio/ar/94.mp3"
  ],
  [
    "اللهم اني اسالك علما نافعا ورزقا طيبا وعملا متقبلا اذا اصبح",
    "https://www.hisnmuslim.com/audio/ar/95.mp3"
  ],
  [
    "استغفر الله واتوب اليه مائه مره في اليوم",
    "https://www.hisnmuslim.com/audio/ar/96.mp3"
  ],
  [
    "اعوذ بكلمات الله التامات من شر ما خلق ثلاث مرات اذا امسي",
    "https://www.hisnmuslim.com/audio/ar/97.mp3"
  ],
  [
    "اللهم صل وسلم علي نبينا محمد عشر مرات",
    "https://www.hisnmuslim.com/audio/ar/98.mp3"
  ],
  [
    "يجمع كفيه ثم ينفث فيهما فيقرا فيهما بسم الله الرحمن الرحيم قل هو الله احد الله الصمد لم يلد ولم يولد ولم يكن له كفوا احد بسم الله الرحمن الرحيم قل اعوذ برب الفل",
    "https://www.hisnmuslim.com/audio/ar/99.mp3"
  ],
  [
    "الله لا اله الا هو الحي القيوم لا تاخذه سنه ولا نوم له ما في السموات وما في الارض من ذا الذي يشفع عنـــــــــــده الا باذنه يعلم ما بين ايديهم وما خلفهم ولا يحي",
    "https://www.hisnmuslim.com/audio/ar/100.mp3"
  ],
  [
    "امن الرسول بما انزل اليه من ربه والمؤمنون كل امن بالله وملائكته وكتبه ورسله لا نفرق بين احد من رسله وقالوا سمعنا واطعنا غفرانك ربنا واليك المصير لا يكلف الله نف",
    "https://www.hisnmuslim.com/audio/ar/101.mp3"
  ],
  [
    "باسمك ربي وضعت جنبي وبك ارفعه فان امسكت نفسي فارحمها وان ارسلتها فاحفظها بما تحفظ به عبادك الصالحين",
    "https://www.hisnmuslim.com/audio/ar/102.mp3"
  ],
  [
    "اللهم انك خلقت نفسي وانت توفاها لك مماتها ومحياها ان احييتها فاحفظها وان امتها فاغفر لها اللهم اني اسالك العافيه",
    "https://www.hisnmuslim.com/audio/ar/103.mp3"
  ],
  [
    "اللهم قني عذابك يوم تبعث عبادك",
    "https://www.hisnmuslim.com/audio/ar/104.mp3"
  ],
  [
    "باسمك اللهم اموت واحيا",
    "https://www.hisnmuslim.com/audio/ar/105.mp3"
  ],
  [
    "سبحان الله ثلاثا وثلاثين والحمد لله ثلاثا وثلاثين والله اكبر اربعا وثلاثين",
    "https://www.hisnmuslim.com/audio/ar/106.mp3"
  ],
  [
    "اللهم رب السموات السبع ورب الارض ورب العرش العظيم ربنا ورب كل شيء فالق الحب والنوي ومنزل التوراه والانجيل والفرقان اعوذ بك من شر كل شيء انت اخذ بناصيته اللهم ان",
    "https://www.hisnmuslim.com/audio/ar/107.mp3"
  ],
  [
    "الحمد لله الذي اطعمنا وسقانا وكفانا واوانا فكم ممن لا كافي له ولا مؤوي",
    "https://www.hisnmuslim.com/audio/ar/108.mp3"
  ],
  [
    "يقرا الم تنزيل السجده وتبارك الذي بيده الملك",
    "https://www.hisnmuslim.com/audio/ar/110.mp3"
  ],
  [
    "اللهم اسلمت نفسي اليك وفوضت امري اليك ووجهت وجهي اليك والجات ظهري اليك رغبه ورهبه اليك لا ملجا ولا منجا منك الا اليك امنت بكتابك الذي انزلت وبنبيك الذي ارسلت",
    "https://www.hisnmuslim.com/audio/ar/111.mp3"
  ],
  [
    "الحمد لله الذي احيانا بعد ما اماتنا واليه النشور",
    "https://www.hisnmuslim.com/audio/ar/1.mp3"
  ],
  [
    "لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير سبحان الله والحمد لله ولا اله الا الله والله اكبر ولا حول ولا قوه الا بالله العلي العظيم ",
    "https://www.hisnmuslim.com/audio/ar/2.mp3"
  ],
  [
    "الحمد لله الذي عافاني في جسدي ورد علي روحي واذن لي بذكره",
    "https://www.hisnmuslim.com/audio/ar/3.mp3"
  ],
  [
    "ان في خلق السموات والارض واختلاف الليل والنهار لايات لاولي الالباب الذين يذكرون الله قياما وقعودا وعلي جنوبهم ويتفكرون في خلق السموات والارض ربنا ما خلقت هذا با",
    "https://www.hisnmuslim.com/audio/ar/4.mp3"
  ],
  [
    "بسم الله اللهم اني اعوذ بك من الخبث والخبائث",
    "https://www.hisnmuslim.com/audio/ar/10.mp3"
  ],
  [
    "بسم الله",
    "https://www.hisnmuslim.com/audio/ar/12.mp3"
  ],
  [
    "اشهد ان لا اله الا الله وحده لا شريك له واشهد ان محمدا عبده ورسوله",
    "https://www.hisnmuslim.com/audio/ar/13.mp3"
  ],
  [
    "اللهم اجعلني من التوابين واجعلني من المتطهرين",
    "https://www.hisnmuslim.com/audio/ar/14.mp3"
  ],
  [
    "سبحانك اللهم وبحمدك اشهد ان لا اله الا انت استغفرك واتوب اليك",
    "https://www.hisnmuslim.com/audio/ar/15.mp3"
  ],
  [
    "بسم الله توكلت علي الله ولا حول ولا قوه الا بالله",
    "https://www.hisnmuslim.com/audio/ar/16.mp3"
  ],
  [
    "اللهم اني اعوذ بك ان اضل او اضل او ازل او ازل او اظلم او اظلم او اجهل او يجهل علي",
    "https://www.hisnmuslim.com/audio/ar/17.mp3"
  ],
  [
    "بسم الله ولجنا وبسم الله خرجنا وعلي الله ربنا توكلنا ثم ليسلم علي اهله",
    "https://www.hisnmuslim.com/audio/ar/18.mp3"
  ],
  [
    "اللهم اجعل في قلبي نورا وفي لساني نورا وفي سمعي نورا وفي بصري نورا ومن فوقي نورا ومن تحتي نورا وعن يميني نورا وعن شمالي نورا ومن امامي نورا ومن خلفي نورا واجعل ",
    "https://www.hisnmuslim.com/audio/ar/19.mp3"
  ],
  [
    "يبدا برجله اليمني ويقول اعوذ بالله العظيم وبوجهه الكريم وسلطانه القديم من الشيطان الرجيم بسم الله والصلاه والسلام علي رسول الله اللهم افتح لي ابواب رحمتك",
    "https://www.hisnmuslim.com/audio/ar/20.mp3"
  ],
  [
    "يبدا برجله اليسري ويقول بسم الله والصلاه والسلام علي رسول الله اللهم اني اسالك من فضلك اللهم اعصمني من الشيطان الرجيم",
    "https://www.hisnmuslim.com/audio/ar/21.mp3"
  ],
  [
    "يقول مثل ما يقول المؤذن الا في حي علي الصلاه وحي علي الفلاح فيقول لا حول ولا قوه الا بالله",
    "https://www.hisnmuslim.com/audio/ar/22.mp3"
  ],
  [
    "يقول وانا اشهد ان لا اله الا الله وحده لا شريك له وان محمدا عبده ورسوله رضيت بالله ربا وبمحمد رسولا وبالاسلام دينا يقول ذلك عقب تشهد المؤذن",
    "https://www.hisnmuslim.com/audio/ar/23.mp3"
  ],
  [
    "يصلي علي النبي صلي الله عليه وسلم بعد فراغه من اجابه المؤذن",
    "https://www.hisnmuslim.com/audio/ar/24.mp3"
  ],
  [
    "يقول اللهم رب هذه الدعوه التامه والصلاه القائمه ات محمدا الوسيله والفضيله وابعثه مقاما محمودا الذي وعدته انك لا تخلف الميعاد",
    "https://www.hisnmuslim.com/audio/ar/25.mp3"
  ],
  [
    "يدعو لنفسه بين الاذان والاقامه فان الدعاء حينئذ لا يرد",
    "https://www.hisnmuslim.com/audio/ar/26.mp3"
  ],
  [
    "الحمد لله الذي كساني هذا الثوب ورزقنيه من غير حول مني ولا قوه",
    "https://www.hisnmuslim.com/audio/ar/5.mp3"
  ],
  [
    "اللهم لك الحمد انت كسوتنيه اسالك من خيره وخير ما صنع له واعوذ بك من شره وشر ما صنع له",
    "https://www.hisnmuslim.com/audio/ar/6.mp3"
  ],
  [
    "تبلي ويخلف الله تعالي",
    "https://www.hisnmuslim.com/audio/ar/7.mp3"
  ],
  [
    "البس جديدا وعش حميدا ومت شهيدا",
    "https://www.hisnmuslim.com/audio/ar/8.mp3"
  ],
  [
    "اللهم باعد بيني وبين خطاياي كما باعدت بين المشرق والمغرب اللهم نقني من خطاياي كما ينقي الثوب الابيض من الدنس اللهم اغسلني من خطاياي بالثلج والماء والبرد",
    "https://www.hisnmuslim.com/audio/ar/27.mp3"
  ],
  [
    "سبحانك اللهم وبحمدك وتبارك اسمك وتعالي جدك ولا اله غيرك",
    "https://www.hisnmuslim.com/audio/ar/28.mp3"
  ],
  [
    "وجهت وجهي للذي فطر السموات والارض حنيفا وما انا من المشركين ان صلاتي ونسكي ومحياي ومماتي لله رب العالمين لا شريك له وبذلك امرت وانا من المسلمين اللهم انت الملك ",
    "https://www.hisnmuslim.com/audio/ar/29.mp3"
  ],
  [
    "اللهم رب جبرائيل وميكائيل واسرافيل فاطر السموات والارض عالم الغيب والشهاده انت تحكم بين عبادك فيما كانوا فيه يختلفون اهدني لما اختلف فيه من الحق باذنك انك تهدي ",
    "https://www.hisnmuslim.com/audio/ar/30.mp3"
  ],
  [
    "الله اكبر كبيرا الله اكبر كبيرا الله اكبر كبيرا والحمد لله كثيرا والحمد لله كثيرا والحمد لله كثيرا وسبحان الله بكره واصيلا ثلاثا اعوذ بالله من الشيطان من نفخه و",
    "https://www.hisnmuslim.com/audio/ar/31.mp3"
  ],
  [
    "اللهم لك الحمد انت نور السموات والارض ومن فيهن ولك الحمد انت قيم السموات والارض ومن فيهن ولك الحمد انت رب السموات والارض ومن فيهن ولك الحمد لك ملك السموات والار",
    "https://www.hisnmuslim.com/audio/ar/32.mp3"
  ],
  [
    "سبحان ربي العظيم ثلاث مرات",
    "https://www.hisnmuslim.com/audio/ar/33.mp3"
  ],
  [
    "سبحانك اللهم ربنا وبحمدك اللهم اغفر لي",
    "https://www.hisnmuslim.com/audio/ar/34.mp3"
  ],
  [
    "سبوح قدوس رب الملائكه والروح",
    "https://www.hisnmuslim.com/audio/ar/35.mp3"
  ],
  [
    "اللهم لك ركعت وبك امنت ولك اسلمت خشع لك سمعي وبصري ومخي وعــــظمي وعصبي وما استقلت به قدمي",
    "https://www.hisnmuslim.com/audio/ar/36.mp3"
  ],
  [
    "سبحان ذي الجبروت والملكوت والكبرياء والعظمه",
    "https://www.hisnmuslim.com/audio/ar/37.mp3"
  ],
  [
    "سمع الله لمن حمده",
    "https://www.hisnmuslim.com/audio/ar/38.mp3"
  ],
  [
    "ربنا ولك الحمد حمدا كثيرا طيبا مباركا فيه",
    "https://www.hisnmuslim.com/audio/ar/39.mp3"
  ],
  [
    "ملء السموات وملء الارض وما بينهما وملء ما شئت من شيء بعد اهل الثناء والمجد احق ما قال العبد وكلنا لك عبد اللهم لا مانع لما اعطيت ولا معطي لما منعت ولا ينفع ذا ا",
    "https://www.hisnmuslim.com/audio/ar/40.mp3"
  ],
  [
    "سبحان ربي الاعلي ثلاث مرات",
    "https://www.hisnmuslim.com/audio/ar/41.mp3"
  ],
  [
    "اللهم لك سجدت وبك امنت ولك اسلمت سجد وجهي للذي خلقه وصوره وشق سمعه وبصره تبارك الله احسن الخالقين",
    "https://www.hisnmuslim.com/audio/ar/44.mp3"
  ],
  [
    "اللهم اغفر لي ذنبي كله دقه وجله واوله واخره وعلانيته وسره",
    "https://www.hisnmuslim.com/audio/ar/46.mp3"
  ],
  [
    "اللهم اني اعوذ برضاك من سخطك وبمعافاتك من عقوبتك واعوذ بك منك لا احصي ثناء عليك انت كما اثنيت علي نفسك",
    "https://www.hisnmuslim.com/audio/ar/47.mp3"
  ],
  [
    "رب اغفر لي رب اغفر لي",
    "https://www.hisnmuslim.com/audio/ar/48.mp3"
  ],
  [
    "اللهم اغفر لي وارحمني واهدني واجبرني وعافني وارزقني وارفعني",
    "https://www.hisnmuslim.com/audio/ar/49.mp3"
  ],
  [
    "سجد وجهي للذي خلقه وشق سمعه وبصره بحوله وقوته فتبارك الله احسن الخالقين",
    "https://www.hisnmuslim.com/audio/ar/50.mp3"
  ],
  [
    "اللهم اكتب لي بها عندك اجرا وضع عني بها وزرا واجعلها لي عندك ذخرا وتقبلها مني كما تقبلتها من عبدك داود",
    "https://www.hisnmuslim.com/audio/ar/51.mp3"
  ],
  [
    "التحيات لله والصلوات والطيبات السلام عليك ايها النبي ورحمه الله وبركاته السلام علينا وعلي عباد الله الصالحين اشهد ان لا اله الا الله واشهد ان محمدا عبده ورسوله",
    "https://www.hisnmuslim.com/audio/ar/52.mp3"
  ],
  [
    "اللهم صل علي محمد وعلي ال محمد كما صليت علي ابراهيم وعلي ال ابراهيم انك حميد مجيد اللهم بارك علي محمد وعلي ال محمد كما باركت علي ابراهيم وعلي ال ابراهيم انك حمي",
    "https://www.hisnmuslim.com/audio/ar/53.mp3"
  ],
  [
    "اللهم صل علي محمد وعلي ازواجه وذريته كما صليت علي ال ابراهيم وبارك علي محمد وعلي ازواجه وذريته كما باركت علي ال ابراهيم انك حميد مجيد",
    "https://www.hisnmuslim.com/audio/ar/54.mp3"
  ],
  [
    "اللهــم اني اعوذ بك من عذاب القبر ومن عذاب جهنم ومن فتنه المحيا والممات ومن شر فتنه المسيح الدجال",
    "https://www.hisnmuslim.com/audio/ar/55.mp3"
  ],
  [
    "اللهم اني اعوذ بك من عذاب القبر واعوذ بك من فتنه المسيح الدجال واعوذ بك من فتنه المحيا والممات اللهم اني اعوذ بك من الماثم والمغرم",
    "https://www.hisnmuslim.com/audio/ar/56.mp3"
  ],
  [
    "اللهم اني ظلمت نفسي ظلما كثيرا ولا يغفر الذنوب الا انت فاغفر لي مغفره من عندك وارحمني انك انت الغفور الرحيم",
    "https://www.hisnmuslim.com/audio/ar/57.mp3"
  ],
  [
    "اللهم اغفر لي ما قدمت وما اخرت وما اسررت وما اعلنت وما اسرفت وما انت اعلم به مني انت المقدم وانت المؤخر لا اله الا انت",
    "https://www.hisnmuslim.com/audio/ar/58.mp3"
  ],
  [
    "اللهم اعني علي ذكرك وشكرك وحسن عبادتك",
    "https://www.hisnmuslim.com/audio/ar/59.mp3"
  ],
  [
    "اللهم اني اعوذ بك من البخل واعوذ بك من الجبن واعوذ بك من ان ارد الي ارذل العمر واعوذ بك من فتنه الدنيا وعذاب القبر",
    "https://www.hisnmuslim.com/audio/ar/60.mp3"
  ],
  [
    "اللهم اني اسالك الجنه واعوذ بك من النار",
    "https://www.hisnmuslim.com/audio/ar/61.mp3"
  ],
  [
    "اللهم بعلمك الغيب وقدرتك علي الخلق احيني ما علمت الحياه خيرا لي وتوفني اذا علمت الوفاه خيرا لي اللهم اني اسالك خشيتك في الغيب والشهاده واسالك كلمه الحق في الرضا",
    "https://www.hisnmuslim.com/audio/ar/62.mp3"
  ],
  [
    "اللهم اني اسالك يا الله بانك الواحد الاحد الصمد الذي لم يلد ولم يولد ولم يكن له كفوا احد ان تغفر لي ذنوبي انك انت الغفور الرحيم",
    "https://www.hisnmuslim.com/audio/ar/63.mp3"
  ],
  [
    "اللهم اني اسالك بان لك الحمد لا اله الا انت وحدك لا شريك لك المنان يا بديع السموات والارض يا ذا الجلال والاكرام يا حي يا قيوم اني اسالك الجنه واعوذ بك من النار",
    "https://www.hisnmuslim.com/audio/ar/64.mp3"
  ],
  [
    "اللهم اني اسالك باني اشهد انك انت الله لا اله الا انت الاحد الصمد الذي لم يلد ولم يولد ولم يكن له كفوا احد",
    "https://www.hisnmuslim.com/audio/ar/65.mp3"
  ],
  [
    "استغفر الله ثلاثا اللهم انت السلام ومنك السلام تباركت يا ذا الجلال والاكرام",
    "https://www.hisnmuslim.com/audio/ar/66.mp3"
  ],
  [
    "لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير ثلاثا اللهم لا مانع لما اعطيت ولا معطي لما منعت ولا ينفع ذا الجد منك الجد",
    "https://www.hisnmuslim.com/audio/ar/67.mp3"
  ],
  [
    "لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير لا حول ولا قوه الا بالله لا اله الا الله ولا نعبد الا اياه, له النعمه وله الفضل وله الثنا",
    "https://www.hisnmuslim.com/audio/ar/68.mp3"
  ],
  [
    "سبحان الله والحمد لله والله اكبر ثلاثا وثلاثين لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير",
    "https://www.hisnmuslim.com/audio/ar/69.mp3"
  ],
  [
    "الله لا اله الا هو الحي القيوم لا تاخذه سنه ولا نوم له ما في السموات وما في الارض من ذا الذي يشفع عنده الا باذنه يعلم ما بين ايديهم وما خلفهم ولا يحيطون بشيء من",
    "https://www.hisnmuslim.com/audio/ar/71.mp3"
  ],
  [
    "لا اله الا الله وحده لا شريك له له الملك وله الحمد يحيي ويميت وهو علي كل شيء قدير عشر مرات بعد صلاه المغرب والصبح",
    "https://www.hisnmuslim.com/audio/ar/72.mp3"
  ],
  [
    "اللهم اني اسالك علما نافعا ورزقا طيبا وعملا متقبلا بعد السلام من صلاه الفجر",
    "https://www.hisnmuslim.com/audio/ar/73.mp3"
  ],
  [
    "قال جابر بن عبد الله رضي الله عنهما كان رسول الله صلي الله عليه وسلم يعلمنا الاستخاره في الامور كلها كما يعلمنا السوره من القران يقول اذا هم احدكم بالامر فليركع",
    "https://www.hisnmuslim.com/audio/ar/74.mp3"
  ],
  [
    "لا اله الا الله الواحد القهار رب السموات والارض وما بينهما العزيز الغفار",
    "https://www.hisnmuslim.com/audio/ar/112.mp3"
  ],
  [
    "اعوذ بكلمات الله التامات من غضبه وعقابه وشر عباده ومن همزات الشياطين وان يحضرون",
    "https://www.hisnmuslim.com/audio/ar/113.mp3"
  ],
  [
    "ينفث عن يساره ثلاثا يستعيذ بالله من الشيطان ومن شر ما راي ثلاث مرات لا يحدث بها احدا يــتحول عن جنبه الذي كان عليه",
    "https://www.hisnmuslim.com/audio/ar/114.mp3"
  ],
  [
    "ويقوم يصلي ان اراد ذلك",
    "https://www.hisnmuslim.com/audio/ar/115.mp3"
  ],
  [
    "اللهم اهدني فيمن هديت وعافني فيمن عافيت وتولني فيمن توليت وبارك لي فيما اعطيت وقني شر ما قضيت فانك تقضي ولا يقضي عليك انه لا يذل من واليت ولا يعز من عاديت تبارك",
    "https://www.hisnmuslim.com/audio/ar/116.mp3"
  ],
  [
    "اللهم اني اعوذ برضاك من سخطك وبمعافاتك من عقوبتك واعــــوذ بك منك لا احصي ثناء عليك انت كما اثنيت علي نفسك",
    "https://www.hisnmuslim.com/audio/ar/117.mp3"
  ],
  [
    "اللهم اياك نعبد ولك نصلي ونسجد واليك نسعي ونحفد نرجو رحمتك ونخشي عذابك ان عذابك بالكافرين ملحق اللهم انا نستعينك ونستغفرك ونثني عليك الخير ولا نكفرك ونؤمن بك ون",
    "https://www.hisnmuslim.com/audio/ar/118.mp3"
  ],
  [
    "سبحان الملك القدوس ثلاث مرات والثالثه يجهر بها ويمد بها صوته يقول رب الملائكه والروح",
    "https://www.hisnmuslim.com/audio/ar/119.mp3"
  ],
  [
    "اللهم اني عبدك ابن عبدك ابن امتك ناصيتي بيدك ماض في حكمك عدل في قضاؤك اسالك بكــــل اسم هو لك سميت به نفسك او انزلته في كتابك او علمته احدا من خلقك او استاثرت ب",
    "https://www.hisnmuslim.com/audio/ar/120.mp3"
  ],
  [
    "اللهم اني اعوذ بك من الهم والحزن والعجز والكسل والبخل والجبن وضلع الدين وغلبه الرجال",
    "https://www.hisnmuslim.com/audio/ar/121.mp3"
  ],
  [
    "لا اله الا الله العظيم الحليم لا اله الا الله رب العرش العظيم لا اله الا الله رب السموات ورب الارض ورب العرش الكريم",
    "https://www.hisnmuslim.com/audio/ar/122.mp3"
  ],
  [
    "اللهم رحمتك ارجو فلا تكلني الي نفسي طرفه عين واصلح لي شاني كله لا اله الا انت",
    "https://www.hisnmuslim.com/audio/ar/123.mp3"
  ],
  [
    "لا اله الا انت سبحانك اني كنت من الظالمين",
    "https://www.hisnmuslim.com/audio/ar/124.mp3"
  ],
  [
    "الله الله ربي لا اشرك به شيئا",
    "https://www.hisnmuslim.com/audio/ar/125.mp3"
  ],
  [
    "اللهم انا نجعلك في نحورهم ونعوذ بك من شرورهم",
    "https://www.hisnmuslim.com/audio/ar/126.mp3"
  ],
  [
    "اللهم انت عضدي وانت نصيري بك احول وبك اصول وبك اقاتل",
    "https://www.hisnmuslim.com/audio/ar/127.mp3"
  ],
  [
    "حسبنا الله ونعم الوكيل",
    "https://www.hisnmuslim.com/audio/ar/128.mp3"
  ],
  [
    "اللهم رب السموات السبع ورب العرش العظيم كن لي جارا من فلان بن فلان واحزابه من خلائقك ان يفرط علي احد منهم او يطغي عز جارك وجل ثناؤك ولا اله الا انت",
    "https://www.hisnmuslim.com/audio/ar/129.mp3"
  ],
  [
    "الله اكبر الله اعز من خلقه جميعا الله اعز مما اخاف واحذر اعوذ بالله الذي لا اله الا هو الممسك السموات السبع ان يقعن علي الارض الا باذنه من شر عبدك فلان وجنوده و",
    "https://www.hisnmuslim.com/audio/ar/130.mp3"
  ],
  [
    "اللهم منزل الكتاب سريع الحساب اهزم الاحزاب اللهم اهزمهم وزلزلهم",
    "https://www.hisnmuslim.com/audio/ar/131.mp3"
  ],
  [
    "اللهم اكفنيهم بما شئت",
    "https://www.hisnmuslim.com/audio/ar/132.mp3"
  ],
  [
    "يستعيذ بالله و ينتهي عما شك فيه",
    "https://www.hisnmuslim.com/audio/ar/133.mp3"
  ],
  [
    "يقول امنت بالله ورسله",
    "https://www.hisnmuslim.com/audio/ar/134.mp3"
  ],
  [
    "يقرا قوله تعالي هو الاول والاخر والظاهر والباطن وهو بكل شيء عليم",
    "https://www.hisnmuslim.com/audio/ar/135.mp3"
  ],
  [
    "اللهم اكفني بحلالك عن حرامك واغنني بفضلك عمن سواك",
    "https://www.hisnmuslim.com/audio/ar/136.mp3"
  ],
  [
    "اعوذ بالله من الشيطان الرجيم واتفل علي يسارك ثلاثا",
    "https://www.hisnmuslim.com/audio/ar/138.mp3"
  ],
  [
    "اللهم لا سهل الا ما جعلته سهلا وانت تجعل الحزن اذا شئت سهلا",
    "https://www.hisnmuslim.com/audio/ar/139.mp3"
  ],
  [
    "ما من عبد يذنب ذنبا فيحسن الطهور ثم يقوم فيصلي ركعتين ثم يستغفر الله الا غفر الله له",
    "https://www.hisnmuslim.com/audio/ar/140.mp3"
  ],
  [
    "الاستعاذه بالله منه",
    "https://www.hisnmuslim.com/audio/ar/141.mp3"
  ],
  [
    "الاذكار وقراءه القران",
    "https://www.hisnmuslim.com/audio/ar/143.mp3"
  ],
  [
    "قدر الله وما شاء فعل",
    "https://www.hisnmuslim.com/audio/ar/144.mp3"
  ],
  [
    "بارك الله لك في الموهوب لك وشكرت الواهب وبلغ اشده ورزقت بره ويرد عليه المهــــــنا فيقول بارك الله لك وبارك عليك وجزاك الله خيرا ورزقك الله مثله واجزل ثوابك",
    "https://www.hisnmuslim.com/audio/ar/145.mp3"
  ],
  [
    "كان رسول الله صلي الله عليه وسلم يعوذ الحسن والحسين رضي الله عنهما اعيذكما بكلمات الله التامه من كل شيطان وهامه ومن كل عين لامه",
    "https://www.hisnmuslim.com/audio/ar/146.mp3"
  ],
  [
    "لا باس طهور ان شاء الله",
    "https://www.hisnmuslim.com/audio/ar/147.mp3"
  ],
  [
    "اسال الله العظيم رب العرش العظيم ان يشفيك سبع مرات",
    "https://www.hisnmuslim.com/audio/ar/148.mp3"
  ],
  [
    "قال النبي صلي الله عليه وسلم اذا عاد الرجل اخاه المسلم مشي في خرافه الجنه حتي يجلس فاذا جلس غمرته الرحمه فان كان غدوه صلي عليه سبعون الف ملك حتي يمسي وان كان مس",
    "https://www.hisnmuslim.com/audio/ar/149.mp3"
  ],
  [
    "اللهم اغفر لي وارحمني والحقني بالرفيق الاعلي",
    "https://www.hisnmuslim.com/audio/ar/150.mp3"
  ],
  [
    "جعل النبي صلي الله عليه وسلم عند موته يدخل يديه في الماء فيمسح بهما وجهه ويقول لا اله الا الله ان للموت سكرات",
    "https://www.hisnmuslim.com/audio/ar/151.mp3"
  ],
  [
    "لا اله الا الله والله اكبر لا اله الا الله وحده لا اله الا الله وحده لا شريك له لا اله الا الله له الملك وله الحمد لا اله الا الله ولا حول ولا قوه الا بالله",
    "https://www.hisnmuslim.com/audio/ar/152.mp3"
  ],
  [
    "من كان اخر كلامه لا اله الا الله دخل الجنه",
    "https://www.hisnmuslim.com/audio/ar/.mp3"
  ],
  [
    "انا لله وانا اليه راجعون اللهم اجرني في مصيبتي واخلف لي خيرا منها",
    "https://www.hisnmuslim.com/audio/ar/154.mp3"
  ],
  [
    "اللهم اغفر لفلان باسمه وارفع درجته في المهديين واخلفه في عقبه في الغابرين واغفر لنا وله يا رب العالمين وافسح له في قبره ونور له فيه",
    "https://www.hisnmuslim.com/audio/ar/155.mp3"
  ],
  [
    "اللهم اغفر له وارحمه وعافه واعف عنه واكرم نزله ووسع مدخله واغسله بالماء والثلج والبرد ونقه من الخطايا كما نقيت الثوب الابيض من الدنس وابدله دارا خيرا من داره وا",
    "https://www.hisnmuslim.com/audio/ar/156.mp3"
  ],
  [
    "اللهم اغفر لحينا وميتنا وشاهدنا وغائبنا وصغيرنا وكبيرنا وذكرنا وانثانا اللهم من احييته منا فاحيه علي الاسلام ومن توفيته منا فتوفه علي الايمان اللهم لا تحرمنا اج",
    "https://www.hisnmuslim.com/audio/ar/157.mp3"
  ],
  [
    "اللهم ان فلان بن فلان في ذمتك وحبل جوارك فقه من فتنه القبر وعذاب النار وانت اهل الوفاء والحق فاغفر له وارحمه انك انت الغفور الرحيم",
    "https://www.hisnmuslim.com/audio/ar/158.mp3"
  ],
  [
    "اللهم عبدك وابن امتك احتاج الي رحمتك وانت غني عن عذابه ان كان محسنا فزد في حسناته وان كان مسيئا فتجاوز عنه",
    "https://www.hisnmuslim.com/audio/ar/159.mp3"
  ],
  [
    "اللهم اعذه من عذاب القبر وان قال اللهم اجعله فرطا وذخرا لوالديه وشفيعا مجابا اللهم ثقل به موازينهما واعظم به اجورهما والحقه بصالح المؤمنين واجعله في كفاله ابراه",
    "https://www.hisnmuslim.com/audio/ar/160.mp3"
  ],
  [
    "اللهم اجعله لنا فرطا وسلفا واجرا",
    "https://www.hisnmuslim.com/audio/ar/161.mp3"
  ],
  [
    "ان لله ما اخذ وله ما اعطي وكل شيء عنده باجل مسمي فلتصبر ولتحتسب وان قال اعظم الله اجرك واحسن عزاءك وغفر لميتك فحسن",
    "https://www.hisnmuslim.com/audio/ar/162.mp3"
  ],
  [
    "بسم الله وعلي سنه رسول الله",
    "https://www.hisnmuslim.com/audio/ar/163.mp3"
  ],
  [
    "اللهم اغفر له اللهم ثبته",
    "https://www.hisnmuslim.com/audio/ar/164.mp3"
  ],
  [
    "السلام عليكم اهل الديار من المؤمنين والمسلمين وانا ان شاء الله بكم لاحقون ويرحم الله المستقدمين منا والمستاخرين اسال الله لنا ولكم العافيه",
    "https://www.hisnmuslim.com/audio/ar/165.mp3"
  ],
  [
    "اللهم اني اســــــالك خيرها واعوذ بك من شرها",
    "https://www.hisnmuslim.com/audio/ar/166.mp3"
  ],
  [
    "اللهم اني اسالك خيرها وخير ما فيها وخير ما ارسلت به واعوذ بك من شرها وشر ما فيها وشر ما ارسلت به",
    "https://www.hisnmuslim.com/audio/ar/167.mp3"
  ],
  [
    "سبحان الذي يسبح الرعد بحمده والملائكه من خيفته",
    "https://www.hisnmuslim.com/audio/ar/168.mp3"
  ],
  [
    "اللهم اسقنا غيثا مغيثا مريئا مريعا نافعا غير ضار عاجلا غير اجل",
    "https://www.hisnmuslim.com/audio/ar/169.mp3"
  ],
  [
    "اللهم اغثنا اللهم اغثنا اللهم اغثنا",
    "https://www.hisnmuslim.com/audio/ar/170.mp3"
  ],
  [
    "اللهم اسق عبادك وبهائمك وانشر رحمتك واحيي بلدك الميت",
    "https://www.hisnmuslim.com/audio/ar/171.mp3"
  ],
  [
    "اللهم صيبا نافعا",
    "https://www.hisnmuslim.com/audio/ar/172.mp3"
  ],
  [
    "مطرنا بفضل الله ورحمته",
    "https://www.hisnmuslim.com/audio/ar/173.mp3"
  ],
  [
    "اللهم حوالينا ولا علينا اللهم علي الاكام والظراب وبطون الاوديه ومنابت الشجر",
    "https://www.hisnmuslim.com/audio/ar/174.mp3"
  ],
  [
    "الله اكبر اللهم اهله علينا بالامن والايمان والسلامه والاسلام والتوفيق لما تحب ربنا وترضي ربنا وربك الله",
    "https://www.hisnmuslim.com/audio/ar/175.mp3"
  ],
  [
    "ذهب الظما وابتلت العروق وثبت الاجر ان شاء الله",
    "https://www.hisnmuslim.com/audio/ar/176.mp3"
  ],
  [
    "اللهم اني اسالك برحمتك التي وسعت كل شيء ان تغفر لي",
    "https://www.hisnmuslim.com/audio/ar/177.mp3"
  ],
  [
    "اذا اكل احدكم طعاما فليقل بسم الله فان نسي في اوله فليقل بسم الله في اوله واخره",
    "https://www.hisnmuslim.com/audio/ar/178.mp3"
  ],
  [
    "من اطعمه الله الطعام فليقل اللهم بارك لنا فيه واطعمنا خيرا منه ومن سقاه الله لبنا فليقل اللهم بارك لنا فيه وزدنا منه",
    "https://www.hisnmuslim.com/audio/ar/179.mp3"
  ],
  [
    "الحمد لله الذي اطعمني هذا ورزقنيه من غير حول مني ولا قوه",
    "https://www.hisnmuslim.com/audio/ar/180.mp3"
  ],
  [
    "الحمد لله حمدا كثيرا طيبا مباركا فيه غير مكفي ولا مودع ولا مستغني عنه ربنا",
    "https://www.hisnmuslim.com/audio/ar/181.mp3"
  ],
  [
    "اللهم بارك لهم فيما رزقتهم واغفر لهم وارحمهم",
    "https://www.hisnmuslim.com/audio/ar/182.mp3"
  ],
  [
    "اللهم اطعم من اطعمني واسق من سقاني",
    "https://www.hisnmuslim.com/audio/ar/183.mp3"
  ],
  [
    "افطر عندكم الصائمون واكل طعامكم الابرار وصلت عليكم الملائكه",
    "https://www.hisnmuslim.com/audio/ar/184.mp3"
  ],
  [
    "اذا دعي احدكم فليجب فان كان صائما فليصل وان كان مفطرا فليطعم ومعني فليصل اي فليدع",
    "https://www.hisnmuslim.com/audio/ar/185.mp3"
  ],
  [
    "اني صائم اني صائم",
    "https://www.hisnmuslim.com/audio/ar/186.mp3"
  ],
  [
    "اللهم بارك لنا في ثمرنا وبارك لنا في مدينتنا وبارك لنا في صاعنا وبارك لنا في مدنا",
    "https://www.hisnmuslim.com/audio/ar/187.mp3"
  ],
  [
    "اذا عطس احدكم فليقل الحمد لله وليقل له اخوه او صاحبه يرحمك الله فاذا قال له يرحمك الله فليقل يهديكم الله ويصلح بالكم",
    "https://www.hisnmuslim.com/audio/ar/188.mp3"
  ],
  [
    "يهديكم الله ويصلح بالكم",
    "https://www.hisnmuslim.com/audio/ar/189.mp3"
  ],
  [
    "بارك الله لك وبارك عليك وجمع بينكما في خير",
    "https://www.hisnmuslim.com/audio/ar/190.mp3"
  ],
  [
    "اذا تزوج احدكم امراه او اذا اشتري خادما فليقل اللهم اني اسالك خيرها وخير ما جبلتها عليه واعوذ بك من شرها وشر ما جبلتها عليه واذا اشتري بعيرا فلياخذ بذروه سنامه ",
    "https://www.hisnmuslim.com/audio/ar/191.mp3"
  ],
  [
    "بسم الله اللهم جنبنا الشيطان وجنب الشيطان ما رزقتنا",
    "https://www.hisnmuslim.com/audio/ar/192.mp3"
  ],
  [
    "اعوذ بالله من الشيطان الرجيم",
    "https://www.hisnmuslim.com/audio/ar/193.mp3"
  ],
  [
    "الحمد لله الذي عافاني مما ابتلاك به وفضلني علي كثير ممن خلق تفضيلا",
    "https://www.hisnmuslim.com/audio/ar/194.mp3"
  ],
  [
    "عن ابن عمر رضي الله عنه قال كان يعد لرسول الله صلي الله عليه وسلم في المجلس الواحد مائه مره من قبل ان يقوم رب اغفر لي وتب علي انك انت التواب الغفور",
    "https://www.hisnmuslim.com/audio/ar/195.mp3"
  ],
  [
    "جزاك الله خيرا",
    "https://www.hisnmuslim.com/audio/ar/198.mp3"
  ],
  [
    "من حفظ عشر ايات من اول سوره الكهف عصم من الدجال والاستعاذه بالله من فتنته عقب التشهد الاخير من كل صلاه",
    "https://www.hisnmuslim.com/audio/ar/199.mp3"
  ],
  [
    "احبك الذي احببتني له",
    "https://www.hisnmuslim.com/audio/ar/200.mp3"
  ],
  [
    "بارك الله لك في اهلك ومالك",
    "https://www.hisnmuslim.com/audio/ar/201.mp3"
  ],
  [
    "بارك الله لك في اهلك ومالك انما جزاء السلف الحمد والاداء",
    "https://www.hisnmuslim.com/audio/ar/202.mp3"
  ],
  [
    "اللهم اني اعوذ بك ان اشرك بك وانا اعلم واستغفرك لما لا اعلم",
    "https://www.hisnmuslim.com/audio/ar/203.mp3"
  ],
  [
    "وفيك بارك الله",
    "https://www.hisnmuslim.com/audio/ar/204.mp3"
  ],
  [
    "اللهم لا طير الا طيرك ولا خير الا خيرك ولا اله غيرك",
    "https://www.hisnmuslim.com/audio/ar/205.mp3"
  ],
  [
    "بسم الله والحمد لله سبحان الذي سخر لنا هذا وما كنا له مقرنين وانا الي ربنا لمنقلبون الحمد لله الحمد لله الحمد لله الله اكبر الله اكبر الله اكبر سبحانك اللهم اني",
    "https://www.hisnmuslim.com/audio/ar/206.mp3"
  ],
  [
    "الله اكبر الله اكبر الله اكبر سبحان الذي سخر لنا هذا وما كنا له مقرنين وانا الي ربنا لمنقلبون اللهم انا نسالك في سفرنا هذا البر والتقوي ومن العمل ما ترضي اللهم ",
    "https://www.hisnmuslim.com/audio/ar/207.mp3"
  ],
  [
    "اللهم رب السموات السبع وما اظللن ورب الارضين السبع وما اقللن ورب الشياطين وما اضللن ورب الرياح وما ذرين اسالك خير هذه القريه وخير اهلها وخير ما فيها واعوذ بك من",
    "https://www.hisnmuslim.com/audio/ar/208.mp3"
  ],
  [
    "لا اله الا الله وحده لا شريك له له الملك وله الحمد يحيي ويميت وهو حي لا يموت بيده الخير وهو علي كل شيء قدير",
    "https://www.hisnmuslim.com/audio/ar/209.mp3"
  ],
  [
    "استودعكم الله الذي لا تضيع ودائعه",
    "https://www.hisnmuslim.com/audio/ar/211.mp3"
  ],
  [
    "استودع الله دينك وامانتك وخواتيم عملك",
    "https://www.hisnmuslim.com/audio/ar/212.mp3"
  ],
  [
    "زودك الله التقوي وغفر ذنبك ويسر لك الخير حيث ما كنت",
    "https://www.hisnmuslim.com/audio/ar/213.mp3"
  ],
  [
    "قال جابر رضي الله عنه كنا اذا صعدنا كبرنا واذا نزلنا سبحنا",
    "https://www.hisnmuslim.com/audio/ar/214.mp3"
  ],
  [
    "سمع سامع بحمد الله وحسن بلائه علينا ربنا صاحبنا وافضل علينا عائذا بالله من النار",
    "https://www.hisnmuslim.com/audio/ar/215.mp3"
  ],
  [
    "اعوذ بكلمات الله التامات من شر ما خلق",
    "https://www.hisnmuslim.com/audio/ar/216.mp3"
  ],
  [
    "يكبر علي كل شرف ثلاث تكبيرات ثم يقول لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير ايبون تائبون عابدون لربنا حامدون صدق الله وعده ونصر ",
    "https://www.hisnmuslim.com/audio/ar/217.mp3"
  ],
  [
    "كان النبي صلي الله عليه وسلم اذا اتاه الامر يسره قال الحمد لله الذي بنعمته تتم الصالحات واذا اتاه الامر يكرهه قال الحمد لله علي كل حال",
    "https://www.hisnmuslim.com/audio/ar/218.mp3"
  ],
  [
    "قال النبي صلي الله عليه وسلم من صلي علي صلاه صلي الله عليه بها عشرا",
    "https://www.hisnmuslim.com/audio/ar/219.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم لا تجعلوا قبري عيدا وصلوا علي فان صلاتكم تبلغني حيث كنتم",
    "https://www.hisnmuslim.com/audio/ar/220.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم البخيل من ذكرت عنده فلم يصل علي",
    "https://www.hisnmuslim.com/audio/ar/221.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم ان لله ملائكه سياحين في الارض يبلغوني من امتي السلام",
    "https://www.hisnmuslim.com/audio/ar/222.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم ما من احد يسلم علي الا رد الله علي روحي حتي ارد عليه السلام",
    "https://www.hisnmuslim.com/audio/ar/223.mp3"
  ],
  [
    "قال رسول الله صلي الله عليه وسلم لا تدخلوا الجنه حتي تؤمنوا ولا تؤمنوا حتي تحابوا اولا ادلكم علي شيء اذا فعلتموه تحاببتم افشوا السلام بينكم",
    "https://www.hisnmuslim.com/audio/ar/224.mp3"
  ],
  [
    "ثلاث من جمعهن فقد جمع الايمان الانصاف من نفسك وبذل السلام للعالم والانفاق من الاقتار",
    "https://www.hisnmuslim.com/audio/ar/225.mp3"
  ],
  [
    "وعن عبد الله بن عمر رضي الله عنهما ان رجلا سال النبي صلي الله عليه وسلم اي الاسلام خير قال تطعم الطعام وتقرا السلام علي من عرفت ومن لم تعرف",
    "https://www.hisnmuslim.com/audio/ar/226.mp3"
  ],
  [
    "اذا سلم عليكم اهل الكتاب فقولوا وعليكم",
    "https://www.hisnmuslim.com/audio/ar/227.mp3"
  ],
  [
    "اذا سمعتم صياح الديكه فاسالوا الله من فضله فانها رات ملكا واذا سمعتم نهيق الحمار فتعوذوا بالله من الشيطان فانه راي شيطانا",
    "https://www.hisnmuslim.com/audio/ar/228.mp3"
  ],
  [
    "اذا سمعتم نباح الكلاب ونهيق الحمير بالليل فتعوذوا بالله منهن فانهن يرين ما لا ترون",
    "https://www.hisnmuslim.com/audio/ar/229.mp3"
  ],
  [
    "قال النبي صلي الله عليه وسلم اللهم فايما مؤمن سببته فاجعل ذلك له قربه اليك يوم القيامه",
    "https://www.hisnmuslim.com/audio/ar/230.mp3"
  ],
  [
    "قال النبي صلي الله عليه وسلم اذا كان احدكم مادحا صاحبه لا محاله فليقل احسب فلانا والله حسيبه ولا ازكي علي الله احدا احسبه ان كان يعلم ذاك كذا وكذا",
    "https://www.hisnmuslim.com/audio/ar/231.mp3"
  ],
  [
    "اللهم لا تؤاخذني بما يقولون واغفر لي ما لا يعلمون واجعلني خيرا مما يظنون",
    "https://www.hisnmuslim.com/audio/ar/232.mp3"
  ],
  [
    "لبيك اللهم لبيك لبيك لا شريك لك لبيك ان الحمد والنعمه لك والملك لا شريك لك",
    "https://www.hisnmuslim.com/audio/ar/233.mp3"
  ],
  [
    "طاف النبي صلي الله عليه وسلم بالبيت علي بعير كلما اتي الركن اشار اليه بشيء عنده وكبر",
    "https://www.hisnmuslim.com/audio/ar/234.mp3"
  ],
  [
    "ربنا اتنا في الدنيا حسنه وفي الاخره حسنه وقنا عذاب النار",
    "https://www.hisnmuslim.com/audio/ar/235.mp3"
  ],
  [
    "لما دنا النبي صلي الله عليه وسلم من الصفا قرا ان الصفا والمروه من شعائر الله ابدا بما بدا الله به فبدا بالصفا فرقي عليه حتي راي البيت فاستقبل القبله فوحد الله و",
    "https://www.hisnmuslim.com/audio/ar/236.mp3"
  ],
  [
    "قال النبي صلي الله عليه وسلم خير الدعاء دعاء يوم عرفه وخير ما قلت انا والنبيون من قبلي لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير",
    "https://www.hisnmuslim.com/audio/ar/237.mp3"
  ],
  [
    "ركب النبي صلي الله عليه وسلم القصواء حتي اتي المشعر الحرام فاستقبل القبله فدعاه وكبره وهلله ووحده فلم يزل واقفا حتي اسفر جدا فدفع قبل ان تطلع الشمس",
    "https://www.hisnmuslim.com/audio/ar/238.mp3"
  ],
  [
    "يكبر كلما رمي بحصاه عند الجمار الثلاث ثم يتقدم ويقف يدعو مستقبل القبله رافعا يديه بعد الجمره الاولي والثانيه اما جمره العقبه فيرميها ويكبر عند كل حصاه وينصرف ول",
    "https://www.hisnmuslim.com/audio/ar/239.mp3"
  ],
  [
    "سبحان الله",
    "https://www.hisnmuslim.com/audio/ar/240.mp3"
  ],
  [
    "الله اكبر",
    "https://www.hisnmuslim.com/audio/ar/241.mp3"
  ],
  [
    "كان النبي صلي الله عليه وسلم اذا اتاه امر يسره او يسر به خر ساجدا شكرا لله تبارك وتعالي",
    "https://www.hisnmuslim.com/audio/ar/242.mp3"
  ],
  [
    "ضع يدك علي الذي تالم من جسدك وقل بسم الله ثلاثا وقل سبع مرات اعوذ بالله وقدرته من شر ما اجد واحاذر",
    "https://www.hisnmuslim.com/audio/ar/243.mp3"
  ],
  [
    "اذا راي احدكم من اخيه او من نفسه او من ماله ما يعجبه فليدع له بالبركه فان العين حق",
    "https://www.hisnmuslim.com/audio/ar/244.mp3"
  ],
  [
    "لا اله الا الله",
    "https://www.hisnmuslim.com/audio/ar/245.mp3"
  ],
  [
    "بسم الله والله اكبر اللهم منك ولك اللهم تقبل مني",
    "https://www.hisnmuslim.com/audio/ar/246.mp3"
  ],
  [
    "اعوذ بكلمات الله التامات التي لا يجاوزهن بر ولا فاجر من شر ما خلق وبرا وذرا ومن شر ما ينزل من السماء ومن شر ما يعرج فيها ومن شر ما ذرا في الارض ومن شر ما يخرج م",
    "https://www.hisnmuslim.com/audio/ar/247.mp3"
  ],
  [
    "قال رسول الله صلي الله عليه وسلم والله اني لاستغفر الله واتوب اليه في اليوم اكثر من سبعين مره",
    "https://www.hisnmuslim.com/audio/ar/248.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم يا ايها الناس توبوا الي الله فاني اتوب في اليوم اليه مائه مره",
    "https://www.hisnmuslim.com/audio/ar/249.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم من قال استغفر الله العظيم الذي لا اله الا هو الحي القيوم واتوب اليه غفر الله له وان كان فر من الزحف",
    "https://www.hisnmuslim.com/audio/ar/250.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم اقرب ما يكون الرب من العبد في جوف الليل الاخر فان استطعت ان تكون ممن يذكر الله في تلك الساعه فكن",
    "https://www.hisnmuslim.com/audio/ar/251.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم اقرب ما يكون العبد من ربه وهو ساجد فاكثروا الدعاء",
    "https://www.hisnmuslim.com/audio/ar/252.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم انه ليغان علي قلبي واني لاستغفر الله في اليوم مائه مره",
    "https://www.hisnmuslim.com/audio/ar/253.mp3"
  ],
  [
    "قال صلي الله عليه وسلم من قال سبحان الله وبحمده في يوم مائه مره حطت خطاياه ولو كانت مثل زبد البحر",
    "https://www.hisnmuslim.com/audio/ar/254.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم من قال لا اله الا الله وحده لا شريك له له الملك وله الحمد وهو علي كل شيء قدير عشر مرار كان كمن اعتق اربعه انفس من ولد اسماعيل",
    "https://www.hisnmuslim.com/audio/ar/255.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم كلمتان خفيفتان علي اللسان ثقيلتان في الميزان حبيبتان الي الرحمن سبحان الله وبحمده سبحان الله العظيم",
    "https://www.hisnmuslim.com/audio/ar/256.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم لان اقول سبحان الله والحمد لله ولا اله الا الله والله اكبر احب الي مما طلعت عليه الشمس",
    "https://www.hisnmuslim.com/audio/ar/257.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم ايعجز احدكم ان يكسب كل يوم الف حسنه فساله سائل من جلسائه كيف يكسب احدنا الف حسنه قال يسبح مائه تسبيحه فيكتب له الف حسنه او يحط عنه الف خ",
    "https://www.hisnmuslim.com/audio/ar/258.mp3"
  ],
  [
    "من قال سبحان الله العظيم وبحمده غرست له نخله في الجنه",
    "https://www.hisnmuslim.com/audio/ar/259.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم يا عبد الله بن قيس الا ادلك علي كنز من كنوز الجنه فقلت بلي يا رسول الله قال قل لا حول ولا قوه الا بالله",
    "https://www.hisnmuslim.com/audio/ar/260.mp3"
  ],
  [
    "وقال صلي الله عليه وسلم احب الكلام الي الله اربع سبحان الله والحمد لله ولا اله الا الله والله اكبر لا يضرك بايهن بدات",
    "https://www.hisnmuslim.com/audio/ar/261.mp3"
  ],
  [
    "جاء اعرابي الي رسول الله صلي الله عليه وسلم فقال علمني كلاما اقوله قال قل لا اله الا الله وحده لا شريك له الله اكبر كبيرا والحمد لله كثيرا سبحان الله رب العالمي",
    "https://www.hisnmuslim.com/audio/ar/262.mp3"
  ],
  [
    "كان الرجل اذا اسلم علمه النبي صلي الله عليه وسلم الصلاه ثم امره ان يدعو بهؤلاء الكلمات اللهم اغفر لي وارحمني واهدني وعافني وارزقني",
    "https://www.hisnmuslim.com/audio/ar/263.mp3"
  ],
  [
    "ان افضل الدعاء الحمد لله وافضل الذكر لا اله الا الله",
    "https://www.hisnmuslim.com/audio/ar/264.mp3"
  ],
  [
    "الباقيات الصالحات سبحان الله والحمد لله ولا اله الا الله والله اكبر و لا حول ولا قوه الا بالله",
    "https://www.hisnmuslim.com/audio/ar/265.mp3"
  ],
  [
    "عن عبد الله بن عمرو رضي الله عنه قال رايت النبي صلي الله عليه وسلم يعقد التسبيح وفي زياده بيمينه",
    "https://www.hisnmuslim.com/audio/ar/266.mp3"
  ],
  [
    "قال النبي صلي الله عليه وسلم اذا كان جنح الليل او امسيتم فـكفوا صبيانـكم فان الشياطين تنتشر حينئذ فاذا ذهب ساعه من الليل فخلوهم واغلقوا الابواب واذكروا اسم الله",
    "https://www.hisnmuslim.com/audio/ar/267.mp3"
  ]
];

export function findReciterAudio(
  rawArabic: string,
  reference?: string,
  reciterId?: string
): ReciterAudioMatch | null {
  const norm = normalizeArabic(rawArabic);
  if (!norm) return null;

  const reciter = getDuaReciter(reciterId);

  // 1. Quranic dua matched by explicit Surah:Ayah reference (supports selected Qari + multi-ayah ranges!)
  const refAyahs = parseQuranGlobalAyahs(reference);
  if (refAyahs.length > 0) {
    const urls = refAyahs.map((g) => buildQuranAyahUrl(g, reciter));
    return {
      audioUrl: urls[0],
      audioUrls: urls,
      reciterId: reciter.id,
      reciterNameBn: reciter.nameBn,
      reciterNameEn: reciter.nameEn,
      type: 'quran',
    };
  }

  // 2. Quranic dua matched by Arabic opening text (handles calls without reference, e.g. /api/tts/ar)
  for (const [prefix, globalAyahs] of QURAN_TEXT_FALLBACKS) {
    const normPrefix = normalizeArabic(prefix);
    if (normPrefix.length >= 10 && norm.includes(normPrefix)) {
      const urls = globalAyahs.map((g) => buildQuranAyahUrl(g, reciter));
      return {
        audioUrl: urls[0],
        audioUrls: urls,
        reciterId: reciter.id,
        reciterNameBn: reciter.nameBn,
        reciterNameEn: reciter.nameEn,
        type: 'quran',
      };
    }
  }

  // 3. Authentic Hisnul Muslim studio Arabic recordings (CORS-enabled HTTPS MP3)
  if (norm.length >= 10) {
    const shortLead = norm.slice(0, 26);
    for (const [hisnNorm, audioUrl] of HISN_RECITER_MAP) {
      if (hisnNorm === norm) {
        return {
          audioUrl,
          audioUrls: [audioUrl],
          reciterId: 'hisnmuslim',
          reciterNameBn: 'হিসনুল মুসলিম (স্টুডিও কারী)',
          reciterNameEn: 'Hisnul Muslim (Studio Qari)',
          type: 'hisn',
        };
      }
      if (shortLead.length >= 18 && hisnNorm.includes(shortLead)) {
        return {
          audioUrl,
          audioUrls: [audioUrl],
          reciterId: 'hisnmuslim',
          reciterNameBn: 'হিসনুল মুসলিম (স্টুডিও কারী)',
          reciterNameEn: 'Hisnul Muslim (Studio Qari)',
          type: 'hisn',
        };
      }
      if (hisnNorm.length >= 18 && norm.length >= 18 && norm.includes(hisnNorm.slice(0, 26))) {
        return {
          audioUrl,
          audioUrls: [audioUrl],
          reciterId: 'hisnmuslim',
          reciterNameBn: 'হিসনুল মুসলিম (স্টুডিও কারী)',
          reciterNameEn: 'Hisnul Muslim (Studio Qari)',
          type: 'hisn',
        };
      }
    }
  }

  return null;
}
