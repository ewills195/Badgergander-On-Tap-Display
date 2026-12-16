import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

interface AutoFitColumnProps {
  /** Enable automatic vertical scale-to-fit inside available column height */
  enabled: boolean;
  /** Stable key representing content changes that should trigger re-measurement */
  fitKey: string;
  /** Minimum scale factor floor to preserve legibility */
  minScale?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Guarantees column content always fits inside its available vertical height without scrolling.
 * When content overflows, it proportionally widens the logical flow width by `1 / scale` and
 * applies `transform: scale(scale)` from top-left so cards remain flush edge-to-edge while
 * fitting cleanly inside the viewport height.
 */
export function AutoFitColumn({
  enabled,
  fitKey,
  minScale = 0.28,
  className = '',
  children,
}: AutoFitColumnProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);

  const recompute = useCallback(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    if (!enabled) {
      inner.style.width = '';
      inner.style.transform = '';
      inner.style.transformOrigin = '';
      return;
    }

    // Reserve a tiny 2px bottom safety margin so borders and shadows never clip
    const availableH = outer.clientHeight - 2;
    if (availableH <= 40) return;

    // 1. Test natural 1.0x layout first
    inner.style.transformOrigin = 'top left';
    inner.style.width = '100%';
    inner.style.transform = 'none';

    const naturalH = inner.scrollHeight;
    if (naturalH <= availableH) {
      return;
    }

    // 2. Binary-search the largest scale in [minScale, 1] where widened content fits vertically.
    //    Because widening logical width to (100 / s)% also reduces text line-wrapping,
    //    this converges in 8 synchronous passes (<1ms) to the largest readable scale.
    let lo = minScale;
    let hi = 1;

    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      inner.style.width = `${(100 / mid).toFixed(4)}%`;
      const measuredH = inner.scrollHeight;
      if (measuredH * mid <= availableH) {
        lo = mid;
      } else {
        hi = mid;
      }
    }

    const finalScale = Math.max(minScale, Math.min(1, Number(lo.toFixed(4))));
    inner.style.width = `${(100 / finalScale).toFixed(4)}%`;
    inner.style.transform = `scale(${finalScale})`;
  }, [enabled, minScale]);

  const scheduleRecompute = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      recompute();
    });
  }, [recompute]);

  // Synchronous measurement before paint whenever data or mode changes
  useLayoutEffect(() => {
    recompute();
  }, [recompute, fitKey]);

  // Re-measure on container resize, DOM content updates, and webfont load
  useEffect(() => {
    if (!enabled) return;

    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const ro = new ResizeObserver(() => {
      scheduleRecompute();
    });
    ro.observe(outer);

    const mo = new MutationObserver(() => {
      scheduleRecompute();
    });
    mo.observe(inner, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) {
        scheduleRecompute();
      }
    });

    return () => {
      cancelled = true;
      ro.disconnect();
      mo.disconnect();
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [enabled, scheduleRecompute]);

  if (!enabled) {
    return <div className={`@container min-w-0 ${className}`}>{children}</div>;
  }

  return (
    <div
      ref={outerRef}
      className={`@container relative h-full min-h-0 min-w-0 overflow-hidden ${className}`}
    >
      <div ref={innerRef} className="p-1.5 will-change-transform">
        {children}
      </div>
    </div>
  );
}
