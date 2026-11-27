import { ArrowUpDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PsiScenario, RegionId, SelectedZone } from '../types/airQuality';
import { classifyPsiBand, REGION_ORDER } from '../utils/psiBands';

interface PollutantTableProps {
  scenario: PsiScenario;
  selectedZone: SelectedZone;
  onSelectZone: (zone: SelectedZone) => void;
}

type SortField = 'label' | 'psi24hr' | 'pm25OneHr' | 'pm10SubIndex' | 'o3SubIndex' | 'no2OneHrMax';

export function PollutantTable({ scenario, selectedZone, onSelectZone }: PollutantTableProps) {
  const [query, setQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('psi24hr');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'label' ? 'asc' : 'desc');
    }
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = REGION_ORDER.map((id) => scenario.regions[id]).filter((station) => {
      if (!q) return true;
      return (
        station.label.toLowerCase().includes(q) ||
        station.planningAreas.toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      if (sortField === 'label') {
        return sortDir === 'asc'
          ? a.label.localeCompare(b.label)
          : b.label.localeCompare(a.label);
      }
      const valA = a.current[sortField];
      const valB = b.current[sortField];
      return sortDir === 'asc' ? valA - valB : valB - valA;
    });
  }, [scenario, query, sortField, sortDir]);

  return (
    <section
      aria-label="Regional sub-index breakdown table"
      className="border border-slate-200 bg-white rounded-xl overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Regional Sub-Index &amp; Pollutant Matrix
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Click any region row to highlight it on the map and inspector
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter region or planning area..."
            aria-label="Filter region or planning area"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            No monitoring regions match "{query}"
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try searching for North, South, East, West, Central, or towns like Tampines or Jurong.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Clear Filter
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-2.5 pl-5 pr-3 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('label')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Region &amp; Planning Areas</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-2.5 font-medium">Band</th>
                <th className="px-3 py-2.5 text-right font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('psi24hr')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>24-hr PSI</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('pm25OneHr')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>1-hr PM2.5</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('pm10SubIndex')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>PM10</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('o3SubIndex')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>O₃</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right font-medium">SO₂</th>
                <th className="px-3 py-2.5 text-right font-medium">CO</th>
                <th className="py-2.5 pl-3 pr-5 text-right font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('no2OneHrMax')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>NO₂ (µg/m³)</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((station) => {
                const band = classifyPsiBand(station.current.psi24hr);
                const isSelected = selectedZone === station.id;

                return (
                  <tr
                    key={station.id}
                    onClick={() => onSelectZone(isSelected ? 'national' : (station.id as RegionId))}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-slate-100/90' : 'hover:bg-slate-50/90'
                    }`}
                  >
                    <td className="py-3 pl-5 pr-3">
                      <div className="font-semibold text-slate-900">{station.label}</div>
                      <div className="text-[11px] text-slate-500">{station.planningAreas}</div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className={`font-semibold ${band.textClass}`}>
                        <span aria-hidden="true" className="mr-1.5">
                          {band.symbol}
                        </span>
                        {band.label}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {station.current.psi24hr}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-medium text-slate-800 tabular-nums">
                      {station.current.pm25OneHr}{' '}
                      <span className="text-[10px] text-slate-400">µg/m³</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-700 tabular-nums">
                      {station.current.pm10SubIndex}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-700 tabular-nums">
                      {station.current.o3SubIndex}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-700 tabular-nums">
                      {station.current.so2SubIndex}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-700 tabular-nums">
                      {station.current.coSubIndex}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono text-slate-700 tabular-nums">
                      {station.current.no2OneHrMax}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
