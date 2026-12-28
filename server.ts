import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getBookChapterHadiths,
  getCachedJsonResponse,
  getHadithStore,
  getSubjectChapterHadiths,
  searchAllHadiths,
} from './hadithStore';
import {
  handleAlislamBook,
  handleAlislamSearch,
  handleCoverProxy,
  handleDiResolvePdf,
  handleDiSearch,
  handleIbookSearch,
  handlePdfProxy,
} from './libraryProxy';
import { handleAudioProxy, handleQuranDictionaryRoots, handleQuranWbw } from './quranWbwServer';
import { handleAdhanAudioProxy, handleArabicTtsProxy } from './ttsProxy';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Quran Foundation OAuth2 proxy token cache (ported from worker.js)
const QF_TOKEN_URL = 'https://oauth2.quran.foundation/oauth2/token';
const QF_API_BASE = 'https://apis.quran.foundation/content/api/v4';
let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getQuranFoundationToken(): Promise<string> {
  const clientId = process.env.QURAN_CLIENT_ID;
  const clientSecret = process.env.QURAN_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('QURAN_CLIENT_ID and QURAN_CLIENT_SECRET are not configured');
  }
  const now = Date.now();
  if (cachedToken && tokenExpiresAt > now + 30_000) return cachedToken;

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetch(QF_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${basic}`,
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${res.status}`);
  const data = (await res.json()) as { access_token: string; expires_in?: number };
  cachedToken = data.access_token;
  tokenExpiresAt = now + (data.expires_in || 3600) * 1000;
  return cachedToken;
}

function listImageFiles(dirName: string): string[] {
  const fullPath = path.join(rootDir, dirName);
  if (!fs.existsSync(fullPath)) return [];
  return fs
    .readdirSync(fullPath)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort();
}

const reciterFiles = listImageFiles('reciters');

async function startServer() {
  const app = express();
  app.use(express.json());

  // Serve existing imported static asset folders directly
  app.use('/assets', express.static(path.join(rootDir, 'assets'), { maxAge: '7d' }));
  app.use('/images', express.static(path.join(rootDir, 'images'), { maxAge: '7d' }));
  app.use('/reciters', express.static(path.join(rootDir, 'reciters'), { maxAge: '7d' }));
  app.use('/icons', express.static(path.join(rootDir, 'icons'), { maxAge: '7d' }));

  // Serve extracted offline gzip payloads (raw bytes so proxies never double-decompress)
  app.use(
    '/data',
    express.static(path.join(rootDir, 'data'), {
      maxAge: '1d',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.gz')) {
          res.setHeader('Content-Type', 'application/octet-stream');
          res.removeHeader('Content-Encoding');
        }
      },
    })
  );

  // Available local reciter portrait assets
  app.get('/api/reciters-assets', (_req: Request, res: Response) => {
    res.json({ files: reciterFiles });
  });

  const sendJsonBuffers = (
    req: Request,
    res: Response,
    json: Buffer,
    gzip: Buffer,
    cacheControl: string,
    etag?: string
  ) => {
    if (etag) {
      res.setHeader('ETag', etag);
      if (req.headers['if-none-match'] === etag) {
        res.status(304).end();
        return;
      }
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', cacheControl);
    res.setHeader('Vary', 'Accept-Encoding');
    const acceptEncoding = String(req.headers['accept-encoding'] ?? '');
    if (acceptEncoding.includes('gzip')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.send(gzip);
    } else {
      res.send(json);
    }
  };

  // Complete offline iHadis API (15 books, 42 subjects, 49,334 Bangla + Arabic hadiths)
  app.get('/api/hadith/meta', async (req: Request, res: Response) => {
    try {
      const store = await getHadithStore(rootDir);
      sendJsonBuffers(
        req,
        res,
        store.metaJsonBuffer,
        store.metaGzipBuffer,
        'public, max-age=86400, stale-while-revalidate=604800',
        store.metaEtag
      );
    } catch (err) {
      res.status(500).json({ error: 'Failed to load Hadith database', detail: String(err) });
    }
  });

  app.get('/api/hadith/book/:slug/chapter/:chapterNo', async (req: Request, res: Response) => {
    try {
      const store = await getHadithStore(rootDir);
      const slug = String(req.params.slug ?? '');
      const parsedChapter = Number.parseInt(String(req.params.chapterNo ?? '1'), 10);
      const chapterNo = Number.isFinite(parsedChapter) && parsedChapter >= 0 ? parsedChapter : 1;
      const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(80, Math.max(1, Number.parseInt(String(req.query.limit ?? '30'), 10) || 30));
      const payload = await getCachedJsonResponse(
        store,
        `book:${slug}:${chapterNo}:${page}:${limit}`,
        () => getBookChapterHadiths(store, slug, chapterNo, page, limit)
      );
      if (!payload) {
        res.status(404).json({ error: 'Book or chapter not found' });
        return;
      }
      sendJsonBuffers(
        req,
        res,
        payload.json,
        payload.gzip,
        'public, max-age=86400, stale-while-revalidate=604800'
      );
    } catch (err) {
      res.status(500).json({ error: 'Failed to load book chapter', detail: String(err) });
    }
  });

  app.get('/api/hadith/subject/:slug/chapter/:chapterNo', async (req: Request, res: Response) => {
    try {
      const store = await getHadithStore(rootDir);
      const slug = String(req.params.slug ?? '');
      const parsedChapter = Number.parseInt(String(req.params.chapterNo ?? '1'), 10);
      const chapterNo = Number.isFinite(parsedChapter) && parsedChapter >= 0 ? parsedChapter : 1;
      const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(80, Math.max(1, Number.parseInt(String(req.query.limit ?? '30'), 10) || 30));
      const payload = await getCachedJsonResponse(
        store,
        `subject:${slug}:${chapterNo}:${page}:${limit}`,
        () => getSubjectChapterHadiths(store, slug, chapterNo, page, limit)
      );
      if (!payload) {
        res.status(404).json({ error: 'Subject or chapter not found' });
        return;
      }
      sendJsonBuffers(
        req,
        res,
        payload.json,
        payload.gzip,
        'public, max-age=86400, stale-while-revalidate=604800'
      );
    } catch (err) {
      res.status(500).json({ error: 'Failed to load subject chapter', detail: String(err) });
    }
  });

  app.get('/api/hadith/search', async (req: Request, res: Response) => {
    try {
      const store = await getHadithStore(rootDir);
      const q = String(req.query.q ?? '');
      const book = String(req.query.book ?? 'all');
      const limit = Math.min(60, Math.max(1, Number.parseInt(String(req.query.limit ?? '35'), 10) || 35));
      const cacheKey = `search:${book}:${limit}:${q.trim().toLowerCase()}`;
      const payload = await getCachedJsonResponse(store, cacheKey, () =>
        searchAllHadiths(store, q, book, limit)
      );
      if (!payload) {
        res.json({ items: [], total: 0, query: q.trim() });
        return;
      }
      sendJsonBuffers(req, res, payload.json, payload.gzip, 'public, max-age=300');
    } catch (err) {
      res.status(500).json({ error: 'Hadith search failed', detail: String(err) });
    }
  });

  // Library API (Dawat-e-Islami, Al Islam & iBook.au Digital Library with strict allowlist)
  app.get('/api/library/di/search', handleDiSearch);
  app.get('/api/library/di/resolve', handleDiResolvePdf);
  app.get('/api/library/alislam/search', handleAlislamSearch);
  app.get('/api/library/alislam/book/:slug', handleAlislamBook);
  app.get('/api/library/ibook/search', handleIbookSearch);
  app.get('/api/library/pdf', handlePdfProxy);
  app.get('/api/library/cover', handleCoverProxy);

  // Quran Word-by-Word Learning API (Bangla/English meanings, real Arabic roots/lemmas, audio URLs)
  app.get('/api/quran/wbw/:surah', (req: Request, res: Response) => {
    void handleQuranWbw(req, res, rootDir);
  });

  // Global All-Quran Morphology & Root Dictionary across all 114 Surahs
  app.get('/api/quran/dictionary/roots', (req: Request, res: Response) => {
    handleQuranDictionaryRoots(req, res, rootDir);
  });

  // Strict-allowlist audio proxy so browsers can cache all 71 reciters into IndexedDB for offline play
  app.get('/api/audio/proxy', (req: Request, res: Response) => {
    void handleAudioProxy(req, res);
  });

  // Cached Arabic TTS MP3 proxy for Islamic Lifestyle modules (Dua, Learning, 99 Names, Hajj/Umrah)
  app.get('/api/tts/ar', (req: Request, res: Response) => {
    void handleArabicTtsProxy(req, res);
  });

  // Cached Adhan MP3 proxy for Prayer Reminder & Adhan Alerts
  app.get('/api/audio/adhan', (req: Request, res: Response) => {
    void handleAdhanAudioProxy(req, res);
  });

  // Quran Foundation API v4 proxy (ported from worker.js)
  app.get(/^\/api\/quran\/(.*)$/, async (req: Request, res: Response) => {
    const subpath = `/${String((req.params as Record<string, string>)[0] ?? '')}`;
    const valid = /^\/resources\/chapter_reciters$|^\/chapter_recitations\/(\d+)(?:\/(\d+))?$/.test(subpath);
    if (!valid) {
      res.status(404).json({
        error: 'Not found. Use /api/quran/resources/chapter_reciters or /api/quran/chapter_recitations/{reciterId}/{chapter}.',
      });
      return;
    }
    if (!process.env.QURAN_CLIENT_ID || !process.env.QURAN_CLIENT_SECRET) {
      res.status(503).json({
        error: 'Quran Foundation API credentials not configured; using built-in audio endpoints.',
      });
      return;
    }
    try {
      const token = await getQuranFoundationToken();
      const upstream = await fetch(`${QF_API_BASE}${subpath}`, {
        headers: {
          'x-client-id': process.env.QURAN_CLIENT_ID,
          'x-auth-token': token,
          Accept: 'application/json',
        },
      });
      const body = await upstream.text();
      res.status(upstream.status).type('application/json').send(body);
    } catch (err) {
      res.status(502).json({ error: 'Proxy error', detail: String(err) });
    }
  });

  // Serve the React/Vite Noorul Quran SPA (built dist/index.html in prod, Vite middleware in dev)
  const distPath = path.join(rootDir, 'dist');
  if (isProd && fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get(/^\/(?!api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 still emits transport.connect() in /@vite/client even with hmr:false,ws:false,
    // which fails against the preview proxy with "WebSocket closed without opened."
    // Also neutralize SendBeforeConnectError so plugins calling import.meta.hot.send() no-op cleanly.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            /^\s*transport\.connect\(createHMRHandler\(handleMessage\)\);/gm,
            '/* HMR WebSocket disabled in preview */'
          )
          .replace(
            /else throw new SendBeforeConnectError\("send was called before connect"\);/g,
            'else return;'
          )
          .replace(
            /else throw new SendBeforeConnectError\("invoke was called before connect"\);/g,
            'else return undefined;'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(patched);
      } catch {
        next();
      }
    });
    app.get('/manifest.webmanifest', (_req: Request, res: Response, next) => {
      const manifestFile = path.join(distPath, 'manifest.webmanifest');
      if (fs.existsSync(manifestFile)) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        res.sendFile(manifestFile);
        return;
      }
      next();
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Noorul Quran running at http://0.0.0.0:${PORT}`);
    // Pre-warm the 49k-hadith database immediately in the background
    getHadithStore(rootDir).catch((err) => {
      console.error('Hadith pre-warm failed:', err);
    });
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
