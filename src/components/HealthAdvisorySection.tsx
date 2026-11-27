import { useState } from 'react';
import { PsiBandKey } from '../types/airQuality';
import { classifyPsiBand, PSI_BANDS } from '../utils/psiBands';

interface HealthAdvisorySectionProps {
  activePsi: number;
  zoneLabel: string;
}

const BAND_ORDER: PsiBandKey[] = [
  'good',
  'moderate',
  'unhealthy',
  'very_unhealthy',
  'hazardous',
];

export function HealthAdvisorySection({ activePsi, zoneLabel }: HealthAdvisorySectionProps) {
  const currentBand = classifyPsiBand(activePsi);
  const [previewBandKey, setPreviewBandKey] = useState<PsiBandKey | null>(null);

  const displayedBand = previewBandKey ? PSI_BANDS[previewBandKey] : currentBand;
  const isPreviewingOther = previewBandKey !== null && previewBandKey !== currentBand.key;

  return (
    <section
      id="advisory"
      aria-label="NEA Health Advisory Matrix"
      className="border border-slate-200 bg-white rounded-xl overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Public Health &amp; Activity Advisory
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Calibrated to NEA 24-hr PSI tiers · Currently reflecting{' '}
            <strong className="font-semibold text-slate-800">{zoneLabel}</strong> ({activePsi} PSI)
          </p>
        </div>

        {/* Interactive NEA Band Reference Selector */}
        <div
          role="group"
          aria-label="Inspect NEA PSI health advisory tier"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {BAND_ORDER.map((bandKey) => {
            const band = PSI_BANDS[bandKey];
            const isActive = displayedBand.key === bandKey;
            const isCurrentLive = currentBand.key === bandKey;

            return (
              <button
                key={bandKey}
                type="button"
                onClick={() =>
                  setPreviewBandKey(bandKey === currentBand.key ? null : bandKey)
                }
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span aria-hidden="true" className={`mr-1 ${band.textClass}`}>
                  {band.symbol}
                </span>
                {band.rangeLabel}
                {isCurrentLive ? ' · Active' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {isPreviewingOther && (
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-2 text-xs text-slate-600">
          <span>
            Previewing reference tier: <strong className="text-slate-900">{displayedBand.label} ({displayedBand.rangeLabel} PSI)</strong>
          </span>
          <button
            type="button"
            onClick={() => setPreviewBandKey(null)}
            className="font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700 cursor-pointer"
          >
            Return to Active ({currentBand.label})
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
            <span>Healthy Individuals</span>
            <span className={displayedBand.textClass}>
              {displayedBand.symbol} {displayedBand.label}
            </span>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
            {displayedBand.healthyGuidance}
          </p>
        </div>

        <div className="p-5">
          <div className="text-xs font-semibold text-slate-500">
            Elderly, Pregnant Women &amp; Children
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
            {displayedBand.sensitiveGuidance}
          </p>
        </div>

        <div className="p-5">
          <div className="text-xs font-semibold text-slate-500">
            Mask &amp; Indoor Air Guidance
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
            {displayedBand.maskGuidance}
          </p>
        </div>
      </div>
    </section>
  );
}
