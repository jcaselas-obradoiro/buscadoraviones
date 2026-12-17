export type LangCode = 0 | 1 | 2; // 0 = ES, 1 = GL, 2 = EN
export type ZoneMode = 'coruna' | 'galicia';
export type CorridorMode = 'galicia' | 'iberia' | 'europe';
export type AirportFilterCode = 'ALL' | 'LCG' | 'SCQ' | 'VGO';

export interface TelemetrySample {
  t: number;
  lat: number;
  lon: number;
  altMeters: number;
  speedKmh: number;
}

export interface ObserverLocation {
  name: string;
  lat: number;
  lon: number;
  code?: string;
}

export interface AirportInfo {
  iata: string;
  icao: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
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
  origin?: AirportInfo | null;
  destination?: AirportInfo | null;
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

export interface PassPrediction {
  inZoneNow: boolean;
  ini: number;
  fin: number;
  maxElevDeg: number;
  entryCompass: string;
  exitCompass: string;
  minDistKm: number;
  visibleContrailOrLights: boolean;
}

export interface FlightListPass {
  flight: LiveFlight;
  prediction: PassPrediction;
}
