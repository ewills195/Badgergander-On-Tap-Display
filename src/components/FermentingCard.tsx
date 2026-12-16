import { FermentationChart } from './FermentationChart';
import {
  calcLiveAbv,
  calcTargetAttenuationProgress,
  daysElapsedSince,
  formatTemp,
  getBatchName,
  getEstFg,
  getOg,
  getStyleName,
} from '../services/brewfatherApi';
import type {
  BrewfatherBatch,
  BrewfatherReading,
  TempUnit,
} from '../types/brewfather';

interface FermentingCardProps {
  batch: BrewfatherBatch;
  readings: BrewfatherReading[];
  tempUnit: TempUnit;
  compact?: boolean;
  chartHeight?: number;
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

export function FermentingCard({
  batch,
  readings,
  tempUnit,
  compact = false,
  chartHeight,
  onSelectBatch,
}: FermentingCardProps) {
  const name = getBatchName(batch);
  const style = getStyleName(batch);
  const og = getOg(batch);
  const estFg = getEstFg(batch);

  const latestReading =
    readings.length > 0 ? readings[readings.length - 1] : null;
  const latestSg =
    latestReading?.sg != null ? latestReading.sg : batch.measuredFg ?? null;
  const latestTemp = latestReading?.temp ?? null;

  // Live indicator only when a telemetry device pushed data within the last 60 minutes
  const isLive =
    latestReading != null &&
    latestReading.time > 0 &&
    Date.now() - latestReading.time <= 3600 * 1000;

  const progressPct = calcTargetAttenuationProgress(og, latestSg, estFg);
  const liveAbv = calcLiveAbv(og, latestSg);
  const daysIn = daysElapsedSince(batch.fermentationStartDate || batch.brewDate);

  return (
    <article
      className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/12 bg-slate-900/80 ${
        compact ? 'px-4 py-2.5' : 'px-4.5 py-3.5'
      } backdrop-blur-md shadow-[0_12px_32px_-14px_rgba(0,0,0,0.78)]`}
    >
      {/* Top-edge specular highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/25 to-transparent"
      />
      {/* Subtle cool telemetry ambient glow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 45% at 85% 0%, rgba(56,189,248,0.09), transparent 70%)',
        }}
      />

      {/* Compact Header + Telemetry Strip */}
      <button
        type="button"
        onClick={() => onSelectBatch(batch)}
        className="relative z-10 group block w-full text-left cursor-pointer rounded-lg -mx-1 px-1 py-0.5 hover:bg-white/[0.03] transition-colors"
      >
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <div className="flex items-baseline gap-2.5 min-w-0 truncate">
            <h3
              className={`${
                compact ? 'text-lg' : 'text-xl'
              } font-extrabold text-white tracking-tight leading-tight truncate group-hover:text-sky-200 transition-colors`}
            >
              {name}
            </h3>
            <span className="text-[13px] text-slate-300 truncate shrink">
              <span className="text-sky-400 font-semibold">{style}</span>
              {batch.batchNo != null && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-slate-600">
                    ·
                  </span>
                  <span className="font-mono text-slate-300">
                    #{batch.batchNo}
                  </span>
                </>
              )}
              {daysIn != null && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-slate-600">
                    ·
                  </span>
                  <span className="font-mono text-slate-200 font-semibold">
                    Day {daysIn}
                  </span>
                </>
              )}
            </span>
          </div>

          {isLive && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/25 text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          )}
        </div>

        {/* Condensed 4-Column Instrument Strip */}
        <div className="grid grid-cols-4 divide-x divide-white/10 border-t border-white/10 pt-1.5 pb-1 text-center">
          <div className="px-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              SG
            </div>
            <div
              className={`${
                compact ? 'text-lg' : 'text-xl'
              } font-extrabold text-white font-mono leading-tight`}
            >
              {latestSg != null ? latestSg.toFixed(3) : '—'}
            </div>
          </div>

          <div className="px-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Temp
            </div>
            <div
              className={`${
                compact ? 'text-lg' : 'text-xl'
              } font-extrabold text-amber-400 font-mono leading-tight`}
            >
              {formatTemp(latestTemp, tempUnit)}
            </div>
          </div>

          <div className="px-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Progress
            </div>
            <div
              className={`${
                compact ? 'text-lg' : 'text-xl'
              } font-extrabold text-sky-400 font-mono leading-tight`}
            >
              {progressPct != null ? `${progressPct.toFixed(0)}%` : '—'}
              {liveAbv != null && (
                <span className="ml-1 text-xs font-semibold text-slate-400">
                  ({liveAbv.toFixed(1)}%)
                </span>
              )}
            </div>
          </div>

          <div className="px-1 flex flex-col justify-center">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              OG → FG
            </div>
            <div
              className={`${
                compact ? 'text-sm' : 'text-base'
              } font-bold text-slate-200 font-mono leading-tight whitespace-nowrap`}
            >
              {og != null ? og.toFixed(3) : '—'}
              <span className="mx-0.5 text-slate-500">→</span>
              {estFg != null ? estFg.toFixed(3) : '—'}
            </div>
          </div>
        </div>

        {/* Sleek Attenuation Progress Bar */}
        {progressPct != null && (
          <div
            className="mt-1.5 mb-0.5 h-1.5 w-full rounded-full bg-slate-950/90 border border-white/8 overflow-hidden"
            aria-label={`Fermentation attenuation ${progressPct.toFixed(0)}%`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400 shadow-[0_0_12px_rgba(56,189,248,0.55)] transition-all duration-500"
              style={{ width: `${Math.max(4, Math.min(100, progressPct))}%` }}
            />
          </div>
        )}
      </button>

      {/* Dual-Axis Fermentation Curve */}
      <div className="relative z-10">
        <FermentationChart
          readings={readings}
          og={og}
          estFg={estFg}
          tempUnit={tempUnit}
          compact={compact}
          chartHeight={chartHeight}
        />
      </div>
    </article>
  );
}
