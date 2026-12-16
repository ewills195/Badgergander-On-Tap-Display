import { useEffect, useState } from 'react';

const BASE_STAGE_WIDTH = 1920;
const BASE_STAGE_HEIGHT = 1080;

export interface ViewportStageMetrics {
  /** True when locked to the 1080p logical canvas (landscape + fitToScreen enabled) */
  isStageActive: boolean;
  /** Uniform CSS transform scale from logical stage pixels to CSS viewport pixels */
  scale: number;
  /** Logical stage width in px (1920 on 16:9 displays) */
  stageWidth: number;
  /** Logical stage height in px (1080 on 16:9 displays) */
  stageHeight: number;
}

function measureStage(enabled: boolean): ViewportStageMetrics {
  if (typeof window === 'undefined' || !enabled) {
    return {
      isStageActive: false,
      scale: 1,
      stageWidth: BASE_STAGE_WIDTH,
      stageHeight: BASE_STAGE_HEIGHT,
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Enable fixed 1080p logical canvas on landscape screens (including Fire TV 960x540 CSS px,
  // 720p, 1080p, 1440p, and 4K). Portrait phones naturally fall back to stacked scrolling.
  if (vw < 640 || vh < 320 || vw < vh) {
    return {
      isStageActive: false,
      scale: 1,
      stageWidth: vw,
      stageHeight: vh,
    };
  }

  const scale = Math.min(vw / BASE_STAGE_WIDTH, vh / BASE_STAGE_HEIGHT);
  const stageWidth = Math.max(BASE_STAGE_WIDTH, Math.round(vw / scale));
  const stageHeight = Math.max(BASE_STAGE_HEIGHT, Math.round(vh / scale));

  return {
    isStageActive: true,
    scale,
    stageWidth,
    stageHeight,
  };
}

/**
 * Normalizes landscape displays (especially Fire TV Stick's 960x540 CSS viewport at 2x DPR)
 * onto a true 1920x1080 logical canvas scaled seamlessly to fill the screen with zero
 * letterboxing and zero scrolling.
 */
export function useViewportStage(enabled: boolean): ViewportStageMetrics {
  const [metrics, setMetrics] = useState<ViewportStageMetrics>(() =>
    measureStage(enabled)
  );

  useEffect(() => {
    const update = () => setMetrics(measureStage(enabled));
    update();

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, [enabled]);

  // Prevent stray root scrollbars or overscroll bounce when locked to a single screen
  useEffect(() => {
    if (!metrics.isStageActive) return;

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlHeight = html.style.height;
    const prevBodyHeight = body.style.height;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.style.height = '100%';
    body.style.height = '100%';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.style.height = prevHtmlHeight;
      body.style.height = prevBodyHeight;
    };
  }, [metrics.isStageActive]);

  return metrics;
}
