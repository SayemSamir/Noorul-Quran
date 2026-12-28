export interface DetectedLocation {
  lat: number;
  lng: number;
  accuracyMeters: number | null;
  source: 'capacitor' | 'gps' | 'network-ip';
  cityHint?: string;
}

export type GeolocationFailureReason =
  | 'permission-denied'
  | 'unavailable'
  | 'timeout'
  | 'unsupported';

interface CapacitorGeolocationPlugin {
  requestPermissions?: () => Promise<{ location?: string; coarseLocation?: string }>;
  getCurrentPosition?: (opts?: {
    enableHighAccuracy?: boolean;
    timeout?: number;
    maximumAge?: number;
  }) => Promise<{ coords: { latitude: number; longitude: number; accuracy?: number } }>;
}

function getCapacitorGeolocation(): CapacitorGeolocationPlugin | null {
  const w = window as unknown as {
    Capacitor?: { Plugins?: { Geolocation?: CapacitorGeolocationPlugin } };
  };
  return w.Capacitor?.Plugins?.Geolocation ?? null;
}

function getBrowserPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject({ code: 0, message: 'Geolocation unsupported' });
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

async function fetchNetworkIpLocation(): Promise<DetectedLocation | null> {
  // 1. GeoJS (supports CORS Access-Control-Allow-Origin: * cleanly over HTTPS)
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        latitude?: string;
        longitude?: string;
        city?: string;
        country?: string;
      };
      const lat = Number.parseFloat(String(data.latitude ?? ''));
      const lng = Number.parseFloat(String(data.longitude ?? ''));
      if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
        return {
          lat,
          lng,
          accuracyMeters: null,
          source: 'network-ip',
          cityHint: [data.city, data.country].filter(Boolean).join(', ') || undefined,
        };
      }
    }
  } catch {
    // try secondary free CORS endpoint
  }

  // 2. ipwho.is GET fallback
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch('https://ipwho.is/', { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        latitude?: number;
        longitude?: number;
        city?: string;
        country?: string;
      };
      if (data.success !== false && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        return {
          lat: data.latitude,
          lng: data.longitude,
          accuracyMeters: null,
          source: 'network-ip',
          cityHint: [data.city, data.country].filter(Boolean).join(', ') || undefined,
        };
      }
    }
  } catch {
    // ignore
  }

  return null;
}

/**
 * Multi-layer location detector:
 * 1) Capacitor Geolocation on native Android (if plugin present)
 * 2) Browser GPS (preferHighAccuracy, then low-accuracy network/Wi-Fi retry on timeout/unavailable)
 * 3) Transparent free CORS IP-geolocation fallback when browser GPS is unavailable/blocked
 */
export async function detectUserLocation(options?: {
  preferHighAccuracy?: boolean;
  allowIpFallback?: boolean;
}): Promise<{ ok: true; location: DetectedLocation } | { ok: false; reason: GeolocationFailureReason }> {
  const preferHigh = options?.preferHighAccuracy ?? true;
  const allowIpFallback = options?.allowIpFallback ?? true;

  // 1. Native Android Capacitor plugin if available
  const capGeo = getCapacitorGeolocation();
  if (capGeo?.getCurrentPosition) {
    try {
      if (capGeo.requestPermissions) {
        await capGeo.requestPermissions().catch(() => {});
      }
      const pos = await capGeo.getCurrentPosition({
        enableHighAccuracy: preferHigh,
        timeout: 10000,
        maximumAge: 60000,
      });
      if (pos?.coords) {
        return {
          ok: true,
          location: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyMeters:
              typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : null,
            source: 'capacitor',
          },
        };
      }
    } catch {
      // fall through to standard browser geolocation
    }
  }

  let reason: GeolocationFailureReason = 'unsupported';

  // 2. Standard browser Geolocation API (with smart low-accuracy retry on indoor timeout)
  if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    try {
      const pos = await getBrowserPosition({
        enableHighAccuracy: preferHigh,
        timeout: 9000,
        maximumAge: 60000,
      });
      return {
        ok: true,
        location: {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyMeters: Number.isFinite(pos.coords.accuracy)
            ? Math.round(pos.coords.accuracy)
            : null,
          source: 'gps',
        },
      };
    } catch (err) {
      const code = (err as { code?: number })?.code ?? 0;
      if (code === 1) {
        reason = 'permission-denied';
      } else {
        reason = code === 3 ? 'timeout' : 'unavailable';
        // Retry immediately with Wi-Fi / cell tower accuracy when high-accuracy GPS fails indoors
        if (preferHigh) {
          try {
            const coarse = await getBrowserPosition({
              enableHighAccuracy: false,
              timeout: 9000,
              maximumAge: 300000,
            });
            return {
              ok: true,
              location: {
                lat: coarse.coords.latitude,
                lng: coarse.coords.longitude,
                accuracyMeters: Number.isFinite(coarse.coords.accuracy)
                  ? Math.round(coarse.coords.accuracy)
                  : null,
                source: 'gps',
              },
            };
          } catch (retryErr) {
            const rCode = (retryErr as { code?: number })?.code ?? 0;
            if (rCode === 1) reason = 'permission-denied';
            else if (rCode === 3) reason = 'timeout';
            else reason = 'unavailable';
          }
        }
      }
    }
  }

  // 3. Free client-side network IP geolocation fallback (transparently labeled as approximate)
  if (allowIpFallback) {
    const ipLoc = await fetchNetworkIpLocation();
    if (ipLoc) {
      return { ok: true, location: ipLoc };
    }
  }

  return { ok: false, reason };
}
