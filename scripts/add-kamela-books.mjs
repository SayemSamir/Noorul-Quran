import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CATALOG_PATH = path.resolve(__dirname, '../data/ibook-catalog.json');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
const BASE = 'https://kamela.info';

const KAMELA_CAT_MAP = {
  '1': 'Quran & Tafseer', // Qur'an
  '5': 'Quran & Tafseer', // Tafsir
  '16': 'Quran & Tafseer', // Tajwid
  '32': 'Quran & Tafseer', // Ulum al-Qur'an
  '2': 'Hadith', // Sunnah & Hadith
  '7': 'Hadith', // Usul al-Hadith
  '10': 'Seerat', // Sirah
  '9': 'Seerat', // Mawlid
  '14': 'Aqaid', // Aqidah
  '33': 'Aqaid', // Kalam, Logic & Philosophy
  '39': 'Aqaid', // Refutations & Replies
  '17': 'Aqaid', // Response to Hindutva
  '3': 'Fiqh', // Fiqh
  '6': 'Fiqh', // Usul al-Fiqh
  '22': 'Fiqh', // Fatwa
  '23': 'Fiqh', // Inheritance (Fara'id)
  '20': 'Ibadah', // Salah, Fasting, Hajj & Zakat
  '21': 'Ibadah', // Dua & Dhikr
  '4': 'Tasawwuf', // Tasawwuf
  '24': 'Tasawwuf', // Akhlaq & Adab
  '27': 'Dawah', // Sermons & Admonition
  '28': 'Dawah', // Da'wah & Tabligh
  '11': 'Biography', // Biography
  '30': 'Biography', // Sahaba & Ahl al-Bayt
  '31': 'Biography', // Awliya & Mashayikh
  '13': 'Biography', // Legacy of Sayyid Ahmad Shaheed
  '29': 'Economy', // Economy, Politics & Society
  '8': 'State & History', // History
  '25': 'Family & Society', // Women & Family
  '26': 'Family & Society', // Children
  '19': 'General Islam', // Arabic Language & Literature
  '34': 'General Islam', // Arabic Grammar
  '35': 'General Islam', // Dictionaries & Reference
  '36': 'General Islam', // Madrasa Curriculum
  '37': 'General Islam', // Medicine & Science
  '38': 'General Islam', // Na't, Qasida & Poetry
  '15': 'Islamic Books', // Monthly Parwana
  '40': 'Islamic Books', // Periodicals & Magazines
  '18': 'Islamic Books', // Miscellaneous
  '-1': 'Islamic Books', // No subject assigned
};

function bnToEnDigits(s) {
  const map = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
  return String(s || '').replace(/[০-৯]/g, (d) => map[d] || d);
}

function decodeHtml(s) {
  return String(s || '')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#8211;/g, '–')
    .replace(/&#8217;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferCategory(catId, title = '') {
  if (catId && KAMELA_CAT_MAP[catId]) return KAMELA_CAT_MAP[catId];
  const s = String(title).toLowerCase();
  if (/quran|tafseer|tafsir|তাফসীর|তাফসির|তাফহীম|কুরআন|কোরআন/.test(s)) return 'Quran & Tafseer';
  if (/hadeeth|hadith|হাদীস|হাদিস|বুখারী|বুখারি|মুসলিম|তিরমিযী|তিরমিজি|আবু দাউদ|মাজাহ/.test(s)) return 'Hadith';
  if (/seerah|seerat|sirat|সীরাত|সিরাত|নবী|রাসূল|prophet/.test(s)) return 'Seerat';
  if (/aqeedah|aqidah|aqaid|creed|আকীদা|আকিদা|ঈমান|তাওহীদ/.test(s)) return 'Aqaid';
  if (/fiqh|fatwa|ফতোয়া|ফাতাওয়া|ফিকহ|মাসআলা/.test(s)) return 'Fiqh';
  if (/dua|dhikr|prayer|salah|fasting|zakat|hajj|দোয়া|নামাজ|নামায|রোজা|হজ|যাকাত/.test(s)) return 'Ibadah';
  if (/tasawwuf|akhlaq|তাসাউফ|আখলাক|আত্মশুদ্ধি/.test(s)) return 'Tasawwuf';
  if (/history|ইতিহাস/.test(s)) return 'State & History';
  if (/biography|sahaba|জীবনী|সাহাবা/.test(s)) return 'Biography';
  return 'Islamic Books';
}

async function fetchText(url, timeoutMs = 14000, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!r.ok) {
        if (attempt < retries && r.status >= 500) {
          await new Promise((res) => setTimeout(res, 400 * (attempt + 1)));
          continue;
        }
        throw new Error(`HTTP ${r.status}`);
      }
      return await r.text();
    } catch (e) {
      if (attempt < retries) {
        await new Promise((res) => setTimeout(res, 400 * (attempt + 1)));
        continue;
      }
      throw e;
    }
  }
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let idx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const cur = idx++;
      out[cur] = await fn(items[cur], cur);
    }
  });
  await Promise.all(workers);
  return out;
}

async function verifyPdfMagic(url, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': UA, Range: 'bytes=0-64' },
      signal: ctrl.signal,
    });
    if (!r.ok && r.status !== 206) return false;
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html') || ct.includes('application/json')) return false;
    const reader = r.body?.getReader();
    if (!reader) return ct.includes('application/pdf');
    let collected = new Uint8Array(0);
    while (collected.byteLength < 16) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      const merged = new Uint8Array(collected.byteLength + value.byteLength);
      merged.set(collected, 0);
      merged.set(value, collected.byteLength);
      collected = merged;
    }
    try { await reader.cancel(); } catch {}
    const head = Buffer.from(collected.slice(0, 16)).toString('ascii');
    return head.includes('%PDF-');
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    ctrl.abort();
  }
}

function parseCards(html, langCode, forcedCatId = '') {
  const items = [];
  const cardRe = /<a class="bcard" href="\/book\.php\?id=(\d+)">([\s\S]*?)<\/a>/g;
  for (const m of html.matchAll(cardRe)) {
    const id = m[1];
    const body = m[2];
    const titleMatch = body.match(/<span class="bc-title"[^>]*>([\s\S]*?)<\/span>/);
    const title = decodeHtml(titleMatch?.[1] || '');
    if (!title) continue;

    const authorMatch = body.match(/<span class="bc-author"[^>]*>([\s\S]*?)<\/span>/);
    const author = decodeHtml(authorMatch?.[1] || '');

    const imgMatch = body.match(/<img\s+src="([^"]+)"/i);
    let coverUrl = '';
    if (imgMatch && imgMatch[1]) {
      const rawImg = imgMatch[1].replace(/&amp;/g, '&');
      coverUrl = rawImg.startsWith('http') ? rawImg : `${BASE}${rawImg.startsWith('/') ? '' : '/'}${rawImg}`;
    }

    const metaMatch = body.match(/<span class="bc-meta">([\s\S]*?)<\/span>/);
    const metaText = decodeHtml(metaMatch?.[1] || '');
    const pageMatch = bnToEnDigits(metaText).match(/(\d+)\s*(?:পৃষ্ঠা|pages?)/i);
    const totalPages = pageMatch ? Number(pageMatch[1]) : 0;

    items.push({
      kamelaId: id,
      title,
      author,
      coverUrl,
      totalPages,
      langCode,
      catId: forcedCatId,
    });
  }
  return items;
}

function getMaxPage(html) {
  let maxP = 1;
  for (const m of html.matchAll(/(?:[?&]|&amp;)p=(\d+)/g)) {
    const p = Number(m[1]);
    if (p > maxP) maxP = p;
  }
  return maxP;
}

function getCategoryIds(html) {
  const selectMatch = html.match(/<select name="cat"[^>]*>([\s\S]*?)<\/select>/i);
  if (!selectMatch) return [];
  const ids = [];
  for (const m of selectMatch[1].matchAll(/<option value="([^"]+)"/g)) {
    if (m[1]) ids.push(m[1]);
  }
  return ids;
}

async function crawlLanguage(langCode) {
  console.log(`[kamela:${langCode}] Fetching index page 1...`);
  const p1Url = `${BASE}/books.php?q=&cat=&lang=${langCode}&sort=popular&p=1`;
  const p1Html = await fetchText(p1Url);
  const maxPage = getMaxPage(p1Html);
  const catIds = getCategoryIds(p1Html);
  console.log(`[kamela:${langCode}] maxPage=${maxPage}, categories=${catIds.length}`);

  const bookMap = new Map();
  for (const item of parseCards(p1Html, langCode)) {
    bookMap.set(item.kamelaId, item);
  }

  // 1) Crawl all unfiltered pages 2..maxPage so ZERO books are missed
  const pages = Array.from({ length: Math.max(0, maxPage - 1) }, (_, i) => i + 2);
  let donePages = 1;
  await mapLimit(pages, 10, async (p) => {
    try {
      const html = await fetchText(`${BASE}/books.php?q=&cat=&lang=${langCode}&sort=popular&p=${p}`);
      for (const item of parseCards(html, langCode)) {
        if (!bookMap.has(item.kamelaId)) bookMap.set(item.kamelaId, item);
      }
    } catch (e) {
      console.warn(`[kamela:${langCode}] Failed page ${p}: ${e.message}`);
    }
    donePages++;
    if (donePages % 40 === 0) console.log(`[kamela:${langCode}] Pages ${donePages}/${maxPage} (books=${bookMap.size})`);
  });
  console.log(`[kamela:${langCode}] Unfiltered crawl complete: ${bookMap.size} unique books`);

  // 2) Crawl category pages to assign accurate categories AND pick up any stragglers
  const catPageTasks = [];
  await mapLimit(catIds, 8, async (catId) => {
    try {
      const c1 = await fetchText(`${BASE}/books.php?q=&cat=${encodeURIComponent(catId)}&lang=${langCode}&sort=popular&p=1`);
      for (const item of parseCards(c1, langCode, catId)) {
        const existing = bookMap.get(item.kamelaId);
        if (!existing) bookMap.set(item.kamelaId, item);
        else if (!existing.catId || existing.catId === '-1' || existing.catId === '18') existing.catId = catId;
      }
      const cMax = getMaxPage(c1);
      for (let p = 2; p <= cMax; p++) catPageTasks.push({ catId, p });
    } catch {
      // ignore single category error
    }
  });

  if (catPageTasks.length > 0) {
    console.log(`[kamela:${langCode}] Fetching ${catPageTasks.length} category pagination pages for exact subjects...`);
    await mapLimit(catPageTasks, 10, async ({ catId, p }) => {
      try {
        const html = await fetchText(`${BASE}/books.php?q=&cat=${encodeURIComponent(catId)}&lang=${langCode}&sort=popular&p=${p}`);
        for (const item of parseCards(html, langCode, catId)) {
          const existing = bookMap.get(item.kamelaId);
          if (!existing) bookMap.set(item.kamelaId, item);
          else if (!existing.catId || existing.catId === '-1' || existing.catId === '18') existing.catId = catId;
        }
      } catch {
        // ignore
      }
    });
  }

  return Array.from(bookMap.values());
}

async function resolvePdfUrls(books) {
  console.log(`[kamela] Resolving authoritative PDF_URL via read.php for ${books.length} books...`);
  let done = 0;
  let noPdf = 0;
  let failed = 0;
  const resolved = await mapLimit(books, 18, async (b) => {
    try {
      const html = await fetchText(`${BASE}/read.php?id=${b.kamelaId}&mode=pdf`, 12000, 2);
      const pm = html.match(/PDF_URL\s*=\s*"([^"]*)"/);
      if (!pm || !pm[1]) {
        noPdf++;
        return null;
      }
      const rawPath = pm[1].replace(/\\\//g, '/').trim();
      if (!rawPath) {
        noPdf++;
        return null;
      }
      const fullPdfUrl = rawPath.startsWith('http')
        ? rawPath
        : `${BASE}${rawPath.startsWith('/') ? '' : '/'}${rawPath}`;

      // Verify path matches our proxy allowlist (/uploads/books/...pdf or /api/ia.php?id=...)
      const parsed = new URL(fullPdfUrl);
      const pLow = parsed.pathname.toLowerCase();
      if (!pLow.endsWith('.pdf') && pLow !== '/api/ia.php' && pLow !== '/download.php') {
        noPdf++;
        return null;
      }

      done++;
      if (done % 500 === 0) console.log(`[kamela] Resolved ${done}/${books.length}...`);

      const descParts = [
        b.author ? (b.langCode === 'bn' ? `লেখক: ${b.author}` : `Author: ${b.author}`) : '',
        b.totalPages > 0 ? (b.langCode === 'bn' ? `${b.totalPages} পৃষ্ঠা` : `${b.totalPages} pages`) : '',
      ].filter(Boolean);

      return {
        id: `kamela:${b.kamelaId}`,
        source: 'ibook',
        slug: `kamela-${b.kamelaId}`,
        title: b.title,
        description: descParts.join(' · ') || b.title,
        language: b.langCode === 'bn' ? 'বাংলা' : 'English',
        languageCode: b.langCode,
        category: inferCategory(b.catId, b.title),
        coverUrl: b.coverUrl,
        pdfUrl: fullPdfUrl,
        totalPages: b.totalPages,
        sourcePageUrl: `${BASE}/book.php?id=${b.kamelaId}`,
      };
    } catch {
      failed++;
      return null;
    }
  });

  const valid = resolved.filter(Boolean);
  console.log(`[kamela] Resolved ${valid.length} PDF books (noPdf=${noPdf}, failed=${failed}).`);
  return valid;
}

async function main() {
  const [bnBooks, enBooks] = await Promise.all([crawlLanguage('bn'), crawlLanguage('en')]);
  const allStubs = [...bnBooks, ...enBooks];
  console.log(`[kamela] Collected total stubs: bn=${bnBooks.length}, en=${enBooks.length}, sum=${allStubs.length}`);

  const resolvedBooks = await resolvePdfUrls(allStubs);

  // Spot-verify a representative sample of 20 /uploads/books/ + 20 /api/ia.php PDFs
  const localSample = resolvedBooks.filter((b) => !b.pdfUrl.includes('/api/ia.php')).slice(0, 20);
  const iaSample = resolvedBooks.filter((b) => b.pdfUrl.includes('/api/ia.php')).slice(0, 20);
  const sampleChecks = await mapLimit([...localSample, ...iaSample], 8, async (b) => ({
    id: b.id,
    url: b.pdfUrl,
    ok: await verifyPdfMagic(b.pdfUrl),
  }));
  const okCount = sampleChecks.filter((x) => x.ok).length;
  console.log(`[kamela] Sample %PDF- verification: ${okCount}/${sampleChecks.length} passed.`);
  for (const s of sampleChecks.filter((x) => !x.ok)) {
    console.warn(`[kamela] Failed sample: ${s.id} -> ${s.url}`);
  }

  // Merge into catalog cleanly with deduplication
  const existing = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const seenIds = new Set(existing.map((b) => b.id));
  const seenPdfs = new Set(existing.map((b) => b.pdfUrl));
  const seenTitles = new Set(
    existing.map((b) => `${b.languageCode}:${b.title.toLowerCase().replace(/\s+/g, ' ').trim()}`)
  );

  let added = 0;
  let skippedDup = 0;
  for (const book of resolvedBooks) {
    const titleKey = `${book.languageCode}:${book.title.toLowerCase().replace(/\s+/g, ' ').trim()}`;
    if (seenIds.has(book.id) || seenPdfs.has(book.pdfUrl) || seenTitles.has(titleKey)) {
      skippedDup++;
      continue;
    }
    seenIds.add(book.id);
    seenPdfs.add(book.pdfUrl);
    seenTitles.add(titleKey);
    existing.push(book);
    added++;
  }

  fs.writeFileSync(CATALOG_PATH, JSON.stringify(existing) + '\n', 'utf8');
  console.log(`[merge] Added ${added} Kamela books (skipped ${skippedDup} duplicates). Total catalog: ${existing.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
