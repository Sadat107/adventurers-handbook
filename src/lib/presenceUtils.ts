export type FiqhSchool = 'hanafi' | 'maliki' | 'shafii' | 'hanbali';

export type PresenceCountryId =
  | 'southeast_asia'
  | 'bangladesh'
  | 'singapore'
  | 'malaysia'
  | 'indonesia'
  | 'pakistan'
  | 'india'
  | 'saudi_arabia'
  | 'uae'
  | 'turkey'
  | 'uk'
  | 'usa'
  | 'canada'
  | 'australia';

export interface PresenceCountryConfig {
  id: PresenceCountryId;
  name: string;
  lat: number;
  lng: number;
  ianaTz: string;
  fallbackTzOffset: number;
  fajrAngle: number;
  ishaAngle: number;
  ishaMinutesAfterMaghrib?: number;
  hijriOffsetDays: number;
  methodLabel: string;
}

export const PRESENCE_COUNTRY_STORAGE_KEY = 'handbook-presence-country';
export const PRESENCE_FIQH_STORAGE_KEY = 'handbook-presence-fiqh';
export const DEFAULT_PRESENCE_COUNTRY: PresenceCountryId = 'southeast_asia';
export const DEFAULT_FIQH_SCHOOL: FiqhSchool = 'hanafi';

export const KAABA_COORDS = { lat: 21.4225, lng: 39.8262 };

export const FIQH_SCHOOLS: { id: FiqhSchool; name: string; asrFactor: 1 | 2; note: string }[] = [
  { id: 'hanafi', name: 'Hanafi', asrFactor: 2, note: 'Asr begins at 2× object shadow' },
  { id: 'maliki', name: 'Maliki', asrFactor: 1, note: 'Asr begins at 1× object shadow' },
  { id: 'shafii', name: "Shafi'i", asrFactor: 1, note: 'Asr begins at 1× object shadow' },
  { id: 'hanbali', name: 'Hanbali', asrFactor: 1, note: 'Asr begins at 1× object shadow' },
];

export const PRESENCE_COUNTRIES: PresenceCountryConfig[] = [
  {
    id: 'southeast_asia',
    name: 'Southeast Asia (Default)',
    lat: 3.139,
    lng: 101.6869,
    ianaTz: 'Asia/Kuala_Lumpur',
    fallbackTzOffset: 8,
    fajrAngle: 20,
    ishaAngle: 18,
    hijriOffsetDays: -1,
    methodLabel: 'MABIMS (20° / 18°)',
  },
  {
    id: 'bangladesh',
    name: 'Bangladesh',
    lat: 23.8103,
    lng: 90.4125,
    ianaTz: 'Asia/Dhaka',
    fallbackTzOffset: 6,
    fajrAngle: 18,
    ishaAngle: 18,
    hijriOffsetDays: -1,
    methodLabel: 'Karachi / Islamic Foundation (18° / 18°)',
  },
  {
    id: 'singapore',
    name: 'Singapore',
    lat: 1.3521,
    lng: 103.8198,
    ianaTz: 'Asia/Singapore',
    fallbackTzOffset: 8,
    fajrAngle: 20,
    ishaAngle: 18,
    hijriOffsetDays: -1,
    methodLabel: 'MUIS (20° / 18°)',
  },
  {
    id: 'malaysia',
    name: 'Malaysia',
    lat: 3.139,
    lng: 101.6869,
    ianaTz: 'Asia/Kuala_Lumpur',
    fallbackTzOffset: 8,
    fajrAngle: 20,
    ishaAngle: 18,
    hijriOffsetDays: -1,
    methodLabel: 'JAKIM (20° / 18°)',
  },
  {
    id: 'indonesia',
    name: 'Indonesia',
    lat: -6.2088,
    lng: 106.8456,
    ianaTz: 'Asia/Jakarta',
    fallbackTzOffset: 7,
    fajrAngle: 20,
    ishaAngle: 18,
    hijriOffsetDays: -1,
    methodLabel: 'Kemenag RI (20° / 18°)',
  },
  {
    id: 'pakistan',
    name: 'Pakistan',
    lat: 24.8607,
    lng: 67.0011,
    ianaTz: 'Asia/Karachi',
    fallbackTzOffset: 5,
    fajrAngle: 18,
    ishaAngle: 18,
    hijriOffsetDays: -1,
    methodLabel: 'Univ. of Islamic Sciences, Karachi (18° / 18°)',
  },
  {
    id: 'india',
    name: 'India',
    lat: 28.6139,
    lng: 77.209,
    ianaTz: 'Asia/Kolkata',
    fallbackTzOffset: 5.5,
    fajrAngle: 18,
    ishaAngle: 18,
    hijriOffsetDays: -1,
    methodLabel: 'Karachi / South Asia (18° / 18°)',
  },
  {
    id: 'saudi_arabia',
    name: 'Saudi Arabia',
    lat: 21.4225,
    lng: 39.8262,
    ianaTz: 'Asia/Riyadh',
    fallbackTzOffset: 3,
    fajrAngle: 18.5,
    ishaAngle: 18,
    ishaMinutesAfterMaghrib: 90,
    hijriOffsetDays: 0,
    methodLabel: 'Umm al-Qura (18.5° / +90m)',
  },
  {
    id: 'uae',
    name: 'United Arab Emirates',
    lat: 25.2048,
    lng: 55.2708,
    ianaTz: 'Asia/Dubai',
    fallbackTzOffset: 4,
    fajrAngle: 18.2,
    ishaAngle: 18.2,
    hijriOffsetDays: 0,
    methodLabel: 'Dubai / UAE (18.2° / 18.2°)',
  },
  {
    id: 'turkey',
    name: 'Turkey',
    lat: 41.0082,
    lng: 28.9784,
    ianaTz: 'Europe/Istanbul',
    fallbackTzOffset: 3,
    fajrAngle: 18,
    ishaAngle: 17,
    hijriOffsetDays: 0,
    methodLabel: 'Diyanet (18° / 17°)',
  },
  {
    id: 'uk',
    name: 'United Kingdom',
    lat: 51.5074,
    lng: -0.1278,
    ianaTz: 'Europe/London',
    fallbackTzOffset: 0,
    fajrAngle: 18,
    ishaAngle: 17,
    hijriOffsetDays: 0,
    methodLabel: 'MWL (18° / 17°)',
  },
  {
    id: 'usa',
    name: 'United States',
    lat: 40.7128,
    lng: -74.006,
    ianaTz: 'America/New_York',
    fallbackTzOffset: -5,
    fajrAngle: 15,
    ishaAngle: 15,
    hijriOffsetDays: 0,
    methodLabel: 'ISNA (15° / 15°)',
  },
  {
    id: 'canada',
    name: 'Canada',
    lat: 43.6532,
    lng: -79.3832,
    ianaTz: 'America/Toronto',
    fallbackTzOffset: -5,
    fajrAngle: 15,
    ishaAngle: 15,
    hijriOffsetDays: 0,
    methodLabel: 'ISNA (15° / 15°)',
  },
  {
    id: 'australia',
    name: 'Australia',
    lat: -33.8688,
    lng: 151.2093,
    ianaTz: 'Australia/Sydney',
    fallbackTzOffset: 10,
    fajrAngle: 18,
    ishaAngle: 17,
    hijriOffsetDays: 0,
    methodLabel: 'MWL (18° / 17°)',
  },
];

export function normalizePresenceCountry(value: unknown): PresenceCountryId {
  if (typeof value === 'string' && PRESENCE_COUNTRIES.some(c => c.id === value)) {
    return value as PresenceCountryId;
  }
  return DEFAULT_PRESENCE_COUNTRY;
}

export function normalizeFiqhSchool(value: unknown): FiqhSchool {
  if (typeof value === 'string' && FIQH_SCHOOLS.some(f => f.id === value)) {
    return value as FiqhSchool;
  }
  return DEFAULT_FIQH_SCHOOL;
}

export function getCountryConfig(id: PresenceCountryId): PresenceCountryConfig {
  return PRESENCE_COUNTRIES.find(c => c.id === id) ?? PRESENCE_COUNTRIES[0];
}

export function getFiqhConfig(id: FiqhSchool) {
  return FIQH_SCHOOLS.find(f => f.id === id) ?? FIQH_SCHOOLS[0];
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function dsin(deg: number) {
  return Math.sin(deg * DEG_TO_RAD);
}
function dcos(deg: number) {
  return Math.cos(deg * DEG_TO_RAD);
}
function dtan(deg: number) {
  return Math.tan(deg * DEG_TO_RAD);
}
function darcsin(val: number) {
  return Math.asin(Math.max(-1, Math.min(1, val))) * RAD_TO_DEG;
}
function darccos(val: number) {
  return Math.acos(Math.max(-1, Math.min(1, val))) * RAD_TO_DEG;
}
function darccot(val: number) {
  return Math.atan(1 / val) * RAD_TO_DEG;
}
function darctan2(y: number, x: number) {
  return Math.atan2(y, x) * RAD_TO_DEG;
}
function fixAngle(angle: number) {
  return ((angle % 360) + 360) % 360;
}
function fixHour(hour: number) {
  return ((hour % 24) + 24) % 24;
}

function toJulianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { declination: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.02 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
  const eqTime = q / 15 - fixHour(RA);
  const declination = darcsin(dsin(e) * dsin(L));
  return { declination, eqTime };
}

export function getTimezoneOffsetHours(ianaTz: string, fallbackOffset: number, date: Date): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: ianaTz,
      timeZoneName: 'shortOffset',
    }).formatToParts(date);
    const tzPart = parts.find(p => p.type === 'timeZoneName')?.value ?? '';
    const match = tzPart.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    if (match) {
      const sign = match[1] === '-' ? -1 : 1;
      const hrs = Number(match[2]) || 0;
      const mins = Number(match[3]) || 0;
      return sign * (hrs + mins / 60);
    }
    if (tzPart === 'GMT' || tzPart === 'UTC') return 0;
  } catch {
    // Fallback to configured standard offset
  }
  return fallbackOffset;
}

export type WaqtId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerWaqt {
  id: WaqtId;
  minutesFromMidnight: number;
  formattedTime: string;
}

export interface PrayerSchedule {
  waqts: PrayerWaqt[];
  sunriseFormatted: string;
  currentWaqtId: WaqtId;
  nextWaqtId: WaqtId;
  minutesUntilNext: number;
}

export function formatMinutesAsClock(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

/**
 * Computes astronomical daily prayer times offline for a single Fiqh school and location.
 */
export function calculatePrayerTimes(params: {
  date: Date;
  lat: number;
  lng: number;
  tzOffsetHours: number;
  fajrAngle: number;
  ishaAngle: number;
  ishaMinutesAfterMaghrib?: number;
  fiqh: FiqhSchool;
}): PrayerSchedule {
  const { date, lat, lng, tzOffsetHours, fajrAngle, ishaAngle, ishaMinutesAfterMaghrib, fiqh } =
    params;
  const asrFactor = getFiqhConfig(fiqh).asrFactor;

  const jd =
    toJulianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);

  const computeTimeAtAngle = (timeFraction: number, angleDeg: number, isMorning: boolean) => {
    const { declination, eqTime } = sunPosition(jd + timeFraction);
    const noon = fixHour(12 + tzOffsetHours - lng / 15 - eqTime);
    const numerator = -dsin(angleDeg) - dsin(lat) * dsin(declination);
    const denominator = dcos(lat) * dcos(declination);
    const ratio = Math.max(-0.999, Math.min(0.999, numerator / denominator));
    const hourAngle = darccos(ratio) / 15;
    return isMorning ? noon - hourAngle : noon + hourAngle;
  };

  // Iterative refinement for solar noon and angles
  const fajrHours = computeTimeAtAngle(5 / 24, fajrAngle, true);
  const sunriseHours = computeTimeAtAngle(6 / 24, 0.833, true);

  const dhuhrPos = sunPosition(jd + 12 / 24);
  const dhuhrHours = fixHour(12 + tzOffsetHours - lng / 15 - dhuhrPos.eqTime) + 2 / 60;

  const asrPos = sunPosition(jd + 15 / 24);
  const asrAngle = -darccot(asrFactor + dtan(Math.abs(lat - asrPos.declination)));
  const asrHours = computeTimeAtAngle(15 / 24, asrAngle, false);

  const maghribHours = computeTimeAtAngle(18 / 24, 0.833, false) + 2 / 60;
  const ishaHours = ishaMinutesAfterMaghrib
    ? maghribHours + ishaMinutesAfterMaghrib / 60
    : computeTimeAtAngle(19.5 / 24, ishaAngle, false);

  const waqts: PrayerWaqt[] = [
    { id: 'fajr', minutesFromMidnight: Math.round(fajrHours * 60), formattedTime: formatMinutesAsClock(fajrHours * 60) },
    { id: 'dhuhr', minutesFromMidnight: Math.round(dhuhrHours * 60), formattedTime: formatMinutesAsClock(dhuhrHours * 60) },
    { id: 'asr', minutesFromMidnight: Math.round(asrHours * 60), formattedTime: formatMinutesAsClock(asrHours * 60) },
    { id: 'maghrib', minutesFromMidnight: Math.round(maghribHours * 60), formattedTime: formatMinutesAsClock(maghribHours * 60) },
    { id: 'isha', minutesFromMidnight: Math.round(ishaHours * 60), formattedTime: formatMinutesAsClock(ishaHours * 60) },
  ];

  const nowMinutes = date.getHours() * 60 + date.getMinutes();
  let currentWaqtId: WaqtId = 'isha';
  let nextWaqtId: WaqtId = 'fajr';
  let minutesUntilNext = 1440 - nowMinutes + waqts[0].minutesFromMidnight;

  for (let i = 0; i < waqts.length; i++) {
    if (nowMinutes < waqts[i].minutesFromMidnight) {
      nextWaqtId = waqts[i].id;
      currentWaqtId = i === 0 ? 'isha' : waqts[i - 1].id;
      minutesUntilNext = waqts[i].minutesFromMidnight - nowMinutes;
      break;
    }
    if (i === waqts.length - 1) {
      currentWaqtId = 'isha';
      nextWaqtId = 'fajr';
      minutesUntilNext = 1440 - nowMinutes + waqts[0].minutesFromMidnight;
    }
  }

  return {
    waqts,
    sunriseFormatted: formatMinutesAsClock(sunriseHours * 60),
    currentWaqtId,
    nextWaqtId,
    minutesUntilNext: Math.max(0, minutesUntilNext),
  };
}

export interface HijriDateInfo {
  day: number;
  month: number;
  monthName: string;
  year: number;
  formatted: string;
}

const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah',
];

/**
 * Algorithmic Gregorian -> Hijri conversion calibrated by regional crescent offsetDays.
 */
export function getHijriDate(date: Date, offsetDays = 0): HijriDateInfo {
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offsetDays);
  const d = shifted.getDate();
  const m = shifted.getMonth() + 1;
  const y = shifted.getFullYear();

  const jd =
    Math.floor((1461 * (y + 4800 + Math.floor((m - 14) / 12))) / 4) +
    Math.floor((367 * (m - 2 - 12 * Math.floor((m - 14) / 12))) / 12) -
    Math.floor((3 * Math.floor((y + 4900 + Math.floor((m - 14) / 12)) / 100)) / 4) +
    d -
    32075;

  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l1 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l1) / 5316) * Math.floor((50 * l1) / 17719) +
    Math.floor(l1 / 5670) * Math.floor((43 * l1) / 15238);
  const l2 =
    l1 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hijriMonth = Math.floor((24 * l2) / 709);
  const hijriDay = l2 - Math.floor((709 * hijriMonth) / 24);
  const hijriYear = 30 * n + j - 30;

  const monthName = HIJRI_MONTHS[(hijriMonth - 1 + 12) % 12] ?? HIJRI_MONTHS[0];
  return {
    day: hijriDay,
    month: hijriMonth,
    monthName,
    year: hijriYear,
    formatted: `${hijriDay} ${monthName} ${hijriYear} AH`,
  };
}

/**
 * Great-circle Qibla bearing in degrees clockwise from True North toward Mecca (21.4225 N, 39.8262 E).
 */
export function calculateQiblaBearing(lat: number, lng: number): number {
  const phiK = KAABA_COORDS.lat * DEG_TO_RAD;
  const lambdaK = KAABA_COORDS.lng * DEG_TO_RAD;
  const phi = lat * DEG_TO_RAD;
  const lambda = lng * DEG_TO_RAD;

  const dLambda = lambdaK - lambda;
  const y = Math.sin(dLambda);
  const x = Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(dLambda);
  const bearing = Math.atan2(y, x) * RAD_TO_DEG;
  return fixAngle(bearing);
}

export function calculateDistanceToMeccaKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = (KAABA_COORDS.lat - lat) * DEG_TO_RAD;
  const dLon = (KAABA_COORDS.lng - lng) * DEG_TO_RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat * DEG_TO_RAD) *
      Math.cos(KAABA_COORDS.lat * DEG_TO_RAD) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function shortestAngleDelta(a: number, b: number): number {
  const diff = ((b - a + 540) % 360) - 180;
  return diff;
}
