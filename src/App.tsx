import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Maximize2,
  Minimize2,
  RefreshCw,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import taproomBackdrop from './assets/images/taproom_backdrop_1795141095071.jpg';
import { AutoFitColumn } from './components/AutoFitColumn';
import { BreweryLogo } from './components/BreweryLogo';
import { TapCard, type CardDensity } from './components/TapCard';
import { OnDeckCard } from './components/OnDeckCard';
import { FermentingCard } from './components/FermentingCard';
import { PlanningCard } from './components/PlanningCard';
import { BatchDetailModal } from './components/BatchDetailModal';
import { SettingsModal } from './components/SettingsModal';
import { createSampleTaproomData } from './data/sampleBatches';
import { useViewportStage } from './hooks/useViewportStage';
import {
  fetchAllTaproomData,
  fetchBatchReadings,
} from './services/brewfatherApi';
import type {
  BrewfatherBatch,
  TaproomData,
  TaproomSettings,
} from './types/brewfather';
import {
  getCachedTaproomData,
  getCredentials,
  getSettings,
  saveCachedTaproomData,
  saveCredentials,
  saveSettings,
} from './utils/storage';
import { useDpadNavigation } from './utils/useDpadNavigation';

function compareByBatchOrder(
  a: BrewfatherBatch,
  b: BrewfatherBatch,
  order: 'asc' | 'desc'
): number {
  const numA = a.batchNo ?? (order === 'asc' ? Number.MAX_SAFE_INTEGER : -1);
  const numB = b.batchNo ?? (order === 'asc' ? Number.MAX_SAFE_INTEGER : -1);
  if (numA !== numB) {
    return order === 'asc' ? numA - numB : numB - numA;
  }
  const dateA = a.brewDate || a.bottlingDate || 0;
  const dateB = b.brewDate || b.bottlingDate || 0;
  return order === 'asc' ? dateA - dateB : dateB - dateA;
}

export default function App() {
  const [creds, setCreds] = useState(() => getCredentials());
  const [settings, setSettings] = useState<TaproomSettings>(() => getSettings());

  const [data, setData] = useState<TaproomData | null>(() => {
    const initialCreds = getCredentials();
    if (initialCreds.userId && initialCreds.apiKey) {
      return getCachedTaproomData(initialCreds.userId);
    }
    return null;
  });
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedBatch, setSelectedBatch] = useState<BrewfatherBatch | null>(
    null
  );
  const [loadingModalReadings, setLoadingModalReadings] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const mainWorkspaceRef = useRef<HTMLDivElement | null>(null);
  const activeFetchRef = useRef<AbortController | null>(null);

  const stage = useViewportStage(settings.fitToScreen);

  const hasCredentials = Boolean(creds.userId && creds.apiKey);
  const hasOpenModal = settingsOpen || Boolean(selectedBatch);

  // Prevent Fire TV / Android WebView focus from leaking behind open modals
  useEffect(() => {
    const el = mainWorkspaceRef.current;
    if (!el) return;
    (el as HTMLElement & { inert: boolean }).inert = hasOpenModal;
  }, [hasOpenModal]);

  useDpadNavigation({
    containerRef: mainWorkspaceRef,
    active: !hasOpenModal,
    trapFocus: false,
    autoFocus: false,
  });

  // Track fullscreen state
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  // Keep wall display awake via Screen Wake Lock API while in fullscreen
  useEffect(() => {
    let cancelled = false;

    const requestLock = async () => {
      if (
        !isFullscreen ||
        !('wakeLock' in navigator) ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release().catch(() => {});
          return;
        }
        wakeLockRef.current = sentinel;
      } catch {
        // Wake Lock may be unsupported or blocked by browser policy
      }
    };

    const releaseLock = () => {
      if (wakeLockRef.current && !wakeLockRef.current.released) {
        wakeLockRef.current.release().catch(() => {});
      }
      wakeLockRef.current = null;
    };

    if (isFullscreen) {
      requestLock();
      const onVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          requestLock();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);
      return () => {
        cancelled = true;
        document.removeEventListener('visibilitychange', onVisibilityChange);
        releaseLock();
      };
    }

    releaseLock();
    return undefined;
  }, [isFullscreen]);

  const handleToggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  const loadLiveData = useCallback(async (userId: string, apiKey: string) => {
    if (!userId || !apiKey) return;

    activeFetchRef.current?.abort();
    const controller = new AbortController();
    activeFetchRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const result = await fetchAllTaproomData(
        userId,
        apiKey,
        controller.signal
      );
      if (controller.signal.aborted) return;
      setData(result);
      saveCachedTaproomData(userId, result);
      setIsSampleMode(false);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError')
      ) {
        return;
      }
      setError(
        err instanceof Error ? err.message : 'Unable to reach Brewfather API.'
      );
    } finally {
      if (activeFetchRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  // Initial load & auto-refresh timer
  useEffect(() => {
    if (!hasCredentials) return;
    loadLiveData(creds.userId, creds.apiKey);

    let timer: ReturnType<typeof setInterval> | undefined;
    if (settings.refreshMinutes > 0) {
      const intervalMs = settings.refreshMinutes * 60 * 1000;
      timer = setInterval(() => {
        loadLiveData(creds.userId, creds.apiKey);
      }, intervalMs);
    }

    return () => {
      if (timer) clearInterval(timer);
      activeFetchRef.current?.abort();
    };
  }, [
    hasCredentials,
    creds.userId,
    creds.apiKey,
    settings.refreshMinutes,
    loadLiveData,
  ]);

  // Lazy-load fermentation readings for Conditioning/Completed batches on modal open
  useEffect(() => {
    if (
      !selectedBatch ||
      isSampleMode ||
      !hasCredentials ||
      !data ||
      (selectedBatch.status !== 'Conditioning' &&
        selectedBatch.status !== 'Completed') ||
      selectedBatch._id in data.readingsByBatch
    ) {
      setLoadingModalReadings(false);
      return;
    }

    const controller = new AbortController();
    const batchId = selectedBatch._id;
    setLoadingModalReadings(true);

    fetchBatchReadings(batchId, creds.userId, creds.apiKey, controller.signal)
      .then((readings) => {
        if (controller.signal.aborted) return;
        setData((prev) => {
          if (!prev) return prev;
          const next: TaproomData = {
            ...prev,
            readingsByBatch: {
              ...prev.readingsByBatch,
              [batchId]: readings,
            },
          };
          saveCachedTaproomData(creds.userId, next);
          return next;
        });
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === 'AbortError')
        ) {
          return;
        }
        console.warn(`Could not lazy-load readings for batch ${batchId}:`, err);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingModalReadings(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [
    selectedBatch,
    isSampleMode,
    hasCredentials,
    data,
    creds.userId,
    creds.apiKey,
  ]);

  const handleLoadSample = () => {
    activeFetchRef.current?.abort();
    setData(createSampleTaproomData());
    setIsSampleMode(true);
    setError(null);
  };

  const handleSaveSettings = (
    userId: string,
    apiKey: string,
    nextSettings: TaproomSettings
  ) => {
    saveSettings(nextSettings);
    setSettings(nextSettings);

    if (userId && apiKey) {
      saveCredentials(userId, apiKey);
      setCreds({ userId, apiKey });
      const cached = getCachedTaproomData(userId);
      if (cached) {
        setData(cached);
        setIsSampleMode(false);
      }
      loadLiveData(userId, apiKey);
    }
  };

  const handleImportComplete = () => {
    const updatedCreds = getCredentials();
    const updatedSettings = getSettings();
    setCreds(updatedCreds);
    setSettings(updatedSettings);
    if (updatedCreds.userId && updatedCreds.apiKey) {
      const cached = getCachedTaproomData(updatedCreds.userId);
      if (cached) {
        setData(cached);
        setIsSampleMode(false);
      }
      loadLiveData(updatedCreds.userId, updatedCreds.apiKey);
    }
  };

  // LEFT 1: On-Tap beers — Completed batches listed in order of batch
  const onTapBatches = useMemo(() => {
    if (!data) return [];
    const sorted = [...data.completed].sort((a, b) =>
      compareByBatchOrder(a, b, settings.batchSortOrder)
    );
    return settings.maxOnTap > 0 ? sorted.slice(0, settings.maxOnTap) : sorted;
  }, [data, settings.batchSortOrder, settings.maxOnTap]);

  // LEFT 2: On-Deck beers — exclusively Brewfather "Conditioning" batches
  const onDeckBatches = useMemo(() => {
    if (!data) return [];
    return [...data.conditioning].sort((a, b) =>
      compareByBatchOrder(a, b, settings.batchSortOrder)
    );
  }, [data, settings.batchSortOrder]);

  // RIGHT 1: Fermenting — exclusively Brewfather "Fermenting" batches
  const fermentingBatches = useMemo(() => {
    if (!data) return [];
    return [...data.fermenting].sort((a, b) =>
      compareByBatchOrder(a, b, settings.batchSortOrder)
    );
  }, [data, settings.batchSortOrder]);

  // RIGHT 2: Next Up — active Brewing batches first, then planned batches
  const nextUpBatches = useMemo(() => {
    if (!data) return [];
    return [...data.brewing, ...data.planning].sort((a, b) => {
      const aBrewing = a.status === 'Brewing' ? 0 : 1;
      const bBrewing = b.status === 'Brewing' ? 0 : 1;
      if (aBrewing !== bBrewing) return aBrewing - bBrewing;

      const dateA = a.brewDate ?? Number.MAX_SAFE_INTEGER;
      const dateB = b.brewDate ?? Number.MAX_SAFE_INTEGER;
      if (dateA !== dateB) return dateA - dateB;
      return compareByBatchOrder(a, b, 'asc');
    });
  }, [data]);

  // Adaptive density for the left column before any auto-fit scaling is needed
  const leftDensity: CardDensity = useMemo(() => {
    const weight = onTapBatches.length * 2 + onDeckBatches.length;
    if (weight >= 9) return 'dense';
    if (weight >= 6) return 'compact';
    return 'comfortable';
  }, [onTapBatches.length, onDeckBatches.length]);

  // Adaptive fermentation chart height based on active fermenters & planned queue
  const fermentChartHeight = useMemo(() => {
    if (fermentingBatches.length <= 1) {
      if (nextUpBatches.length === 0) return 340;
      if (nextUpBatches.length <= 3) return 245;
      return 200;
    }
    if (fermentingBatches.length === 2) {
      return nextUpBatches.length === 0 ? 215 : 155;
    }
    return 125;
  }, [fermentingBatches.length, nextUpBatches.length]);

  const nextUpGridClass = useMemo(() => {
    if (nextUpBatches.length === 1) return 'grid-cols-1';
    if (nextUpBatches.length === 2 || nextUpBatches.length === 4) {
      return 'grid-cols-1 @[560px]:grid-cols-2';
    }
    return 'grid-cols-1 @[560px]:grid-cols-3';
  }, [nextUpBatches.length]);

  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    })
  );

  useEffect(() => {
    const updateClock = () => {
      setClockText(
        new Date().toLocaleTimeString(undefined, {
          hour: 'numeric',
          minute: '2-digit',
        })
      );
    };
    const id = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const syncSummaryText = data
    ? `${isSampleMode ? 'Sample' : 'Synced'} ${new Date(
        data.fetchedAt
      ).toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      })}`
    : 'Not connected';

  const statusDotClass = error
    ? 'bg-rose-400'
    : loading
    ? 'bg-sky-400 animate-pulse'
    : isSampleMode
    ? 'bg-amber-400'
    : data
    ? 'bg-emerald-400 animate-pulse'
    : 'bg-slate-500';

  const leftFitKey = [
    leftDensity,
    stage.stageWidth,
    stage.stageHeight,
    onTapBatches.map((b) => b._id).join(','),
    onDeckBatches.map((b) => b._id).join(','),
    isSampleMode ? '1' : '0',
    error ? '1' : '0',
    data?.fetchedAt ?? 0,
  ].join('|');

  const rightFitKey = [
    fermentChartHeight,
    stage.stageWidth,
    stage.stageHeight,
    fermentingBatches.map((b) => b._id).join(','),
    nextUpBatches.map((b) => b._id).join(','),
    isSampleMode ? '1' : '0',
    error ? '1' : '0',
    data?.fetchedAt ?? 0,
  ].join('|');

  const backdropPositionClass = stage.isStageActive ? 'absolute' : 'fixed';

  const boardContent = (
    <>
      {/* Backdrop Image + Measured Scrim + Atmospheric Vignette */}
      <div
        className={`${backdropPositionClass} inset-0 z-0 pointer-events-none bg-cover bg-center`}
        style={{ backgroundImage: `url(${taproomBackdrop})` }}
        aria-hidden="true"
      />
      <div
        className={`${backdropPositionClass} inset-0 z-0 pointer-events-none bg-gradient-to-b from-[#090d16]/88 via-[#090d16]/82 to-[#090d16]/96`}
        aria-hidden="true"
      />
      <div
        className={`${backdropPositionClass} inset-0 z-0 pointer-events-none`}
        style={{
          background:
            'radial-gradient(ellipse 85% 75% at 50% 40%, transparent 45%, rgba(4, 7, 15, 0.72) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Background App Shell (marked inert while a modal is open so Fire TV remote stays inside the modal) */}
      <div
        ref={mainWorkspaceRef}
        aria-hidden={hasOpenModal || undefined}
        className={`relative z-10 flex-1 flex flex-col w-full ${
          stage.isStageActive ? 'min-h-0 overflow-hidden' : ''
        }`}
      >
        {/* Slim Full-Width 1080p Masthead — maximizes vertical space for the beer board */}
        <header className="relative z-10 shrink-0 border-b border-white/10 bg-slate-950/76 backdrop-blur-md">
          <div className="w-full max-w-[2160px] mx-auto px-5 py-2 flex items-center justify-between gap-4">
            {/* Brand Lockup + Live Taproom Summary */}
            <div className="flex items-center gap-3.5 min-w-0">
              <BreweryLogo className="w-11 h-11 @[900px]:w-12 @[900px]:h-12 shrink-0" />
              <div className="min-w-0 flex items-baseline gap-4">
                <h1 className="text-xl @[900px]:text-2xl font-extrabold tracking-tight text-white leading-tight truncate">
                  {settings.breweryName}
                </h1>
                {data && (
                  <div className="hidden @[1180px]:flex items-center gap-2 text-xs font-mono text-slate-400 shrink-0">
                    <span className="text-slate-600" aria-hidden="true">
                      /
                    </span>
                    <span className="text-slate-200 font-semibold">
                      {onTapBatches.length} On Tap
                    </span>
                    {onDeckBatches.length > 0 && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-amber-300/90">
                          {onDeckBatches.length} On Deck
                        </span>
                      </>
                    )}
                    {fermentingBatches.length > 0 && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-sky-300/90">
                          {fermentingBatches.length} Fermenting
                        </span>
                      </>
                    )}
                    {nextUpBatches.length > 0 && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-violet-300/90">
                          {nextUpBatches.length} Next Up
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Kiosk Status Pill + Live Clock + Auto-Dimming Utilities */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden @[640px]:flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-white/10 text-xs font-mono text-slate-300">
                  <span className={`w-1.5 h-1.5 rounded-full ${statusDotClass}`} />
                  {loading ? 'Syncing…' : syncSummaryText}
                </span>
                <span className="text-sm font-mono font-semibold text-slate-200 tracking-tight">
                  {clockText}
                </span>
              </div>

              <div className="flex items-center gap-1.5 opacity-45 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
                {hasCredentials && (
                  <button
                    type="button"
                    onClick={() => loadLiveData(creds.userId, creds.apiKey)}
                    disabled={loading}
                    className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-white/10 bg-slate-900/75 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                    title="Refresh Brewfather data"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                    />
                    <span className="hidden @[760px]:inline">Sync</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/10 bg-slate-900/75 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen display'}
                  aria-label={
                    isFullscreen ? 'Exit fullscreen' : 'Fullscreen display'
                  }
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-white/12 bg-slate-900/80 hover:bg-slate-800 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer"
                  title="Taproom settings"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span className="hidden @[640px]:inline">Settings</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main 16:9 Landscape Workspace */}
        <main
          className={`relative z-10 flex-1 w-full max-w-[2160px] mx-auto px-4 py-2.5 flex flex-col gap-2.5 ${
            stage.isStageActive ? 'min-h-0 overflow-hidden' : ''
          }`}
        >
          {/* Sample Preview Notice */}
          {isSampleMode && (
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-950/35 px-4 py-1.5 text-xs text-amber-100 backdrop-blur-sm">
              <span>
                Viewing sample taproom batches. Connect your Brewfather User ID
                and API Key to display your live beers and fermentation curves.
              </span>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-100 font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Connect Brewfather
              </button>
            </div>
          )}

          {/* API Error Notice */}
          {error && (
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-950/45 px-4 py-2 text-xs text-rose-100">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  {error}
                  {data && !isSampleMode
                    ? ' Showing cached taplist until next sync.'
                    : ''}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadLiveData(creds.userId, creds.apiKey)}
                  className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold cursor-pointer"
                >
                  Check API Key
                </button>
              </div>
            </div>
          )}

          {/* Unconfigured First-Visit State */}
          {!hasCredentials && !data && !loading && (
            <section className="my-auto mx-auto max-w-xl w-full rounded-2xl border border-white/12 bg-slate-900/80 p-8 backdrop-blur-md text-center">
              <BreweryLogo className="w-32 h-32 mx-auto mb-5" />
              <h2 className="text-2xl @[640px]:text-3xl font-extrabold text-white tracking-tight text-balance">
                Connect Your Brewfather Brewery
              </h2>
              <p className="mt-3 text-base text-slate-300 leading-relaxed">
                Display your On-Tap beers with stats, ingredients, and tasting
                notes, Conditioning On-Deck lineup, live fermentation curves, and
                planned brews directly from Brewfather v2.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="h-12 inline-flex items-center gap-2 px-6 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Connect Brewfather API
                </button>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="h-12 px-6 rounded-xl border border-white/15 bg-slate-800/70 hover:bg-slate-800 text-sm font-semibold text-slate-200 transition-colors cursor-pointer"
                >
                  Preview Sample Taplist
                </button>
              </div>
            </section>
          )}

          {/* Loading Skeleton */}
          {loading && !data && (
            <div className="grid grid-cols-1 @[1024px]:grid-cols-12 gap-5 flex-1">
              <div className="@[1024px]:col-span-6 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-44 rounded-2xl border border-white/10 bg-slate-900/60 animate-pulse"
                  />
                ))}
              </div>
              <div className="@[1024px]:col-span-6 space-y-3">
                <div className="h-80 rounded-2xl border border-white/10 bg-slate-900/60 animate-pulse" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-32 rounded-xl border border-white/10 bg-slate-900/60 animate-pulse" />
                  <div className="h-32 rounded-xl border border-white/10 bg-slate-900/60 animate-pulse" />
                </div>
              </div>
            </div>
          )}

          {/* 16:9 TWO-COLUMN LANDSCAPE BOARD (1080p locked with per-column auto-fit) */}
          {data && (
            <div
              className={`grid grid-cols-1 @[1024px]:grid-cols-12 gap-4 flex-1 ${
                stage.isStageActive ? 'min-h-0 items-stretch' : 'items-start'
              }`}
            >
              {/* LEFT SIDE: 1. On-Tap (Full Details) + 2. On-Deck (Conditioning) */}
              <AutoFitColumn
                enabled={stage.isStageActive}
                fitKey={leftFitKey}
                className="@[1024px]:col-span-6"
              >
                <div className="flex flex-col gap-4">
                  {/* LEFT 1: ON TAP */}
                  <section aria-labelledby="section-ontap">
                    <div className="flex items-center gap-2.5 mb-2">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full bg-rose-400 shrink-0"
                      />
                      <h2
                        id="section-ontap"
                        className="text-base font-extrabold text-white tracking-[0.09em] uppercase shrink-0"
                      >
                        On Tap
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-white/8 border border-white/10 text-xs font-mono text-slate-300 shrink-0">
                        {onTapBatches.length}{' '}
                        {onTapBatches.length === 1 ? 'beer' : 'beers'}
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex-1 h-px bg-gradient-to-r from-white/16 to-transparent"
                      />
                    </div>

                    {onTapBatches.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-white/15 bg-slate-900/50 p-5 text-center text-sm text-slate-400">
                        No Completed batches currently in Brewfather.
                      </div>
                    ) : (
                      <div
                        className={`flex flex-col ${
                          leftDensity === 'dense'
                            ? 'gap-2'
                            : leftDensity === 'compact'
                            ? 'gap-2.5'
                            : 'gap-3'
                        }`}
                      >
                        {onTapBatches.map((batch, idx) => (
                          <TapCard
                            key={batch._id}
                            batch={batch}
                            tapNumber={idx + 1}
                            density={leftDensity}
                            onSelectBatch={setSelectedBatch}
                          />
                        ))}
                      </div>
                    )}
                  </section>

                  {/* LEFT 2: ON DECK (Conditioning batches only) */}
                  {onDeckBatches.length > 0 && (
                    <section aria-labelledby="section-ondeck">
                      <div className="flex items-center gap-2.5 mb-2">
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                        />
                        <h2
                          id="section-ondeck"
                          className="text-base font-extrabold text-amber-200 tracking-[0.09em] uppercase shrink-0"
                        >
                          On Deck
                        </h2>
                        <span className="px-2 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/20 text-xs font-mono text-amber-200/90 shrink-0">
                          {onDeckBatches.length} conditioning
                        </span>
                        <span
                          aria-hidden="true"
                          className="flex-1 h-px bg-gradient-to-r from-amber-300/22 to-transparent"
                        />
                      </div>

                      <div
                        className={`grid gap-2.5 ${
                          onDeckBatches.length === 1
                            ? 'grid-cols-1'
                            : 'grid-cols-1 @[560px]:grid-cols-2'
                        }`}
                      >
                        {onDeckBatches.map((batch) => (
                          <OnDeckCard
                            key={batch._id}
                            batch={batch}
                            compact={onDeckBatches.length >= 2}
                            onSelectBatch={setSelectedBatch}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </AutoFitColumn>

              {/* RIGHT SIDE: 1. Fermenting + 2. Next Up (Brewing & Planned Batches) */}
              <AutoFitColumn
                enabled={stage.isStageActive}
                fitKey={rightFitKey}
                className="@[1024px]:col-span-6"
              >
                <div className="flex flex-col gap-4">
                  {/* RIGHT 1: FERMENTING */}
                  <section aria-labelledby="section-fermenting">
                    <div className="flex items-center gap-2.5 mb-2">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full bg-sky-400 shrink-0"
                      />
                      <h2
                        id="section-fermenting"
                        className="text-base font-extrabold text-white tracking-[0.09em] uppercase shrink-0"
                      >
                        Fermenting
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-sky-400/10 border border-sky-400/20 text-xs font-mono text-sky-200 shrink-0">
                        {fermentingBatches.length} active
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex-1 h-px bg-gradient-to-r from-sky-300/22 to-transparent"
                      />
                    </div>

                    {fermentingBatches.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-white/15 bg-slate-900/50 p-5 text-center text-sm text-slate-400">
                        Fermenters are empty — no batches currently fermenting.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {fermentingBatches.map((batch) => (
                          <FermentingCard
                            key={batch._id}
                            batch={batch}
                            readings={data.readingsByBatch[batch._id] || []}
                            tempUnit={settings.tempUnit}
                            compact={fermentingBatches.length > 1}
                            chartHeight={fermentChartHeight}
                            onSelectBatch={setSelectedBatch}
                          />
                        ))}
                      </div>
                    )}
                  </section>

                  {/* RIGHT 2: NEXT UP (Active Brewing + Planned batches) */}
                  {nextUpBatches.length > 0 && (
                    <section aria-labelledby="section-nextup">
                      <div className="flex items-center gap-2.5 mb-2">
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-violet-400 shrink-0"
                        />
                        <h2
                          id="section-nextup"
                          className="text-base font-extrabold text-white tracking-[0.09em] uppercase shrink-0"
                        >
                          Next Up
                        </h2>
                        <span className="px-2 py-0.5 rounded-full bg-violet-400/10 border border-violet-400/20 text-xs font-mono text-violet-200 shrink-0">
                          {[
                            data.brewing.length > 0
                              ? `${data.brewing.length} brewing`
                              : null,
                            data.planning.length > 0
                              ? `${data.planning.length} planned`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                        <span
                          aria-hidden="true"
                          className="flex-1 h-px bg-gradient-to-r from-violet-300/22 to-transparent"
                        />
                      </div>

                      <div className={`grid gap-2.5 ${nextUpGridClass}`}>
                        {nextUpBatches.map((batch) => (
                          <PlanningCard
                            key={batch._id}
                            batch={batch}
                            compact={nextUpBatches.length >= 3}
                            onSelectBatch={setSelectedBatch}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </AutoFitColumn>
            </div>
          )}
        </main>
      </div>

      {/* Optional Detail Modal (mouse click / Fire TV select) & Settings Modal */}
      <BatchDetailModal
        batch={selectedBatch}
        readings={
          selectedBatch && data
            ? data.readingsByBatch[selectedBatch._id] || []
            : []
        }
        loadingReadings={loadingModalReadings}
        tempUnit={settings.tempUnit}
        contained={stage.isStageActive}
        onClose={() => setSelectedBatch(null)}
      />

      <SettingsModal
        key={settingsOpen ? 'open' : 'closed'}
        isOpen={settingsOpen}
        initialUserId={creds.userId}
        initialApiKey={creds.apiKey}
        initialSettings={settings}
        contained={stage.isStageActive}
        onSave={handleSaveSettings}
        onImportComplete={handleImportComplete}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );

  if (stage.isStageActive) {
    return (
      <div className="relative h-screen w-screen overflow-hidden bg-[#090d16] text-slate-100">
        <div
          className="@container relative flex flex-col overflow-hidden bg-[#090d16] text-slate-100"
          style={{
            width: `${stage.stageWidth}px`,
            height: `${stage.stageHeight}px`,
            transform: `scale(${stage.scale})`,
            transformOrigin: 'top left',
          }}
        >
          {boardContent}
        </div>
      </div>
    );
  }

  return (
    <div className="@container relative min-h-screen w-full flex flex-col bg-[#090d16] text-slate-100 overflow-x-hidden">
      {boardContent}
    </div>
  );
}
