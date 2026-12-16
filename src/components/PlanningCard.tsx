import { BeerGlassIcon } from './BeerGlassIcon';
import {
  formatShortDate,
  getAbv,
  getBatchName,
  getIbu,
  getSrm,
  getStyleName,
  srmToHex,
} from '../services/brewfatherApi';
import type { BrewfatherBatch } from '../types/brewfather';

interface PlanningCardProps {
  batch: BrewfatherBatch;
  compact?: boolean;
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

function getRelativeBrewTiming(batch: BrewfatherBatch): string {
  if (batch.status === 'Brewing') return 'Brewing today';
  if (!batch.brewDate) return 'Planned';
  const diffDays = Math.ceil((batch.brewDate - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Planned';
  if (diffDays === 0) return 'Brew day';
  if (diffDays === 1) return 'Tomorrow';
  return `In ${diffDays} days`;
}

export function PlanningCard({
  batch,
  compact = false,
  onSelectBatch,
}: PlanningCardProps) {
  const name = getBatchName(batch);
  const style = getStyleName(batch);
  const abv = getAbv(batch);
  const ibu = getIbu(batch);
  const srm = getSrm(batch);
  const srmHex = srmToHex(srm);
  const primaryYeast = batch.recipe?.yeasts?.[0];

  const isBrewing = batch.status === 'Brewing';

  return (
    <button
      type="button"
      onClick={() => onSelectBatch(batch)}
      className={`tap-card group relative flex w-full overflow-hidden text-left flex-col justify-between rounded-xl border bg-slate-900/78 ${
        compact ? 'px-3 py-2.5' : 'px-4 py-3'
      } backdrop-blur-md shadow-[0_8px_24px_-12px_rgba(0,0,0,0.7)] transition-all duration-200 hover:bg-slate-900/86 cursor-pointer ${
        isBrewing
          ? 'border-emerald-400/35 hover:border-emerald-400/60'
          : 'border-white/12 hover:border-violet-400/45'
      }`}
    >
      {/* Top specular highlight */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${
          isBrewing ? 'via-emerald-300/30' : 'via-white/18'
        }`}
      />
      {/* Subtle SRM ambient wash */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          background: `radial-gradient(ellipse 50% 80% at 8% 20%, ${srmHex}20, transparent 70%)`,
        }}
      />

      <div
        className={`relative z-10 flex items-center gap-2.5 ${
          compact ? 'mb-2' : 'mb-2.5'
        }`}
      >
        <BeerGlassIcon
          srm={srm}
          style={style}
          className="w-6 h-8 shrink-0 opacity-95 drop-shadow-[0_3px_6px_rgba(0,0,0,0.4)]"
        />
        <div className="min-w-0 flex-1">
          <h3
            className={`${
              compact ? 'text-[15px]' : 'text-base'
            } font-extrabold text-white tracking-tight leading-tight truncate group-hover:text-violet-200 transition-colors`}
          >
            {name}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400 truncate">
            <span
              className={`font-semibold ${
                isBrewing ? 'text-emerald-300' : 'text-violet-300'
              }`}
            >
              {style}
            </span>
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
          </p>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-2 text-center">
        <div className="px-1">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            Brew Date
          </div>
          <div className="mt-0.5 text-sm font-bold text-white font-mono leading-tight">
            {batch.brewDate ? formatShortDate(batch.brewDate) : 'TBD'}
          </div>
          <div
            className={`text-[10px] font-medium mt-0.5 truncate inline-flex items-center justify-center gap-1 ${
              isBrewing ? 'text-emerald-400 font-semibold' : 'text-violet-300'
            }`}
          >
            {isBrewing && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            )}
            {getRelativeBrewTiming(batch)}
          </div>
        </div>

        <div className="px-1">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            Est. ABV
          </div>
          <div className="mt-0.5 text-sm font-bold text-white font-mono leading-tight">
            {abv != null ? `${abv.toFixed(1)}%` : '—'}
          </div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
            {ibu != null ? `${Math.round(ibu)} IBU` : '—'}
          </div>
        </div>

        <div className="px-1 min-w-0">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            {primaryYeast ? 'Yeast' : 'SRM'}
          </div>
          <div className="mt-0.5 text-xs font-semibold text-slate-100 truncate">
            {primaryYeast ? primaryYeast.name : srm != null ? srm.toFixed(1) : '—'}
          </div>
          {primaryYeast?.productId && (
            <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
              {primaryYeast.productId}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
