import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, RefreshCw, Search } from 'lucide-react';
import AircraftPhoto from './components/AircraftPhoto';
import FlightGlobe3D from './components/FlightGlobe3D';
import FlightMap2D, { type FlightDisplayPos } from './components/FlightMap2D';
import GalicianAirportsPanel from './components/GalicianAirportsPanel';
import VerticalProfileChart from './components/VerticalProfileChart';
import { getAircraftProfile } from './data/aircraftInfo';
import { getUiText, localeForLang, tr } from './data/i18n';
import {
  DEFAULT_OBSERVER,
  OBSERVER_PRESETS,
  findPresetByCodeOrName,
} from './data/observers';
import type {
  AirportFilterCode,
  AirportRunwayStatus,
  CorridorMode,
  FlightListPass,
  LangCode,
  LiveFlight,
  ObserverLocation,
  PassPrediction,
  TelemetrySample,
  ZoneMode,
} from './types/flight';
import {
  classifyAirportMovement,
  compassPoint,
  computeObserverSun,
  extrapolateFlightPosition,
  formatCountdown,
  isDarkAtObserver,
  lookAnglesFromObserver,
  predictPass,
} from './utils/flightMath';
import {
  fetchStaticAirportsFallback,
  fetchStaticFlightsFallback,
  fetchStaticRouteFallback,
} from './utils/staticFallback';

function getInitialLang(): LangCode {
  const param = new URLSearchParams(window.location.search).get('lang');
  let stored: string | null = null;
  try {
    stored = localStorage.getItem('idioma');
  } catch {
    // ignore storage restriction
  }
  const val = Number(param ?? stored ?? 0);
  return val === 1 || val === 2 ? val : 0;
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('tema');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

function getInitialObserver(): ObserverLocation {
  try {
    const raw = localStorage.getItem('observador');
    if (raw) {
      const parsed = JSON.parse(raw) as ObserverLocation;
      if (
        typeof parsed?.lat === 'number' &&
        typeof parsed?.lon === 'number' &&
        typeof parsed?.name === 'string'
      ) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_OBSERVER;
}

export default function App() {
  const [lang, setLang] = useState<LangCode>(getInitialLang);
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [observer, setObserver] = useState<ObserverLocation>(getInitialObserver);
  const [showClassroom, setShowClassroom] = useState(false);
  const [pickingObserver, setPickingObserver] = useState(false);
  const [customPlaceInput, setCustomPlaceInput] = useState('');
  const [presetQuery, setPresetQuery] = useState('');
  const [observerZoomSignal, setObserverZoomSignal] = useState(0);

  const [corridor, setCorridor] = useState<CorridorMode>('galicia');
  const [airportFilter, setAirportFilter] = useState<AirportFilterCode>('ALL');
  const [zone, setZone] = useState<ZoneMode>('coruna');
  const [showAll, setShowAll] = useState(true);
  const [hideLabels, setHideLabels] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sinEtiquetas') === '1';
    } catch {
      return false;
    }
  });
  const [tappedHex, setTappedHex] = useState<string | null>(null);
  const [showDayNight, setShowDayNight] = useState(true);
  const [follow, setFollow] = useState(false);
  const [view3D, setView3D] = useState(false);
  const [projectorMode, setProjectorMode] = useState(false);
  const [showChallenges, setShowChallenges] = useState(false);
  const [challengeResult, setChallengeResult] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [galiciaSignal, setGaliciaSignal] = useState(0);

  const [flights, setFlights] = useState<LiveFlight[]>([]);
  const [galicianAirports, setGalicianAirports] = useState<AirportRunwayStatus[]>([]);
  const [lastFetchMs, setLastFetchMs] = useState<number>(Date.now());
  const [dataSource, setDataSource] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedHex, setSelectedHex] = useState<string | null>(null);
  const [userPinnedHex, setUserPinnedHex] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const helpDialogRef = useRef<HTMLDialogElement | null>(null);
  const routeLookedUpRef = useRef<Set<string>>(new Set());
  const clientHistoryRef = useRef<Map<string, TelemetrySample[]>>(new Map());
  const flightsRef = useRef<LiveFlight[]>([]);
  flightsRef.current = flights;

  const ui = useMemo(() => getUiText(lang, observer.name), [lang, observer.name]);
  const locale = localeForLang(lang);

  useEffect(() => {
    document.documentElement.lang = lang === 1 ? 'gl' : lang === 2 ? 'en' : 'es';
    document.title = ui.title;
  }, [lang, ui.title]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('tema', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('observador', JSON.stringify(observer));
    } catch {
      // ignore
    }
  }, [observer]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setProjectorMode(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const isStaticPages =
    typeof window !== 'undefined' && window.location.hostname.endsWith('github.io');

  // Fetch Galician airports live METAR wind & active runways (with Open-Meteo fallback on static hosting)
  const fetchAirports = useCallback(async () => {
    if (!isStaticPages) {
      try {
        const res = await fetch('/api/airports/galicia');
        if (res.ok) {
          const data = (await res.json()) as { airports?: AirportRunwayStatus[] };
          if (Array.isArray(data.airports)) {
            setGalicianAirports(data.airports);
            return;
          }
        }
      } catch {
        // fall through to static CORS fallback
      }
    }
    try {
      const fallback = await fetchStaticAirportsFallback();
      setGalicianAirports(fallback);
    } catch {
      // ignore transient weather errors
    }
  }, [isStaticPages]);

  useEffect(() => {
    fetchAirports();
    const id = setInterval(fetchAirports, 180000);
    return () => clearInterval(id);
  }, [fetchAirports]);

  // Fetch live commercial flights from Express proxy (or OpenSky direct fallback on GitHub Pages)
  const fetchFlights = useCallback(
    async (targetCorridor: CorridorMode) => {
      let data: { timestamp: number; source: string; flights: LiveFlight[] } | null = null;
      if (!isStaticPages) {
        try {
          const res = await fetch(`/api/flights?corridor=${encodeURIComponent(targetCorridor)}`);
          if (res.ok) {
            data = (await res.json()) as {
              timestamp: number;
              source: string;
              flights: LiveFlight[];
            };
          }
        } catch {
          // fall through to static fallback
        }
      }

      if (!data) {
        try {
          data = await fetchStaticFlightsFallback(targetCorridor);
        } catch {
          setLoading(false);
          setLoadError((prev) => (flightsRef.current.length === 0 ? true : prev));
          return;
        }
      }

      const prevRouteMap = new Map<string, Pick<LiveFlight, 'airline' | 'flightIata' | 'origin' | 'destination'>>();
      for (const prevF of flightsRef.current) {
        if (prevF.origin || prevF.destination || prevF.airline) {
          prevRouteMap.set(prevF.callsign, {
            airline: prevF.airline,
            flightIata: prevF.flightIata,
            origin: prevF.origin,
            destination: prevF.destination,
          });
        }
      }

      const mergedFlights = (data.flights || []).map((f) => {
        const prevHist = clientHistoryRef.current.get(f.hex) || [];
        const serverHist = Array.isArray(f.history) ? f.history : [];
        const combined = new Map<number, TelemetrySample>();
        for (const s of prevHist) combined.set(s.t, s);
        for (const s of serverHist) combined.set(s.t, s);
        const merged = Array.from(combined.values())
          .sort((a, b) => a.t - b.t)
          .slice(-140);
        clientHistoryRef.current.set(f.hex, merged);
        const prevRoute = prevRouteMap.get(f.callsign);
        return {
          ...f,
          airline: f.airline ?? prevRoute?.airline ?? null,
          flightIata: f.flightIata ?? prevRoute?.flightIata ?? null,
          origin: f.origin ?? prevRoute?.origin ?? null,
          destination: f.destination ?? prevRoute?.destination ?? null,
          history: merged,
        };
      });

      setFlights(mergedFlights);
      setLastFetchMs(Date.now());
      setDataSource(data.source || 'ADS-B');
      setLoadError(false);
      setLoading(false);
    },
    [isStaticPages]
  );

  useEffect(() => {
    setLoading(true);
    fetchFlights(corridor);
    const id = setInterval(() => fetchFlights(corridor), 15000);
    return () => clearInterval(id);
  }, [corridor, fetchFlights]);

  // Filter by airport (LCG/SCQ/VGO) and search text
  const filteredFlights = useMemo(() => {
    const q = searchQuery.trim().toUpperCase();
    return flights.filter((f) => {
      if (airportFilter !== 'ALL' && !classifyAirportMovement(f, airportFilter)) {
        return false;
      }
      if (!q) return true;
      const fields = [
        f.callsign,
        f.flightIata,
        f.airline,
        f.typeCode,
        f.registration,
        f.origin?.iata,
        f.origin?.city,
        f.destination?.iata,
        f.destination?.city,
      ]
        .filter(Boolean)
        .join(' ')
        .toUpperCase();
      return fields.includes(q);
    });
  }, [flights, airportFilter, searchQuery]);

  // Live 1 Hz dead-reckoned positions
  const displayPositions = useMemo<FlightDisplayPos[]>(() => {
    const elapsedSec = Math.max(0, (nowMs - lastFetchMs) / 1000);
    return filteredFlights.map((flight) => {
      const ext = extrapolateFlightPosition(flight, elapsedSec);
      return {
        flight,
        lat: ext.lat,
        lon: ext.lon,
        altMeters: ext.altMeters,
        trackDeg: ext.trackDeg,
      };
    });
  }, [filteredFlights, nowMs, lastFetchMs]);

  // Compute pass predictions relative to active observer location
  const predictionsByHex = useMemo(() => {
    const map = new Map<string, PassPrediction>();
    for (const pos of displayPositions) {
      const pred = predictPass(
        pos.flight,
        zone,
        lang,
        nowMs,
        {
          lat: pos.lat,
          lon: pos.lon,
          altMeters: pos.altMeters,
        },
        observer
      );
      if (pred) {
        map.set(pos.flight.hex, pred);
      }
    }
    return map;
  }, [displayPositions, zone, lang, nowMs, observer]);

  useEffect(() => {
    if (displayPositions.length === 0) {
      setSelectedHex(null);
      return;
    }
    const stillExists = selectedHex && displayPositions.some((p) => p.flight.hex === selectedHex);
    if (stillExists && userPinnedHex) return;

    if (!stillExists) {
      let bestHex = displayPositions[0].flight.hex;
      let bestIni = Infinity;
      for (const pos of displayPositions) {
        const pred = predictionsByHex.get(pos.flight.hex);
        if (pred && pred.ini < bestIni) {
          bestIni = pred.ini;
          bestHex = pos.flight.hex;
        }
      }
      setSelectedHex(bestHex);
      setUserPinnedHex(false);
    }
  }, [displayPositions, selectedHex, userPinnedHex, predictionsByHex]);

  const activePos = useMemo(() => {
    return (
      displayPositions.find((p) => p.flight.hex === selectedHex) ||
      displayPositions[0] ||
      null
    );
  }, [displayPositions, selectedHex]);

  // Fetch route info on-demand if selected flight has no route metadata yet
  useEffect(() => {
    if (!activePos) return;
    const f = activePos.flight;
    if (f.origin || f.destination || routeLookedUpRef.current.has(f.callsign)) return;
    routeLookedUpRef.current.add(f.callsign);

    (async () => {
      let routeData: {
        airline?: string | null;
        flightIata?: string | null;
        origin?: LiveFlight['origin'];
        destination?: LiveFlight['destination'];
      } | null = null;
      if (!isStaticPages) {
        try {
          const r = await fetch(`/api/route/${encodeURIComponent(f.callsign)}`);
          if (r.ok) routeData = await r.json();
        } catch {
          // fall through
        }
      }
      if (!routeData) {
        try {
          routeData = await fetchStaticRouteFallback(f.callsign);
        } catch {
          // ignore
        }
      }
      if (!routeData || (!routeData.origin && !routeData.destination && !routeData.airline)) {
        return;
      }
      setFlights((prev) =>
        prev.map((item) =>
          item.callsign === f.callsign
            ? {
                ...item,
                airline: routeData?.airline ?? item.airline,
                flightIata: routeData?.flightIata ?? item.flightIata,
                origin: routeData?.origin ?? item.origin,
                destination: routeData?.destination ?? item.destination,
              }
            : item
        )
      );
    })();
  }, [activePos, isStaticPages]);

  const countdownTarget = useMemo(() => {
    if (!activePos) return null;
    const selectedPred = predictionsByHex.get(activePos.flight.hex) || null;
    if (!showAll || selectedPred) {
      return { pos: activePos, pred: selectedPred };
    }
    let bestPos = activePos;
    let bestPred: PassPrediction | null = null;
    for (const pos of displayPositions) {
      const pred = predictionsByHex.get(pos.flight.hex);
      if (pred && (!bestPred || pred.ini < bestPred.ini)) {
        bestPred = pred;
        bestPos = pos;
      }
    }
    return { pos: bestPos, pred: bestPred };
  }, [activePos, showAll, displayPositions, predictionsByHex]);

  const upcomingNearbyPasses = useMemo<FlightListPass[]>(() => {
    const list: FlightListPass[] = [];
    for (const pos of displayPositions) {
      const pred = predictPass(
        pos.flight,
        'coruna',
        lang,
        nowMs,
        {
          lat: pos.lat,
          lon: pos.lon,
          altMeters: pos.altMeters,
        },
        observer
      );
      if (pred && pred.maxElevDeg >= 5) {
        list.push({ flight: pos.flight, prediction: pred });
      }
    }
    list.sort((a, b) => a.prediction.ini - b.prediction.ini);
    return list.slice(0, 6);
  }, [displayPositions, lang, nowMs, observer]);

  const sunSummary = useMemo(
    () => computeObserverSun(new Date(nowMs), locale, lang, observer),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [Math.floor(nowMs / 60000), locale, lang, observer]
  );

  const observerDark = useMemo(
    () => isDarkAtObserver(new Date(nowMs), observer),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [Math.floor(nowMs / 60000), observer]
  );

  const handleSelectFlight = (hex: string, fromMap = false) => {
    setSelectedHex(hex);
    setUserPinnedHex(true);
    setChallengeResult('');
    if (fromMap) {
      setTappedHex((prev) => (hideLabels && prev === hex ? null : hex));
    }
  };

  const handleToggleHideLabels = (next: boolean) => {
    setHideLabels(next);
    setTappedHex(null);
    try {
      localStorage.setItem('sinEtiquetas', next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const handleLanguageChange = (nextLang: LangCode) => {
    setLang(nextLang);
    try {
      localStorage.setItem('idioma', String(nextLang));
    } catch {
      // ignore
    }
    const url = new URL(window.location.href);
    url.searchParams.set('lang', String(nextLang));
    window.history.replaceState({}, '', url.toString());
  };

  const toggleProjector = () => {
    const next = !projectorMode;
    setProjectorMode(next);
    if (next) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleChallenge = (idx: number) => {
    if (!activePos) return;
    const { flight, lat, lon, altMeters } = activePos;
    const passed = [
      lon < -9.2 || (lat > 43.6 && lon < -1.8),
      altMeters > 10000,
      flight.speedKmh > 850,
      Math.abs(flight.vertRateFpm) > 300,
    ][idx];
    setChallengeResult(passed ? ui.challengeSuccess : ui.challengeFail);
  };

  const applyObserverPreset = (loc: ObserverLocation) => {
    setObserver(loc);
    setPickingObserver(false);
    setObserverZoomSignal((n) => n + 1);
  };

  const handleApplyPresetInput = (e: React.FormEvent) => {
    e.preventDefault();
    const match = findPresetByCodeOrName(presetQuery);
    if (match) {
      const label = customPlaceInput.trim() || match.name;
      applyObserverPreset({ ...match, name: label });
      setPresetQuery('');
    }
  };

  const handlePickObserverOnMap = (lat: number, lon: number) => {
    const name =
      customPlaceInput.trim() ||
      `${tr(lang, 'Aula', 'Aula', 'School')} (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`;
    setObserver({
      name,
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4)),
    });
    setPickingObserver(false);
  };

  const activeFlight = activePos?.flight ?? null;
  const activeLook = activePos
    ? lookAnglesFromObserver(activePos.lat, activePos.lon, activePos.altMeters, observer)
    : null;
  const activeProfile = getAircraftProfile(activeFlight?.typeCode ?? null, lang);
  const flightLevel = activePos ? Math.round(activePos.altMeters / 0.3048 / 100) : 0;

  const verticalPhase = !activeFlight
    ? ''
    : activeFlight.vertRateFpm > 300
      ? `${ui.phaseClimb} (+${Math.round(activeFlight.vertRateFpm)} ft/min)`
      : activeFlight.vertRateFpm < -300
        ? `${ui.phaseDescent} (${Math.round(activeFlight.vertRateFpm)} ft/min)`
        : ui.phaseCruise;

  const cdFlight = countdownTarget?.pos.flight ?? null;
  const cdPred = countdownTarget?.pred ?? null;
  const cdLook = countdownTarget
    ? lookAnglesFromObserver(
        countdownTarget.pos.lat,
        countdownTarget.pos.lon,
        countdownTarget.pos.altMeters,
        observer
      )
    : null;
  const isUrgentRed = cdPred ? cdPred.ini - nowMs <= 300000 : false;
  const countdownDisplay = cdPred
    ? formatCountdown((cdPred.inZoneNow ? cdPred.fin : cdPred.ini) - nowMs)
    : '--:--:--';

  const cdName = cdFlight
    ? cdFlight.flightIata
      ? `${cdFlight.callsign} (${cdFlight.flightIata})`
      : cdFlight.callsign
    : '';

  return (
    <div className={projectorMode ? 'proy-mode min-h-screen' : 'min-h-screen'}>
      <main className={projectorMode ? 'w-full' : 'max-w-[960px] mx-auto px-3 sm:px-4 py-4 pb-10'}>
        {/* Header & Primary Toolbar */}
        {!projectorMode && (
          <header className="mb-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
              <div>
                <h1 className="text-2xl sm:text-[1.85rem] font-extrabold tracking-tight text-balance">
                  {ui.title}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                  {ui.subtitle} · {observer.name}
                </p>
              </div>
              <div className="text-xs font-mono-tabular text-[var(--text-muted)]">
                {flights.length > 0
                  ? `${filteredFlights.length}/${flights.length} ${tr(
                      lang,
                      'vuelos',
                      'voos',
                      'flights'
                    )}`
                  : ''}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                className="min-h-[42px] px-3.5 py-2 rounded-lg font-semibold text-sm text-white bg-[#8a5a00] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                {theme === 'dark' ? ui.lightMode : ui.darkMode}
              </button>

              <button
                type="button"
                onClick={() => helpDialogRef.current?.showModal()}
                aria-label={ui.helpTitle}
                className="min-h-[42px] min-w-[44px] px-3 py-2 rounded-lg font-bold text-sm text-white bg-[#b4236b] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                ?
              </button>

              <div
                role="group"
                aria-label="Idioma"
                className="inline-flex rounded-lg border-2 border-[var(--border-hairline)] overflow-hidden shrink-0"
              >
                {(['ES', 'GL', 'EN'] as const).map((code, idx) => {
                  const active = lang === idx;
                  return (
                    <button
                      key={code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleLanguageChange(idx as LangCode)}
                      className={`min-h-[38px] min-w-[42px] px-2.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#1565c0] text-white'
                          : 'bg-[var(--bg-panel)] text-[var(--text-main)] hover:opacity-80'
                      }`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                title={ui.dayNight}
                aria-label={ui.dayNight}
                aria-pressed={showDayNight}
                onClick={() => setShowDayNight((v) => !v)}
                className={`min-h-[42px] min-w-[44px] px-3 py-2 rounded-lg text-lg text-white bg-[#33415c] transition-opacity cursor-pointer shrink-0 ${
                  showDayNight ? 'opacity-100' : 'opacity-45'
                }`}
              >
                🌓
              </button>

              <button
                type="button"
                aria-pressed={showChallenges}
                onClick={() => setShowChallenges((v) => !v)}
                className="min-h-[42px] px-3.5 py-2 rounded-lg font-semibold text-sm text-white bg-[#c2410c] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showChallenges ? ui.exitChallenge : ui.challengeMode}
              </button>

              <button
                type="button"
                aria-pressed={showClassroom}
                onClick={() => {
                  setShowClassroom((v) => !v);
                  setPickingObserver(false);
                }}
                className={`min-h-[42px] px-3 py-2 rounded-lg font-semibold text-sm text-white transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  showClassroom ? 'bg-[#00796b]' : 'bg-[#0f766e] hover:opacity-90'
                }`}
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>{ui.classroomMode}</span>
              </button>

              <button
                type="button"
                onClick={() => fetchFlights(corridor)}
                title={ui.refreshNow}
                aria-label={ui.refreshNow}
                className="min-h-[42px] px-3 py-2 rounded-lg font-semibold text-sm text-white bg-[#1565c0] hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">{ui.refreshNow}</span>
              </button>

              <label className="inline-flex items-center gap-2 min-h-[42px] px-1 text-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showAll}
                  onChange={(e) => setShowAll(e.target.checked)}
                  className="w-4 h-4 accent-[#1565c0]"
                />
                <span>{ui.showAll}</span>
              </label>

              <label className="inline-flex items-center gap-2 min-h-[42px] px-1 text-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hideLabels}
                  onChange={(e) => handleToggleHideLabels(e.target.checked)}
                  className="w-4 h-4 accent-[#1565c0]"
                />
                <span>{ui.hideLabels}</span>
              </label>
            </div>

            {/* Classroom / Observer Picker Panel (#3) */}
            {showClassroom && (
              <section className="mt-2.5 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="font-bold text-sm">{ui.observerPanelTitle}</div>
                  <div className="text-xs font-mono-tabular text-[var(--text-muted)]">
                    {observer.name} · {observer.lat.toFixed(3)}°, {observer.lon.toFixed(3)}°
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {OBSERVER_PRESETS.map((preset) => {
                    const isCurrent =
                      Math.abs(observer.lat - preset.lat) < 0.01 &&
                      Math.abs(observer.lon - preset.lon) < 0.01;
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => applyObserverPreset(preset)}
                        className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isCurrent
                            ? 'bg-[#1565c0] text-white'
                            : 'bg-[var(--bg-canvas)] text-[var(--text-main)] border border-[var(--border-hairline)] hover:opacity-85'
                        }`}
                      >
                        {preset.name}
                        {preset.code ? ` (${preset.code})` : ''}
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleApplyPresetInput}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={customPlaceInput}
                    onChange={(e) => setCustomPlaceInput(e.target.value)}
                    placeholder={ui.customPlaceName}
                    aria-label={ui.customPlaceName}
                    className="sm:col-span-4 min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-main)] text-sm"
                  />
                  <input
                    type="text"
                    value={presetQuery}
                    onChange={(e) => setPresetQuery(e.target.value)}
                    placeholder={ui.presetOrCodePlaceholder}
                    aria-label={ui.presetOrCodePlaceholder}
                    className="sm:col-span-4 min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-main)] text-sm"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#1565c0] hover:opacity-90 cursor-pointer"
                  >
                    {ui.applyObserver}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setView3D(false);
                      setPickingObserver((v) => !v);
                    }}
                    aria-pressed={pickingObserver}
                    className={`sm:col-span-2 min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer whitespace-nowrap ${
                      pickingObserver ? 'bg-[#d97706]' : 'bg-[#00796b] hover:opacity-90'
                    }`}
                  >
                    {ui.pickOnMap}
                  </button>
                </form>

                {pickingObserver && (
                  <div className="mt-2 text-xs font-semibold text-[var(--accent-main)]">
                    {ui.pickingOnMapHint}
                  </div>
                )}
              </section>
            )}
          </header>
        )}

        {/* Map 2D / Globe 3D Viewport */}
        <div className="relative">
          <FlightMap2D
            positions={displayPositions}
            selectedHex={activeFlight?.hex ?? null}
            tappedHex={tappedHex}
            showAll={showAll}
            hideLabels={hideLabels}
            showDayNight={showDayNight}
            zone={zone}
            follow={follow}
            theme={theme}
            galiciaSignal={galiciaSignal}
            projectorMode={projectorMode}
            hidden={view3D}
            observer={observer}
            observerZoomSignal={observerZoomSignal}
            pickingObserver={pickingObserver}
            galicianAirports={galicianAirports}
            onSelectFlight={(hex) => handleSelectFlight(hex, true)}
            onClearTap={() => setTappedHex(null)}
            onPickObserver={handlePickObserverOnMap}
          />
          <FlightGlobe3D
            positions={displayPositions}
            selectedHex={activeFlight?.hex ?? null}
            tappedHex={tappedHex}
            showAll={showAll}
            hideLabels={hideLabels}
            showDayNight={showDayNight}
            follow={follow}
            galiciaSignal={galiciaSignal}
            projectorMode={projectorMode}
            hidden={!view3D}
            observer={observer}
            fallbackMessage={tr(
              lang,
              'Este equipo no puede mostrar el globo 3D.',
              'Este equipo non pode amosar o globo 3D.',
              'This device cannot render the 3D globe.'
            )}
            onSelectFlight={(hex) => handleSelectFlight(hex, true)}
            onClearTap={() => setTappedHex(null)}
          />
        </div>

        {/* Selectors & Search */}
        {!projectorMode && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 mt-2.5">
            <div className="sm:col-span-5 relative">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={ui.searchPlaceholder}
                aria-label={ui.searchPlaceholder}
                className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--text-main)] text-sm"
              />
            </div>

            <div className="sm:col-span-4">
              <select
                aria-label={tr(lang, 'Vuelo comercial', 'Voo comercial', 'Commercial flight')}
                value={activeFlight?.hex || ''}
                onChange={(e) => handleSelectFlight(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--text-main)] text-sm font-medium"
              >
                {filteredFlights.length === 0 ? (
                  <option value="">
                    {loading
                      ? ui.loadingFlights
                      : tr(
                          lang,
                          'Sin vuelos coincidentes',
                          'Sen voos coincidentes',
                          'No matching flights'
                        )}
                  </option>
                ) : (
                  filteredFlights.map((f) => {
                    const routeStr =
                      f.origin && f.destination ? ` · ${f.origin.iata}→${f.destination.iata}` : '';
                    const modelStr = f.typeCode ? ` · ${f.typeCode}` : '';
                    const mv =
                      airportFilter !== 'ALL' ? classifyAirportMovement(f, airportFilter) : null;
                    const mvTag =
                      mv === 'arrival'
                        ? ` [${ui.arrivalLabel}]`
                        : mv === 'departure'
                          ? ` [${ui.departureLabel}]`
                          : mv === 'approach'
                            ? ` [${ui.approachLabel}]`
                            : '';
                    return (
                      <option key={f.hex} value={f.hex}>
                        {f.callsign}
                        {modelStr}
                        {routeStr}
                        {mvTag}
                      </option>
                    );
                  })
                )}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label={ui.corridorLabel}
                value={corridor}
                onChange={(e) => {
                  setCorridor(e.target.value as CorridorMode);
                  setUserPinnedHex(false);
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--text-main)] text-sm font-medium"
              >
                <option value="galicia">{ui.corridorGalicia}</option>
                <option value="iberia">{ui.corridorIberia}</option>
                <option value="europe">{ui.corridorEurope}</option>
              </select>
            </div>

            <div className="sm:col-span-12">
              <select
                aria-label={tr(lang, 'Zona de aviso', 'Zona de aviso', 'Alert zone')}
                value={zone}
                onChange={(e) => setZone(e.target.value as ZoneMode)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--text-main)] text-sm font-medium"
              >
                <option value="coruna">{ui.zoneCoruna}</option>
                <option value="galicia">{ui.zoneGalicia}</option>
              </select>
            </div>
          </div>
        )}

        {/* 4-Button Action Bar (#barra) */}
        <div
          className={
            projectorMode
              ? 'fixed top-3 right-3 z-[1000] flex gap-2'
              : 'grid grid-cols-4 gap-1.5 sm:gap-2 mt-2.5'
          }
        >
          {!projectorMode && (
            <button
              type="button"
              onClick={() => setFollow((v) => !v)}
              className="min-h-[44px] px-2 py-2 rounded-lg font-semibold text-xs sm:text-sm text-white bg-[#1565c0] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {follow ? ui.unfollow : ui.follow}
            </button>
          )}

          <button
            type="button"
            onClick={toggleProjector}
            className="min-h-[44px] px-3 py-2 rounded-lg font-semibold text-xs sm:text-sm text-white bg-[#6d3fc4] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
          >
            {projectorMode ? ui.exitProjector : ui.projector}
          </button>

          {!projectorMode && (
            <button
              type="button"
              onClick={() => setView3D((v) => !v)}
              className="min-h-[44px] px-2 py-2 rounded-lg font-semibold text-xs sm:text-sm text-white bg-[#00796b] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {view3D ? ui.flatMap : ui.globe3d}
            </button>
          )}

          {!projectorMode && (
            <button
              type="button"
              onClick={() => {
                setFollow(false);
                setGaliciaSignal((n) => n + 1);
              }}
              className="min-h-[44px] px-2 py-2 rounded-lg font-semibold text-xs sm:text-sm text-white bg-[#2e7d32] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {ui.galicia}
            </button>
          )}
        </div>

        {/* Main Countdown & Pass Advisory (#aviso) */}
        <section
          aria-live="polite"
          className={
            projectorMode
              ? 'fixed bottom-3 left-3 right-3 z-[1000] rounded-xl bg-[var(--bg-panel)]/95 border border-[var(--border-hairline)] p-4 text-center shadow-lg'
              : 'mt-3 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] p-4'
          }
        >
          {loading && flights.length === 0 ? (
            <div className="font-semibold text-base">{ui.loadingFlights}</div>
          ) : loadError && flights.length === 0 ? (
            <div className="font-semibold text-base text-[#d5001c] dark:text-[#ff5a5f]">
              {ui.loadError}
            </div>
          ) : (
            <>
              <div className="text-base sm:text-lg font-semibold">
                {!cdFlight || !cdPred
                  ? ui.noPassPlanned
                  : cdPred.inZoneNow
                    ? ui.flyingNowTitle(cdName)
                    : ui.nextPassTitle(cdName)}
              </div>

              <div
                className={`font-mono-tabular font-extrabold tracking-tight leading-none my-2 ${
                  projectorMode
                    ? 'text-[min(12vw,7.5rem)]'
                    : 'text-[clamp(2.2rem,8vw,3.75rem)]'
                } ${
                  isUrgentRed
                    ? 'text-[#d5001c] dark:text-[#ff5a5f]'
                    : 'text-[var(--accent-main)]'
                }`}
              >
                {countdownDisplay}
              </div>

              {cdFlight && cdPred && cdLook && (
                <div className="space-y-1 text-sm sm:text-base">
                  <div>
                    <span className="font-semibold">{cdFlight.callsign}</span>:{' '}
                    {cdPred.inZoneNow && cdLook.elevationDeg > 0
                      ? ui.lookNow(compassPoint(cdLook.azimuthDeg, lang), cdLook.elevationDeg)
                      : `${tr(
                          lang,
                          `desde ${observer.name}, `,
                          `desde ${observer.name}, `,
                          `from ${observer.name}, `
                        )}${ui.routeSummary(
                          cdPred.entryCompass,
                          Math.max(1, cdPred.maxElevDeg),
                          cdPred.exitCompass
                        )}.`}
                  </div>
                  <div className="text-xs sm:text-sm text-[var(--text-muted)]">
                    {cdFlight.airline ? `${cdFlight.airline} · ` : ''}
                    {cdFlight.origin && cdFlight.destination
                      ? `${cdFlight.origin.city} (${cdFlight.origin.iata}) → ${cdFlight.destination.city} (${cdFlight.destination.iata}) · `
                      : ''}
                    {cdPred.visibleContrailOrLights
                      ? observerDark
                        ? ui.visibleNight
                        : ui.visibleDay
                      : ui.farVisibility}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Remaining Panels (hidden in projector mode) */}
        {!projectorMode && (
          <>
            {/* Galician Airports Filter & Active Runway Panel (#1) */}
            {galicianAirports.length > 0 && (
              <GalicianAirportsPanel
                airports={galicianAirports}
                flights={flights}
                activeFilter={airportFilter}
                lang={lang}
                onSelectFilter={(code) => {
                  setAirportFilter(code);
                  setUserPinnedHex(false);
                }}
              />
            )}

            {/* Live Flight Telemetry Strip */}
            {activePos && activeFlight && activeLook && (
              <section className="mt-3 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
                  <div className="text-base font-bold">
                    {activeFlight.callsign}
                    {activeFlight.flightIata ? ` / ${activeFlight.flightIata}` : ''}
                    {activeFlight.airline ? ` · ${activeFlight.airline}` : ''}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {activeProfile.modelName}
                    {activeFlight.registration ? ` · ${activeFlight.registration}` : ''}
                    {activeFlight.squawk ? ` · Squawk ${activeFlight.squawk}` : ''}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
                  <div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {tr(lang, 'Altitud', 'Altitude', 'Altitude')}
                    </div>
                    <div className="text-lg sm:text-xl font-bold font-mono-tabular">
                      {Math.round(activePos.altMeters).toLocaleString(locale)} m
                    </div>
                    <div className="text-xs font-mono-tabular text-[var(--text-muted)]">
                      FL{String(flightLevel).padStart(3, '0')} ·{' '}
                      {activeFlight.altBaroFt.toLocaleString(locale)} ft
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {tr(lang, 'Velocidad', 'Velocidade', 'Ground speed')}
                    </div>
                    <div className="text-lg sm:text-xl font-bold font-mono-tabular">
                      {activeFlight.speedKmh.toLocaleString(locale)} km/h
                    </div>
                    <div className="text-xs font-mono-tabular text-[var(--text-muted)]">
                      {activeFlight.groundSpeedKt} kt
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {tr(lang, 'Rumbo y fase', 'Rumbo e fase', 'Heading & phase')}
                    </div>
                    <div className="text-lg sm:text-xl font-bold font-mono-tabular">
                      {Math.round(activePos.trackDeg)}°{' '}
                      <span className="text-sm font-sans font-semibold capitalize">
                        {compassPoint(activePos.trackDeg, lang)}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">{verticalPhase}</div>
                  </div>

                  <div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {tr(
                        lang,
                        `Desde ${observer.name}`,
                        `Desde ${observer.name}`,
                        `From ${observer.name}`
                      )}
                    </div>
                    <div className="text-lg sm:text-xl font-bold font-mono-tabular">
                      {Math.round(activeLook.groundDistKm).toLocaleString(locale)} km
                    </div>
                    <div className="text-xs font-mono-tabular text-[var(--text-muted)]">
                      {tr(lang, 'Elevación', 'Elevación', 'Elevation')}{' '}
                      {Math.max(0, activeLook.elevationDeg)}° ·{' '}
                      {compassPoint(activeLook.azimuthDeg, lang)}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Vertical Profile & Historical Trail Chart (#2) */}
            {activePos && activeFlight && (
              <VerticalProfileChart
                callsign={activeFlight.callsign}
                history={activeFlight.history || []}
                currentAltMeters={activePos.altMeters}
                currentSpeedKmh={activeFlight.speedKmh}
                lang={lang}
                theme={theme}
              />
            )}

            {/* Sun Today at Observer */}
            <section className="mt-3 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] px-4 py-3">
              <div className="font-bold text-sm mb-1">{ui.sunTitle}</div>
              <div className="text-sm font-mono-tabular">{sunSummary}</div>
            </section>

            {/* Challenge Mode */}
            {showChallenges && (
              <section className="mt-3 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] p-4">
                <div className="font-bold text-sm mb-2.5">{ui.challengesTitle}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ui.challenges.map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => handleChallenge(idx)}
                      className="min-h-[44px] px-3 py-2 rounded-lg font-semibold text-sm text-white bg-[#1565c0] hover:opacity-90 transition-opacity text-left cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {challengeResult && (
                  <div
                    aria-live="polite"
                    className="mt-2.5 text-sm font-semibold text-[var(--accent-main)]"
                  >
                    {challengeResult}
                  </div>
                )}
              </section>
            )}

            {/* Nearby Passes Over Observer */}
            <section className="mt-3 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] p-4">
              <h2 className="font-bold text-sm mb-2">{ui.nearbyTitle}</h2>
              {upcomingNearbyPasses.length === 0 ? (
                <div className="text-sm text-[var(--text-muted)]">
                  {loading ? ui.calculating : ui.noneNearby}
                </div>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {upcomingNearbyPasses.map(({ flight, prediction }) => {
                    const timeStr = new Date(prediction.ini).toLocaleTimeString(locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const routeStr =
                      flight.origin && flight.destination
                        ? ` (${flight.origin.iata}→${flight.destination.iata})`
                        : '';
                    return (
                      <li key={flight.hex}>
                        <button
                          type="button"
                          onClick={() => handleSelectFlight(flight.hex)}
                          className="text-left w-full py-1 px-2 -mx-2 rounded-md hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
                        >
                          <span className="font-mono-tabular font-semibold">{timeStr}</span> ·{' '}
                          <span className="font-semibold">
                            {flight.callsign}
                            {routeStr}
                          </span>
                          :{' '}
                          {ui.routeSummary(
                            prediction.entryCompass,
                            prediction.maxElevDeg,
                            prediction.exitCompass
                          )}
                          .
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Aircraft Educational Dossier & Wikimedia Photo */}
            {activeFlight && (
              <section className="mt-3 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] p-4">
                <h2 className="font-bold text-base mb-1.5">
                  {ui.aircraftSection} · {activeProfile.modelName}
                </h2>
                <div className="text-sm font-medium mb-2 text-[var(--accent-main)]">
                  {activeFlight.origin && activeFlight.destination
                    ? `${activeFlight.origin.city} (${activeFlight.origin.iata}) → ${activeFlight.destination.city} (${activeFlight.destination.iata})`
                    : ui.noRouteInfo}
                </div>
                <div className="space-y-1 text-sm">
                  {activeProfile.facts.map((fact) => (
                    <div key={fact}>{fact}</div>
                  ))}
                </div>
                <AircraftPhoto
                  wikiTitle={activeProfile.wikiTitle}
                  modelName={activeProfile.modelName}
                  lang={lang}
                />
              </section>
            )}

            {/* Footer */}
            <footer className="mt-3 text-xs text-[var(--text-muted)]">
              {tr(
                lang,
                'Datos ADS-B y METAR en tiempo real vía ',
                'Datos ADS-B e METAR en tempo real vía ',
                'Real-time ADS-B and METAR data via '
              )}
              {dataSource || 'adsb.lol + adsbdb.com'} ·{' '}
              {new Date(lastFetchMs).toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
              {tr(
                lang,
                '. Las horas de paso son estimadas según rumbo y velocidad.',
                '. As horas de paso son estimadas segundo rumbo e velocidade.',
                '. Pass times are estimated from live heading and ground speed.'
              )}
            </footer>
          </>
        )}
      </main>

      {/* Help Modal (<dialog>) */}
      <dialog
        ref={helpDialogRef}
        className="max-w-[min(92vw,520px)] m-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--text-main)] p-5 shadow-xl"
      >
        <h2 className="text-lg font-bold mb-3">{ui.helpTitle}</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm mb-4">
          {ui.helpSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => helpDialogRef.current?.close()}
          className="min-h-[44px] px-4 py-2 rounded-lg font-semibold text-sm text-white bg-[#1565c0] hover:opacity-90 transition-opacity cursor-pointer"
        >
          {ui.close}
        </button>
      </dialog>
    </div>
  );
}
