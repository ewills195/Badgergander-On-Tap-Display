import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { BrewfatherReading, TempUnit } from '../types/brewfather';
import {
  calcTargetAttenuationProgress,
  convertTempValue,
  formatTemp,
} from '../services/brewfatherApi';

interface FermentationChartProps {
  readings: BrewfatherReading[];
  og: number | null;
  estFg: number | null;
  tempUnit: TempUnit;
  compact?: boolean;
  chartHeight?: number;
}

type RangeKey = 'all' | '7d' | '48h';

/**
 * Builds a smooth cubic Bezier path (Catmull-Rom with clamped tangents so
 * sharp fermentation steps never overshoot or create loops).
 */
function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    // Clamp Y control points within segment bounds to keep curves monotonic
    const minY = Math.min(p1.y, p2.y);
    const maxY = Math.max(p1.y, p2.y);
    const clampedCp1y = Math.max(minY, Math.min(maxY, cp1y));
    const clampedCp2y = Math.max(minY, Math.min(maxY, cp2y));

    d += ` C ${cp1x.toFixed(1)} ${clampedCp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${clampedCp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function FermentationChart({
  readings,
  og,
  estFg,
  tempUnit,
  compact = false,
  chartHeight,
}: FermentationChartProps) {
  const uid = useId();
  const gradientId = `sgAreaGrad-${uid}`;
  const [range, setRange] = useState<RangeKey>('all');
  const [showTemp, setShowTemp] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState(820);
  const chartBoxRef = useRef<HTMLDivElement | null>(null);
  const isPointerScrubbing = useRef(false);

  // Track container width so the SVG fills 100% width while keeping an exact, bounded height
  useEffect(() => {
    const el = chartBoxRef.current;
    if (!el) return;

    const update = () => {
      const next = Math.max(360, Math.round(el.clientWidth));
      setMeasuredWidth((prev) => (Math.abs(prev - next) >= 4 ? next : prev));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const filtered = useMemo(() => {
    if (readings.length === 0) return [];
    if (range === 'all') return readings;
    const latestTime = readings[readings.length - 1].time;
    const windowMs = range === '7d' ? 7 * 24 * 3600 * 1000 : 48 * 3600 * 1000;
    const cutoff = latestTime - windowMs;
    const subset = readings.filter((r) => r.time >= cutoff);
    return subset.length >= 2 ? subset : readings;
  }, [readings, range]);

  const width = measuredWidth;
  const height = chartHeight ?? (compact ? 165 : 220);
  const pad = { top: 12, right: 44, bottom: 24, left: 54 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const chartData = useMemo(() => {
    if (filtered.length === 0) return null;

    const minTime = filtered[0].time;
    const maxTime = filtered[filtered.length - 1].time;
    const timeSpan = Math.max(1, maxTime - minTime);

    const sgValues = filtered
      .map((r) => r.sg)
      .filter((v): v is number => v != null && !Number.isNaN(v));
    if (og != null) sgValues.push(og);
    if (estFg != null) sgValues.push(estFg);

    const sgMinRaw = sgValues.length > 0 ? Math.min(...sgValues) : 1.0;
    const sgMaxRaw = sgValues.length > 0 ? Math.max(...sgValues) : 1.06;
    const sgPad = Math.max(0.003, (sgMaxRaw - sgMinRaw) * 0.12);
    const sgMin = Math.max(0.99, sgMinRaw - sgPad);
    const sgMax = sgMaxRaw + sgPad;
    const sgSpan = Math.max(0.005, sgMax - sgMin);

    const tempValues = filtered
      .map((r) => (r.temp != null ? convertTempValue(r.temp, tempUnit) : null))
      .filter((v): v is number => v != null && !Number.isNaN(v));

    const tempMinRaw =
      tempValues.length > 0 ? Math.min(...tempValues) : tempUnit === 'F' ? 60 : 15;
    const tempMaxRaw =
      tempValues.length > 0 ? Math.max(...tempValues) : tempUnit === 'F' ? 75 : 24;
    const tempPad = Math.max(1.5, (tempMaxRaw - tempMinRaw) * 0.18);
    const tempMin = tempMinRaw - tempPad;
    const tempMax = tempMaxRaw + tempPad;
    const tempSpan = Math.max(2, tempMax - tempMin);

    const xFor = (t: number) => pad.left + ((t - minTime) / timeSpan) * plotW;
    const ySgFor = (sg: number) => pad.top + ((sgMax - sg) / sgSpan) * plotH;
    const yTempFor = (temp: number) => pad.top + ((tempMax - temp) / tempSpan) * plotH;

    const sgPoints = filtered
      .filter((r): r is BrewfatherReading & { sg: number } => r.sg != null)
      .map((r) => ({ x: xFor(r.time), y: ySgFor(r.sg), r }));

    const tempPoints = filtered
      .filter((r): r is BrewfatherReading & { temp: number } => r.temp != null)
      .map((r) => ({
        x: xFor(r.time),
        y: yTempFor(convertTempValue(r.temp, tempUnit)),
        r,
      }));

    const sgPath = buildSmoothPath(sgPoints);
    const sgAreaPath =
      sgPoints.length > 1
        ? `${sgPath} L ${sgPoints[sgPoints.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${sgPoints[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
        : '';
    const tempPath = buildSmoothPath(tempPoints);

    const latestSgPoint =
      sgPoints.length > 0 ? sgPoints[sgPoints.length - 1] : null;

    const sgTicks = [0, 0.33, 0.66, 1].map((f) => {
      const val = sgMax - f * sgSpan;
      return { val, y: pad.top + f * plotH };
    });

    const tempTicks = [0, 0.5, 1].map((f) => {
      const val = tempMax - f * tempSpan;
      return { val, y: pad.top + f * plotH };
    });

    const xTicks = [0, 0.33, 0.66, 1].map((f) => {
      const ts = minTime + f * timeSpan;
      return {
        x: pad.left + f * plotW,
        label: new Date(ts).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
      };
    });

    const estFgY = estFg != null ? ySgFor(estFg) : null;

    return {
      minTime,
      maxTime,
      timeSpan,
      sgPoints,
      tempPoints,
      latestSgPoint,
      sgPath,
      sgAreaPath,
      tempPath,
      sgTicks,
      tempTicks,
      xTicks,
      estFgY,
      xFor,
      ySgFor,
      yTempFor,
    };
  }, [filtered, og, estFg, tempUnit, plotW, plotH, pad.left, pad.top]);

  if (!chartData || filtered.length < 2) {
    return (
      <div
        className="flex items-center justify-center border-t border-white/10 text-sm text-slate-400 font-mono"
        style={{ height: `${Math.max(100, Math.round(height * 0.65))}px` }}
      >
        Waiting for Brewfather hydrometer readings…
      </div>
    );
  }

  const activeReading =
    selectedIdx != null && filtered[selectedIdx] ? filtered[selectedIdx] : null;
  const activeX = activeReading ? chartData.xFor(activeReading.time) : null;
  const activeXPercent =
    activeX != null ? Math.max(18, Math.min(82, (activeX / width) * 100)) : 50;
  const activeAtten =
    activeReading?.sg != null
      ? calcTargetAttenuationProgress(og, activeReading.sg, estFg)
      : null;

  const updateIndexFromClientX = (clientX: number, svgEl: SVGSVGElement) => {
    const rect = svgEl.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(pad.left, Math.min(width - pad.right, relX));
    const ratio = (clampedX - pad.left) / plotW;
    const targetTime = chartData.minTime + ratio * chartData.timeSpan;

    let nearest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < filtered.length; i++) {
      const d = Math.abs(filtered[i].time - targetTime);
      if (d < bestDist) {
        bestDist = d;
        nearest = i;
      }
    }
    setSelectedIdx(nearest);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    isPointerScrubbing.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateIndexFromClientX(e.clientX, e.currentTarget);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' || isPointerScrubbing.current) {
      updateIndexFromClientX(e.clientX, e.currentTarget);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    isPointerScrubbing.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div className="flex flex-col gap-1 pt-1.5 border-t border-white/10">
      {/* Compact Legend & Range Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-semibold text-sky-400">
            <span className="w-3 h-1 rounded-full bg-sky-400 inline-block" />
            Gravity
          </span>
          <button
            type="button"
            onClick={() => setShowTemp((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 font-semibold transition-opacity cursor-pointer whitespace-nowrap shrink-0 ${
              showTemp
                ? 'text-amber-300'
                : 'text-slate-500 line-through opacity-75 hover:opacity-100'
            }`}
            title="Toggle temperature line"
          >
            <span className="w-3 h-1 rounded-full bg-amber-400 inline-block" />
            Temp (°{tempUnit})
          </button>
          {estFg != null && (
            <span className="inline-flex items-center gap-1.5 text-slate-300 font-mono text-[11px]">
              <span className="w-3 border-t-2 border-dashed border-emerald-400/80 inline-block" />
              Target {estFg.toFixed(3)}
            </span>
          )}
        </div>

        {/* Compact Range Switcher */}
        <div className="flex items-center gap-0.5 bg-slate-950/75 p-0.5 rounded-lg border border-white/10">
          {(['all', '7d', '48h'] as RangeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setRange(key);
                setSelectedIdx(null);
              }}
              className={`px-2 py-0.5 text-[11px] font-mono font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                range === key
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {key === 'all' ? 'All' : key}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Curve + Floating Glass Tooltip */}
      <div
        ref={chartBoxRef}
        className="relative w-full"
        style={{ height: `${height}px` }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          className="block w-full h-full overflow-visible select-none cursor-crosshair"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onMouseLeave={() => {
            if (!isPointerScrubbing.current) setSelectedIdx(null);
          }}
          role="img"
          aria-label="Fermentation specific gravity and temperature curve"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines + SG labels */}
          {chartData.sgTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={tick.y}
                y2={tick.y}
                stroke="rgba(255,255,255,0.07)"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={tick.y + 4.5}
                textAnchor="end"
                className="fill-sky-300 text-[12px] font-mono font-semibold"
              >
                {tick.val.toFixed(3)}
              </text>
            </g>
          ))}

          {/* Right Y-axis Temp labels */}
          {showTemp &&
            chartData.tempTicks.map((tick, i) => (
              <text
                key={i}
                x={width - pad.right + 8}
                y={tick.y + 4.5}
                textAnchor="start"
                className="fill-amber-300 text-[12px] font-mono font-semibold"
              >
                {tick.val.toFixed(0)}°
              </text>
            ))}

          {/* X-axis labels */}
          {chartData.xTicks.map((tick, i) => (
            <text
              key={i}
              x={tick.x}
              y={height - 6}
              textAnchor={
                i === 0
                  ? 'start'
                  : i === chartData.xTicks.length - 1
                  ? 'end'
                  : 'middle'
              }
              className="fill-slate-400 text-[11px] font-mono font-medium"
            >
              {tick.label}
            </text>
          ))}

          {/* Target Est. FG dashed line */}
          {chartData.estFgY != null &&
            chartData.estFgY >= pad.top &&
            chartData.estFgY <= pad.top + plotH && (
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={chartData.estFgY}
                y2={chartData.estFgY}
                stroke="rgba(52, 211, 153, 0.72)"
                strokeDasharray="6 5"
                strokeWidth="1.6"
              />
            )}

          {/* SG smooth area & spline */}
          {chartData.sgAreaPath && (
            <path d={chartData.sgAreaPath} fill={`url(#${gradientId})`} />
          )}
          {chartData.sgPath && (
            <path
              d={chartData.sgPath}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Temperature smooth spline */}
          {showTemp && chartData.tempPath && (
            <path
              d={chartData.tempPath}
              fill="none"
              stroke="#fb923c"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.88"
            />
          )}

          {/* Glowing live endpoint dot on latest SG point */}
          {chartData.latestSgPoint && !activeReading && (
            <g>
              <circle
                cx={chartData.latestSgPoint.x}
                cy={chartData.latestSgPoint.y}
                r="8.5"
                fill="rgba(56, 189, 248, 0.22)"
                className="animate-pulse"
              />
              <circle
                cx={chartData.latestSgPoint.x}
                cy={chartData.latestSgPoint.y}
                r="4.2"
                fill="#7dd3fc"
                stroke="#090d16"
                strokeWidth="1.8"
              />
            </g>
          )}

          {/* Mouse hover crosshair */}
          {activeReading && activeX != null && (
            <g>
              <line
                x1={activeX}
                x2={activeX}
                y1={pad.top}
                y2={pad.top + plotH}
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="1.4"
                strokeDasharray="3 3"
              />
              {activeReading.sg != null && (
                <circle
                  cx={activeX}
                  cy={chartData.ySgFor(activeReading.sg)}
                  r="5.5"
                  fill="#38bdf8"
                  stroke="#090d16"
                  strokeWidth="2"
                />
              )}
              {showTemp && activeReading.temp != null && (
                <circle
                  cx={activeX}
                  cy={chartData.yTempFor(
                    convertTempValue(activeReading.temp, tempUnit)
                  )}
                  r="5"
                  fill="#fb923c"
                  stroke="#090d16"
                  strokeWidth="2"
                />
              )}
            </g>
          )}
        </svg>

        {/* Floating Glassmorphic Hover Tooltip (no layout shift) */}
        {activeReading && (
          <div
            className="pointer-events-none absolute top-1 z-20 -translate-x-1/2 rounded-lg border border-white/18 bg-slate-950/92 px-2.5 py-1.5 text-[11px] font-mono text-slate-200 shadow-xl backdrop-blur-md whitespace-nowrap"
            style={{ left: `${activeXPercent}%` }}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-slate-400">
                {new Date(activeReading.time).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </span>
              {activeReading.sg != null && (
                <span className="text-sky-300 font-bold">
                  {activeReading.sg.toFixed(3)}
                </span>
              )}
              {activeReading.temp != null && (
                <span className="text-amber-300 font-bold">
                  {formatTemp(activeReading.temp, tempUnit)}
                </span>
              )}
              {activeAtten != null && (
                <span className="text-emerald-300 font-bold">
                  {activeAtten.toFixed(0)}%
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
