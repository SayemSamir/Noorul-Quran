import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { BD_DISTRICTS, findDistrictById, findNearestDistrict } from '../shared/bdDistricts';
import { numLocal } from '../shared/formatters';
import {
  bearingCardinalBn,
  bearingCardinalEn,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  resolveQiblaBearing,
} from './qiblaMath';

interface QiblaFinderModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface CompassEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

export function QiblaFinderModule({ uiLang, dark }: QiblaFinderModuleProps) {
  const bn = uiLang === 'bn';
  const [districtId, setDistrictId] = useState('dhaka');
  const [lat, setLat] = useState(23.8103);
  const [lng, setLng] = useState(90.4125);
  const [manualLat, setManualLat] = useState('23.8103');
  const [manualLng, setManualLng] = useState('90.4125');
  const [locLabel, setLocLabel] = useState(bn ? 'ঢাকা জেলা' : 'Dhaka District');
  const [bearing, setBearing] = useState(() => calculateQiblaBearing(23.8103, 90.4125));
  const [bearingSource, setBearingSource] = useState<'aladhan' | 'local'>('local');
  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState<
    'idle' | 'listening' | 'unsupported' | 'denied'
  >('idle');
  const [sensorAccuracyDeg, setSensorAccuracyDeg] = useState<number | null>(null);
  const [locStatus, setLocStatus] = useState<string | null>(null);

  const distanceKm = useMemo(() => calculateDistanceToKaabaKm(lat, lng), [lat, lng]);

  useEffect(() => {
    let active = true;
    resolveQiblaBearing(lat, lng).then((res) => {
      if (!active) return;
      setBearing(res.bearing);
      setBearingSource(res.source);
    });
    return () => {
      active = false;
    };
  }, [lat, lng]);

  const handleSelectDistrict = (id: string) => {
    const d = findDistrictById(id);
    setDistrictId(d.id);
    setLat(d.lat);
    setLng(d.lng);
    setManualLat(d.lat.toFixed(4));
    setManualLng(d.lng.toFixed(4));
    setLocLabel(bn ? `${d.bn} জেলা` : `${d.en} District`);
    setLocStatus(null);
  };

  const handleApplyManualCoords = (e: React.FormEvent) => {
    e.preventDefault();
    const la = Number.parseFloat(manualLat);
    const ln = Number.parseFloat(manualLng);
    if (!Number.isFinite(la) || !Number.isFinite(ln) || la < -90 || la > 90 || ln < -180 || ln > 180) {
      setLocStatus(bn ? 'সঠিক অক্ষাংশ (−৯০ থেকে ৯০) ও দ্রাঘিমাংশ (−১৮০ থেকে ১৮০) দিন।' : 'Enter valid latitude (−90 to 90) and longitude (−180 to 180).');
      return;
    }
    setLat(la);
    setLng(ln);
    setLocLabel(`${la.toFixed(4)}, ${ln.toFixed(4)}`);
    setLocStatus(bn ? 'কাস্টম স্থানাঙ্ক প্রয়োগ করা হয়েছে।' : 'Custom coordinates applied.');
  };

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) {
      setLocStatus(bn ? 'এই ডিভাইসে GPS সুবিধা নেই।' : 'GPS/Geolocation is unavailable on this device.');
      return;
    }
    setLocStatus(bn ? 'অবস্থান নির্ণয় করা হচ্ছে...' : 'Detecting location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const la = pos.coords.latitude;
        const ln = pos.coords.longitude;
        const near = findNearestDistrict(la, ln);
        setLat(la);
        setLng(ln);
        setManualLat(la.toFixed(4));
        setManualLng(ln.toFixed(4));
        setDistrictId(near.id);
        setLocLabel(bn ? `বর্তমান অবস্থান (${near.bn})` : `Current GPS (${near.en})`);
        setLocStatus(
          bn
            ? `GPS নির্ভুলতা: প্রায় ±${numLocal(Math.round(pos.coords.accuracy), 'bn')} মিটার`
            : `GPS accuracy: approx ±${Math.round(pos.coords.accuracy)}m`
        );
      },
      () => {
        setLocStatus(
          bn
            ? 'লোকেশন অনুমতি পাওয়া যায়নি। নিচ থেকে জেলা বা অক্ষাংশ/দ্রাঘিমাংশ দিন।'
            : 'Location permission denied. Choose a district or enter coordinates manually.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const startCompassSensor = async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorStatus('unsupported');
      return;
    }
    const devEvent = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devEvent.requestPermission === 'function') {
      try {
        const perm = await devEvent.requestPermission();
        if (perm !== 'granted') {
          setSensorStatus('denied');
          return;
        }
      } catch {
        setSensorStatus('denied');
        return;
      }
    }
    setSensorStatus('listening');
  };

  useEffect(() => {
    if (sensorStatus !== 'listening') return;
    let receivedAny = false;
    const handler = (ev: Event) => {
      const e = ev as CompassEvent;
      let h: number | null = null;
      if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
        h = e.webkitCompassHeading;
        if (typeof e.webkitCompassAccuracy === 'number' && e.webkitCompassAccuracy >= 0) {
          setSensorAccuracyDeg(Math.round(e.webkitCompassAccuracy));
        }
      } else if (typeof e.alpha === 'number') {
        h = (360 - e.alpha) % 360;
      }
      if (h !== null) {
        receivedAny = true;
        setHeading(h);
      }
    };
    window.addEventListener('deviceorientationabsolute', handler, true);
    window.addEventListener('deviceorientation', handler, true);

    const timer = window.setTimeout(() => {
      if (!receivedAny) {
        setSensorStatus('unsupported');
      }
    }, 2500);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('deviceorientationabsolute', handler, true);
      window.removeEventListener('deviceorientation', handler, true);
    };
  }, [sensorStatus]);

  // Rotation angles
  const dialRotation = heading !== null ? -heading : 0;
  const relativeQibla = heading !== null ? (bearing - heading + 360) % 360 : bearing;
  const isAligned = heading !== null && (relativeQibla < 8 || relativeQibla > 352);

  const card = dark
    ? 'bg-[#0c261c] border-[#d4af37]/20 text-[#f5efe2]'
    : 'bg-[#fffdf8] border-[#063120]/10 text-[#142921]';
  const subtle = dark ? 'bg-[#081b14] border-white/10' : 'bg-[#f4f0e5] border-[#063120]/10';

  return (
    <div className="space-y-4 font-bengali">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Interactive Compass Card */}
        <div className={`lg:col-span-7 rounded-2xl border p-5 sm:p-6 flex flex-col items-center space-y-5 ${card}`}>
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#d4af37]" />
                {bn ? 'কিবলা কম্পাস' : 'Qibla Compass'}
              </h2>
              <p className="text-xs opacity-70">{locLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => void startCompassSensor()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0b4b33] text-[#f0d784] text-xs font-semibold cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" />
              {sensorStatus === 'listening'
                ? bn
                  ? 'সেন্সর সক্রিয়'
                  : 'Sensor Active'
                : bn
                ? 'কম্পাস চালু করুন'
                : 'Enable Compass'}
            </button>
          </div>

          {/* Animated SVG Compass */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
            <div
              className={`absolute inset-0 rounded-full border-4 transition-colors ${
                isAligned
                  ? 'border-[#16a34a] shadow-[0_0_32px_rgba(22,163,74,0.35)]'
                  : 'border-[#d4af37]/50'
              } ${dark ? 'bg-[#081b14]' : 'bg-[#f8f4e8]'}`}
            />

            {/* Rotating Dial (N/E/S/W + degrees) */}
            <svg
              viewBox="0 0 240 240"
              className="w-full h-full transition-transform duration-300 ease-out"
              style={{ transform: `rotate(${dialRotation}deg)` }}
            >
              <circle cx="120" cy="120" r="102" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="1" />
              <text x="120" y="28" textAnchor="middle" fill="#dc2626" fontWeight="700" fontSize="14">N</text>
              <text x="212" y="125" textAnchor="middle" fill="currentColor" opacity="0.65" fontWeight="600" fontSize="12">E</text>
              <text x="120" y="222" textAnchor="middle" fill="currentColor" opacity="0.65" fontWeight="600" fontSize="12">S</text>
              <text x="28" y="125" textAnchor="middle" fill="currentColor" opacity="0.65" fontWeight="600" fontSize="12">W</text>
              {Array.from({ length: 24 }).map((_, i) => {
                const ang = i * 15;
                return (
                  <line
                    key={ang}
                    x1="120"
                    y1={i % 6 === 0 ? 34 : 38}
                    x2="120"
                    y2="46"
                    stroke="currentColor"
                    strokeOpacity={i % 6 === 0 ? 0.65 : 0.25}
                    strokeWidth={i % 6 === 0 ? 2 : 1}
                    transform={`rotate(${ang} 120 120)`}
                  />
                );
              })}

              {/* Kaaba Direction Needle */}
              <g transform={`rotate(${bearing} 120 120)`}>
                <line x1="120" y1="120" x2="120" y2="38" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" />
                <polygon points="120,24 111,44 129,44" fill="#d4af37" stroke="#063120" strokeWidth="1" />
                <rect x="112" y="48" width="16" height="16" rx="2" fill="#063120" stroke="#d4af37" strokeWidth="1.5" />
              </g>
              <circle cx="120" cy="120" r="8" fill="#d4af37" stroke="#063120" strokeWidth="2" />
            </svg>
          </div>

          {/* Readouts */}
          <div className="grid grid-cols-3 gap-2.5 w-full text-center">
            <div className={`rounded-xl border p-3 ${subtle}`}>
              <p className="text-[11px] opacity-65">{bn ? 'কিবলা কোণ' : 'Qibla Bearing'}</p>
              <p className="text-lg font-bold tabular-nums text-[#d4af37]">
                {numLocal(bearing.toFixed(1), uiLang)}°
              </p>
              <p className="text-[10px] opacity-70">
                {bn ? bearingCardinalBn(bearing) : bearingCardinalEn(bearing)}
              </p>
            </div>
            <div className={`rounded-xl border p-3 ${subtle}`}>
              <p className="text-[11px] opacity-65">{bn ? 'ডিভাইস হেডিং' : 'Heading'}</p>
              <p className="text-lg font-bold tabular-nums">
                {heading !== null ? `${numLocal(Math.round(heading), uiLang)}°` : '--'}
              </p>
              <p className="text-[10px] opacity-70">
                {sensorStatus === 'listening' && heading !== null
                  ? bn
                    ? 'লাইভ'
                    : 'Live'
                  : bn
                  ? 'অপেক্ষমাণ'
                  : 'Standby'}
              </p>
            </div>
            <div className={`rounded-xl border p-3 ${subtle}`}>
              <p className="text-[11px] opacity-65">{bn ? 'কাবার দূরত্ব' : 'Distance'}</p>
              <p className="text-lg font-bold tabular-nums">
                {numLocal(Math.round(distanceKm).toLocaleString('en-US'), uiLang)}
              </p>
              <p className="text-[10px] opacity-70">{bn ? 'কিমি' : 'km'}</p>
            </div>
          </div>

          {/* Honest Sensor Accuracy / Fallback Status */}
          <div className={`w-full rounded-xl border px-3.5 py-2.5 text-xs flex items-start gap-2 ${subtle}`}>
            {sensorStatus === 'unsupported' || sensorStatus === 'denied' ? (
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            ) : (
              <RefreshCw className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-semibold">
                {sensorStatus === 'unsupported'
                  ? bn
                    ? 'এই ডিভাইসে ওরিয়েন্টেশন সেন্সর পাওয়া যায়নি'
                    : 'Orientation sensor unavailable on this device'
                  : sensorStatus === 'denied'
                  ? bn
                    ? 'কম্পাস সেন্সর অনুমতি প্রত্যাখ্যাত হয়েছে'
                    : 'Compass sensor permission denied'
                  : sensorAccuracyDeg !== null
                  ? bn
                    ? `সেন্সর নির্ভুলতা: আনুমানিক ±${numLocal(sensorAccuracyDeg, 'bn')}°`
                    : `Reported accuracy: ±${sensorAccuracyDeg}°`
                  : heading !== null
                  ? bn
                    ? 'সেন্সর সক্রিয় (ব্রাউজার নির্দিষ্ট নির্ভুলতা মান দেয়নি)'
                    : 'Sensor active (device browser does not report numeric accuracy)'
                  : bn
                  ? 'কম্পাস চালু না থাকলে উপরের স্থির কিবলা কোণ অনুযায়ী উত্তর দিক থেকে মিলিয়ে নিন।'
                  : 'Use the bearing above from True North if live compass is inactive.'}
              </p>
              <p className="opacity-65">
                {bn ? 'গণনা উৎস:' : 'Calculation:'}{' '}
                {bearingSource === 'aladhan' ? 'AlAdhan Qibla API' : bn ? 'লোকাল গোলকীয় ত্রিকোণমিতি' : 'Local Spherical Trigonometry'}
              </p>
            </div>
          </div>
        </div>

        {/* Location Controls + Calibration Guide */}
        <div className="lg:col-span-5 space-y-4">
          <div className={`rounded-2xl border p-5 space-y-3 ${card}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#d4af37]" />
                {bn ? 'অবস্থান নির্ধারণ' : 'Location Selection'}
              </h3>
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0b4b33] text-[#f0d784] text-xs font-semibold cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {bn ? 'জিপিএস' : 'Use GPS'}
              </button>
            </div>

            {locStatus && <p className="text-xs text-[#d4af37]">{locStatus}</p>}

            <select
              value={districtId}
              onChange={(e) => handleSelectDistrict(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${subtle}`}
            >
              {BD_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {bn ? `${d.bn} (${d.divisionBn})` : `${d.en} (${d.divisionEn})`}
                </option>
              ))}
            </select>

            <form onSubmit={handleApplyManualCoords} className="grid grid-cols-2 gap-2 pt-1">
              <input
                type="text"
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                placeholder={bn ? 'অক্ষাংশ (Lat)' : 'Latitude'}
                className={`px-3 py-1.5 rounded-xl border text-xs outline-none ${subtle}`}
              />
              <input
                type="text"
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                placeholder={bn ? 'দ্রাঘিমাংশ (Lng)' : 'Longitude'}
                className={`px-3 py-1.5 rounded-xl border text-xs outline-none ${subtle}`}
              />
              <button
                type="submit"
                className="col-span-2 py-2 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 text-xs font-semibold cursor-pointer"
              >
                {bn ? 'স্থানাঙ্ক প্রয়োগ করুন' : 'Apply Coordinates'}
              </button>
            </form>

            {/* Zero-budget OpenStreetMap location preview iframe */}
            <div className="rounded-xl overflow-hidden border border-current/10 h-36">
              <iframe
                title="Location Preview"
                className="w-full h-full border-0"
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${(lng - 0.08).toFixed(4)}%2C${(
                  lat - 0.05
                ).toFixed(4)}%2C${(lng + 0.08).toFixed(4)}%2C${(lat + 0.05).toFixed(
                  4
                )}&layer=mapnik&marker=${lat.toFixed(4)}%2C${lng.toFixed(4)}`}
              />
            </div>
          </div>

          <div className={`rounded-2xl border p-5 space-y-2.5 text-xs ${card}`}>
            <h3 className="font-bold text-sm">
              {bn ? 'ক্যালিব্রেশন নির্দেশিকা' : 'Calibration Instructions'}
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 opacity-85 leading-relaxed">
              <li>{bn ? 'ডিভাইসের লোকেশন সার্ভিস চালু করুন।' : 'Enable device location services.'}</li>
              <li>{bn ? 'ব্রাউজার বা অ্যাপকে লোকেশন অনুমতি দিন।' : 'Allow location permission.'}</li>
              <li>{bn ? 'দরকার হলে ফোনটি বাতাসে ইংরেজি ৮ (figure-eight) আকৃতিতে ঘোরান।' : 'Move the phone in a figure-eight motion if needed.'}</li>
              <li>{bn ? 'চুম্বকীয় যন্ত্রপাতি ও ধাতব কভার থেকে দূরে রাখুন।' : 'Keep away from magnetic interference and metal cases.'}</li>
              <li>{bn ? 'দিক অস্থির মনে হলে পুনরায় ক্যালিব্রেট করুন।' : 'Recalibrate if the heading feels unstable.'}</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
