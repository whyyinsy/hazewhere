export type RegionId = 'north' | 'south' | 'east' | 'west' | 'central';

export type SelectedZone = RegionId | 'national';

export type PsiBandKey =
  | 'good'
  | 'moderate'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous';

export type Pm25BandKey = 'normal' | 'elevated' | 'high' | 'very_high';

export interface PollutantReadings {
  psi24hr: number;
  pm25OneHr: number;
  pm25SubIndex: number;
  pm10SubIndex: number;
  so2SubIndex: number;
  coSubIndex: number;
  o3SubIndex: number;
  no2OneHrMax: number;
}

export interface RegionStation {
  id: RegionId;
  label: string;
  planningAreas: string;
  coordinates: {
    lat: number;
    lng: number;
    svgX: number;
    svgY: number;
  };
  current: PollutantReadings;
  delta24hr: number;
}

export interface HourlyPoint {
  hourLabel: string;
  timestampIso: string;
  psi24hr: Record<RegionId | 'national', number>;
  pm25OneHr: Record<RegionId | 'national', number>;
}

export interface WindTelemetry {
  directionDeg: number;
  directionLabel: string;
  speedKmh: number;
  monsoonSeason: string;
  visibilityKm: number;
}

export interface PsiScenario {
  id: string;
  name: string;
  shortLabel: string;
  summary: string;
  updatedAtSgt: string;
  wind: WindTelemetry;
  national: PollutantReadings & { delta24hr: number };
  regions: Record<RegionId, RegionStation>;
  hourlySeries: HourlyPoint[];
}

export interface PsiBandMeta {
  key: PsiBandKey;
  label: string;
  rangeLabel: string;
  symbol: string;
  textClass: string;
  surfaceClass: string;
  borderClass: string;
  accentHex: string;
  softHex: string;
  healthyGuidance: string;
  sensitiveGuidance: string;
  maskGuidance: string;
}
