/**
 * Astronomical primitives for the shared Calendar Engine.
 *
 * Sources (algorithms, not copied text):
 * - Hồ Ngọc Đức, "Thuật toán tính âm lịch" (public algorithm, Vietnamese lunar calendar),
 *   based on Jean Meeus, "Astronomical Algorithms" (1998) low-precision formulas.
 * - NOAA Solar Calculator (equation of time series, Spencer/Meeus based).
 *
 * All functions are pure and deterministic.
 */

const PI = Math.PI;
const DR = PI / 180;
const INT = Math.floor;

/** Julian Day Number (integer, noon-based) of a calendar date. Gregorian after 1582-10-15, Julian before. */
export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) {
    jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  }
  return jd;
}

/** Inverse of jdFromDate. Returns [day, month, year]. */
export function jdToDate(jd: number): [number, number, number] {
  let b: number;
  let c: number;
  if (jd > 2299160) {
    const a = jd + 32044;
    b = INT((4 * a + 3) / 146097);
    c = a - INT((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT((1461 * d) / 4);
  const m = INT((5 * e + 2) / 153);
  const day = e - INT((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * INT(m / 10);
  const year = b * 100 + d - 4800 + INT(m / 10);
  return [day, month, year];
}

/** Continuous Julian Date (UT) from a UTC epoch millisecond value. */
export function julianDateFromUtcMs(utcMs: number): number {
  return utcMs / 86400000 + 2440587.5;
}

export function utcMsFromJulianDate(jd: number): number {
  return (jd - 2440587.5) * 86400000;
}

/**
 * Time of the k-th new moon after 1900-01-01 (Julian Date, UT). Meeus ch.49 truncated series,
 * exactly as used by Hồ Ngọc Đức's Vietnamese lunar calendar algorithm (keeps outputs reproducible).
 */
export function newMoonJd(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * DR);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * DR) + 0.0021 * Math.sin(2 * DR * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * DR) + 0.0161 * Math.sin(DR * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(DR * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(DR * 2 * F) - 0.0051 * Math.sin(DR * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(DR * (M - Mpr)) + 0.0004 * Math.sin(DR * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(DR * (2 * F - M)) - 0.0006 * Math.sin(DR * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(DR * (2 * F - Mpr)) + 0.0005 * Math.sin(DR * (2 * Mpr + M));
  let deltat: number;
  if (T < -11) {
    deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  } else {
    deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  }
  return Jd1 + C1 - deltat;
}

/**
 * Geometric mean-equinox solar longitude in radians [0, 2π) — Hồ Ngọc Đức / Meeus low precision.
 * Used ONLY by the lunar-month algorithm (to keep it identical to the published reference).
 */
export function sunLongitudeHnd(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525;
  const T2 = T * T;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(DR * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(DR * 2 * M) + 0.00029 * Math.sin(DR * 3 * M);
  let L = (L0 + DL) * DR;
  L = L - PI * 2 * INT(L / (PI * 2));
  return L;
}

/**
 * Approximate ΔT = TT − UT in seconds (Espenak & Meeus polynomial expressions, NASA eclipse site).
 * Accuracy of a few seconds for 1900–2100 — negligible for calendar purposes but applied for rigor.
 */
export function deltaTSeconds(decimalYear: number): number {
  const y = decimalYear;
  if (y < 1900) {
    const t = y - 1860;
    return 7.62 + 0.5737 * t - 0.251754 * t ** 2 + 0.01680668 * t ** 3 - 0.0004473624 * t ** 4 + t ** 5 / 233174;
  }
  if (y < 1920) {
    const t = y - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t ** 2 + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
  }
  if (y < 1941) {
    const t = y - 1920;
    return 21.2 + 0.84493 * t - 0.0761 * t ** 2 + 0.0020936 * t ** 3;
  }
  if (y < 1961) {
    const t = y - 1950;
    return 29.07 + 0.407 * t - t ** 2 / 233 + t ** 3 / 2547;
  }
  if (y < 1986) {
    const t = y - 1975;
    return 45.45 + 1.067 * t - t ** 2 / 260 - t ** 3 / 718;
  }
  if (y < 2005) {
    const t = y - 2000;
    return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
  }
  if (y < 2050) {
    const t = y - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t ** 2;
  }
  if (y < 2150) {
    return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
  }
  const u = (y - 1820) / 100;
  return -20 + 32 * u * u;
}

function normDeg(x: number): number {
  const r = x % 360;
  return r < 0 ? r + 360 : r;
}

/**
 * Apparent geocentric solar longitude (degrees, [0,360)) at Julian Date (UT).
 * Meeus ch.25 low-precision with nutation + aberration correction; accuracy ≈ 0.01°.
 */
export function apparentSunLongitudeDeg(jdUt: number): number {
  const [, , year] = jdToDate(INT(jdUt + 0.5));
  const jdTt = jdUt + deltaTSeconds(year + 0.5) / 86400;
  const T = (jdTt - 2451545.0) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * DR) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M * DR) +
    0.000289 * Math.sin(3 * M * DR);
  const trueLong = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  return normDeg(trueLong - 0.00569 - 0.00478 * Math.sin(omega * DR));
}

/** Names of the 24 solar terms indexed by longitude/15 (0 = Xuân Phân at 0°). */
export const SOLAR_TERMS_BY_LONGITUDE = [
  'Xuân Phân', 'Thanh Minh', 'Cốc Vũ', 'Lập Hạ', 'Tiểu Mãn', 'Mang Chủng',
  'Hạ Chí', 'Tiểu Thử', 'Đại Thử', 'Lập Thu', 'Xử Thử', 'Bạch Lộ',
  'Thu Phân', 'Hàn Lộ', 'Sương Giáng', 'Lập Đông', 'Tiểu Tuyết', 'Đại Tuyết',
  'Đông Chí', 'Tiểu Hàn', 'Đại Hàn', 'Lập Xuân', 'Vũ Thủy', 'Kinh Trập',
] as const;

/**
 * Finds the Julian Date (UT) when apparent solar longitude reaches `targetDeg`, searching
 * the window [jdStart, jdStart + 400). Bisection on unwrapped angle; precision ≈ 1 second.
 */
export function findSolarLongitudeCrossing(targetDeg: number, jdStart: number): number {
  const diff = (jd: number) => {
    let d = apparentSunLongitudeDeg(jd) - targetDeg;
    d = ((d + 540) % 360) - 180; // map to (-180, 180]
    return d;
  };
  // Sun moves ~0.9856°/day; step daily until sign change from negative to positive.
  let a = jdStart;
  let fa = diff(a);
  for (let i = 0; i < 400; i++) {
    const b = a + 1;
    const fb = diff(b);
    if (fa < 0 && fb >= 0) {
      let lo = a;
      let hi = b;
      for (let j = 0; j < 40; j++) {
        const mid = (lo + hi) / 2;
        if (diff(mid) < 0) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }
    a = b;
    fa = fb;
  }
  throw new Error(`Solar longitude ${targetDeg}° not found after JD ${jdStart}`);
}

/**
 * Equation of time in minutes (apparent solar time − mean solar time) at Julian Date (UT).
 * NOAA Solar Calculator formula. Accuracy ≈ ±0.5 minute.
 */
export function equationOfTimeMinutes(jdUt: number): number {
  const T = (jdUt - 2451545.0) / 36525;
  const L0 = normDeg(280.46646 + T * (36000.76983 + T * 0.0003032));
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const seconds = 21.448 - T * (46.815 + T * (0.00059 - T * 0.001813));
  const obliqMean = 23 + (26 + seconds / 60) / 60;
  const omega = 125.04 - 1934.136 * T;
  const obliq = obliqMean + 0.00256 * Math.cos(omega * DR);
  const y = Math.tan((obliq / 2) * DR) ** 2;
  const L0r = L0 * DR;
  const Mr = M * DR;
  const eq =
    y * Math.sin(2 * L0r) -
    2 * e * Math.sin(Mr) +
    4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) -
    0.5 * y * y * Math.sin(4 * L0r) -
    1.25 * e * e * Math.sin(2 * Mr);
  return 4 * (eq / DR);
}

