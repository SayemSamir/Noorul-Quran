import type { Request, Response } from 'express';

const TROY_OUNCE_TO_GRAMS = 31.1034768;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const SUPPORTED_CURRENCIES = ['BDT', 'USD', 'SAR', 'GBP', 'EUR', 'INR'] as const;

interface CachedMetalsPayload {
  available: boolean;
  fetchedAt: string;
  source: string;
  goldUsdPerGram: number | null;
  silverUsdPerGram: number | null;
  rates: Record<string, number>;
  note: string;
}

let cachedEntry: { expiresAt: number; payload: CachedMetalsPayload } | null = null;

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'NoorulQuran/2.0' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function handleLifestyleMetalsProxy(_req: Request, res: Response): Promise<void> {
  const now = Date.now();
  if (cachedEntry && cachedEntry.expiresAt > now) {
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.json(cachedEntry.payload);
    return;
  }

  const [xauRes, xagRes, fxRes] = await Promise.all([
    fetchJsonWithTimeout<{ price?: number; updatedAt?: string }>('https://api.gold-api.com/price/XAU'),
    fetchJsonWithTimeout<{ price?: number; updatedAt?: string }>('https://api.gold-api.com/price/XAG'),
    fetchJsonWithTimeout<{ rates?: Record<string, number> }>('https://open.er-api.com/v6/latest/USD'),
  ]);

  const goldUsdPerOz = typeof xauRes?.price === 'number' && xauRes.price > 0 ? xauRes.price : null;
  const silverUsdPerOz = typeof xagRes?.price === 'number' && xagRes.price > 0 ? xagRes.price : null;

  const rates: Record<string, number> = { USD: 1 };
  if (fxRes?.rates && typeof fxRes.rates === 'object') {
    for (const code of SUPPORTED_CURRENCIES) {
      const val = fxRes.rates[code];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        rates[code] = val;
      }
    }
  }

  const hasMetals = goldUsdPerOz !== null || silverUsdPerOz !== null;
  const payload: CachedMetalsPayload = {
    available: hasMetals,
    fetchedAt: new Date().toISOString(),
    source: hasMetals
      ? 'gold-api.com (International Spot XAU/XAG) + open.er-api.com (FX)'
      : 'Unavailable',
    goldUsdPerGram: goldUsdPerOz !== null ? Number((goldUsdPerOz / TROY_OUNCE_TO_GRAMS).toFixed(4)) : null,
    silverUsdPerGram:
      silverUsdPerOz !== null ? Number((silverUsdPerOz / TROY_OUNCE_TO_GRAMS).toFixed(4)) : null,
    rates,
    note: hasMetals
      ? 'International spot reference only. Verify local jeweler/BAJUS retail rate before paying Zakat.'
      : 'Live spot price feed could not be reached. Please enter your local per-gram rate manually.',
  };

  if (hasMetals) {
    cachedEntry = { expiresAt: now + CACHE_TTL_MS, payload };
  }

  res.setHeader('Cache-Control', hasMetals ? 'public, max-age=1800' : 'no-store');
  res.json(payload);
}
