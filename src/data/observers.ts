import type { ObserverLocation } from '../types/flight';

export const DEFAULT_OBSERVER: ObserverLocation = {
  name: 'A Coruña',
  lat: 43.3623,
  lon: -8.4115,
  code: 'LCG',
};

export const OBSERVER_PRESETS: ObserverLocation[] = [
  DEFAULT_OBSERVER,
  { name: 'Santiago de Compostela', lat: 42.8782, lon: -8.5448, code: 'SCQ' },
  { name: 'Vigo', lat: 42.2406, lon: -8.7207, code: 'VGO' },
  { name: 'Ferrol', lat: 43.4832, lon: -8.2369, code: 'FER' },
  { name: 'Lugo', lat: 43.0097, lon: -7.5568, code: 'LUG' },
  { name: 'Ourense', lat: 42.3358, lon: -7.8639, code: 'OUR' },
  { name: 'Pontevedra', lat: 42.431, lon: -8.6444, code: 'PON' },
  { name: 'Porto', lat: 41.2481, lon: -8.6814, code: 'OPO' },
  { name: 'Madrid', lat: 40.4719, lon: -3.5626, code: 'MAD' },
  { name: 'Barcelona', lat: 41.2974, lon: 2.0833, code: 'BCN' },
  { name: 'Bilbao', lat: 43.3011, lon: -2.9106, code: 'BIO' },
  { name: 'Lisboa', lat: 38.7742, lon: -9.1342, code: 'LIS' },
];

export const AIRPORT_COORDS: Record<string, { lat: number; lon: number; name: string }> = {
  LCG: { lat: 43.3021, lon: -8.3773, name: 'A Coruña (Alvedro)' },
  SCQ: { lat: 42.8963, lon: -8.4151, name: 'Santiago (Lavacolla)' },
  VGO: { lat: 42.2318, lon: -8.6268, name: 'Vigo (Peinador)' },
};

export function findPresetByCodeOrName(input: string): ObserverLocation | null {
  const clean = input.trim().toUpperCase();
  if (!clean) return null;
  return (
    OBSERVER_PRESETS.find(
      (p) =>
        p.code?.toUpperCase() === clean ||
        p.name.toUpperCase() === clean ||
        p.name.toUpperCase().includes(clean)
    ) || null
  );
}
