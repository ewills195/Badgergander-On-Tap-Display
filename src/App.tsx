import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Maximize2,
  Minimize2,
  RefreshCw,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import taproomBackdrop from './assets/images/brewhouse_backdrop.jpg';
import { BreweryLogo } from './components/BreweryLogo';
import { TapCard } from './components/TapCard';
import { OnDeckCard } from './components/OnDeckCard';
import { FermentingCard } from './components/FermentingCard';
import { PlanningCard } from './components/PlanningCard';
import { BatchDetailModal } from './components/BatchDetailModal';
import { SettingsModal } from './components/SettingsModal';
import { createSampleTaproomData } from './data/sampleBatches';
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
  const [previewZoom, setPreviewZoom] = useState<number | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const mainWorkspaceRef = useRef<HTMLDivElement | null>(null);
  const activeFetchRef = useRef<AbortController | null>(null);

  const activeZoom = previewZoom ?? settings.displayZoom;
  const zoomScale = activeZoom / 100;
  const scaledMaxWidthStyle =
    zoomScale < 1
      ? { maxWidth: `${Math.round(2200 / zoomScale)}px` }
      : undefined;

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

  // Keep wall display awake via Screen Wake Lock API whenever the app is visible
  // (Capacitor native immersive mode does not set document.fullscreenElement)
  useEffect(() => {
    let cancelled = false;

    const requestLock = async () => {
      if (
        !('wakeLock' in navigator) ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      if (wakeLockRef.current && !wakeLockRef.current.released) {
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

    requestLock();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestLock();
      } else {
        releaseLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      releaseLock();
    };
  }, []);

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
    setPreviewZoom(null);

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
    setPreviewZoom(null);
    if (updatedCreds.userId && updatedCreds.apiKey) {
      const cached = getCachedTaproomData(updatedCreds.userId);
      if (cached) {
        setData(cached);
        setIsSampleMode(false);
      }
      loadLiveData(updatedCreds.userId, updatedCreds.apiKey);
    }
  };

  const handleCloseSettings = useCallback(() => {
    setPreviewZoom(null);
    setSettingsOpen(false);
  }, []);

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

  return (
    <div className="relative min-h-screen w-full flex flex-col bg-[#090d16] text-slate-100 overflow-x-hidden">
      {/* Backdrop Image + Measured Scrim + Atmospheric Vignette */}
      <div
        className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center"
        style={{ backgroundImage: `url(${taproomBackdrop})` }}
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-b from-[#090d16]/70 via-[#090d16]/60 to-[#090d16]/85"
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 z-0 pointer-events-none"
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
        className="relative z-10 flex-1 flex flex-col w-full"
        style={
          activeZoom !== 100
            ? {
                zoom: zoomScale,
                minHeight: `${100 / zoomScale}vh`,
              }
            : undefined
        }
      >
      {/* Compact Full-Width Landscape Masthead — maximizes vertical space for the beer board */}
      <header className="relative z-10 border-b border-white/10 bg-slate-950/72 backdrop-blur-md">
        <div
          className="w-full max-w-[2200px] mx-auto px-3 xl:px-6 py-1 xl:py-1.5 flex items-center justify-between gap-3"
          style={scaledMaxWidthStyle}
        >
          {/* Brand Lockup */}
          <div className="flex items-center gap-3 xl:gap-4 min-w-0">
            <BreweryLogo className="w-11 h-11 sm:w-12 sm:h-12 xl:w-16 xl:h-16 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-xl xl:text-3xl font-extrabold tracking-tight text-white leading-tight truncate">
                {settings.breweryName}
              </h1>
            </div>
          </div>

          {/* Kiosk Status Pill + Live Clock + Auto-Dimming Utilities */}
          <div className="flex items-center gap-2.5 xl:gap-3.5 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-white/10 text-[11px] xl:text-xs font-mono text-slate-300">
                <span className={`w-1.5 h-1.5 rounded-full ${statusDotClass}`} />
                {loading ? 'Syncing…' : syncSummaryText}
              </span>
              <span className="hidden md:inline text-xs xl:text-sm font-mono font-semibold text-slate-300/90 tracking-tight">
                {clockText}
              </span>
            </div>

            <div className="flex items-center gap-1.5 xl:gap-2 opacity-40 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
              {hasCredentials && (
                <button
                  type="button"
                  onClick={() => loadLiveData(creds.userId, creds.apiKey)}
                  disabled={loading}
                  className="h-8 xl:h-9 inline-flex items-center gap-1.5 px-2.5 xl:px-3 rounded-lg border border-white/10 bg-slate-900/75 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                  title="Refresh Brewfather data"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                  />
                  <span className="hidden md:inline">Sync</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="h-8 w-8 xl:h-9 xl:w-9 inline-flex items-center justify-center rounded-lg border border-white/10 bg-slate-900/75 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen display'}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen display'}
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
                className="h-8 xl:h-9 inline-flex items-center gap-1.5 px-2.5 xl:px-3 rounded-lg border border-white/12 bg-slate-900/80 hover:bg-slate-800 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer"
                title="Taproom settings"
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Settings</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Full-Bleed 16:9 Landscape Workspace */}
      <main
        className="relative z-10 flex-1 w-full max-w-[2200px] mx-auto px-3 xl:px-6 py-2 xl:py-3 flex flex-col gap-2.5"
        style={scaledMaxWidthStyle}
      >
        {/* Sample Preview Notice */}
        {isSampleMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-950/35 px-4 py-2 text-xs xl:text-sm text-amber-100 backdrop-blur-sm">
            <span>
              Viewing sample taproom batches. Connect your Brewfather User ID and API Key to display your live beers and fermentation curves.
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-100 font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Connect Brewfather
            </button>
          </div>
        )}

        {/* API Error Notice */}
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-950/45 px-4 py-2.5 text-sm text-rose-100">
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
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
              Connect Your Brewfather Brewery
            </h2>
            <p className="mt-3 text-base text-slate-300 leading-relaxed">
              Display your On-Tap beers with stats, ingredients, and tasting notes, Conditioning On-Deck lineup, live fermentation curves, and planned brews directly from Brewfather v2.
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
          <div className="grid grid-cols-1 md:grid-cols-12 landscape:grid-cols-12 gap-3.5 xl:gap-6">
            <div className="md:col-span-6 landscape:col-span-6 space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-36 xl:h-44 rounded-2xl border border-white/10 bg-slate-900/60 animate-pulse"
                />
              ))}
            </div>
            <div className="md:col-span-6 landscape:col-span-6 space-y-3">
              <div className="h-64 xl:h-80 rounded-2xl border border-white/10 bg-slate-900/60 animate-pulse" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-28 xl:h-32 rounded-xl border border-white/10 bg-slate-900/60 animate-pulse" />
                <div className="h-28 xl:h-32 rounded-xl border border-white/10 bg-slate-900/60 animate-pulse" />
              </div>
            </div>
          </div>
        )}

        {/* 16:9 TWO-COLUMN LANDSCAPE BOARD (works on Fire TV 960x540 CSS px & desktop 1080p/4K) */}
        {data && (
          <div className="grid grid-cols-1 md:grid-cols-12 landscape:grid-cols-12 gap-3.5 xl:gap-6 items-start flex-1">
            {/* LEFT SIDE: 1. On-Tap (Full Details) + 2. On-Deck (Conditioning, High-Level) */}
            <div className="md:col-span-6 landscape:col-span-6 flex flex-col gap-2.5 xl:gap-4 min-w-0">
              {/* LEFT 1: ON TAP */}
              <section aria-labelledby="section-ontap">
                <div className="flex items-center gap-2.5 mb-1.5 xl:mb-2">
                  <h2
                    id="section-ontap"
                    className="text-sm xl:text-lg font-extrabold text-white tracking-[0.08em] uppercase shrink-0"
                  >
                    On Tap
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-white/8 border border-white/10 text-[11px] xl:text-xs font-mono text-slate-300 shrink-0">
                    {onTapBatches.length}{' '}
                    {onTapBatches.length === 1 ? 'beer' : 'beers'}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex-1 h-px bg-gradient-to-r from-white/14 to-transparent"
                  />
                </div>

                {onTapBatches.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-slate-900/50 p-5 text-center text-sm text-slate-400">
                    No Completed batches currently in Brewfather.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 xl:gap-3">
                    {onTapBatches.map((batch, idx) => (
                      <TapCard
                        key={batch._id}
                        batch={batch}
                        tapNumber={idx + 1}
                        tempUnit={settings.tempUnit}
                        normalizeGrainNames={settings.normalizeGrainNames}
                        compact={onTapBatches.length >= 2}
                        onSelectBatch={setSelectedBatch}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* LEFT 2: ON DECK (Conditioning batches only — high-level detail) */}
              {onDeckBatches.length > 0 && (
                <section aria-labelledby="section-ondeck">
                  <div className="flex items-center gap-2.5 mb-1.5 xl:mb-2">
                    <h2
                      id="section-ondeck"
                      className="text-sm xl:text-lg font-extrabold text-amber-200 tracking-[0.08em] uppercase shrink-0"
                    >
                      On Deck
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/20 text-[11px] xl:text-xs font-mono text-amber-200/90 shrink-0">
                      {onDeckBatches.length} conditioning
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex-1 h-px bg-gradient-to-r from-amber-300/20 to-transparent"
                    />
                  </div>

                  <div className="flex flex-col gap-2 xl:gap-2.5">
                    {onDeckBatches.map((batch) => (
                      <OnDeckCard
                        key={batch._id}
                        batch={batch}
                        onSelectBatch={setSelectedBatch}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* RIGHT SIDE: 1. Fermenting + 2. Next Up (Planned Batches) */}
            <div className="md:col-span-6 landscape:col-span-6 flex flex-col gap-2.5 xl:gap-4 min-w-0">
              {/* RIGHT 1: FERMENTING */}
              <section aria-labelledby="section-fermenting">
                <div className="flex items-center gap-2.5 mb-1.5 xl:mb-2">
                  <h2
                    id="section-fermenting"
                    className="text-sm xl:text-lg font-extrabold text-white tracking-[0.08em] uppercase shrink-0"
                  >
                    Fermenting
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-sky-400/10 border border-sky-400/20 text-[11px] xl:text-xs font-mono text-sky-200 shrink-0">
                    {fermentingBatches.length} active
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex-1 h-px bg-gradient-to-r from-sky-300/20 to-transparent"
                  />
                </div>

                {fermentingBatches.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-slate-900/50 p-5 text-center text-sm text-slate-400">
                    Fermenters are empty — no batches currently fermenting.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5 xl:gap-3.5">
                    {fermentingBatches.map((batch) => (
                      <FermentingCard
                        key={batch._id}
                        batch={batch}
                        readings={data.readingsByBatch[batch._id] || []}
                        tempUnit={settings.tempUnit}
                        compact={fermentingBatches.length > 1}
                        tight={nextUpBatches.length > 0}
                        onSelectBatch={setSelectedBatch}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* RIGHT 2: NEXT UP (Active Brewing + Planned batches) */}
              {nextUpBatches.length > 0 && (
                <section aria-labelledby="section-nextup">
                  <div className="flex items-center gap-2.5 mb-1.5 xl:mb-2">
                    <h2
                      id="section-nextup"
                      className="text-sm xl:text-lg font-extrabold text-white tracking-[0.08em] uppercase shrink-0"
                    >
                      Next Up
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-violet-400/10 border border-violet-400/20 text-[11px] xl:text-xs font-mono text-violet-200 shrink-0">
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
                      className="flex-1 h-px bg-gradient-to-r from-violet-300/20 to-transparent"
                    />
                  </div>

                  <div
                    className={`grid gap-2 xl:gap-3 ${
                      nextUpBatches.length === 1
                        ? 'grid-cols-1'
                        : 'grid-cols-1 md:grid-cols-2 landscape:grid-cols-2'
                    }`}
                  >
                    {nextUpBatches.map((batch) => (
                      <PlanningCard
                        key={batch._id}
                        batch={batch}
                        layout={nextUpBatches.length === 1 ? 'row' : 'grid'}
                        onSelectBatch={setSelectedBatch}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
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
        normalizeGrainNames={settings.normalizeGrainNames}
        onClose={() => setSelectedBatch(null)}
      />

      <SettingsModal
        key={settingsOpen ? 'open' : 'closed'}
        isOpen={settingsOpen}
        initialUserId={creds.userId}
        initialApiKey={creds.apiKey}
        initialSettings={settings}
        onSave={handleSaveSettings}
        onImportComplete={handleImportComplete}
        onPreviewZoom={setPreviewZoom}
        onClose={handleCloseSettings}
      />

      {/* Subtle bottom-right build version watermark */}
      <div
        aria-label={`App version ${__APP_VERSION__} build ${__GIT_SHA__}`}
        className="pointer-events-none select-none fixed bottom-0.5 right-2 z-20 text-[9px] xl:text-[10px] font-mono text-slate-400/45 tracking-wide"
      >
        v{__APP_VERSION__} · {__GIT_SHA__}
      </div>
    </div>
  );
}
