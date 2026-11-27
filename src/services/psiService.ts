import { PSI_SCENARIOS } from '../data/mockPsiScenarios';
import { HourlyPoint, PollutantReadings, PsiScenario, RegionId } from '../types/airQuality';

interface ApiRegionPayload {
  id: RegionId;
  label: string;
  planningAreas: string;
  lat: number;
  lng: number;
  delta24hr: number;
  current: PollutantReadings;
}

interface ApiPsiResponse {
  ok: boolean;
  source: string;
  endpoint: string;
  updatedTimestamp: string;
  updatedAtSgt: string;
  national: PollutantReadings & { delta24hr: number };
  regions: Record<RegionId, ApiRegionPayload>;
  hourlySeries: HourlyPoint[];
  error?: string;
}

export interface ApiHealthResponse {
  ok: boolean;
  service: string;
  timestamp: string;
  endpoint: string;
  upstreamReachable?: boolean;
}

const SVG_COORDS: Record<RegionId, { svgX: number; svgY: number }> = {
  north: { svgX: 430, svgY: 132 },
  central: { svgX: 505, svgY: 278 },
  east: { svgX: 735, svgY: 270 },
  west: { svgX: 235, svgY: 300 },
  south: { svgX: 465, svgY: 404 },
};

export async function fetchLivePsiScenario(date?: string): Promise<PsiScenario> {
  const query = date ? `?date=${encodeURIComponent(date)}` : '';
  const response = await fetch(`/api/psi${query}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  const payload = (await response.json()) as ApiPsiResponse;
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error || 'Failed to fetch live PSI readings');
  }

  const baselineTemplate = PSI_SCENARIOS[0];
  const regions = { ...baselineTemplate.regions };

  (['north', 'central', 'east', 'west', 'south'] as RegionId[]).forEach((regionId) => {
    const incoming = payload.regions[regionId];
    if (incoming) {
      regions[regionId] = {
        id: regionId,
        label: incoming.label,
        planningAreas: incoming.planningAreas,
        coordinates: {
          lat: incoming.lat,
          lng: incoming.lng,
          svgX: SVG_COORDS[regionId].svgX,
          svgY: SVG_COORDS[regionId].svgY,
        },
        current: incoming.current,
        delta24hr: incoming.delta24hr,
      };
    }
  });

  return {
    id: 'live-data-gov-sg',
    name: 'Live NEA Telemetry (data.gov.sg)',
    shortLabel: `Live (${payload.national.psi24hr} PSI)`,
    summary:
      'Real-time 24-hour PSI and regional sub-index telemetry pulled via /api/psi from data.gov.sg.',
    updatedAtSgt: payload.updatedAtSgt,
    wind: {
      directionDeg: 35,
      directionLabel: 'NE',
      speedKmh: 14,
      monsoonSeason: 'Live NEA PSI Feed',
      visibilityKm: payload.national.psi24hr <= 50 ? 18.0 : payload.national.psi24hr <= 100 ? 10.0 : 4.0,
    },
    national: payload.national,
    regions,
    hourlySeries: payload.hourlySeries,
  };
}

export async function fetchApiHealth(probe = false): Promise<ApiHealthResponse> {
  const query = probe ? '?probe=1' : '';
  const response = await fetch(`/api/health${query}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error('Health endpoint unavailable');
  }
  return (await response.json()) as ApiHealthResponse;
}
