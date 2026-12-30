import type { TaproomData, TaproomSettings } from '../types/brewfather';

const KEYS = {
  USER_ID: 'bf_user_id',
  API_KEY: 'bf_api_key',
  SETTINGS: 'bf_taproom_settings',
  CACHED_DATA: 'bf_taproom_cached_data_v1',
} as const;

export const MIN_DISPLAY_ZOOM = 50;
export const MAX_DISPLAY_ZOOM = 150;
export const DISPLAY_ZOOM_STEP = 5;

export function normalizeDisplayZoom(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.min(
      MAX_DISPLAY_ZOOM,
      Math.max(MIN_DISPLAY_ZOOM, Math.round(value))
    );
  }
  return 100;
}

export const DEFAULT_SETTINGS: TaproomSettings = {
  breweryName: 'Badgergander Homebrewery',
  tempUnit: 'F',
  refreshMinutes: 15,
  batchSortOrder: 'asc',
  maxOnTap: 0,
  normalizeGrainNames: true,
  displayZoom: 100,
};

export interface StoredCredentials {
  userId: string;
  apiKey: string;
}

export function getCredentials(): StoredCredentials {
  return {
    userId: localStorage.getItem(KEYS.USER_ID) || '',
    apiKey: localStorage.getItem(KEYS.API_KEY) || '',
  };
}

export function saveCredentials(userId: string, apiKey: string): void {
  localStorage.setItem(KEYS.USER_ID, userId.trim());
  localStorage.setItem(KEYS.API_KEY, apiKey.trim());
}

export function clearCredentials(): void {
  localStorage.removeItem(KEYS.USER_ID);
  localStorage.removeItem(KEYS.API_KEY);
}

export function getSettings(): TaproomSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<TaproomSettings>;
    return {
      breweryName:
        typeof parsed.breweryName === 'string' && parsed.breweryName.trim()
          ? parsed.breweryName.trim()
          : DEFAULT_SETTINGS.breweryName,
      tempUnit: parsed.tempUnit === 'C' ? 'C' : 'F',
      refreshMinutes:
        typeof parsed.refreshMinutes === 'number' && parsed.refreshMinutes >= 0
          ? parsed.refreshMinutes
          : DEFAULT_SETTINGS.refreshMinutes,
      batchSortOrder: parsed.batchSortOrder === 'desc' ? 'desc' : 'asc',
      maxOnTap:
        typeof parsed.maxOnTap === 'number' && parsed.maxOnTap >= 0
          ? parsed.maxOnTap
          : DEFAULT_SETTINGS.maxOnTap,
      normalizeGrainNames:
        typeof parsed.normalizeGrainNames === 'boolean'
          ? parsed.normalizeGrainNames
          : DEFAULT_SETTINGS.normalizeGrainNames,
      displayZoom: normalizeDisplayZoom(parsed.displayZoom),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: TaproomSettings): void {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export interface ExportedConfig {
  version: 2;
  credentials?: StoredCredentials;
  settings: TaproomSettings;
}

export function exportConfigJson(includeCredentials: boolean): string {
  const payload: ExportedConfig = {
    version: 2,
    settings: getSettings(),
  };
  if (includeCredentials) {
    payload.credentials = getCredentials();
  }
  return JSON.stringify(payload, null, 2);
}

export function importConfigJson(jsonText: string): {
  settings: TaproomSettings;
  credentials?: StoredCredentials;
} {
  const parsed = JSON.parse(jsonText) as Partial<ExportedConfig>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid configuration JSON.');
  }
  const s = parsed.settings || ({} as Partial<TaproomSettings>);
  const nextSettings: TaproomSettings = {
    breweryName:
      typeof s.breweryName === 'string' && s.breweryName.trim()
        ? s.breweryName.trim()
        : DEFAULT_SETTINGS.breweryName,
    tempUnit: s.tempUnit === 'C' ? 'C' : 'F',
    refreshMinutes:
      typeof s.refreshMinutes === 'number' && s.refreshMinutes >= 0
        ? s.refreshMinutes
        : DEFAULT_SETTINGS.refreshMinutes,
    batchSortOrder: s.batchSortOrder === 'desc' ? 'desc' : 'asc',
    maxOnTap:
      typeof s.maxOnTap === 'number' && s.maxOnTap >= 0
        ? s.maxOnTap
        : DEFAULT_SETTINGS.maxOnTap,
    normalizeGrainNames:
      typeof s.normalizeGrainNames === 'boolean'
        ? s.normalizeGrainNames
        : DEFAULT_SETTINGS.normalizeGrainNames,
    displayZoom: normalizeDisplayZoom(s.displayZoom),
  };
  saveSettings(nextSettings);

  if (parsed.credentials?.userId && parsed.credentials?.apiKey) {
    saveCredentials(parsed.credentials.userId, parsed.credentials.apiKey);
  }

  return {
    settings: nextSettings,
    credentials: parsed.credentials,
  };
}

interface CachedTaproomPayload {
  userId: string;
  data: TaproomData;
}

export function getCachedTaproomData(userId: string): TaproomData | null {
  const trimmedUserId = userId.trim();
  if (!trimmedUserId) return null;
  try {
    const raw = localStorage.getItem(KEYS.CACHED_DATA);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedTaproomPayload>;
    if (
      parsed.userId !== trimmedUserId ||
      !parsed.data ||
      typeof parsed.data !== 'object' ||
      !Array.isArray(parsed.data.completed) ||
      !Array.isArray(parsed.data.conditioning) ||
      !Array.isArray(parsed.data.fermenting) ||
      !Array.isArray(parsed.data.planning) ||
      typeof parsed.data.fetchedAt !== 'number'
    ) {
      return null;
    }
    return {
      ...parsed.data,
      brewing: Array.isArray(parsed.data.brewing) ? parsed.data.brewing : [],
      readingsByBatch:
        parsed.data.readingsByBatch &&
        typeof parsed.data.readingsByBatch === 'object'
          ? parsed.data.readingsByBatch
          : {},
    };
  } catch {
    return null;
  }
}

export function saveCachedTaproomData(
  userId: string,
  data: TaproomData
): void {
  const trimmedUserId = userId.trim();
  if (!trimmedUserId) return;
  try {
    const payload: CachedTaproomPayload = { userId: trimmedUserId, data };
    localStorage.setItem(KEYS.CACHED_DATA, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearCachedTaproomData(): void {
  try {
    localStorage.removeItem(KEYS.CACHED_DATA);
  } catch {
    // Ignore storage errors
  }
}
