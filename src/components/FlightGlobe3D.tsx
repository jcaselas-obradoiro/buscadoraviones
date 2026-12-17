import { useEffect, useRef, useState } from 'react';
import type { ObserverLocation } from '../types/flight';
import type { FlightDisplayPos } from './FlightMap2D';
import {
  computeDayNightTerminator,
  destinationPoint,
  greatCircleArc,
} from '../utils/flightMath';

interface FlightGlobe3DProps {
  positions: FlightDisplayPos[];
  selectedHex: string | null;
  tappedHex: string | null;
  showAll: boolean;
  hideLabels: boolean;
  showDayNight: boolean;
  follow: boolean;
  galiciaSignal: number;
  projectorMode: boolean;
  hidden: boolean;
  observer: ObserverLocation;
  fallbackMessage: string;
  onSelectFlight: (hex: string) => void;
  onClearTap: () => void;
}

interface GlobePointItem {
  hex: string;
  lat: number;
  lng: number;
  alt: number;
  el: HTMLDivElement;
}

interface GlobePathItem {
  pts: Array<[number, number, number]>;
  isNight?: boolean;
  isSelected?: boolean;
}

const altitudeScale = (altMeters: number) =>
  0.015 + Math.min(1.3, Math.max(0.1, altMeters / 12000)) * 0.045;

export default function FlightGlobe3D({
  positions,
  selectedHex,
  tappedHex,
  showAll,
  hideLabels,
  showDayNight,
  follow,
  galiciaSignal,
  projectorMode,
  hidden,
  observer,
  fallbackMessage,
  onSelectFlight,
  onClearTap,
}: FlightGlobe3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeRef = useRef<any>(null);
  const labelMapRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const onSelectRef = useRef(onSelectFlight);
  const onClearTapRef = useRef(onClearTap);
  onSelectRef.current = onSelectFlight;
  onClearTapRef.current = onClearTap;
  const [error, setError] = useState(false);

  useEffect(() => {
    if (hidden || globeRef.current || !containerRef.current || error) return;

    let cancelled = false;
    (async () => {
      try {
        const mod = await import('globe.gl');
        if (cancelled || !containerRef.current) return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const GlobeCtor: any = mod.default || mod;
        const globe = new GlobeCtor(containerRef.current)
          .globeImageUrl(
            'https://cdn.jsdelivr.net/npm/three-globe@2.41.0/example/img/earth-blue-marble.jpg'
          )
          .backgroundColor('#050b16')
          .onGlobeClick(() => onClearTapRef.current())
          .htmlElement((d: GlobePointItem) => d.el)
          .htmlAltitude('alt')
          .htmlTransitionDuration(0)
          .pathPoints('pts')
          .pathPointAlt((p: [number, number, number]) => p[2])
          .pathColor((r: GlobePathItem) =>
            r.isNight ? '#ff8c42' : r.isSelected ? '#ffcf4d' : '#7fb4e6'
          )
          .pathTransitionDuration(0)
          .pointsData([{ lat: observer.lat, lng: observer.lon }])
          .pointColor(() => '#ff3b3b')
          .pointRadius(0.35)
          .pointAltitude(0.01);

        globe.pointOfView({ lat: observer.lat, lng: observer.lon, altitude: 1.45 });
        if (containerRef.current) {
          globe
            .width(containerRef.current.clientWidth)
            .height(containerRef.current.clientHeight);
        }
        globeRef.current = globe;
      } catch {
        setError(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hidden, error, observer.lat, observer.lon]);

  // Update observer red beacon when observer changes
  useEffect(() => {
    if (!globeRef.current || hidden) return;
    globeRef.current.pointsData([{ lat: observer.lat, lng: observer.lon }]);
  }, [observer, hidden]);

  useEffect(() => {
    const syncSize = () => {
      if (!globeRef.current || !containerRef.current || hidden) return;
      globeRef.current
        .width(containerRef.current.clientWidth)
        .height(containerRef.current.clientHeight);
    };
    const timer = setTimeout(syncSize, 120);
    window.addEventListener('resize', syncSize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', syncSize);
    };
  }, [hidden, projectorMode]);

  useEffect(() => {
    if (!globeRef.current || galiciaSignal === 0 || hidden) return;
    globeRef.current.pointOfView({ lat: 42.8, lng: -8.0, altitude: 0.9 }, 800);
  }, [galiciaSignal, hidden]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || hidden) return;

    const htmlItems: GlobePointItem[] = [];
    const paths: GlobePathItem[] = [];

    for (const pos of positions) {
      const f = pos.flight;
      const isSelected = f.hex === selectedHex;

      let el = labelMapRef.current.get(f.hex);
      if (!el) {
        el = document.createElement('div');
        el.className = 'globe-label';
        el.onclick = (ev) => {
          ev.stopPropagation();
          onSelectRef.current(f.hex);
        };
        labelMapRef.current.set(f.hex, el);
      }
      const routeText =
        f.origin && f.destination ? ` ${f.origin.iata}→${f.destination.iata}` : '';
      const showLabel = hideLabels ? tappedHex === f.hex : showAll || isSelected;
      el.textContent = showLabel ? `✈ ${f.callsign}${routeText}` : '✈';
      el.style.color = isSelected ? '#ffcf4d' : '#ffffff';
      el.style.fontSize = isSelected ? '13px' : '11px';

      const alt = altitudeScale(pos.altMeters);
      htmlItems.push({
        hex: f.hex,
        lat: pos.lat,
        lng: pos.lon,
        alt,
        el,
      });

      if (showAll || isSelected) {
        if (f.origin && f.destination && isSelected) {
          const arc = greatCircleArc(
            f.origin.lat,
            f.origin.lon,
            f.destination.lat,
            f.destination.lon,
            36
          );
          paths.push({
            pts: arc.map(([la, lo]) => [la, lo, alt]),
            isSelected: true,
          });
        } else {
          const forwardDistKm = (f.speedKmh / 60) * (isSelected ? 35 : 18);
          const ahead = destinationPoint(pos.lat, pos.lon, pos.trackDeg, forwardDistKm);
          paths.push({
            pts: [
              [pos.lat, pos.lon, alt],
              [ahead.lat, ahead.lon, alt],
            ],
            isSelected,
          });
        }
      }

      if (isSelected && follow) {
        globe.pointOfView({ lat: pos.lat, lng: pos.lon }, 500);
      }
    }

    if (showDayNight) {
      const { pts } = computeDayNightTerminator(new Date());
      paths.push({
        pts: pts
          .filter((q) => q[1] >= -180 && q[1] <= 180)
          .map((q) => [q[0], q[1], 0.006]),
        isNight: true,
      });
    }

    globe.htmlElementsData(htmlItems);
    globe.pathsData(paths);
  }, [positions, selectedHex, tappedHex, showAll, hideLabels, showDayNight, follow, hidden]);

  if (error) {
    return (
      <div
        hidden={hidden}
        className="w-full h-[48vh] sm:h-[54vh] min-h-[320px] rounded-xl border border-[var(--border-hairline)] bg-[#050b16] text-slate-200 flex items-center justify-center p-6 text-center"
      >
        <p className="text-sm">{fallbackMessage}</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      hidden={hidden}
      className={
        projectorMode
          ? 'w-full h-screen rounded-none overflow-hidden bg-[#050b16]'
          : 'w-full h-[48vh] sm:h-[54vh] min-h-[320px] rounded-xl overflow-hidden border border-[var(--border-hairline)] bg-[#050b16]'
      }
    />
  );
}
