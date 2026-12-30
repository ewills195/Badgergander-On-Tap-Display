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
  layout?: 'row' | 'grid';
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

function getRelativeBrewTiming(batch: BrewfatherBatch, short = false): string {
  if (batch.status === 'Brewing') return short ? 'Brewing' : 'Brewing today';
  if (!batch.brewDate) return 'Planned';
  const diffDays = Math.ceil((batch.brewDate - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Planned';
  if (diffDays === 0) return 'Brew day';
  if (diffDays === 1) return 'Tomorrow';
  return short ? `In ${diffDays}d` : `In ${diffDays} days`;
}

export function PlanningCard({
  batch,
  layout = 'grid',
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

  const containerBorder = isBrewing
    ? 'border-emerald-400/35 hover:border-emerald-400/60'
    : 'border-white/12 hover:border-violet-400/45';

  if (layout === 'row') {
    return (
      <button
        type="button"
        onClick={() => onSelectBatch(batch)}
        className={`tap-card group relative flex w-full overflow-hidden text-left items-center justify-between gap-3 xl:gap-4 rounded-xl border bg-slate-900/75 px-3 py-2 xl:px-4 xl:py-2.5 backdrop-blur-md shadow-[0_8px_24px_-12px_rgba(0,0,0,0.7)] transition-all duration-200 hover:bg-slate-900/85 cursor-pointer ${containerBorder}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${
            isBrewing ? 'via-emerald-300/30' : 'via-white/18'
          }`}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            background: `radial-gradient(ellipse 40% 100% at 6% 50%, ${srmHex}20, transparent 70%)`,
          }}
        />

        <div className="relative z-10 flex items-center gap-2 xl:gap-3 min-w-0 flex-1">
          <BeerGlassIcon
            srm={srm}
            style={style}
            className="w-5 h-7 xl:w-6 xl:h-8 shrink-0 opacity-95 drop-shadow-[0_3px_6px_rgba(0,0,0,0.4)]"
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm xl:text-lg font-extrabold text-white tracking-tight leading-tight break-words group-hover:text-violet-200 transition-colors">
              {name}
            </h3>
            <p className="mt-0.5 text-[11px] xl:text-sm text-slate-400 truncate">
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

        <div className="relative z-10 flex items-center divide-x divide-white/10 shrink-0 text-center">
          <div className="pr-2.5 xl:pr-3.5">
            <div className="text-[8.5px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">
              Brew Date
            </div>
            <div className="mt-0.5 text-xs xl:text-[15px] font-bold text-white font-mono leading-tight whitespace-nowrap">
              {batch.brewDate ? formatShortDate(batch.brewDate) : 'TBD'}
            </div>
            <div
              className={`text-[10px] xl:text-[11px] font-medium leading-tight whitespace-nowrap inline-flex items-center justify-center gap-1 ${
                isBrewing ? 'text-emerald-400 font-semibold' : 'text-violet-300'
              }`}
            >
              {isBrewing && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              )}
              {getRelativeBrewTiming(batch)}
            </div>
          </div>

          <div className="px-2.5 xl:px-3.5">
            <div className="text-[8.5px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">
              Est. ABV
            </div>
            <div className="mt-0.5 text-xs xl:text-[15px] font-bold text-white font-mono leading-tight whitespace-nowrap">
              {abv != null ? `${abv.toFixed(1)}%` : '—'}
            </div>
            <div className="text-[10px] xl:text-[11px] text-slate-400 font-mono leading-tight whitespace-nowrap">
              {ibu != null ? `${Math.round(ibu)} IBU` : '—'}
            </div>
          </div>

          <div className="pl-2.5 xl:pl-3.5 max-w-[140px] xl:max-w-[180px] min-w-0">
            <div className="text-[8.5px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">
              {primaryYeast ? 'Yeast' : 'SRM'}
            </div>
            <div className="mt-0.5 text-[11px] xl:text-sm font-semibold text-slate-100 leading-tight truncate">
              {primaryYeast ? primaryYeast.name : srm != null ? srm.toFixed(1) : '—'}
            </div>
            {primaryYeast?.productId && (
              <div className="text-[10px] xl:text-[11px] text-slate-400 font-mono leading-tight truncate">
                {primaryYeast.productId}
              </div>
            )}
          </div>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelectBatch(batch)}
      className={`tap-card group relative flex w-full overflow-hidden text-left flex-col justify-between rounded-xl border bg-slate-900/75 px-2.5 py-1.5 xl:px-3.5 xl:py-2 backdrop-blur-md shadow-[0_8px_24px_-12px_rgba(0,0,0,0.7)] transition-all duration-200 hover:bg-slate-900/85 cursor-pointer ${containerBorder}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${
          isBrewing ? 'via-emerald-300/30' : 'via-white/18'
        }`}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          background: `radial-gradient(ellipse 50% 80% at 8% 20%, ${srmHex}20, transparent 70%)`,
        }}
      />

      {/* Row 1: Beer identity + right-aligned Brew Date */}
      <div className="relative z-10 flex items-start justify-between gap-2 min-w-0">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          <BeerGlassIcon
            srm={srm}
            style={style}
            className="w-4 h-6 xl:w-5 xl:h-7 mt-0.5 shrink-0 opacity-95 drop-shadow-[0_3px_6px_rgba(0,0,0,0.4)]"
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-[13px] xl:text-[15px] font-extrabold text-white tracking-tight leading-tight break-words group-hover:text-violet-200 transition-colors">
              {name}
            </h3>
            <p className="text-[10.5px] xl:text-xs text-slate-400 truncate leading-tight mt-0.5">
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

        <div className="text-right shrink-0 pl-1">
          <div className="text-[11.5px] xl:text-sm font-bold text-white font-mono leading-tight whitespace-nowrap">
            {batch.brewDate ? formatShortDate(batch.brewDate) : 'TBD'}
          </div>
          <div
            className={`text-[9.5px] xl:text-[10.5px] font-medium leading-tight whitespace-nowrap inline-flex items-center justify-end gap-1 ${
              isBrewing ? 'text-emerald-400 font-semibold' : 'text-violet-300'
            }`}
          >
            {isBrewing && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            )}
            {getRelativeBrewTiming(batch, true)}
          </div>
        </div>
      </div>

      {/* Row 2: Compact inline metrics + yeast */}
      <div className="relative z-10 mt-1.5 pt-1 border-t border-white/10 flex items-center justify-between gap-2 text-[10.5px] xl:text-xs font-mono leading-tight">
        <span className="text-slate-200 whitespace-nowrap shrink-0">
          {abv != null ? `${abv.toFixed(1)}%` : '—'}
          <span aria-hidden="true" className="mx-1 text-slate-600">
            ·
          </span>
          <span className="text-slate-400">
            {ibu != null ? `${Math.round(ibu)} IBU` : '—'}
          </span>
        </span>

        <span className="text-slate-300 font-sans font-medium truncate min-w-0">
          {primaryYeast ? (
            <>
              {primaryYeast.name}
              {primaryYeast.productId &&
                !primaryYeast.name
                  .toLowerCase()
                  .includes(primaryYeast.productId.toLowerCase()) && (
                  <span className="ml-1 font-mono text-slate-400">
                    {primaryYeast.productId}
                  </span>
                )}
            </>
          ) : (
            <span className="font-mono text-slate-400">
              {srm != null ? `SRM ${srm.toFixed(1)}` : '—'}
            </span>
          )}
        </span>
      </div>
    </button>
  );
}
