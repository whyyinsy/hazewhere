import {
  Pm25BandKey,
  PsiBandKey,
  PsiBandMeta,
  PsiScenario,
  RegionId,
} from '../types/airQuality';

export const PSI_BANDS: Record<PsiBandKey, PsiBandMeta> = {
  good: {
    key: 'good',
    label: 'Good',
    rangeLabel: '0–50',
    symbol: '●',
    textClass: 'text-emerald-700',
    surfaceClass: 'bg-emerald-50/70',
    borderClass: 'border-emerald-200',
    accentHex: '#15803D',
    softHex: '#DCFCE7',
    healthyGuidance: 'Normal outdoor activities and vigorous exercise permitted across all regions.',
    sensitiveGuidance: 'Normal activities. No respiratory precautions needed.',
    maskGuidance: 'No mask required.',
  },
  moderate: {
    key: 'moderate',
    label: 'Moderate',
    rangeLabel: '51–100',
    symbol: '◆',
    textClass: 'text-blue-700',
    surfaceClass: 'bg-blue-50/70',
    borderClass: 'border-blue-200',
    accentHex: '#1D4ED8',
    softHex: '#DBEAFE',
    healthyGuidance: 'Normal activities. Monitor hourly PM2.5 if planning prolonged outdoor sports.',
    sensitiveGuidance: 'Normal activities; individuals experiencing symptoms should pace exertion.',
    maskGuidance: 'Not required for general public.',
  },
  unhealthy: {
    key: 'unhealthy',
    label: 'Unhealthy',
    rangeLabel: '101–200',
    symbol: '▲',
    textClass: 'text-amber-700',
    surfaceClass: 'bg-amber-50/80',
    borderClass: 'border-amber-200',
    accentHex: '#B45309',
    softHex: '#FEF3C7',
    healthyGuidance: 'Reduce prolonged or strenuous outdoor physical exertion.',
    sensitiveGuidance: 'Minimise prolonged outdoor exertion; elderly and children should stay indoors where possible.',
    maskGuidance: 'Consider N95 mask for prolonged outdoor exposure if sensitive.',
  },
  very_unhealthy: {
    key: 'very_unhealthy',
    label: 'Very Unhealthy',
    rangeLabel: '201–300',
    symbol: '■',
    textClass: 'text-orange-700',
    surfaceClass: 'bg-orange-50/80',
    borderClass: 'border-orange-200',
    accentHex: '#C2410C',
    softHex: '#FFEDD5',
    healthyGuidance: 'Avoid prolonged or strenuous outdoor physical exertion; move activities indoors.',
    sensitiveGuidance: 'Avoid all outdoor activity. Keep windows closed and run air purifiers with HEPA filters.',
    maskGuidance: 'N95 mask advised when outdoors for extended periods.',
  },
  hazardous: {
    key: 'hazardous',
    label: 'Hazardous',
    rangeLabel: '301+',
    symbol: '✖',
    textClass: 'text-rose-800',
    surfaceClass: 'bg-rose-50/80',
    borderClass: 'border-rose-200',
    accentHex: '#9F1239',
    softHex: '#FFE4E6',
    healthyGuidance: 'Minimise outdoor activity. Remain indoors with air conditioning or HEPA filtration.',
    sensitiveGuidance: 'Stay indoors and avoid all physical exertion. Seek medical attention if breathless.',
    maskGuidance: 'Wear a properly fitted N95 respirator whenever stepping outdoors.',
  },
};

export function classifyPsiBand(psi: number): PsiBandMeta {
  if (psi <= 50) return PSI_BANDS.good;
  if (psi <= 100) return PSI_BANDS.moderate;
  if (psi <= 200) return PSI_BANDS.unhealthy;
  if (psi <= 300) return PSI_BANDS.very_unhealthy;
  return PSI_BANDS.hazardous;
}

export function classifyPm25Band(pm25: number): {
  key: Pm25BandKey;
  label: string;
  textClass: string;
} {
  if (pm25 <= 55) {
    return { key: 'normal', label: 'Band I (Normal)', textClass: 'text-emerald-700' };
  }
  if (pm25 <= 150) {
    return { key: 'elevated', label: 'Band II (Elevated)', textClass: 'text-amber-700' };
  }
  if (pm25 <= 250) {
    return { key: 'high', label: 'Band III (High)', textClass: 'text-orange-700' };
  }
  return { key: 'very_high', label: 'Band IV (Very High)', textClass: 'text-rose-800' };
}

export const REGION_ORDER: RegionId[] = ['north', 'central', 'east', 'west', 'south'];

export function buildCsvReport(scenario: PsiScenario): string {
  const headers = [
    'Region',
    'Planning Areas',
    '24hr PSI',
    'PSI Band',
    '24hr Delta',
    '1hr PM2.5 (ug/m3)',
    'PM2.5 Sub-Index',
    'PM10 Sub-Index',
    'SO2 Sub-Index',
    'CO Sub-Index',
    'O3 Sub-Index',
    'NO2 1hr Max (ug/m3)',
    'Updated (SGT)',
  ];

  const rows = REGION_ORDER.map((regionId) => {
    const r = scenario.regions[regionId];
    const band = classifyPsiBand(r.current.psi24hr).label;
    return [
      r.label,
      `"${r.planningAreas}"`,
      r.current.psi24hr,
      band,
      r.delta24hr >= 0 ? `+${r.delta24hr}` : `${r.delta24hr}`,
      r.current.pm25OneHr,
      r.current.pm25SubIndex,
      r.current.pm10SubIndex,
      r.current.so2SubIndex,
      r.current.coSubIndex,
      r.current.o3SubIndex,
      r.current.no2OneHrMax,
      `"${scenario.updatedAtSgt}"`,
    ].join(',');
  });

  const natBand = classifyPsiBand(scenario.national.psi24hr).label;
  const natRow = [
    'National Aggregate',
    '"Island-wide"',
    scenario.national.psi24hr,
    natBand,
    scenario.national.delta24hr >= 0
      ? `+${scenario.national.delta24hr}`
      : `${scenario.national.delta24hr}`,
    scenario.national.pm25OneHr,
    scenario.national.pm25SubIndex,
    scenario.national.pm10SubIndex,
    scenario.national.so2SubIndex,
    scenario.national.coSubIndex,
    scenario.national.o3SubIndex,
    scenario.national.no2OneHrMax,
    `"${scenario.updatedAtSgt}"`,
  ].join(',');

  return [headers.join(','), natRow, ...rows].join('\n');
}
