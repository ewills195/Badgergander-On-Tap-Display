import { useRef } from 'react';
import { X } from 'lucide-react';
import { BeerGlassIcon } from './BeerGlassIcon';
import { FermentationChart } from './FermentationChart';
import {
  formatShortDate,
  getAbv,
  getBatchName,
  getBatchNoteEntries,
  getEstFg,
  getIbu,
  getOg,
  getRecipeNotes,
  getSrm,
  getStyleName,
  getTastingNotes,
  getTeaserText,
} from '../services/brewfatherApi';
import type {
  BrewfatherBatch,
  BrewfatherReading,
  TempUnit,
} from '../types/brewfather';
import { useDpadNavigation } from '../utils/useDpadNavigation';
import { normalizeGrainName } from '../utils/brewSheet';

interface BatchDetailModalProps {
  batch: BrewfatherBatch | null;
  readings: BrewfatherReading[];
  loadingReadings?: boolean;
  tempUnit: TempUnit;
  normalizeGrainNames?: boolean;
  onClose: () => void;
}

export function BatchDetailModal({
  batch,
  readings,
  loadingReadings = false,
  tempUnit,
  normalizeGrainNames = true,
  onClose,
}: BatchDetailModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);

  useDpadNavigation({
    containerRef: modalRef,
    active: Boolean(batch),
    trapFocus: true,
    autoFocus: true,
    onBack: onClose,
  });

  if (!batch) return null;

  const name = getBatchName(batch);
  const style = getStyleName(batch);
  const abv = getAbv(batch);
  const ibu = getIbu(batch);
  const srm = getSrm(batch);
  const og = getOg(batch);
  const estFg = getEstFg(batch);
  const measuredFg = batch.measuredFg;

  const fermentables = batch.recipe?.fermentables || [];
  const hops = batch.recipe?.hops || [];
  const miscs = batch.recipe?.miscs || [];
  const yeasts = batch.recipe?.yeasts || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 backdrop-blur-sm p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${name} recipe and batch details`}
    >
      <div
        ref={modalRef}
        className="animate-modal-in w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-white/15 bg-slate-900/98 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/12">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <BeerGlassIcon srm={srm} style={style} className="w-10 h-14 shrink-0" />
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-extrabold text-white tracking-tight leading-tight break-words">
                {name}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                <span className="text-rose-300 font-semibold">{style}</span>
                {batch.batchNo != null && (
                  <>
                    <span className="mx-2 text-slate-600">·</span>
                    <span className="font-mono">Batch #{batch.batchNo}</span>
                  </>
                )}
                <span className="mx-2 text-slate-600">·</span>
                <span>{batch.status}</span>
                {batch.brewDate && (
                  <>
                    <span className="mx-2 text-slate-600">·</span>
                    <span className="font-mono">
                      Brewed {formatShortDate(batch.brewDate)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-initial-focus="true"
            onClick={onClose}
            className="h-10 w-10 flex items-center justify-center rounded-xl text-slate-300 hover:text-white bg-white/5 hover:bg-white/12 transition-colors cursor-pointer shrink-0"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Centered Vital Specs */}
        <div className="grid grid-cols-3 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/12 border-b border-white/12 py-4 text-center">
          <div className="py-1 sm:py-0 px-2">
            <div className="text-xs font-semibold text-slate-400">ABV</div>
            <div className="mt-1 text-xl font-extrabold text-white font-mono">
              {abv != null ? `${abv.toFixed(1)}%` : '—'}
            </div>
          </div>
          <div className="py-1 sm:py-0 px-2">
            <div className="text-xs font-semibold text-slate-400">IBU</div>
            <div className="mt-1 text-xl font-extrabold text-white font-mono">
              {ibu != null ? Math.round(ibu) : '—'}
            </div>
          </div>
          <div className="py-1 sm:py-0 px-2">
            <div className="text-xs font-semibold text-slate-400">SRM</div>
            <div className="mt-1 text-xl font-extrabold text-white font-mono">
              {srm != null ? srm.toFixed(1) : '—'}
            </div>
          </div>
          <div className="py-1 sm:py-0 px-2">
            <div className="text-xs font-semibold text-slate-400">OG</div>
            <div className="mt-1 text-xl font-extrabold text-white font-mono">
              {og != null ? og.toFixed(3) : '—'}
            </div>
          </div>
          <div className="py-1 sm:py-0 px-2">
            <div className="text-xs font-semibold text-slate-400">FG</div>
            <div className="mt-1 text-xl font-extrabold text-white font-mono">
              {measuredFg != null
                ? measuredFg.toFixed(3)
                : estFg != null
                ? estFg.toFixed(3)
                : '—'}
            </div>
          </div>
        </div>

        {/* Fermentation readings if available or currently lazy-loading */}
        {(readings.length >= 2 || loadingReadings) && (
          <div className="py-4 border-b border-white/12">
            <div className="text-sm font-semibold text-slate-200 mb-1">
              Fermentation Telemetry
            </div>
            {readings.length >= 2 ? (
              <FermentationChart
                readings={readings}
                og={og}
                estFg={estFg}
                tempUnit={tempUnit}
              />
            ) : (
              <div className="flex items-center justify-center h-28 rounded-xl border border-white/10 bg-slate-950/50 text-xs font-mono text-slate-400 animate-pulse">
                Loading fermentation telemetry…
              </div>
            )}
          </div>
        )}

        {/* Teaser, Tasting, Recipe & Batch Notes */}
        {(() => {
          const teaserText = getTeaserText(batch);
          const tastingNotes = getTastingNotes(batch);
          const recipeNotes = getRecipeNotes(batch);
          const batchNoteEntries = getBatchNoteEntries(batch);
          if (
            !teaserText &&
            !tastingNotes &&
            !recipeNotes &&
            batchNoteEntries.length === 0
          ) {
            return null;
          }
          return (
            <div className="py-4 border-b border-white/12 space-y-3.5">
              {teaserText && (
                <p className="text-base text-slate-100 leading-relaxed whitespace-pre-line">
                  {teaserText}
                </p>
              )}

              {tastingNotes && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                    Tasting Notes
                  </div>
                  <p className="mt-1 text-base text-slate-100 leading-relaxed whitespace-pre-line">
                    {tastingNotes}
                  </p>
                </div>
              )}

              {recipeNotes && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Recipe Notes
                  </div>
                  <p className="mt-1 text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                    {recipeNotes}
                  </p>
                </div>
              )}

              {batchNoteEntries.length > 0 && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                    Batch Notes
                  </div>
                  <ul className="mt-1.5 space-y-2">
                    {batchNoteEntries.map((entry, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-white/8 bg-slate-950/60 px-3 py-2 text-sm text-slate-200 leading-relaxed"
                      >
                        {(entry.status || entry.timestamp) && (
                          <div className="text-[11px] font-mono text-slate-400 mb-0.5">
                            {[
                              entry.status,
                              entry.timestamp
                                ? formatShortDate(entry.timestamp)
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}
                        <p className="whitespace-pre-line">{entry.text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })()}

        {/* Recipe Bill (Fermentables / Hops / Additions / Yeast) */}
        {(fermentables.length > 0 ||
          hops.length > 0 ||
          miscs.length > 0 ||
          yeasts.length > 0) && (
          <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm">
            {fermentables.length > 0 && (
              <div>
                <div className="font-bold text-amber-300 mb-2">Fermentables</div>
                <ul className="space-y-1.5 text-slate-300">
                  {fermentables.map((f, idx) => (
                    <li
                      key={`${f._id || f.name}-${idx}`}
                      className="flex justify-between gap-2"
                    >
                      <span className="truncate">
                        {normalizeGrainName(f.name, normalizeGrainNames)}
                      </span>
                      {f.percentage != null && (
                        <span className="font-mono text-slate-200 shrink-0">
                          {f.percentage.toFixed(0)}%
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {hops.length > 0 && (
              <div>
                <div className="font-bold text-emerald-300 mb-2">Hops</div>
                <ul className="space-y-1.5 text-slate-300">
                  {hops.map((h, idx) => (
                    <li
                      key={`${h._id || h.name}-${idx}`}
                      className="flex justify-between gap-2"
                    >
                      <span className="truncate">{h.name}</span>
                      <span className="font-mono text-slate-200 shrink-0">
                        {h.use || ''}{' '}
                        {h.time != null
                          ? `${h.time}${
                              h.timeUnit === 'day' ||
                              (!h.timeUnit && h.use === 'Dry Hop')
                                ? 'd'
                                : 'm'
                            }`
                          : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {yeasts.length > 0 && (
              <div>
                <div className="font-bold text-sky-300 mb-2">Yeast</div>
                <ul className="space-y-1.5 text-slate-300">
                  {yeasts.map((y, idx) => (
                    <li key={`${y._id || y.name}-${idx}`}>
                      <div className="text-slate-100 font-medium">{y.name}</div>
                      {(y.laboratory || y.productId) && (
                        <div className="font-mono text-xs text-slate-400">
                          {[y.laboratory, y.productId].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {miscs.length > 0 && (
              <div className="sm:col-span-3 pt-3 border-t border-white/10">
                <div className="font-bold text-violet-300 mb-2">
                  Additions &amp; Miscs
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-slate-300">
                  {miscs.map((m, idx) => (
                    <li
                      key={`${m._id || m.name}-${idx}`}
                      className="flex justify-between gap-2"
                    >
                      <span className="truncate">{m.name}</span>
                      <span className="font-mono text-xs text-slate-400 shrink-0">
                        {[m.type, m.use].filter(Boolean).join(' · ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
