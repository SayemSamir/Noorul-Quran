import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  CalendarDays,
  Clock,
  Compass,
  LocateFixed,
  MapPin,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Square,
  Sunrise,
  Sunset,
  Volume2,
  WifiOff,
} from 'lucide-react';
import type { UiLang } from '../../../types';
import { BD_DISTRICTS, findDistrictById, findNearestDistrict } from '../shared/bdDistricts';
import {
  applyMinuteOffset,
  CORE_PRAYERS,
  formatCountdown,
  formatSyncTime,
  formatTimeDisplay,
  hhmmToMinutes,
  HIJRI_MONTHS_BN,
  numLocal,
  PRAYER_LABELS,
} from '../shared/formatters';
import {
  fireWebNotification,
  getAlertSoundEnabled,
  getNotificationSupport,
  playAdhanAudio,
  playGentleReminderChime,
  requestLifestyleNotifPermission,
  setAlertSoundEnabled,
  stopAdhanAudio,
  syncPrayerNotifications,
  useAdhanAudio,
} from '../shared/notifications';
import { detectUserLocation } from '../shared/geolocation';
import {
  DEFAULT_PRAYER_NOTIFS,
  DEFAULT_PRAYER_SETTINGS,
  KEY_PRAYER_NOTIFS,
  KEY_PRAYER_SETTINGS,
  lsGet,
  lsSet,
} from '../shared/storage';
import type { CorePrayerName, DailyPrayerTimings, PrayerName, PrayerNotifMap, PrayerSettings } from '../shared/types';
import { CALCULATION_METHODS, fetchMonthlyPrayerTimes } from './prayerService';
import { QiblaCompassPanel } from './QiblaCompassPanel';

interface PrayerTimesModuleProps {
  uiLang: UiLang;
  dark: boolean;
  initialSubTab?: string;
  initialSubTabNonce?: number;
}

const ORDERED_PRAYERS: PrayerName[] = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Sunset', 'Maghrib', 'Isha'];
type PrayerSubView = 'today' | 'qibla' | 'monthly' | 'settings' | 'notifications';

function isPrayerSubView(val?: string): val is PrayerSubView {
  return val === 'today' || val === 'qibla' || val === 'monthly' || val === 'settings' || val === 'notifications';
}

export function PrayerTimesModule({
  uiLang,
  dark,
  initialSubTab,
  initialSubTabNonce,
}: PrayerTimesModuleProps) {
  const bn = uiLang === 'bn';
  const [settings, setSettings] = useState<PrayerSettings>(() =>
    lsGet<PrayerSettings>(KEY_PRAYER_SETTINGS, DEFAULT_PRAYER_SETTINGS)
  );
  const [notifs, setNotifs] = useState<PrayerNotifMap>(() =>
    lsGet<PrayerNotifMap>(KEY_PRAYER_NOTIFS, DEFAULT_PRAYER_NOTIFS)
  );
  const [view, setView] = useState<PrayerSubView>(() =>
    isPrayerSubView(initialSubTab) ? initialSubTab : 'today'
  );

  useEffect(() => {
    if (isPrayerSubView(initialSubTab)) {
      setView(initialSubTab);
    }
  }, [initialSubTab, initialSubTabNonce]);
  const [days, setDays] = useState<DailyPrayerTimings[]>([]);
  const [source, setSource] = useState<'aladhan' | 'cache' | 'offline-fallback'>('aladhan');
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [locLoading, setLocLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [districtSearch, setDistrictSearch] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [notifStatus, setNotifStatus] = useState(() => getNotificationSupport());
  const [soundEnabled, setSoundEnabled] = useState(() => getAlertSoundEnabled());
  const adhan = useAdhanAudio();

  const activeDistrict = useMemo(() => findDistrictById(settings.districtId), [settings.districtId]);
  const coords = useMemo(
    () =>
      settings.useCustomCoords && settings.customLat != null && settings.customLng != null
        ? {
            lat: settings.customLat,
            lng: settings.customLng,
            label: settings.customLabel || `${settings.customLat.toFixed(2)}, ${settings.customLng.toFixed(2)}`,
          }
        : {
            lat: activeDistrict.lat,
            lng: activeDistrict.lng,
            label: bn ? `${activeDistrict.bn} জেলা` : `${activeDistrict.en} District`,
          },
    [settings, activeDistrict, bn]
  );

  // Live clock tick (1s)
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    lsSet(KEY_PRAYER_SETTINGS, settings);
    window.dispatchEvent(new Event('noorul-prayer-alert-settings-changed'));
  }, [settings]);

  useEffect(() => {
    lsSet(KEY_PRAYER_NOTIFS, notifs);
    window.dispatchEvent(new Event('noorul-prayer-alert-settings-changed'));
    if (today && notifStatus.capacitor) {
      void syncPrayerNotifications(today, notifs, settings.adjustments, uiLang);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifs]);

  const loadMonth = (force = false) => {
    const d = new Date();
    setLoading(true);
    fetchMonthlyPrayerTimes(coords.lat, coords.lng, d.getFullYear(), d.getMonth() + 1, settings, force)
      .then((res) => {
        setDays(res.days);
        setSource(res.source);
        setFetchedAt(res.fetchedAt);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMonth(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords.lat, coords.lng, settings.method, settings.school]);

  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  const today = useMemo(() => {
    return days.find((d) => d.dateIso === todayIso) ?? days[0] ?? null;
  }, [days, todayIso]);

  const adjustedTimings = useMemo(() => {
    if (!today) return null;
    return {
      Fajr: applyMinuteOffset(today.timings.Fajr, settings.adjustments.Fajr || 0),
      Sunrise: today.timings.Sunrise,
      Dhuhr: applyMinuteOffset(today.timings.Dhuhr, settings.adjustments.Dhuhr || 0),
      Asr: applyMinuteOffset(today.timings.Asr, settings.adjustments.Asr || 0),
      Sunset: today.timings.Sunset,
      Maghrib: applyMinuteOffset(today.timings.Maghrib, settings.adjustments.Maghrib || 0),
      Isha: applyMinuteOffset(today.timings.Isha, settings.adjustments.Isha || 0),
    };
  }, [today, settings.adjustments]);

  const { currentPrayer, nextPrayer, secondsToNext } = useMemo(() => {
    if (!adjustedTimings) {
      return { currentPrayer: 'Isha' as CorePrayerName, nextPrayer: 'Fajr' as CorePrayerName, secondsToNext: 0 };
    }
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const list = CORE_PRAYERS.map((p) => ({
      name: p,
      sec: hhmmToMinutes(adjustedTimings[p]) * 60,
    }));

    for (let i = 0; i < list.length; i++) {
      if (nowSec < list[i].sec) {
        const prev = i === 0 ? list[list.length - 1].name : list[i - 1].name;
        return {
          currentPrayer: prev,
          nextPrayer: list[i].name,
          secondsToNext: list[i].sec - nowSec,
        };
      }
    }
    return {
      currentPrayer: 'Isha' as CorePrayerName,
      nextPrayer: 'Fajr' as CorePrayerName,
      secondsToNext: 86400 - nowSec + list[0].sec,
    };
  }, [adjustedTimings, now]);

  const handleUseGps = async () => {
    setLocLoading(true);
    setNotice(bn ? 'অবস্থান নির্ণয় করা হচ্ছে...' : 'Detecting location...');
    const res = await detectUserLocation({ preferHighAccuracy: true, allowIpFallback: true });
    setLocLoading(false);

    if (res.ok) {
      const { lat, lng, accuracyMeters, source: locSrc, cityHint } = res.location;
      const nearest = findNearestDistrict(lat, lng);
      const isIp = locSrc === 'network-ip';
      setSettings((prev) => ({
        ...prev,
        districtId: nearest.id,
        useCustomCoords: true,
        customLat: lat,
        customLng: lng,
        customLabel: isIp
          ? bn
            ? `নেটওয়ার্ক অবস্থান (${cityHint || nearest.bn})`
            : `Network Location (${cityHint || nearest.en})`
          : bn
          ? `বর্তমান জিপিএস (${nearest.bn}-এর নিকটবর্তী)`
          : `Current GPS (near ${nearest.en})`,
      }));
      setNotice(
        isIp
          ? bn
            ? `ডিভাইস জিপিএস পাওয়া যায়নি; নেটওয়ার্ক/আইপি থেকে আনুমানিক অবস্থান (${cityHint || nearest.bn}) নির্ধারণ করা হয়েছে।`
            : `Device GPS unavailable; approximate network location detected (${cityHint || nearest.en}).`
          : bn
          ? `বর্তমান অবস্থান নির্ধারণ হয়েছে (${nearest.bn}${
              accuracyMeters ? `, নির্ভুলতা ±${numLocal(accuracyMeters, 'bn')} মি.` : ''
            })।`
          : `Current GPS location updated (near ${nearest.en}${
              accuracyMeters ? `, ±${accuracyMeters}m` : ''
            }).`
      );
      return;
    }

    setNotice(
      res.reason === 'permission-denied'
        ? bn
          ? 'লোকেশন অনুমতি পাওয়া যায়নি। ব্রাউজার/ডিভাইস থেকে লোকেশন অনুমতি দিন অথবা নিচ থেকে জেলা নির্বাচন করুন।'
          : 'Location permission denied. Allow location access or choose one of the 64 districts below.'
        : bn
        ? 'বর্তমান অবস্থান নির্ণয় করা যায়নি। নিচ থেকে বাংলাদেশের ৬৪ জেলার যেকোনোটি নির্বাচন করুন।'
        : 'Could not detect current location. Please select any district below.'
    );
  };

  const handleRequestNotifs = async () => {
    const res = await requestLifestyleNotifPermission();
    setNotifStatus(getNotificationSupport());
    if (res === 'granted' && today) {
      const synced = await syncPrayerNotifications(today, notifs, settings.adjustments, uiLang);
      setNotice(
        synced.mode === 'capacitor'
          ? bn
            ? `অ্যান্ড্রয়েড লোকাল নোটিফিকেশনে ${numLocal(synced.scheduledCount, 'bn')}টি রিমাইন্ডার সেট হয়েছে।`
            : `Scheduled ${synced.scheduledCount} Android local notifications.`
          : bn
          ? 'নোটিফিকেশন ও আযান অ্যালার্ট সক্রিয় হয়েছে (ট্যাব খোলা থাকলে অ্যালার্ট ও আযান বাজবে)।'
          : 'Browser notifications & Adhan alerts enabled (fires while app is open).'
      );
    } else if (res === 'denied') {
      setNotice(
        bn
          ? 'ব্রাউজার নোটিফিকেশন বন্ধ রয়েছে — তবে অ্যাপের ভেতরে ভাসমান অ্যালার্ট ও আযান চালু থাকবে।'
          : 'Browser notification permission denied — in-app alert banner & Adhan remain active while open.'
      );
    } else {
      setNotice(
        bn
          ? 'এই ব্রাউজারে সিস্টেম নোটিফিকেশন সীমিত — তবে অ্যাপের ভেতরে অ্যালার্ট ও আযান কাজ করবে।'
          : 'System notifications unsupported — in-app alert banner & Adhan still work while open.'
      );
    }
  };

  const handleTestReminder = async () => {
    playGentleReminderChime();
    const nextName = bn ? PRAYER_LABELS[nextPrayer].bn : PRAYER_LABELS[nextPrayer].en;
    const nextTime = adjustedTimings
      ? formatTimeDisplay(adjustedTimings[nextPrayer], settings.timeFormat, uiLang)
      : '';
    const sent = await fireWebNotification(
      bn ? `${nextName} নামাজের টেস্ট রিমাইন্ডার` : `${nextName} Test Reminder`,
      bn
        ? `পরবর্তী ওয়াক্ত ${nextName} (${nextTime})। রিমাইন্ডার সঠিকভাবে কাজ করছে।`
        : `Next prayer is ${nextName} (${nextTime}). Reminders are working.`
    );
    setNotice(
      sent
        ? bn
          ? 'টেস্ট রিমাইন্ডার ও সাউন্ড পাঠানো হয়েছে।'
          : 'Test reminder notification and chime fired.'
        : bn
        ? 'টেস্ট চিম বাজানো হয়েছে। সিস্টেম পপআপ পেতে "অনুমতি দিন" বাটনে ক্লিক করুন।'
        : 'Test chime played. Click Enable Permission for system popups.'
    );
  };

  const filteredDistricts = useMemo(() => {
    const q = districtSearch.trim().toLowerCase();
    if (!q) return BD_DISTRICTS;
    return BD_DISTRICTS.filter(
      (d) =>
        d.bn.toLowerCase().includes(q) ||
        d.en.toLowerCase().includes(q) ||
        d.divisionBn.toLowerCase().includes(q) ||
        d.divisionEn.toLowerCase().includes(q)
    );
  }, [districtSearch]);

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';
  const subtle = dark ? 'bg-[#080f0d] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10';

  return (
    <div className="space-y-4 font-bengali">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'today', bn: 'আজকের সময়', en: 'Today', icon: <Clock className="w-3.5 h-3.5" /> },
              { id: 'qibla', bn: 'কিবলা', en: 'Qibla', icon: <Compass className="w-3.5 h-3.5" /> },
              { id: 'monthly', bn: 'মাসিক সময়সূচি', en: 'Monthly', icon: <CalendarDays className="w-3.5 h-3.5" /> },
              { id: 'settings', bn: 'সেটিংস ও জেলা', en: 'Settings', icon: <Settings className="w-3.5 h-3.5" /> },
              { id: 'notifications', bn: 'নোটিফিকেশন', en: 'Alerts', icon: <Bell className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                view === tab.id
                  ? 'bg-[#101b17] text-[#f0d99a] shadow border border-[#d6b36a]/40'
                  : dark
                  ? 'bg-white/5 hover:bg-white/10 border border-white/10'
                  : 'bg-white hover:bg-[#efeadd] border border-[#052e24]/10'
              }`}
            >
              {tab.icon}
              {bn ? tab.bn : tab.en}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => loadMonth(true)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${card}`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {bn ? 'রিফ্রেশ' : 'Sync'}
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#d6b36a]/40 bg-[#d6b36a]/10 px-4 py-2.5 text-xs flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            ×
          </button>
        </div>
      )}

      {/* Hero Status Banner */}
      <div className="rounded-2xl bg-[#101b17] text-[#f5f2ea] p-5 sm:p-6 border border-[#d6b36a]/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#f0d99a]">
              <MapPin className="w-3.5 h-3.5" />
              <span>{coords.label}</span>
              <span className="opacity-50">·</span>
              <span>
                {now.toLocaleDateString(bn ? 'bn-BD' : 'en-US', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>
            {today && today.hijriYear > 0 && (
              <p className="text-xs text-[#a8b3aa]">
                {bn
                  ? `${numLocal(today.hijriDay, 'bn')} ${HIJRI_MONTHS_BN[today.hijriMonthNum] || today.hijriMonthEn} ${numLocal(today.hijriYear, 'bn')} হিজরি`
                  : `${today.hijriDay} ${today.hijriMonthEn} ${today.hijriYear} AH`}
              </p>
            )}
            <h2 className="text-2xl sm:text-3xl font-bold pt-1 font-bengali">
              {bn
                ? `পরবর্তী ওয়াক্ত: ${PRAYER_LABELS[nextPrayer].bn}`
                : `Next Prayer: ${PRAYER_LABELS[nextPrayer].en}`}
            </h2>
            <p className="text-xs text-[#a8b3aa]">
              {bn
                ? `বর্তমান ওয়াক্ত: ${PRAYER_LABELS[currentPrayer].bn} · ${
                    settings.school === 1 ? 'হানাফি আসর' : 'শাফেঈ/অন্যান্য আসর'
                  }`
                : `Current: ${PRAYER_LABELS[currentPrayer].en} · ${
                    settings.school === 1 ? 'Hanafi Asr' : 'Shafi Asr'
                  }`}
            </p>
          </div>

          <div className="rounded-2xl bg-black/25 border border-[#d6b36a]/30 px-5 py-4 text-center shrink-0 min-w-[190px]">
            <p className="text-[11px] uppercase tracking-wider text-[#f0d99a]">
              {bn ? 'বাকি সময়' : 'Time Remaining'}
            </p>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums mt-0.5 text-white">
              {formatCountdown(secondsToNext, uiLang)}
            </p>
            <p className="text-[11px] text-[#a8b3aa] mt-1">
              {adjustedTimings
                ? formatTimeDisplay(adjustedTimings[nextPrayer], settings.timeFormat, uiLang)
                : '--:--'}
            </p>
          </div>
        </div>

        {/* Data source / sync bar */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#a8b3aa]">
          <span className="inline-flex items-center gap-1.5">
            {source === 'offline-fallback' && <WifiOff className="w-3.5 h-3.5 text-amber-300" />}
            {source === 'aladhan'
              ? bn
                ? 'উৎস: AlAdhan API (লাইভ ও ক্যাশড)'
                : 'Source: AlAdhan API (Live & Cached)'
              : source === 'cache'
              ? bn
                ? 'উৎস: অফলাইন ক্যাশ (আগে সংরক্ষিত)'
                : 'Source: Cached Offline Schedule'
              : bn
              ? 'উৎস: অফলাইন জ্যোতির্বিদ্যার আনুমানিক হিসাব (ইন্টারনেট সংযোগ পেলে রিফ্রেশ করুন)'
              : 'Source: Offline Astronomical Estimate (Sync when online)'}
          </span>
          <span>
            {bn ? 'সর্বশেষ সিঙ্ক:' : 'Last sync:'} {formatSyncTime(fetchedAt, uiLang)}
          </span>
        </div>
      </div>

      {/* TODAY VIEW */}
      {view === 'today' && adjustedTimings && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5 lg:gap-4">
          {ORDERED_PRAYERS.map((p) => {
            const isNext = p === nextPrayer;
            const isSun = p === 'Sunrise' || p === 'Sunset';
            return (
              <div
                key={p}
                className={`rounded-2xl border p-4 sm:p-5 flex items-center justify-between transition ${
                  isNext
                    ? 'bg-[#052e24] text-[#f5f2ea] border-[#d6b36a] shadow-md'
                    : card
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {p === 'Sunrise' ? (
                      <Sunrise className="w-4 h-4 text-amber-500" />
                    ) : p === 'Sunset' ? (
                      <Sunset className="w-4 h-4 text-orange-400" />
                    ) : (
                      <Clock className={`w-4 h-4 ${isNext ? 'text-[#f0d99a]' : 'text-[#d6b36a]'}`} />
                    )}
                    <span className="font-bold text-base">
                      {bn ? PRAYER_LABELS[p].bn : PRAYER_LABELS[p].en}
                    </span>
                    <span dir="rtl" lang="ar" className="font-arabic text-sm opacity-70">{PRAYER_LABELS[p].ar}</span>
                  </div>
                  <p className={`text-[11px] ${isNext ? 'text-[#f0d99a]' : 'opacity-60'}`}>
                    {isNext
                      ? bn
                        ? 'আসন্ন ওয়াক্ত'
                        : 'Upcoming Prayer'
                      : isSun
                      ? bn
                        ? 'সূর্যের সময়'
                        : 'Solar event'
                      : bn
                      ? 'ফরজ নামাজের ওয়াক্ত'
                      : 'Obligatory prayer'}
                  </p>
                </div>
                <span className="text-xl font-bold tabular-nums">
                  {formatTimeDisplay(adjustedTimings[p], settings.timeFormat, uiLang)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* MONTHLY TABLE VIEW */}
      {view === 'monthly' && (
        <div className={`rounded-2xl border overflow-hidden ${card}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080f0d] text-[#f0d99a]">
                  <th className="px-3 py-3 text-left">{bn ? 'তারিখ' : 'Date'}</th>
                  <th className="px-2 py-3">{bn ? 'ফজর' : 'Fajr'}</th>
                  <th className="px-2 py-3">{bn ? 'সূর্যোদয়' : 'Sunrise'}</th>
                  <th className="px-2 py-3">{bn ? 'যোহর' : 'Dhuhr'}</th>
                  <th className="px-2 py-3">{bn ? 'আসর' : 'Asr'}</th>
                  <th className="px-2 py-3">{bn ? 'মাগরিব' : 'Maghrib'}</th>
                  <th className="px-2 py-3">{bn ? 'এশা' : 'Isha'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-current/10">
                {days.map((d) => {
                  const isToday = d.dateIso === todayIso;
                  return (
                    <tr
                      key={d.dateIso}
                      className={
                        isToday
                          ? dark
                            ? 'bg-[#d6b36a]/15 font-bold'
                            : 'bg-[#101b17]/10 font-bold'
                          : ''
                      }
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {numLocal(d.dateIso.slice(8), uiLang)}/{numLocal(d.dateIso.slice(5, 7), uiLang)}
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums">
                        {formatTimeDisplay(applyMinuteOffset(d.timings.Fajr, settings.adjustments.Fajr), settings.timeFormat, uiLang)}
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums opacity-75">
                        {formatTimeDisplay(d.timings.Sunrise, settings.timeFormat, uiLang)}
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums">
                        {formatTimeDisplay(applyMinuteOffset(d.timings.Dhuhr, settings.adjustments.Dhuhr), settings.timeFormat, uiLang)}
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums">
                        {formatTimeDisplay(applyMinuteOffset(d.timings.Asr, settings.adjustments.Asr), settings.timeFormat, uiLang)}
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums">
                        {formatTimeDisplay(applyMinuteOffset(d.timings.Maghrib, settings.adjustments.Maghrib), settings.timeFormat, uiLang)}
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums">
                        {formatTimeDisplay(applyMinuteOffset(d.timings.Isha, settings.adjustments.Isha), settings.timeFormat, uiLang)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SETTINGS & 64 DISTRICTS */}
      {view === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* City Selection */}
          <div className={`rounded-2xl border p-5 space-y-3 ${card}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-base flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#d6b36a]" />
                {bn ? 'বাংলাদেশের ৬৪ জেলা নির্বাচন' : 'Select Bangladesh District (64)'}
              </h3>
              <button
                type="button"
                onClick={() => void handleUseGps()}
                disabled={locLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#101b17] text-[#f0d99a] text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <LocateFixed className={`w-3.5 h-3.5 ${locLoading ? 'animate-spin' : ''}`} />
                {locLoading ? (bn ? 'খুঁজছে...' : 'Locating...') : bn ? 'জিপিএস' : 'Use GPS'}
              </button>
            </div>
            <input
              type="text"
              value={districtSearch}
              onChange={(e) => setDistrictSearch(e.target.value)}
              placeholder={bn ? 'জেলা বা বিভাগ খুঁজুন...' : 'Search district or division...'}
              className={`w-full px-3.5 py-2 rounded-xl border text-sm outline-none ${subtle}`}
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-64 overflow-y-auto pr-1">
              {filteredDistricts.map((d) => {
                const selected = !settings.useCustomCoords && settings.districtId === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSettings((prev) => ({
                        ...prev,
                        districtId: d.id,
                        useCustomCoords: false,
                      }));
                      setNotice(bn ? `ডিফল্ট জেলা সংরক্ষিত: ${d.bn}` : `Default saved: ${d.en}`);
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-left text-xs transition cursor-pointer ${
                      selected
                        ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]'
                        : dark
                        ? 'bg-white/5 border-white/10 hover:bg-white/10'
                        : 'bg-[#f8f5ee] border-[#052e24]/10 hover:bg-[#efeadd]'
                    }`}
                  >
                    <div className="font-semibold truncate">{bn ? d.bn : d.en}</div>
                    <div className="text-[10px] opacity-65 truncate">
                      {bn ? d.divisionBn : d.divisionEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calculation Settings */}
          <div className={`rounded-2xl border p-5 space-y-4 ${card}`}>
            <h3 className="font-bold text-base flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#d6b36a]" />
              {bn ? 'গণনা পদ্ধতি ও সময় সমন্বয়' : 'Calculation Method & Adjustments'}
            </h3>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold opacity-80">
                {bn ? 'গণনা পদ্ধতি (Method)' : 'Calculation Method'}
              </span>
              <select
                value={settings.method}
                onChange={(e) => setSettings((p) => ({ ...p, method: Number(e.target.value) }))}
                className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${subtle}`}
              >
                {CALCULATION_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {bn ? m.bn : m.en}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1 text-xs">
                <span className="font-semibold opacity-80">{bn ? 'আসর মাজহাব' : 'Asr School'}</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((p) => ({ ...p, school: 1 }))}
                    className={`py-2 rounded-xl border font-semibold cursor-pointer ${
                      settings.school === 1 ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]' : subtle
                    }`}
                  >
                    {bn ? 'হানাফি' : 'Hanafi'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((p) => ({ ...p, school: 0 }))}
                    className={`py-2 rounded-xl border font-semibold cursor-pointer ${
                      settings.school === 0 ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]' : subtle
                    }`}
                  >
                    {bn ? 'শাফেঈ' : 'Shafi'}
                  </button>
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <span className="font-semibold opacity-80">{bn ? 'সময়ের ফরম্যাট' : 'Time Format'}</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((p) => ({ ...p, timeFormat: '12' }))}
                    className={`py-2 rounded-xl border font-semibold cursor-pointer ${
                      settings.timeFormat === '12' ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]' : subtle
                    }`}
                  >
                    {bn ? '১২ ঘণ্টা' : '12-hour'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((p) => ({ ...p, timeFormat: '24' }))}
                    className={`py-2 rounded-xl border font-semibold cursor-pointer ${
                      settings.timeFormat === '24' ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]' : subtle
                    }`}
                  >
                    {bn ? '২৪ ঘণ্টা' : '24-hour'}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold opacity-80">
                {bn ? 'প্রতিটি ওয়াক্তে মিনিট সমন্বয় (−৩০ থেকে +৩০)' : 'Individual Minute Adjustment (−30 to +30)'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CORE_PRAYERS.map((p) => (
                  <div key={p} className={`rounded-xl border px-3 py-2 flex items-center justify-between ${subtle}`}>
                    <span className="text-xs font-semibold">{bn ? PRAYER_LABELS[p].bn : PRAYER_LABELS[p].en}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            adjustments: {
                              ...prev.adjustments,
                              [p]: Math.max(-30, prev.adjustments[p] - 1),
                            },
                          }))
                        }
                        className="w-6 h-6 rounded bg-black/10 dark:bg-white/10 font-bold cursor-pointer"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-xs tabular-nums font-bold">
                        {settings.adjustments[p] > 0 ? `+${settings.adjustments[p]}` : settings.adjustments[p]}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            adjustments: {
                              ...prev.adjustments,
                              [p]: Math.min(30, prev.adjustments[p] + 1),
                            },
                          }))
                        }
                        className="w-6 h-6 rounded bg-black/10 dark:bg-white/10 font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATIONS PANEL */}
      {view === 'notifications' && (
        <div className={`rounded-2xl border p-5 space-y-4 ${card}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#d6b36a]" />
                {bn ? 'নামাজের রিমাইন্ডার ও আযান অ্যালার্ট' : 'Prayer Reminders & Adhan Alerts'}
              </h3>
              <p className="text-xs opacity-70 mt-0.5">
                {notifStatus.capacitor
                  ? bn
                    ? 'অ্যান্ড্রয়েড লোকাল নোটিফিকেশন সমর্থিত।'
                    : 'Android Capacitor Local Notifications detected.'
                  : bn
                  ? 'ব্রাউজারে অ্যাপ খোলা থাকলে রিমাইন্ডার দেখানো হয় (ট্যাব বন্ধ থাকলে ব্যাকগ্রাউন্ড অ্যালার্ম ব্রাউজার গ্যারান্টি দেয় না)।'
                  : 'Web browsers fire reminders while the app is open (background delivery when closed is not guaranteed by browsers).'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleTestReminder()}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${subtle}`}
              >
                {bn ? 'রিমাইন্ডার টেস্ট' : 'Test Reminder'}
              </button>
              {adhan.status === 'playing' || adhan.status === 'loading' ? (
                <button
                  type="button"
                  onClick={stopAdhanAudio}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  {bn ? 'আযান থামান' : 'Stop Adhan'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void playAdhanAudio()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#d6b36a] text-[#0b4635] text-xs font-bold cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  {bn ? 'আযান শুনুন' : 'Test Adhan'}
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleRequestNotifs()}
                className="px-4 py-2 rounded-xl bg-[#101b17] text-[#f0d99a] text-xs font-semibold cursor-pointer"
              >
                {notifStatus.permission === 'granted'
                  ? bn
                    ? 'রিমাইন্ডার সিঙ্ক করুন'
                    : 'Sync Reminders'
                  : bn
                  ? 'অনুমতি দিন'
                  : 'Enable Permission'}
              </button>
            </div>
          </div>

          {adhan.status === 'error' && adhan.errorMsg && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-500">
              {adhan.errorMsg}
            </div>
          )}

          {/* Sound + Bulk Toggle Bar */}
          <div className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${subtle}`}>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => {
                  const val = e.target.checked;
                  setSoundEnabled(val);
                  setAlertSoundEnabled(val);
                }}
              />
              {bn ? 'অ্যালার্টের সময় স্বয়ংক্রিয় আযান / রিমাইন্ডার শব্দ বাজান' : 'Play Adhan / Chime sound on alert'}
            </label>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setNotifs((prev) => {
                    const next = { ...prev };
                    for (const p of CORE_PRAYERS) next[p] = { ...next[p], enabled: true };
                    return next;
                  });
                }}
                className="px-3 py-1 rounded-lg bg-[#101b17] text-[#f0d99a] font-semibold cursor-pointer"
              >
                {bn ? 'সব চালু' : 'Enable All'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotifs((prev) => {
                    const next = { ...prev };
                    for (const p of CORE_PRAYERS) next[p] = { ...next[p], enabled: false };
                    return next;
                  });
                }}
                className={`px-3 py-1 rounded-lg border font-semibold cursor-pointer ${card}`}
              >
                {bn ? 'সব বন্ধ' : 'Disable All'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {CORE_PRAYERS.map((p) => {
              const cfg = notifs[p];
              return (
                <div
                  key={p}
                  className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${subtle}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const turningOn = !cfg.enabled;
                      setNotifs((prev) => ({
                        ...prev,
                        [p]: { ...prev[p], enabled: turningOn },
                      }));
                      if (turningOn && notifStatus.permission === 'default') {
                        void handleRequestNotifs();
                      }
                    }}
                    className="flex items-center gap-2.5 cursor-pointer"
                  >
                    {cfg.enabled ? (
                      <Bell className="w-4 h-4 text-[#16a34a]" />
                    ) : (
                      <BellOff className="w-4 h-4 opacity-45" />
                    )}
                    <span className="font-semibold text-sm">
                      {bn ? PRAYER_LABELS[p].bn : PRAYER_LABELS[p].en}
                    </span>
                  </button>

                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    <select
                      value={cfg.mode}
                      onChange={(e) =>
                        setNotifs((prev) => ({
                          ...prev,
                          [p]: { ...prev[p], mode: e.target.value as 'reminder' | 'adhan' },
                        }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg border outline-none ${card}`}
                    >
                      <option value="reminder">{bn ? 'রিমাইন্ডার' : 'Reminder'}</option>
                      <option value="adhan">{bn ? 'আযান অ্যালার্ট' : 'Adhan Alert'}</option>
                    </select>
                    {cfg.mode === 'reminder' && (
                      <select
                        value={cfg.minutesBefore}
                        onChange={(e) =>
                          setNotifs((prev) => ({
                            ...prev,
                            [p]: { ...prev[p], minutesBefore: Number(e.target.value) },
                          }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg border outline-none ${card}`}
                      >
                        {[5, 10, 15, 20, 30].map((m) => (
                          <option key={m} value={m}>
                            {numLocal(m, uiLang)} {bn ? 'মিনিট আগে' : 'min before'}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {view === 'qibla' && (
        <QiblaCompassPanel
          uiLang={uiLang}
          dark={dark}
          lat={coords.lat}
          lng={coords.lng}
          locationLabel={coords.label}
        />
      )}
    </div>
  );
}
