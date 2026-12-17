import { Wind } from 'lucide-react';
import { getUiText, tr } from '../data/i18n';
import type {
  AirportFilterCode,
  AirportRunwayStatus,
  LangCode,
  LiveFlight,
} from '../types/flight';
import { classifyAirportMovement, compassPoint } from '../utils/flightMath';

interface GalicianAirportsPanelProps {
  airports: AirportRunwayStatus[];
  flights: LiveFlight[];
  activeFilter: AirportFilterCode;
  lang: LangCode;
  onSelectFilter: (code: AirportFilterCode) => void;
}

export default function GalicianAirportsPanel({
  airports,
  flights,
  activeFilter,
  lang,
  onSelectFilter,
}: GalicianAirportsPanelProps) {
  const ui = getUiText(lang);

  return (
    <section className="mt-3 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="font-bold text-sm">{ui.galicianAirportsTitle}</h2>
        <button
          type="button"
          onClick={() => onSelectFilter('ALL')}
          aria-pressed={activeFilter === 'ALL'}
          className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeFilter === 'ALL'
              ? 'bg-[#1565c0] text-white'
              : 'bg-[var(--bg-canvas)] text-[var(--text-main)] border border-[var(--border-hairline)] hover:opacity-80'
          }`}
        >
          {ui.airportFilterAll} ({flights.length})
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {airports.map((ap) => {
          const isSelected = activeFilter === ap.iata;
          let arrivals = 0;
          let departures = 0;
          let nearby = 0;
          for (const f of flights) {
            const mv = classifyAirportMovement(f, ap.iata);
            if (mv === 'arrival') arrivals += 1;
            else if (mv === 'departure') departures += 1;
            else if (mv === 'approach') nearby += 1;
          }

          const windText =
            ap.windDirDeg !== null && ap.windSpeedKt !== null
              ? `${ap.windDirDeg}° ${compassPoint(ap.windDirDeg, lang)} · ${ap.windSpeedKt} kt`
              : tr(lang, 'Viento no disponible', 'Vento non dispoñible', 'Wind unavailable');

          return (
            <button
              key={ap.iata}
              type="button"
              onClick={() => onSelectFilter(isSelected ? 'ALL' : ap.iata)}
              aria-pressed={isSelected}
              className={`text-left rounded-lg p-3 border transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[var(--accent-main)] bg-[var(--bg-canvas)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-canvas)]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-sm">
                  {ap.city} ({ap.iata})
                </span>
                <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
                  {ap.icao}
                </span>
              </div>

              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-xs text-[var(--text-muted)]">{ui.activeRunway}</span>
                <span className="font-mono-tabular font-bold text-base text-[var(--accent-main)]">
                  RWY {ap.activeRunway}
                </span>
              </div>

              <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-mono-tabular">
                <Wind className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {windText}
                  {ap.tempC !== null ? ` · ${ap.tempC}°C` : ''}
                  {ap.flightCategory ? ` · ${ap.flightCategory}` : ''}
                </span>
              </div>

              <div className="mt-2 pt-2 border-t border-[var(--border-hairline)] text-xs font-mono-tabular text-[var(--text-main)]">
                {arrivals} {ui.arrivalLabel.toLowerCase()} · {departures}{' '}
                {ui.departureLabel.toLowerCase()}
                {nearby > 0 ? ` · ${nearby} ${ui.approachLabel.toLowerCase()}` : ''}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
