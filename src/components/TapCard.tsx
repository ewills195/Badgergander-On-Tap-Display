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
import type {
  BrewfatherBatch,
  BrewfatherFermentable,
  BrewfatherHop,
  BrewfatherMisc,
  BrewfatherYeast,
} from '../types/brewfather';

export type CardDensity = 'comfortable' | 'compact' | 'dense';

interface TapCardProps {
  batch: BrewfatherBatch;
  tapNumber?: number;
  density?: CardDensity;
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

function getAllFermentables(batch: BrewfatherBatch): BrewfatherFermentable[] {
  const list = batch.recipe?.fermentables;
  if (!list || list.length === 0) return [];

  return [...list]
    .filter((f) => Boolean(f.name?.trim()))
    .sort(
      (a, b) => (b.percentage ?? b.amount ?? 0) - (a.percentage ?? a.amount ?? 0)
    );
}

interface GroupedHop {
  name: string;
  details: string | null;
}

function formatHopTiming(hop: BrewfatherHop): string | null {
  const use = hop.use?.trim();
  const unit =
    hop.timeUnit === 'day' || (!hop.timeUnit && use === 'Dry Hop') ? 'd' : 'm';
  const timeStr = hop.time != null ? `${hop.time}${unit}` : null;

  if (use && timeStr) return `${use} ${timeStr}`;
  if (use) return use;
  if (timeStr) return timeStr;
  return null;
}

function getAllGroupedHops(batch: BrewfatherBatch): GroupedHop[] {
  const list = batch.recipe?.hops;
  if (!list || list.length === 0) return [];

  const byName = new Map<string, { name: string; timings: string[] }>();
  for (const h of list) {
    const clean = h.name?.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    let entry = byName.get(key);
    if (!entry) {
      entry = { name: clean, timings: [] };
      byName.set(key, entry);
    }
    const timing = formatHopTiming(h);
    if (timing && !entry.timings.includes(timing)) {
      entry.timings.push(timing);
    }
  }

  return Array.from(byName.values()).map((entry) => ({
    name: entry.name,
    details: entry.timings.length > 0 ? entry.timings.join(', ') : null,
  }));
}

function getDisplayMiscs(batch: BrewfatherBatch): BrewfatherMisc[] {
  const list = batch.recipe?.miscs;
  if (!list || list.length === 0) return [];

  const seen = new Set<string>();
  const result: BrewfatherMisc[] = [];
  for (const m of list) {
    const clean = m.name?.trim();
    if (!clean) continue;
    const typeLower = m.type?.toLowerCase() || '';
    if (typeLower === 'water agent' || typeLower === 'fining') continue;
    const key = `${clean.toLowerCase()}|${(m.use || '').toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(m);
  }
  return result;
}

function getAllYeasts(batch: BrewfatherBatch): BrewfatherYeast[] {
  const list = batch.recipe?.yeasts;
  if (!list || list.length === 0) return [];
  return list.filter((y) => Boolean(y.name?.trim()));
}

export function TapCard({
  batch,
  tapNumber,
  density = 'comfortable',
  onSelectBatch,
}: TapCardProps) {
  const name = getBatchName(batch);
  const style = getStyleName(batch);
  const abv = getAbv(batch);
  const ibu = getIbu(batch);
  const srm = getSrm(batch);
  const srmHex = srmToHex(srm);
  const og = getOg(batch);
  const fg = batch.measuredFg ?? getEstFg(batch);
  const packagedDate = batch.bottlingDate || batch.brewDate;

  const fermentables = getAllFermentables(batch);
  const hops = getAllGroupedHops(batch);
  const miscs = getDisplayMiscs(batch);
  const yeasts = getAllYeasts(batch);
  const hasIngredients =
    fermentables.length > 0 ||
    hops.length > 0 ||
    miscs.length > 0 ||
    yeasts.length > 0;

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

  const isDense = density === 'dense';
  const isCompact = density === 'compact';

  const cardPadding = isDense
    ? 'px-3.5 py-2.5 rounded-xl'
    : isCompact
    ? 'px-4 py-3 rounded-2xl'
    : 'px-4.5 py-3.5 rounded-2xl';

  const titleClass = isDense
    ? 'text-lg font-extrabold'
    : isCompact
    ? 'text-[1.2rem] font-extrabold'
    : 'text-[1.32rem] font-extrabold';

  const statValueClass = isDense
    ? 'text-lg font-extrabold'
    : isCompact
    ? 'text-xl font-extrabold'
    : 'text-[1.35rem] font-extrabold';

  const noteClampClass = isDense ? 'line-clamp-1' : 'line-clamp-2';

  return (
    <button
      type="button"
      onClick={() => onSelectBatch(batch)}
      className={`tap-card @container group relative flex w-full flex-col overflow-hidden text-left border border-white/12 bg-slate-900/80 ${cardPadding} backdrop-blur-md shadow-[0_10px_28px_-14px_rgba(0,0,0,0.78)] transition-all duration-200 hover:border-white/25 hover:bg-slate-900/88 cursor-pointer`}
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
          background: `radial-gradient(ellipse 46% 95% at 5% 28%, ${srmHex}2b, transparent 70%)`,
        }}
      />

      {/* Left SRM color accent bar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full opacity-90"
        style={{ backgroundColor: srmHex }}
      />

      {/* Top Row: Identity (Left) + Primary Beer Stats (Right) */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {tapNumber != null && (
            <div className="flex flex-col items-center justify-center shrink-0 w-8">
              <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400 leading-none">
                Tap
              </span>
              <span
                className={`${
                  isDense ? 'text-lg' : 'text-[1.35rem]'
                } font-black font-mono leading-none mt-0.5 text-white/90`}
              >
                {String(tapNumber).padStart(2, '0')}
              </span>
            </div>
          )}

          <div className="relative shrink-0">
            <BeerGlassIcon
              srm={srm}
              style={style}
              className={`${
                isDense ? 'w-7 h-10' : 'w-8 h-11'
              } drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]`}
            />
          </div>

          <div className="min-w-0">
            <h3
              className={`${titleClass} text-white tracking-tight leading-tight truncate group-hover:text-rose-100 transition-colors`}
            >
              {name}
            </h3>
            <p className="mt-0.5 text-[13px] text-slate-300 truncate">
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
                  <span className="font-mono text-slate-400 text-xs">
                    {formatShortDate(packagedDate)}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Beer Stats Strip */}
        <div className="flex items-center divide-x divide-white/10 shrink-0">
          <div className="pr-3 text-center">
            <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              ABV
            </div>
            <div
              className={`${statValueClass} text-white font-mono leading-tight`}
            >
              {abv != null ? `${abv.toFixed(1)}%` : '—'}
            </div>
          </div>

          <div className="px-3 text-center">
            <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              IBU
            </div>
            <div
              className={`${statValueClass} text-white font-mono leading-tight`}
            >
              {ibu != null ? Math.round(ibu) : '—'}
            </div>
          </div>

          <div className="px-3 text-center">
            <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              SRM
            </div>
            <div
              className={`inline-flex items-center justify-center gap-1.5 ${statValueClass} text-white font-mono leading-tight`}
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full ring-1 ring-white/25 shrink-0"
                style={{ backgroundColor: srmHex }}
              />
              {srm != null ? srm.toFixed(1) : '—'}
            </div>
          </div>

          {(og != null || fg != null) && (
            <div className="pl-3 text-center hidden @[640px]:block">
              <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">
                OG → FG
              </div>
              <div className="text-xs font-bold text-slate-200 font-mono leading-tight mt-1 whitespace-nowrap">
                {og != null ? og.toFixed(3) : '—'}
                <span className="mx-1 text-slate-500">→</span>
                {fg != null ? fg.toFixed(3) : '—'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact Editorial Ingredients Grid — preserves every malt, hop, addition, and yeast */}
      {hasIngredients && (
        <div
          className={`relative z-10 ${
            isDense ? 'mt-2 pt-2 gap-y-1' : 'mt-2.5 pt-2 gap-y-1.5'
          } border-t border-white/10 grid grid-cols-1 @[560px]:grid-cols-2 gap-x-4 text-xs leading-snug`}
        >
          {fermentables.length > 0 && (
            <div className="min-w-0">
              <span className="font-bold uppercase tracking-[0.11em] text-[10px] text-amber-300/95 mr-1.5">
                Malts
              </span>
              <span className="text-amber-100/95">
                {fermentables.map((f, idx) => (
                  <span key={`${f._id || f.name}-${idx}`}>
                    {idx > 0 && (
                      <span className="mx-1 text-slate-600" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span>{f.name}</span>
                    {f.percentage != null && (
                      <span className="ml-1 font-mono text-[11px] font-semibold text-amber-300/90">
                        {Math.round(f.percentage)}%
                      </span>
                    )}
                  </span>
                ))}
              </span>
            </div>
          )}

          {hops.length > 0 && (
            <div className="min-w-0">
              <span className="font-bold uppercase tracking-[0.11em] text-[10px] text-emerald-300/95 mr-1.5">
                Hops
              </span>
              <span className="text-emerald-100/95">
                {hops.map((hop, idx) => (
                  <span key={hop.name}>
                    {idx > 0 && (
                      <span className="mx-1 text-slate-600" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span>{hop.name}</span>
                    {hop.details && (
                      <span className="ml-1 font-mono text-[11px] text-emerald-300/80">
                        ({hop.details})
                      </span>
                    )}
                  </span>
                ))}
              </span>
            </div>
          )}

          {yeasts.length > 0 && (
            <div className="min-w-0">
              <span className="font-bold uppercase tracking-[0.11em] text-[10px] text-sky-300/95 mr-1.5">
                Yeast
              </span>
              <span className="text-sky-100/95">
                {yeasts.map((y, idx) => {
                  const meta = [y.laboratory, y.productId]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <span key={`${y._id || y.name}-${idx}`}>
                      {idx > 0 && (
                        <span
                          className="mx-1 text-slate-600"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                      )}
                      <span>{y.name}</span>
                      {meta && (
                        <span className="ml-1 font-mono text-[11px] text-sky-300/80">
                          ({meta})
                        </span>
                      )}
                    </span>
                  );
                })}
              </span>
            </div>
          )}

          {miscs.length > 0 && (
            <div className="min-w-0">
              <span className="font-bold uppercase tracking-[0.11em] text-[10px] text-violet-300/95 mr-1.5">
                Additions
              </span>
              <span className="text-violet-100/95">
                {miscs.map((m, idx) => (
                  <span key={`${m._id || m.name}-${idx}`}>
                    {idx > 0 && (
                      <span className="mx-1 text-slate-600" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span>{m.name}</span>
                    {m.use && (
                      <span className="ml-1 font-mono text-[11px] text-violet-300/80">
                        ({m.use})
                      </span>
                    )}
                  </span>
                ))}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Tasting, Recipe & Batch Notes — all preserved in clean compact rows */}
      {hasNotes && (
        <div
          className={`relative z-10 ${
            isDense ? 'mt-1.5 pt-1.5 space-y-1' : 'mt-2 pt-2 space-y-1'
          } border-t border-white/10 text-[12.5px] leading-snug`}
        >
          {tastingNotes && (
            <p className={`text-slate-100 ${noteClampClass}`}>
              <span className="font-bold uppercase tracking-[0.11em] text-[10px] text-rose-300 mr-1.5">
                Tasting
              </span>
              {tastingNotes}
            </p>
          )}
          {recipeNotes && (
            <p className={`text-slate-200/90 ${noteClampClass}`}>
              <span className="font-bold uppercase tracking-[0.11em] text-[10px] text-amber-300/95 mr-1.5">
                Recipe
              </span>
              {recipeNotes}
            </p>
          )}
          {batchNotes && (
            <p className={`text-slate-300 ${noteClampClass}`}>
              <span className="font-bold uppercase tracking-[0.11em] text-[10px] text-sky-300/95 mr-1.5">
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
