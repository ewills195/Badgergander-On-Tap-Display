import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { BeerGlassIcon } from './BeerGlassIcon';
import {
  BotanicalSparkleIcon,
  FlaskIcon,
  HopConeIcon,
} from './BrewIcons';
import {
  cToF,
  formatShortDate,
  getAbv,
  getBatchName,
  getEstFg,
  getIbu,
  getOg,
  getSrm,
  getStyleName,
  getTastingNotes,
  getTeaserText,
  srmToHex,
} from '../services/brewfatherApi';
import type { BrewfatherBatch, TempUnit } from '../types/brewfather';
import { buildGristSegments } from '../utils/brewSheet';
import {
  buildTaproomAdditions,
  buildTaproomHops,
  buildTaproomYeasts,
  getMashTempC,
  isFlakedOrOatGrain,
} from '../utils/taproomSanitizer';

interface TapCardProps {
  batch: BrewfatherBatch;
  tapNumber?: number;
  tempUnit: TempUnit;
  normalizeGrainNames?: boolean;
  compact?: boolean;
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

const OATMEAL_HEX = '#d8d4c8';
const OATMEAL_HATCH =
  'repeating-linear-gradient(-45deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 2px, transparent 2px, transparent 4px)';

export function TapCard({
  batch,
  tapNumber,
  tempUnit,
  normalizeGrainNames = true,
  compact = false,
  onSelectBatch,
}: TapCardProps) {
  const [specsOpen, setSpecsOpen] = useState(false);

  const name = getBatchName(batch);
  const style = getStyleName(batch);
  const abv = getAbv(batch);
  const ibu = getIbu(batch);
  const srm = getSrm(batch);
  const srmHex = srmToHex(srm);
  const og = getOg(batch);
  const fg = batch.measuredFg ?? getEstFg(batch);
  const mashTempC = getMashTempC(batch);
  const packagedDate = batch.bottlingDate || batch.brewDate;

  const descriptionText = getTeaserText(batch) || getTastingNotes(batch);

  const { segments: gristSegments } = useMemo(
    () => buildGristSegments(batch.recipe?.fermentables, normalizeGrainNames),
    [batch.recipe?.fermentables, normalizeGrainNames]
  );
  const hops = useMemo(
    () => buildTaproomHops(batch.recipe?.hops),
    [batch.recipe?.hops]
  );
  const additions = useMemo(
    () => buildTaproomAdditions(batch.recipe?.miscs),
    [batch.recipe?.miscs]
  );
  const yeasts = useMemo(
    () => buildTaproomYeasts(batch.recipe?.yeasts),
    [batch.recipe?.yeasts]
  );

  const hasCoreStats = og != null || fg != null || mashTempC != null;
  const hasSpecs = gristSegments.length > 0 || hasCoreStats;
  const hasFooter =
    hops.length > 0 || additions.length > 0 || yeasts.length > 0 || hasSpecs;

  const mashTempLabel =
    mashTempC != null
      ? `${Math.round(tempUnit === 'F' ? cToF(mashTempC) : mashTempC)}°${tempUnit}`
      : null;

  const drawerId = `brewer-specs-${batch._id}`;

  return (
    <article
      className={`tap-card group relative flex w-full flex-col overflow-hidden text-left rounded-xl xl:rounded-2xl border border-white/12 bg-slate-900/78 px-3 xl:px-4 backdrop-blur-md shadow-[0_10px_30px_-14px_rgba(0,0,0,0.75)] transition-all duration-200 hover:border-white/25 hover:bg-slate-900/86 ${
        compact ? 'py-2 xl:py-3' : 'py-2.5 xl:py-3.5'
      }`}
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
        className="pointer-events-none absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full opacity-90"
        style={{ backgroundColor: srmHex }}
      />

      {/* Clickable Header + Story Section */}
      <button
        type="button"
        onClick={() => onSelectBatch(batch)}
        className="relative z-10 block w-full text-left cursor-pointer rounded-lg -mx-1 px-1 py-0.5 hover:bg-white/[0.025] transition-colors"
      >
        {/* Top Row: Identity (Left) + Uniform Tabular Stats (Right) */}
        <div className="flex items-center justify-between gap-2 xl:gap-2.5">
          <div className="flex items-center gap-2 xl:gap-2.5 min-w-0 flex-1">
            {tapNumber != null && (
              <div className="flex flex-col items-center justify-center shrink-0 w-6 xl:w-8">
                <span className="text-[8px] xl:text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400 leading-none">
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
                className={
                  compact
                    ? 'w-5 h-8 xl:w-7 xl:h-10 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]'
                    : 'w-6 h-9 xl:w-8 xl:h-11 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]'
                }
              />
            </div>

            <div className="min-w-0 flex-1">
              <h3
                className={`font-extrabold text-white tracking-tight leading-tight break-words group-hover:text-rose-100 transition-colors ${
                  compact
                    ? 'text-[14px] xl:text-[1.28rem]'
                    : 'text-base xl:text-[1.45rem]'
                }`}
              >
                {name}
              </h3>
              <p
                className={`mt-0.5 text-slate-300 truncate ${
                  compact ? 'text-[11px] xl:text-[13.5px]' : 'text-xs xl:text-[14px]'
                }`}
              >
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
                    <span className="font-mono text-slate-400 text-[11px] xl:text-[13px]">
                      {formatShortDate(packagedDate)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Clean Uniform Stats Strip: ABV | IBU | SRM */}
          <div className="flex items-center divide-x divide-white/10 shrink-0">
            <div className="pr-1.5 xl:pr-2.5 text-center">
              <div className="text-[9px] xl:text-[10px] font-semibold tracking-wider uppercase text-slate-400">
                ABV
              </div>
              <div
                className={`font-extrabold text-white font-mono leading-tight ${
                  compact ? 'text-[15px] xl:text-[1.35rem]' : 'text-base xl:text-2xl'
                }`}
              >
                {abv != null ? `${abv.toFixed(1)}%` : '—'}
              </div>
            </div>

            <div className="px-1.5 xl:px-2.5 text-center">
              <div className="text-[9px] xl:text-[10px] font-semibold tracking-wider uppercase text-slate-400">
                IBU
              </div>
              <div
                className={`font-extrabold text-white font-mono leading-tight ${
                  compact ? 'text-[15px] xl:text-[1.35rem]' : 'text-base xl:text-2xl'
                }`}
              >
                {ibu != null ? Math.round(ibu) : '—'}
              </div>
            </div>

            <div className="pl-1.5 xl:pl-2.5 text-center">
              <div className="text-[9px] xl:text-[10px] font-semibold tracking-wider uppercase text-slate-400">
                SRM
              </div>
              <div
                className={`font-extrabold text-white font-mono leading-tight ${
                  compact ? 'text-[15px] xl:text-[1.35rem]' : 'text-base xl:text-2xl'
                }`}
              >
                {srm != null ? srm.toFixed(1) : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Story First: Tasting Notes / Description */}
        {descriptionText && (
          <p
            className={`text-white/[0.72] leading-relaxed line-clamp-2 ${
              compact
                ? 'mt-1.5 text-[11.5px] xl:text-[13px]'
                : 'mt-2 text-xs xl:text-[13.5px]'
            }`}
          >
            {descriptionText}
          </p>
        )}
      </button>

      {/* Taproom Tag Strip Footer */}
      {hasFooter && (
        <div
          className={`relative z-10 border-t border-white/[0.08] space-y-1.5 ${
            compact ? 'mt-1.5 pt-1.5 xl:mt-2 xl:pt-2' : 'mt-2 pt-2 xl:mt-2.5 xl:pt-2.5'
          }`}
        >
          {/* HOPS Row */}
          {hops.length > 0 && (
            <div className="flex items-start gap-2">
              <span className="inline-flex items-center gap-1 w-[88px] xl:w-[96px] shrink-0 pt-[3px]">
                <HopConeIcon className="w-3 h-3 text-emerald-400/70 shrink-0" />
                <span className="text-[9.5px] xl:text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400/85 leading-none whitespace-nowrap">
                  Hops
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-1 min-w-0 flex-1">
                {hops.map((hop) => (
                  <span
                    key={hop.key}
                    className="inline-flex items-center bg-white/[0.04] border border-white/[0.08] rounded-md px-1.5 py-0.5 text-[11px] xl:text-xs text-slate-100/90 leading-none"
                  >
                    <span>{hop.name}</span>
                    {hop.timing && (
                      <>
                        <span aria-hidden="true" className="text-white/25 mx-1">
                          ·
                        </span>
                        <span className="font-mono text-[10px] xl:text-[11px] text-white/55">
                          {hop.timing}
                        </span>
                      </>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ADDITIONS Row (auto-hidden when empty) */}
          {additions.length > 0 && (
            <div className="flex items-start gap-2">
              <span className="inline-flex items-center gap-1 w-[88px] xl:w-[96px] shrink-0 pt-[3px]">
                <BotanicalSparkleIcon className="w-3 h-3 text-amber-300/75 shrink-0" />
                <span className="text-[9.5px] xl:text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400/85 leading-none whitespace-nowrap">
                  Additions
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-1 min-w-0 flex-1">
                {additions.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center bg-white/[0.04] border border-white/[0.08] rounded-md px-1.5 py-0.5 text-[11px] xl:text-xs text-slate-100/90 leading-none"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* YEAST Row + Collapsible Brewer Specs Toggle */}
          {(yeasts.length > 0 || hasSpecs) && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {yeasts.length > 0 && (
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 w-[88px] xl:w-[96px] shrink-0">
                    <FlaskIcon className="w-3 h-3 text-sky-300/70 shrink-0" />
                    <span className="text-[9.5px] xl:text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400/85 leading-none whitespace-nowrap">
                      Yeast
                    </span>
                  </span>
                  <span className="text-[11.5px] xl:text-xs text-slate-200/85 truncate">
                    {yeasts.join(', ')}
                  </span>
                </div>
              )}

              {hasSpecs && (
                <button
                  type="button"
                  aria-expanded={specsOpen}
                  aria-controls={drawerId}
                  onClick={() => setSpecsOpen((open) => !open)}
                  className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] xl:text-[11px] font-medium text-slate-400/80 hover:text-slate-200 hover:bg-white/[0.05] transition-colors cursor-pointer shrink-0"
                >
                  <span>Brewer Specs</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`w-3 h-3 transition-transform duration-200 ${
                      specsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}
            </div>
          )}

          {/* Collapsible Brewer Specs Drawer (Collapsed by default) */}
          {hasSpecs && (
            <div
              id={drawerId}
              aria-hidden={!specsOpen}
              className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out ${
                specsOpen
                  ? 'grid-rows-[1fr] opacity-100 mt-2'
                  : 'grid-rows-[0fr] opacity-0 mt-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="rounded-lg border border-white/[0.07] bg-slate-950/65 px-2.5 py-2 xl:px-3 xl:py-2.5">
                  {/* Hairline Malt Spectrum Bar (no text inside) */}
                  {gristSegments.length > 0 && (
                    <>
                      <div
                        className="flex h-[7px] w-full gap-[2px] rounded-[3px] overflow-hidden bg-slate-950/90"
                        role="img"
                        aria-label={`Grain bill: ${gristSegments
                          .map((s) => `${s.displayName} ${s.pctLabel}%`)
                          .join(', ')}`}
                      >
                        {gristSegments.map((seg) => {
                          const isOatOrFlaked = isFlakedOrOatGrain(
                            seg.displayName
                          );
                          return (
                            <span
                              key={seg.key}
                              title={`${seg.displayName} ${seg.pctLabel}%`}
                              className="h-full min-w-[2px] first:rounded-l-[3px] last:rounded-r-[3px]"
                              style={{
                                width: `${seg.widthPct}%`,
                                backgroundColor: isOatOrFlaked
                                  ? OATMEAL_HEX
                                  : seg.hex,
                                backgroundImage: isOatOrFlaked
                                  ? OATMEAL_HATCH
                                  : undefined,
                                boxShadow:
                                  'inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                              }}
                            />
                          );
                        })}
                      </div>

                      {/* Unified Malt Legend (every fermentable incl. base malt) */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 mt-2">
                        {gristSegments.map((seg) => {
                          const isOatOrFlaked = isFlakedOrOatGrain(
                            seg.displayName
                          );
                          return (
                            <div
                              key={seg.key}
                              className="flex items-center gap-1.5 min-w-0 text-[11px] leading-tight"
                            >
                              <span
                                aria-hidden="true"
                                className="w-[3px] h-[10px] rounded-full shrink-0"
                                style={{
                                  backgroundColor: isOatOrFlaked
                                    ? OATMEAL_HEX
                                    : seg.hex,
                                  backgroundImage: isOatOrFlaked
                                    ? OATMEAL_HATCH
                                    : undefined,
                                  boxShadow:
                                    'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 0 0 1px rgba(255, 255, 255, 0.14)',
                                }}
                              />
                              <span className="truncate text-slate-200/85">
                                {seg.displayName}
                              </span>
                              <span className="ml-auto font-mono text-[10.5px] text-slate-400 shrink-0">
                                {seg.pctLabel}%
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {/* Optional Core Stats Strip */}
                  {hasCoreStats && (
                    <div
                      className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] xl:text-[11px] text-slate-400 ${
                        gristSegments.length > 0
                          ? 'mt-2 pt-1.5 border-t border-white/[0.06]'
                          : ''
                      }`}
                    >
                      {og != null && (
                        <span>
                          <span className="uppercase tracking-wider text-slate-500 mr-1">
                            OG
                          </span>
                          <span className="font-mono text-slate-200/90">
                            {og.toFixed(3)}
                          </span>
                        </span>
                      )}
                      {og != null && (fg != null || mashTempLabel != null) && (
                        <span aria-hidden="true" className="text-white/15">
                          ·
                        </span>
                      )}
                      {fg != null && (
                        <span>
                          <span className="uppercase tracking-wider text-slate-500 mr-1">
                            FG
                          </span>
                          <span className="font-mono text-slate-200/90">
                            {fg.toFixed(3)}
                          </span>
                        </span>
                      )}
                      {fg != null && mashTempLabel != null && (
                        <span aria-hidden="true" className="text-white/15">
                          ·
                        </span>
                      )}
                      {mashTempLabel != null && (
                        <span>
                          <span className="uppercase tracking-wider text-slate-500 mr-1">
                            Mash
                          </span>
                          <span className="font-mono text-slate-200/90">
                            {mashTempLabel}
                          </span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
