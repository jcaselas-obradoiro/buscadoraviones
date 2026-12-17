import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type {
  AirportRunwayStatus,
  LiveFlight,
  ObserverLocation,
  ZoneMode,
} from '../types/flight';
import {
  GALICIA_BOUNDS,
  computeDayNightTerminator,
  destinationPoint,
  greatCircleArc,
} from '../utils/flightMath';

export interface FlightDisplayPos {
  flight: LiveFlight;
  lat: number;
  lon: number;
  altMeters: number;
  trackDeg: number;
}

interface FlightMap2DProps {
  positions: FlightDisplayPos[];
  selectedHex: string | null;
  tappedHex: string | null;
  showAll: boolean;
  hideLabels: boolean;
  showDayNight: boolean;
  zone: ZoneMode;
  follow: boolean;
  theme: 'light' | 'dark';
  galiciaSignal: number;
  projectorMode: boolean;
  hidden: boolean;
  observer: ObserverLocation;
  observerZoomSignal: number;
  pickingObserver: boolean;
  galicianAirports: AirportRunwayStatus[];
  onSelectFlight: (hex: string) => void;
  onClearTap: () => void;
  onPickObserver: (lat: number, lon: number) => void;
}

function createPlaneSvgIcon(
  trackDeg: number,
  selected: boolean,
  theme: 'light' | 'dark'
): L.DivIcon {
  const size = selected ? 28 : 20;
  const fill = selected
    ? theme === 'dark'
      ? '#ffcf4d'
      : '#d97706'
    : theme === 'dark'
      ? '#7dd3fc'
      : '#0067b1';
  const stroke = theme === 'dark' ? '#081221' : '#ffffff';

  return L.divIcon({
    className: 'plane-marker-wrapper',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="transform: rotate(${trackDeg}deg); display:block; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.45));">
      <path d="M12 2 L14.2 8.8 L21 12.6 L21 14.5 L14.2 12.8 L14 18.2 L17 20.2 L17 21.6 L12 20.5 L7 21.6 L7 20.2 L10 18.2 L9.8 12.8 L3 14.5 L3 12.6 L9.8 8.8 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round" />
    </svg>`,
  });
}

export default function FlightMap2D({
  positions,
  selectedHex,
  tappedHex,
  showAll,
  hideLabels,
  showDayNight,
  zone,
  follow,
  theme,
  galiciaSignal,
  projectorMode,
  hidden,
  observer,
  observerZoomSignal,
  pickingObserver,
  galicianAirports,
  onSelectFlight,
  onClearTap,
  onPickObserver,
}: FlightMap2DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const nightLayerRef = useRef<L.LayerGroup | null>(null);
  const zoneLayerRef = useRef<L.LayerGroup | null>(null);
  const airportLayerRef = useRef<L.LayerGroup | null>(null);
  const observerLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const tooltipModeRef = useRef<Map<string, boolean>>(new Map());
  const onSelectRef = useRef(onSelectFlight);
  const onClearTapRef = useRef(onClearTap);
  const onPickRef = useRef(onPickObserver);
  const pickingRef = useRef(pickingObserver);
  onSelectRef.current = onSelectFlight;
  onClearTapRef.current = onClearTap;
  onPickRef.current = onPickObserver;
  pickingRef.current = pickingObserver;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      worldCopyJump: true,
      zoomControl: true,
    }).setView([observer.lat, observer.lon], window.innerWidth < 600 ? 6 : 7);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    nightLayerRef.current = L.layerGroup().addTo(map);
    zoneLayerRef.current = L.layerGroup().addTo(map);
    airportLayerRef.current = L.layerGroup().addTo(map);
    observerLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickingRef.current) {
        onPickRef.current(e.latlng.lat, e.latlng.lng);
      } else {
        onClearTapRef.current();
      }
    });

    mapRef.current = map;

    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || hidden) return;
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 180);
    return () => clearTimeout(timer);
  }, [hidden, projectorMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || galiciaSignal === 0) return;
    map.setView([42.85, -8.1], 7, { animate: true });
  }, [galiciaSignal]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || observerZoomSignal === 0) return;
    map.setView([observer.lat, observer.lon], 7, { animate: true });
  }, [observerZoomSignal, observer.lat, observer.lon]);

  // Observer marker
  useEffect(() => {
    const layer = observerLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    L.circleMarker([observer.lat, observer.lon], {
      radius: 6,
      color: '#d22',
      fillColor: '#ff3b3b',
      fillOpacity: 1,
      weight: 2,
    })
      .addTo(layer)
      .bindTooltip(`${observer.name}${observer.code ? ` (${observer.code})` : ''}`);
  }, [observer]);

  // Galician airports with active runway tooltips
  useEffect(() => {
    const layer = airportLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    for (const ap of galicianAirports) {
      L.circleMarker([ap.lat, ap.lon], {
        radius: 4,
        color: theme === 'dark' ? '#38bdf8' : '#0067b1',
        fillColor: '#ffffff',
        fillOpacity: 0.9,
        weight: 1.5,
      })
        .addTo(layer)
        .bindTooltip(`${ap.iata} · RWY ${ap.activeRunway}`);
    }
  }, [galicianAirports, theme]);

  // Target airspace boundary
  useEffect(() => {
    const layer = zoneLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (zone === 'coruna') {
      L.circle([observer.lat, observer.lon], {
        radius: 140000,
        color: theme === 'dark' ? '#ffcf4d' : '#0067b1',
        weight: 1.5,
        dashArray: '6 6',
        fillColor: theme === 'dark' ? '#ffcf4d' : '#0067b1',
        fillOpacity: 0.04,
        interactive: false,
      }).addTo(layer);
    } else {
      L.rectangle(
        [
          [GALICIA_BOUNDS.minLat, GALICIA_BOUNDS.minLon],
          [GALICIA_BOUNDS.maxLat, GALICIA_BOUNDS.maxLon],
        ],
        {
          color: theme === 'dark' ? '#ffcf4d' : '#2e7d32',
          weight: 1.5,
          dashArray: '6 6',
          fillColor: theme === 'dark' ? '#ffcf4d' : '#2e7d32',
          fillOpacity: 0.05,
          interactive: false,
        }
      ).addTo(layer);
    }
  }, [zone, theme, observer]);

  // Solar day/night terminator
  useEffect(() => {
    const layer = nightLayerRef.current;
    if (!layer) return;
    const updateNight = () => {
      layer.clearLayers();
      if (!showDayNight) return;
      const { pts, poleLat } = computeDayNightTerminator(new Date());
      L.polygon([...pts, [poleLat, 540], [poleLat, -540]], {
        stroke: true,
        color: '#ff8c42',
        weight: 2,
        fillColor: '#000000',
        fillOpacity: 0.3,
        interactive: false,
      }).addTo(layer);
    };
    updateNight();
    const id = setInterval(updateNight, 60000);
    return () => clearInterval(id);
  }, [showDayNight]);

  // Aircraft markers, historical trails, and projected routes
  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;

    const activeHexes = new Set(positions.map((p) => p.flight.hex));

    for (const [hex, marker] of markersRef.current.entries()) {
      if (!activeHexes.has(hex)) {
        marker.remove();
        markersRef.current.delete(hex);
        tooltipModeRef.current.delete(hex);
      }
    }

    routeLayer.clearLayers();

    for (const pos of positions) {
      const f = pos.flight;
      const isSelected = f.hex === selectedHex;
      const icon = createPlaneSvgIcon(pos.trackDeg, isSelected, theme);
      const label = f.flightIata ? `${f.callsign} (${f.flightIata})` : f.callsign;
      const routeSuffix =
        f.origin && f.destination ? ` · ${f.origin.iata}→${f.destination.iata}` : '';
      const tooltipText = `${label}${routeSuffix}`;
      const isPermanent = hideLabels ? tappedHex === f.hex : showAll || isSelected;

      let marker = markersRef.current.get(f.hex);
      if (!marker) {
        marker = L.marker([pos.lat, pos.lon], {
          icon,
          zIndexOffset: isSelected ? 900 : 100,
        }).addTo(map);
        marker.on('click', (ev: L.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(ev);
          onSelectRef.current(f.hex);
        });
        markersRef.current.set(f.hex, marker);
      } else {
        marker.setLatLng([pos.lat, pos.lon]);
        marker.setIcon(icon);
        marker.setZIndexOffset(isSelected ? 900 : 100);
      }

      const prevPermanent = tooltipModeRef.current.get(f.hex);
      if (prevPermanent !== isPermanent) {
        marker.closeTooltip();
        marker.unbindTooltip();
        marker.bindTooltip(tooltipText, {
          permanent: isPermanent,
          direction: 'right',
          offset: [10, 0],
        });
        if (isPermanent) {
          marker.openTooltip();
        }
        tooltipModeRef.current.set(f.hex, isPermanent);
      } else {
        marker.setTooltipContent(tooltipText);
      }

      if (isSelected || showAll) {
        const strong = isSelected;
        const routeColor = strong
          ? theme === 'dark'
            ? '#ffcf4d'
            : '#0067b1'
          : theme === 'dark'
            ? '#7fb4e6'
            : '#3b82f6';

        // Recorded real-time historical trail ("estela histórica") for selected plane
        if (strong && f.history && f.history.length >= 2) {
          const trailPts: Array<[number, number]> = f.history.map((h) => [h.lat, h.lon]);
          trailPts.push([pos.lat, pos.lon]);
          L.polyline(trailPts, {
            color: theme === 'dark' ? '#38bdf8' : '#00796b',
            weight: 3,
            opacity: 0.95,
          }).addTo(routeLayer);
        }

        if (f.origin && f.destination && strong) {
          const pastPts = greatCircleArc(f.origin.lat, f.origin.lon, pos.lat, pos.lon, 24);
          L.polyline(pastPts, {
            color: routeColor,
            weight: 1.8,
            opacity: 0.55,
          }).addTo(routeLayer);

          const remPts = greatCircleArc(
            pos.lat,
            pos.lon,
            f.destination.lat,
            f.destination.lon,
            24
          );
          L.polyline(remPts, {
            color: routeColor,
            weight: 2.2,
            opacity: 0.75,
            dashArray: '6 6',
          }).addTo(routeLayer);

          L.circleMarker([f.origin.lat, f.origin.lon], {
            radius: 4.5,
            color: routeColor,
            fillColor: '#ffffff',
            fillOpacity: 1,
            weight: 2,
          })
            .addTo(routeLayer)
            .bindTooltip(`${f.origin.iata} · ${f.origin.city}`);

          L.circleMarker([f.destination.lat, f.destination.lon], {
            radius: 4.5,
            color: '#ef4444',
            fillColor: '#ffffff',
            fillOpacity: 1,
            weight: 2,
          })
            .addTo(routeLayer)
            .bindTooltip(`${f.destination.iata} · ${f.destination.city}`);
        } else {
          const forwardDistKm = (f.speedKmh / 60) * (strong ? 35 : 18);
          const ahead = destinationPoint(pos.lat, pos.lon, pos.trackDeg, forwardDistKm);
          L.polyline(
            [
              [pos.lat, pos.lon],
              [ahead.lat, ahead.lon],
            ],
            {
              color: routeColor,
              weight: strong ? 2.5 : 1.2,
              opacity: strong ? 0.9 : 0.45,
              dashArray: '5 6',
            }
          ).addTo(routeLayer);
        }
      }

      if (isSelected && follow) {
        map.panTo([pos.lat, pos.lon], { animate: true, duration: 0.6 });
      }
    }
  }, [positions, selectedHex, tappedHex, showAll, hideLabels, theme, follow]);

  return (
    <div
      ref={containerRef}
      hidden={hidden}
      className={`${pickingObserver ? 'cursor-crosshair ' : ''}${
        projectorMode
          ? 'w-full h-screen rounded-none z-0'
          : 'w-full h-[48vh] sm:h-[54vh] min-h-[320px] rounded-xl overflow-hidden border border-[var(--border-hairline)] z-0'
      }`}
    />
  );
}
