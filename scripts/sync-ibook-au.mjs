import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, 'data', 'ibook-catalog.json');
const MENU_OUT_PATH = path.join(ROOT, 'data', 'ibook-sections.json');
const FILESUSR_BASE = 'https://230644f6-3b38-4f58-aa5c-94b47d6c33fd.filesusr.com/ugd/';
const WIXSTATIC_BASE = 'https://static.wixstatic.com/media/';
const UA = 'Mozilla/5.0';

// Skip non-book system pages
const SKIP_SLUGS = new Set([
  'contact',
  'members',
  'blog',
  'services-4',
  'profile',
  'account',
]);

// Known author pages on ibook.au -> author display name
const AUTHOR_BY_SLUG = {
  'abul-ala-moududi': 'মাওলানা সাইয়েদ আবুল আ‘লা মওদূদী',
  'abdullah-jahangir': 'ড. খোন্দকার আব্দুল্লাহ জাহাঙ্গীর',
  'abdullah-azzam': 'ড. আব্দুল্লাহ আযযাম',
  'allamayousufalkardawi': 'আল্লামা ইউসুফ আল কারযাভী',
  'delwarhossainsayeedi': 'আল্লামা দেলাওয়ার হোসাইন সাঈদী',
  'golam-azam': 'অধ্যাপক গোলাম আযম',
  'maulana-abdur-rahim': 'মাওলানা আব্দুর রহীম',
  'motiur-rahman-nizami': 'মাওলানা মতিউর রহমান নিজামী',
  'shamsunnahar-nizami': 'শামসুন্নাহার নিজামী',
  'syfullahkhaled': 'সাইফুল্লাহ খালেদ',
};

// Map ibook.au slug / section label to Noorul Quran's 25-category taxonomy
function mapCategory(slug, sectionTitle, parentTitle, bookTitle) {
  const hay = `${slug} ${sectionTitle} ${parentTitle} ${bookTitle}`.toLowerCase();
  if (/tafhim|tafsir|তাফসীর|তাফহীম|ফি যিলালিল/.test(hay)) {
    return { cat: 'Quran & Tafseer', category25: 'quran-tafsir', subcategory: 'tafsir' };
  }
  if (/tajweed|তাজবীদ/.test(hay)) {
    return { cat: 'Quran & Tafseer', category25: 'quran-tafsir', subcategory: 'tajweed' };
  }
  if (/wordbyword|meaningofquran|wordmeaning|othersmeaning|studyofquran|darsulquran|অভিধান|অধ্যায়ন|দারসুল কোরআন|কোরআন/.test(hay)) {
    return { cat: 'Quran & Tafseer', category25: 'quran-tafsir', subcategory: 'ulum-quran' };
  }
  if (/bukhari|muslim|muatta|tirmidhi|tirmi|abu.?daw|তিরমিযী|আবু দাঊদ|হাদীস|hadith|darsulhadith/.test(hay)) {
    return { cat: 'Hadith & Sunnah', category25: 'hadith-sunnah', subcategory: 'sihah-sittah' };
  }
  if (/seerah|সীরাত|নবী|রাসূল/.test(hay)) {
    return { cat: 'Seerat', category25: 'seerat-nabi', subcategory: 'prophetic-biography' };
  }
  if (/blank-22|সাহাবী/.test(hay)) {
    return { cat: 'Sahaba & History', category25: 'sahaba-salaf', subcategory: 'sahaba-biographies' };
  }
  if (/blank-23|তাবেয়ী/.test(hay)) {
    return { cat: 'Sahaba & History', category25: 'sahaba-salaf', subcategory: 'tabieen' };
  }
  if (/blank-25|মনিষী/.test(hay)) {
    return { cat: 'Biography & History', category25: 'islamic-history', subcategory: 'scholars-biographies' };
  }
  if (/historyandpolitics|বাংলাদেশের রাজনীতি/.test(hay)) {
    return { cat: 'History & Politics', category25: 'islamic-history', subcategory: 'bengal-history' };
  }
  if (/aqida|আক্বীদাহ|আকীদাহ/.test(hay)) {
    return { cat: 'Aqeedah & Iman', category25: 'aqeedah-iman', subcategory: 'fundamentals' };
  }
  if (/ibadah|ইবাদত|নামাজ|সালাত|রোজা|যাকাত|হজ/.test(hay)) {
    return { cat: 'Ibadah & Worship', category25: 'fiqh-masala', subcategory: 'ibadah' };
  }
  if (/fiqh|ফিকহ|মাসআলা/.test(hay)) {
    return { cat: 'Fiqh & Masail', category25: 'fiqh-masala', subcategory: 'general-fiqh' };
  }
  if (/finance|অর্থনীতি|ইকোনমি|ব্যাংক/.test(hay)) {
    return { cat: 'Islamic Economics', category25: 'islamic-economy', subcategory: 'finance' };
  }
  if (/islamistate|রাষ্ট্র/.test(hay)) {
    return { cat: 'Islamic State & Society', category25: 'islamic-politics', subcategory: 'state' };
  }
  if (/sociallife|সমাজ|পরিবার/.test(hay)) {
    return { cat: 'Family & Society', category25: 'family-society', subcategory: 'social-life' };
  }
  if (/dawah|দাওয়াহ|দাওয়াত/.test(hay)) {
    return { cat: 'Dawah & Tabligh', category25: 'dawah-tabligh', subcategory: 'methodology' };
  }
  if (/islamicmovement|আন্দোলন/.test(hay)) {
    return { cat: 'Islamic Movement', category25: 'islamic-movement', subcategory: 'movement-thought' };
  }
  if (/islamicorganization|সংগঠন/.test(hay)) {
    return { cat: 'Islamic Movement', category25: 'islamic-movement', subcategory: 'organization' };
  }
  if (/islamandothers|অন্যান্য ধর্ম/.test(hay)) {
    return { cat: 'Comparative Religion', category25: 'comparative-religion', subcategory: 'general' };
  }
  if (/syllabus|ipdc|usa-boys|usa-english|recommended-book|অষ-ট-র-ল-য়|ব-ল-স-ল-ব-স|উত-তর-আম-র-ক/.test(hay)) {
    return { cat: 'Syllabus & Study', category25: 'education-syllabus', subcategory: 'study-syllabus' };
  }
  if (/note-|booknote|বই-ন-ট|নোট/.test(hay)) {
    return { cat: 'Book Notes', category25: 'education-syllabus', subcategory: 'book-notes' };
  }
  return { cat: 'Islamic Literature', category25: 'general-islamic', subcategory: 'general' };
}

function detectLanguage(title, slug, sectionTitle) {
  const hasBangla = /[\u0980-\u09FF]/.test(title);
  if (hasBangla) return { language: 'বাংলা', languageCode: 'bn' };
  const hay = `${title} ${slug} ${sectionTitle}`.toLowerCase();
  if (/eng|english|australia|usa-english|syllabus-member-eng|syllabus-am-eng/.test(hay) && !hasBangla) {
    return { language: 'English', languageCode: 'en' };
  }
  if (/[\u0600-\u06FF]/.test(title) && !hasBangla) {
    return { language: 'العربية', languageCode: 'ar' };
  }
  return hasBangla
    ? { language: 'বাংলা', languageCode: 'bn' }
    : { language: 'English', languageCode: 'en' };
}

function cleanTitle(raw, docName) {
  let t = String(raw || '')
    .replace(/\u200B/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!t || /^image$/i.test(t) || /\.(?:jpe?g|png|webp|avif|gif)$/i.test(t)) {
    if (docName) {
      t = String(docName)
        .replace(/\.pdf$/i, '')
        .replace(/[_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
  }
  return t.replace(/\.pdf$/i, '').trim();
}

function extractDocId(url) {
  const m = String(url || '').match(/ugd\/([a-z0-9_]+\.pdf)/i);
  return m ? m[1] : null;
}

function normalizePdfUrl(rawHref) {
  const href = String(rawHref || '').trim();
  if (!href) return null;
  const docId = extractDocId(href);
  if (docId) return `${FILESUSR_BASE}${docId}`;
  if (/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?)/i.test(href)) {
    const idMatch = href.match(/\/file\/d\/([A-Za-z0-9_-]+)/) || href.match(/[?&]id=([A-Za-z0-9_-]+)/);
    if (idMatch) return `https://drive.google.com/uc?export=download&id=${idMatch[1]}`;
  }
  if (/\.pdf(?:[?#]|$)/i.test(href) && /^https?:\/\//i.test(href)) {
    return href;
  }
  return null;
}

function normalizeCoverUrl(uri) {
  const u = String(uri || '').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  if (/^wix:image:\/\//i.test(u)) {
    const m = u.match(/wix:image:\/\/v1\/([^/]+)\//);
    return m ? `${WIXSTATIC_BASE}${m[1]}` : '';
  }
  if (/^[a-z0-9_~.-]+\.(?:jpe?g|png|webp|gif)$/i.test(u)) {
    return `${WIXSTATIC_BASE}${u}`;
  }
  return '';
}

function extractBooksFromFeatures(data, pageUrl, sectionMeta) {
  const found = [];
  const seenInPage = new Set();
  const compProps = data?.props?.render?.compProps || {};

  // Recursively inspect compProps for gallery items, document links, text links, button links
  const visit = (node, contextLabel = '') => {
    if (!node || typeof node !== 'object') return;

    if (Array.isArray(node)) {
      for (const item of node) visit(item, contextLabel);
      return;
    }

    // 1. Matrix/Slider/Pro Gallery item shape: { image: { uri, title, link }, link, title, description }
    const directLink = node.link || node.image?.link;
    const href = directLink?.href || directLink?.url || (typeof directLink === 'string' ? directLink : '');
    if (href) {
      const pdfUrl = normalizePdfUrl(href);
      if (pdfUrl && !seenInPage.has(pdfUrl)) {
        const docName = directLink?.docInfo?.name || '';
        const rawTitle =
          node.title ||
          node.label ||
          node.image?.title ||
          node.image?.alt ||
          contextLabel ||
          docName;
        const title = cleanTitle(rawTitle, docName);
        if (title) {
          seenInPage.add(pdfUrl);
          const coverUrl = normalizeCoverUrl(
            node.image?.uri || node.image?.src || node.uri || node.src || ''
          );
          const desc = cleanTitle(node.description || node.image?.description || '', '');
          const docId = extractDocId(pdfUrl);
          found.push({
            title,
            description: desc && desc !== title ? desc : title,
            pdfUrl,
            docId,
            docName,
            coverUrl,
            pageUrl,
            sectionMeta,
          });
        }
      }
    }

    // 2. HTML rich text links inside WRichText (`<a href="...pdf">Title</a>`)
    if (typeof node.html === 'string' && /\.pdf|ugd\/|drive\.google\.com/i.test(node.html)) {
      const aRe = /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = aRe.exec(node.html)) !== null) {
        const linkHref = m[1].replace(/&amp;/g, '&');
        const pdfUrl = normalizePdfUrl(linkHref);
        if (pdfUrl && !seenInPage.has(pdfUrl)) {
          const textTitle = m[2].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
          const docId = extractDocId(pdfUrl);
          const title = cleanTitle(textTitle, docId || '');
          if (title) {
            seenInPage.add(pdfUrl);
            found.push({
              title,
              description: title,
              pdfUrl,
              docId,
              docName: '',
              coverUrl: '',
              pageUrl,
              sectionMeta,
            });
          }
        }
      }
    }

    // Recurse into child properties
    for (const [k, v] of Object.entries(node)) {
      if (k === 'link' || k === 'image' && href) continue;
      if (v && typeof v === 'object') {
        visit(v, node.title || node.label || contextLabel);
      }
    }
  };

  visit(compProps, sectionMeta?.title || '');
  return found;
}

async function fetchText(url, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(20_000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (err) {
      if (i === retries) throw err;
      await new Promise((res) => setTimeout(res, 600 * (i + 1)));
    }
  }
}

async function fetchJson(url, retries = 2) {
  const txt = await fetchText(url, retries);
  return JSON.parse(txt);
}

function normalizeUrlKey(u) {
  try {
    return decodeURIComponent(String(u || '').trim()).replace(/\/+$/, '').toLowerCase();
  } catch {
    return String(u || '').trim().replace(/\/+$/, '').toLowerCase();
  }
}

async function main() {
  console.log('1. Loading https://www.ibook.au/ viewer model...');
  let homeHtml = '';
  for (const seedUrl of ['https://www.ibook.au/', 'https://www.ibook.au/tafhimulquran', 'https://www.ibook.au/tafsir']) {
    try {
      homeHtml = await fetchText(seedUrl);
      console.log(`Loaded seed: ${seedUrl} (${homeHtml.length} bytes)`);
      break;
    } catch (e) {
      console.warn(`Seed ${seedUrl} failed: ${e.message}`);
    }
  }
  if (!homeHtml) throw new Error('Could not load any seed page from ibook.au');
  const vmMatch = homeHtml.match(/<script type="application\/json" id="wix-viewer-model">([\s\S]*?)<\/script>/);
  if (!vmMatch) throw new Error('Could not find wix-viewer-model on ibook.au');
  const vm = JSON.parse(vmMatch[1]);
  const pagesMap = vm.siteFeaturesConfigs?.router?.pagesMap || {};
  console.log(`Found ${Object.keys(pagesMap).length} pages in ibook.au pagesMap.`);

  // Extract master menu hierarchy
  const saUrlsHome = [
    ...new Set(
      [...homeHtml.matchAll(/https:\/\/siteassets\.parastorage\.com\/pages\/pages\/thunderbolt\?[^"'<>\s]+/gi)].map((m) =>
        m[0].replace(/&amp;/g, '&')
      )
    ),
  ];

  let menuTree = [];
  for (const u of saUrlsHome.filter((x) => x.includes('module=thunderbolt-features'))) {
    try {
      const data = await fetchJson(u);
      const compProps = data?.props?.render?.compProps || {};
      const menus = Object.values(compProps).filter(
        (v) => v && Array.isArray(v.items) && v.items.length > 4 && JSON.stringify(v).includes('ibook.au')
      );
      if (menus.length) {
        // Pick the richest top-level menu
        menus.sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length);
        menuTree = menus[0].items.map((it) => ({
          label: String(it.label || '').trim(),
          href: it.link?.href || '',
          items: (it.items || []).map((s) => ({
            label: String(s.label || '').trim(),
            href: s.link?.href || '',
            items: (s.items || []).map((ss) => ({
              label: String(ss.label || '').trim(),
              href: ss.link?.href || '',
            })),
          })),
        }));
        break;
      }
    } catch {
      // continue
    }
  }

  // Flatten menu order so pages are scraped & numbered in exact ibook.au menu serial order
  const orderedMenuPages = [];
  const menuMetaByUrl = new Map();
  let menuSeq = 0;
  const walkMenu = (items, parentLabel = '') => {
    for (const it of items) {
      const label = (it.label || '').trim();
      if (it.href && it.href.includes('ibook.au/')) {
        const key = normalizeUrlKey(it.href);
        if (!menuMetaByUrl.has(key)) {
          menuSeq += 1;
          const info = {
            order: menuSeq,
            parentLabel: parentLabel || label,
            label,
            href: it.href,
          };
          menuMetaByUrl.set(key, info);
          orderedMenuPages.push(info);
        }
      }
      if (Array.isArray(it.items) && it.items.length > 0) {
        walkMenu(it.items, label || parentLabel);
      }
    }
  };
  walkMenu(menuTree);
  console.log(`Master menu contains ${menuTree.length} top groups and ${orderedMenuPages.length} linked pages.`);

  // Build full queue of pages from pagesMap (menu pages first, then remaining pages)
  const slugToPage = new Map();
  for (const [pageId, meta] of Object.entries(pagesMap)) {
    const seo = String(meta.pageUriSEO || '').trim();
    if (!seo || SKIP_SLUGS.has(seo.toLowerCase())) continue;
    const url = `https://www.ibook.au/${seo}`;
    slugToPage.set(normalizeUrlKey(url), {
      pageId,
      seo,
      title: String(meta.title || seo).trim(),
      url,
      pageJsonFileName: meta.pageJsonFileName,
    });
  }

  const queue = [];
  const queuedKeys = new Set();
  for (const mp of orderedMenuPages) {
    const k = normalizeUrlKey(mp.href);
    const p = slugToPage.get(k);
    if (p && !queuedKeys.has(k)) {
      queuedKeys.add(k);
      queue.push({ ...p, menuInfo: mp });
    }
  }
  for (const [k, p] of slugToPage.entries()) {
    if (!queuedKeys.has(k)) {
      queuedKeys.add(k);
      queue.push({ ...p, menuInfo: null });
    }
  }

  console.log(`2. Scanning ${queue.length} ibook.au pages via Thunderbolt features...`);

  // Also grab a template siteassets URL so we can fetch page features fast
  const allScrapedBooks = [];
  const sectionSummaries = [];
  const discoveredSubLinks = new Set();

  let doneCount = 0;
  const CONCURRENCY = 6;
  const runWorker = async () => {
    while (queue.length > 0) {
      const page = queue.shift();
      doneCount += 1;
      try {
        const html = await fetchText(page.url);
        const saUrls = [
          ...new Set(
            [...html.matchAll(/https:\/\/siteassets\.parastorage\.com\/pages\/pages\/thunderbolt\?[^"'<>\s]+/gi)].map(
              (m) => m[0].replace(/&amp;/g, '&')
            )
          ),
        ];
        const featUrls = saUrls.filter(
          (u) => u.includes('module=thunderbolt-features') && !u.includes('pageId=masterPage')
        );

        let pageBooks = [];
        for (const fu of featUrls) {
          const data = await fetchJson(fu);
          // Collect internal ibook.au links on index pages (like tafsir, allwriters, syllabus, booknote)
          const dataStr = JSON.stringify(data?.props?.render?.compProps || {});
          for (const lm of dataStr.matchAll(/https:\/\/www\.ibook\.au\/([a-z0-9%\u0980-\u09FF_-]+)/gi)) {
            const targetKey = normalizeUrlKey(lm[0]);
            if (slugToPage.has(targetKey) && !queuedKeys.has(targetKey)) {
              discoveredSubLinks.add(targetKey);
            }
          }
          const extracted = extractBooksFromFeatures(data, page.url, {
            slug: page.seo,
            title: page.menuInfo?.label || page.title,
            parentTitle: page.menuInfo?.parentLabel || page.title,
            menuOrder: page.menuInfo?.order || 999,
          });
          pageBooks = pageBooks.concat(extracted);
        }

        // Dedupe within page keeping exact serial order
        const seenPdf = new Set();
        const uniquePageBooks = [];
        for (const b of pageBooks) {
          if (!seenPdf.has(b.pdfUrl)) {
            seenPdf.add(b.pdfUrl);
            uniquePageBooks.push(b);
          }
        }

        if (uniquePageBooks.length > 0) {
          uniquePageBooks.forEach((b, idx) => {
            b.serialInPage = idx + 1;
            allScrapedBooks.push(b);
          });
          sectionSummaries.push({
            slug: page.seo,
            url: page.url,
            label: page.menuInfo?.label || page.title,
            group: page.menuInfo?.parentLabel || page.title,
            order: page.menuInfo?.order || 999,
            count: uniquePageBooks.length,
          });
          console.log(
            `  [${doneCount}] ${page.menuInfo?.label || page.title} (${page.seo}): ${uniquePageBooks.length} books`
          );
        }
      } catch (err) {
        console.warn(`  [SKIP ${page.seo}]: ${err.message}`);
      }
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, () => runWorker()));

  console.log(`\n3. Scraped ${allScrapedBooks.length} book entries across ${sectionSummaries.length} active ibook.au pages.`);

  // Load existing catalog safely
  const existingCatalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const existingByPdf = new Map();
  const existingByDocId = new Map();
  for (const b of existingCatalog) {
    existingByPdf.set(String(b.pdfUrl || '').trim(), b);
    const did = extractDocId(b.pdfUrl);
    if (did) existingByDocId.set(did.toLowerCase(), b);
  }

  let addedCount = 0;
  let updatedCount = 0;
  const newlyAdded = [];

  for (const sb of allScrapedBooks) {
    const docIdLower = sb.docId ? sb.docId.toLowerCase() : null;
    const existing =
      existingByPdf.get(sb.pdfUrl) || (docIdLower ? existingByDocId.get(docIdLower) : undefined);

    const catInfo = mapCategory(
      sb.sectionMeta.slug,
      sb.sectionMeta.title,
      sb.sectionMeta.parentTitle,
      sb.title
    );
    const langInfo = detectLanguage(sb.title, sb.sectionMeta.slug, sb.sectionMeta.title);
    const authorName = AUTHOR_BY_SLUG[sb.sectionMeta.slug.toLowerCase()] || undefined;

    if (existing) {
      // Enrich existing entry with exact ibook.au section & serial metadata WITHOUT breaking anything
      let changed = false;
      if (!existing.coverUrl && sb.coverUrl) {
        existing.coverUrl = sb.coverUrl;
        changed = true;
      }
      if (!existing.author && authorName) {
        existing.author = authorName;
        changed = true;
      }
      // Prefer the cleaner/more descriptive Bangla title if existing is generic filename
      if (
        sb.title &&
        existing.title &&
        /^[a-z0-9_-]+$/i.test(existing.title.replace(/\s+/g, '')) &&
        /[\u0980-\u09FF]/.test(sb.title)
      ) {
        existing.title = sb.title;
        changed = true;
      }
      // Attach ibook.au section ordering (prefer menu pages over fallback uncategorized pages)
      const prevOrder = existing.ibookSectionOrder ?? 9999;
      if (sb.sectionMeta.menuOrder < prevOrder || !existing.ibookSection) {
        existing.ibookSection = sb.sectionMeta.title;
        existing.ibookGroup = sb.sectionMeta.parentTitle;
        existing.ibookSectionOrder = sb.sectionMeta.menuOrder;
        existing.ibookSerial = sb.serialInPage;
        if (!existing.sourcePageUrl || !existing.sourcePageUrl.includes('ibook.au')) {
          existing.sourcePageUrl = sb.pageUrl;
        }
        changed = true;
      }
      if (changed) updatedCount += 1;
      continue;
    }

    const slugBase = sb.docId
      ? sb.docId.replace(/\.pdf$/i, '')
      : `ib_${Buffer.from(sb.pdfUrl).toString('base64url').slice(0, 28)}`;

    const newBook = {
      id: `ibook:${slugBase}`,
      source: 'ibook',
      slug: slugBase,
      title: sb.title,
      description: sb.description || sb.title,
      ...(authorName ? { author: authorName } : {}),
      language: langInfo.language,
      languageCode: langInfo.languageCode,
      category: catInfo.cat,
      coverUrl: sb.coverUrl,
      pdfUrl: sb.pdfUrl,
      totalPages: 0,
      sourcePageUrl: sb.pageUrl,
      category25: catInfo.category25,
      subcategory: catInfo.subcategory,
      format: 'PDF',
      canReadOnline: true,
      canDownload: true,
      collections: sb.sectionMeta.menuOrder <= 20 ? ['recommended'] : ['recent'],
      ibookSection: sb.sectionMeta.title,
      ibookGroup: sb.sectionMeta.parentTitle,
      ibookSectionOrder: sb.sectionMeta.menuOrder,
      ibookSerial: sb.serialInPage,
    };

    existingByPdf.set(sb.pdfUrl, newBook);
    if (docIdLower) existingByDocId.set(docIdLower, newBook);
    newlyAdded.push(newBook);
    addedCount += 1;
  }

  // Merge: keep all existing books intact and append newly added ibook.au books
  // Note: final display order is handled cleanly by serial ordering & volume grouping engine!
  const merged = [...existingCatalog, ...newlyAdded];

  // Safety check: never shrink catalog!
  if (merged.length < existingCatalog.length) {
    throw new Error(`Refusing to shrink catalog (${merged.length} < ${existingCatalog.length})`);
  }

  // Also ensure unique IDs across the whole catalog
  const seenIds = new Set();
  const dedupedMerged = [];
  for (const b of merged) {
    let id = b.id;
    if (seenIds.has(id)) {
      let n = 2;
      while (seenIds.has(`${id}_${n}`)) n += 1;
      id = `${id}_${n}`;
      b.id = id;
    }
    seenIds.add(id);
    dedupedMerged.push(b);
  }

  fs.writeFileSync(CATALOG_PATH, JSON.stringify(dedupedMerged), 'utf8');

  // Sort section summaries strictly by menu order then label
  sectionSummaries.sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
  fs.writeFileSync(
    MENU_OUT_PATH,
    JSON.stringify({ updatedAt: new Date().toISOString(), menu: menuTree, sections: sectionSummaries }, null, 2),
    'utf8'
  );

  console.log(`\nDONE!`);
  console.log(`  Previous catalog size: ${existingCatalog.length}`);
  console.log(`  Newly added ibook.au books: ${addedCount}`);
  console.log(`  Updated existing ibook.au books: ${updatedCount}`);
  console.log(`  Final catalog size: ${dedupedMerged.length}`);
  console.log(`  Saved menu sections: ${sectionSummaries.length} -> data/ibook-sections.json`);
}

main().catch((err) => {
  console.error('SYNC FAILED:', err);
  process.exit(1);
});
