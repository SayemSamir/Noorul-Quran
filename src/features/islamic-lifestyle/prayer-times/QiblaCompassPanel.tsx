import React, { useEffect, useState } from 'react';
import { Compass, MapPin, Navigation, RotateCcw } from 'lucide-react';
import type { UiLang } from '../../../types';
import { numLocal } from '../shared/formatters';
import {
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  getCardinalDirection,
} from '../shared/qibla';

interface QiblaCompassPanelProps {
  uiLang: UiLang;
  dark: boolean;
  lat: number;
  lng: number;
  locationLabel: string;
}

export function QiblaCompassPanel({
  uiLang,
  dark,
  lat,
  lng,
  locationLabel,
}: QiblaCompassPanelProps) {
  const bn = uiLang === 'bn';
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorError, setSensorError] = useState<string | null>(null);

  const bearing = calculateQiblaBearing(lat, lng);
  const distanceKm = calculateDistanceToKaabaKm(lat, lng);
  const cardinal = getCardinalDirection(bearing);

  useEffect(() => {
    if (!sensorActive) return;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (typeof ev.webkitCompassHeading === 'number' && Number.isFinite(ev.webkitCompassHeading)) {
        setDeviceHeading(ev.webkitCompassHeading);
      } else if (typeof e.alpha === 'number' && Number.isFinite(e.alpha)) {
        setDeviceHeading((360 - e.alpha) % 360);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [sensorActive]);

  const toggleLiveCompass = async () => {
    if (sensorActive) {
      setSensorActive(false);
      setDeviceHeading(null);
      return;
    }
    setSensorError(null);
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorError(
        bn
          ? 'এই ডিভাইস বা ব্রাউজারে কম্পাস সেন্সর নেই। নিচের ডিগ্রি অনুযায়ী উত্তর দিক মিলিয়ে কিবলা নির্ণয় করুন।'
          : 'Compass orientation sensor is not available on this device/browser. Align the dial with True North using the calculated bearing.'
      );
      return;
    }

    const DOE = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res !== 'granted') {
          setSensorError(
            bn
              ? 'কম্পাস সেন্সরের অনুমতি পাওয়া যায়নি। ম্যানুয়াল উত্তর দিক নির্দেশক ব্যবহার করুন।'
              : 'Motion sensor permission was denied. Use the static bearing relative to North.'
          );
          return;
        }
      } catch {
        setSensorError(
          bn ? 'কম্পাস সেন্সর চালু করা যায়নি।' : 'Could not enable live compass sensor.'
        );
        return;
      }
    }

    setSensorActive(true);
  };

  const dialRotation = deviceHeading !== null ? -deviceHeading : 0;
  const qiblaRelative = deviceHeading !== null ? (bearing - deviceHeading + 360) % 360 : bearing;
  const isAligned = deviceHeading !== null && (qiblaRelative <= 8 || qiblaRelative >= 352);

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';
  const muted = dark ? 'text-[#a8b3aa]' : 'text-[#4f5d56]';

  return (
    <div className={`rounded-2xl border p-5 sm:p-6 space-y-6 ${card}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#d6b36a]" />
            <span>{bn ? 'কিবলার দিক নির্দেশক (পবিত্র কাবা)' : 'Qibla Direction Compass'}</span>
          </h3>
          <p className={`text-xs mt-1 flex items-center gap-1.5 ${muted}`}>
            <MapPin className="w-3.5 h-3.5 text-[#d6b36a]" />
            <span>{locationLabel}</span>
            <span>·</span>
            <span className="tabular-nums">
              {lat.toFixed(4)}° N, {lng.toFixed(4)}° E
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void toggleLiveCompass()}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition w-fit ${
            sensorActive
              ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/45'
              : dark
              ? 'bg-white/5 border-white/15 hover:border-[#d6b36a]'
              : 'bg-[#f8f6f0] border-[#052e24]/15 hover:border-[#052e24]/40'
          }`}
        >
          {sensorActive ? <RotateCcw className="w-3.5 h-3.5" /> : <Navigation className="w-3.5 h-3.5" />}
          <span>
            {sensorActive
              ? bn
                ? 'স্থির উত্তর মোডে ফিরুন'
                : 'Reset to Static North'
              : bn
              ? 'লাইভ ডিভাইস কম্পাস চালু করুন'
              : 'Enable Live Device Compass'}
          </span>
        </button>
      </div>

      {sensorError && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300">
          {sensorError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        {/* SVG Compass Dial */}
        <div className="flex flex-col items-center justify-center py-2">
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
            <svg viewBox="0 0 260 260" className="w-full h-full select-none" role="img" aria-label={bn ? 'কিবলা কম্পাস' : 'Qibla compass dial'}>
              <circle
                cx="130"
                cy="130"
                r="118"
                fill={dark ? '#080f0d' : '#f8f6f0'}
                stroke={isAligned ? '#10b981' : dark ? 'rgba(214,179,106,0.35)' : 'rgba(5,46,36,0.18)'}
                strokeWidth="2"
              />
              <circle
                cx="130"
                cy="130"
                r="92"
                fill="none"
                stroke={dark ? 'rgba(214,179,106,0.15)' : 'rgba(5,46,36,0.1)'}
                strokeDasharray="4 4"
                strokeWidth="1"
              />

              {/* Rotating dial ring with cardinal points */}
              <g
                style={{
                  transform: `rotate(${dialRotation}deg)`,
                  transformOrigin: '130px 130px',
                  transition: 'transform 160ms linear',
                }}
              >
                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                  <line
                    key={deg}
                    x1="130"
                    y1="16"
                    x2="130"
                    y2={deg % 90 === 0 ? '28' : '22'}
                    stroke={deg === 0 ? '#d6b36a' : dark ? 'rgba(245,242,234,0.3)' : 'rgba(5,46,36,0.28)'}
                    strokeWidth={deg % 90 === 0 ? '2' : '1'}
                    transform={`rotate(${deg} 130 130)`}
                  />
                ))}
                <text x="130" y="44" textAnchor="middle" fontSize="13" fontWeight="700" fill="#d6b36a">
                  N
                </text>
                <text x="218" y="135" textAnchor="middle" fontSize="12" fontWeight="600" fill={dark ? '#a8b3aa' : '#4f5d56'}>
                  E
                </text>
                <text x="130" y="225" textAnchor="middle" fontSize="12" fontWeight="600" fill={dark ? '#a8b3aa' : '#4f5d56'}>
                  S
                </text>
                <text x="42" y="135" textAnchor="middle" fontSize="12" fontWeight="600" fill={dark ? '#a8b3aa' : '#4f5d56'}>
                  W
                </text>
              </g>

              {/* Qibla Pointer Arrow */}
              <g
                style={{
                  transform: `rotate(${qiblaRelative}deg)`,
                  transformOrigin: '130px 130px',
                  transition: 'transform 180ms ease-out',
                }}
              >
                <line
                  x1="130"
                  y1="130"
                  x2="130"
                  y2="38"
                  stroke={isAligned ? '#10b981' : '#0b4635'}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <polygon
                  points="130,22 121,42 139,42"
                  fill={isAligned ? '#10b981' : '#d6b36a'}
                />
                <rect
                  x="123"
                  y="46"
                  width="14"
                  height="14"
                  rx="2"
                  fill="#052e24"
                  stroke="#d6b36a"
                  strokeWidth="1.5"
                />
              </g>

              <circle cx="130" cy="130" r="7" fill="#d6b36a" />
              <circle cx="130" cy="130" r="3" fill="#052e24" />
            </svg>
          </div>
          <p className={`text-xs mt-2 text-center ${muted}`}>
            {sensorActive && deviceHeading !== null
              ? isAligned
                ? bn
                  ? 'কিবলার দিক বরাবর মিলে গেছে!'
                  : 'Aligned with the Qibla direction.'
                : bn
                ? `ডিভাইস কোণ: ${numLocal(Math.round(deviceHeading), 'bn')}° · সবুজ তীর সোজা রাখুন`
                : `Device heading: ${Math.round(deviceHeading)}° · Point arrow straight up`
              : bn
              ? 'উত্তর দিক (N) বরাবর মোবাইল রেখে সোনালী তীরের দিকে মুখ করুন।'
              : 'Align N with True North and face the gold marker.'}
          </p>
        </div>

        {/* Bearing Readouts & Verification Notes */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className={`rounded-xl border p-4 ${dark ? 'bg-[#080f0d] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10'}`}>
              <p className={`text-xs ${muted}`}>{bn ? 'কিবলা কোণ (উত্তর থেকে)' : 'Qibla Bearing'}</p>
              <p className="text-2xl font-bold tabular-nums mt-1 text-[#d6b36a]">
                {numLocal(bearing.toFixed(1), uiLang)}°
              </p>
              <p className={`text-xs mt-0.5 ${muted}`}>{bn ? cardinal.bn : cardinal.en}</p>
            </div>
            <div className={`rounded-xl border p-4 ${dark ? 'bg-[#080f0d] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10'}`}>
              <p className={`text-xs ${muted}`}>{bn ? 'কাবার দূরত্ব' : 'Distance to Kaaba'}</p>
              <p className="text-2xl font-bold tabular-nums mt-1">
                {numLocal(Math.round(distanceKm).toLocaleString('en-US'), uiLang)}
              </p>
              <p className={`text-xs mt-0.5 ${muted}`}>{bn ? 'কিলোমিটার' : 'kilometers'}</p>
            </div>
          </div>

          <div className={`rounded-xl border p-4 space-y-2 text-xs leading-relaxed ${dark ? 'bg-[#080f0d] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10'}`}>
            <p className="font-bold">
              {bn ? 'গণনা পদ্ধতি ও সীমাবদ্ধতা' : 'Calculation Basis & Limits'}
            </p>
            <p className={muted}>
              {bn
                ? 'মক্কার পবিত্র কাবার স্থানাঙ্ক (21.4225° N, 39.8262° E) ধরে গ্রেট-সার্কেল (Spherical Bearing) সূত্রে কিবলার কোণ নির্ণয় করা হয়েছে।'
                : 'Calculated offline using the exact great-circle spherical bearing toward the Kaaba (21.4225° N, 39.8262° E).'}
            </p>
            <p className={muted}>
              {bn
                ? 'ডেস্কটপ বা ম্যাগনেটোমিটার-বিহীন ডিভাইসে লাইভ সেন্সর কাজ নাও করতে পারে; আশপাশের লোহা/চুম্বক থেকে দূরে রেখে সাধারণ কম্পাস বা স্থানীয় মসজিদের সাথে মিলিয়ে নিন।'
                : 'Live orientation requires mobile magnetometer hardware. Keep away from metal objects or magnetic cases and verify locally with a masjid or physical compass when needed.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
