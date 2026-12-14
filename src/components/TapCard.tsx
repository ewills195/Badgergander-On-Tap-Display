import { BeerGlassIcon } from './BeerGlassIcon';
import {
  formatShortDate,
  getAbv,
  getBatchName,
  getBatchNotes,
  getEstFg,
  getIbu,
  getOg,
  getRecipeNotes,
  getSrm,
  getStyleName,
  getTastingNotes,
  srmToHex,
} from '../services/brewfatherApi';
import type { BrewfatherBatch } from '../types/brewfather';

interface TapCardProps {
  batch: BrewfatherBatch;
  tapNumber?: number;
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

function formatFermentables(batch: BrewfatherBatch): string | null {
  const list = batch.recipe?.fermentables;
  if (!list || list.length === 0) return null;

  const sorted = [...list].sort(
    (a, b) => (b.percentage ?? b.amount ?? 0) - (a.percentage ?? a.amount ?? 0)
  );
  return sorted
    .slice(0, 4)
    .map((f) =>
      f.percentage != null ? `${f.name} (${Math.round(f.percentage)}%)` : f.name
    )
    .join(', ');
}

function getUniqueHopNames(batch: BrewfatherBatch): string[] {
  const list = batch.recipe?.hops;
  if (!list || list.length === 0) return [];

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
  return uniqueNames.slice(0, 5);
}

function getYeastLabels(batch: BrewfatherBatch): string[] {
  const list = batch.recipe?.yeasts;
  if (!list || list.length === 0) return [];

  return list.slice(0, 2).map((y) => {
    const meta = [y.laboratory, y.productId].filter(Boolean).join(' ');
    return meta ? `${y.name} (${meta})` : y.name;
  });
}

export function TapCard({ batch, tapNumber, onSelectBatch }: TapCardProps) {
  const name = getBatchName(batch);
  const style = getStyleName(batch);
  const abv = getAbv(batch);
  const ibu = getIbu(batch);
  const srm = getSrm(batch);
  const srmHex = srmToHex(srm);
  const og = getOg(batch);
  const fg = batch.measuredFg ?? getEstFg(batch);
  const packagedDate = batch.bottlingDate || batch.brewDate;

  const malts = formatFermentables(batch);
  const hops = getUniqueHopNames(batch);
  const yeasts = getYeastLabels(batch);
  const hasIngredients = Boolean(malts || hops.length > 0 || yeasts.length > 0);

  const tastingNotes = getTastingNotes(batch);
  const rawRecipeNotes = getRecipeNotes(batch);
  const rawBatchNotes = getBatchNotes(batch);

  const recipeNotes =
    rawRecipeNotes &&
    rawRecipeNotes.toLowerCase() !== tastingNotes?.toLowerCase()
      ? rawRecipeNotes
      : null;
  const batchNotes =
    rawBatchNotes &&
    rawBatchNotes.toLowerCase() !== tastingNotes?.toLowerCase() &&
    rawBatchNotes.toLowerCase() !== recipeNotes?.toLowerCase()
      ? rawBatchNotes
      : null;
  const hasNotes = Boolean(tastingNotes || recipeNotes || batchNotes);

  return (
    <button
      type="button"
      onClick={() => onSelectBatch(batch)}
      className="tap-card group relative flex w-full flex-col overflow-hidden text-left rounded-xl xl:rounded-2xl border border-white/12 bg-slate-900/78 px-3.5 py-2.5 xl:px-5 xl:py-4 backdrop-blur-md shadow-[0_10px_30px_-14px_rgba(0,0,0,0.75)] transition-all duration-200 hover:border-white/25 hover:bg-slate-900/86 cursor-pointer"
    >
      {/* Top-edge specular glass highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/22 to-transparent"
      />

      {/* Subtle SRM ambient radial glow behind the beer glass */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-85 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(ellipse 48% 95% at 6% 32%, ${srmHex}2b, transparent 70%)`,
        }}
      />

      {/* Left SRM color accent bar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full opacity-85"
        style={{ backgroundColor: srmHex }}
      />

      {/* Top Row: Identity (Left) + Primary Beer Stats (Right) */}
      <div className="relative z-10 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 xl:gap-3.5 min-w-0">
          {tapNumber != null && (
            <div className="flex flex-col items-center justify-center shrink-0 w-7 xl:w-9">
              <span className="text-[8px] xl:text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400 leading-none">
                Tap
              </span>
              <span className="text-base xl:text-2xl font-black font-mono leading-none mt-0.5 text-white/90">
                {String(tapNumber).padStart(2, '0')}
              </span>
            </div>
          )}

          <div className="relative shrink-0">
            <BeerGlassIcon
              srm={srm}
              style={style}
              className="w-7 h-10 xl:w-9 xl:h-12 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            />
          </div>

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
        <div className="flex items-center divide-x divide-white/10 shrink-0">
          <div className="pr-2 xl:pr-3.5 text-center">
            <div className="text-[9px] xl:text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              ABV
            </div>
            <div className="text-base xl:text-2xl font-extrabold text-white font-mono leading-tight">
              {abv != null ? `${abv.toFixed(1)}%` : '—'}
            </div>
          </div>

          <div className="px-2 xl:px-3.5 text-center">
            <div className="text-[9px] xl:text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              IBU
            </div>
            <div className="text-base xl:text-2xl font-extrabold text-white font-mono leading-tight">
              {ibu != null ? Math.round(ibu) : '—'}
            </div>
          </div>

          <div className="pl-2 xl:px-3.5 text-center">
            <div className="text-[9px] xl:text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              SRM
            </div>
            <div className="inline-flex items-center justify-center gap-1.5 text-base xl:text-2xl font-extrabold text-white font-mono leading-tight">
              <span
                aria-hidden="true"
                className="w-2 h-2 xl:w-2.5 xl:h-2.5 rounded-full ring-1 ring-white/25 shrink-0"
                style={{ backgroundColor: srmHex }}
              />
              {srm != null ? srm.toFixed(1) : '—'}
            </div>
          </div>

          {(og != null || fg != null) && (
            <div className="pl-3.5 text-center hidden xl:block">
              <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">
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

      {/* Ingredients Row: Compact Malts + Scannable Hop & Yeast Chips */}
      {hasIngredients && (
        <div className="relative z-10 mt-2 xl:mt-3 pt-2 xl:pt-2.5 border-t border-white/10 flex flex-col gap-1.5 text-[11px] xl:text-[13px] leading-snug">
          {malts && (
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="font-bold uppercase tracking-wider text-[9px] xl:text-[10px] text-amber-300/90 shrink-0">
                Malts
              </span>
              <span className="text-slate-200 truncate">{malts}</span>
            </div>
          )}

          {(hops.length > 0 || yeasts.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {hops.map((hop) => (
                <span
                  key={hop}
                  className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-400/10 border border-emerald-400/20 text-[10px] xl:text-xs font-medium text-emerald-200"
                >
                  {hop}
                </span>
              ))}
              {yeasts.map((yeast) => (
                <span
                  key={yeast}
                  className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-400/10 border border-sky-400/20 text-[10px] xl:text-xs font-medium text-sky-200"
                >
                  {yeast}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tasting, Recipe & Batch Notes */}
      {hasNotes && (
        <div className="relative z-10 mt-2 pt-2 border-t border-white/10 space-y-1.5">
          {tastingNotes && (
            <p className="text-xs xl:text-[14px] leading-snug text-slate-100 line-clamp-2">
              <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-rose-400/15 border border-rose-400/25 text-[9px] xl:text-[10px] font-bold uppercase tracking-wider text-rose-200 align-middle">
                Tasting
              </span>
              {tastingNotes}
            </p>
          )}
          {recipeNotes && (
            <p className="text-xs xl:text-[14px] leading-snug text-slate-200/95 line-clamp-2">
              <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/25 text-[9px] xl:text-[10px] font-bold uppercase tracking-wider text-amber-200 align-middle">
                Recipe
              </span>
              {recipeNotes}
            </p>
          )}
          {batchNotes && (
            <p className="text-xs xl:text-[14px] leading-snug text-slate-200/95 line-clamp-2">
              <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-sky-400/15 border border-sky-400/25 text-[9px] xl:text-[10px] font-bold uppercase tracking-wider text-sky-200 align-middle">
                Batch
              </span>
              {batchNotes}
            </p>
          )}
        </div>
      )}
    </button>
  );
}
