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
  compact?: boolean;
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

export function OnDeckCard({
  batch,
  compact = false,
  onSelectBatch,
}: OnDeckCardProps) {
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
      className={`tap-card group relative flex w-full overflow-hidden text-left items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-slate-900/76 ${
        compact ? 'px-3 py-2' : 'px-4 py-2.5'
      } backdrop-blur-md shadow-[0_8px_22px_-12px_rgba(0,0,0,0.7)] hover:border-amber-400/45 hover:bg-slate-900/85 transition-all duration-200 cursor-pointer`}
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
      <div className="relative z-10 flex items-center gap-2.5 min-w-0">
        <BeerGlassIcon
          srm={srm}
          style={style}
          className="w-6 h-9 shrink-0 opacity-95 drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]"
        />
        <div className="min-w-0">
          <h3
            className={`${
              compact ? 'text-[15px]' : 'text-base'
            } font-extrabold text-white tracking-tight leading-tight truncate group-hover:text-amber-100 transition-colors`}
          >
            {name}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400 truncate">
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
              {daysIn != null ? `Day ${daysIn}` : 'Conditioning'}
            </span>
          </p>
        </div>
      </div>

      {/* High-Level Stats */}
      <div className="relative z-10 flex items-center divide-x divide-white/10 shrink-0 text-center">
        <div className="pr-2.5">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            ABV
          </div>
          <div className="text-sm font-extrabold text-white font-mono leading-tight">
            {abv != null ? `${abv.toFixed(1)}%` : '—'}
          </div>
        </div>
        <div className="px-2.5">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            IBU
          </div>
          <div className="text-sm font-extrabold text-white font-mono leading-tight">
            {ibu != null ? Math.round(ibu) : '—'}
          </div>
        </div>
        {!compact && (
          <div className="pl-2.5">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
              SRM
            </div>
            <div className="text-sm font-extrabold text-white font-mono leading-tight">
              {srm != null ? srm.toFixed(1) : '—'}
            </div>
          </div>
        )}
      </div>
    </button>
  );
}
