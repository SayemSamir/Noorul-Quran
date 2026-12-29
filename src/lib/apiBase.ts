import { Capacitor, CapacitorHttp } from '@capacitor/core';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

/**
 * Resolves a backend API path against an optional VITE_API_BASE_URL.
 * - On web / full-stack dev & server deployments, defaults to '' (same-origin `/api/*`).
 * - On standalone Capacitor APK or static Netlify deploys, set VITE_API_BASE_URL
 *   to point to a hosted Express backend if desired.
 */
export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return RAW_API_BASE ? `${RAW_API_BASE}${normalized}` : normalized;
}

export function isNativeApp(): boolean {
  try {
    return typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

let cachedBackendState: boolean | null = null;
let backendProbePromise: Promise<boolean> | null = null;

/**
 * Probes whether the Express `/api/*` backend is actually reachable (as opposed
 * to a static host or Capacitor WebView returning SPA `index.html` or 404).
 */
export function isBackendAvailableSync(): boolean | null {
  return cachedBackendState;
}

export async function detectBackendAvailable(force = false): Promise<boolean> {
  if (!force && cachedBackendState !== null) return cachedBackendState;
  if (!force && backendProbePromise) return backendProbePromise;

  // In a native Capacitor APK without an explicit remote VITE_API_BASE_URL,
  // `https://localhost/api/*` points at the bundled static `www/` folder.
  if (isNativeApp() && !RAW_API_BASE) {
    cachedBackendState = false;
    return false;
  }

  backendProbePromise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(apiUrl('/api/reciters-assets'), {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      const ok = res.ok && ct.includes('application/json');
      cachedBackendState = ok;
      return ok;
    } catch {
      cachedBackendState = false;
      return false;
    } finally {
      clearTimeout(timer);
      backendProbePromise = null;
    }
  })();

  return backendProbePromise;
}

export function markBackendUnavailable(): void {
  cachedBackendState = false;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.includes(',') ? base64.split(',').pop() || '' : base64;
  const binary = atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function resolveAbsoluteUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://localhost';
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${origin}${cleanPath}`;
}

/**
 * Fetches binary bytes natively via CapacitorHttp when running inside an Android/iOS
 * Capacitor shell (bypassing WebView CORS restrictions cleanly).
 */
export async function nativeHttpGetBytes(url: string): Promise<Uint8Array> {
  const res = await CapacitorHttp.get({
    url: resolveAbsoluteUrl(url),
    responseType: 'arraybuffer',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36',
    },
  });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = res.data;
  if (typeof data === 'string') {
    return base64ToUint8Array(data);
  }
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data);
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  throw new Error('Unsupported CapacitorHttp binary payload');
}

export async function nativeHttpPostJson<T>(url: string, body: unknown): Promise<T> {
  const res = await CapacitorHttp.post({
    url: resolveAbsoluteUrl(url),
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    data: body,
  });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`HTTP ${res.status}`);
  }
  if (typeof res.data === 'string') {
    return JSON.parse(res.data) as T;
  }
  return res.data as T;
}

export async function nativeHttpGetText(url: string): Promise<string> {
  const res = await CapacitorHttp.get({
    url: resolveAbsoluteUrl(url),
    responseType: 'text',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36',
    },
  });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`HTTP ${res.status}`);
  }
  return typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
}
