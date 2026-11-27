import { Compass, RotateCcw } from 'lucide-react';
import { PsiScenario, RegionId, SelectedZone } from '../types/airQuality';
import { classifyPsiBand, REGION_ORDER } from '../utils/psiBands';

interface SingaporeMapProps {
  scenario: PsiScenario;
  selectedZone: SelectedZone;
  onSelectZone: (zone: SelectedZone) => void;
  mapMetric: 'psi' | 'pm25';
  onChangeMapMetric: (metric: 'psi' | 'pm25') => void;
}

// Accurate stylized cartographic paths for Singapore Island & offshore islands (920x500 viewBox)
const MAIN_ISLAND_PATH =
  'M 118 320 L 136 276 L 160 232 L 194 202 L 242 178 L 288 148 L 336 122 L 382 106 L 430 98 L 478 106 L 526 126 L 574 148 L 622 162 L 672 168 L 732 176 L 788 192 L 826 226 L 834 268 L 800 302 L 748 318 L 690 330 L 634 342 L 580 358 L 534 382 L 492 396 L 448 394 L 404 384 L 352 372 L 296 364 L 240 356 L 182 350 L 138 338 Z';

const JURONG_ISLAND_PATH =
  'M 218 378 L 278 368 L 324 382 L 330 412 L 284 424 L 228 410 Z';

const SENTOSA_PATH =
  'M 442 406 L 486 402 L 510 416 L 494 432 L 448 426 Z';

const PULAU_UBIN_PATH =
  'M 642 124 L 698 118 L 728 134 L 708 150 L 650 146 Z';

const PULAU_TEKONG_PATH =
  'M 754 128 L 814 118 L 840 144 L 822 174 L 766 170 Z';

const EXPRESSWAY_LINES = [
  // PIE (West to East)
  'M 164 294 Q 340 274 510 278 T 780 264',
  // BKE / CTE (North to Central-South)
  'M 426 118 Q 456 212 496 382',
  // AYE (West to Marina)
  'M 178 332 Q 332 346 492 380',
];

export function SingaporeMap({
  scenario,
  selectedZone,
  onSelectZone,
  mapMetric,
  onChangeMapMetric,
}: SingaporeMapProps) {
  const { wind } = scenario;

  return (
    <div className="flex flex-col border border-slate-200 bg-white rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="font-display text-base font-semibold text-slate-900 whitespace-nowrap">
            Singapore Regional Dispersion Map
          </h2>
          <span className="hidden sm:inline text-xs text-slate-400" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-xs text-slate-500 truncate">
            Click any monitoring sector to inspect sub-indices
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Map overlay metric"
            className="inline-flex items-center rounded-lg bg-slate-100 p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeMapMetric('psi')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                mapMetric === 'psi'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              24-hr PSI
            </button>
            <button
              type="button"
              onClick={() => onChangeMapMetric('pm25')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                mapMetric === 'pm25'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1-hr PM2.5
            </button>
          </div>

          {selectedZone !== 'national' && (
            <button
              type="button"
              onClick={() => onSelectZone('national')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>National</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative bg-slate-50/70">
        <svg
          viewBox="0 0 920 480"
          role="img"
          aria-label="Interactive map of Singapore showing PSI and PM2.5 readings across North, South, East, West, and Central regions"
          className="w-full h-auto block select-none"
        >
          <defs>
            {REGION_ORDER.map((regionId) => {
              const region = scenario.regions[regionId];
              const band = classifyPsiBand(region.current.psi24hr);
              return (
                <radialGradient key={regionId} id={`plume-${regionId}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={band.accentHex} stopOpacity="0.28" />
                  <stop offset="55%" stopColor={band.accentHex} stopOpacity="0.10" />
                  <stop offset="100%" stopColor={band.accentHex} stopOpacity="0" />
                </radialGradient>
              );
            })}
            <clipPath id="singapore-land-clip">
              <path d={MAIN_ISLAND_PATH} />
              <path d={JURONG_ISLAND_PATH} />
              <path d={SENTOSA_PATH} />
              <path d={PULAU_UBIN_PATH} />
              <path d={PULAU_TEKONG_PATH} />
            </clipPath>
          </defs>

          {/* Latitude / Longitude Graticule */}
          <g stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 4">
            <line x1="0" y1="100" x2="920" y2="100" />
            <line x1="0" y1="220" x2="920" y2="220" />
            <line x1="0" y1="340" x2="920" y2="340" />
            <line x1="180" y1="0" x2="180" y2="480" />
            <line x1="460" y1="0" x2="460" y2="480" />
            <line x1="740" y1="0" x2="740" y2="480" />
          </g>

          {/* Graticule Labels */}
          <g className="font-mono text-[10px]" fill="#94A3B8">
            <text x="14" y="94">1.44°N</text>
            <text x="14" y="214">1.35°N</text>
            <text x="14" y="334">1.28°N</text>
            <text x="186" y="468">103.70°E</text>
            <text x="466" y="468">103.82°E</text>
            <text x="746" y="468">103.95°E</text>
          </g>

          {/* Water body annotations */}
          <text
            x="450"
            y="62"
            textAnchor="middle"
            className="font-sans text-[11px] font-medium tracking-widest uppercase"
            fill="#94A3B8"
          >
            Straits of Johor
          </text>
          <text
            x="690"
            y="436"
            textAnchor="middle"
            className="font-sans text-[11px] font-medium tracking-widest uppercase"
            fill="#94A3B8"
          >
            Singapore Strait
          </text>

          {/* Base Landmasses */}
          <g fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" strokeLinejoin="round">
            <path d={MAIN_ISLAND_PATH} />
            <path d={JURONG_ISLAND_PATH} />
            <path d={SENTOSA_PATH} />
            <path d={PULAU_UBIN_PATH} />
            <path d={PULAU_TEKONG_PATH} />
          </g>

          {/* Atmospheric Dispersion Plumes clipped cleanly inside Singapore coastlines */}
          <g clipPath="url(#singapore-land-clip)">
            {REGION_ORDER.map((regionId) => {
              const region = scenario.regions[regionId];
              return (
                <circle
                  key={`plume-${regionId}`}
                  cx={region.coordinates.svgX}
                  cy={region.coordinates.svgY}
                  r={175}
                  fill={`url(#plume-${regionId})`}
                />
              );
            })}

            {/* Subtle Expressways / Corridor Reference */}
            <g fill="none" stroke="#E2E8F0" strokeWidth="1.25">
              {EXPRESSWAY_LINES.map((d, index) => (
                <path key={index} d={d} />
              ))}
            </g>
          </g>

          {/* Re-stroke outer island border for crispness */}
          <g fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeLinejoin="round">
            <path d={MAIN_ISLAND_PATH} />
            <path d={JURONG_ISLAND_PATH} />
            <path d={SENTOSA_PATH} />
            <path d={PULAU_UBIN_PATH} />
            <path d={PULAU_TEKONG_PATH} />
          </g>

          {/* Interactive Regional Station Markers */}
          {REGION_ORDER.map((regionId: RegionId) => {
            const region = scenario.regions[regionId];
            const band = classifyPsiBand(region.current.psi24hr);
            const isSelected = selectedZone === regionId;
            const displayVal =
              mapMetric === 'psi' ? region.current.psi24hr : region.current.pm25OneHr;
            const unitLabel = mapMetric === 'psi' ? 'PSI' : 'µg/m³';
            const { svgX, svgY } = region.coordinates;

            return (
              <g
                key={regionId}
                transform={`translate(${svgX}, ${svgY})`}
                onClick={() => onSelectZone(isSelected ? 'national' : regionId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectZone(isSelected ? 'national' : regionId);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-pressed={isSelected}
                aria-label={`${region.label} region: ${region.current.psi24hr} 24-hour PSI (${band.label}), ${region.current.pm25OneHr} micrograms per cubic meter PM2.5`}
                className="cursor-pointer focus:outline-none group"
              >
                {/* Selection ring */}
                {isSelected && (
                  <circle
                    r="42"
                    fill="none"
                    stroke="#0F172A"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Station Card Node */}
                <rect
                  x="-54"
                  y="-30"
                  width="108"
                  height="60"
                  rx="10"
                  fill={isSelected ? '#0F172A' : '#FFFFFF'}
                  stroke={isSelected ? '#0F172A' : band.accentHex}
                  strokeWidth={isSelected ? '2' : '1.5'}
                  className="transition-colors duration-150"
                />

                {/* Region Label */}
                <text
                  x="-42"
                  y="-11"
                  className="font-sans text-[11px] font-semibold uppercase tracking-wide"
                  fill={isSelected ? '#CBD5E1' : '#64748B'}
                >
                  {region.label}
                </text>

                {/* Band Symbol */}
                <text
                  x="42"
                  y="-11"
                  textAnchor="end"
                  className="font-sans text-[11px]"
                  fill={isSelected ? '#F8FAFC' : band.accentHex}
                >
                  {band.symbol}
                </text>

                {/* Tabular Primary Metric */}
                <text
                  x="-42"
                  y="17"
                  className="font-mono text-[22px] font-semibold tabular-nums"
                  fill={isSelected ? '#FFFFFF' : '#0F172A'}
                >
                  {displayVal}
                </text>

                {/* Unit / Band short label */}
                <text
                  x="42"
                  y="16"
                  textAnchor="end"
                  className="font-mono text-[10px]"
                  fill={isSelected ? '#94A3B8' : '#64748B'}
                >
                  {unitLabel}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Bottom-left Wind Telemetry Overlay & Bottom-right Band Legend */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-white px-5 py-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 font-medium text-slate-900">
              <Compass
                className="h-4 w-4 text-slate-700 transition-transform duration-300"
                style={{ transform: `rotate(${wind.directionDeg}deg)` }}
                aria-hidden="true"
              />
              <span>
                Wind: <span className="font-mono tabular-nums">{wind.directionLabel} ({wind.directionDeg}°)</span> at{' '}
                <span className="font-mono tabular-nums">{wind.speedKmh} km/h</span>
              </span>
            </div>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span>
              Regime: <strong className="font-medium text-slate-800">{wind.monsoonSeason}</strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span>
              Horizontal Visibility: <span className="font-mono tabular-nums font-medium text-slate-800">{wind.visibilityKm.toFixed(1)} km</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <span aria-hidden="true">●</span> 0–50 Good
            </span>
            <span className="inline-flex items-center gap-1 text-blue-700">
              <span aria-hidden="true">◆</span> 51–100 Moderate
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700">
              <span aria-hidden="true">▲</span> 101–200 Unhealthy
            </span>
            <span className="inline-flex items-center gap-1 text-orange-700">
              <span aria-hidden="true">■</span> 201+ Very Unhealthy
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
