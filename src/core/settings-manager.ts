/**
 * StreamShield — Settings Manager & Capability Guard
 */
import { PLATFORMS, STORAGE_KEYS, createDefaultSettings } from '../shared/constants';
import { onStorageChange, storageGet, storageSet } from '../shared/storage';
import type {
  EffectivePlatformConfig,
  PlatformId,
  PlatformUserConfig,
  StreamShieldSettings
} from '../shared/types';
import { setDebugEnabled } from '../utils/logger';

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export type SettingsPatch = Partial<Omit<StreamShieldSettings, 'platforms'>> & {
  platforms?: Partial<Record<PlatformId, Partial<PlatformUserConfig>>>;
};

export function mergeSettings(raw: unknown): StreamShieldSettings {
  const defaults = createDefaultSettings();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const obj = raw as Record<string, unknown>;
  const merged: StreamShieldSettings = {
    settingsVersion: typeof obj.settingsVersion === 'number' ? obj.settingsVersion : defaults.settingsVersion,
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : defaults.enabled,
    autoHandle: typeof obj.autoHandle === 'boolean' ? obj.autoHandle : defaults.autoHandle,
    autoSkip: typeof obj.autoSkip === 'boolean' ? obj.autoSkip : defaults.autoSkip,
    muteFallback: typeof obj.muteFallback === 'boolean' ? obj.muteFallback : defaults.muteFallback,
    speedUpFallback: typeof obj.speedUpFallback === 'boolean' ? obj.speedUpFallback : defaults.speedUpFallback,
    speedUpRate: clampNumber(obj.speedUpRate, 1.25, 30.0, defaults.speedUpRate),
    showOverlay: typeof obj.showOverlay === 'boolean' ? obj.showOverlay : defaults.showOverlay,
    notificationsEnabled: typeof obj.notificationsEnabled === 'boolean' ? obj.notificationsEnabled : defaults.notificationsEnabled,
    respectLiveStreams: typeof obj.respectLiveStreams === 'boolean' ? obj.respectLiveStreams : defaults.respectLiveStreams,
    skipDelayMs: clampNumber(obj.skipDelayMs, 0, 1500, defaults.skipDelayMs),
    debugLogging: typeof obj.debugLogging === 'boolean' ? obj.debugLogging : defaults.debugLogging,
    platforms: {} as Record<PlatformId, PlatformUserConfig>
  };

  const rawPlatforms = (obj.platforms && typeof obj.platforms === 'object' ? obj.platforms : {}) as Record<string, unknown>;
  (Object.keys(PLATFORMS) as PlatformId[]).forEach((id) => {
    const defP = defaults.platforms[id];
    const userP = (rawPlatforms[id] && typeof rawPlatforms[id] === 'object' ? rawPlatforms[id] : {}) as Record<string, unknown>;
    const caps = PLATFORMS[id].capabilities;
    merged.platforms[id] = {
      enabled: typeof userP.enabled === 'boolean' ? userP.enabled : defP.enabled,
      autoHandle: typeof userP.autoHandle === 'boolean' ? userP.autoHandle : defP.autoHandle,
      autoSkip: typeof userP.autoSkip === 'boolean' ? userP.autoSkip : defP.autoSkip,
      muteFallback: typeof userP.muteFallback === 'boolean' ? userP.muteFallback : defP.muteFallback,
      // Strict capability enforcement: DRM platforms never get speedUpFallback
      speedUpFallback: caps.supportsSpeedUp
        ? (typeof userP.speedUpFallback === 'boolean' ? userP.speedUpFallback : defP.speedUpFallback)
        : false
    };
  });

  return merged;
}

export function resolveEffectiveConfig(settings: StreamShieldSettings | unknown, platformId: PlatformId): EffectivePlatformConfig {
  const safe = mergeSettings(settings);
  const meta = PLATFORMS[platformId] || PLATFORMS.generic;
  const pCfg = safe.platforms[meta.id] || safe.platforms.generic;
  const caps = meta.capabilities;

  const autoHandle = Boolean(safe.autoHandle && pCfg.autoHandle);

  return {
    platformId: meta.id,
    platformName: meta.name,
    enabled: Boolean(safe.enabled && pCfg.enabled),
    autoHandle,
    autoSkip: Boolean(autoHandle && safe.autoSkip && pCfg.autoSkip && caps.supportsSkipClick),
    muteFallback: Boolean(autoHandle && safe.muteFallback && pCfg.muteFallback && caps.supportsMuteFallback),
    speedUpFallback: Boolean(autoHandle && safe.speedUpFallback && pCfg.speedUpFallback && caps.supportsSpeedUp),
    speedUpRate: safe.speedUpRate,
    showOverlay: safe.showOverlay,
    notificationsEnabled: safe.notificationsEnabled,
    respectLiveStreams: safe.respectLiveStreams,
    skipDelayMs: safe.skipDelayMs,
    debugLogging: safe.debugLogging,
    capabilities: caps,
    limitations: meta.limitations
  };
}

export function migrateRawSettings(raw: unknown): { settings: StreamShieldSettings; upgraded: boolean } {
  const defaults = createDefaultSettings();
  if (!raw || typeof raw !== 'object') {
    return { settings: defaults, upgraded: false };
  }
  const obj = raw as Record<string, unknown>;
  const ver = typeof obj.settingsVersion === 'number' ? obj.settingsVersion : 0;
  if (ver >= 7) {
    return { settings: mergeSettings(obj), upgraded: false };
  }
  const rawPlatforms = (obj.platforms && typeof obj.platforms === 'object' ? { ...(obj.platforms as Record<string, unknown>) } : {}) as Record<string, unknown>;
  const enableSpeedFor = (id: PlatformId) => {
    const cur = (rawPlatforms[id] && typeof rawPlatforms[id] === 'object' ? { ...(rawPlatforms[id] as Record<string, unknown>) } : {}) as Record<string, unknown>;
    cur.speedUpFallback = true;
    rawPlatforms[id] = cur;
  };
  if (ver < 5) {
    enableSpeedFor('jiohotstar');
  }
  if (ver < 6) {
    enableSpeedFor('primevideo');
  }
  if (ver < 7) {
    enableSpeedFor('sonyliv');
    enableSpeedFor('zee5');
    enableSpeedFor('hulu');
    enableSpeedFor('generic');
  }
  const patch: Record<string, unknown> = {
    ...obj,
    settingsVersion: 7,
    speedUpFallback: defaults.speedUpFallback,
    speedUpRate: ver < 2 ? defaults.speedUpRate : clampNumber(obj.speedUpRate, 1.25, 30.0, defaults.speedUpRate),
    platforms: rawPlatforms
  };
  delete patch.hideAdVisuals;
  return { settings: mergeSettings(patch), upgraded: true };
}

export class SettingsManager {
  private current: StreamShieldSettings = createDefaultSettings();
  private readonly listeners = new Set<(settings: StreamShieldSettings) => void>();
  private unsubStorage: (() => void) | null = null;

  async load(): Promise<StreamShieldSettings> {
    const raw = await storageGet<Record<string, unknown> | null>(STORAGE_KEYS.SETTINGS, null);
    const { settings, upgraded } = migrateRawSettings(raw);
    this.current = settings;
    if (upgraded) {
      await storageSet(STORAGE_KEYS.SETTINGS, settings);
    }
    setDebugEnabled(this.current.debugLogging);
    return this.current;
  }

  async update(patch: SettingsPatch): Promise<StreamShieldSettings> {
    const mergedPlatforms = patch.platforms
      ? { ...this.current.platforms }
      : this.current.platforms;

    if (patch.platforms) {
      for (const id of Object.keys(patch.platforms) as PlatformId[]) {
        mergedPlatforms[id] = {
          ...(this.current.platforms[id] || {}),
          ...(patch.platforms[id] || {})
        } as PlatformUserConfig;
      }
    }

    this.current = mergeSettings({
      ...this.current,
      ...patch,
      platforms: mergedPlatforms
    });
    setDebugEnabled(this.current.debugLogging);
    await storageSet(STORAGE_KEYS.SETTINGS, this.current);
    this.notify();
    return this.current;
  }

  getCurrent(): StreamShieldSettings {
    return this.current;
  }

  resolveForPlatform(platformId: PlatformId): EffectivePlatformConfig {
    return resolveEffectiveConfig(this.current, platformId);
  }

  subscribe(fn: (settings: StreamShieldSettings) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  watchStorage(): void {
    if (this.unsubStorage) return;
    this.unsubStorage = onStorageChange<unknown>(STORAGE_KEYS.SETTINGS, (nextVal) => {
      this.current = mergeSettings(nextVal);
      setDebugEnabled(this.current.debugLogging);
      this.notify();
    });
  }

  dispose(): void {
    if (this.unsubStorage) {
      this.unsubStorage();
      this.unsubStorage = null;
    }
    this.listeners.clear();
  }

  private notify(): void {
    for (const fn of this.listeners) {
      try {
        fn(this.current);
      } catch {
        // Isolate
      }
    }
  }
}
