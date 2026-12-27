import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getBookChapterHadiths,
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
  handlePdfProxy,
} from './libraryProxy';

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

  // Complete offline iHadis API (15 books, 42 subjects, 49,334 Bangla + Arabic hadiths)
  app.get('/api/hadith/meta', async (_req: Request, res: Response) => {
    try {
      const store = await getHadithStore(rootDir);
      res.json(store.metaPayload);
    } catch (err) {
      res.status(500).json({ error: 'Failed to load Hadith database', detail: String(err) });
    }
  });

  app.get('/api/hadith/book/:slug/chapter/:chapterNo', async (req: Request, res: Response) => {
    try {
      const store = await getHadithStore(rootDir);
      const slug = String(req.params.slug ?? '');
      const chapterNo = Math.max(1, Number.parseInt(String(req.params.chapterNo ?? '1'), 10) || 1);
      const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(80, Math.max(1, Number.parseInt(String(req.query.limit ?? '30'), 10) || 30));
      const payload = getBookChapterHadiths(store, slug, chapterNo, page, limit);
      if (!payload) {
        res.status(404).json({ error: 'Book or chapter not found' });
        return;
      }
      res.json(payload);
    } catch (err) {
      res.status(500).json({ error: 'Failed to load book chapter', detail: String(err) });
    }
  });

  app.get('/api/hadith/subject/:slug/chapter/:chapterNo', async (req: Request, res: Response) => {
    try {
      const store = await getHadithStore(rootDir);
      const slug = String(req.params.slug ?? '');
      const chapterNo = Math.max(1, Number.parseInt(String(req.params.chapterNo ?? '1'), 10) || 1);
      const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(80, Math.max(1, Number.parseInt(String(req.query.limit ?? '30'), 10) || 30));
      const payload = getSubjectChapterHadiths(store, slug, chapterNo, page, limit);
      if (!payload) {
        res.status(404).json({ error: 'Subject or chapter not found' });
        return;
      }
      res.json(payload);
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
      res.json(searchAllHadiths(store, q, book, limit));
    } catch (err) {
      res.status(500).json({ error: 'Hadith search failed', detail: String(err) });
    }
  });

  // Library API (Dawat-e-Islami & Al Islam Digital Library with strict allowlist)
  app.get('/api/library/di/search', handleDiSearch);
  app.get('/api/library/di/resolve', handleDiResolvePdf);
  app.get('/api/library/alislam/search', handleAlislamSearch);
  app.get('/api/library/alislam/book/:slug', handleAlislamBook);
  app.get('/api/library/pdf', handlePdfProxy);
  app.get('/api/library/cover', handleCoverProxy);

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
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Noorul Quran running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
