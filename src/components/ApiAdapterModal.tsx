import { RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiHealthResponse, fetchApiHealth } from '../services/psiService';

interface ApiAdapterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ApiAdapterModal({ isOpen, onClose }: ApiAdapterModalProps) {
  const [health, setHealth] = useState<ApiHealthResponse | null>(null);
  const [probing, setProbing] = useState(false);
  const [probeError, setProbeError] = useState<string | null>(null);

  const runProbe = async () => {
    setProbing(true);
    setProbeError(null);
    try {
      const res = await fetchApiHealth(true);
      setHealth(res);
    } catch (err) {
      setProbeError(err instanceof Error ? err.message : 'Unable to reach /api/health');
    } finally {
      setProbing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      runProbe();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-adapter-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="api-adapter-title" className="font-display text-base font-semibold text-slate-900">
              Serverless API Endpoints
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Connected to data.gov.sg via root-level /api/health.ts and /api/psi.ts
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close serverless API inspector"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4 text-xs text-slate-700">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="font-semibold text-slate-900">/api/psi</div>
              <p className="mt-1 text-slate-600 leading-relaxed">
                Proxies &amp; normalizes 24-hour PSI and regional sub-indices from <code className="font-mono text-slate-800">api-open.data.gov.sg/v2/real-time/api/psi</code>.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="font-semibold text-slate-900">/api/health</div>
              <p className="mt-1 text-slate-600 leading-relaxed">
                Reports service status and supports <code className="font-mono text-slate-800">?probe=1</code> upstream reachability verification.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="font-semibold text-slate-900">Live Health Check (/api/health?probe=1)</div>
              <button
                type="button"
                onClick={runProbe}
                disabled={probing}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${probing ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{probing ? 'Checking...' : 'Re-check'}</span>
              </button>
            </div>

            {probeError ? (
              <p className="mt-2 text-rose-700 font-medium">{probeError}</p>
            ) : health ? (
              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3">
                <div>
                  <dt className="text-slate-500">API Handler</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-emerald-700">
                    {health.ok ? '● Ready' : '✖ Error'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">data.gov.sg Upstream</dt>
                  <dd
                    className={`mt-0.5 font-mono font-semibold ${
                      health.upstreamReachable ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {health.upstreamReachable ? '● Reachable' : '▲ Unreachable'}
                  </dd>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <dt className="text-slate-500">Checked At</dt>
                  <dd className="mt-0.5 font-mono text-slate-800 tabular-nums">
                    {new Date(health.timestamp).toLocaleTimeString('en-SG', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                      hour12: false,
                    })}{' '}
                    SGT
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-2 text-slate-500">Checking serverless endpoint...</p>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
