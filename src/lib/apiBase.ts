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
