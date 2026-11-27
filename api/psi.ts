import type { IncomingMessage, ServerResponse } from 'node:http';

const DATA_GOV_SG_PSI_ENDPOINT =
  'https://api-open.data.gov.sg/v2/real-time/api/psi';

const REGION_KEYS = ['north', 'south', 'east', 'west', 'central'] as const;
type RegionKey = (typeof REGION_KEYS)[number];

interface ServerlessRequest extends IncomingMessage {
  query?: Record<string, unknown>;
}

interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => { json?: (body: unknown) => unknown } & ServerlessResponse;
  json?: (body: unknown) => unknown;
}

interface DataGovRegionMetadata {
  name: string;
  labelLocation?: {
    latitude: number;
    longitude: number;
  };
}

interface DataGovPsiItem {
  date: string;
  updatedTimestamp: string;
  timestamp: string;
  readings: {
    psi_twenty_four_hourly: Record<RegionKey, number>;
    pm25_twenty_four_hourly: Record<RegionKey, number>;
    pm25_sub_index: Record<RegionKey, number>;
    pm10_sub_index: Record<RegionKey, number>;
    so2_sub_index: Record<RegionKey, number>;
    co_sub_index: Record<RegionKey, number>;
    o3_sub_index: Record<RegionKey, number>;
    no2_one_hour_max: Record<RegionKey, number>;
  };
}

interface DataGovPsiResponse {
  code: number;
  data?: {
    regionMetadata?: DataGovRegionMetadata[];
    items?: DataGovPsiItem[];
  };
  errorMsg?: string;
}

function sendJson(res: ServerlessResponse, statusCode: number, body: unknown): void {
  if (typeof res.status === 'function') {
    const statusRes = res.status(statusCode);
    if (statusRes && typeof statusRes.json === 'function') {
      statusRes.json(body);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function getSgtDateString(offsetDays = 0): string {
  const now = new Date();
  const sgtMs = now.getTime() + 8 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000;
  const sgt = new Date(sgtMs);
  return sgt.toISOString().slice(0, 10);
}

function parseDateQuery(req: ServerlessRequest): string | null {
  let rawDate: string | undefined;
  const queryVal = req.query?.date;
  if (typeof queryVal === 'string') {
    rawDate = queryVal;
  } else if (req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      rawDate = parsed.searchParams.get('date') ?? undefined;
    } catch {
      rawDate = undefined;
    }
  }

  if (!rawDate) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    throw new Error('INVALID_DATE');
  }
  return rawDate;
}

async function fetchDataGovPsi(dateStr?: string): Promise<DataGovPsiResponse> {
  const targetUrl = new URL(DATA_GOV_SG_PSI_ENDPOINT);
  if (dateStr) {
    targetUrl.searchParams.set('date', dateStr);
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  const apiKey = process.env.DATA_GOV_SG_API_KEY?.trim();
  if (apiKey) {
    headers['x-api-key'] = apiKey;
  }

  const upstream = await fetch(targetUrl.toString(), {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(8000),
  });

  if (!upstream.ok) {
    throw new Error(`UPSTREAM_HTTP_${upstream.status}`);
  }

  const json = (await upstream.json()) as DataGovPsiResponse;
  if (json.code !== 0 || !json.data || !Array.isArray(json.data.items)) {
    throw new Error('UPSTREAM_PAYLOAD_INVALID');
  }

  return json;
}

function formatHourSgt(isoTimestamp: string): string {
  const match = isoTimestamp.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : isoTimestamp.slice(11, 16);
}

function formatReadableSgt(isoTimestamp: string): string {
  const dateObj = new Date(isoTimestamp);
  if (Number.isNaN(dateObj.getTime())) {
    return isoTimestamp;
  }
  const formatted = new Intl.DateTimeFormat('en-SG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Singapore',
  }).format(dateObj);
  return `${formatted} SGT`;
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((acc, v) => acc + v, 0) / values.length);
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  let requestedDate: string | null = null;
  try {
    requestedDate = parseDateQuery(req);
  } catch {
    sendJson(res, 400, {
      ok: false,
      error: 'Invalid date parameter. Expected YYYY-MM-DD.',
    });
    return;
  }

  try {
    const todaySgt = requestedDate ?? getSgtDateString(0);
    const primaryPayload = await fetchDataGovPsi(todaySgt);
    let allItems = [...(primaryPayload.data?.items ?? [])];

    // If querying today's live feed and fewer than 24 hourly points exist yet,
    // pull yesterday's SGT readings so the 24-hour trend chart stays complete.
    if (!requestedDate && allItems.length < 24) {
      const yesterdaySgt = getSgtDateString(-1);
      try {
        const prevPayload = await fetchDataGovPsi(yesterdaySgt);
        if (prevPayload.data?.items?.length) {
          allItems = [...allItems, ...prevPayload.data.items];
        }
      } catch {
        // Non-fatal: proceed with today's items if yesterday's lookup fails
      }
    }

    // Deduplicate by timestamp and sort chronologically (oldest -> newest)
    const uniqueByTimestamp = new Map<string, DataGovPsiItem>();
    for (const item of allItems) {
      if (item?.timestamp && item?.readings?.psi_twenty_four_hourly) {
        uniqueByTimestamp.set(item.timestamp, item);
      }
    }

    const chronological = Array.from(uniqueByTimestamp.values())
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
      .slice(-24);

    if (chronological.length === 0) {
      sendJson(res, 502, {
        ok: false,
        error: 'No PSI readings available from data.gov.sg for the requested period.',
      });
      return;
    }

    const latest = chronological[chronological.length - 1];
    const earliest = chronological[0];
    const r = latest.readings;

    const coordsByRegion: Record<RegionKey, { lat: number; lng: number }> = {
      north: { lat: 1.41803, lng: 103.82 },
      south: { lat: 1.29587, lng: 103.82 },
      east: { lat: 1.35735, lng: 103.94 },
      west: { lat: 1.35735, lng: 103.7 },
      central: { lat: 1.35735, lng: 103.82 },
    };

    for (const meta of primaryPayload.data?.regionMetadata ?? []) {
      const key = meta.name as RegionKey;
      if (REGION_KEYS.includes(key) && meta.labelLocation) {
        coordsByRegion[key] = {
          lat: meta.labelLocation.latitude,
          lng: meta.labelLocation.longitude,
        };
      }
    }

    const regionalPsiValues = REGION_KEYS.map((k) => r.psi_twenty_four_hourly[k] ?? 0);
    const earliestRegionalPsi = REGION_KEYS.map(
      (k) => earliest.readings.psi_twenty_four_hourly[k] ?? 0
    );

    const nationalPsi = Math.max(...regionalPsiValues);
    const earliestNationalPsi = Math.max(...earliestRegionalPsi);

    const regions = {
      north: {
        id: 'north' as const,
        label: 'North',
        planningAreas: 'Woodlands · Yishun · Sembawang',
        lat: coordsByRegion.north.lat,
        lng: coordsByRegion.north.lng,
      },
      central: {
        id: 'central' as const,
        label: 'Central',
        planningAreas: 'Bishan · Toa Payoh · Marina Bay',
        lat: coordsByRegion.central.lat,
        lng: coordsByRegion.central.lng,
      },
      east: {
        id: 'east' as const,
        label: 'East',
        planningAreas: 'Tampines · Bedok · Changi',
        lat: coordsByRegion.east.lat,
        lng: coordsByRegion.east.lng,
      },
      west: {
        id: 'west' as const,
        label: 'West',
        planningAreas: 'Jurong West · Tuas · Boon Lay',
        lat: coordsByRegion.west.lat,
        lng: coordsByRegion.west.lng,
      },
      south: {
        id: 'south' as const,
        label: 'South',
        planningAreas: 'Sentosa · HarbourFront · Queenstown',
        lat: coordsByRegion.south.lat,
        lng: coordsByRegion.south.lng,
      },
    };

    const regionReadings = Object.fromEntries(
      REGION_KEYS.map((k) => [
        k,
        {
          ...regions[k],
          delta24hr:
            (r.psi_twenty_four_hourly[k] ?? 0) -
            (earliest.readings.psi_twenty_four_hourly[k] ?? 0),
          current: {
            psi24hr: r.psi_twenty_four_hourly[k] ?? 0,
            pm25OneHr: r.pm25_twenty_four_hourly[k] ?? 0,
            pm25SubIndex: r.pm25_sub_index[k] ?? 0,
            pm10SubIndex: r.pm10_sub_index[k] ?? 0,
            so2SubIndex: r.so2_sub_index[k] ?? 0,
            coSubIndex: r.co_sub_index[k] ?? 0,
            o3SubIndex: r.o3_sub_index[k] ?? 0,
            no2OneHrMax: r.no2_one_hour_max[k] ?? 0,
          },
        },
      ])
    );

    const hourlySeries = chronological.map((item) => {
      const ir = item.readings;
      const natPsi = Math.max(...REGION_KEYS.map((k) => ir.psi_twenty_four_hourly[k] ?? 0));
      const natPm25 = average(REGION_KEYS.map((k) => ir.pm25_twenty_four_hourly[k] ?? 0));

      return {
        hourLabel: formatHourSgt(item.timestamp),
        timestampIso: item.timestamp,
        psi24hr: {
          national: natPsi,
          north: ir.psi_twenty_four_hourly.north ?? 0,
          central: ir.psi_twenty_four_hourly.central ?? 0,
          east: ir.psi_twenty_four_hourly.east ?? 0,
          west: ir.psi_twenty_four_hourly.west ?? 0,
          south: ir.psi_twenty_four_hourly.south ?? 0,
        },
        pm25OneHr: {
          national: natPm25,
          north: ir.pm25_twenty_four_hourly.north ?? 0,
          central: ir.pm25_twenty_four_hourly.central ?? 0,
          east: ir.pm25_twenty_four_hourly.east ?? 0,
          west: ir.pm25_twenty_four_hourly.west ?? 0,
          south: ir.pm25_twenty_four_hourly.south ?? 0,
        },
      };
    });

    res.setHeader(
      'Cache-Control',
      'public, s-maxage=120, stale-while-revalidate=300'
    );

    sendJson(res, 200, {
      ok: true,
      source: 'data.gov.sg',
      endpoint: DATA_GOV_SG_PSI_ENDPOINT,
      updatedTimestamp: latest.updatedTimestamp ?? latest.timestamp,
      updatedAtSgt: formatReadableSgt(latest.updatedTimestamp ?? latest.timestamp),
      national: {
        psi24hr: nationalPsi,
        pm25OneHr: average(REGION_KEYS.map((k) => r.pm25_twenty_four_hourly[k] ?? 0)),
        pm25SubIndex: Math.max(...REGION_KEYS.map((k) => r.pm25_sub_index[k] ?? 0)),
        pm10SubIndex: Math.max(...REGION_KEYS.map((k) => r.pm10_sub_index[k] ?? 0)),
        so2SubIndex: Math.max(...REGION_KEYS.map((k) => r.so2_sub_index[k] ?? 0)),
        coSubIndex: Math.max(...REGION_KEYS.map((k) => r.co_sub_index[k] ?? 0)),
        o3SubIndex: Math.max(...REGION_KEYS.map((k) => r.o3_sub_index[k] ?? 0)),
        no2OneHrMax: Math.max(...REGION_KEYS.map((k) => r.no2_one_hour_max[k] ?? 0)),
        delta24hr: nationalPsi - earliestNationalPsi,
      },
      regions: regionReadings,
      hourlySeries,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream error';
    sendJson(res, 502, {
      ok: false,
      error: 'Unable to retrieve live PSI readings from data.gov.sg.',
      code: message.startsWith('UPSTREAM_') ? message : 'UPSTREAM_UNAVAILABLE',
    });
  }
}
