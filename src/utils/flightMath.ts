import { COMPASS_POINTS, tr } from '../data/i18n';
import { AIRPORT_COORDS, DEFAULT_OBSERVER } from '../data/observers';
import type {
  AirportFilterCode,
  LangCode,
  LiveFlight,
  ObserverLocation,
  PassPrediction,
  ZoneMode,
} from '../types/flight';

export const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;
export const CORUNA = DEFAULT_OBSERVER;
export const GALICIA_BOUNDS = {
  minLat: 41.8,
  maxLat: 43.8,
  minLon: -9.3,
  maxLon: -6.7,
};

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * RAD;
  const dLon = (lon2 - lon1) * RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const phi1 = lat1 * RAD;
  const phi2 = lat2 * RAD;
  const dLon = (lon2 - lon1) * RAD;
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * DEG) + 360) % 360;
}

export function destinationPoint(
  lat: number,
  lon: number,
  trackDeg: number,
  distKm: number
): { lat: number; lon: number } {
  const R = 6371;
  const d = distKm / R;
  const brng = trackDeg * RAD;
  const lat1 = lat * RAD;
  const lon1 = lon * RAD;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brng)
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(d) * Math.cos(lat1),
      Math.cos(d) - Math.sin(lat1) * Math.sin(lat2)
    );

  let lonDeg = lon2 * DEG;
  if (lonDeg > 180) lonDeg -= 360;
  if (lonDeg < -180) lonDeg += 360;
  return { lat: lat2 * DEG, lon: lonDeg };
}

export function extrapolateFlightPosition(
  flight: LiveFlight,
  elapsedSec: number
): { lat: number; lon: number; altMeters: number; trackDeg: number } {
  const clampedSec = Math.max(0, Math.min(elapsedSec, 45));
  const distKm = (flight.speedKmh / 3600) * clampedSec;
  const nextPos = destinationPoint(flight.lat, flight.lon, flight.trackDeg, distKm);
  const altDeltaM = (flight.vertRateFpm * 0.3048 * clampedSec) / 60;
  const altMeters = Math.max(0, flight.altMeters + altDeltaM);
  return {
    lat: nextPos.lat,
    lon: nextPos.lon,
    altMeters,
    trackDeg: flight.trackDeg,
  };
}

export function greatCircleArc(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  steps = 40
): Array<[number, number]> {
  const phi1 = lat1 * RAD;
  const lam1 = lon1 * RAD;
  const phi2 = lat2 * RAD;
  const lam2 = lon2 * RAD;

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((phi2 - phi1) / 2) ** 2 +
          Math.cos(phi1) * Math.cos(phi2) * Math.sin((lam2 - lam1) / 2) ** 2
      )
    );
  if (d < 1e-6) return [[lat1, lon1], [lat2, lon2]];

  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(phi1) * Math.cos(lam1) + B * Math.cos(phi2) * Math.cos(lam2);
    const y = A * Math.cos(phi1) * Math.sin(lam1) + B * Math.cos(phi2) * Math.sin(lam2);
    const z = A * Math.sin(phi1) + B * Math.sin(phi2);
    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * DEG;
    const lon = Math.atan2(y, x) * DEG;
    pts.push([lat, lon]);
  }
  return pts;
}

export function lookAnglesFromObserver(
  lat: number,
  lon: number,
  altMeters: number,
  observer: ObserverLocation = DEFAULT_OBSERVER
): { azimuthDeg: number; elevationDeg: number; groundDistKm: number } {
  const groundDistKm = haversineKm(observer.lat, observer.lon, lat, lon);
  const azimuthDeg = bearingDeg(observer.lat, observer.lon, lat, lon);
  const altKm = Math.max(0.05, altMeters / 1000) - 0.03;
  const R = 6371;
  const centralAngle = groundDistKm / R;
  const slant = Math.sqrt(
    R * R + (R + altKm) ** 2 - 2 * R * (R + altKm) * Math.cos(centralAngle)
  );
  if (slant < 0.01) {
    return { azimuthDeg, elevationDeg: 90, groundDistKm: 0 };
  }
  const elevationRad = Math.asin(
    ((R + altKm) * Math.cos(centralAngle) - R) / slant
  );
  return {
    azimuthDeg,
    elevationDeg: Math.round(elevationRad * DEG),
    groundDistKm,
  };
}

export function isInZone(
  lat: number,
  lon: number,
  altMeters: number,
  zone: ZoneMode,
  observer: ObserverLocation = DEFAULT_OBSERVER
): boolean {
  if (zone === 'galicia') {
    return (
      lat >= GALICIA_BOUNDS.minLat &&
      lat <= GALICIA_BOUNDS.maxLat &&
      lon >= GALICIA_BOUNDS.minLon &&
      lon <= GALICIA_BOUNDS.maxLon
    );
  }
  const look = lookAnglesFromObserver(lat, lon, altMeters, observer);
  return look.groundDistKm <= 140 || look.elevationDeg >= 4;
}

export function compassPoint(deg: number, lang: LangCode): string {
  const pts = COMPASS_POINTS[lang];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return pts[idx];
}

export function isDarkAtObserver(
  d: Date,
  observer: ObserverLocation = DEFAULT_OBSERVER
): boolean {
  const n = d.getTime() / 86400000 - 10957.5;
  const M = (357.53 + 0.9856 * n) * RAD;
  const l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(M) + 0.02 * Math.sin(2 * M)) * RAD;
  const inc = 23.44 * RAD;
  const dec = Math.asin(Math.sin(inc) * Math.sin(l));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24;
  const ra = Math.atan2(Math.cos(inc) * Math.sin(l), Math.cos(l));
  const ha = gmst * 15 * RAD + observer.lon * RAD - ra;
  const sinAlt =
    Math.sin(observer.lat * RAD) * Math.sin(dec) +
    Math.cos(observer.lat * RAD) * Math.cos(dec) * Math.cos(ha);
  return sinAlt < Math.sin(-4 * RAD);
}

export function predictPass(
  flight: LiveFlight,
  zone: ZoneMode,
  lang: LangCode,
  nowMs: number,
  currentPos: { lat: number; lon: number; altMeters: number },
  observer: ObserverLocation = DEFAULT_OBSERVER
): PassPrediction | null {
  const stepSec = 20;
  const maxSteps = 270;
  let simLat = currentPos.lat;
  let simLon = currentPos.lon;
  const altM = currentPos.altMeters;
  const speedKmPerStep = (Math.max(flight.speedKmh, 250) / 3600) * stepSec;

  const dest = flight.destination;
  const useDest =
    dest &&
    haversineKm(simLat, simLon, dest.lat, dest.lon) > 25 &&
    Math.abs(
      ((bearingDeg(simLat, simLon, dest.lat, dest.lon) - flight.trackDeg + 540) % 360) - 180
    ) < 55;

  let ini: number | null = null;
  let fin: number | null = null;
  let maxElevDeg = -90;
  let minDistKm = 99999;
  let entryCompass = '';
  let exitCompass = '';

  const check0 = isInZone(simLat, simLon, altM, zone, observer);
  const inZoneNow = check0;
  if (check0) {
    ini = nowMs;
    fin = nowMs;
    const l0 = lookAnglesFromObserver(simLat, simLon, altM, observer);
    maxElevDeg = l0.elevationDeg;
    minDistKm = l0.groundDistKm;
    entryCompass = compassPoint(l0.azimuthDeg, lang);
    exitCompass = entryCompass;
  }

  for (let i = 1; i <= maxSteps; i++) {
    if (dest && haversineKm(simLat, simLon, dest.lat, dest.lon) < speedKmPerStep * 1.2) {
      break;
    }
    const brng = useDest && dest ? bearingDeg(simLat, simLon, dest.lat, dest.lon) : flight.trackDeg;
    const next = destinationPoint(simLat, simLon, brng, speedKmPerStep);
    simLat = next.lat;
    simLon = next.lon;

    const t = nowMs + i * stepSec * 1000;
    const inside = isInZone(simLat, simLon, altM, zone, observer);
    const look = lookAnglesFromObserver(simLat, simLon, altM, observer);

    if (inside) {
      if (ini === null) {
        ini = t;
        entryCompass = compassPoint(look.azimuthDeg, lang);
      }
      fin = t;
      maxElevDeg = Math.max(maxElevDeg, look.elevationDeg);
      minDistKm = Math.min(minDistKm, look.groundDistKm);
      exitCompass = compassPoint(look.azimuthDeg, lang);
    } else if (ini !== null) {
      break;
    }
  }

  if (ini === null || fin === null) return null;

  return {
    inZoneNow,
    ini,
    fin,
    maxElevDeg,
    entryCompass,
    exitCompass,
    minDistKm: Math.round(minDistKm),
    visibleContrailOrLights: maxElevDeg >= 8,
  };
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const hh = String(Math.floor((s / 3600) % 24)).padStart(2, '0');
  const mm = String(Math.floor((s / 60) % 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return (d ? `${d}d ` : '') + `${hh}:${mm}:${ss}`;
}

export function computeDayNightTerminator(d: Date): {
  pts: Array<[number, number]>;
  poleLat: number;
} {
  const n = d.getTime() / 86400000 - 10957.5;
  const M = (357.53 + 0.9856 * n) * RAD;
  const l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(M) + 0.02 * Math.sin(2 * M)) * RAD;
  const inc = 23.44 * RAD;
  const dec = Math.asin(Math.sin(inc) * Math.sin(l));
  const gmst = ((18.697374558 + 24.06570982441908 * n) % 24) * 15 * RAD;
  const lonSol = Math.atan2(Math.cos(inc) * Math.sin(l), Math.cos(l)) - gmst;
  const pts: Array<[number, number]> = [];
  for (let x = -540; x <= 540; x += 4) {
    const lat = Math.atan(-Math.cos(x * RAD - lonSol) / Math.tan(dec)) / RAD;
    pts.push([lat, x]);
  }
  return { pts, poleLat: dec > 0 ? -90 : 90 };
}

export function computeObserverSun(
  d: Date,
  locale: string,
  lang: LangCode,
  observer: ObserverLocation = DEFAULT_OBSERVER
): string {
  const n = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12) / 864e5 - 10957.5;
  const J = n - observer.lon / 360;
  const M = (357.5291 + 0.98560028 * J) % 360;
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD);
  const lam = (M + C + 282.9372) % 360;
  const t = J + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lam * RAD);
  const decl = Math.asin(Math.sin(lam * RAD) * Math.sin(23.4397 * RAD));
  const la = observer.lat * RAD;
  const cosW =
    (Math.sin(-0.833 * RAD) - Math.sin(la) * Math.sin(decl)) /
    (Math.cos(la) * Math.cos(decl));
  const clampedCos = Math.max(-1, Math.min(1, cosW));
  const w = Math.acos(clampedCos) / RAD;

  const formatTime = (jDay: number) =>
    new Date((jDay + 10957.5) * 864e5).toLocaleTimeString(locale, {
      timeZone: 'Europe/Madrid',
      hour: '2-digit',
      minute: '2-digit',
    });

  const min = Math.round((w / 15) * 120);
  const sunrise = tr(lang, 'Salida', 'Saída', 'Sunrise');
  const sunset = tr(lang, 'Puesta', 'Posta', 'Sunset');
  const daylight = tr(lang, 'Luz', 'Luz', 'Daylight');
  return `${sunrise}: ${formatTime(t - w / 360)} · ${sunset}: ${formatTime(t + w / 360)} · ${daylight}: ${Math.floor(min / 60)} h ${min % 60} min`;
}

export function classifyAirportMovement(
  flight: LiveFlight,
  airportCode: AirportFilterCode
): 'arrival' | 'departure' | 'approach' | null {
  if (airportCode === 'ALL') return null;
  if (flight.destination?.iata === airportCode) return 'arrival';
  if (flight.origin?.iata === airportCode) return 'departure';

  const ap = AIRPORT_COORDS[airportCode];
  if (!ap) return null;
  const dist = haversineKm(flight.lat, flight.lon, ap.lat, ap.lon);
  if (dist <= 55 && flight.altMeters <= 4200) {
    if (flight.vertRateFpm < -250) return 'arrival';
    if (flight.vertRateFpm > 250) return 'departure';
    return 'approach';
  }
  return null;
}
