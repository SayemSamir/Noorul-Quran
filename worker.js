/**
 * Quran Foundation API proxy — Cloudflare Worker
 * ------------------------------------------------------------------
 * Purpose: the official Quran Foundation API
 * (https://apis.quran.foundation/content/api/v4) requires OAuth2
 * (x-client-id + x-auth-token headers). Browser code must NEVER hold
 * the client_secret, so this Worker exchanges the secret server-side
 * for a short-lived access token and proxies requests.
 *
 * Setup (one time):
 *   wrangler secret put QURAN_CLIENT_ID
 *   wrangler secret put QURAN_CLIENT_SECRET
 *   wrangler deploy
 * Then point the website at this worker by enabling the legacy
 * endpoint fallback already embedded in index.html — the embedded,
 * verified per-surah mapping works without any proxy; this worker
 * is for live official-API sync/refresh.
 *
 * Secrets live ONLY in Worker environment variables — never in
 * client-side JavaScript, index.html, or any shipped bundle.
 */

const TOKEN_URL = "https://oauth2.quran.foundation/oauth2/token";
const API_BASE = "https://apis.quran.foundation/content/api/v4";

let cachedToken = null;
let tokenExpiresAt = 0;

async function getAccessToken(env) {
  const now = Date.now();
  if (cachedToken && tokenExpiresAt > now + 30_000) return cachedToken;

  const basic = btoa(`${env.QURAN_CLIENT_ID}:${env.QURAN_CLIENT_SECRET}`);
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": `Basic ${basic}`,
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${res.status}`);
  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiresAt = now + (data.expires_in || 3600) * 1000;
  return cachedToken;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS });
    }

    // Only proxy chapter-reciter endpoints (chapter-reciter IDs are
    // NOT interchangeable with ayah-by-ayah recitation IDs).
    const m = url.pathname.match(
      /^\/resources\/chapter_reciters$|^\/chapter_recitations\/(\d+)(?:\/(\d+))?$/
    );
    if (!m) {
      return Response.json(
        { error: "Not found. Use /resources/chapter_reciters or /chapter_recitations/{reciterId}/{chapter}." },
        { status: 404, headers: CORS }
      );
    }

    try {
      const token = await getAccessToken(env);
      const upstream = await fetch(`${API_BASE}${url.pathname}`, {
        headers: {
          "x-client-id": env.QURAN_CLIENT_ID,
          "x-auth-token": token,
          "Accept": "application/json",
        },
      });
      const body = await upstream.text();
      return new Response(body, {
        status: upstream.status,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    } catch {
      return Response.json(
        { error: "Upstream service temporarily unavailable" },
        { status: 502, headers: CORS }
      );
    }
  },
};
