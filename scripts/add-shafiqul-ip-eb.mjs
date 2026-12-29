import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CATALOG_PATH = path.resolve(__dirname, '../data/ibook-catalog.json');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';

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

function mapCategoryGeneric(rawCat, title = '') {
  const s = `${rawCat || ''} ${title || ''}`.toLowerCase();
  if (/quran|tafseer|tafsir|তাফসীর|তাফহীম|কুরআন|কোরআন/.test(s)) return 'Quran & Tafseer';
  if (/hadeeth|hadith|হাদীস|হাদিস|বুখারী|মুসলিম|তিরমিযী|আবু দাউদ/.test(s)) return 'Hadith';
  if (/seerah|seerat|সীরাত|নবী|রাসূল|prophet|muhammad/.test(s)) return 'Seerat';
  if (/aqeedah|aqaid|aqidah|creed|আকীদা|আকাইদ|তাওহীদ|ঈমান/.test(s)) return 'Aqaid';
  if (/fiqh|jurisprudence|ফিকহ|মাসআলা|ফতোয়া|ফাতাওয়া/.test(s)) return 'Fiqh';
  if (/supplication|ibadah|dua|prayer|salah|fasting|zakat|hajj|দোয়া|নামাজ|রোজা|হজ্জ|যাকাত/.test(s)) return 'Ibadah';
  if (/tasawwuf|sufism|sufi|tazkiya|spirituality|heart|তাসাউফ|আত্মশুদ্ধি|আখলাক|চরিত্র/.test(s)) return 'Tasawwuf';
  if (/economics|economy|অর্থনীতি|ব্যাংকিং/.test(s)) return 'Economy';
  if (/political|state|history|ইতিহাস|রাষ্ট্র|খেলাফত|খিলাফত/.test(s)) return 'State & History';
  if (/woman|conjugal|family|kids|নারী|পরিবার|দাম্পত্য|শিশু/.test(s)) return 'Family & Society';
  if (/movement|organization|সংগঠন|আন্দোলন/.test(s)) return 'Movement & Org';
  if (/biography|জীবনী|সাহাবা|সাহাবী/.test(s)) return 'Biography';
  if (/dawah|islam q&a|দাওয়াত|দাওয়াহ/.test(s)) return 'Dawah';
  if (/english/.test((rawCat || '').toLowerCase())) return 'General Islam';
  return 'Islamic Books';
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

/**
 * Checks that a URL actually serves %PDF- bytes without downloading the whole file.
 */
async function verifyPdfMagic(url, timeoutMs = 18000, retries = 1) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': UA, Range: 'bytes=0-64' },
        signal: ctrl.signal,
      });
      if (!r.ok && r.status !== 206) {
        ctrl.abort();
        if (attempt < retries) continue;
        return false;
      }
      const ct = (r.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html') || ct.includes('application/json')) {
        ctrl.abort();
        return false;
      }
      if (ct.includes('application/pdf')) {
        ctrl.abort();
        return true;
      }
      const reader = r.body?.getReader();
      if (!reader) {
        ctrl.abort();
        return false;
      }
      let collected = new Uint8Array(0);
      while (collected.byteLength < 16) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        const merged = new Uint8Array(collected.byteLength + value.byteLength);
        merged.set(collected, 0);
        merged.set(value, collected.byteLength);
        collected = merged;
      }
      try {
        await reader.cancel();
      } catch {
        // ignore cancel
      }
      const head = Buffer.from(collected.slice(0, 16)).toString('ascii');
      return head.includes('%PDF-');
    } catch {
      if (attempt < retries) {
        await new Promise((res) => setTimeout(res, 500 * (attempt + 1)));
        continue;
      }
      return false;
    } finally {
      clearTimeout(timer);
      ctrl.abort();
    }
  }
  return false;
}

async function fetchText(url, timeoutMs = 12000) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return await r.text();
}

// 1) library.shafiqul.org (full catalog + category/quran-and-tafseer)
async function collectShafiqul() {
  console.log('[shafiqul] Fetching /api/library/books ...');
  const res = JSON.parse(await fetchText('https://library.shafiqul.org/api/library/books', 20000));
  const books = res.books || [];
  const digital = books.filter((b) => Boolean(b.ebook));
  console.log(`[shafiqul] Total books=${books.length}, digital ebooks=${digital.length}`);

  // Step 1: fast HTML check on /read/{ebook}/pdf (concurrency 10)
  const pdfCandidates = (
    await mapLimit(digital, 10, async (b) => {
      try {
        const html = await fetchText(
          `https://library.shafiqul.org/read/${encodeURIComponent(b.ebook)}/pdf`,
          12000
        );
        const idMatch = html.match(/ID\s*=\s*["']([a-zA-Z0-9_-]{15,})["']/);
        if (!idMatch) return null;
        return { b, driveId: idMatch[1] };
      } catch {
        return null;
      }
    })
  ).filter(Boolean);
  console.log(`[shafiqul] Found ${pdfCandidates.length} books with PDF endpoints; verifying gently...`);

  // Step 2: gentle verification (concurrency 4) so Drive proxy never throttles
  let done = 0;
  const resolved = await mapLimit(pdfCandidates, 4, async ({ b, driveId }) => {
    const pdfUrl = `https://library.shafiqul.org/api/ebook/file/${driveId}?proxy=1&dl=1`;
    const ok = await verifyPdfMagic(pdfUrl, 20000, 2);
    done++;
    if (done % 30 === 0) console.log(`[shafiqul] Verified ${done}/${pdfCandidates.length}...`);
    if (!ok) return null;

    const title = decodeHtml(b.title || b.titleEn);
    const isBn = /[\u0980-\u09FF]/.test(title);
    const coverUrl = b.cover
      ? b.cover.startsWith('http')
        ? b.cover
        : `https://library.shafiqul.org${b.cover}`
      : '';

    const descParts = [
      b.author ? (isBn ? `লেখক: ${b.author}` : `Author: ${b.author}`) : '',
      b.publisher ? (isBn ? `প্রকাশনা: ${b.publisher}` : `Publisher: ${b.publisher}`) : '',
      b.titleEn && isBn ? b.titleEn : '',
    ].filter(Boolean);

    return {
      id: `shafiqul:${b.id || b.ebook}`,
      source: 'ibook',
      slug: b.slug || b.ebook,
      title,
      description: descParts.join(' · ').slice(0, 260) || title,
      language: isBn ? 'বাংলা' : 'English',
      languageCode: isBn ? 'bn' : 'en',
      category: mapCategoryGeneric(b.category, title),
      coverUrl,
      pdfUrl,
      totalPages: 0,
      sourcePageUrl: `https://library.shafiqul.org/book/${encodeURIComponent(b.slug || b.ebook)}`,
    };
  });

  const valid = resolved.filter(Boolean);
  console.log(`[shafiqul] Verified ${valid.length} working PDFs.`);
  return valid;
}

// 2) islamiceboi.com
async function collectIslamiceboi() {
  console.log('[islamiceboi] Fetching WordPress posts ...');
  const posts = JSON.parse(
    await fetchText('https://islamiceboi.com/wp-json/wp/v2/posts?per_page=100&_embed=1', 15000)
  );
  console.log(`[islamiceboi] Fetched ${posts.length} posts.`);

  const results = await mapLimit(posts, 5, async (p) => {
    const content = p.content?.rendered || '';
    const gdMatch = content.match(
      /https?:\/\/drive\.google\.com\/(?:file\/d\/|uc\?[^\s"'<>]*id=)([a-zA-Z0-9_-]{15,})/i
    );
    const directPdfMatch = content.match(/https?:\/\/[^\s"'<>]+\.pdf/i);
    let pdfUrl = '';
    if (directPdfMatch) {
      pdfUrl = directPdfMatch[0];
    } else if (gdMatch) {
      pdfUrl = `https://drive.google.com/uc?export=download&id=${gdMatch[1]}`;
    } else {
      return null;
    }

    const ok = await verifyPdfMagic(pdfUrl, 15000, 1);
    if (!ok) return null;

    const rawTitle = decodeHtml(p.title?.rendered || '');
    const title = rawTitle
      .replace(/\s*\(?(?:PDF\s*)?Islamic\s*Bangla\s*Boi\)?/gi, '')
      .replace(/\s*-?\s*বাংলা ইসলামিক ই বই.*/i, '')
      .replace(/\s*Islamic\s*E-?\s*Book.*/i, '')
      .trim() || rawTitle;

    const coverFromEmbed = p._embedded?.['wp:featuredmedia']?.[0]?.source_url || '';
    const coverFromContent =
      (content.match(/<img[^>]+src="(https?:\/\/[^"]+\.(?:webp|jpe?g|png)[^"]*)"/i) || [])[1] ||
      '';
    const coverUrl = coverFromEmbed || coverFromContent;

    const isBn = /[\u0980-\u09FF]/.test(title);
    const desc = decodeHtml(p.excerpt?.rendered || content).slice(0, 240);

    return {
      id: `islamiceboi:${p.id}`,
      source: 'ibook',
      slug: p.slug || String(p.id),
      title,
      description: desc || title,
      language: isBn ? 'বাংলা' : 'English',
      languageCode: isBn ? 'bn' : 'en',
      category: mapCategoryGeneric('', title),
      coverUrl,
      pdfUrl,
      totalPages: 0,
      sourcePageUrl: p.link || `https://islamiceboi.com/?p=${p.id}`,
    };
  });

  const valid = results.filter(Boolean);
  console.log(`[islamiceboi] Verified ${valid.length} working PDFs.`);
  return valid;
}

// 3) islamicpublishing.org (/books/en and /books/bn)
async function collectIslamicPublishing() {
  console.log('[islamicpublishing] Collecting /books/en and /books/bn ...');
  const stubs = [];
  const seenUrls = new Set();

  for (const langCode of ['en', 'bn']) {
    for (let page = 1; page <= 10; page++) {
      const html = await fetchText(
        `https://islamicpublishing.org/books/${langCode}?limit=48&page=${page}`,
        12000
      );
      const links = [
        ...html.matchAll(
          /<div class="store-header">\s*<a href="(https:\/\/islamicpublishing\.org\/[^"]+)">\s*<figure[^>]*>\s*<img[^>]+src="([^"]+)"[^>]+alt="([^"]*)"/gi
        ),
      ];
      if (links.length === 0) break;
      let newOnPage = 0;
      for (const m of links) {
        const detailUrl = m[1];
        if (seenUrls.has(detailUrl)) continue;
        seenUrls.add(detailUrl);
        newOnPage++;
        const coverPath = m[2];
        const coverUrl = coverPath.startsWith('http')
          ? coverPath
          : `https://islamicpublishing.org${coverPath.startsWith('/') ? '' : '/'}${coverPath}`;
        stubs.push({
          detailUrl,
          coverUrl,
          title: decodeHtml(m[3]),
          langCode,
        });
      }
      if (newOnPage === 0 || links.length < 48) break;
    }
  }
  console.log(`[islamicpublishing] Found ${stubs.length} book stubs; resolving & verifying PDFs...`);

  let done = 0;
  const resolved = await mapLimit(stubs, 4, async (st) => {
    try {
      const det = await fetchText(st.detailUrl, 12000);
      const titleMatch = det.match(/<h1 class="product-title[^>]*>([\s\S]*?)<\/h1>/i);
      const title = decodeHtml(titleMatch?.[1] || st.title);
      const readMatch = det.match(/href="(https:\/\/islamicpublishing\.org\/read\/[^"]+)"/i);
      if (!readMatch) return null;
      const pdfUrl = readMatch[1];

      const ok = await verifyPdfMagic(pdfUrl, 20000, 1);
      done++;
      if (done % 25 === 0) console.log(`[islamicpublishing] Checked ${done}/${stubs.length}...`);
      if (!ok) return null;

      const authors = [
        ...det.matchAll(/href="https:\/\/islamicpublishing\.org\/authors\/[^"]+">([^<]+)<\/a>/gi),
      ]
        .map((x) => decodeHtml(x[1]))
        .filter(Boolean);
      const desc = decodeHtml(
        (det.match(/<meta name="description" content="([^"]+)"/i) || [])[1] || ''
      );
      const slug = decodeURIComponent(st.detailUrl.split('/').pop() || '');

      return {
        id: `ipub:${st.langCode}:${slug}`,
        source: 'ibook',
        slug,
        title,
        description:
          [authors.length ? `Author: ${authors.join(', ')}` : '', desc]
            .filter(Boolean)
            .join(' · ')
            .slice(0, 260) || title,
        language: st.langCode === 'bn' ? 'বাংলা' : 'English',
        languageCode: st.langCode,
        category: mapCategoryGeneric('', `${title} ${desc}`),
        coverUrl: st.coverUrl,
        pdfUrl,
        totalPages: 0,
        sourcePageUrl: st.detailUrl,
      };
    } catch {
      return null;
    }
  });

  const valid = resolved.filter(Boolean);
  console.log(`[islamicpublishing] Verified ${valid.length} working PDFs.`);
  return valid;
}

async function main() {
  const existing = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const seenIds = new Set(existing.map((b) => b.id));
  const seenPdfs = new Set(existing.map((b) => b.pdfUrl));
  const seenTitles = new Set(
    existing.map((b) => `${b.languageCode}:${b.title.toLowerCase().replace(/\s+/g, ' ').trim()}`)
  );

  const [shafiqul, eb, ipub] = await Promise.all([
    collectShafiqul(),
    collectIslamiceboi(),
    collectIslamicPublishing(),
  ]);

  let added = 0;
  let skippedDup = 0;
  for (const book of [...shafiqul, ...eb, ...ipub]) {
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
  console.log(`[merge] Added ${added} verified books (skipped ${skippedDup} duplicates). Total catalog: ${existing.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
