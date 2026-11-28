import { BeerGlassIcon } from './BeerGlassIcon';
import {
  daysElapsedSince,
  getAbv,
  getBatchName,
  getIbu,
  getSrm,
  getStyleName,
} from '../services/brewfatherApi';
import type { BrewfatherBatch } from '../types/brewfather';

interface OnDeckCardProps {
  batch: BrewfatherBatch;
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

export function OnDeckCard({ batch, onSelectBatch }: OnDeckCardProps) {
  const name = getBatchName(batch);
  const style = getStyleName(batch);
  const abv = getAbv(batch);
  const ibu = getIbu(batch);
  const srm = getSrm(batch);
  const daysIn = daysElapsedSince(batch.brewDate);

  return (
    <article
      onClick={() => onSelectBatch(batch)}
      className="group flex items-center justify-between gap-4 rounded-xl border border-amber-400/20 bg-slate-900/72 px-4 py-3 backdrop-blur-md hover:border-amber-400/45 transition-colors cursor-pointer"
    >
      {/* High-Level Identity */}
      <div className="flex items-center gap-3 min-w-0">
        <BeerGlassIcon srm={srm} className="w-7 h-10 shrink-0 opacity-95" />
        <div className="min-w-0">
          <h3 className="text-base xl:text-lg font-extrabold text-white tracking-tight leading-tight truncate group-hover:text-amber-100 transition-colors">
            {name}
          </h3>
          <p className="mt-0.5 text-xs xl:text-sm text-slate-400 truncate">
            <span className="text-amber-300 font-semibold">{style}</span>
            {batch.batchNo != null && (
              <>
                <span aria-hidden="true" className="mx-1.5 text-slate-600">
                  ·
                </span>
                <span className="font-mono text-slate-300">
                  Batch #{batch.batchNo}
                </span>
              </>
            )}
            <span aria-hidden="true" className="mx-1.5 text-slate-600">
              ·
            </span>
            <span className="text-slate-300">
              Conditioning{daysIn != null ? ` (Day ${daysIn})` : ''}
            </span>
          </p>
        </div>
      </div>

      {/* High-Level Stats Only */}
      <div className="flex items-center divide-x divide-white/12 shrink-0 text-center">
        <div className="pr-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            ABV
          </div>
          <div className="text-base xl:text-lg font-extrabold text-white font-mono leading-tight">
            {abv != null ? `${abv.toFixed(1)}%` : '—'}
          </div>
        </div>
        <div className="px-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            IBU
          </div>
          <div className="text-base xl:text-lg font-extrabold text-white font-mono leading-tight">
            {ibu != null ? Math.round(ibu) : '—'}
          </div>
        </div>
        <div className="pl-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            SRM
          </div>
          <div className="text-base xl:text-lg font-extrabold text-white font-mono leading-tight">
            {srm != null ? srm.toFixed(1) : '—'}
          </div>
        </div>
      </div>
    </article>
  );
}
