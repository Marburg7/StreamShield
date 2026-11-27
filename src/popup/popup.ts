/**
 * StreamShield — Popup Dashboard Controller
 */
import type { SettingsPatch } from '../core/settings-manager';
import {
  ACTIONS,
  MESSAGE_TYPES,
  PLATFORMS,
  STATES,
  STORAGE_KEYS,
  createDefaultSettings
} from '../shared/constants';
import { onStorageChange } from '../shared/storage';
import type {
  AdAction,
  PlatformId,
  StreamShieldSettings,
  StreamShieldStats,
  TabStatusSnapshot
} from '../shared/types';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing popup element #${id}`);
  return el as T;
}

const els = {
  root: byId<HTMLDivElement>('popupRoot'),
  masterToggle: byId<HTMLInputElement>('masterToggle'),
  masterStateLabel: byId<HTMLParagraphElement>('masterStateLabel'),
  siteName: byId<HTMLDivElement>('siteName'),
  siteHost: byId<HTMLDivElement>('siteHost'),
  adStateBadge: byId<HTMLSpanElement>('adStateBadge'),
  adStateBadgeText: byId<HTMLSpanElement>('adStateBadgeText'),
  playerStatus: byId<HTMLDivElement>('playerStatus'),
  actionStatus: byId<HTMLDivElement>('actionStatus'),
  platformNote: byId<HTMLDivElement>('platformNote'),
  platformQuickRow: byId<HTMLDivElement>('platformQuickRow'),
  platformToggleLabel: byId<HTMLSpanElement>('platformToggleLabel'),
  platformToggle: byId<HTMLInputElement>('platformToggle'),
  genericEnableRow: byId<HTMLDivElement>('genericEnableRow'),
  enableGenericSiteBtn: byId<HTMLButtonElement>('enableGenericSiteBtn'),
  statDetected: byId<HTMLDivElement>('statDetected'),
  statSkipped: byId<HTMLDivElement>('statSkipped'),
  statHandledOther: byId<HTMLDivElement>('statHandledOther'),
  statNotHandled: byId<HTMLDivElement>('statNotHandled'),
  statTimeSaved: byId<HTMLDivElement>('statTimeSaved'),
  lastEventText: byId<HTMLSpanElement>('lastEventText'),
  autoHandleToggle: byId<HTMLInputElement>('autoHandleToggle'),
  autoSkipToggle: byId<HTMLInputElement>('autoSkipToggle'),
  muteFallbackToggle: byId<HTMLInputElement>('muteFallbackToggle'),
  speedSelect: byId<HTMLSelectElement>('speedSelect'),
  overlayToggle: byId<HTMLInputElement>('overlayToggle'),
  openSettingsBtn: byId<HTMLButtonElement>('openSettingsBtn'),
  resetStatsBtn: byId<HTMLButtonElement>('resetStatsBtn')
};

let currentSettings: StreamShieldSettings = createDefaultSettings();
let activeTab: chrome.tabs.Tab | null = null;
let activePlatformId: PlatformId | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;

function sendBg<T = Record<string, unknown>>(msg: Record<string, unknown>): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage(msg, (response) => {
        if (chrome.runtime.lastError) {
          resolve(null);
          return;
        }
        resolve((response as T) || null);
      });
    } catch {
      resolve(null);
    }
  });
}

function queryActiveTab(): Promise<chrome.tabs.Tab | null> {
  return new Promise((resolve) => {
    try {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (chrome.runtime.lastError || !tabs?.length) {
          resolve(null);
          return;
        }
        resolve(tabs[0]);
      });
    } catch {
      resolve(null);
    }
  });
}

function queryTabContentStatus(tabId: number): Promise<TabStatusSnapshot | null> {
  return new Promise((resolve) => {
    try {
      const maybePromise = chrome.tabs.sendMessage(
        tabId,
        { type: MESSAGE_TYPES.GET_TAB_STATUS },
        (res?: { ok?: boolean; status?: TabStatusSnapshot }) => {
          if (chrome.runtime.lastError || !res?.ok || !res.status) {
            resolve(null);
            return;
          }
          resolve(res.status);
        }
      ) as unknown;
      if (maybePromise && typeof (maybePromise as Promise<unknown>).catch === 'function') {
        (maybePromise as Promise<unknown>).catch(() => resolve(null));
      }
    } catch {
      resolve(null);
    }
  });
}

interface InferredSite {
  supportedBuiltIn: boolean;
  webPage: boolean;
  id?: PlatformId;
  name?: string;
  hostname: string;
  origin?: string;
}

function inferPlatformFromUrl(urlStr: string): InferredSite {
  try {
    const url = new URL(urlStr);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { supportedBuiltIn: false, webPage: false, hostname: url.protocol.replace(':', '') };
    }
    const host = url.hostname.toLowerCase();
    const path = url.pathname;
    if (/(^|\.)youtube\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: 'youtube', name: 'YouTube', hostname: host };
    if (/(^|\.)primevideo\.com$/.test(host) || (/(^|\.)amazon\./.test(host) && /^\/(?:-\/[^/]+\/)?(?:gp\/video|Amazon-Video)/i.test(path))) {
      return { supportedBuiltIn: true, webPage: true, id: 'primevideo', name: 'Amazon Prime Video', hostname: host };
    }
    if (/(^|\.)(hotstar|jiohotstar|jiocinema)\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: 'jiohotstar', name: 'JioHotstar', hostname: host };
    if (/(^|\.)netflix\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: 'netflix', name: 'Netflix', hostname: host };
    if (/(^|\.)sonyliv\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: 'sonyliv', name: 'Sony LIV', hostname: host };
    if (/(^|\.)zee5\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: 'zee5', name: 'ZEE5', hostname: host };
    if (/(^|\.)hulu\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: 'hulu', name: 'Hulu', hostname: host };
    if (/(^|\.)disneyplus\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: 'disneyplus', name: 'Disney+', hostname: host };
    return { supportedBuiltIn: false, webPage: true, id: 'generic', name: host.replace(/^www\./, ''), hostname: host, origin: url.origin };
  } catch {
    return { supportedBuiltIn: false, webPage: false, hostname: 'Browser page' };
  }
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (s < 60) return `~${s}s (est.)`;
  const mins = Math.floor(s / 60);
  const remS = s % 60;
  if (mins < 60) return remS > 0 ? `~${mins}m ${remS}s (est.)` : `~${mins}m (est.)`;
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  return `~${hrs}h ${remM}m (est.)`;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return hrs < 24 ? `${hrs}h ago` : `${Math.floor(hrs / 24)}d ago`;
}

function formatActionLabel(action: AdAction): string {
  switch (action) {
    case ACTIONS.CLICKING_SKIP: return 'Clicking Skip…';
    case ACTIONS.SKIP_VERIFIED: return 'Skip Verified';
    case ACTIONS.WAITING_FOR_SKIP: return 'Waiting for Skip';
    case ACTIONS.FAST_FORWARDED: return 'Speeding Up Ad';
    case ACTIONS.MUTED: return 'Muted Ad';
    case ACTIONS.SKIP_AND_MUTE: return 'Muted · Waiting';
    case ACTIONS.UNSUPPORTED: return 'Unsupported Ad';
    case ACTIONS.UNHANDLED: return 'Not Handled';
    case ACTIONS.RESTORED: return 'Playback Restored';
    default: return 'Standby';
  }
}

function renderSettings(settings: StreamShieldSettings): void {
  currentSettings = settings;
  els.masterToggle.checked = settings.enabled;
  els.autoHandleToggle.checked = settings.autoHandle;
  els.autoSkipToggle.checked = settings.autoSkip;
  els.muteFallbackToggle.checked = settings.muteFallback;
  if (!settings.speedUpFallback) {
    els.speedSelect.value = 'off';
  } else {
    const allowed = ['2', '4', '8', '12', '16', '20', '25', '30'];
    const closest = allowed.reduce((prev, cur) =>
      Math.abs(Number(cur) - settings.speedUpRate) < Math.abs(Number(prev) - settings.speedUpRate) ? cur : prev
    );
    els.speedSelect.value = closest;
  }
  els.overlayToggle.checked = settings.showOverlay;

  els.masterStateLabel.textContent = settings.enabled ? 'Active & monitoring' : 'Paused globally';
  els.root.classList.toggle('disabled-shell', !settings.enabled);

  if (activePlatformId && settings.platforms[activePlatformId]) {
    els.platformToggle.checked = settings.platforms[activePlatformId].enabled;
  }
}

function renderStats(stats: StreamShieldStats | undefined): void {
  if (!stats) return;
  els.statDetected.textContent = String(stats.adsDetected || 0);
  els.statSkipped.textContent = String(stats.adsSkipped || 0);
  els.statHandledOther.textContent = String(stats.adsHandledOther || 0);
  els.statNotHandled.textContent = String(stats.adsNotHandled || 0);
  els.statTimeSaved.textContent = formatDuration(stats.estimatedTimeSavedSeconds || 0);

  if (stats.lastEvent) {
    const evt = stats.lastEvent;
    const labels: Record<string, string> = {
      AD_DETECTED: 'Detected ad',
      AD_SKIPPED: 'Verified skip',
      AD_HANDLED_OTHER: evt.mechanism === 'speed-up' ? 'Accelerated ad' : 'Muted ad',
      AD_NOT_HANDLED: 'Ad not handled',
      TIME_SAVED_ADJUST: 'Completed ad'
    };
    const verb = labels[evt.kind] || 'Ad event';
    els.lastEventText.textContent = `${verb} on ${evt.platformName} · ${formatRelativeTime(evt.timestamp)}`;
  } else {
    els.lastEventText.textContent = 'No ad events yet';
  }
}

function setBadge(variant: '' | 'success' | 'active' | 'warning' | 'info', label: string, pulse: boolean): void {
  els.adStateBadge.className = 'badge';
  if (variant) els.adStateBadge.classList.add(`badge-${variant}`);
  const dot = els.adStateBadge.querySelector('.badge-dot');
  dot?.classList.toggle('pulse', pulse);
  els.adStateBadgeText.textContent = label;
}

function renderTabState(tab: chrome.tabs.Tab | null, status: TabStatusSnapshot | null): void {
  if (!tab?.url) {
    els.siteName.textContent = 'No Active Tab';
    els.siteHost.textContent = '—';
    els.playerStatus.textContent = 'Unavailable';
    els.actionStatus.textContent = 'None';
    setBadge('', 'Idle', false);
    els.platformNote.classList.add('hidden');
    els.platformQuickRow.classList.add('hidden');
    els.genericEnableRow.classList.add('hidden');
    return;
  }

  const inferred = inferPlatformFromUrl(tab.url);
  els.siteHost.textContent = inferred.hostname;

  if (!inferred.webPage) {
    els.siteName.textContent = 'Browser System Page';
    els.playerStatus.textContent = 'Not applicable';
    els.actionStatus.textContent = 'None';
    setBadge('', 'Inactive', false);
    els.platformNote.classList.add('hidden');
    els.platformQuickRow.classList.add('hidden');
    els.genericEnableRow.classList.add('hidden');
    return;
  }

  if (status) {
    activePlatformId = status.platformId;
    const meta = PLATFORMS[activePlatformId];
    els.siteName.textContent = status.platformName || meta.name;
    els.playerStatus.textContent = status.playerDetected ? `${meta.shortName} · Player Active` : `${meta.shortName} · No Player`;
    els.actionStatus.textContent = formatActionLabel(status.action);

    if (!currentSettings.enabled || !status.enabled) {
      setBadge('warning', 'Paused', false);
    } else if (status.state === STATES.UNSUPPORTED) {
      setBadge('warning', 'Unsupported Ad', false);
    } else if (status.adActive) {
      const cd = status.adInfo?.countdownSeconds ? ` (${Math.ceil(status.adInfo.countdownSeconds)}s)` : '';
      setBadge('active', status.state === STATES.AD_SKIP_AVAILABLE ? 'Skip Available' : `Ad Active${cd}`, true);
    } else if (status.playerDetected) {
      setBadge('success', 'Content Playing', false);
    } else {
      setBadge('info', 'Platform Ready', false);
    }

    if (status.adInfo?.unsupportedReason) {
      els.platformNote.textContent = status.adInfo.unsupportedReason;
      els.platformNote.classList.remove('hidden');
    } else {
      els.platformNote.classList.add('hidden');
    }

    els.platformToggleLabel.textContent = `Enable on ${meta.shortName}`;
    els.platformToggle.checked = Boolean(currentSettings.platforms[activePlatformId]?.enabled);
    els.platformQuickRow.classList.remove('hidden');
    els.genericEnableRow.classList.add('hidden');
    return;
  }

  els.platformNote.classList.add('hidden');

  if (inferred.supportedBuiltIn && inferred.id) {
    activePlatformId = inferred.id;
    const meta = PLATFORMS[activePlatformId];
    els.siteName.textContent = meta.name;
    els.playerStatus.textContent = 'Reload tab to attach';
    els.actionStatus.textContent = 'Standby';
    setBadge('info', 'Supported', false);
    els.platformToggleLabel.textContent = `Enable on ${meta.shortName}`;
    els.platformToggle.checked = Boolean(currentSettings.platforms[activePlatformId]?.enabled);
    els.platformQuickRow.classList.remove('hidden');
    els.genericEnableRow.classList.add('hidden');
  } else {
    activePlatformId = 'generic';
    els.siteName.textContent = inferred.name || inferred.hostname;
    els.playerStatus.textContent = 'Not enabled on site';
    els.actionStatus.textContent = 'Standby';
    setBadge('', 'Generic Site', false);
    els.platformQuickRow.classList.add('hidden');
    els.genericEnableRow.classList.remove('hidden');
  }
}

async function refreshLiveStatus(): Promise<void> {
  activeTab = await queryActiveTab();
  if (!activeTab?.id || !activeTab.url) {
    renderTabState(null, null);
    return;
  }
  const inferred = inferPlatformFromUrl(activeTab.url);
  if (!inferred.webPage) {
    renderTabState(activeTab, null);
    return;
  }
  let status = await queryTabContentStatus(activeTab.id);
  if (!status) {
    const bg = await sendBg<{ ok: boolean; status?: TabStatusSnapshot }>({
      type: MESSAGE_TYPES.GET_TAB_STATUS,
      tabId: activeTab.id
    });
    status = bg?.status || null;
  }
  renderTabState(activeTab, status);
}

async function patchSettings(patch: SettingsPatch): Promise<void> {
  const res = await sendBg<{ ok: boolean; settings?: StreamShieldSettings }>({
    type: MESSAGE_TYPES.UPDATE_SETTINGS,
    patch
  });
  if (res?.settings) {
    renderSettings(res.settings);
  }
}

function bindEvents(): void {
  els.masterToggle.addEventListener('change', () => void patchSettings({ enabled: els.masterToggle.checked }));
  els.autoHandleToggle.addEventListener('change', () => void patchSettings({ autoHandle: els.autoHandleToggle.checked }));
  els.autoSkipToggle.addEventListener('change', () => void patchSettings({ autoSkip: els.autoSkipToggle.checked }));
  els.muteFallbackToggle.addEventListener('change', () => void patchSettings({ muteFallback: els.muteFallbackToggle.checked }));
  els.speedSelect.addEventListener('change', () => {
    const val = els.speedSelect.value;
    if (val === 'off') {
      void patchSettings({ speedUpFallback: false });
    } else {
      void patchSettings({ speedUpFallback: true, speedUpRate: Number(val) });
    }
  });
  els.overlayToggle.addEventListener('change', () => void patchSettings({ showOverlay: els.overlayToggle.checked }));

  els.platformToggle.addEventListener('change', () => {
    if (!activePlatformId) return;
    void patchSettings({
      platforms: { [activePlatformId]: { enabled: els.platformToggle.checked } }
    });
  });

  els.enableGenericSiteBtn.addEventListener('click', async () => {
    if (!activeTab?.url || !activeTab.id) return;
    const inferred = inferPlatformFromUrl(activeTab.url);
    if (!inferred.origin) return;
    const originPattern = `${inferred.origin}/*`;

    try {
      const granted = await chrome.permissions.request({ origins: [originPattern] });
      if (!granted) return;
      els.enableGenericSiteBtn.disabled = true;
      els.enableGenericSiteBtn.textContent = 'Enabling…';
      await sendBg({
        type: MESSAGE_TYPES.REGISTER_CUSTOM_ORIGIN,
        origin: originPattern,
        tabId: activeTab.id
      });
      setTimeout(() => {
        els.enableGenericSiteBtn.disabled = false;
        els.enableGenericSiteBtn.textContent = 'Enable';
        void refreshLiveStatus();
      }, 350);
    } catch {
      els.enableGenericSiteBtn.disabled = false;
      els.enableGenericSiteBtn.textContent = 'Enable';
    }
  });

  els.openSettingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage?.();
  });

  els.resetStatsBtn.addEventListener('click', async () => {
    const res = await sendBg<{ ok: boolean; stats?: StreamShieldStats }>({ type: MESSAGE_TYPES.RESET_STATS });
    if (res?.stats) renderStats(res.stats);
  });
}

async function init(): Promise<void> {
  bindEvents();

  const [settingsRes, statsRes] = await Promise.all([
    sendBg<{ ok: boolean; settings?: StreamShieldSettings }>({ type: MESSAGE_TYPES.GET_SETTINGS }),
    sendBg<{ ok: boolean; stats?: StreamShieldStats }>({ type: MESSAGE_TYPES.GET_STATS })
  ]);

  if (settingsRes?.settings) renderSettings(settingsRes.settings);
  if (statsRes?.stats) renderStats(statsRes.stats);

  await refreshLiveStatus();

  onStorageChange<StreamShieldStats>(STORAGE_KEYS.STATS, (next) => renderStats(next));
  onStorageChange<StreamShieldSettings>(STORAGE_KEYS.SETTINGS, (next) => {
    if (next) renderSettings(next);
  });

  pollTimer = setInterval(() => void refreshLiveStatus(), 1200);
  window.addEventListener('unload', () => {
    if (pollTimer) clearInterval(pollTimer);
  });
}

void init();
