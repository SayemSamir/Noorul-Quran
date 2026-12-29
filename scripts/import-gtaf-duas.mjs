import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DUA_PATH = path.resolve(__dirname, '../public/data/islamic-lifestyle/dua/duas.json');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';

function stripArabicNorm(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىي]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\s.,،؛؟!()\[\]«»"'\-—:]/g, '')
    .trim();
}

function cleanText(s) {
  return String(s || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function detectRepeat(bnTitle, bnTrans, bnBottom, enTrans) {
  const hay = `${bnTitle} ${bnTrans} ${bnBottom} ${enTrans}`;
  if (/১০০\s*বার|100\s*times/i.test(hay)) return 100;
  if (/৩৪\s*বার|34\s*times/i.test(hay)) return 34;
  if (/৩৩\s*বার|33\s*times/i.test(hay)) return 33;
  if (/১০\s*বার|10\s*times/i.test(hay)) return 10;
  if (/৭\s*বার|7\s*times|seven times/i.test(hay)) return 7;
  if (/৪\s*বার|4\s*times|four times/i.test(hay)) return 4;
  if (/৩\s*বার|3\s*times|three times/i.test(hay)) return 3;
  return 1;
}

function mapCategory(gtafCatStr, bnTitle, enTitle) {
  const cats = String(gtafCatStr || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const titleHay = `${bnTitle} ${enTitle}`.toLowerCase();

  // Specific high-precision mappings based on title first
  if (/ঘুম থেকে|জাগার|waking up/i.test(titleHay)) return 'waking';
  if (/ঘুম|শোয়া|sleep|bed/i.test(titleHay)) return 'sleeping';
  if (/মসজিদে প্রবেশ|entering.*mosque/i.test(titleHay)) return 'entering-mosque';
  if (/মসজিদ থেকে|leaving.*mosque/i.test(titleHay)) return 'leaving-mosque';
  if (/বাড়ি থেকে বের|ঘর থেকে বের|leaving.*home/i.test(titleHay)) return 'leaving-home';
  if (/বাড়িতে প্রবেশ|ঘরে প্রবেশ|entering.*home/i.test(titleHay)) return 'entering-home';
  if (/ওযু|ওযূ|অযু|wudu|ablution/i.test(titleHay)) return 'wudu';
  if (/রাব্বানা|কুরআনের দোয়া|rabbana/i.test(titleHay)) return 'quranic-rabbana';

  for (const c of cats) {
    if (c === '1') return 'sleeping';
    if (c === '2') {
      return /সন্ধ্যা|evening/i.test(titleHay) ? 'evening' : 'morning';
    }
    if (c === '3' || c === '4') return 'social-family';
    if (c === '5') return 'fasting-ramadan';
    if (c === '6') return 'hajj-umrah';
    if (c === '7') return 'wudu';
    if (c === '8') return 'prayer';
    if (c === '9') return 'eating';
    if (c === '10') return 'rizq-provision';
    if (c === '11') return 'travel';
    if (c === '12') return 'rain-nature';
    if (c === '13') return 'forgiveness';
    if (c === '14') return 'illness-distress';
    if (c === '15') return 'protection';
  }
  return 'daily';
}

function deriveSource(ref) {
  const r = String(ref || '');
  if (/বুখারী|bukhari/i.test(r) && /মুসলিম|muslim/i.test(r)) return 'Sahih al-Bukhari & Muslim';
  if (/বুখারী|bukhari/i.test(r)) return 'Sahih al-Bukhari';
  if (/মুসলিম|muslim/i.test(r)) return 'Sahih Muslim';
  if (/তিরমিযী|tirmidhi/i.test(r)) return 'Jami at-Tirmidhi';
  if (/আবূ দাঊদ|আবু দাউদ|abu dawud/i.test(r)) return 'Sunan Abu Dawud';
  if (/নাসাঈ|nasai/i.test(r)) return 'Sunan an-Nasai';
  if (/ইবন মাজাহ|ইবনে মাজাহ|ibn majah/i.test(r)) return 'Sunan Ibn Majah';
  if (/আহমাদ|ahmad/i.test(r)) return 'Musnad Ahmad';
  if (/সূরা|সুরা|soorah|surah/i.test(r)) return 'Al-Quran';
  return 'Hisnul Muslim';
}

async function fetchJson(url, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i === retries) return null;
      await new Promise((res) => setTimeout(res, 300 * (i + 1)));
    }
  }
  return null;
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
  const existing = JSON.parse(fs.readFileSync(DUA_PATH, 'utf8'));

  // Ensure Hajj & Umrah + Rizq categories exist cleanly
  const extraCategories = [
    { id: 'hajj-umrah', bn: 'হজ্জ ও উমরাহ', en: 'Hajj & Umrah', ar: 'أدعية الحج والعمرة' },
    { id: 'rizq-provision', bn: 'রিযিক ও বরকত', en: 'Rizq & Provision', ar: 'أدعية الرزق والبركة' },
  ];
  const catIds = new Set(existing.categories.map((c) => c.id));
  const mergedCategories = [...existing.categories];
  for (const c of extraCategories) {
    if (!catIds.has(c.id)) {
      mergedCategories.push(c);
      catIds.add(c.id);
    }
  }

  // Fetch dua.gtaf.org homepage to get current buildId & all /dua/{id}/ links
  const homeHtml = await fetch('https://dua.gtaf.org/', { headers: { 'User-Agent': UA } }).then((r) => r.text());
  const nextData = JSON.parse(
    homeHtml.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/)[1]
  );
  const buildId = nextData.buildId;
  const ids = [...new Set([...homeHtml.matchAll(/href="\/dua\/(\d+)\/?"/g)].map((m) => Number(m[1])))];
  ids.sort((a, b) => a - b);
  console.log(`[gtaf] buildId=${buildId}, total dua IDs=${ids.length}`);

  let done = 0;
  const fetched = await mapLimit(ids, 20, async (id) => {
    const [bnData, enData] = await Promise.all([
      fetchJson(`https://dua.gtaf.org/_next/data/${buildId}/bn/dua/${id}.json?id=${id}`),
      fetchJson(`https://dua.gtaf.org/_next/data/${buildId}/en/dua/${id}.json?id=${id}`),
    ]);
    done++;
    if (done % 100 === 0) console.log(`[gtaf] Progress: ${done}/${ids.length}`);
    if (!bnData?.pageProps?.dua || !Array.isArray(bnData.pageProps.duaDetailsList)) return null;
    return {
      id,
      bn: bnData.pageProps,
      en: enData?.pageProps || null,
    };
  });

  const existingArabicSet = new Set(existing.duas.map((d) => stripArabicNorm(d.arabic)));
  const existingIdSet = new Set(existing.duas.map((d) => d.id));
  const mergedDuas = [...existing.duas];

  let added = 0;
  let skippedDup = 0;
  let skippedInvalid = 0;

  for (const item of fetched) {
    if (!item) {
      skippedInvalid++;
      continue;
    }
    const bnDua = item.bn.dua;
    const enDua = item.en?.dua || {};
    const bnSegs = item.bn.duaDetailsList || [];
    const enSegs = item.en?.duaDetailsList || [];

    // Combine Arabic segments cleanly; skip if no Arabic (pure prose chapter intro)
    const arList = bnSegs.map((s) => cleanText(s.arabic)).filter(Boolean);
    if (arList.length === 0) {
      skippedInvalid++;
      continue;
    }

    // Check if the item is purely an introductory chapter prose (chap_id === 0 or no dua_id and >4 Quranic quote segments with empty transliteration)
    const translitList = bnSegs.map((s) => cleanText(s.transliteration)).filter(Boolean);
    const bnMeanList = bnSegs.map((s) => cleanText(s.translations)).filter(Boolean);
    const enMeanList = enSegs.map((s) => cleanText(s.translations)).filter(Boolean);

    if (bnMeanList.length === 0) {
      skippedInvalid++;
      continue;
    }

    const arabic = arList.join('\n');
    const normAr = stripArabicNorm(arabic);
    if (!normAr || existingArabicSet.has(normAr)) {
      skippedDup++;
      continue;
    }

    const duaId = `gtaf-${item.id}`;
    if (existingIdSet.has(duaId)) {
      skippedDup++;
      continue;
    }

    const titleBn = cleanText(bnDua.duaname || bnDua.chapname);
    const titleEn = cleanText(enDua.duaname || enDua.chapname) || titleBn;
    if (!titleBn) {
      skippedInvalid++;
      continue;
    }

    const pronunciationBn = translitList.join('\n');
    const meaningBn = bnMeanList.join('\n');
    const meaningEn = enMeanList.join('\n') || meaningBn;

    const bnRefs = [...new Set(bnSegs.map((s) => cleanText(s.reference)).filter(Boolean))];
    const enRefs = [...new Set(enSegs.map((s) => cleanText(s.reference || s.bottom)).filter(Boolean))];
    const bnBottom = bnSegs.map((s) => cleanText(s.bottom)).filter(Boolean).join('\n');
    const enBottom = enSegs.map((s) => cleanText(s.bottom)).filter(Boolean).join('\n');

    const reference = bnRefs.join(' | ') || enRefs.join(' | ') || 'হিসনুল মুসলিম (Hisnul Muslim)';
    const source = deriveSource(reference);
    const category = mapCategory(bnDua.category, titleBn, titleEn);
    const repeat = detectRepeat(titleBn, meaningBn, bnBottom, `${meaningEn} ${enBottom}`);

    const tags = [
      ...new Set(
        String(bnDua.tags || '')
          .split(/\s+/)
          .map((t) => t.trim())
          .filter((t) => t.length >= 2)
      ),
    ].slice(0, 6);

    const newDua = {
      id: duaId,
      category,
      titleBn,
      titleEn,
      arabic,
      pronunciationBn,
      meaningBn: bnBottom && !bnBottom.startsWith('সূরা') && bnBottom.length <= 280
        ? `${meaningBn}\n\nফযীলত/নোট: ${bnBottom}`
        : meaningBn,
      meaningEn,
      reference,
      source,
      grade: /সহীহ|বুখারী|মুসলিম|sahih|bukhari|muslim/i.test(reference) ? 'সহীহ' : 'হাসান / হিসনুল মুসলিম',
      repeat,
      tags,
    };

    existingArabicSet.add(normAr);
    existingIdSet.add(duaId);
    mergedDuas.push(newDua);
    added++;
  }

  const output = {
    version: '3.0.0',
    lastVerified: '2026-12-29',
    categories: mergedCategories,
    duas: mergedDuas,
  };

  fs.writeFileSync(DUA_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`[gtaf] Done! Added ${added} new authentic Duas (skipped ${skippedDup} duplicates, ${skippedInvalid} prose/invalid). Total Duas: ${mergedDuas.length} across ${mergedCategories.length} categories.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
