import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const SRC_DATA = path.join(ROOT, 'data');
const OUT_DATA = path.join(ROOT, 'dist', 'data');
const OUT_HADITH = path.join(OUT_DATA, 'hadith');
const OUT_HADITH_BOOKS = path.join(OUT_HADITH, 'books');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeGzipJson(filePath, obj) {
  const json = Buffer.from(JSON.stringify(obj), 'utf8');
  const gz = zlib.gzipSync(json, { level: 6 });
  fs.writeFileSync(filePath, gz);
  return gz.length;
}

function writePlainJson(filePath, obj) {
  const jsonStr = JSON.stringify(obj);
  fs.writeFileSync(filePath, jsonStr, 'utf8');
  return jsonStr.length;
}

function main() {
  ensureDir(OUT_DATA);
  ensureDir(OUT_HADITH);
  ensureDir(OUT_HADITH_BOOKS);

  // 1) Copy ibook-catalog.json & ibook-sections.json
  const ibookSrc = path.join(SRC_DATA, 'ibook-catalog.json');
  if (fs.existsSync(ibookSrc)) {
    fs.copyFileSync(ibookSrc, path.join(OUT_DATA, 'ibook-catalog.json'));
    const count = JSON.parse(fs.readFileSync(ibookSrc, 'utf8')).length;
    console.log(`[static-data] Copied ibook-catalog.json (${count} books)`);
  }
  const ibookSectionsSrc = path.join(SRC_DATA, 'ibook-sections.json');
  if (fs.existsSync(ibookSectionsSrc)) {
    fs.copyFileSync(ibookSectionsSrc, path.join(OUT_DATA, 'ibook-sections.json'));
    console.log('[static-data] Copied ibook-sections.json');
  }

  // 2) Copy tafhim.json.gz AND write plain dist/data/tafhim.json (Android APK ZIP compresses it automatically,
  //    avoiding WebViewLocalServer .gz/DecompressionStream failures across all 114 Surahs)
  const tafhimSrc = path.join(SRC_DATA, 'tafhim.json.gz');
  if (fs.existsSync(tafhimSrc)) {
    const gzBuf = fs.readFileSync(tafhimSrc);
    fs.writeFileSync(path.join(OUT_DATA, 'tafhim.json.gz'), gzBuf);
    const plainBuf = zlib.gunzipSync(gzBuf);
    fs.writeFileSync(path.join(OUT_DATA, 'tafhim.json'), plainBuf);
    console.log(
      `[static-data] Wrote tafhim.json.gz (${(gzBuf.length / 1024 / 1024).toFixed(2)} MB) + tafhim.json (${(plainBuf.length / 1024 / 1024).toFixed(2)} MB)`
    );
  }

  // 3) Gzip quran-morphology.txt -> dist/data/quran-morphology.txt.gz (~1.1MB)
  const morphSrc = path.join(SRC_DATA, 'quran-morphology.txt');
  if (fs.existsSync(morphSrc)) {
    const rawMorph = fs.readFileSync(morphSrc);
    const gzMorph = zlib.gzipSync(rawMorph, { level: 6 });
    fs.writeFileSync(path.join(OUT_DATA, 'quran-morphology.txt.gz'), gzMorph);
    console.log(
      `[static-data] Wrote quran-morphology.txt.gz (${(gzMorph.length / 1024).toFixed(0)} KB)`
    );
  }

  // 4) Split hadithfull.json.gz into lightweight meta + subjects + 25 per-book .json.gz bundles
  const hadithSrc = path.join(SRC_DATA, 'hadithfull.json.gz');
  if (!fs.existsSync(hadithSrc)) {
    console.warn('[static-data] Warning: data/hadithfull.json.gz not found');
    return;
  }

  const t0 = Date.now();
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(hadithSrc)).toString('utf8'));

  const bookHadithsMap = new Map();
  for (const h of raw.hadiths) {
    const slug = h[0];
    let list = bookHadithsMap.get(slug);
    if (!list) {
      list = [];
      bookHadithsMap.set(slug, list);
    }
    list.push(h);
  }

  for (const list of bookHadithsMap.values()) {
    list.sort((a, b) => a[1] - b[1]);
  }

  const booksMeta = Object.entries(raw.books).map(([slug, b]) => ({
    slug,
    bn: b.bn,
    en: b.en,
    intro: b.intro || '',
    total: (bookHadithsMap.get(slug) || []).length,
    chapters: b.chapters || [],
  }));

  const subjectsMeta = (raw.subjects || []).map((s) => ({
    slug: s.slug,
    bn: s.bn,
    en: s.en,
    total: s.total,
    chapters: (s.chapters || []).map((c) => ({
      n: c.n,
      name: c.name,
      count: c.refs ? c.refs.length : 0,
    })),
  }));

  const metaPayload = {
    books: booksMeta,
    subjects: subjectsMeta,
    totalHadiths: raw.hadiths.length,
  };
  const metaSize = writeGzipJson(path.join(OUT_HADITH, 'meta.json.gz'), metaPayload);
  writePlainJson(path.join(OUT_HADITH, 'meta.json'), metaPayload);

  const subjectsPayload = raw.subjects || [];
  const subjectsSize = writeGzipJson(path.join(OUT_HADITH, 'subjects.json.gz'), subjectsPayload);
  writePlainJson(path.join(OUT_HADITH, 'subjects.json'), subjectsPayload);

  // Write compact per-book bundles so mobile devices only parse ~0.2-2.2 MB per book
  let totalBookBytes = 0;
  for (const [slug, bookMeta] of Object.entries(raw.books)) {
    const list = bookHadithsMap.get(slug) || [];
    const explMap = new Map();
    const explArr = [];
    const gradeMap = new Map();
    const gradeArr = [];
    const refMap = new Map();
    const refArr = [];
    const prefMap = new Map();
    const prefArr = [];

    const remapIndex = (origIdx, sourceArr, localMap, localArr) => {
      if (origIdx < 0) return -1;
      let existing = localMap.get(origIdx);
      if (existing !== undefined) return existing;
      existing = localArr.length;
      localArr.push(sourceArr[origIdx] ?? '');
      localMap.set(origIdx, existing);
      return existing;
    };

    const remappedHadiths = list.map((h) => [
      h[0],
      h[1],
      h[2],
      h[3],
      h[4],
      remapIndex(h[5], raw.expl, explMap, explArr),
      remapIndex(h[6], raw.grades, gradeMap, gradeArr),
      remapIndex(h[7], raw.refs, refMap, refArr),
      h[8],
      ...(h[9] !== undefined ? [h[9]] : []),
    ]);

    const origSections = (raw.sections && raw.sections[slug]) || {};
    const remappedSections = {};
    for (const [secKey, secTuple] of Object.entries(origSections)) {
      remappedSections[secKey] = [
        secTuple[0],
        secTuple[1],
        remapIndex(secTuple[2], raw.prefs, prefMap, prefArr),
      ];
    }

    const bundleObj = {
      slug,
      book: bookMeta,
      hadiths: remappedHadiths,
      sections: remappedSections,
      prefs: prefArr,
      expl: explArr,
      grades: gradeArr,
      refs: refArr,
    };

    const bytes = writeGzipJson(path.join(OUT_HADITH_BOOKS, `${slug}.json.gz`), bundleObj);
    writePlainJson(path.join(OUT_HADITH_BOOKS, `${slug}.json`), bundleObj);
    totalBookBytes += bytes;
  }

  console.log(
    `[static-data] Split Hadith DB in ${Date.now() - t0}ms: meta=${(metaSize / 1024).toFixed(
      0
    )}KB, subjects=${(subjectsSize / 1024).toFixed(0)}KB, ${booksMeta.length} books=${(
      totalBookBytes /
      1024 /
      1024
    ).toFixed(2)}MB`
  );

  // 5) Bundle PDF.js WASM decoders (JBIG2, OpenJPEG), CMaps, and Standard Fonts into dist/pdfjs
  const pdfjsSrc = path.join(ROOT, 'node_modules', 'pdfjs-dist');
  const pdfjsOut = path.join(ROOT, 'dist', 'pdfjs');
  for (const sub of ['wasm', 'cmaps', 'standard_fonts']) {
    const srcDir = path.join(pdfjsSrc, sub);
    if (fs.existsSync(srcDir)) {
      fs.cpSync(srcDir, path.join(pdfjsOut, sub), { recursive: true });
    }
  }
  console.log('[static-data] Copied pdfjs wasm, cmaps, and standard_fonts into dist/pdfjs');

  const srcHadithBooks = path.join(SRC_DATA, 'hadith', 'books');
  if (fs.existsSync(srcHadithBooks)) {
    fs.cpSync(srcHadithBooks, OUT_HADITH_BOOKS, { recursive: true });
    console.log('[static-data] Synchronized data/hadith/books into dist/data/hadith/books');
  }

  // 6) Copy icons/ into dist/icons so static web hosts (Netlify/Vercel/GH Pages) resolve /icons/* cleanly
  const iconsSrc = path.join(ROOT, 'icons');
  const iconsOut = path.join(ROOT, 'dist', 'icons');
  if (fs.existsSync(iconsSrc)) {
    fs.cpSync(iconsSrc, iconsOut, { recursive: true });
    console.log('[static-data] Copied icons/ into dist/icons');
  }
}

main();
