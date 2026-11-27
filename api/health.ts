import type { IncomingMessage, ServerResponse } from 'node:http';

const DATA_GOV_SG_PSI_ENDPOINT =
  'https://api-open.data.gov.sg/v2/real-time/api/psi';

interface ServerlessRequest extends IncomingMessage {
  query?: Record<string, unknown>;
}

interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => { json?: (body: unknown) => unknown } & ServerlessResponse;
  json?: (body: unknown) => unknown;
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

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  res.setHeader('Cache-Control', 'no-store');

  let probeUpstream = false;
  if (req.query?.probe === '1') {
    probeUpstream = true;
  } else if (req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      probeUpstream = parsed.searchParams.get('probe') === '1';
    } catch {
      probeUpstream = false;
    }
  }

  let upstreamReachable: boolean | undefined;
  if (probeUpstream) {
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      const apiKey = process.env.DATA_GOV_SG_API_KEY?.trim();
      if (apiKey) {
        headers['x-api-key'] = apiKey;
      }

      const upstreamRes = await fetch(DATA_GOV_SG_PSI_ENDPOINT, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(5000),
      });
      upstreamReachable = upstreamRes.ok;
    } catch {
      upstreamReachable = false;
    }
  }

  sendJson(res, 200, {
    ok: true,
    service: 'sg-hazewatch-api',
    timestamp: new Date().toISOString(),
    endpoint: DATA_GOV_SG_PSI_ENDPOINT,
    ...(probeUpstream ? { upstreamReachable } : {}),
  });
}
