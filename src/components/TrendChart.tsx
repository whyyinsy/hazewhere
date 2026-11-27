import { useMemo, useState } from 'react';
import { PsiScenario, RegionId, SelectedZone } from '../types/airQuality';
import { REGION_ORDER } from '../utils/psiBands';

interface TrendChartProps {
  scenario: PsiScenario;
  selectedZone: SelectedZone;
  onSelectZone: (zone: SelectedZone) => void;
}

const SERIES_COLORS: Record<RegionId | 'national', string> = {
  national: '#0F172A',
  north: '#0284C7',
  central: '#7C3AED',
  east: '#059669',
  west: '#D97706',
  south: '#E11D48',
};

const SERIES_LABELS: Record<RegionId | 'national', string> = {
  national: 'National',
  north: 'North',
  central: 'Central',
  east: 'East',
  west: 'West',
  south: 'South',
};

export function TrendChart({ scenario, selectedZone, onSelectZone }: TrendChartProps) {
  const [metric, setMetric] = useState<'psi' | 'pm25'>('psi');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const series = scenario.hourlySeries;
  const chartWidth = 880;
  const chartHeight = 250;
  const pad = { top: 20, right: 24, bottom: 32, left: 46 };
  const plotW = chartWidth - pad.left - pad.right;
  const plotH = chartHeight - pad.top - pad.bottom;

  const { yMax, yTicks, thresholds } = useMemo(() => {
    let maxVal = 0;
    series.forEach((pt) => {
      const bucket = metric === 'psi' ? pt.psi24hr : pt.pm25OneHr;
      Object.values(bucket).forEach((v) => {
        if (v > maxVal) maxVal = v;
      });
    });

    if (metric === 'psi') {
      const roundedMax = maxVal <= 100 ? 120 : maxVal <= 200 ? 220 : 300;
      const ticks = roundedMax === 120 ? [0, 50, 100, 120] : roundedMax === 220 ? [0, 50, 100, 150, 200] : [0, 50, 100, 200, 300];
      return {
        yMax: roundedMax,
        yTicks: ticks,
        thresholds: [
          { val: 50, label: 'Good (50)', color: '#15803D' },
          { val: 100, label: 'Moderate (100)', color: '#1D4ED8' },
          ...(roundedMax >= 200 ? [{ val: 200, label: 'Very Unhealthy (200)', color: '#C2410C' }] : []),
        ],
      };
    } else {
      const roundedMax = maxVal <= 60 ? 75 : maxVal <= 150 ? 160 : 250;
      const ticks = roundedMax === 75 ? [0, 25, 55, 75] : roundedMax === 160 ? [0, 55, 100, 150] : [0, 55, 150, 250];
      return {
        yMax: roundedMax,
        yTicks: ticks,
        thresholds: [
          { val: 55, label: 'Normal Cap (55 µg/m³)', color: '#15803D' },
          ...(roundedMax >= 150 ? [{ val: 150, label: 'High (150 µg/m³)', color: '#C2410C' }] : []),
        ],
      };
    }
  }, [series, metric]);

  const xForIndex = (idx: number) =>
    pad.left + (idx / Math.max(1, series.length - 1)) * plotW;

  const yForValue = (val: number) =>
    pad.top + plotH - (Math.min(yMax, Math.max(0, val)) / yMax) * plotH;

  const visibleKeys: (RegionId | 'national')[] = ['national', ...REGION_ORDER];
  const activePoint = hoverIndex !== null ? series[hoverIndex] : series[series.length - 1];

  return (
    <section
      id="trends"
      aria-label="24-hour PSI and PM2.5 hourly trends"
      className="border border-slate-200 bg-white rounded-xl overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            24-Hour Hourly Telemetry Trend
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Hover across the timeline to inspect regional values at each hour (SGT)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Chart metric"
            className="inline-flex items-center rounded-lg bg-slate-100 p-0.5"
          >
            <button
              type="button"
              onClick={() => setMetric('psi')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                metric === 'psi'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              24-hr PSI
            </button>
            <button
              type="button"
              onClick={() => setMetric('pm25')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                metric === 'pm25'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1-hr PM2.5 (µg/m³)
            </button>
          </div>
        </div>
      </div>

      {/* Series Filter Bar & Active Hover Readout */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/50 px-5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleKeys.map((key) => {
            const isSelected = selectedZone === key;
            const currentVal =
              metric === 'psi' ? activePoint.psi24hr[key] : activePoint.pm25OneHr[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectZone(key)}
                className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-xs shrink-0"
                  style={{ backgroundColor: isSelected ? '#FFFFFF' : SERIES_COLORS[key] }}
                  aria-hidden="true"
                />
                <span>{SERIES_LABELS[key]}</span>
                <span className="font-mono tabular-nums opacity-85">{currentVal}</span>
              </button>
            );
          })}
        </div>

        <div className="font-mono text-xs text-slate-600 tabular-nums">
          {hoverIndex !== null ? `Snapshot: ${activePoint.hourLabel} SGT` : `Latest: ${activePoint.hourLabel} SGT`}
        </div>
      </div>

      {/* Interactive SVG Plot */}
      <div className="px-4 py-4">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-auto block cursor-crosshair select-none"
          onMouseLeave={() => setHoverIndex(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * chartWidth;
            const clamped = Math.max(pad.left, Math.min(chartWidth - pad.right, relX));
            const idx = Math.round(((clamped - pad.left) / plotW) * (series.length - 1));
            setHoverIndex(idx);
          }}
        >
          {/* Horizontal grid ticks */}
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={chartWidth - pad.right}
                  y2={y}
                  stroke="#F1F5F9"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="font-mono text-[10px]"
                  fill="#94A3B8"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* NEA Threshold Reference Lines */}
          {thresholds.map((t) => {
            const y = yForValue(t.val);
            return (
              <g key={t.val}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={chartWidth - pad.right}
                  y2={y}
                  stroke={t.color}
                  strokeOpacity="0.35"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text
                  x={chartWidth - pad.right}
                  y={y - 4}
                  textAnchor="end"
                  className="font-mono text-[9px] font-medium"
                  fill={t.color}
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {/* X-axis Hour Labels (every 3 hours) */}
          {series.map((pt, idx) => {
            if (idx % 3 !== 0 && idx !== series.length - 1) return null;
            const x = xForIndex(idx);
            return (
              <text
                key={pt.hourLabel}
                x={x}
                y={chartHeight - 10}
                textAnchor="middle"
                className="font-mono text-[10px]"
                fill="#64748B"
              >
                {pt.hourLabel}
              </text>
            );
          })}

          {/* Region Polylines */}
          {visibleKeys.map((key) => {
            const isSelected = selectedZone === key;
            const isDimmed = selectedZone !== 'national' && !isSelected;
            const pointsAttr = series
              .map((pt, idx) => {
                const v = metric === 'psi' ? pt.psi24hr[key] : pt.pm25OneHr[key];
                return `${xForIndex(idx).toFixed(1)},${yForValue(v).toFixed(1)}`;
              })
              .join(' ');

            return (
              <polyline
                key={key}
                fill="none"
                stroke={SERIES_COLORS[key]}
                strokeWidth={isSelected ? 2.5 : key === 'national' ? 2 : 1.5}
                strokeOpacity={isDimmed ? 0.22 : 0.95}
                strokeDasharray={key === 'national' && !isSelected ? '5 3' : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
                points={pointsAttr}
              />
            );
          })}

          {/* Crosshair vertical line & active dots */}
          {hoverIndex !== null && (
            <g>
              <line
                x1={xForIndex(hoverIndex)}
                y1={pad.top}
                x2={xForIndex(hoverIndex)}
                y2={chartHeight - pad.bottom}
                stroke="#0F172A"
                strokeWidth="1"
                strokeOpacity="0.35"
              />
              {visibleKeys.map((key) => {
                const pt = series[hoverIndex];
                const v = metric === 'psi' ? pt.psi24hr[key] : pt.pm25OneHr[key];
                const isDimmed = selectedZone !== 'national' && selectedZone !== key;
                return (
                  <circle
                    key={`dot-${key}`}
                    cx={xForIndex(hoverIndex)}
                    cy={yForValue(v)}
                    r={selectedZone === key ? 4.5 : 3}
                    fill="#FFFFFF"
                    stroke={SERIES_COLORS[key]}
                    strokeWidth="2"
                    opacity={isDimmed ? 0.3 : 1}
                  />
                );
              })}
            </g>
          )}
        </svg>
      </div>
    </section>
  );
}
