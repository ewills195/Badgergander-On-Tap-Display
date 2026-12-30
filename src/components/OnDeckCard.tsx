import { BeerGlassIcon } from './BeerGlassIcon';
import {
  daysElapsedSince,
  getAbv,
  getBatchName,
  getIbu,
  getSrm,
  getStyleName,
  srmToHex,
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
  const srmHex = srmToHex(srm);
  const daysIn = daysElapsedSince(batch.brewDate);

  return (
    <button
      type="button"
      onClick={() => onSelectBatch(batch)}
      className="tap-card group relative flex w-full overflow-hidden text-left items-center justify-between gap-2.5 xl:gap-4 rounded-xl border border-amber-400/20 bg-slate-900/72 px-3 py-2 xl:px-4 xl:py-3 backdrop-blur-md shadow-[0_8px_24px_-12px_rgba(0,0,0,0.7)] hover:border-amber-400/45 hover:bg-slate-900/82 transition-all duration-200 cursor-pointer"
    >
      {/* Top specular highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/20 to-transparent"
      />
      {/* Subtle SRM ambient wash */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background: `radial-gradient(ellipse 40% 100% at 4% 50%, ${srmHex}22, transparent 70%)`,
        }}
      />

      {/* High-Level Identity */}
      <div className="relative z-10 flex items-center gap-2.5 xl:gap-3 min-w-0 flex-1">
        <BeerGlassIcon
          srm={srm}
          style={style}
          className="w-6 h-8 xl:w-7 xl:h-10 shrink-0 opacity-95 drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]"
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm xl:text-lg font-extrabold text-white tracking-tight leading-tight break-words group-hover:text-amber-100 transition-colors">
            {name}
          </h3>
          <p className="mt-0.5 text-[11px] xl:text-sm text-slate-400 truncate">
            <span className="text-amber-300 font-semibold">{style}</span>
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
            <span aria-hidden="true" className="mx-1 text-slate-600">
              ·
            </span>
            <span className="text-slate-300">
              Conditioning{daysIn != null ? ` (Day ${daysIn})` : ''}
            </span>
          </p>
        </div>
      </div>

      {/* High-Level Stats Only */}
      <div className="relative z-10 flex items-center divide-x divide-white/10 shrink-0 text-center">
        <div className="pr-2 xl:pr-3">
          <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            ABV
          </div>
          <div className="text-sm xl:text-lg font-extrabold text-white font-mono leading-tight">
            {abv != null ? `${abv.toFixed(1)}%` : '—'}
          </div>
        </div>
        <div className="px-2 xl:px-3">
          <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            IBU
          </div>
          <div className="text-sm xl:text-lg font-extrabold text-white font-mono leading-tight">
            {ibu != null ? Math.round(ibu) : '—'}
          </div>
        </div>
        <div className="pl-2 xl:pl-3">
          <div className="text-[9px] xl:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            SRM
          </div>
          <div className="text-sm xl:text-lg font-extrabold text-white font-mono leading-tight">
            {srm != null ? srm.toFixed(1) : '—'}
          </div>
        </div>
      </div>
    </button>
  );
}
