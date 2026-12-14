import { BeerGlassIcon } from './BeerGlassIcon';
import {
  formatShortDate,
  getAbv,
  getBatchName,
  getEstFg,
  getIbu,
  getOg,
  getSrm,
  getStyleName,
} from '../services/brewfatherApi';
import type { BrewfatherBatch } from '../types/brewfather';

interface TapCardProps {
  batch: BrewfatherBatch;
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

function formatFermentables(batch: BrewfatherBatch): string | null {
  const list = batch.recipe?.fermentables;
  if (!list || list.length === 0) return null;

  const sorted = [...list].sort(
    (a, b) => (b.percentage ?? b.amount ?? 0) - (a.percentage ?? a.amount ?? 0)
  );
  return sorted
    .slice(0, 5)
    .map((f) =>
      f.percentage != null ? `${f.name} (${Math.round(f.percentage)}%)` : f.name
    )
    .join(', ');
}

function formatHops(batch: BrewfatherBatch): string | null {
  const list = batch.recipe?.hops;
  if (!list || list.length === 0) return null;

  const seen = new Set<string>();
  const uniqueNames: string[] = [];
  for (const h of list) {
    const clean = h.name?.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueNames.push(clean);
    }
  }
  return uniqueNames.length > 0 ? uniqueNames.join(', ') : null;
}

function formatYeast(batch: BrewfatherBatch): string | null {
  const list = batch.recipe?.yeasts;
  if (!list || list.length === 0) return null;

  return list
    .map((y) => {
      const meta = [y.laboratory, y.productId].filter(Boolean).join(' ');
      return meta ? `${y.name} (${meta})` : y.name;
    })
    .join(', ');
}

export function TapCard({ batch, onSelectBatch }: TapCardProps) {
  const name = getBatchName(batch);
  const style = getStyleName(batch);
  const abv = getAbv(batch);
  const ibu = getIbu(batch);
  const srm = getSrm(batch);
  const og = getOg(batch);
  const fg = batch.measuredFg ?? getEstFg(batch);
  const packagedDate = batch.bottlingDate || batch.brewDate;

  const malts = formatFermentables(batch);
  const hops = formatHops(batch);
  const yeast = formatYeast(batch);
  const hasIngredients = Boolean(malts || hops || yeast);

  const notes =
    batch.tastingNotes?.trim() ||
    batch.batchNotes?.trim() ||
    batch.recipe?.notes?.trim() ||
    null;

  return (
    <button
      type="button"
      onClick={() => onSelectBatch(batch)}
      className="group relative flex w-full flex-col text-left rounded-xl xl:rounded-2xl border border-white/14 bg-slate-900/80 px-3 py-2.5 xl:px-5 xl:py-4 backdrop-blur-md transition-colors hover:border-rose-400/45 cursor-pointer"
    >
      {/* Top Row: Identity (Left) + Primary Beer Stats (Right) */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 xl:gap-3.5 min-w-0">
          <BeerGlassIcon srm={srm} className="w-7 h-10 xl:w-9 xl:h-12 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-base xl:text-[1.45rem] font-extrabold text-white tracking-tight leading-tight truncate group-hover:text-rose-100 transition-colors">
              {name}
            </h3>
            <p className="mt-0.5 text-xs xl:text-[15px] text-slate-300 truncate">
              <span className="text-rose-300 font-semibold">{style}</span>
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
              {packagedDate && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-slate-600">
                    ·
                  </span>
                  <span className="font-mono text-slate-400 text-[11px] xl:text-sm">
                    {formatShortDate(packagedDate)}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Beer Stats Strip */}
        <div className="flex items-center divide-x divide-white/12 shrink-0">
          <div className="pr-2 xl:pr-3.5 text-center">
            <div className="text-[9px] xl:text-[11px] font-semibold tracking-wider uppercase text-slate-400">
              ABV
            </div>
            <div className="text-base xl:text-2xl font-extrabold text-white font-mono leading-tight">
              {abv != null ? `${abv.toFixed(1)}%` : '—'}
            </div>
          </div>

          <div className="px-2 xl:px-3.5 text-center">
            <div className="text-[9px] xl:text-[11px] font-semibold tracking-wider uppercase text-slate-400">
              IBU
            </div>
            <div className="text-base xl:text-2xl font-extrabold text-white font-mono leading-tight">
              {ibu != null ? Math.round(ibu) : '—'}
            </div>
          </div>

          <div className="pl-2 xl:px-3.5 text-center">
            <div className="text-[9px] xl:text-[11px] font-semibold tracking-wider uppercase text-slate-400">
              SRM
            </div>
            <div className="text-base xl:text-2xl font-extrabold text-white font-mono leading-tight">
              {srm != null ? srm.toFixed(1) : '—'}
            </div>
          </div>

          {(og != null || fg != null) && (
            <div className="pl-3.5 text-center hidden xl:block">
              <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
                OG / FG
              </div>
              <div className="text-sm font-bold text-slate-200 font-mono leading-tight mt-1 whitespace-nowrap">
                {og != null ? og.toFixed(3) : '—'}
                <span className="mx-1 text-slate-500">→</span>
                {fg != null ? fg.toFixed(3) : '—'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Ingredients Row */}
      {hasIngredients && (
        <div className="mt-2 xl:mt-3 pt-2 xl:pt-2.5 border-t border-white/10 grid grid-cols-3 gap-x-2.5 xl:gap-x-4 gap-y-1 text-[11px] xl:text-[13px] leading-snug">
          {malts && (
            <div className="min-w-0">
              <span className="font-bold uppercase tracking-wider text-[9px] xl:text-[11px] text-amber-300/90 block">
                Malts
              </span>
              <span className="text-slate-200 line-clamp-2">{malts}</span>
            </div>
          )}
          {hops && (
            <div className="min-w-0">
              <span className="font-bold uppercase tracking-wider text-[9px] xl:text-[11px] text-emerald-300/90 block">
                Hops
              </span>
              <span className="text-slate-200 line-clamp-2">{hops}</span>
            </div>
          )}
          {yeast && (
            <div className="min-w-0">
              <span className="font-bold uppercase tracking-wider text-[9px] xl:text-[11px] text-sky-300/90 block">
                Yeast
              </span>
              <span className="text-slate-200 line-clamp-2">{yeast}</span>
            </div>
          )}
        </div>
      )}

      {/* Tasting / Brewer Notes Row */}
      {notes && (
        <div className="mt-2 pt-2 border-t border-white/10">
          <p className="text-xs xl:text-[15px] leading-snug text-slate-200 line-clamp-2">
            {notes}
          </p>
        </div>
      )}
    </button>
  );
}
