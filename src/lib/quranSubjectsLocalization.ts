import type { UiLang } from '../types';

/**
 * Authentic, verified English titles for all 108 Quranic subjects in the Tafhim subject index.
 * Matches each subject number 1..108 verbatim.
 */
export const QURAN_SUBJECT_EN: Record<number, string> = {
  1: 'Faith (Iman)',
  2: 'Monotheism (Tawheed)',
  3: 'Prophethood (Risalah)',
  4: 'Muhammad ﷺ the Final Prophet',
  5: 'Hereafter (Akhirah)',
  6: 'The Quran: Divine Scripture',
  7: 'Prayer & Zakat',
  8: 'Beneficiaries of Zakat',
  9: 'Fasting (Sawm)',
  10: 'Hajj (Pilgrimage)',
  11: 'Aims & Objectives of Islamic Movement',
  12: 'Obligation of Calling to Islam',
  13: 'Islamic Organization & Unity',
  14: 'Consequences of Neglecting Islamic Duty',
  15: 'Seeking Knowledge & Education',
  16: 'Self-Accountability & Devotion',
  17: 'Sacrifice, Trials & Devotion',
  18: 'Spending in the Way of Allah',
  19: 'Striving in the Cause of Allah (Jihad)',
  20: 'Martyrdom (Shahadah)',
  21: 'Sincerity of Intention (Niyyah)',
  22: 'Characteristics & Fate of Hypocrites',
  23: 'Virtues of Reciting the Quran with Tajweed',
  24: 'Attributes of True Believers',
  25: 'God-Consciousness (Taqwa)',
  26: 'Patience & Perseverance (Sabr)',
  27: 'Consequences of Abandoning Islamic Duty',
  28: 'Virtues of Sending Blessings upon the Prophet',
  29: 'Inviting to Islam (Dawah)',
  30: 'Moral & Spiritual Training (Tarbiyah)',
  31: 'Obedience (Ita‘ah)',
  32: 'Mutual Consultation (Shura)',
  33: 'Constructive Accountability & Advice',
  34: 'Fraternity & Brotherhood in Faith',
  35: 'Pride & Arrogance (Kibr)',
  36: 'Backbiting & Slander (Gheebah)',
  37: 'Tale-Bearing (Nameemah)',
  38: 'Falsehood & Lying',
  39: 'Modesty & Hijab',
  40: 'Polytheism & Associating Partners (Shirk)',
  41: 'Qualities of the Penitent (Tawbah)',
  42: 'Stewardship & Governance (Khilafah)',
  43: 'Politics & Governance in Islam',
  44: 'Foreign Relations in Islam',
  45: 'Judicial System & Justice in Islam',
  46: 'Economic System in Islam',
  47: 'Lawful & Prohibited (Halal & Haram)',
  48: 'Usury, Interest & Bribery (Riba)',
  49: 'Intoxicants, Gambling & Lotteries',
  50: 'Rights & Duties of Workers',
  51: 'Rights of Parents',
  52: 'Rights of Kin & Relatives',
  53: 'Rights of Neighbors',
  54: 'Rights of Orphans & Protection of Wealth',
  55: 'Rights of Women in Islam',
  56: 'Rights of Non-Muslims',
  57: 'Islam: A Complete Way of Life',
  58: 'Characteristics of the Righteous (Muttaqeen)',
  59: 'Sublime Character of the Prophet ﷺ',
  60: 'Servants of the Most Merciful (Ibadur Rahman)',
  61: 'Trustworthiness & Integrity (Amanah)',
  62: 'Fulfilling Pledges & Covenants',
  63: 'Truthfulness & Honesty (Sidq)',
  64: 'Pledge of Allegiance (Bay‘ah)',
  65: 'Humility & Modesty',
  66: 'Greetings of Peace (Salam)',
  67: 'Satan: An Open Enemy to Mankind',
  68: 'Extravagance & Wastefulness',
  69: 'Miserliness & Greed (Bukhl)',
  70: 'Trust in Allah (Tawakkul)',
  71: 'Prostration: Sole Right of Allah',
  72: 'Ablution (Wudu)',
  73: 'Dry Ablution (Tayammum)',
  74: 'Night Prayer (Tahajjud)',
  75: 'The Night of Decree (Laylatul Qadr)',
  76: 'The Night Journey & Ascension (Mi‘raj)',
  77: 'Friday Congregational Prayer (Jumu‘ah)',
  78: 'Lawful Sustenance (Halal Earnings)',
  79: 'Commerce & Business Ethics',
  80: 'Sacrifice (Qurbani / Udhiyah)',
  81: 'Prohibition of Suicide',
  82: 'Repayment of Debts',
  83: 'Wills & Bequests (Wasiyyah)',
  84: 'Forbidden Degrees in Marriage (Mahram)',
  85: 'Marriage (Nikah)',
  86: 'Bridal Gift / Dower (Mahr)',
  87: 'Mutual Rights of Spouses',
  88: 'Unlawful Intercourse (Zina)',
  89: 'Protection of Women & Prohibition of Dowry Abuse',
  90: 'Paradise (Jannah)',
  91: 'Hellfire (Jahannam)',
  92: 'Responsibilities of an Islamic Government',
  93: 'Leadership & Elections in Islam',
  94: 'Secularism in Light of Islamic Principles',
  95: 'Injustice & Oppression (Zulm)',
  96: 'Sleep: A Divine Blessing & Sign',
  97: 'Death & Mortality',
  98: 'Prohibition of Murder',
  99: 'Family Planning in Islamic Perspective',
  100: 'Science & Natural Signs in the Quran',
  101: 'The Creation & Purpose of Mountains',
  102: 'Healing & Benefits of Honey',
  103: 'Blessings of Vegetation & Trees',
  104: 'Milk: Pure Nourishment from Allah',
  105: 'Harms of Intoxicants & Drugs',
  106: 'Angels (Mala‘ikah)',
  107: 'Ibrahim (AS): Father of the Muslim Community',
  108: 'Sanctity of the Holy Ka‘bah',
};

/**
 * Returns localized subject title according to selected language (bn/en).
 */
export function getQuranSubjectTitle(
  subjectNo: number,
  bnTitle: string,
  uiLang: UiLang
): string {
  if (uiLang === 'bn') return bnTitle.trim();
  const en = QURAN_SUBJECT_EN[subjectNo];
  if (en) return en;
  return bnTitle.trim();
}

/**
 * Returns sort/group letter for the subject label:
 * In English: 'A'..'Z'
 * In Bengali: first Bengali grapheme
 */
export function getQuranSubjectSortLetter(label: string, uiLang: UiLang): string {
  const trimmed = label.trim();
  if (!trimmed) return '#';
  if (uiLang === 'en') {
    const ch = trimmed.charAt(0).toUpperCase();
    return /^[A-Z]$/.test(ch) ? ch : '#';
  }
  return trimmed.charAt(0);
}
