import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(ROOT, 'data', 'ibook-catalog.json');

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9,bn;q=0.8',
};

const ML_HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' };

async function pMap(items, concurrency, fn) {
  const results = [];
  const executing = [];
  for (const item of items) {
    const p = Promise.resolve().then(() => fn(item));
    results.push(p);
    if (concurrency <= items.length) {
      const e = p.then(() => executing.splice(executing.indexOf(e), 1));
      executing.push(e);
      if (executing.length >= concurrency) {
        await Promise.race(executing);
      }
    }
  }
  return Promise.all(results);
}

function classifyBanglaBook(title, fallbackCategory) {
  const t = title.toLowerCase();
  if (/কুরআন|কোরআন|তাফসীর|তফসীর|তাফহীম|সূরা|পারা|যিলালিল|মা’আরেফুল|মাআরিফুল|ওসমানী|জালালাইন|তাওযীহুল/.test(title)) {
    return 'Quran & Tafseer';
  }
  if (/হাদীস|হাদিস|বুখারী|মুসলিম|তিরমিযী|আবু দাঊদ|নাসা|মাজা|মিশকাত|মুয়াত্তা|রিয়াদুস|আদাবুল মুফরাদ|তারগীব|রাহে আমল/.test(title)) {
    return 'Hadith';
  }
  if (/সীরাত|রাসূল|নবী|মুহাম্মদ|রহমাতুল্লিল|বিশ্বনবী|বিশ্ব নবী|সাহাবী|সাহাবা|আসহাবে|খোলাফা/.test(title)) {
    return 'Seerat';
  }
  if (/আকীদা|আক্বীদা|তাওহীদ|ঈমান|আল্লাহ|আখিরাত|ইসলাম পরিচিতি|ইসলামের বুনিয়াদ/.test(title)) {
    return 'Aqaid';
  }
  if (/ফিকহ|ফিকাহ|মাসআলা|ফতোয়া|যাকাত|হালাল|হারাম/.test(title)) {
    return 'Fiqh';
  }
  if (/নামাজ|নামায|সালাত|রোযা|রোজা|সিয়াম|হজ্জ|হজ্ব|যিকির|দোয়া|দোয়া|ইবাদত/.test(title)) {
    return 'Ibadah';
  }
  if (/দাওয়াত|দাওয়াহ|তাবলীগ|ইসলামী আন্দোলন|সংগঠন|কর্মী|সাথী|সদস্য/.test(title)) {
    return 'Dawah';
  }
  if (/অর্থনীতি|ব্যবসা|সুদ|ব্যাংক|বায়তুল মাল/.test(title)) {
    return 'Economy';
  }
  if (/ইতিহাস|রাষ্ট্র|খেলাফত|খিলাফত|রাজনীতি|সংবিধান|জিহাদ|মুসলিম বিশ্ব/.test(title)) {
    return 'State & History';
  }
  if (/জীবনী|স্মৃতি|চরিত|মওলানা|মাওলানা|সাইয়েদ|ইমাম|শহীদ/.test(title)) {
    return 'Biography';
  }
  if (/নারী|পরিবার|সমাজ|যুব|ছাত্র|চরিত্র|আখলাক|তাসাওউফ|আত্মশুদ্ধি|পরিশুদ্ধি/.test(title)) {
    return 'Family & Society';
  }
  if (t.includes('quran') || t.includes('tafsir')) return 'Quran & Tafseer';
  if (t.includes('bukhari') || t.includes('hadith')) return 'Hadith';
  return fallbackCategory || 'Islamic Books';
}

function normalizeUrlPath(raw) {
  if (!raw) return '';
  let trimmed = String(raw).trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://')) {
    trimmed = trimmed.replace('http://', 'https://');
  }
  if (!trimmed.startsWith('https://')) {
    const rel = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    trimmed = `https://icsbook.info${rel}`;
  }
  try {
    // Encode spaces & unicode cleanly without double-encoding already encoded URLs
    return encodeURI(decodeURI(trimmed));
  } catch {
    return encodeURI(trimmed);
  }
}

// 1. Scrape ALL ICSBook categories via details-json API
async function scrapeAllIcsBooks() {
  console.log('[scrape] Fetching all icsbook.info category listings...');
  const categories = [
    { path: 'alquran', cat: 'Quran & Tafseer' },
    { path: 'alhadis', cat: 'Hadith' },
    { path: 'school-syllabus', cat: 'Islamic Books' },
    { path: 'kormi-syllabus', cat: 'Dawah' },
    { path: 'sathi-syllabus', cat: 'Dawah' },
    { path: 'member-syllabus', cat: 'Islamic Books' },
    { path: 'higher-syllabus', cat: 'Islamic Books' },
    { path: 'others', cat: 'Islamic Books' },
  ];

  const idMap = new Map();
  for (const c of categories) {
    try {
      const res = await fetch(`https://icsbook.info/${c.path}`, {
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(15000),
      });
      const html = await res.text();
      const regex = /href="(?:https:\/\/icsbook\.info)?\/read-book\/(\d+)"[^>]*>([^<]+)<\/a>/gi;
      let m;
      while ((m = regex.exec(html)) !== null) {
        if (!idMap.has(m[1])) {
          idMap.set(m[1], { id: m[1], fallbackCat: c.cat });
        }
      }
    } catch (e) {
      console.error(`[scrape] Error fetching icsbook ${c.path}:`, e.message);
    }
  }

  const allIds = Array.from(idMap.values());
  console.log(`[scrape] Found ${allIds.length} total unique ICS read-book IDs. Resolving metadata via details-json...`);

  const resolved = await pMap(allIds, 12, async (entry) => {
    try {
      const res = await fetch(`https://icsbook.info/details-json/${entry.id}`, {
        headers: { ...BROWSER_HEADERS, Accept: 'application/json' },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || !data.book_title || !data.book_pdf) return null;

      const rawPdf = String(data.book_pdf).trim();
      if (!rawPdf.toLowerCase().includes('.pdf')) return null;

      const pdfUrl = normalizeUrlPath(rawPdf);
      // Verify PDF is actually reachable if it is an icsbook relative upload
      if (pdfUrl.startsWith('https://icsbook.info/')) {
        try {
          const check = await fetch(pdfUrl, {
            headers: { ...ML_HEADERS, Range: 'bytes=0-10' },
            signal: AbortSignal.timeout(8000),
          });
          check.body?.cancel();
          if (check.status !== 200 && check.status !== 206) return null;
          const ct = (check.headers.get('content-type') || '').toLowerCase();
          if (!ct.includes('pdf') && !ct.includes('octet-stream')) return null;
        } catch {
          return null;
        }
      }

      const coverUrl = data.book_image ? normalizeUrlPath(data.book_image) : '';
      const cleanTitle = String(data.book_title).replace(/\s+/g, ' ').trim();
      if (!cleanTitle) return null;

      const isEnglish = /^[a-z0-9\s\-:().,'&/]+$/i.test(cleanTitle);
      const category = classifyBanglaBook(cleanTitle, entry.fallbackCat);

      return {
        id: `ibook:ics_${entry.id}`,
        source: 'ibook',
        slug: `ics_${entry.id}`,
        title: cleanTitle,
        description: `${cleanTitle} (${category})`,
        language: isEnglish ? 'English' : 'বাংলা',
        languageCode: isEnglish ? 'en' : 'bn',
        category,
        coverUrl,
        pdfUrl,
        totalPages: 0,
        sourcePageUrl: `https://icsbook.info/read-book/${entry.id}`,
      };
    } catch {
      return null;
    }
  });

  const valid = resolved.filter(Boolean);
  console.log(`[scrape] Verified ${valid.length} ICS books with working PDFs!`);
  return valid;
}

// 2. Scrape Muslim Library across multiple English categories
async function scrapeMuslimLibrary() {
  console.log('[scrape] Fetching muslim-library.com across English categories...');
  const jobs = [
    { base: 'https://www.muslim-library.com/category/english/acts-of-worship/', cat: 'Ibadah', pages: [1, 2, 3, 4] },
    { base: 'https://www.muslim-library.com/category/english/translations-of-the-quran/', cat: 'Quran & Tafseer', pages: [1, 2, 3] },
    { base: 'https://www.muslim-library.com/category/english/contemporary-issues/', cat: 'Family & Society', pages: [1, 2, 3] },
    { base: 'https://www.muslim-library.com/category/english/edc-publications/', cat: 'Dawah', pages: [1, 2, 3] },
    { base: 'https://www.muslim-library.com/category/english/islam/', cat: 'General Islam', pages: [1, 2, 3, 4, 5, 6, 7, 8] },
  ];

  const pageItems = [];
  for (const job of jobs) {
    for (const p of job.pages) {
      try {
        const url = p === 1 ? `${job.base}?lang=English` : `${job.base}page/${p}/?lang=English`;
        const res = await fetch(url, { headers: ML_HEADERS, signal: AbortSignal.timeout(15000) });
        if (!res.ok) continue;
        const html = await res.text();
        const articles = html.split('<article');
        for (let i = 1; i < articles.length; i++) {
          const art = articles[i];
          const titleMatch = art.match(/<h3 class="book-card__title"><a href="([^"]+)">([^<]+)<\/a><\/h3>/i);
          const imgMatch = art.match(/<img class="cover__img" src="([^"]+)"/i);
          if (titleMatch) {
            pageItems.push({
              pageUrl: titleMatch[1].trim(),
              title: titleMatch[2]
                .replace(/&amp;/g, '&')
                .replace(/&#039;/g, "'")
                .replace(/&#8217;/g, "'")
                .replace(/&#8211;/g, '-')
                .trim(),
              cover: imgMatch ? imgMatch[1].trim() : '',
              cat: job.cat,
            });
          }
        }
      } catch {
        // ignore page fetch failure
      }
    }
  }

  // Deduplicate pageUrls before fetching book pages
  const uniqueMap = new Map();
  for (const item of pageItems) {
    if (!uniqueMap.has(item.pageUrl)) uniqueMap.set(item.pageUrl, item);
  }
  const uniqueItems = Array.from(uniqueMap.values());
  console.log(`[scrape] Found ${uniqueItems.length} Muslim Library listings. Resolving PDF URLs...`);

  const resolved = await pMap(uniqueItems, 8, async (item) => {
    try {
      const pageRes = await fetch(item.pageUrl, { headers: ML_HEADERS, signal: AbortSignal.timeout(10000) });
      if (!pageRes.ok) return null;
      const pageHtml = await pageRes.text();
      const pdfMatch = pageHtml.match(/https?:\/\/[^\s"'<>]+\.pdf/i);
      if (!pdfMatch) return null;
      const slug = item.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 50);
      return {
        id: `ibook:ml_${slug}`,
        source: 'ibook',
        slug: `ml_${slug}`,
        title: item.title,
        description: `${item.title} - Authentic English Islamic Book`,
        language: 'English',
        languageCode: 'en',
        category: item.cat,
        coverUrl: item.cover,
        pdfUrl: pdfMatch[0].trim(),
        totalPages: 0,
        sourcePageUrl: item.pageUrl,
      };
    } catch {
      return null;
    }
  });

  const valid = resolved.filter(Boolean);
  console.log(`[scrape] Verified ${valid.length} Muslim Library books!`);
  return valid;
}

// 3. Curated Archive.org Missing Volumes (খণ্ড) & Complete Classic Series
function getArchiveMissingVolumes() {
  const bnOrdinal = (n) => {
    const map = {
      1: '১ম',
      2: '২য়',
      3: '৩য়',
      4: '৪র্থ',
      5: '৫ম',
      6: '৬ষ্ঠ',
      7: '৭ম',
      8: '৮ম',
      9: '৯ম',
      10: '১০ম',
      11: '১১তম',
      12: '১২তম',
      13: '১৩তম',
      14: '১৪তম',
      15: '১৫তম',
      16: '১৬তম',
      17: '১৭তম',
      18: '১৮তম',
      19: '১৯তম',
    };
    return map[n] || `${n}তম`;
  };

  const books = [];

  // A) Sahih Al Muslim - Vol 2 (Missing gap between Vol 1 and Vol 3!)
  books.push({
    id: 'ibook:ia_sahih_muslim_en_vol2',
    source: 'ibook',
    slug: 'ia_sahih_muslim_en_vol2',
    title: 'Sahih Al Muslim - Vol 2',
    description: 'Sahih Muslim English & Arabic Vol 2 (Hadiths 1161-2262) - Darussalam',
    language: 'English',
    languageCode: 'en',
    category: 'Hadith',
    coverUrl: 'https://archive.org/services/img/sahih-muslim_202412',
    pdfUrl: 'https://archive.org/download/sahih-muslim_202412/Sahih%20Muslim%20Vol.%202%20-%201161-2262.pdf',
    totalPages: 0,
    sourcePageUrl: 'https://archive.org/details/sahih-muslim_202412',
  });

  // B) সহীহ মুসলিম বাংলা (১ম থেকে ৮ম খণ্ড - বাংলাদেশ ইসলামিক সেন্টার) — previously only খণ্ড ৪ existed!
  for (let i = 1; i <= 8; i++) {
    if (i === 4) continue; // Vol 4 is already in ibook catalog
    const pad = String(i).padStart(2, '0');
    books.push({
      id: `ibook:ia_sahih_muslim_bn_part_${pad}`,
      source: 'ibook',
      slug: `ia_sahih_muslim_bn_part_${pad}`,
      title: `সহীহ মুসলিম খন্ড ${bnOrdinal(i).replace(/[^\u09e6-\u09ef]/g, '') || i} - বাংলাদেশ ইসলামিক সেন্টার`,
      description: `সহীহ মুসলিম শরীফ বাংলা অনুবাদ (${bnOrdinal(i)} খণ্ড) - বাংলাদেশ ইসলামিক সেন্টার`,
      language: 'বাংলা',
      languageCode: 'bn',
      category: 'Hadith',
      coverUrl: 'https://archive.org/services/img/SahihMuslimbangla',
      pdfUrl: `https://archive.org/download/SahihMuslimbangla/Sahih%20Muslim%20(part%20${pad}).pdf`,
      totalPages: 0,
      sourcePageUrl: 'https://archive.org/details/SahihMuslimbangla',
    });
  }

  // C) তাফহীমুল কুরআন (১ম থেকে ১৮তম খণ্ড + বিষয় সূচী) — 19th khondo & 20th already in catalog
  books.push({
    id: 'ibook:ia_tafhim_bn_index',
    source: 'ibook',
    slug: 'ia_tafhim_bn_index',
    title: 'তাফহীমুল কুরআন – সূচীপত্র ও ভূমিকা',
    description: 'তাফহীমুল কুরআন সম্পূর্ণ খণ্ডের বিষয় সূচী',
    language: 'বাংলা',
    languageCode: 'bn',
    category: 'Quran & Tafseer',
    coverUrl: 'https://archive.org/services/img/TafhimulQuran_201512',
    pdfUrl: 'https://archive.org/download/TafhimulQuran_201512/Tafhimul%20Quran%20%5BIndex-%2000%5D.pdf',
    totalPages: 0,
    sourcePageUrl: 'https://archive.org/details/TafhimulQuran_201512',
  });
  for (let i = 1; i <= 18; i++) {
    const pad = String(i).padStart(2, '0');
    books.push({
      id: `ibook:ia_tafhim_bn_part_${pad}`,
      source: 'ibook',
      slug: `ia_tafhim_bn_part_${pad}`,
      title: `তাফহীমুল কুরআন (${bnOrdinal(i)} খণ্ড)`,
      description: `তাফহীমুল কুরআন (${bnOrdinal(i)} খণ্ড) - সাইয়েদ আবুল আ’লা মওদূদী`,
      language: 'বাংলা',
      languageCode: 'bn',
      category: 'Quran & Tafseer',
      coverUrl: 'https://archive.org/services/img/TafhimulQuran_201512',
      pdfUrl: `https://archive.org/download/TafhimulQuran_201512/Tafhimul%20Quran%20%5BPart-%20${pad}%5D.pdf`,
      totalPages: 0,
      sourcePageUrl: 'https://archive.org/details/TafhimulQuran_201512',
    });
  }

  // D) তাফসীরে জালালাইন (১ম থেকে ৭ম খণ্ড - বাংলা)
  for (let i = 1; i <= 7; i++) {
    books.push({
      id: `ibook:ia_jalalain_bn_part_${i}`,
      source: 'ibook',
      slug: `ia_jalalain_bn_part_${i}`,
      title: `তাফসীরে জালালাইন (${bnOrdinal(i)} খণ্ড - বাংলা)`,
      description: `কালজয়ী তাফসীর গ্রন্থ তাফসীরে জালালাইন (${bnOrdinal(i)} খণ্ড, বাংলা অনুবাদ ও টীকা)`,
      language: 'বাংলা',
      languageCode: 'bn',
      category: 'Quran & Tafseer',
      coverUrl: 'https://archive.org/services/img/TafsirJalalainBangla',
      pdfUrl: `https://archive.org/download/TafsirJalalainBangla/Tafsir%20Jalalain%20Bangla%20(Part-${i}).pdf`,
      totalPages: 0,
      sourcePageUrl: 'https://archive.org/details/TafsirJalalainBangla',
    });
  }

  // E) তাফসীরে তাওযীহুল কুরআন (১ম, ২য়, ৩য় খণ্ড - মুফতি তকী উসমানী)
  for (let i = 1; i <= 3; i++) {
    books.push({
      id: `ibook:ia_tawzeehul_bn_part_${i}`,
      source: 'ibook',
      slug: `ia_tawzeehul_bn_part_${i}`,
      title: `তাফসীরে তাওযীহুল কুরআন (${bnOrdinal(i)} খণ্ড)`,
      description: `সহজ সরল বাংলা তাফসীর গ্রন্থ তাওযীহুল কুরআন (${bnOrdinal(i)} খণ্ড) - শায়খুল ইসলাম মুফতি তকী উসমানী`,
      language: 'বাংলা',
      languageCode: 'bn',
      category: 'Quran & Tafseer',
      coverUrl: 'https://archive.org/services/img/tawzeehul',
      pdfUrl: `https://archive.org/download/tawzeehul/Tafseer-e-Tawzeehul-Quran-${i}.pdf`,
      totalPages: 0,
      sourcePageUrl: 'https://archive.org/details/tawzeehul',
    });
  }

  // F) আল-আদাবুল মুফরাদ (বাংলা - ইসলামিক ফাউন্ডেশন) — fills missing PDF for ics_154!
  books.push({
    id: 'ibook:ia_adabul_mufrad_bn',
    source: 'ibook',
    slug: 'ia_adabul_mufrad_bn',
    title: 'আল-আদাবুল মুফরাদ (ইসলামিক ফাউন্ডেশন)',
    description: 'ইমাম বুখারী (রহ.) সংকলিত শিষ্টাচার ও চরিত্র বিষয়ক হাদীস গ্রন্থ আল-আদাবুল মুফরাদ',
    language: 'বাংলা',
    languageCode: 'bn',
    category: 'Hadith',
    coverUrl: 'https://archive.org/services/img/AlAdabulMufradBanglaByIslamicFoundation',
    pdfUrl: 'https://archive.org/download/AlAdabulMufradBanglaByIslamicFoundation/Al-Adabul%20Mufrad%20(Bangla%20by%20Islamic%20Foundation).pdf',
    totalPages: 0,
    sourcePageUrl: 'https://archive.org/details/AlAdabulMufradBanglaByIslamicFoundation',
  });

  // G) Fiqh-us-Sunnah (Vol 1 - 5 Complete English)
  for (let i = 1; i <= 5; i++) {
    books.push({
      id: `ibook:ia_fiqh_us_sunnah_en_vol${i}`,
      source: 'ibook',
      slug: `ia_fiqh_us_sunnah_en_vol${i}`,
      title: `Fiqh-us-Sunnah Vol ${i}`,
      description: `Fiqh-us-Sunnah Volume ${i} by Sayyid Sabiq (English)`,
      language: 'English',
      languageCode: 'en',
      category: 'Fiqh',
      coverUrl: 'https://archive.org/services/img/fiqh-us-sunnah-1',
      pdfUrl: `https://archive.org/download/fiqh-us-sunnah-1/Fiqh-us-Sunnah${i}.pdf`,
      totalPages: 0,
      sourcePageUrl: 'https://archive.org/details/fiqh-us-sunnah-1',
    });
  }

  return books;
}

async function main() {
  console.log('[enrich] Reading existing catalog...');
  const existing = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  console.log(`[enrich] Current catalog count: ${existing.length}`);

  const [ics, muslim, archiveVols] = await Promise.all([
    scrapeAllIcsBooks(),
    scrapeMuslimLibrary(),
    Promise.resolve(getArchiveMissingVolumes()),
  ]);

  const existingIds = new Set(existing.map((b) => b.id));
  const existingPdfUrls = new Set(existing.map((b) => b.pdfUrl.toLowerCase()));
  const existingTitles = new Set(existing.map((b) => b.title.trim().toLowerCase()));

  const added = [];
  for (const b of [...archiveVols, ...ics, ...muslim]) {
    const pdfKey = b.pdfUrl.toLowerCase();
    const titleKey = b.title.trim().toLowerCase();
    if (!existingIds.has(b.id) && !existingPdfUrls.has(pdfKey) && !existingTitles.has(titleKey)) {
      existingIds.add(b.id);
      existingPdfUrls.add(pdfKey);
      existingTitles.add(titleKey);
      added.push(b);
    }
  }

  console.log(`[enrich] Newly collected unique books & missing volumes to add: ${added.length}`);
  const combined = [...existing, ...added];
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(combined, null, 2), 'utf8');
  console.log(`[enrich] Updated ${CATALOG_PATH} with ${combined.length} total books!`);
}

main().catch((e) => {
  console.error('[enrich] Fatal:', e);
  process.exit(1);
});
