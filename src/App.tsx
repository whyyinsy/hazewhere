import { Code2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiAdapterModal } from './components/ApiAdapterModal';
import { HealthAdvisorySection } from './components/HealthAdvisorySection';
import { PollutantTable } from './components/PollutantTable';
import { RegionInspector } from './components/RegionInspector';
import { SingaporeMap } from './components/SingaporeMap';
import { TopBar } from './components/TopBar';
import { TrendChart } from './components/TrendChart';
import { PSI_SCENARIOS } from './data/mockPsiScenarios';
import { fetchLivePsiScenario } from './services/psiService';
import { PsiScenario, SelectedZone } from './types/airQuality';
import { buildCsvReport, classifyPsiBand, REGION_ORDER } from './utils/psiBands';

export default function App() {
  const [sourceMode, setSourceMode] = useState<'live' | string>('live');
  const [liveScenario, setLiveScenario] = useState<PsiScenario | null>(null);
  const [isLoadingLive, setIsLoadingLive] = useState<boolean>(true);
  const [liveError, setLiveError] = useState<string | null>(null);

  const [selectedZone, setSelectedZone] = useState<SelectedZone>('national');
  const [mapMetric, setMapMetric] = useState<'psi' | 'pm25'>('psi');
  const [lastRefreshedNote, setLastRefreshedNote] = useState<string | null>(null);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);

  const loadLivePsi = useCallback(async () => {
    setIsLoadingLive(true);
    setLiveError(null);
    try {
      const live = await fetchLivePsiScenario();
      setLiveScenario(live);
      const now = new Date().toLocaleTimeString('en-SG', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      setLastRefreshedNote(`Synced via /api/psi at ${now} SGT`);
    } catch (err) {
      setLiveError(
        err instanceof Error
          ? err.message
          : 'Unable to load live PSI data from /api/psi.'
      );
    } finally {
      setIsLoadingLive(false);
    }
  }, []);

  useEffect(() => {
    loadLivePsi();
  }, [loadLivePsi]);

  const fallbackScenario =
    PSI_SCENARIOS.find((s) => s.id === sourceMode) ?? PSI_SCENARIOS[0];

  const scenario: PsiScenario =
    sourceMode === 'live'
      ? liveScenario ?? fallbackScenario
      : fallbackScenario;

  const activeReadings =
    selectedZone === 'national'
      ? scenario.national
      : scenario.regions[selectedZone].current;

  const activeZoneLabel =
    selectedZone === 'national'
      ? 'National Aggregate'
      : `${scenario.regions[selectedZone].label} Region`;

  const nationalBand = classifyPsiBand(scenario.national.psi24hr);

  const handleExportCsv = () => {
    const csv = buildCsvReport(scenario);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `singapore-psi-${scenario.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRefresh = () => {
    if (sourceMode === 'live') {
      loadLivePsi();
    } else {
      const now = new Date().toLocaleTimeString('en-SG', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      setLastRefreshedNote(`Preview updated at ${now} SGT`);
    }
  };

  const presetScenarios = PSI_SCENARIOS.filter((s) => s.id !== 'baseline');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar onExportCsv={handleExportCsv} />

      <main className="mx-auto w-full max-w-[1360px] flex-1 space-y-6 px-6 py-7">
        {/* Overview Header & Data Source Controls */}
        <section id="overview" className="space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
                Singapore Air Quality &amp; PSI Monitor
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                <span className="font-mono tabular-nums text-slate-700">
                  {isLoadingLive && sourceMode === 'live' && !liveScenario
                    ? 'Fetching live readings...'
                    : scenario.updatedAtSgt}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {sourceMode === 'live' ? 'data.gov.sg Real-Time Feed' : 'Simulated Haze Scenario'}
                </span>
                <span aria-hidden="true">·</span>
                <span className={`font-semibold ${nationalBand.textClass}`}>
                  <span aria-hidden="true" className="mr-1">
                    {nationalBand.symbol}
                  </span>
                  National {scenario.national.psi24hr} PSI ({nationalBand.label})
                </span>
                {lastRefreshedNote && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-600">{lastRefreshedNote}</span>
                  </>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {scenario.summary}
              </p>
            </div>

            {/* Live Feed vs Scenario Presets */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                role="group"
                aria-label="Data source and scenario selector"
                className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1"
              >
                <button
                  type="button"
                  onClick={() => setSourceMode('live')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    sourceMode === 'live'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {liveScenario ? `Live (${liveScenario.national.psi24hr} PSI)` : 'Live Feed'}
                </button>
                {presetScenarios.map((item) => {
                  const isActive = sourceMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSourceMode(item.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {item.shortLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={isLoadingLive && sourceMode === 'live'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoadingLive && sourceMode === 'live' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isLoadingLive && sourceMode === 'live' ? 'Syncing' : 'Refresh'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsApiModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>API Status</span>
              </button>
            </div>
          </div>

          {/* Non-blocking Live Feed Error Banner with Retry */}
          {sourceMode === 'live' && liveError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900"
            >
              <span>
                <strong>Live feed notice:</strong> {liveError} Showing baseline reference values.
              </span>
              <button
                type="button"
                onClick={loadLivePsi}
                className="rounded-md border border-amber-300 bg-white px-3 py-1 font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                Retry /api/psi
              </button>
            </div>
          )}

          {/* 5-Region Quick-Select Telemetry Strip */}
          <div
            aria-label="Regional PSI summary strip"
            className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-y-0"
          >
            {REGION_ORDER.map((regionId) => {
              const region = scenario.regions[regionId];
              const band = classifyPsiBand(region.current.psi24hr);
              const isSelected = selectedZone === regionId;

              return (
                <button
                  key={regionId}
                  type="button"
                  onClick={() => setSelectedZone(isSelected ? 'national' : regionId)}
                  aria-pressed={isSelected}
                  className={`flex flex-col justify-between p-4 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-slate-900 ${
                    isSelected ? 'bg-slate-900 text-white' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold uppercase tracking-wide ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {region.label}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-slate-100' : band.textClass
                      }`}
                    >
                      <span aria-hidden="true" className="mr-1">
                        {band.symbol}
                      </span>
                      {band.label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`font-mono text-3xl font-semibold tracking-tight tabular-nums ${
                          isSelected ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {region.current.psi24hr}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        PSI
                      </span>
                    </div>

                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isSelected
                          ? 'text-slate-300'
                          : region.delta24hr > 0
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {region.delta24hr > 0 ? `+${region.delta24hr}` : region.delta24hr}
                    </span>
                  </div>

                  <div
                    className={`mt-2 flex items-center justify-between text-[11px] ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    <span className="truncate pr-2">{region.planningAreas.split(' · ')[0]}</span>
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      PM2.5 {region.current.pm25OneHr} µg/m³
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Primary Focal Anchor: Singapore Interactive Map + Selected Region Inspector */}
        <section
          id="regional-map"
          aria-label="Singapore regional map and station details"
          className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-8">
            <SingaporeMap
              scenario={scenario}
              selectedZone={selectedZone}
              onSelectZone={setSelectedZone}
              mapMetric={mapMetric}
              onChangeMapMetric={setMapMetric}
            />
          </div>

          <div className="lg:col-span-4 flex">
            <div className="w-full flex flex-col">
              <RegionInspector scenario={scenario} selectedZone={selectedZone} />
            </div>
          </div>
        </section>

        {/* 24-Hour Time-Series Chart */}
        <TrendChart
          scenario={scenario}
          selectedZone={selectedZone}
          onSelectZone={setSelectedZone}
        />

        {/* High-Density Regional Pollutant Sub-Index Matrix */}
        <PollutantTable
          scenario={scenario}
          selectedZone={selectedZone}
          onSelectZone={setSelectedZone}
        />

        {/* NEA Health & Activity Advisory */}
        <HealthAdvisorySection
          activePsi={activeReadings.psi24hr}
          zoneLabel={activeZoneLabel}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>
            SG HazeWatch · Live data via data.gov.sg /api/psi · NEA 24-hr PSI standards
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsApiModalOpen(true)}
              className="hover:text-slate-900 underline underline-offset-2 cursor-pointer"
            >
              Serverless API Status
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="hover:text-slate-900 underline underline-offset-2 cursor-pointer"
            >
              Download CSV Snapshot
            </button>
          </div>
        </div>
      </footer>

      <ApiAdapterModal
        isOpen={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
      />
    </div>
  );
}
