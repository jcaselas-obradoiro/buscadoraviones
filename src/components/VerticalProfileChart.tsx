import { useMemo, useState } from 'react';
import { getUiText, localeForLang } from '../data/i18n';
import type { LangCode, TelemetrySample } from '../types/flight';

interface VerticalProfileChartProps {
  callsign: string;
  history: TelemetrySample[];
  currentAltMeters: number;
  currentSpeedKmh: number;
  lang: LangCode;
  theme: 'light' | 'dark';
}

export default function VerticalProfileChart({
  callsign,
  history,
  currentAltMeters,
  currentSpeedKmh,
  lang,
  theme,
}: VerticalProfileChartProps) {
  const ui = getUiText(lang);
  const locale = localeForLang(lang);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const samples = useMemo(() => {
    const base = history.slice();
    const now = Date.now();
    const last = base[base.length - 1];
    if (!last || now - last.t > 2000) {
      base.push({
        t: now,
        lat: last?.lat ?? 0,
        lon: last?.lon ?? 0,
        altMeters: Math.round(currentAltMeters),
        speedKmh: Math.round(currentSpeedKmh),
      });
    }
    return base;
  }, [history, currentAltMeters, currentSpeedKmh]);

  const width = 720;
  const height = 210;
  const pad = { top: 18, right: 52, bottom: 28, left: 54 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minAlt = 0;
  const maxAlt = Math.max(
    12500,
    Math.ceil(Math.max(...samples.map((s) => s.altMeters), 1000) / 1000) * 1000
  );
  const minSpd = 0;
  const maxSpd = Math.max(
    1000,
    Math.ceil(Math.max(...samples.map((s) => s.speedKmh), 400) / 100) * 100
  );

  const tMin = samples[0]?.t ?? Date.now();
  const tMax = Math.max(tMin + 1000, samples[samples.length - 1]?.t ?? tMin + 1000);

  const xFor = (t: number) =>
    samples.length <= 1 ? pad.left + plotW / 2 : pad.left + ((t - tMin) / (tMax - tMin)) * plotW;
  const yAltFor = (alt: number) =>
    pad.top + plotH - ((alt - minAlt) / (maxAlt - minAlt)) * plotH;
  const ySpdFor = (spd: number) =>
    pad.top + plotH - ((spd - minSpd) / (maxSpd - minSpd)) * plotH;

  const altPath = samples
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(s.t).toFixed(1)} ${yAltFor(s.altMeters).toFixed(1)}`)
    .join(' ');
  const altArea =
    samples.length >= 2
      ? `${altPath} L ${xFor(samples[samples.length - 1].t).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xFor(samples[0].t).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
      : '';
  const spdPath = samples
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(s.t).toFixed(1)} ${ySpdFor(s.speedKmh).toFixed(1)}`)
    .join(' ');

  const altColor = theme === 'dark' ? '#ffcf4d' : '#0067b1';
  const spdColor = theme === 'dark' ? '#38bdf8' : '#00796b';
  const gridColor = theme === 'dark' ? 'rgba(148,163,184,0.18)' : 'rgba(16,35,63,0.1)';
  const labelColor = theme === 'dark' ? '#9eb4cf' : '#4b6280';

  const activeSample =
    hoverIndex !== null && samples[hoverIndex]
      ? samples[hoverIndex]
      : samples[samples.length - 1];

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (samples.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    let bestIdx = 0;
    let bestDist = Infinity;
    samples.forEach((s, idx) => {
      const dist = Math.abs(xFor(s.t) - relX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    setHoverIndex(bestIdx);
  };

  return (
    <section className="mt-3 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <h2 className="font-bold text-sm">
          {ui.verticalProfileTitle} · {callsign}
        </h2>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
          <span style={{ color: altColor }}>━ {ui.altitudeLabel}</span>
          <span style={{ color: spdColor }}>┄ {ui.speedLabel}</span>
        </div>
      </div>

      {activeSample && (
        <div className="mb-2 text-xs font-mono-tabular text-[var(--text-muted)]">
          {new Date(activeSample.t).toLocaleTimeString(locale, {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })}{' '}
          · {activeSample.altMeters.toLocaleString(locale)} m (FL
          {String(Math.round(activeSample.altMeters / 0.3048 / 100)).padStart(3, '0')}) ·{' '}
          {activeSample.speedKmh.toLocaleString(locale)} km/h
        </div>
      )}

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block cursor-crosshair select-none"
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setHoverIndex(null)}
          role="img"
          aria-label={ui.verticalProfileTitle}
        >
          {/* Horizontal gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const y = pad.top + plotH * (1 - f);
            const altVal = Math.round(maxAlt * f);
            const spdVal = Math.round(maxSpd * f);
            return (
              <g key={f}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke={gridColor}
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill={labelColor}
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {altVal}
                </text>
                <text
                  x={width - pad.right + 8}
                  y={y + 3}
                  textAnchor="start"
                  fill={spdColor}
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {spdVal}
                </text>
              </g>
            );
          })}

          {/* Axis titles */}
          <text
            x={pad.left}
            y={11}
            fill={altColor}
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
          >
            m
          </text>
          <text
            x={width - pad.right}
            y={11}
            textAnchor="end"
            fill={spdColor}
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
          >
            km/h
          </text>

          {/* Altitude area & line */}
          {altArea && <path d={altArea} fill={altColor} fillOpacity="0.12" />}
          {samples.length >= 2 && (
            <>
              <path
                d={altPath}
                fill="none"
                stroke={altColor}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d={spdPath}
                fill="none"
                stroke={spdColor}
                strokeWidth="1.8"
                strokeDasharray="5 4"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Crosshair & sample dots */}
          {activeSample && (
            <g>
              <line
                x1={xFor(activeSample.t)}
                y1={pad.top}
                x2={xFor(activeSample.t)}
                y2={pad.top + plotH}
                stroke={labelColor}
                strokeOpacity="0.45"
                strokeDasharray="3 3"
              />
              <circle
                cx={xFor(activeSample.t)}
                cy={yAltFor(activeSample.altMeters)}
                r="4"
                fill={altColor}
              />
              <circle
                cx={xFor(activeSample.t)}
                cy={ySpdFor(activeSample.speedKmh)}
                r="3.5"
                fill={spdColor}
              />
            </g>
          )}

          {/* Start & End time labels */}
          <text
            x={pad.left}
            y={height - 6}
            fill={labelColor}
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
          >
            {new Date(tMin).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
          </text>
          <text
            x={width - pad.right}
            y={height - 6}
            textAnchor="end"
            fill={labelColor}
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
          >
            {new Date(tMax).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
          </text>
        </svg>
      </div>

      {samples.length < 3 && (
        <div className="mt-1.5 text-xs text-[var(--text-muted)]">{ui.accumulatingSamples}</div>
      )}
    </section>
  );
}
