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
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

export function FermentingCard({
  batch,
  readings,
  tempUnit,
  compact = false,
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
    <article className="flex flex-col justify-between rounded-xl xl:rounded-2xl border border-white/14 bg-slate-900/80 px-3 py-2 xl:px-4 xl:py-3 backdrop-blur-md">
      {/* Compact Header + Telemetry Strip */}
      <button
        type="button"
        onClick={() => onSelectBatch(batch)}
        className="group block w-full text-left cursor-pointer rounded-lg -mx-1 px-1 py-0.5 hover:bg-white/[0.025] transition-colors"
      >
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <div className="flex items-baseline gap-2 min-w-0 truncate">
            <h3 className="text-base xl:text-xl font-extrabold text-white tracking-tight leading-tight truncate group-hover:text-sky-200 transition-colors">
              {name}
            </h3>
            <span className="text-xs xl:text-sm text-slate-300 truncate shrink">
              <span className="text-sky-400 font-semibold">{style}</span>
              {batch.batchNo != null && (
                <>
                  <span aria-hidden="true" className="mx-1 text-slate-600">
                    ·
                  </span>
                  <span className="font-mono text-slate-300">
                    #{batch.batchNo}
                  </span>
                </>
              )}
              {daysIn != null && (
                <>
                  <span aria-hidden="true" className="mx-1 text-slate-600">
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
            <span className="inline-flex items-center gap-1.5 text-[11px] xl:text-xs font-mono font-semibold text-emerald-400 whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          )}
        </div>

        {/* Condensed 4-Column Instrument Strip */}
        <div className="grid grid-cols-4 divide-x divide-white/12 border-t border-white/10 pt-1.5 pb-1 text-center">
          <div className="px-1">
            <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              SG
            </div>
            <div className="text-base xl:text-xl font-extrabold text-white font-mono leading-tight">
              {latestSg != null ? latestSg.toFixed(3) : '—'}
            </div>
          </div>

          <div className="px-1">
            <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Temp
            </div>
            <div className="text-base xl:text-xl font-extrabold text-amber-400 font-mono leading-tight">
              {formatTemp(latestTemp, tempUnit)}
            </div>
          </div>

          <div className="px-1">
            <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Progress
            </div>
            <div className="text-base xl:text-xl font-extrabold text-sky-400 font-mono leading-tight">
              {progressPct != null ? `${progressPct.toFixed(0)}%` : '—'}
              {liveAbv != null && (
                <span className="ml-1 text-[10px] xl:text-xs font-semibold text-slate-400">
                  ({liveAbv.toFixed(1)}%)
                </span>
              )}
            </div>
          </div>

          <div className="px-1 flex flex-col justify-center">
            <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              OG → FG
            </div>
            <div className="text-xs xl:text-base font-bold text-slate-200 font-mono leading-tight whitespace-nowrap">
              {og != null ? og.toFixed(3) : '—'}
              <span className="mx-0.5 text-slate-500">→</span>
              {estFg != null ? estFg.toFixed(3) : '—'}
            </div>
          </div>
        </div>
      </button>

      {/* Dual-Axis Fermentation Curve */}
      <div>
        <FermentationChart
          readings={readings}
          og={og}
          estFg={estFg}
          tempUnit={tempUnit}
          compact={compact}
        />
      </div>
    </article>
  );
}
