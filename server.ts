import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

export interface TelemetrySample {
  t: number;
  lat: number;
  lon: number;
  altMeters: number;
  speedKmh: number;
}

export interface LiveFlight {
  hex: string;
  callsign: string;
  registration: string | null;
  typeCode: string | null;
  category: string | null;
  lat: number;
  lon: number;
  altBaroFt: number;
  altMeters: number;
  groundSpeedKt: number;
  speedKmh: number;
  trackDeg: number;
  vertRateFpm: number;
  squawk: string | null;
  seenSec: number;
  airline?: string | null;
  flightIata?: string | null;
  origin?: {
    iata: string;
    icao: string;
    name: string;
    city: string;
    country: string;
    lat: number;
    lon: number;
  } | null;
  destination?: {
    iata: string;
    icao: string;
    name: string;
    city: string;
    country: string;
    lat: number;
    lon: number;
  } | null;
  history: TelemetrySample[];
}

export interface AirportRunwayStatus {
  iata: 'LCG' | 'SCQ' | 'VGO';
  icao: 'LECO' | 'LEST' | 'LEVX';
  name: string;
  city: string;
  lat: number;
  lon: number;
  runways: [string, string];
  runwayHeadings: [number, number];
  activeRunway: string;
  windDirDeg: number | null;
  windSpeedKt: number | null;
  tempC: number | null;
  visibility: string | null;
  flightCategory: string | null;
  rawMetar: string | null;
  updatedAt: number;
}

interface RawAdsbAircraft {
  hex?: string;
  flight?: string;
  r?: string;
  t?: string;
  category?: string;
  lat?: number;
  lon?: number;
  alt_baro?: number | 'ground';
  alt_geom?: number;
  gs?: number;
  track?: number;
  baro_rate?: number;
  geom_rate?: number;
  squawk?: string;
  seen_pos?: number;
  seen?: number;
}

interface CachedRoute {
  fetchedAt: number;
  airline: string | null;
  flightIata: string | null;
  origin: LiveFlight['origin'];
  destination: LiveFlight['destination'];
}

interface CachedCorridor {
  fetchedAt: number;
  timestamp: number;
  source: string;
  flights: LiveFlight[];
}

const CORRIDOR_POINTS: Record<string, Array<{ lat: number; lon: number; dist: number }>> = {
  galicia: [{ lat: 43.3623, lon: -8.4115, dist: 250 }],
  iberia: [
    { lat: 43.3623, lon: -8.4115, dist: 250 },
    { lat: 40.4168, lon: -3.7038, dist: 250 },
  ],
  europe: [
    { lat: 43.3623, lon: -8.4115, dist: 250 },
    { lat: 40.4168, lon: -3.7038, dist: 250 },
    { lat: 48.8566, lon: 2.3522, dist: 250 },
  ],
};

const GALICIAN_AIRPORTS: Array<{
  iata: 'LCG' | 'SCQ' | 'VGO';
  icao: 'LECO' | 'LEST' | 'LEVX';
  name: string;
  city: string;
  lat: number;
  lon: number;
  runways: [string, string];
  runwayHeadings: [number, number];
}> = [
  {
    iata: 'LCG',
    icao: 'LECO',
    name: 'Alvedro',
    city: 'A Coruña',
    lat: 43.3021,
    lon: -8.3773,
    runways: ['03', '21'],
    runwayHeadings: [33, 213],
  },
  {
    iata: 'SCQ',
    icao: 'LEST',
    name: 'Rosalía de Castro (Lavacolla)',
    city: 'Santiago de Compostela',
    lat: 42.8963,
    lon: -8.4151,
    runways: ['17', '35'],
    runwayHeadings: [171, 351],
  },
  {
    iata: 'VGO',
    icao: 'LEVX',
    name: 'Peinador',
    city: 'Vigo',
    lat: 42.2318,
    lon: -8.6268,
    runways: ['01', '19'],
    runwayHeadings: [15, 195],
  },
];

const COMMERCIAL_PREFIXES = new Set([
  'IBE', 'IBS', 'ANE', 'VLG', 'AEA', 'RYR', 'RUK', 'EZY', 'EJU', 'EZS',
  'BAW', 'AFR', 'DLH', 'KLM', 'TAP', 'PGA', 'SWR', 'AUA', 'BEL', 'EIN',
  'SAS', 'FIN', 'ITY', 'EWG', 'EXS', 'TOM', 'VKG', 'TVF', 'NOZ', 'NSZ',
  'VOE', 'WZZ', 'WMT', 'UAL', 'DAL', 'AAL', 'ACA', 'AMX', 'AVA', 'LAN',
  'TAM', 'ARG', 'QTR', 'UAE', 'ETD', 'THY', 'RAM', 'RJA', 'MSR', 'SIA',
  'CPA', 'ANA', 'JAL', 'KAL', 'FDX', 'UPS', 'BCS', 'DHL', 'GEC', 'SWT',
  'EVE', 'WFL', 'PLM', 'UXI', 'IBB', 'JTD', 'TUI', 'CFG', 'OCN',
]);

const corridorCache = new Map<string, CachedCorridor>();
const routeCache = new Map<string, CachedRoute>();
const historyMap = new Map<string, TelemetrySample[]>();
let airportCache: { fetchedAt: number; airports: AirportRunwayStatus[] } | null = null;

function isLikelyCommercial(callsign: string, category: string | null): boolean {
  if (!callsign || callsign.length < 4) return false;
  const prefix = callsign.slice(0, 3);
  if (COMMERCIAL_PREFIXES.has(prefix)) return true;
  if (/^[A-Z]{3}\d{1,4}[A-Z]{0,2}$/.test(callsign)) {
    return category === 'A3' || category === 'A4' || category === 'A5' || category === 'A2';
  }
  return false;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MisionVuelo/1.0 (Educational Aviation Tracker)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function lookupRoute(callsign: string): Promise<CachedRoute> {
  const clean = callsign.trim().toUpperCase();
  const cached = routeCache.get(clean);
  const now = Date.now();
  if (cached && now - cached.fetchedAt < 20 * 60 * 1000) {
    return cached;
  }

  const empty: CachedRoute = {
    fetchedAt: now,
    airline: null,
    flightIata: null,
    origin: null,
    destination: null,
  };

  if (!/^[A-Z]{3}[A-Z0-9]{1,5}$/.test(clean)) {
    routeCache.set(clean, empty);
    return empty;
  }

  try {
    const data = (await fetchJsonWithTimeout(
      `https://api.adsbdb.com/v0/callsign/${encodeURIComponent(clean)}`,
      3500
    )) as {
      response?: {
        flightroute?: {
          callsign_iata?: string;
          airline?: { name?: string };
          origin?: {
            iata_code?: string;
            icao_code?: string;
            name?: string;
            municipality?: string;
            country_name?: string;
            latitude?: number;
            longitude?: number;
          };
          destination?: {
            iata_code?: string;
            icao_code?: string;
            name?: string;
            municipality?: string;
            country_name?: string;
            latitude?: number;
            longitude?: number;
          };
        };
      };
    };

    const fr = data?.response?.flightroute;
    if (!fr) {
      routeCache.set(clean, empty);
      return empty;
    }

    const result: CachedRoute = {
      fetchedAt: now,
      airline: fr.airline?.name ?? null,
      flightIata: fr.callsign_iata ?? null,
      origin:
        fr.origin && typeof fr.origin.latitude === 'number' && typeof fr.origin.longitude === 'number'
          ? {
              iata: fr.origin.iata_code || fr.origin.icao_code || '---',
              icao: fr.origin.icao_code || '',
              name: fr.origin.name || '',
              city: fr.origin.municipality || fr.origin.name || '',
              country: fr.origin.country_name || '',
              lat: fr.origin.latitude,
              lon: fr.origin.longitude,
            }
          : null,
      destination:
        fr.destination &&
        typeof fr.destination.latitude === 'number' &&
        typeof fr.destination.longitude === 'number'
          ? {
              iata: fr.destination.iata_code || fr.destination.icao_code || '---',
              icao: fr.destination.icao_code || '',
              name: fr.destination.name || '',
              city: fr.destination.municipality || fr.destination.name || '',
              country: fr.destination.country_name || '',
              lat: fr.destination.latitude,
              lon: fr.destination.longitude,
            }
          : null,
    };
    routeCache.set(clean, result);
    return result;
  } catch {
    routeCache.set(clean, { ...empty, fetchedAt: now - 16 * 60 * 1000 });
    return empty;
  }
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function pickActiveRunway(
  runways: [string, string],
  headings: [number, number],
  windDirDeg: number | null
): string {
  if (windDirDeg === null || Number.isNaN(windDirDeg)) return runways[1];
  const diff0 = Math.abs((((windDirDeg - headings[0]) + 540) % 360) - 180);
  const diff1 = Math.abs((((windDirDeg - headings[1]) + 540) % 360) - 180);
  return diff0 <= diff1 ? runways[0] : runways[1];
}

async function fetchGalicianAirports(): Promise<AirportRunwayStatus[]> {
  const now = Date.now();
  if (airportCache && now - airportCache.fetchedAt < 3 * 60 * 1000) {
    return airportCache.airports;
  }

  const metarByIcao = new Map<
    string,
    {
      wdir?: number | string;
      wspd?: number;
      temp?: number;
      visib?: string | number;
      fltCat?: string;
      rawOb?: string;
    }
  >();

  try {
    const metarList = (await fetchJsonWithTimeout(
      'https://aviationweather.gov/api/data/metar?ids=LECO,LEST,LEVX&format=json',
      4500
    )) as Array<{
      icaoId?: string;
      wdir?: number | string;
      wspd?: number;
      temp?: number;
      visib?: string | number;
      fltCat?: string;
      rawOb?: string;
    }>;

    if (Array.isArray(metarList)) {
      for (const m of metarList) {
        if (m.icaoId) {
          metarByIcao.set(m.icaoId, m);
        }
      }
    }
  } catch {
    // Fallback to Open-Meteo wind if METAR endpoint is temporarily unavailable
    try {
      const om = (await fetchJsonWithTimeout(
        'https://api.open-meteo.com/v1/forecast?latitude=43.3021,42.8963,42.2318&longitude=-8.3773,-8.4151,-8.6268&current=temperature_2m,wind_speed_10m,wind_direction_10m&wind_speed_unit=kn',
        4000
      )) as Array<{
        current?: {
          temperature_2m?: number;
          wind_speed_10m?: number;
          wind_direction_10m?: number;
        };
      }>;
      if (Array.isArray(om)) {
        GALICIAN_AIRPORTS.forEach((ap, idx) => {
          const cur = om[idx]?.current;
          if (cur) {
            metarByIcao.set(ap.icao, {
              wdir: cur.wind_direction_10m,
              wspd: cur.wind_speed_10m,
              temp: cur.temperature_2m,
            });
          }
        });
      }
    } catch {
      // keep nulls if both unreachable
    }
  }

  const result: AirportRunwayStatus[] = GALICIAN_AIRPORTS.map((ap) => {
    const m = metarByIcao.get(ap.icao);
    const windDirDeg =
      typeof m?.wdir === 'number'
        ? Math.round(m.wdir)
        : typeof m?.wdir === 'string' && !Number.isNaN(Number(m.wdir))
          ? Math.round(Number(m.wdir))
          : null;
    const windSpeedKt = typeof m?.wspd === 'number' ? Math.round(m.wspd) : null;
    const tempC = typeof m?.temp === 'number' ? Math.round(m.temp * 10) / 10 : null;
    return {
      ...ap,
      activeRunway: pickActiveRunway(ap.runways, ap.runwayHeadings, windDirDeg),
      windDirDeg,
      windSpeedKt,
      tempC,
      visibility: m?.visib !== undefined ? String(m.visib) : null,
      flightCategory: m?.fltCat ?? null,
      rawMetar: m?.rawOb ?? null,
      updatedAt: now,
    };
  });

  airportCache = { fetchedAt: now, airports: result };
  return result;
}

function recordHistorySample(
  hex: string,
  sample: TelemetrySample
): TelemetrySample[] {
  const existing = historyMap.get(hex) || [];
  const last = existing[existing.length - 1];
  if (!last || sample.t - last.t >= 10000) {
    existing.push(sample);
  } else {
    existing[existing.length - 1] = sample;
  }
  const cutoff = sample.t - 45 * 60 * 1000;
  const trimmed = existing.filter((s) => s.t >= cutoff).slice(-120);
  historyMap.set(hex, trimmed);
  return trimmed;
}

async function fetchCorridorFlights(corridorKey: string): Promise<CachedCorridor> {
  const key = CORRIDOR_POINTS[corridorKey] ? corridorKey : 'galicia';
  const cached = corridorCache.get(key);
  const now = Date.now();
  if (cached && now - cached.fetchedAt < 12000) {
    return cached;
  }

  const points = CORRIDOR_POINTS[key];
  const responses = await Promise.allSettled(
    points.map((pt) =>
      fetchJsonWithTimeout(`https://api.adsb.lol/v2/lat/${pt.lat}/lon/${pt.lon}/dist/${pt.dist}`, 5000)
    )
  );

  const byHex = new Map<string, RawAdsbAircraft>();
  for (const res of responses) {
    if (res.status === 'fulfilled') {
      const payload = res.value as { ac?: RawAdsbAircraft[] };
      if (Array.isArray(payload?.ac)) {
        for (const ac of payload.ac) {
          if (ac.hex && !byHex.has(ac.hex)) {
            byHex.set(ac.hex, ac);
          }
        }
      }
    }
  }

  const flights: LiveFlight[] = [];
  for (const ac of byHex.values()) {
    const callsign = (ac.flight || '').trim().toUpperCase();
    if (!callsign) continue;
    if (typeof ac.lat !== 'number' || typeof ac.lon !== 'number') continue;
    if (ac.alt_baro === 'ground') continue;
    const altFt =
      typeof ac.alt_baro === 'number'
        ? ac.alt_baro
        : typeof ac.alt_geom === 'number'
          ? ac.alt_geom
          : 0;
    const gsKt = typeof ac.gs === 'number' ? ac.gs : 0;
    if (altFt < 300 || gsKt < 80) continue;

    const category = ac.category ?? null;
    if (!isLikelyCommercial(callsign, category)) continue;

    const hex = ac.hex || callsign;
    const altMeters = Math.round(altFt * 0.3048);
    const speedKmh = Math.round(gsKt * 1.852);
    const history = recordHistorySample(hex, {
      t: now,
      lat: ac.lat,
      lon: ac.lon,
      altMeters,
      speedKmh,
    });

    const cachedRoute = routeCache.get(callsign);
    flights.push({
      hex,
      callsign,
      registration: ac.r ?? null,
      typeCode: ac.t ?? null,
      category,
      lat: ac.lat,
      lon: ac.lon,
      altBaroFt: Math.round(altFt),
      altMeters,
      groundSpeedKt: Math.round(gsKt),
      speedKmh,
      trackDeg: typeof ac.track === 'number' ? Math.round(ac.track * 10) / 10 : 0,
      vertRateFpm:
        typeof ac.baro_rate === 'number'
          ? ac.baro_rate
          : typeof ac.geom_rate === 'number'
            ? ac.geom_rate
            : 0,
      squawk: ac.squawk ?? null,
      seenSec: typeof ac.seen_pos === 'number' ? Math.round(ac.seen_pos) : 0,
      airline: cachedRoute?.airline ?? null,
      flightIata: cachedRoute?.flightIata ?? null,
      origin: cachedRoute?.origin ?? null,
      destination: cachedRoute?.destination ?? null,
      history,
    });
  }

  // Prune stale history entries older than 60 min
  for (const [hex, samples] of historyMap.entries()) {
    const latest = samples[samples.length - 1];
    if (!latest || now - latest.t > 60 * 60 * 1000) {
      historyMap.delete(hex);
    }
  }

  flights.sort(
    (a, b) =>
      haversineKm(a.lat, a.lon, 43.3623, -8.4115) - haversineKm(b.lat, b.lon, 43.3623, -8.4115)
  );
  const selected = flights.slice(0, 60);

  // Pre-warm route metadata prioritizing lower-altitude / Galician approach flights first
  const uncached = selected
    .filter((f) => !routeCache.has(f.callsign))
    .sort((a, b) => a.altMeters - b.altMeters)
    .slice(0, 20);

  if (uncached.length > 0) {
    await Promise.allSettled(
      uncached.map(async (f) => {
        const route = await lookupRoute(f.callsign);
        f.airline = route.airline;
        f.flightIata = route.flightIata;
        f.origin = route.origin;
        f.destination = route.destination;
      })
    );
  }

  if (selected.length === 0 && cached) {
    return cached;
  }

  const entry: CachedCorridor = {
    fetchedAt: now,
    timestamp: now,
    source: 'adsb.lol + adsbdb.com',
    flights: selected,
  };
  corridorCache.set(key, entry);
  return entry;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: Date.now() });
  });

  app.get('/api/airports/galicia', async (_req, res) => {
    const airports = await fetchGalicianAirports();
    res.json({ airports, updatedAt: Date.now() });
  });

  app.get('/api/flights', async (req, res) => {
    const corridor = String(req.query.corridor || 'galicia');
    try {
      const data = await fetchCorridorFlights(corridor);
      res.json({
        timestamp: data.timestamp,
        source: data.source,
        corridor,
        flights: data.flights,
      });
    } catch (err) {
      const fallback = corridorCache.get(corridor);
      if (fallback) {
        res.json({
          timestamp: fallback.timestamp,
          source: fallback.source + ' (cached)',
          corridor,
          flights: fallback.flights,
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to fetch live ADS-B data',
        message: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  app.get('/api/route/:callsign', async (req, res) => {
    const callsign = String(req.params.callsign || '').trim().toUpperCase();
    if (!callsign) {
      res.status(400).json({ error: 'Missing callsign' });
      return;
    }
    const route = await lookupRoute(callsign);
    res.json({
      callsign,
      airline: route.airline,
      flightIata: route.flightIata,
      origin: route.origin,
      destination: route.destination,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Misión vuelo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
