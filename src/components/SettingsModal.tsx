import { useRef, useState } from 'react';
import {
  X,
  Eye,
  EyeOff,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { brewfatherFetch } from '../services/brewfatherApi';
import type {
  BatchSortOrder,
  BrewfatherBatch,
  TaproomSettings,
  TempUnit,
} from '../types/brewfather';
import {
  DISPLAY_ZOOM_STEP,
  MAX_DISPLAY_ZOOM,
  MIN_DISPLAY_ZOOM,
  exportConfigJson,
  importConfigJson,
  normalizeDisplayZoom,
} from '../utils/storage';
import { useDpadNavigation } from '../utils/useDpadNavigation';

interface SettingsModalProps {
  isOpen: boolean;
  initialUserId: string;
  initialApiKey: string;
  initialSettings: TaproomSettings;
  onSave: (userId: string, apiKey: string, settings: TaproomSettings) => void;
  onImportComplete: () => void;
  onPreviewZoom?: (zoom: number) => void;
  onClose: () => void;
}

type SettingsTab = 'api' | 'display' | 'backup';

export function SettingsModal({
  isOpen,
  initialUserId,
  initialApiKey,
  initialSettings,
  onSave,
  onImportComplete,
  onPreviewZoom,
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('api');
  const [userId, setUserId] = useState(initialUserId);
  const [apiKey, setApiKey] = useState(initialApiKey);
  const [showKey, setShowKey] = useState(false);

  const [settings, setSettings] = useState<TaproomSettings>(initialSettings);

  const [testState, setTestState] = useState<{
    status: 'idle' | 'testing' | 'ok' | 'error';
    message: string;
  }>({ status: 'idle', message: '' });

  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [includeCredsInExport, setIncludeCredsInExport] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);

  useDpadNavigation({
    containerRef: modalRef,
    active: isOpen,
    trapFocus: true,
    autoFocus: true,
    onBack: onClose,
  });

  if (!isOpen) return null;

  const updateDisplayZoom = (nextZoom: number) => {
    const clamped = normalizeDisplayZoom(nextZoom);
    setSettings((s) => ({ ...s, displayZoom: clamped }));
    onPreviewZoom?.(clamped);
  };

  const handleTestConnection = async () => {
    if (!userId.trim() || !apiKey.trim()) {
      setTestState({
        status: 'error',
        message: 'Enter both User ID and API Key first.',
      });
      return;
    }
    setTestState({
      status: 'testing',
      message: 'Connecting to Brewfather API v2…',
    });
    try {
      const batches = await brewfatherFetch<BrewfatherBatch[]>(
        'batches?limit=5',
        userId,
        apiKey
      );
      setTestState({
        status: 'ok',
        message: `Connected! Found ${batches.length} recent batch${
          batches.length === 1 ? '' : 'es'
        }.`,
      });
    } catch (err) {
      setTestState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Connection failed.',
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nextSettings: TaproomSettings = {
      ...settings,
      breweryName: settings.breweryName.trim() || 'Badgergander Homebrewery',
    };

    onSave(userId.trim(), apiKey.trim(), nextSettings);
    onClose();
  };

  const handleDownloadBackup = () => {
    const json = exportConfigJson(includeCredsInExport);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'badgergander-taproom-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = () => {
    setImportError('');
    try {
      const imported = importConfigJson(importText);
      setSettings(imported.settings);
      if (imported.credentials) {
        setUserId(imported.credentials.userId);
        setApiKey(imported.credentials.apiKey);
      }
      onImportComplete();
      onClose();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse JSON');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 backdrop-blur-sm p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Taproom Settings"
    >
      <div
        ref={modalRef}
        className="animate-modal-in w-full max-w-xl rounded-2xl border border-white/15 bg-slate-900/98 p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/12">
          <h2 className="text-xl font-bold text-white">Taproom Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-300 hover:text-white bg-white/5 hover:bg-white/12 transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-white/10 my-5">
          {[
            { id: 'api' as const, label: 'Brewfather' },
            { id: 'display' as const, label: 'Display' },
            { id: 'backup' as const, label: 'Export / Sync' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              data-initial-focus={item.id === 'api' ? 'true' : undefined}
              onClick={() => setTab(item.id)}
              className={`py-2 px-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {tab === 'api' && (
            <>
              <p className="text-sm text-slate-400 leading-relaxed">
                Generate a read-only API key in Brewfather under{' '}
                <span className="text-slate-200 font-medium">
                  Settings → API → Generate API Key
                </span>{' '}
                with{' '}
                <span className="font-mono text-slate-200">batches.read</span>{' '}
                scope. Credentials stay in this browser&apos;s local storage.
              </p>

              <div>
                <label
                  htmlFor="bf-user-id"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Brewfather User ID
                </label>
                <input
                  id="bf-user-id"
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter your Brewfather User ID"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-950/80 border border-white/14 text-sm text-white font-mono focus:border-rose-400"
                />
              </div>

              <div>
                <label
                  htmlFor="bf-api-key"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Brewfather API Key
                </label>
                <div className="relative">
                  <input
                    id="bf-api-key"
                    type={showKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your Brewfather API Key"
                    className="w-full h-11 px-3.5 pr-11 rounded-xl bg-slate-950/80 border border-white/14 text-sm text-white font-mono focus:border-rose-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white cursor-pointer"
                    aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  >
                    {showKey ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testState.status === 'testing'}
                  className="h-10 px-4 rounded-xl border border-white/15 bg-slate-800/80 hover:bg-slate-800 text-sm font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {testState.status === 'testing'
                    ? 'Testing…'
                    : 'Test Connection'}
                </button>

                {testState.status !== 'idle' && (
                  <div
                    className={`flex items-center gap-2 text-sm ${
                      testState.status === 'ok'
                        ? 'text-emerald-400'
                        : testState.status === 'error'
                        ? 'text-rose-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {testState.status === 'ok' && (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    {testState.status === 'error' && (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{testState.message}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/10">
                <div>
                  <label className="block text-sm font-semibold text-slate-200 mb-1.5">
                    Temperature Unit
                  </label>
                  <div className="grid grid-cols-2 gap-1 bg-slate-950/80 p-1 rounded-xl border border-white/10">
                    {(['F', 'C'] as TempUnit[]).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() =>
                          setSettings((s) => ({ ...s, tempUnit: unit }))
                        }
                        className={`h-9 text-sm font-mono font-bold rounded-lg transition-colors cursor-pointer ${
                          settings.tempUnit === unit
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        °{unit}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-200 mb-1.5">
                    Auto-Refresh
                  </label>
                  <div className="grid grid-cols-4 gap-1 bg-slate-950/80 p-1 rounded-xl border border-white/10">
                    {[
                      { value: 5, label: '5m' },
                      { value: 15, label: '15m' },
                      { value: 30, label: '30m' },
                      { value: 0, label: 'Off' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setSettings((s) => ({
                            ...s,
                            refreshMinutes: opt.value,
                          }))
                        }
                        className={`h-9 text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer ${
                          settings.refreshMinutes === opt.value
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'display' && (
            <>
              <div>
                <label
                  htmlFor="brewery-name"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Brewery Display Title
                </label>
                <input
                  id="brewery-name"
                  type="text"
                  value={settings.breweryName}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, breweryName: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-950/80 border border-white/14 text-sm text-white focus:border-rose-400"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-200 mb-1.5">
                  Batch Listing Order
                </label>
                <div className="grid grid-cols-2 gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-white/10">
                  {(
                    [
                      { id: 'asc', label: 'Batch # Ascending (Oldest first)' },
                      { id: 'desc', label: 'Batch # Descending (Newest first)' },
                    ] as Array<{ id: BatchSortOrder; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setSettings((s) => ({ ...s, batchSortOrder: opt.id }))
                      }
                      className={`py-2 px-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        settings.batchSortOrder === opt.id
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-200 mb-1.5">
                  On-Tap Display Limit (Completed Batches)
                </label>
                <div className="grid grid-cols-5 gap-1 bg-slate-950/80 p-1 rounded-xl border border-white/10">
                  {[
                    { value: 0, label: 'All' },
                    { value: 2, label: '2' },
                    { value: 3, label: '3' },
                    { value: 4, label: '4' },
                    { value: 6, label: '6' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setSettings((s) => ({
                          ...s,
                          maxOnTap: opt.value,
                        }))
                      }
                      className={`h-9 text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer ${
                        settings.maxOnTap === opt.value
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-slate-400">
                  Beers marked <span className="text-slate-200">Completed</span>{' '}
                  in Brewfather appear under On Tap. Beers marked{' '}
                  <span className="text-slate-200">Conditioning</span> appear
                  under On Deck.
                </p>
              </div>

              <div className="pt-3 border-t border-white/10">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-200">
                      Display Zoom
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Enlarge or shrink the tapboard to fit your screen.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateDisplayZoom(100)}
                    disabled={settings.displayZoom === 100}
                    className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-white/12 bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-slate-200 transition-colors cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateDisplayZoom(settings.displayZoom - DISPLAY_ZOOM_STEP)
                    }
                    disabled={settings.displayZoom <= MIN_DISPLAY_ZOOM}
                    aria-label="Zoom out 5%"
                    className="h-10 w-11 inline-flex items-center justify-center rounded-xl border border-white/12 bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-100 transition-colors cursor-pointer shrink-0"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <div className="flex-1 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-white">
                        {settings.displayZoom}%
                        {settings.displayZoom === 100 && (
                          <span className="ml-1.5 font-sans text-[11px] font-medium text-slate-400">
                            Default
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {MIN_DISPLAY_ZOOM}% – {MAX_DISPLAY_ZOOM}%
                      </span>
                    </div>
                    <div className="mt-1.5 relative h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all duration-150"
                        style={{
                          width: `${
                            ((settings.displayZoom - MIN_DISPLAY_ZOOM) /
                              (MAX_DISPLAY_ZOOM - MIN_DISPLAY_ZOOM)) *
                            100
                          }%`,
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/45"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateDisplayZoom(settings.displayZoom + DISPLAY_ZOOM_STEP)
                    }
                    disabled={settings.displayZoom >= MAX_DISPLAY_ZOOM}
                    aria-label="Zoom in 5%"
                    className="h-10 w-11 inline-flex items-center justify-center rounded-xl border border-white/12 bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-100 transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-5 gap-1 bg-slate-950/80 p-1 rounded-xl border border-white/10">
                  {[75, 85, 100, 115, 125].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateDisplayZoom(preset)}
                      className={`h-9 text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer ${
                        settings.displayZoom === preset
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-white/10">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-200">
                      Normalize Grain Names
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Converts comma-inverted grain names like{' '}
                      <span className="text-slate-200">&ldquo;Oats, Flaked&rdquo;</span>{' '}
                      to{' '}
                      <span className="text-slate-200">&ldquo;Flaked Oats&rdquo;</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.normalizeGrainNames}
                    aria-label="Normalize Grain Names"
                    onClick={() =>
                      setSettings((s) => ({
                        ...s,
                        normalizeGrainNames: !s.normalizeGrainNames,
                      }))
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                      settings.normalizeGrainNames
                        ? 'bg-rose-600 border-rose-400/60'
                        : 'bg-slate-950/90 border-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        settings.normalizeGrainNames
                          ? 'translate-x-6'
                          : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'backup' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-slate-950/60 p-4 text-sm text-slate-300 space-y-1">
                <div className="font-bold text-white">
                  Display Transfer &amp; Backup
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Export your display settings and optional Brewfather API keys
                  as JSON to copy directly onto your wall display computer
                  without retyping credentials.
                </p>
              </div>

              <label className="flex items-center gap-3 cursor-pointer text-sm text-slate-200">
                <input
                  type="checkbox"
                  checked={includeCredsInExport}
                  onChange={(e) => setIncludeCredsInExport(e.target.checked)}
                  className="h-4 w-4 accent-rose-500 rounded cursor-pointer"
                />
                <span>Include Brewfather API credentials in exported file</span>
              </label>

              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-white/15 bg-slate-800/80 hover:bg-slate-800 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Taproom Config (.json)
              </button>

              <div className="pt-4 border-t border-white/10 space-y-2">
                <label
                  htmlFor="import-json"
                  className="block text-sm font-semibold text-slate-200"
                >
                  Import Config JSON
                </label>
                <textarea
                  id="import-json"
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste exported JSON here..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-white/14 text-xs text-slate-200 font-mono focus:border-rose-400"
                />
                {importError && (
                  <p className="text-xs text-rose-400">{importError}</p>
                )}
                <button
                  type="button"
                  onClick={handleImportJson}
                  disabled={!importText.trim()}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-white/15 bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Apply Imported Config
                </button>
              </div>
            </div>
          )}

          {/* Save Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/12">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl text-sm font-semibold text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white transition-colors cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
