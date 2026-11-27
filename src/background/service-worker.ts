/**
 * StreamShield — Manifest V3 Background Service Worker
 * Tab-lifecycle-safe controller: validates tab IDs before every chrome.action /
 * chrome.scripting call, handles async rejections properly, cleans closed/replaced/
 * discarded tabs, and prevents unhandled promise rejections.
 */
import { mergeSettings, migrateRawSettings, type SettingsPatch } from '../core/settings-manager';
import { StatisticsManager } from '../core/statistics-manager';
import {
  CONTENT_CSS_REL_PATH,
  CONTENT_SCRIPT_REL_PATH,
  MESSAGE_TYPES,
  STORAGE_KEYS,
  createDefaultStats
} from '../shared/constants';
import { storageGet, storageSet } from '../shared/storage';
import type { AdEventRecord, StreamShieldSettings, StreamShieldStats, TabStatusSnapshot } from '../shared/types';
import { clearDebugLogs, createLogger, getDebugLogs, setDebugEnabled } from '../utils/logger';

declare global {
  var __STREAMSHIELD_TEST_MODE__: boolean | undefined;
}

const log = createLogger('ServiceWorker');
const statsManager = new StatisticsManager();
const SESSION_TAB_PREFIX = 'tab_status_';
const memoryTabStatus = new Map<number, TabStatusSnapshot>();
const recentlyClosedTabs = new Set<number>();

function markTabClosed(tabId: number): void {
  recentlyClosedTabs.add(tabId);
  // Keep closed-tab guard bounded to avoid unbounded growth
  if (recentlyClosedTabs.size > 300) {
    const oldest = recentlyClosedTabs.values().next().value;
    if (oldest !== undefined) recentlyClosedTabs.delete(oldest);
  }
}

export function isExpectedTabLifecycleError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /no tab with id|invalid tab id|tab was closed|tabs cannot be edited right now|cannot access a chrome:\/\/ url|frame with id .* was removed|receiving end does not exist/i.test(
    msg
  );
}

async function isTabValid(tabId: number): Promise<boolean> {
  if (typeof tabId !== 'number' || !Number.isInteger(tabId) || tabId < 0) return false;
  if (recentlyClosedTabs.has(tabId)) return false;
  if (typeof chrome === 'undefined' || !chrome.tabs?.get) return true; // Unit-test fallback

  try {
    const tab = await chrome.tabs.get(tabId);
    return Boolean(tab && typeof tab.id === 'number');
  } catch (err) {
    if (isExpectedTabLifecycleError(err)) {
      await purgeTabCache(tabId);
      return false;
    }
    log.warn(`Unexpected error validating tab ${tabId}`, err);
    return false;
  }
}

function hasSessionStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome?.storage?.session);
}

async function purgeTabCache(tabId: number): Promise<void> {
  markTabClosed(tabId);
  memoryTabStatus.delete(tabId);
  if (hasSessionStorage()) {
    try {
      await chrome.storage.session.remove([`${SESSION_TAB_PREFIX}${tabId}`]);
    } catch (err) {
      log.warn(`Failed purging session cache for tab ${tabId}`, err);
    }
  }
}

async function saveTabStatus(tabId: number | undefined, status: TabStatusSnapshot): Promise<void> {
  if (typeof tabId !== 'number' || !status) return;
  if (!(await isTabValid(tabId))) return;

  const existing = memoryTabStatus.get(tabId);
  // Never let an idle child iframe overwrite an active player status
  if (existing && existing.playerDetected && !status.playerDetected && status.frameRole === 'iframe') {
    return;
  }

  memoryTabStatus.set(tabId, status);
  if (hasSessionStorage()) {
    try {
      await chrome.storage.session.set({ [`${SESSION_TAB_PREFIX}${tabId}`]: status });
    } catch (err) {
      log.warn(`Failed caching session status for tab ${tabId}`, err);
    }
  }

  await updateTabBadge(tabId, status);
}

async function getTabStatus(tabId: number | undefined): Promise<TabStatusSnapshot | null> {
  if (typeof tabId !== 'number' || recentlyClosedTabs.has(tabId)) return null;
  if (memoryTabStatus.has(tabId)) {
    return memoryTabStatus.get(tabId) ?? null;
  }
  if (hasSessionStorage()) {
    try {
      const key = `${SESSION_TAB_PREFIX}${tabId}`;
      const res = await chrome.storage.session.get([key]);
      if (res && res[key]) {
        const snap = res[key] as TabStatusSnapshot;
        memoryTabStatus.set(tabId, snap);
        return snap;
      }
    } catch (err) {
      log.warn(`Failed reading session status for tab ${tabId}`, err);
    }
  }
  return null;
}

async function clearTabStatus(tabId: number, options: { tabRemoved?: boolean } = {}): Promise<void> {
  if (options.tabRemoved) {
    markTabClosed(tabId);
  }
  memoryTabStatus.delete(tabId);
  if (hasSessionStorage()) {
    try {
      await chrome.storage.session.remove([`${SESSION_TAB_PREFIX}${tabId}`]);
    } catch (err) {
      log.warn(`Failed removing session status for tab ${tabId}`, err);
    }
  }

  // Never call chrome.action.setBadgeText on an already-removed tab!
  if (!options.tabRemoved && (await isTabValid(tabId))) {
    await safeSetBadge(tabId, '');
  }
}

async function safeSetBadge(tabId: number, text: string, color?: string): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.action) return;
  if (recentlyClosedTabs.has(tabId)) return;

  try {
    await chrome.action.setBadgeText({ tabId, text });
    if (color) {
      await chrome.action.setBadgeBackgroundColor({ tabId, color });
    }
  } catch (err) {
    if (isExpectedTabLifecycleError(err)) {
      await purgeTabCache(tabId);
      return;
    }
    log.warn(`Unexpected badge update error for tab ${tabId}`, err);
  }
}

async function updateTabBadge(tabId: number, status: TabStatusSnapshot): Promise<void> {
  if (!status.enabled) {
    await safeSetBadge(tabId, 'OFF', '#475569');
    return;
  }
  if (status.adActive) {
    await safeSetBadge(tabId, 'AD', '#4f46e5');
    return;
  }
  await safeSetBadge(tabId, '');
}

async function pruneStaleSessionTabs(): Promise<void> {
  if (!hasSessionStorage() || typeof chrome === 'undefined' || !chrome.tabs?.query) return;
  try {
    const [openTabs, allSession] = await Promise.all([
      chrome.tabs.query({}),
      chrome.storage.session.get(null)
    ]);
    const aliveIds = new Set<number>(
      openTabs.map((t) => t.id).filter((id): id is number => typeof id === 'number')
    );
    const staleKeys: string[] = [];
    for (const key of Object.keys(allSession || {})) {
      if (!key.startsWith(SESSION_TAB_PREFIX)) continue;
      const tabId = Number(key.slice(SESSION_TAB_PREFIX.length));
      if (!Number.isInteger(tabId) || !aliveIds.has(tabId)) {
        staleKeys.push(key);
        memoryTabStatus.delete(tabId);
      }
    }
    if (staleKeys.length > 0) {
      await chrome.storage.session.remove(staleKeys);
    }
  } catch (err) {
    log.warn('Failed pruning stale session tabs', err);
  }
}

export async function getSettings(): Promise<StreamShieldSettings> {
  const raw = await storageGet<Record<string, unknown> | null>(STORAGE_KEYS.SETTINGS, null);
  const { settings, upgraded } = migrateRawSettings(raw);
  if (upgraded) {
    await storageSet(STORAGE_KEYS.SETTINGS, settings);
  }
  setDebugEnabled(settings.debugLogging);
  return settings;
}

export async function updateSettings(patch: SettingsPatch | undefined): Promise<StreamShieldSettings> {
  const current = await getSettings();
  const nextPlatforms = patch?.platforms ? { ...current.platforms } : current.platforms;
  if (patch?.platforms) {
    for (const key of Object.keys(patch.platforms) as Array<keyof typeof nextPlatforms>) {
      nextPlatforms[key] = {
        ...(current.platforms[key] || {}),
        ...(patch.platforms[key] || {})
      };
    }
  }
  const merged = mergeSettings({
    ...current,
    ...(patch || {}),
    platforms: nextPlatforms
  });
  await storageSet(STORAGE_KEYS.SETTINGS, merged);
  setDebugEnabled(merged.debugLogging);
  return merged;
}

export async function getStats(): Promise<StreamShieldStats> {
  return statsManager.getStats();
}

export async function recordAdEvent(event: AdEventRecord): Promise<StreamShieldStats | void> {
  if (!event || !event.kind) return;
  const stats = await statsManager.recordEvent(event);
  if (event.kind === 'AD_SKIPPED') {
    await maybeSendNotification(event);
  }
  return stats;
}

async function maybeSendNotification(event: AdEventRecord): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.notifications) return;
  const settings = await getSettings();
  if (!settings.notificationsEnabled) return;
  try {
    const saved = event.estimatedSavedSeconds && event.estimatedSavedSeconds > 0
      ? ` (~${event.estimatedSavedSeconds}s est. saved)`
      : '';
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: chrome.runtime.getURL('assets/icons/icon128.png'),
      title: 'StreamShield',
      message: `Skipped ad on ${event.platformName || 'streaming player'}${saved}`,
      silent: true
    });
  } catch (err) {
    log.debug('Notification skipped (permission unavailable)', err);
  }
}

export async function resetStats(): Promise<StreamShieldStats> {
  return statsManager.reset();
}

export function normalizeOriginPatterns(originOrHost: string): string[] {
  if (!originOrHost || typeof originOrHost !== 'string') return [];
  const trimmed = originOrHost.trim();
  if (!trimmed) return [];
  try {
    const url = trimmed.includes('://') ? new URL(trimmed) : new URL(`https://${trimmed}`);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return [];
    const base = `${url.protocol}//${url.hostname}/*`;
    if (!trimmed.includes('://') && !url.hostname.startsWith('www.') && url.hostname.split('.').length === 2) {
      return [base, `${url.protocol}//www.${url.hostname}/*`];
    }
    return [base];
  } catch {
    return [];
  }
}

function scriptIdForOrigin(pattern: string): string {
  const slug = pattern.replace(/[^a-z0-9]/gi, '_').toLowerCase().slice(0, 64);
  return `streamshield_custom_${slug}`;
}

async function getCustomOrigins(): Promise<string[]> {
  const list = await storageGet<string[]>(STORAGE_KEYS.CUSTOM_ORIGINS, []);
  return Array.isArray(list) ? list : [];
}

async function syncCustomOriginScripts(): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.scripting) return;
  const origins = await getCustomOrigins();
  if (origins.length === 0) return;

  let existing: chrome.scripting.RegisteredContentScript[] = [];
  try {
    existing = await chrome.scripting.getRegisteredContentScripts();
  } catch (err) {
    log.warn('Failed reading registered content scripts', err);
  }
  const existingIds = new Set(existing.map((s) => s.id));

  for (const pattern of origins) {
    const id = scriptIdForOrigin(pattern);
    if (existingIds.has(id)) continue;
    try {
      await chrome.scripting.registerContentScripts([
        {
          id,
          matches: [pattern],
          js: [CONTENT_SCRIPT_REL_PATH],
          css: [CONTENT_CSS_REL_PATH],
          runAt: 'document_start',
          allFrames: true,
          persistAcrossSessions: true
        }
      ]);
    } catch (err) {
      log.warn(`Failed syncing dynamic script for ${pattern}`, err);
    }
  }
}

async function registerCustomOrigin(originInput: string, activeTabId?: number) {
  const patterns = normalizeOriginPatterns(originInput);
  if (patterns.length === 0) {
    return { ok: false, error: 'Invalid website origin' };
  }

  const origins = await getCustomOrigins();
  for (const p of patterns) {
    if (!origins.includes(p)) origins.push(p);
  }
  await storageSet(STORAGE_KEYS.CUSTOM_ORIGINS, origins);

  if (typeof chrome !== 'undefined' && chrome.scripting) {
    for (const pattern of patterns) {
      const id = scriptIdForOrigin(pattern);
      try {
        await chrome.scripting.unregisterContentScripts({ ids: [id] }).catch(() => {});
        await chrome.scripting.registerContentScripts([
          {
            id,
            matches: [pattern],
            js: [CONTENT_SCRIPT_REL_PATH],
            css: [CONTENT_CSS_REL_PATH],
            runAt: 'document_start',
            allFrames: true,
            persistAcrossSessions: true
          }
        ]);
      } catch (err) {
        log.warn(`Failed registering dynamic script for ${pattern}`, err);
      }
    }

    if (typeof activeTabId === 'number' && (await isTabValid(activeTabId))) {
      try {
        const tab = await chrome.tabs.get(activeTabId);
        if (tab?.url && /^https?:/i.test(tab.url)) {
          await chrome.scripting.insertCSS({
            target: { tabId: activeTabId, allFrames: true },
            files: [CONTENT_CSS_REL_PATH]
          });
          await chrome.scripting.executeScript({
            target: { tabId: activeTabId, allFrames: true },
            files: [CONTENT_SCRIPT_REL_PATH]
          });
        }
      } catch (err) {
        if (!isExpectedTabLifecycleError(err)) {
          log.warn(`Immediate active tab injection failed for tab ${activeTabId}`, err);
        }
      }
    }
  }

  return { ok: true, patterns, origins };
}

async function unregisterCustomOrigin(originInput: string) {
  const origins = await getCustomOrigins();
  const filtered = origins.filter((item) => item !== originInput);
  await storageSet(STORAGE_KEYS.CUSTOM_ORIGINS, filtered);

  if (typeof chrome !== 'undefined' && chrome.scripting) {
    const id = scriptIdForOrigin(originInput);
    try {
      await chrome.scripting.unregisterContentScripts({ ids: [id] });
    } catch (err) {
      log.debug(`Unregister content script ${id} skipped`, err);
    }
  }
  if (typeof chrome !== 'undefined' && chrome.permissions) {
    try {
      await chrome.permissions.remove({ origins: [originInput] });
    } catch (err) {
      log.debug(`Permission removal for ${originInput} skipped`, err);
    }
  }
  return { ok: true, origins: filtered };
}

export interface ServiceWorkerMessage {
  type: string;
  tabId?: number;
  status?: TabStatusSnapshot;
  event?: AdEventRecord;
  patch?: SettingsPatch;
  origin?: string;
}

export async function handleMessage(msg: ServiceWorkerMessage, sender?: chrome.runtime.MessageSender): Promise<Record<string, unknown>> {
  if (!msg || typeof msg !== 'object') return { ok: false };

  switch (msg.type) {
    case MESSAGE_TYPES.REPORT_STATUS: {
      const tabId = sender?.tab?.id ?? msg.tabId;
      if (msg.status && typeof tabId === 'number') {
        await saveTabStatus(tabId, msg.status);
      }
      return { ok: true };
    }
    case MESSAGE_TYPES.REPORT_AD_EVENT: {
      if (msg.event) {
        await recordAdEvent(msg.event);
      }
      return { ok: true };
    }
    case MESSAGE_TYPES.GET_TAB_STATUS: {
      const status = await getTabStatus(msg.tabId);
      return { ok: true, status };
    }
    case MESSAGE_TYPES.GET_SETTINGS: {
      const settings = await getSettings();
      return { ok: true, settings };
    }
    case MESSAGE_TYPES.UPDATE_SETTINGS: {
      const settings = await updateSettings(msg.patch);
      return { ok: true, settings };
    }
    case MESSAGE_TYPES.GET_STATS: {
      const stats = await getStats();
      return { ok: true, stats };
    }
    case MESSAGE_TYPES.RESET_STATS: {
      const stats = await resetStats();
      return { ok: true, stats };
    }
    case MESSAGE_TYPES.GET_CUSTOM_ORIGINS: {
      const origins = await getCustomOrigins();
      return { ok: true, origins };
    }
    case MESSAGE_TYPES.REGISTER_CUSTOM_ORIGIN: {
      return registerCustomOrigin(msg.origin || '', msg.tabId);
    }
    case MESSAGE_TYPES.UNREGISTER_CUSTOM_ORIGIN: {
      return unregisterCustomOrigin(msg.origin || '');
    }
    case MESSAGE_TYPES.GET_DEBUG_LOGS: {
      return { ok: true, logs: getDebugLogs() };
    }
    case MESSAGE_TYPES.CLEAR_DEBUG_LOGS: {
      clearDebugLogs();
      return { ok: true, logs: [] };
    }
    default:
      return { ok: false, error: 'Unknown message type' };
  }
}

if (typeof chrome !== 'undefined' && chrome.runtime && !globalThis.__STREAMSHIELD_TEST_MODE__) {
  chrome.runtime.onInstalled.addListener(() => {
    void (async () => {
      try {
        await getSettings();
        const existingStats = await storageGet(STORAGE_KEYS.STATS, null);
        if (!existingStats) {
          await storageSet(STORAGE_KEYS.STATS, createDefaultStats());
        }
        await syncCustomOriginScripts();
        await pruneStaleSessionTabs();
      } catch (err) {
        log.warn('Error during onInstalled initialization', err);
      }
    })();
  });

  chrome.runtime.onStartup.addListener(() => {
    void (async () => {
      try {
        await syncCustomOriginScripts();
        await pruneStaleSessionTabs();
      } catch (err) {
        log.warn('Error during onStartup sync', err);
      }
    })();
  });

  chrome.runtime.onMessage.addListener((msg: ServiceWorkerMessage, sender, sendResponse) => {
    handleMessage(msg, sender)
      .then((res) => {
        try {
          sendResponse(res);
        } catch {
          // Response channel closed if sender navigated/closed
        }
      })
      .catch((err: unknown) => {
        log.warn(`Message handler error (${msg?.type || 'unknown'})`, err);
        try {
          sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
        } catch {
          // Response channel closed
        }
      });
    return true;
  });

  if (chrome.tabs) {
    chrome.tabs.onCreated.addListener((tab) => {
      if (typeof tab.id === 'number') {
        recentlyClosedTabs.delete(tab.id);
      }
    });

    chrome.tabs.onRemoved.addListener((tabId) => {
      void clearTabStatus(tabId, { tabRemoved: true });
    });

    chrome.tabs.onReplaced?.addListener((_addedTabId, removedTabId) => {
      void clearTabStatus(removedTabId, { tabRemoved: true });
    });

    chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
      if (changeInfo.status === 'loading' && changeInfo.url) {
        void clearTabStatus(tabId, { tabRemoved: false });
      }
    });

    chrome.tabs.onActivated.addListener(({ tabId }) => {
      recentlyClosedTabs.delete(tabId);
      void (async () => {
        const cached = await getTabStatus(tabId);
        if (cached && (await isTabValid(tabId))) {
          await updateTabBadge(tabId, cached);
        }
      })();
    });
  }
}
