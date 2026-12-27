/** Kaaba coordinates in Makkah, Saudi Arabia */
export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

function toRad(d: number) { return (d * Math.PI) / 180; }
function toDeg(r: number) { return (r * 180) / Math.PI; }

/** Exact great-circle initial bearing from (lat, lng) to the Kaaba (0–360° clockwise from True North). */
export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLambda = toRad(KAABA_LNG - lng);
  const y = Math.sin(dLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLambda);
  const brng = toDeg(Math.atan2(y, x));
  return (brng + 360) % 360;
}

/** Haversine distance to the Kaaba in kilometers. */
export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = toRad(KAABA_LAT - lat);
  const dLng = toRad(KAABA_LNG - lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat)) * Math.cos(toRad(KAABA_LAT)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearingCardinalBn(deg: number): string {
  const dirs = ['উত্তর', 'উত্তর-পূর্ব', 'পূর্ব', 'দক্ষিণ-পূর্ব', 'দক্ষিণ', 'দক্ষিণ-পশ্চিম', 'পশ্চিম', 'উত্তর-পশ্চিম'];
  return dirs[Math.round(deg / 45) % 8];
}

export function bearingCardinalEn(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

/** Fetches bearing from free AlAdhan Qibla API with local spherical trig fallback. */
export async function resolveQiblaBearing(
  lat: number,
  lng: number
): Promise<{ bearing: number; source: 'aladhan' | 'local' }> {
  try {
    const res = await fetch(`https://api.aladhan.com/v1/qibla/${lat.toFixed(4)}/${lng.toFixed(4)}`);
    if (!res.ok) throw new Error('HTTP error');
    const json = (await res.json()) as { code?: number; data?: { direction?: number } };
    if (json.code === 200 && typeof json.data?.direction === 'number') {
      return { bearing: (json.data.direction + 360) % 360, source: 'aladhan' };
    }
  } catch {
    // fallback to exact local spherical bearing
  }
  return { bearing: calculateQiblaBearing(lat, lng), source: 'local' };
}
