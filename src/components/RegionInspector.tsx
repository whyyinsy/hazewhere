import { PsiScenario, SelectedZone } from '../types/airQuality';
import { classifyPm25Band, classifyPsiBand } from '../utils/psiBands';

interface RegionInspectorProps {
  scenario: PsiScenario;
  selectedZone: SelectedZone;
}

export function RegionInspector({ scenario, selectedZone }: RegionInspectorProps) {
  const isNational = selectedZone === 'national';
  const station = isNational ? null : scenario.regions[selectedZone];
  const readings = isNational ? scenario.national : station!.current;
  const delta = isNational ? scenario.national.delta24hr : station!.delta24hr;

  const psiBand = classifyPsiBand(readings.psi24hr);
  const pm25Band = classifyPm25Band(readings.pm25OneHr);

  const subIndices = [
    { label: 'PM2.5 Sub-Index', value: readings.pm25SubIndex, max: 300, unit: 'PSI' },
    { label: 'PM10 Sub-Index', value: readings.pm10SubIndex, max: 300, unit: 'PSI' },
    { label: 'Ozone (O₃)', value: readings.o3SubIndex, max: 150, unit: 'PSI' },
    { label: 'Nitrogen Dioxide (NO₂)', value: readings.no2OneHrMax, max: 200, unit: 'µg/m³' },
    { label: 'Carbon Monoxide (CO)', value: readings.coSubIndex, max: 100, unit: 'PSI' },
    { label: 'Sulphur Dioxide (SO₂)', value: readings.so2SubIndex, max: 100, unit: 'PSI' },
  ];

  return (
    <aside
      aria-label="Selected zone air quality inspector"
      className="flex h-full flex-col justify-between border border-slate-200 bg-white rounded-xl p-5"
    >
      <div>
        {/* Zone Title & Coordinates */}
        <div className="border-b border-slate-100 pb-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {isNational ? 'National Aggregate' : `${station!.label} Region`}
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {isNational
                ? '5 Monitoring Zones'
                : `${station!.coordinates.lat.toFixed(4)}°N, ${station!.coordinates.lng.toFixed(4)}°E`}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {isNational ? 'Island-wide 24-hour PSI composite' : station!.planningAreas}
          </p>
        </div>

        {/* Primary Readouts: 24-hr PSI & 1-hr PM2.5 */}
        <div className="grid grid-cols-2 gap-4 border-b border-slate-100 py-5">
          <div>
            <div className="text-xs font-medium text-slate-500">24-hr PSI</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-4xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {readings.psi24hr}
              </span>
              <span
                className={`font-mono text-xs font-medium tabular-nums ${
                  delta > 0 ? 'text-amber-700' : delta < 0 ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {delta > 0 ? `+${delta}` : delta} 24h
              </span>
            </div>
            <div className={`mt-1.5 text-xs font-semibold ${psiBand.textClass}`}>
              <span aria-hidden="true" className="mr-1.5">
                {psiBand.symbol}
              </span>
              {psiBand.label} ({psiBand.rangeLabel})
            </div>
          </div>

          <div className="border-l border-slate-100 pl-4">
            <div className="text-xs font-medium text-slate-500">1-hr PM2.5</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-4xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {readings.pm25OneHr}
              </span>
              <span className="font-mono text-xs text-slate-400">µg/m³</span>
            </div>
            <div className={`mt-1.5 text-xs font-semibold ${pm25Band.textClass}`}>
              {pm25Band.label}
            </div>
          </div>
        </div>

        {/* Sub-Index Telemetry Bars */}
        <div className="py-4">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">Pollutant Sub-Indices</span>
            <span className="text-slate-400">24h / 8h / 1h Peak</span>
          </div>

          <div className="space-y-3">
            {subIndices.map((item) => {
              const pct = Math.min(100, Math.round((item.value / item.max) * 100));
              return (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">{item.label}</span>
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {item.value}{' '}
                      <span className="text-[11px] font-normal text-slate-400">{item.unit}</span>
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, pct)}%`,
                        backgroundColor: psiBand.accentHex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Concise Advisory Note for Selected Zone */}
      <div className={`mt-2 rounded-lg border px-3.5 py-3 text-xs ${psiBand.surfaceClass} ${psiBand.borderClass}`}>
        <div className={`font-semibold ${psiBand.textClass}`}>
          Active Guidance · {psiBand.label}
        </div>
        <p className="mt-1 leading-relaxed text-slate-700">
          {psiBand.healthyGuidance}
        </p>
      </div>
    </aside>
  );
}
