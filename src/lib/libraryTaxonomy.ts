import type { LibraryBook, LibraryCollectionId } from '../types';

export interface LibrarySubcategoryDef {
  id: string;
  labelBn: string;
  labelEn: string;
  pattern: RegExp;
}

export interface LibraryCategoryDef {
  id: string;
  number: number;
  labelBn: string;
  labelEn: string;
  descriptionBn: string;
  descriptionEn: string;
  relatedIds: string[];
  subcategories: LibrarySubcategoryDef[];
}

export const LIBRARY_CATEGORIES_25: LibraryCategoryDef[] = [
  {
    id: 'quran-tafsir',
    number: 1,
    labelBn: 'কুরআন ও তাফসির',
    labelEn: 'Quran & Tafsir',
    descriptionBn: 'পবিত্র কুরআনের অনুবাদ, পূর্ণাঙ্গ তাফসির গ্রন্থ, তাজবিদ ও উলূমুল কুরআন।',
    descriptionEn: 'Translations of the Holy Quran, classical and modern Tafsir, Tajwid, and Quranic sciences.',
    relatedIds: ['hadith-sunnah', 'arabic-grammar', 'islamic-research'],
    subcategories: [
      { id: 'tafsir', labelBn: 'তাফসির গ্রন্থ', labelEn: 'Tafsir', pattern: /তাফসীর|তাফসির|তাফহীম|মাআরিফুল|জালালাইন|কাসীর|যিলালিল|tafsir|tafseer/i },
      { id: 'translation', labelBn: 'কুরআন অনুবাদ', labelEn: 'Translation', pattern: /অনুবাদ|তরজমা|অর্থ|translation|meaning|essence/i },
      { id: 'tajwid', labelBn: 'তাজবিদ ও কিরআত', labelEn: 'Tajwid & Qiraat', pattern: /তাজবিদ|তাজবীদ|কিরআত|কায়দা|কায়েদা|tajw[ei]+d|qira/i },
      { id: 'ulum-quran', labelBn: 'উলূমুল কুরআন', labelEn: 'Ulum al-Quran', pattern: /উলূমুল কুরআন|পরিভাষা|বিজ্ঞান|শানে নুযূল|ulum|sciences of the quran/i },
    ],
  },
  {
    id: 'hadith-sunnah',
    number: 2,
    labelBn: 'হাদিস ও সুন্নাহ',
    labelEn: 'Hadith & Sunnah',
    descriptionBn: 'সিহাহ সিত্তাহ, নির্বাচিত হাদিস সংকলন, ব্যাখ্যাগ্রন্থ ও উসুলুল হাদিস।',
    descriptionEn: 'Authentic Hadith compilations, commentaries, Sunnah studies, and Usul al-Hadith.',
    relatedIds: ['quran-tafsir', 'seerat-nabi', 'fiqh-masala'],
    subcategories: [
      { id: 'sihah', labelBn: 'সিহাহ সিত্তাহ', labelEn: 'Sihah Sittah', pattern: /বুখারী|বুখারি|মুসলিম|তিরমিযী|তিরমিজি|আবু দাউদ|নাসাঈ|নাসায়ী|মাজাহ|bukhari|muslim|tirmidhi|dawud|nasai|majah/i },
      { id: 'compilations', labelBn: 'হাদিস সংকলন', labelEn: 'Compilations', pattern: /রিয়াদুস|মিশকাত|মুয়াত্তা|চল্লিশ|আদাবুল মুফরাদ|riyad|mishkat|forty|arba/i },
      { id: 'usul-hadith', labelBn: 'উসুলুল হাদিস', labelEn: 'Usul al-Hadith', pattern: /উসুল|সনদ|তাহকীক|usul|science of hadith/i },
    ],
  },
  {
    id: 'dua-dhikr',
    number: 3,
    labelBn: 'দোয়া ও যিকির',
    labelEn: 'Dua & Dhikr',
    descriptionBn: 'দৈনন্দিন মাসনুন দোয়া, তাসবিহ-তাহলিল, দরূদ শরীফ ও রুকইয়াহ সংকলন।',
    descriptionEn: 'Prophetic supplications, daily Adhkar, Salawat, and Ruqyah collections.',
    relatedIds: ['salah-ibadah', 'ramadan-fasting', 'tasawwuf-purification'],
    subcategories: [
      { id: 'masnoon-dua', labelBn: 'মাসনুন দোয়া', labelEn: 'Masnoon Dua', pattern: /মাসনুন|হিসনুল|দোয়া|দোয়া|দুআ|dua|hisn|supplication/i },
      { id: 'dhikr-salawat', labelBn: 'যিকির ও দরূদ', labelEn: 'Dhikr & Salawat', pattern: /যিকির|জিকির|দরুদ|দুরূদ|ওযিফা|অযিফা|dhikr|adhkar|salawat|wazifa/i },
    ],
  },
  {
    id: 'aqeedah-iman',
    number: 4,
    labelBn: 'আকীদা ও ঈমান',
    labelEn: 'Aqeedah & Faith',
    descriptionBn: 'তাওহীদ, রিসালাত, আখেরাত ও আহলুস সুন্নাহ ওয়াল জামাআতের মৌলিক আকীদা।',
    descriptionEn: 'Foundational Islamic creed, Tawhid, pillars of faith, and theology.',
    relatedIds: ['islamic-philosophy', 'quran-tafsir', 'adab-akhlaq'],
    subcategories: [
      { id: 'tawhid', labelBn: 'তাওহীদ ও ঈমান', labelEn: 'Tawhid & Iman', pattern: /তাওহীদ|তাওহিদ|ঈমান|ইমান|আল্লাহর|tawh[ei]+d|iman|faith/i },
      { id: 'akhira', labelBn: 'আখেরাত ও কবর', labelEn: 'Hereafter', pattern: /আখেরাত|কবর|জান্নাত|জাহান্নাম|কিয়ামত|কেয়ামত|hereafter|paradise|hell/i },
      { id: 'shirk-bidah', labelBn: 'শিরক ও বিদআত খণ্ডন', labelEn: 'Shirk & Bidah', pattern: /শিরক|বিদআত|বিদয়াত|shirk|bidah/i },
    ],
  },
  {
    id: 'fiqh-masala',
    number: 5,
    labelBn: 'ফিকহ ও মাসআলা',
    labelEn: 'Fiqh & Jurisprudence',
    descriptionBn: 'ইবাদত ও মুআমালাতের শরঈ বিধান, উসুলুল ফিকহ, ফারায়েজ ও মাযহাব বিষয়ক গ্রন্থ।',
    descriptionEn: 'Islamic jurisprudence, Shariah rulings, inheritance law, and Usul al-Fiqh.',
    relatedIds: ['islamic-qa', 'salah-ibadah', 'islamic-economy'],
    subcategories: [
      { id: 'ibadat-fiqh', labelBn: 'দৈনন্দিন ফিকহ', labelEn: 'Daily Fiqh', pattern: /আসান ফিকহ|ফিকহ|মাসআলা|মাসায়েল|হালাল|হারাম|fiqh|halal|haram/i },
      { id: 'usul-fiqh', labelBn: 'উসুলুল ফিকহ ও মাযহাব', labelEn: 'Usul & Madhhab', pattern: /উসুল|মাযহাব|মাজহাব|হানাফী|শাফেয়ী|usul|madh?hab/i },
      { id: 'faraid', labelBn: 'ফারায়েজ ও মীরাস', labelEn: 'Inheritance Law', pattern: /ফারায়েজ|ফারায়েজ|মীরাস|উত্তরাধিকার|inheritance|faraid/i },
    ],
  },
  {
    id: 'seerat-nabi',
    number: 6,
    labelBn: 'সীরাতুন নবী ﷺ',
    labelEn: 'Seerat-un-Nabi ﷺ',
    descriptionBn: 'মহানবী হযরত মুহাম্মদ ﷺ-এর পবিত্র জীবনচরিত, শামায়েল ও আদর্শ।',
    descriptionEn: 'Biographies of Prophet Muhammad ﷺ, his noble character, battles, and legacy.',
    relatedIds: ['hadith-sunnah', 'sahaba-bio', 'prophets-stories'],
    subcategories: [
      { id: 'full-seerat', labelBn: 'পূর্ণাঙ্গ সীরাত', labelEn: 'Complete Seerat', pattern: /সীরাত|সিরাত|রাহীক|বিশ্বনবী|মহানবী|seerah|seerat|sirah|sealed nectar|life of muhammad/i },
      { id: 'shamail', labelBn: 'শামায়েল ও আদর্শ', labelEn: 'Shamail & Character', pattern: /শামায়েল|আদর্শ|প্রিয় নবী|kindness|character|mercy/i },
    ],
  },
  {
    id: 'prophets-stories',
    number: 7,
    labelBn: 'নবীদের জীবনী',
    labelEn: 'Lives of the Prophets',
    descriptionBn: 'হযরত আদম (আ.) থেকে ঈসা (আ.) পর্যন্ত নবী-রাসূলগণের জীবনকাহিনী ও শিক্ষা।',
    descriptionEn: 'Stories and lessons from the lives of all Prophets mentioned in Quran and Hadith.',
    relatedIds: ['seerat-nabi', 'quran-tafsir', 'children-education'],
    subcategories: [
      { id: 'qasas', labelBn: 'কাসাসুল আম্বিয়া', labelEn: 'Qasas al-Anbiya', pattern: /কাসাসুল|নবীদের|নবীগণের|prophets|qasas/i },
      { id: 'individual-prophet', labelBn: 'বিশেষ নবীদের চরিত', labelEn: 'Specific Prophets', pattern: /আদম|নূহ|ইব্রাহীম|মূসা|ঈসা|ইউসুফ|ইয়াকুব|nuh|ibrahim|musa|isa|yusuf/i },
    ],
  },
  {
    id: 'sahaba-bio',
    number: 8,
    labelBn: 'সাহাবীদের জীবনী',
    labelEn: 'Lives of the Sahaba',
    descriptionBn: 'খুলাফায়ে রাশেদীন, আশারায়ে মুবাশশারা ও নারী-পুরুষ সাহাবীদের গৌরবময় জীবনী।',
    descriptionEn: 'Biographies of the Rightly Guided Caliphs and noble Companions of the Prophet ﷺ.',
    relatedIds: ['seerat-nabi', 'islamic-history', 'women-islam'],
    subcategories: [
      { id: 'caliphs', labelBn: 'খুলাফায়ে রাশেদীন', labelEn: 'Rightly Guided Caliphs', pattern: /খোলাফায়ে|খুলাফায়ে|আবু বকর|উমর|উসমান|আলী|abu bakr|umar|uthman|ali|caliph/i },
      { id: 'companions', labelBn: 'আসহাবে রাসূল ও তাবেয়ী', labelEn: 'Companions & Tabiun', pattern: /সাহাবা|সাহাবী|আসহাবে|তাবেয়ী|তাবেঈ|sahaba|companions|tabeyider/i },
    ],
  },
  {
    id: 'islamic-history',
    number: 9,
    labelBn: 'ইসলামের ইতিহাস',
    labelEn: 'Islamic History',
    descriptionBn: 'বদর-উহুদ থেকে আন্দালুস, আব্বাসীয়, উসমানীয় যুগ ও উপমহাদেশীয় মুসলিম ইতিহাস।',
    descriptionEn: 'Historical chronicles of Islamic battles, dynasties, scholars, and eras.',
    relatedIds: ['islamic-civilization', 'sahaba-bio', 'islamic-manuscripts'],
    subcategories: [
      { id: 'battles', labelBn: 'যুদ্ধ ও বিজয়গাথা', labelEn: 'Battles & Expeditions', pattern: /বদর|উহুদ|খন্দক|হুদাইবিয়া|বিজয়|কারবালা|ক্রুসেড|badr|uhud|karbala|crusade/i },
      { id: 'scholars-bio', labelBn: 'মনীষীদের জীবনী', labelEn: 'Scholars Biographies', pattern: /জীবনী|স্মৃতি|মনীষী|সালাহউদ্দিন|ইমাম|biography|salahuddin|imam/i },
    ],
  },
  {
    id: 'islamic-civilization',
    number: 10,
    labelBn: 'ইসলামী সভ্যতা',
    labelEn: 'Islamic Civilization',
    descriptionBn: 'ইসলামী সংস্কৃতি, শিক্ষা, রাষ্ট্রদর্শন, মুসলিম বিশ্বের অবদান ও সমাজ কাঠামো।',
    descriptionEn: 'Islamic culture, educational heritage, governance, and global contributions.',
    relatedIds: ['islamic-history', 'islamic-philosophy', 'islamic-research'],
    subcategories: [
      { id: 'culture', labelBn: 'সংস্কৃতি ও সমাজ', labelEn: 'Culture & Society', pattern: /সংস্কৃতি|সভ্যতা|তমদ্দুন|সমাজ|culture|civilization|society/i },
      { id: 'state', labelBn: 'ইসলামী রাষ্ট্র ও খেলাফত', labelEn: 'State & Caliphate', pattern: /রাষ্ট্র|খেলাফত|খিলাফত|শাসন|state|caliphate|ottoman|andalus/i },
    ],
  },
  {
    id: 'islamic-philosophy',
    number: 11,
    labelBn: 'ইসলামী দর্শন',
    labelEn: 'Islamic Philosophy',
    descriptionBn: 'ইসলামী জীবনদর্শন, ইলমুল কালাম, মানতিক, মাকাসিদুশ শরীয়াহ ও চিন্তাধারা।',
    descriptionEn: 'Islamic thought, theology of Kalam, logic, and Maqasid al-Shariah.',
    relatedIds: ['aqeedah-iman', 'islamic-civilization', 'islamic-research'],
    subcategories: [
      { id: 'thought', labelBn: 'চিন্তা ও জীবনদর্শন', labelEn: 'Islamic Thought', pattern: /দর্শন|মাকাসিদ|জীবন ব্যবস্থা|philosophy|maqasid|thought|teachings/i },
      { id: 'kalam-logic', labelBn: 'কালাম ও মানতিক', labelEn: 'Kalam & Logic', pattern: /কালাম|মানতিক|তর্ক|যুক্তি|kalam|logic|ghazali|sina/i },
    ],
  },
  {
    id: 'tasawwuf-purification',
    number: 12,
    labelBn: 'আত্মশুদ্ধি ও তাসাউফ',
    labelEn: 'Spirituality & Tasawwuf',
    descriptionBn: 'অন্তরের পরিশুদ্ধি, তাকওয়া, তাযকিয়ায়ে নাফস ও আধ্যাত্মিক উৎকর্ষের গ্রন্থ।',
    descriptionEn: 'Purification of the heart, Tazkiyah, Taqwa, and classical spiritual manuals.',
    relatedIds: ['adab-akhlaq', 'dua-dhikr', 'islamic-manuscripts'],
    subcategories: [
      { id: 'tazkiyah', labelBn: 'আত্মশুদ্ধি ও তাযকিয়া', labelEn: 'Tazkiyah', pattern: /আত্মশুদ্ধি|তাযকিয়া|তাজকিয়া|রূহানি|spiritual|tazkiyah|soul/i },
      { id: 'tasawwuf', labelBn: 'তাসাউফ ও বুজুর্গানে দ্বীন', labelEn: 'Tasawwuf', pattern: /তাসাউফ|তাসাওউফ|বেলায়াত|আউলিয়া|মাশায়েখ|tasawwuf|sufism|awliya/i },
    ],
  },
  {
    id: 'adab-akhlaq',
    number: 13,
    labelBn: 'আদব ও আখলাক',
    labelEn: 'Adab & Ethics',
    descriptionBn: 'ইসলামী শিষ্টাচার, নৈতিক চরিত্র গঠন, সবর-শুকর, তওবা ও পাপ বর্জনের নির্দেশনা।',
    descriptionEn: 'Islamic manners, moral refinement, patience, gratitude, and avoiding major sins.',
    relatedIds: ['tasawwuf-purification', 'islamic-family', 'seerat-nabi'],
    subcategories: [
      { id: 'manners', labelBn: 'আদব ও শিষ্টাচার', labelEn: 'Manners & Etiquette', pattern: /আদব|আদাবে|শিষ্টাচার|নৈতিক|চরিত্র|adab|manners|etiquette|character|ethics/i },
      { id: 'repentance', labelBn: 'তওবা ও গুনাহ বর্জন', labelEn: 'Repentance & Virtues', pattern: /তওবা|গুনাহ|কবীরা|গীবত|হিংসা|সবর|repentance|sin|patience/i },
    ],
  },
  {
    id: 'salah-ibadah',
    number: 14,
    labelBn: 'নামাজ ও ইবাদত',
    labelEn: 'Salah & Worship',
    descriptionBn: 'পবিত্রতা, ওযু-গোসল, পাঁচ ওয়াক্ত নামাজ, জুমা, তাহাজ্জুদ ও জানাযার পূর্ণ নিয়ম।',
    descriptionEn: 'Purification, Wudu, daily prayers, Jumuah, Tahajjud, and Janazah guides.',
    relatedIds: ['fiqh-masala', 'dua-dhikr', 'ramadan-fasting'],
    subcategories: [
      { id: 'namaz', labelBn: 'নামাজ শিক্ষা', labelEn: 'Salah Guide', pattern: /নামাজ|নামায|সালাত|সালাহ|জুমআ|তাহাজ্জুদ|salah|salat|prayer|namaz/i },
      { id: 'purity', labelBn: 'ওযু ও তাহারাত', labelEn: 'Purity & Wudu', pattern: /ওযু|ওজু|অযু|গোসল|তায়াম্মুম|তাহারাত|পবিত্রতা|জানাযা|wudu|ablution|taharah|janazah/i },
    ],
  },
  {
    id: 'hajj-umrah',
    number: 15,
    labelBn: 'হজ ও উমরাহ',
    labelEn: 'Hajj & Umrah',
    descriptionBn: 'হজ ও উমরাহ পালনের ধাপে ধাপে নির্দেশিকা, মাসআলা, জিয়ারতে মদীনা ও দোয়া।',
    descriptionEn: 'Step-by-step manuals, rituals, maps, and supplications for Hajj and Umrah.',
    relatedIds: ['salah-ibadah', 'dua-dhikr', 'fiqh-masala'],
    subcategories: [
      { id: 'hajj-guide', labelBn: 'হজ ও উমরাহ গাইড', labelEn: 'Hajj & Umrah Guide', pattern: /হজ্জ|হজ্ব|হজ|উমরাহ|ওমরাহ|উমরা|hajj|umrah|pilgrimage/i },
      { id: 'haramain', labelBn: 'মক্কা ও মদীনা জিয়ারত', labelEn: 'Makkah & Madinah', pattern: /বাইতুল্লাহ|আরাফাত|মিনা|makkah|madinah|haramain/i },
    ],
  },
  {
    id: 'zakat-sadaqah',
    number: 16,
    labelBn: 'যাকাত ও সদকা',
    labelEn: 'Zakat & Charity',
    descriptionBn: 'যাকাত হিসাবের নিয়ম, ফিতরা, উশর, কুরবানী ও সদকায়ে জারিয়ার ফজিলত।',
    descriptionEn: 'Rules and calculation of Zakat, Sadaqah, Fitrana, Ushr, and Qurbani.',
    relatedIds: ['islamic-economy', 'fiqh-masala', 'ramadan-fasting'],
    subcategories: [
      { id: 'zakat', labelBn: 'যাকাত বিধান', labelEn: 'Zakat Rulings', pattern: /যাকাত|জাকাত|উশর|ফিতরা|zakat|zakah|fitrana/i },
      { id: 'charity', labelBn: 'সদকা ও কুরবানী', labelEn: 'Sadaqah & Qurbani', pattern: /সদকা|সাদাকাহ|দান|কুরবানী|কোরবানী|sadaqah|charity|qurbani/i },
    ],
  },
  {
    id: 'ramadan-fasting',
    number: 17,
    labelBn: 'রমজান ও রোজা',
    labelEn: 'Ramadan & Fasting',
    descriptionBn: 'মাহে রমজানের ফজিলত, রোজার মাসআলা, তারাবীহ, ইতিকাফ ও লাইলাতুল কদর।',
    descriptionEn: 'Virtues and rulings of Ramadan, fasting, Taraweeh, Itikaf, and Laylatul Qadr.',
    relatedIds: ['salah-ibadah', 'dua-dhikr', 'zakat-sadaqah'],
    subcategories: [
      { id: 'fasting-rules', labelBn: 'রোজা ও সিয়ামের বিধান', labelEn: 'Fasting Rules', pattern: /রোযা|রোজা|সিয়াম|সিয়াম|সাহরী|ইফতার|fasting|sawm|siyam/i },
      { id: 'ramadan-nights', labelBn: 'তারাবীহ, ইতিকাফ ও কদর', labelEn: 'Taraweeh & Qadr', pattern: /রমযান|রমজান|তারাবীহ|ইতিকাফ|কদর|ramadan|taraweeh|itikaf/i },
    ],
  },
  {
    id: 'islamic-economy',
    number: 18,
    labelBn: 'ইসলামী অর্থনীতি',
    labelEn: 'Islamic Economics',
    descriptionBn: 'সুদমুক্ত ইসলামী অর্থব্যবস্থা, ব্যাংকিং, ব্যবসা-বাণিজ্যের নীতি ও ওয়াকফ।',
    descriptionEn: 'Interest-free Islamic finance, banking, trade ethics, and wealth distribution.',
    relatedIds: ['zakat-sadaqah', 'fiqh-masala', 'islamic-civilization'],
    subcategories: [
      { id: 'banking', labelBn: 'ইসলামী অর্থনীতি ও ব্যাংকিং', labelEn: 'Economics & Banking', pattern: /অর্থনীতি|অর্থব্যবস্থা|ব্যাংকিং|সুদ|রিবা|economy|economics|finance|banking|riba/i },
      { id: 'trade', labelBn: 'ব্যবসা ও ওয়াকফ', labelEn: 'Trade & Waqf', pattern: /ব্যবসা|বাণিজ্য|ওয়াকফ|ওয়াকফ|trade|commerce|waqf/i },
    ],
  },
  {
    id: 'islamic-family',
    number: 19,
    labelBn: 'ইসলামী পরিবার',
    labelEn: 'Islamic Family Life',
    descriptionBn: 'আদর্শ দাম্পত্য জীবন, বিবাহ, পিতা-মাতার অধিকার ও সন্তান প্রতিপালনের নীতিমালা।',
    descriptionEn: 'Marriage, spousal harmony, rights of parents, and raising righteous children.',
    relatedIds: ['women-islam', 'adab-akhlaq', 'children-education'],
    subcategories: [
      { id: 'marriage', labelBn: 'বিবাহ ও দাম্পত্য', labelEn: 'Marriage & Home', pattern: /বিবাহ|বিয়ে|দাম্পত্য|স্বামী|স্ত্রী|marriage|conjugal|husband|wife/i },
      { id: 'parenting', labelBn: 'পিতা-মাতা ও সন্তান', labelEn: 'Parents & Children', pattern: /পিতা|মাতা|সন্তান|পরিবার|পারিবারিক|parents|family|parenting|upbringing/i },
    ],
  },
  {
    id: 'women-islam',
    number: 20,
    labelBn: 'নারী ও ইসলাম',
    labelEn: 'Women in Islam',
    descriptionBn: 'ইসলামে নারীর মর্যাদা ও অধিকার, হিজাব-পর্দা ও মহীয়সী মুসলিম নারীদের জীবন।',
    descriptionEn: 'Dignity and rights of women in Islam, Hijab, and exemplary Muslim women.',
    relatedIds: ['islamic-family', 'sahaba-bio', 'fiqh-masala'],
    subcategories: [
      { id: 'status-hijab', labelBn: 'পর্দা ও নারীর মর্যাদা', labelEn: 'Hijab & Dignity', pattern: /পর্দা|হিজাব|মর্যাদা|অধিকার|নারী|মহিলা|hijab|veil|women|woman|muslimah/i },
      { id: 'noble-women', labelBn: 'বেহেশতী জেওর ও আদর্শ নারী', labelEn: 'Exemplary Women', pattern: /বেহেশতী|আদর্শ নারী|সাহাবিয়া|আয়েশা|ফাতেমা|খাদিজা|sisters|motherhood/i },
    ],
  },
  {
    id: 'children-education',
    number: 21,
    labelBn: 'শিশু-কিশোর শিক্ষা',
    labelEn: 'Children & Youth Education',
    descriptionBn: 'ছোটদের ইসলামী শিক্ষা, গল্পে গল্পে নৈতিকতা, ইকরা সিরিজ ও কিশোর পাঠ্য।',
    descriptionEn: 'Islamic primers, moral stories, Iqra series, and engaging books for young learners.',
    relatedIds: ['prophets-stories', 'islamic-family', 'arabic-grammar'],
    subcategories: [
      { id: 'primers', labelBn: 'ছোটদের প্রাথমিক শিক্ষা', labelEn: 'Islamic Primers', pattern: /ইকরা|বর্ণমালা|এসো|iqra|primer|basics|children|kids/i },
      { id: 'stories', labelBn: 'শিশু-কিশোর গল্প ও আদর্শ', labelEn: 'Youth Stories', pattern: /শিশু|কিশোর|ছোটদের|বাচ্চাদের|সোনামনি|গল্প|junior|youth|stories/i },
    ],
  },
  {
    id: 'arabic-grammar',
    number: 22,
    labelBn: 'আরবি ভাষা ও ব্যাকরণ',
    labelEn: 'Arabic Language & Grammar',
    descriptionBn: 'কুরআনের ভাষা শিক্ষা, নাহু ও সরফ, আরবি অভিধান ও শব্দার্থ সংকলন।',
    descriptionEn: 'Learning Quranic Arabic, Nahw & Sarf grammar, dictionaries, and lexicons.',
    relatedIds: ['quran-tafsir', 'children-education', 'islamic-research'],
    subcategories: [
      { id: 'nahw-sarf', labelBn: 'নাহু ও সরফ', labelEn: 'Nahw & Sarf', pattern: /নাহু|সরফ|নাহবে|মিযান|ব্যাকরণ|nahw|sarf|grammar/i },
      { id: 'dictionary', labelBn: 'অভিধান ও শব্দার্থ', labelEn: 'Dictionaries & Vocab', pattern: /অভিধান|লুগাত|শব্দার্থ|আরবি শিক্ষা|dictionary|vocabulary|lexicon|arabic/i },
    ],
  },
  {
    id: 'islamic-research',
    number: 23,
    labelBn: 'ইসলামিক গবেষণা',
    labelEn: 'Islamic Research',
    descriptionBn: 'তুলনামূলক ধর্মতত্ত্ব, কুরআন ও বিজ্ঞান, তিব্বে নববী, দাওয়াহ ও সমকালীন গবেষণা।',
    descriptionEn: 'Comparative religion, Quran & modern science, Prophetic medicine, and academic studies.',
    relatedIds: ['islamic-philosophy', 'islamic-civilization', 'quran-tafsir'],
    subcategories: [
      { id: 'science-medicine', labelBn: 'বিজ্ঞান ও চিকিৎসা', labelEn: 'Science & Medicine', pattern: /বিজ্ঞান|চিকিৎসা|তিব্ব|science|medicine/i },
      { id: 'dawah-comparative', labelBn: 'দাওয়াত ও তুলনামূলক অধ্যয়ন', labelEn: 'Dawah & Comparative', pattern: /দাওয়াত|দাওয়াত|গবেষণা|তুলনামূলক|বাইবেল|খণ্ডন|dawah|research|comparative/i },
    ],
  },
  {
    id: 'islamic-qa',
    number: 24,
    labelBn: 'ইসলামিক প্রশ্নোত্তর',
    labelEn: 'Islamic Q&A and Fatawa',
    descriptionBn: 'প্রাত্যহিক জীবনের জিজ্ঞাসা, প্রামাণিক ফতোয়া সংকলন ও শরঈ সমাধান।',
    descriptionEn: 'Verified Fatawa collections and question-and-answer compendiums on daily life.',
    relatedIds: ['fiqh-masala', 'salah-ibadah', 'islamic-family'],
    subcategories: [
      { id: 'fatawa', labelBn: 'ফতোয়া সংকলন', labelEn: 'Fatawa Collections', pattern: /ফতোয়া|ফতোয়া|ফাতাওয়া|ফাতাওয়া|ইফতা|fatwa|fatawa/i },
      { id: 'qa-books', labelBn: 'প্রশ্ন ও উত্তর', labelEn: 'Questions & Answers', pattern: /প্রশ্নোত্তর|প্রশ্ন|জিজ্ঞাসা|q&a|question/i },
    ],
  },
  {
    id: 'islamic-manuscripts',
    number: 25,
    labelBn: 'ইসলামিক পাণ্ডুলিপি',
    labelEn: 'Classical Texts & Manuscripts',
    descriptionBn: 'ধ্রুপদী শরহ ও হাশিয়া, মাকতূবাত, দরসে নেজামি ও প্রাচীন ইসলামী গ্রন্থসংগ্রহ।',
    descriptionEn: 'Classical Arabic/Persian/Bangla treatises, Sharh, Maktubat, and heritage works.',
    relatedIds: ['islamic-history', 'tasawwuf-purification', 'fiqh-masala'],
    subcategories: [
      { id: 'sharh-darsi', labelBn: 'শরহ ও দরসি কিতাব', labelEn: 'Sharh & Classical Texts', pattern: /শরহ|দরসে|টীকা|হাশিয়া|পাণ্ডুলিপি|sharh|manuscript/i },
      { id: 'maktubat', labelBn: 'মাকতূবাত ও রিসালা', labelEn: 'Maktubat & Risala', pattern: /মাকতূবাত|মাকতুবাত|মালফুযাত|রিসালা|কাসিদা|maktubat|malfuzat|risala|qasida/i },
    ],
  },
];

export const CATEGORY_25_MAP = new Map<string, LibraryCategoryDef>(
  LIBRARY_CATEGORIES_25.map((c) => [c.id, c])
);

const CLASSIFICATION_RULES: Array<[string, RegExp]> = [
  ['children-education', /শিশু|কিশোর|ছোটদের|বাচ্চাদের|সোনামনি|\biqra\b|এসো\s*পড়ি|বর্ণমালা|\bchildren\b|\bkids\b|\byouth\b|young muslim|colou?ring|junior|little muslim|for kids/i],
  ['arabic-grammar', /আরবি|আরবী|নাহু|সরফ|ব্যাকরণ|অভিধান|লুগাত|শব্দার্থ|মিযানুস|মুনশাইব|নাহবে\s*মীর|হেদায়াতুন|কুরআনের ভাষা|\barabic\b|\bgrammar\b|\bnahw\b|\bsarf\b|\bdictionary\b|\blexicon\b|\bvocabulary\b/i],
  ['quran-tafsir', /তাফসীর|তাফসির|তাফহীম|মাআরিফুল|জালালাইন|ইবনে কাসীর|ফী যিলালিল|কুরআন|কোরআন|তাজবিদ|তাজবীদ|উলূমুল কুরআন|\bসূরা\b|\bqur'?an\b|\btafsir\b|\btafseer\b|\btajw[ei]+d\b/i],
  ['hadith-sunnah', /বুখারী|বুখারি|মুসলিম শরীফ|সহীহ মুসলিম|তিরমিযী|তিরমিজি|আবু দাউদ|নাসাঈ|নাসায়ী|ইবনে মাজাহ|রিয়াদুস|মিশকাত|মুয়াত্তা|হাদিস|হাদীস|সুন্নাহ|সুন্নত|উসুলুল হাদিস|\bbukhari\b|\btirmidhi\b|abu dawud|\bnasai\b|ibn majah|riyad|\bmishkat\b|\bhadith\b|\bhadeeth\b|\bsunnah\b/i],
  ['dua-dhikr', /দোয়া|দোয়া|দুআ|দু'আ|মুনাজাত|যিকির|জিকির|ওযিফা|ওযীফা|অযিফা|দরুদ|দুরূদ|ইস্তিগফার|হিসনুল|রুকইয়াহ|রুকইয়া|\bdua\b|\bdu'a\b|\bdhikr\b|\bzikr\b|\badhkar\b|\bazkar\b|\bsupplication\b|\bhisn\b|\bwazaif\b|\bwazifa\b/i],
  ['hajj-umrah', /হজ্জ|হজ্ব|হজ ও|হজের|উমরাহ|ওমরাহ|উমরা|বাইতুল্লাহ|আরাফাত|হাজীদের|\bhajj\b|\bumrah\b|\bpilgrimage\b/i],
  ['zakat-sadaqah', /যাকাত|জাকাত|সদকা|সাদাকাহ|ফিতরা|উশর|কুরবানী|কোরবানী|\bzakat\b|\bzakah\b|\bsadaqah\b|\bcharity\b/i],
  ['ramadan-fasting', /রমযান|রমজান|রোযা|রোজা|সিয়াম|সিয়াম|ইতিকাফ|তারাবীহ|শবে কদর|লাইলাতুল কদর|সাহরী|ইফতার|\bramadan\b|\bramadhan\b|\bfasting\b|\bsawm\b|\bsiyam\b|\bitikaf\b|\btaraweeh\b/i],
  ['salah-ibadah', /নামাজ|নামায|সালাত|সালাহ|ওযু|ওজু|অযু|গোসল|তায়াম্মুম|তাহারাত|পবিত্রতা|আযান|জুমআ|জুমুআ|জানাযা|জানাজা|তাহাজ্জুদ|ইবাদত|\bsalah\b|\bsalat\b|\bprayer\b|\bnamaz\b|\bwudu\b|\bablution\b|\btaharah\b|\bjanazah\b|\bibadah\b|\bworship\b/i],
  ['women-islam', /নারী|মহিলা|পর্দা|হিজাব|বেহেশতী জেওর|\bwomen\b|\bwoman\b|\bhijab\b|\bmodesty\b|\bmotherhood\b|\bmuslimah\b|\bsisters\b/i],
  ['islamic-family', /পরিবার|দাম্পত্য|স্বামী|স্ত্রী|বিবাহ|বিয়ে|সন্তান|মাতা[- ]?পিতা|মা[- ]?বাবা|পিতা[- ]?মাতা|পারিবারিক|\bfamily\b|\bmarriage\b|\bconjugal\b|\bhusband\b|\bwife\b|\bparents\b|\bparenting\b/i],
  ['islamic-economy', /অর্থনীতি|অর্থব্যবস্থা|ব্যাংকিং|সুদ|রিবা|ব্যবসা|বাণিজ্য|ওয়াকফ|বায়তুল মাল|\beconomy\b|\beconomics\b|\bfinance\b|\bbanking\b|\briba\b|\btrade\b|\bcommerce\b|\bwaqf\b/i],
  ['seerat-nabi', /সীরাত|সিরাত|সীরাতে|সীরাতুন্নবী|মহানবী|বিশ্বনবী|রাসূলুল্লাহ|হযরত মুহাম্মদ|রাহমাতুল্লিল|আর-রাহীক|মীলাদ|মিলাদ|নবী করীম|\bseerah\b|\bseerat\b|\bsirah\b|\bsirat\b|life of muhammad|sealed nectar|prophet muhammad/i],
  ['prophets-stories', /কাসাসুল আম্বিয়া|কাসাসুল আম্বিয়া|নবীগণের|নবীদের জীবনী|নবীদের কাহিনী|হযরত আদম|হযরত ইব্রাহীম|হযরত মূসা|হযরত ঈসা|হযরত ইউসুফ|হযরত নূহ|হযরত সুলাইমান|হযরত দাউদ|\bprophets\b|stories of the prophets|qasas/i],
  ['sahaba-bio', /সাহাবা|সাহাবী|সাহাবি|আসহাবে রাসূল|খোলাফায়ে|খুলাফায়ে|হায়াতুস সাহাবাহ|হযরত আবু বকর|হযরত উমর|হযরত উসমান|হযরত আলী|হযরত আয়েশা|হযরত ফাতেমা|হযরত খাদিজা|তাবেয়ী|তাবেঈ|\btabeyider\b|উম্মাহাতুল মুমিনীন|\bsahaba\b|\bcompanions\b|abu bakr|umar ibn|uthman|caliphs/i],
  ['islamic-qa', /প্রশ্নোত্তর|প্রশ্ন ও উত্তর|ফতোয়া|ফতোয়া|ফাতাওয়া|ফাতাওয়া|ইফতা|ফতুয়া|জিজ্ঞাসা|\bfatwa\b|\bfatawa\b|q&a|questions? & answers?/i],
  ['fiqh-masala', /ফিকহ|ফিকাহ|মাসআলা|মাসায়েল|মাসয়ালা|হালাল|হারাম|হানাফী|শাফেয়ী|মালেকী|হাম্বলী|মাযহাব|মাজহাব|ফারায়েজ|মীরাস|উত্তরাধিকার|তালাক|শরীয়ত|শরিয়ত|\bfiqh\b|\bjurisprudence\b|\bhalal\b|\bharam\b|\bshari'?ah\b|\bmazhab\b|\binheritance\b/i],
  ['aqeedah-iman', /আকীদা|আকিদা|আক্বীদা|আকাইদ|তাওহীদ|তাওহিদ|ঈমান|ইমান|শিরক|বিদআত|বিদয়াত|তাকদীর|আখেরাত|জান্নাত|জাহান্নাম|কবর|কিয়ামত|কেয়ামত|আল্লাহর|আসমাউল হুসনা|\baqeedah\b|\baqidah\b|\baqaid\b|\btawh[ei]+d\b|\biman\b|\bfaith\b|\bcreed\b|\bshirk\b|\bhereafter\b|\bparadise\b/i],
  ['tasawwuf-purification', /তাসাউফ|তাসাওউফ|আত্মশুদ্ধি|তাযকিয়া|তাজকিয়া|বেলায়াত|মাআরিফ|মুজাদ্দিদ|রূহানিয়াত|সুফিবাদ|আউলিয়া|মাশায়েখ|\btasawwuf\b|\bsufism\b|\btazkiyah\b|\bspirituality\b|\bsoul\b/i],
  ['adab-akhlaq', /আদব|আদাবে|আখলাক|চরিত্র|নৈতিকতা|সদাচার|গীবত|হিংসা|অহংকার|সবর|শুকর|তাওয়াক্কুল|কবীরা গুনাহ|তওবা|শিষ্টাচার|\badab\b|\bakhlaq\b|\bmanners\b|\betiquette\b|\bmorals\b|\bcharacter\b|\bethics\b|\brepentance\b/i],
  ['islamic-philosophy', /দর্শন|কালাম|মানতিক|তর্কশাস্ত্র|যুক্তিবিদ্যা|মাকাসিদ|তাহাফুত|\bphilosophy\b|\blogic\b|\bkalam\b|\bmaqasid\b|\bghazali\b|\bibn sina\b/i],
  ['islamic-civilization', /সভ্যতা|সংস্কৃতি|ইসলামী রাষ্ট্র|ইসলামী সমাজ|তমদ্দুন|তাহযীব|রেনেসাঁ|খেলাফত|খিলাফত|\bcivilization\b|\bculture\b|\bislamic state\b|\brenaissance\b|\bcaliphate\b/i],
  ['islamic-history', /ইতিহাস|কারবালা|বদর|উহুদ|খন্দক|হুদাইবিয়া|মক্কা বিজয়|আন্দালুস|ক্রুসেড|সালাহউদ্দিন|বাগদাদ|জীবনী|স্মৃতি|সংগ্রাম|\bhistory\b|\bbiography\b|\bkarbala\b|\bbadr\b|\bcrusade\b|\bottoman\b|\bandalus\b/i],
  ['islamic-manuscripts', /পাণ্ডুলিপি|মাকতূবাত|মাকতুবাত|মালফুযাত|মালফুজাত|রিসালা|কাসিদা|না’ত|শরহ|দরসে নেজামি|গ্রন্থাবলী|রচনাবলী|\bmanuscript\b|\bmaktubat\b|\bmalfuzat\b|\brisala\b|\bqasida\b|\bsharh\b|\bpoetry\b/i],
  ['islamic-research', /গবেষণা|তুলনামূলক|বিজ্ঞান|চিকিৎসা|তিব্ব|শিক্ষা|দাওয়াত|দাওয়াত|সংগঠন|আন্দোলন|খণ্ডন|জবাব|প্রবন্ধ|পত্রিকা|মাসিক|পর্যালোচনা|\bresearch\b|\bscience\b|\bmedicine\b|\bdawah\b|\bda'wah\b|\bencyclopedia\b|\bcontemporary\b|\bcomparative\b/i],
];

export function cleanEntityText(raw: string): string {
  return String(raw || '')
    .replace(/&#8230;/g, '…')
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&#8216;/g, '‘')
    .replace(/&#8217;/g, '’')
    .replace(/&#8220;/g, '“')
    .replace(/&#8221;/g, '”')
    .replace(/&#x27;|&#0*39;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractVerifiedAuthorAndPublisher(book: LibraryBook): {
  author?: string;
  publisher?: string;
  altTitle?: string;
} {
  let author = book.author ? cleanEntityText(book.author) : undefined;
  let publisher = book.publisher ? cleanEntityText(book.publisher) : undefined;
  let altTitle = book.altTitle ? cleanEntityText(book.altTitle) : undefined;

  const desc = cleanEntityText(book.description || '');
  if (!author) {
    const authMatch = desc.match(/(?:লেখক|অনুবাদ|সংকলন|Author|Compiled by|Translated by)\s*:\s*([^·\n|—]+)/i);
    if (authMatch?.[1]) {
      const cleaned = authMatch[1].trim().replace(/[.,;]+$/, '');
      if (cleaned.length >= 2 && cleaned.length <= 90 && !/^(n\/a|unknown|none|-+)$/i.test(cleaned)) {
        author = cleaned;
      }
    }
  }
  if (!publisher) {
    const pubMatch = desc.match(/(?:প্রকাশনা|প্রকাশক|Publisher|Published by)\s*:\s*([^·\n|—]+)/i);
    if (pubMatch?.[1]) {
      const cleaned = pubMatch[1].trim().replace(/[.,;]+$/, '');
      if (cleaned.length >= 2 && cleaned.length <= 90) {
        publisher = cleaned;
      }
    }
  }

  // Extract verified Arabic/English alternate title when encoded cleanly after em-dash or in parens
  if (!altTitle) {
    const dashParts = (book.title || '').split(/\s+[—–]\s+/);
    if (dashParts.length === 2 && dashParts[0].trim() !== dashParts[1].trim()) {
      const hasMixedScripts =
        (/[\u0980-\u09FF]/.test(dashParts[0]) && /[A-Za-z\u0600-\u06FF]/.test(dashParts[1])) ||
        (/[A-Za-z]/.test(dashParts[0]) && /[\u0600-\u06FF\u0980-\u09FF]/.test(dashParts[1]));
      if (hasMixedScripts) {
        altTitle = dashParts[1].trim();
      }
    } else {
      const parenMatch = (book.title || '').match(/\(([\u0600-\u06FF][^(]{3,80}|[A-Za-z][^()\u0980-\u09FF]{4,80})\)\s*$/);
      if (parenMatch?.[1] && /[\u0980-\u09FF]/.test(book.title)) {
        altTitle = parenMatch[1].trim();
      }
    }
  }

  return { author, publisher, altTitle };
}

export function classifyCategory25(book: LibraryBook): { category25?: string; subcategory?: string } {
  if (book.category25 && CATEGORY_25_MAP.has(book.category25)) {
    const def = CATEGORY_25_MAP.get(book.category25)!;
    const sub = book.subcategory || findSubcategory(def, book);
    return { category25: book.category25, subcategory: sub };
  }

  const titleAndSlug = `${book.title || ''} ${(book.slug || '').replace(/[-_]/g, ' ')}`;
  const fullText = `${titleAndSlug} ${book.description || ''} ${book.category || ''}`;

  let matchedId: string | undefined;
  for (const [id, rx] of CLASSIFICATION_RULES) {
    if (rx.test(titleAndSlug)) {
      matchedId = id;
      break;
    }
  }

  if (!matchedId) {
    const oc = (book.category || '').trim();
    if (oc === 'Quran & Tafseer' || oc === 'Quran' || oc === 'Tafseer') matchedId = 'quran-tafsir';
    else if (oc === 'Hadith') matchedId = 'hadith-sunnah';
    else if (oc === 'Seerat') matchedId = 'seerat-nabi';
    else if (oc === 'Aqaid' || oc === 'Theology') matchedId = 'aqeedah-iman';
    else if (oc === 'Fiqh') matchedId = 'fiqh-masala';
    else if (oc === 'Ibadah') matchedId = 'salah-ibadah';
    else if (oc === 'Tasawwuf') matchedId = 'tasawwuf-purification';
    else if (oc === 'Ethics') matchedId = 'adab-akhlaq';
    else if (oc === 'Dawah' || oc === 'Movement & Org' || oc === 'Discourses') matchedId = 'islamic-research';
    else if (oc === 'Prophets') matchedId = 'prophets-stories';
    else if (oc === 'Biography') matchedId = 'islamic-history';
    else if (oc === 'Economy') matchedId = 'islamic-economy';
    else if (oc === 'State & History' || oc === 'History') matchedId = 'islamic-civilization';
    else if (oc === 'Family & Society') matchedId = 'islamic-family';
    else if (oc === 'Basics') matchedId = 'children-education';
    else {
      for (const [id, rx] of CLASSIFICATION_RULES) {
        if (rx.test(fullText)) {
          matchedId = id;
          break;
        }
      }
    }
  }

  if (!matchedId) return {};
  const def = CATEGORY_25_MAP.get(matchedId);
  return {
    category25: matchedId,
    subcategory: def ? findSubcategory(def, book) : undefined,
  };
}

function findSubcategory(def: LibraryCategoryDef, book: LibraryBook): string | undefined {
  const hay = `${book.title || ''} ${book.description || ''}`;
  for (const sub of def.subcategories) {
    if (sub.pattern.test(hay)) return sub.id;
  }
  return def.subcategories[0]?.id;
}

export function deriveBookCollections(
  book: LibraryBook,
  category25?: string
): LibraryCollectionId[] {
  const out = new Set<LibraryCollectionId>();
  const hay = `${book.title || ''} ${book.slug || ''} ${book.description || ''}`.toLowerCase();

  // Recently added sources
  if (
    book.id.startsWith('kamela:') ||
    book.id.startsWith('shafiqul:') ||
    book.id.startsWith('ipub:') ||
    book.id.startsWith('islamiceboi:') ||
    book.id.startsWith('dibd:') ||
    book.id.startsWith('boisomahar:') ||
    book.id.startsWith('ih-dua:')
  ) {
    out.add('recent');
  }

  // Children's Islamic Books
  if (category25 === 'children-education') {
    out.add('children');
  }

  // Research & Reference
  if (
    category25 === 'islamic-research' ||
    category25 === 'islamic-philosophy' ||
    category25 === 'arabic-grammar' ||
    /অভিধান|এনসাইক্লোপিডিয়া|উসুল|গবেষণা|encyclopedia|dictionary|usul|comparative/.test(hay)
  ) {
    out.add('research');
  }

  // Classical Islamic Books (verifiable classical works)
  if (
    category25 === 'islamic-manuscripts' ||
    /বুখারী|বুখারি|সহীহ মুসলিম|তিরমিযী|আবু দাউদ|নাসাঈ|ইবনে মাজাহ|রিয়াদুস|তাফসীরে ইবনে কাসীর|তাফসীর মাআরিফুল|তাফহীমুল|জালালাইন|তাবারি|ফী যিলালিল|মিশকাত|বেহেশতী জেওর|আর-রাহীক|এহইয়াউ|ইহইয়া|মাকতূবাত|bukhari|tirmidhi|riyad|sealed nectar|ihya|al-ghazali|ibn kathir/.test(
      hay
    )
  ) {
    out.add('classical');
  }

  // Featured & Editor's Selection (curated landmark verified editions)
  if (
    book.source === 'alislam' ||
    book.source === 'islamhouse' ||
    /তাফহীমুল কুরআন|বুখারী শরীফ|সহীহ বুখারী|তাফসীরে ইবনে কাসীর|তাফসীর ফী যিলালিল|আর-রাহীকুল মাখতূম|রিয়াদুস সালেহীন|আদাবে জিন্দেগী|হিসনুল মুসলিম|holy quran bangla|sealed nectar/.test(
      hay
    )
  ) {
    out.add('featured');
    out.add('editor');
  }

  // Recommended starter collections across foundational topics
  if (
    category25 === 'quran-tafsir' ||
    category25 === 'hadith-sunnah' ||
    category25 === 'seerat-nabi' ||
    category25 === 'dua-dhikr' ||
    category25 === 'salah-ibadah'
  ) {
    if ((book.totalPages >= 40 || book.coverUrl) && book.title.length >= 6) {
      out.add('recommended');
    }
  }

  return Array.from(out);
}

export function getBookSourceLabel(book: LibraryBook, bn: boolean): string {
  if (book.source === 'alislam') return bn ? 'আল-ইসলাম ডিজিটাল লাইব্রেরি' : 'Al Islam Digital Library';
  if (book.source === 'islamhouse') return bn ? 'ইসলামহাউস ডিজিটাল লাইব্রেরি' : 'IslamHouse Digital Library';
  if (book.source === 'dawateislami') return bn ? 'দাওয়াতে ইসলামী ওয়ার্ল্ড লাইব্রেরি' : 'DawateIslami Library';
  if (book.id.startsWith('kamela:')) return bn ? 'কামেলা ইসলামিক গ্রন্থাগার' : 'Kamela Islamic Library';
  if (book.id.startsWith('shafiqul:')) return bn ? 'শফিকুল ইসলামিক আর্কাইভ' : 'Shafiqul Digital Archive';
  if (book.id.startsWith('ipub:')) return bn ? 'ইসলামিক পাবলিশিং' : 'Islamic Publishing';
  if (book.id.startsWith('islamiceboi:')) return bn ? 'ইসলামিক ই-বই সংগ্রহ' : 'Islamic eBoi Archive';
  if (book.id.startsWith('dibd:')) return bn ? 'দাওয়াতে ইসলামী বাংলাদেশ' : 'DawateIslami Bangladesh';
  if (book.id.startsWith('boisomahar:')) return bn ? 'ইসলামিক বই সমাহার' : 'Islamic Boi Somahar';
  if (book.id.startsWith('ih-dua:')) return bn ? 'ইসলামহাউস দুআ ও যিকির' : 'IslamHouse Dua & Zikr';
  if (book.id.includes(':ics_')) return bn ? 'আইসিএস ইসলামী গ্রন্থাগার' : 'ICS Islamic Library';
  return bn ? 'ইসলামিক ডিজিটাল আর্কাইভ' : 'Islamic Digital Archive';
}

export function enrichBookRuntime(book: LibraryBook): LibraryBook {
  const { author, publisher, altTitle } = extractVerifiedAuthorAndPublisher(book);
  const { category25, subcategory } = classifyCategory25(book);
  const collections =
    book.collections && book.collections.length > 0
      ? book.collections
      : deriveBookCollections(book, category25);

  return {
    ...book,
    title: cleanEntityText(book.title),
    description: cleanEntityText(book.description),
    author,
    publisher,
    altTitle,
    category25,
    subcategory,
    format: book.format || 'PDF',
    canReadOnline: book.canReadOnline ?? true,
    canDownload: book.canDownload ?? true,
    collections,
  };
}
