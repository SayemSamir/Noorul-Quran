/**
 * Pure client-side great-circle Qibla bearing & Haversine distance calculator.
 * Kaaba coordinates (Masjid al-Haram, Makkah): 21.422487° N, 39.826206° E.
 */

export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Returns Qibla bearing in degrees clockwise from True North [0, 360). */
export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLambda = toRad(KAABA_LNG - lng);

  const y = Math.sin(dLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLambda);
  const deg = toDeg(Math.atan2(y, x));
  return (deg + 360) % 360;
}

/** Returns great-circle distance to the Kaaba in kilometers. */
export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = toRad(KAABA_LAT - lat);
  const dLng = toRad(KAABA_LNG - lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat)) * Math.cos(toRad(KAABA_LAT)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const CARDINALS: Array<{ bn: string; en: string }> = [
  { bn: 'উত্তর', en: 'N' },
  { bn: 'উত্তর-পূর্ব', en: 'NE' },
  { bn: 'পূর্ব', en: 'E' },
  { bn: 'দক্ষিণ-পূর্ব', en: 'SE' },
  { bn: 'দক্ষিণ', en: 'S' },
  { bn: 'দক্ষিণ-পশ্চিম', en: 'SW' },
  { bn: 'পশ্চিম', en: 'W' },
  { bn: 'উত্তর-পশ্চিম', en: 'NW' },
];

export function getCardinalDirection(deg: number): { bn: string; en: string } {
  const norm = ((deg % 360) + 360) % 360;
  const idx = Math.round(norm / 45) % 8;
  return CARDINALS[idx];
}
