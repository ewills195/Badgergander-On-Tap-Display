import { BeerGlassIcon } from './BeerGlassIcon';
import {
  formatShortDate,
  getAbv,
  getBatchName,
  getIbu,
  getSrm,
  getStyleName,
} from '../services/brewfatherApi';
import type { BrewfatherBatch } from '../types/brewfather';

interface PlanningCardProps {
  batch: BrewfatherBatch;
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

export function PlanningCard({ batch, onSelectBatch }: PlanningCardProps) {
  const name = getBatchName(batch);
  const style = getStyleName(batch);
  const abv = getAbv(batch);
  const ibu = getIbu(batch);
  const srm = getSrm(batch);
  const primaryYeast = batch.recipe?.yeasts?.[0];

  const isBrewing = batch.status === 'Brewing';

  return (
    <button
      type="button"
      onClick={() => onSelectBatch(batch)}
      className={`group flex w-full text-left flex-col justify-between rounded-xl border bg-slate-900/75 px-3 py-2.5 xl:px-4 xl:py-3.5 backdrop-blur-md transition-colors cursor-pointer ${
        isBrewing
          ? 'border-emerald-400/35 hover:border-emerald-400/60'
          : 'border-white/12 hover:border-violet-400/45'
      }`}
    >
      <div className="flex items-center gap-2 xl:gap-3 mb-2 xl:mb-3">
        <BeerGlassIcon srm={srm} className="w-5 h-7 xl:w-6 xl:h-9 shrink-0 opacity-95" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm xl:text-lg font-extrabold text-white tracking-tight leading-tight truncate group-hover:text-violet-200 transition-colors">
            {name}
          </h3>
          <p className="mt-0.5 text-[11px] xl:text-sm text-slate-400 truncate">
            <span className="text-violet-300 font-semibold">{style}</span>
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

      <div className="grid grid-cols-3 divide-x divide-white/12 border-t border-white/10 pt-2 text-center">
        <div className="px-1 xl:px-1.5">
          <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Brew Date
          </div>
          <div className="mt-0.5 text-xs xl:text-base font-bold text-white font-mono leading-tight">
            {batch.brewDate ? formatShortDate(batch.brewDate) : 'TBD'}
          </div>
          <div
            className={`text-[10px] xl:text-[11px] font-medium mt-0.5 truncate ${
              isBrewing ? 'text-emerald-400 font-semibold' : 'text-violet-300'
            }`}
          >
            {getRelativeBrewTiming(batch)}
          </div>
        </div>

        <div className="px-1 xl:px-1.5">
          <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Est. ABV
          </div>
          <div className="mt-0.5 text-xs xl:text-base font-bold text-white font-mono leading-tight">
            {abv != null ? `${abv.toFixed(1)}%` : '—'}
          </div>
          <div className="text-[10px] xl:text-[11px] text-slate-400 font-mono mt-0.5">
            {ibu != null ? `${Math.round(ibu)} IBU` : '—'}
          </div>
        </div>

        <div className="px-1 xl:px-1.5 min-w-0">
          <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {primaryYeast ? 'Yeast' : 'SRM'}
          </div>
          <div className="mt-0.5 text-[11px] xl:text-sm font-semibold text-slate-100 truncate">
            {primaryYeast ? primaryYeast.name : srm != null ? srm.toFixed(1) : '—'}
          </div>
          {primaryYeast?.productId && (
            <div className="text-[10px] xl:text-[11px] text-slate-400 font-mono mt-0.5 truncate">
              {primaryYeast.productId}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
