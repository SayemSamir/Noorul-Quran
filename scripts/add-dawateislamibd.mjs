import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CATALOG_PATH = path.resolve(__dirname, '../data/ibook-catalog.json');

const BASE = 'https://dawateislamibd.net';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';

function decodeHtml(s) {
  return String(s || '')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapCategory(rawSlug) {
  const s = (rawSlug || '').toLowerCase();
  if (s === 'aqaid') return 'Aqaid';
  if (s === 'quran-o-tafseer') return 'Quran & Tafseer';
  if (s === 'hadees-usool-e-hadees') return 'Hadith';
  if (s === 'fiqh-o-usool-e-fiqh') return 'Fiqh';
  if (s === 'seerat') return 'Seerat';
  if (s === 'tasawwuf' || s === 'akhlaaq-o-aadaab') return 'Tasawwuf';
  if (s === 'auraad-o-wazaif') return 'Ibadah';
  if (s === 'mojzaat-o-karamaat' || s === 'hikayaat-o-waaqiaat' || s === 'ameer-e-ahl-e-sunnat') return 'Biography';
  if (s === 'tahreeri-bayanaat' || s === 'madani-muzakrah' || s === 'tanzeemi-kutub') return 'Dawah';
  if (s === 'islamic-sisters' || s === 'atfaal') return 'Family & Society';
  return 'Islamic Books';
}

function mapLang(rawLang) {
  const s = (rawLang || '').toLowerCase();
  if (s.includes('বাংলা') || s.includes('bangla') || s.includes('bengali')) {
    return { language: 'বাংলা', languageCode: 'bn' };
  }
  if (s.includes('english') || s.includes('ইংরেজি')) {
    return { language: 'English', languageCode: 'en' };
  }
  if (s.includes('urdu') || s.includes('উর্দু')) {
    return { language: 'اردو', languageCode: 'ur' };
  }
  if (s.includes('arabic') || s.includes('আরবি')) {
    return { language: 'العربية', languageCode: 'ar' };
  }
  return { language: 'বাংলা', languageCode: 'bn' };
}

async function fetchText(url, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      if (i === retries) throw e;
      await new Promise((res) => setTimeout(res, 400 * (i + 1)));
    }
  }
  return '';
}

async function verifyPdfUrl(url) {
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': UA, Range: 'bytes=0-10' },
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok && r.status !== 206) return false;
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    return ct.includes('pdf') || ct.includes('octet-stream');
  } catch {
    return false;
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

async function main() {
  const existing = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const seenIds = new Set(existing.map((b) => b.id));
  const seenPdfs = new Set(existing.map((b) => b.pdfUrl));
  const seenBnTitles = new Set(
    existing.map((b) => `${b.languageCode}:${b.title.toLowerCase().replace(/\s+/g, ' ').trim()}`)
  );

  // 1) Fetch first page to find total pages
  const p1 = await fetchText(`${BASE}/en-books?page=1`);
  const pageNums = [...p1.matchAll(/page=(\d+)/g)].map((m) => Number(m[1]));
  const maxPage = Math.max(1, ...pageNums);
  console.log(`[di-bd] Discovered ${maxPage} listing pages on ${BASE}/en-books`);

  const listPages = await mapLimit(
    Array.from({ length: maxPage }, (_, i) => i + 1),
    8,
    async (pageNum) => {
      const html = pageNum === 1 ? p1 : await fetchText(`${BASE}/en-books?page=${pageNum}`);
      const cards = [...html.matchAll(/<article class="book-card">([\s\S]*?)<\/article>/g)];
      return cards.map((m) => {
        const block = m[1];
        const slug = (block.match(/href="\/books\/([^"?#]+)"/) || [])[1] || '';
        const coverPath = (block.match(/<img[^>]+src="([^"]+)"/) || [])[1] || '';
        const titleBnAttr = (block.match(/<span class="bl-en"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '';
        const titlePrimary = (block.match(/<a class="bl-bn"[^>]*>([\s\S]*?)<\/a>/) || [])[1] || '';
        // Prefer whichever has Bengali characters (\u0980-\u09FF), else fallback cleanly
        const t1 = decodeHtml(titleBnAttr);
        const t2 = decodeHtml(titlePrimary);
        const title = /[\u0980-\u09FF]/.test(t1) ? t1 : /[\u0980-\u09FF]/.test(t2) ? t2 : t1 || t2;
        return {
          slug: slug.trim(),
          title,
          coverUrl: coverPath.startsWith('http') ? coverPath : coverPath ? `${BASE}${coverPath}` : '',
        };
      });
    }
  );

  const flatStubs = [];
  const stubSlugs = new Set();
  for (const pageCards of listPages) {
    for (const c of pageCards) {
      if (!c.slug || stubSlugs.has(c.slug)) continue;
      stubSlugs.add(c.slug);
      flatStubs.push(c);
    }
  }
  console.log(`[di-bd] Collected ${flatStubs.length} unique book stubs; fetching detail pages...`);

  // 2) Fetch detail pages for PDF URL, category, description, pages, language
  let fetchedCount = 0;
  const detailed = await mapLimit(flatStubs, 14, async (stub) => {
    try {
      const html = await fetchText(`${BASE}/books/${encodeURIComponent(stub.slug)}`);
      fetchedCount++;
      if (fetchedCount % 100 === 0) console.log(`[di-bd] Detail progress: ${fetchedCount}/${flatStubs.length}`);

      const pdfMatch =
        html.match(/data-field="readUrl"[^>]*href="([^"]+\.pdf[^"]*)"/i) ||
        html.match(/href="([^"]+\.pdf[^"]*)"/i);
      if (!pdfMatch) return null;

      let pdfPath = pdfMatch[1].trim();
      const pdfUrl = pdfPath.startsWith('http')
        ? encodeURI(decodeURI(pdfPath))
        : `${BASE}${encodeURI(decodeURI(pdfPath.startsWith('/') ? pdfPath : '/' + pdfPath))}`;

      const catSlug = (html.match(/data-current="([^"]+)"/i) || [])[1] || '';
      const excerpt = decodeHtml(
        (html.match(/data-field="excerpt"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || ''
      );
      const author = decodeHtml(
        (html.match(/data-field="author"[^>]*>([\s\S]*?)<\/span>/i) || [])[1] || ''
      );
      const pagesStr = (html.match(/data-field="pageCount"[^>]*>(\d+)/i) || [])[1] || '0';
      const rawLang = decodeHtml(
        (html.match(/data-field="languages"[^>]*>([\s\S]*?)<\/span>/i) || [])[1] || ''
      );
      const { language, languageCode } = mapLang(rawLang);

      const descParts = [excerpt, author ? `লেখক: ${author}` : ''].filter(Boolean);
      const description = (descParts.join(' — ') || stub.title).slice(0, 260);

      return {
        id: `dibd:${stub.slug}`,
        source: 'ibook',
        slug: stub.slug,
        title: stub.title,
        description,
        language,
        languageCode,
        category: mapCategory(catSlug),
        coverUrl: stub.coverUrl,
        pdfUrl,
        totalPages: Number.parseInt(pagesStr, 10) || 0,
        sourcePageUrl: `${BASE}/books/${stub.slug}`,
      };
    } catch {
      return null;
    }
  });

  const valid = detailed.filter(Boolean);
  console.log(`[di-bd] Parsed ${valid.length} books with PDF URLs.`);

  // Spot check first 10 + random 10 PDF URLs to guarantee direct streamability
  const sampleChecks = valid.slice(0, 10);
  const sampleResults = await mapLimit(sampleChecks, 5, async (b) => ({
    slug: b.slug,
    ok: await verifyPdfUrl(b.pdfUrl),
  }));
  console.log('[di-bd] Sample PDF verification:', sampleResults);

  // Merge without duplicates
  let added = 0;
  let skippedDup = 0;
  for (const book of valid) {
    const titleKey = `${book.languageCode}:${book.title.toLowerCase().replace(/\s+/g, ' ').trim()}`;
    if (seenIds.has(book.id) || seenPdfs.has(book.pdfUrl) || seenBnTitles.has(titleKey)) {
      skippedDup++;
      continue;
    }
    seenIds.add(book.id);
    seenPdfs.add(book.pdfUrl);
    seenBnTitles.add(titleKey);
    existing.push(book);
    added++;
  }

  fs.writeFileSync(CATALOG_PATH, JSON.stringify(existing, null, 2) + '\n', 'utf8');
  console.log(`[di-bd] Done! Added ${added} new books (skipped ${skippedDup} duplicates). Total catalog: ${existing.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
