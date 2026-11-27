import { Check, Copy, X } from 'lucide-react';
import { useState } from 'react';

interface ApiAdapterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ADAPTER_SNIPPET = `// Drop-in adapter for NEA Real-Time PSI & PM2.5 via data.gov.sg v2
export async function fetchSingaporeAirQuality(): Promise<PsiScenario> {
  const [psiRes, pm25Res] = await Promise.all([
    fetch('https://api-open.data.gov.sg/v2/real-time/api/psi'),
    fetch('https://api-open.data.gov.sg/v2/real-time/api/pm25'),
  ]);

  if (!psiRes.ok || !pm25Res.ok) {
    throw new Error('Failed to fetch NEA air quality readings');
  }

  const [psiJson, pm25Json] = await Promise.all([psiRes.json(), pm25Res.json()]);
  const latestPsi = psiJson.data.items[0];
  const latestPm25 = pm25Json.data.items[0];

  // Map latestPsi.readings.psi_twenty_four_hourly & latestPm25.readings.pm25_one_hourly
  // directly into PsiScenario.regions[regionId].current
  return mapNeaPayloadToScenario(latestPsi, latestPm25);
}`;

export function ApiAdapterModal({ isOpen, onClose }: ApiAdapterModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ADAPTER_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted frames; ignore silently
    }
  };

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
              API Integration Readiness (data.gov.sg v2)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Frontend data structures mirror Singapore NEA&apos;s real-time PSI and PM2.5 endpoints
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close API integration guide"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4 text-xs text-slate-700">
          <p className="leading-relaxed">
            Currently running local scenario datasets from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-900">src/data/mockPsiScenarios.ts</code>. When you are ready to connect live NEA telemetry, replace the scenario loader in <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-900">App.tsx</code> with the typed adapter below:
          </p>

          <div className="relative rounded-lg border border-slate-200 bg-slate-950 p-4 text-slate-100">
            <button
              type="button"
              onClick={handleCopy}
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy Stub</span>
                </>
              )}
            </button>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-200 pr-20">
              <code>{ADAPTER_SNIPPET}</code>
            </pre>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="font-semibold text-slate-900">PSI Endpoint</div>
              <div className="mt-1 font-mono text-[11px] text-slate-600 break-all">
                api-open.data.gov.sg/v2/real-time/api/psi
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="font-semibold text-slate-900">PM2.5 Hourly Endpoint</div>
              <div className="mt-1 font-mono text-[11px] text-slate-600 break-all">
                api-open.data.gov.sg/v2/real-time/api/pm25
              </div>
            </div>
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
