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
  getTeaserText,
  srmToHex,
} from '../services/brewfatherApi';
import type { BrewfatherBatch, TempUnit } from '../types/brewfather';
import {
  buildGristSegments,
  buildProcessStages,
  type ProcessCategory,
} from '../utils/brewSheet';

interface TapCardProps {
  batch: BrewfatherBatch;
  tapNumber?: number;
  tempUnit: TempUnit;
  normalizeGrainNames?: boolean;
  compact?: boolean;
  onSelectBatch: (batch: BrewfatherBatch) => void;
}

const CATEGORY_DOT_COLOR: Record<ProcessCategory, string> = {
  hop: '#2dd4bf',
  yeast: '#38bdf8',
  misc: '#818cf8',
};

export function TapCard({
  batch,
  tapNumber,
  tempUnit,
  normalizeGrainNames = true,
  compact = false,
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

  const { segments: gristSegments, legendSegments } = buildGristSegments(
    batch.recipe?.fermentables,
    normalizeGrainNames
  );
  const processStages = buildProcessStages(batch, tempUnit);
  const hasIngredients = gristSegments.length > 0 || processStages.length > 0;

  const teaserText = getTeaserText(batch);

  return (
    <button
      type="button"
      onClick={() => onSelectBatch(batch)}
      className={`tap-card group relative flex w-full flex-col overflow-hidden text-left rounded-xl xl:rounded-2xl border border-white/12 bg-slate-900/78 px-3 xl:px-4 backdrop-blur-md shadow-[0_10px_30px_-14px_rgba(0,0,0,0.75)] transition-all duration-200 hover:border-white/25 hover:bg-slate-900/86 cursor-pointer ${
        compact ? 'py-1.5 xl:py-3' : 'py-2.5 xl:py-3.5'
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
        className="pointer-events-none absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full opacity-85"
        style={{ backgroundColor: srmHex }}
      />

      {/* Top Row: Identity (Left) + Primary Beer Stats (Right) */}
      <div className="relative z-10 flex items-center justify-between gap-2 xl:gap-2.5">
        <div className="flex items-center gap-2 xl:gap-2.5 min-w-0">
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

          <div className="min-w-0">
            <h3
              className={`font-extrabold text-white tracking-tight leading-tight truncate group-hover:text-rose-100 transition-colors ${
                compact ? 'text-[14px] xl:text-[1.3rem]' : 'text-base xl:text-[1.45rem]'
              }`}
            >
              {name}
            </h3>
            <p
              className={`mt-0.5 text-slate-300 truncate ${
                compact ? 'text-[11px] xl:text-[14px]' : 'text-xs xl:text-[14px]'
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
          <div className="pr-1.5 xl:pr-2.5 text-center">
            <div className="text-[9px] xl:text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              ABV
            </div>
            <div
              className={`font-extrabold text-white font-mono leading-tight ${
                compact ? 'text-[15px] xl:text-2xl' : 'text-base xl:text-2xl'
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
                compact ? 'text-[15px] xl:text-2xl' : 'text-base xl:text-2xl'
              }`}
            >
              {ibu != null ? Math.round(ibu) : '—'}
            </div>
          </div>

          <div className="pl-1.5 2xl:px-2.5 text-center">
            <div className="text-[9px] xl:text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              SRM
            </div>
            <div
              className={`inline-flex items-center justify-center gap-1 font-extrabold text-white font-mono leading-tight ${
                compact ? 'text-[15px] xl:text-2xl' : 'text-base xl:text-2xl'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-2 h-2 xl:w-2.5 xl:h-2.5 rounded-full ring-1 ring-white/25 shrink-0"
                style={{ backgroundColor: srmHex }}
              />
              {srm != null ? srm.toFixed(1) : '—'}
            </div>
          </div>

          {(og != null || fg != null) && (
            <div className="pl-2.5 text-center hidden 2xl:block">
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

      {/* Two-Band Brew Sheet */}
      {hasIngredients && (
        <div
          className={`relative z-10 border-t border-white/10 ${
            compact
              ? 'mt-1 pt-1 space-y-1 xl:mt-1.5 xl:pt-1.5 xl:space-y-1.5'
              : 'mt-2 pt-2 xl:mt-2.5 xl:pt-2.5 space-y-2'
          }`}
        >
          {/* Band 1: Proportional SRM Grist Bar */}
          {gristSegments.length > 0 && (
            <div>
              <div
                className="flex w-full h-[20px] xl:h-[22px] rounded-[6px] overflow-hidden border border-white/12 bg-slate-950/60"
                role="img"
                aria-label={`Grain bill: ${gristSegments
                  .map((s) => `${s.displayName} ${s.pctLabel}%`)
                  .join(', ')}`}
              >
                {gristSegments.map((seg) => (
                  <div
                    key={seg.key}
                    className="flex items-center justify-center border-r border-white/15 last:border-r-0 overflow-hidden px-1 min-w-0"
                    style={{
                      width: `${seg.widthPct}%`,
                      backgroundColor: seg.hex,
                      color: seg.textColor,
                    }}
                    title={`${seg.displayName} ${seg.pctLabel}%`}
                  >
                    {seg.showInlineLabel ? (
                      <span className="text-[11px] xl:text-xs font-bold leading-none whitespace-nowrap">
                        {seg.displayName}{' '}
                        <span className="font-mono font-extrabold">
                          {seg.pctLabel}%
                        </span>
                      </span>
                    ) : seg.percentage >= 20 ? (
                      <span className="text-[11px] xl:text-xs font-mono font-extrabold leading-none whitespace-nowrap">
                        {seg.pctLabel}%
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>

              {legendSegments.length > 0 && (
                <div
                  className={`flex flex-wrap items-center text-slate-300 leading-tight ${
                    compact
                      ? 'mt-0.5 gap-x-2 gap-y-0.5 text-[10.5px] xl:text-xs'
                      : 'mt-1 gap-x-3 gap-y-1 text-[11px] xl:text-xs'
                  }`}
                >
                  {legendSegments.map((seg) => (
                    <span
                      key={seg.key}
                      className={`inline-flex items-center ${
                        compact ? 'gap-1 xl:gap-1.5' : 'gap-1.5'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full ring-1 ring-white/25 shrink-0"
                        style={{ backgroundColor: seg.hex }}
                      />
                      <span>{seg.displayName}</span>
                      <span className="font-mono text-slate-400">
                        {seg.pctLabel}%
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Band 2: Chronological Process Strip */}
          {processStages.length > 0 && (
            <div
              className={`grid items-stretch ${compact ? 'gap-1 xl:gap-2' : 'gap-1.5 xl:gap-2'}`}
              style={{
                gridTemplateColumns: processStages
                  .map((s) => `minmax(0, ${s.weight}fr)`)
                  .join(' '),
              }}
            >
              {processStages.map((stage) => (
                <div
                  key={stage.id}
                  className={`min-w-0 rounded-lg border border-white/[0.08] bg-slate-950/45 ${
                    compact
                      ? 'px-1.5 py-1 xl:px-2.5 xl:py-1.5'
                      : 'px-2 py-1.5 xl:px-2.5 xl:py-2'
                  }`}
                >
                  <div
                    className={`text-[9.5px] xl:text-[10.5px] font-bold uppercase tracking-[0.1em] text-slate-400 leading-none ${
                      compact ? 'mb-0.5 xl:mb-1' : 'mb-1'
                    }`}
                  >
                    {stage.title}
                  </div>
                  <div className={compact ? 'space-y-0 xl:space-y-0.5' : 'space-y-0.5'}>
                    {stage.lines.map((line) => (
                      <div
                        key={line.key}
                        className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[12px] xl:text-[13px] text-slate-100 break-words ${
                          compact ? 'leading-[1.22] xl:leading-[1.3]' : 'leading-[1.3]'
                        }`}
                      >
                        {line.tag && (
                          <span className="font-mono text-[10.5px] xl:text-[11.5px] font-semibold text-slate-400 shrink-0">
                            {line.tag}
                          </span>
                        )}
                        {line.items.map((item, idx) => (
                          <span
                            key={`${item.category}-${item.name}-${idx}`}
                            className="inline-flex items-baseline gap-1 min-w-0"
                          >
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-full self-center shrink-0"
                              style={{
                                backgroundColor:
                                  CATEGORY_DOT_COLOR[item.category],
                              }}
                            />
                            <span className="font-medium text-slate-100">
                              {item.name}
                            </span>
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Unlabeled Brewfather Teaser Text */}
      {teaserText && (
        <div
          className={`relative z-10 border-t border-white/10 ${
            compact
              ? 'mt-1 pt-1 xl:mt-2 xl:pt-1.5'
              : 'mt-2 pt-1.5 xl:mt-2.5 xl:pt-2'
          }`}
        >
          <p
            className={`leading-snug text-slate-200/95 line-clamp-2 ${
              compact ? 'text-[11.5px] xl:text-[13.5px]' : 'text-xs xl:text-[13.5px]'
            }`}
          >
            {teaserText}
          </p>
        </div>
      )}
    </button>
  );
}
