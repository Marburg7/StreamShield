/**
 * StreamShield — Full Settings & Diagnostics Controller
 */
import type { SettingsPatch } from '../core/settings-manager';
import { MESSAGE_TYPES, PLATFORMS, STORAGE_KEYS, createDefaultSettings } from '../shared/constants';
import { onStorageChange } from '../shared/storage';
import type { DebugLogEntry, PlatformId, StreamShieldSettings, StreamShieldStats } from '../shared/types';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing settings element #${id}`);
  return el as T;
}

const els = {
  masterEnabled: byId<HTMLInputElement>('masterEnabled'),
  autoHandle: byId<HTMLInputElement>('autoHandle'),
  autoSkip: byId<HTMLInputElement>('autoSkip'),
  skipDelayMs: byId<HTMLSelectElement>('skipDelayMs'),
  muteFallback: byId<HTMLInputElement>('muteFallback'),
  speedUpFallback: byId<HTMLInputElement>('speedUpFallback'),
  speedUpRate: byId<HTMLSelectElement>('speedUpRate'),
  showOverlay: byId<HTMLInputElement>('showOverlay'),
  respectLiveStreams: byId<HTMLInputElement>('respectLiveStreams'),
  notificationsEnabled: byId<HTMLInputElement>('notificationsEnabled'),
  debugLogging: byId<HTMLInputElement>('debugLogging'),
  platformGrid: byId<HTMLDivElement>('platformGrid'),
  customOriginForm: byId<HTMLFormElement>('customOriginForm'),
  customOriginInput: byId<HTMLInputElement>('customOriginInput'),
  customOriginList: byId<HTMLDivElement>('customOriginList'),
  statsTableBody: byId<HTMLTableSectionElement>('statsTableBody'),
  resetStatsBtn: byId<HTMLButtonElement>('resetStatsBtn'),
  debugPanel: byId<HTMLElement>('debugPanel'),
  debugBox: byId<HTMLPreElement>('debugBox'),
  refreshDebugBtn: byId<HTMLButtonElement>('refreshDebugBtn'),
  clearDebugBtn: byId<HTMLButtonElement>('clearDebugBtn'),
  toast: byId<HTMLDivElement>('toast')
};

let currentSettings: StreamShieldSettings = createDefaultSettings();
let toastTimer: ReturnType<typeof setTimeout> | null = null;

function showToast(msg = 'Saved'): void {
  els.toast.textContent = msg;
  els.toast.classList.add('visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('visible'), 1800);
}

function sendBg<T = Record<string, unknown>>(msg: Record<string, unknown>): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage(msg, (res) => {
        if (chrome.runtime.lastError) {
          resolve(null);
          return;
        }
        resolve((res as T) || null);
      });
    } catch {
      resolve(null);
    }
  });
}

async function savePatch(patch: SettingsPatch, toastMsg = 'Settings saved'): Promise<void> {
  const res = await sendBg<{ ok: boolean; settings?: StreamShieldSettings }>({
    type: MESSAGE_TYPES.UPDATE_SETTINGS,
    patch
  });
  if (res?.settings) {
    currentSettings = res.settings;
    renderSettings(currentSettings);
    showToast(toastMsg);
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSettings(settings: StreamShieldSettings): void {
  els.masterEnabled.checked = settings.enabled;
  els.autoHandle.checked = settings.autoHandle;
  els.autoSkip.checked = settings.autoSkip;
  els.skipDelayMs.value = String(settings.skipDelayMs);
  els.muteFallback.checked = settings.muteFallback;
  els.speedUpFallback.checked = settings.speedUpFallback;
  els.speedUpRate.value = String(settings.speedUpRate);
  els.showOverlay.checked = settings.showOverlay;
  els.respectLiveStreams.checked = settings.respectLiveStreams;
  els.notificationsEnabled.checked = settings.notificationsEnabled;
  els.debugLogging.checked = settings.debugLogging;
  els.debugPanel.classList.toggle('hidden', !settings.debugLogging);
  if (settings.debugLogging) {
    void refreshDebugLogs();
  }
  renderPlatforms(settings);
}

function renderPlatforms(settings: StreamShieldSettings): void {
  els.platformGrid.innerHTML = '';
  for (const meta of Object.values(PLATFORMS)) {
    const pCfg = settings.platforms[meta.id];
    const card = document.createElement('div');
    card.className = `platform-card${pCfg.enabled ? '' : ' is-disabled'}`;

    const capsHtml = [
      meta.capabilities.supportsSkipClick ? '<span class="cap-chip accent">Skip Control</span>' : '',
      meta.capabilities.supportsMuteFallback ? '<span class="cap-chip">Mute Fallback</span>' : '',
      meta.capabilities.supportsSpeedUp ? '<span class="cap-chip accent">Speed-Up</span>' : '',
      meta.capabilities.drmProtected ? '<span class="cap-chip">DRM-Safe</span>' : '',
      meta.capabilities.ssaiPossible ? '<span class="cap-chip">SSAI-Aware</span>' : ''
    ]
      .filter(Boolean)
      .join('');

    const limsHtml = meta.limitations.map((l) => `<li>${escapeHtml(l)}</li>`).join('');

    card.innerHTML = `
      <div class="platform-card-top">
        <span class="platform-name">${escapeHtml(meta.name)}</span>
        <label class="switch" title="Enable on ${escapeHtml(meta.name)}">
          <input type="checkbox" data-role="enabled" ${pCfg.enabled ? 'checked' : ''} />
          <span class="switch-track"></span>
        </label>
      </div>
      <div class="platform-caps">${capsHtml}</div>
      <ul class="platform-limitations">${limsHtml}</ul>
      <div class="platform-subcontrols">
        <div class="subcontrol-row">
          <span>Auto-Skip</span>
          <label class="switch">
            <input type="checkbox" data-role="autoSkip" ${pCfg.autoSkip ? 'checked' : ''} ${pCfg.enabled ? '' : 'disabled'} />
            <span class="switch-track"></span>
          </label>
        </div>
        <div class="subcontrol-row">
          <span>Mute Fallback</span>
          <label class="switch">
            <input type="checkbox" data-role="muteFallback" ${pCfg.muteFallback ? 'checked' : ''} ${pCfg.enabled ? '' : 'disabled'} />
            <span class="switch-track"></span>
          </label>
        </div>
        ${
          meta.capabilities.supportsSpeedUp
            ? `<div class="subcontrol-row">
                <span>Safe Speed-Up</span>
                <label class="switch">
                  <input type="checkbox" data-role="speedUpFallback" ${pCfg.speedUpFallback ? 'checked' : ''} ${pCfg.enabled ? '' : 'disabled'} />
                  <span class="switch-track"></span>
                </label>
              </div>`
            : ''
        }
      </div>
    `;

    card.querySelectorAll<HTMLInputElement>('input[data-role]').forEach((input) => {
      input.addEventListener('change', () => {
        const role = input.dataset.role as 'enabled' | 'autoSkip' | 'muteFallback' | 'speedUpFallback';
        void savePatch(
          { platforms: { [meta.id]: { [role]: input.checked } } },
          `${meta.shortName} updated`
        );
      });
    });

    els.platformGrid.appendChild(card);
  }
}

function renderCustomOrigins(origins: string[]): void {
  els.customOriginList.innerHTML = '';
  if (!origins.length) {
    els.customOriginList.innerHTML = '<div class="origin-empty">No additional generic streaming websites added yet.</div>';
    return;
  }
  for (const pattern of origins) {
    const row = document.createElement('div');
    row.className = 'origin-item';
    row.innerHTML = `
      <span>${escapeHtml(pattern)}</span>
      <button type="button" class="btn btn-danger-ghost">Remove</button>
    `;
    row.querySelector('button')?.addEventListener('click', async () => {
      const res = await sendBg<{ ok: boolean; origins?: string[] }>({
        type: MESSAGE_TYPES.UNREGISTER_CUSTOM_ORIGIN,
        origin: pattern
      });
      if (res?.ok && res.origins) {
        renderCustomOrigins(res.origins);
        showToast('Website removed');
      }
    });
    els.customOriginList.appendChild(row);
  }
}

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s < 60) return `~${s}s (est.)`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem ? `~${m}m ${rem}s (est.)` : `~${m}m (est.)`;
}

function renderStats(stats: StreamShieldStats | undefined): void {
  els.statsTableBody.innerHTML = '';
  const byPlatform = stats?.byPlatform || {};
  const keys = Object.keys(byPlatform) as PlatformId[];
  if (keys.length === 0) {
    els.statsTableBody.innerHTML =
      '<tr><td colspan="6" style="color:var(--text-muted);text-align:center;padding:18px;">No ad events recorded yet.</td></tr>';
    return;
  }

  for (const id of keys) {
    const row = byPlatform[id];
    if (!row) continue;
    const meta = PLATFORMS[id];
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHtml(meta ? meta.name : id)}</td>
      <td class="num">${row.detected || 0}</td>
      <td class="num">${row.skipped || 0}</td>
      <td class="num">${row.handledOther || 0}</td>
      <td class="num">${row.notHandled || 0}</td>
      <td class="num">${formatSeconds(row.estimatedTimeSavedSeconds || 0)}</td>
    `;
    els.statsTableBody.appendChild(tr);
  }
}

async function refreshDebugLogs(): Promise<void> {
  const res = await sendBg<{ ok: boolean; logs?: DebugLogEntry[] }>({ type: MESSAGE_TYPES.GET_DEBUG_LOGS });
  const logs = res?.logs || [];
  if (logs.length === 0) {
    els.debugBox.textContent = 'No diagnostic logs captured yet.';
    return;
  }
  els.debugBox.textContent = logs
    .map((entry) => `[${new Date(entry.ts).toISOString()}] [${entry.level.toUpperCase()}] [${entry.scope}] ${entry.message}`)
    .join('\n');
}

function normalizeOriginForRequest(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = trimmed.includes('://') ? new URL(trimmed) : new URL(`https://${trimmed}`);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return `${url.protocol}//${url.hostname}/*`;
  } catch {
    return null;
  }
}

function bindEvents(): void {
  els.masterEnabled.addEventListener('change', () => void savePatch({ enabled: els.masterEnabled.checked }));
  els.autoHandle.addEventListener('change', () => void savePatch({ autoHandle: els.autoHandle.checked }));
  els.autoSkip.addEventListener('change', () => void savePatch({ autoSkip: els.autoSkip.checked }));
  els.skipDelayMs.addEventListener('change', () => void savePatch({ skipDelayMs: Number(els.skipDelayMs.value) }));
  els.muteFallback.addEventListener('change', () => void savePatch({ muteFallback: els.muteFallback.checked }));
  els.speedUpFallback.addEventListener('change', () => void savePatch({ speedUpFallback: els.speedUpFallback.checked }));
  els.speedUpRate.addEventListener('change', () => void savePatch({ speedUpRate: Number(els.speedUpRate.value) }));
  els.showOverlay.addEventListener('change', () => void savePatch({ showOverlay: els.showOverlay.checked }));
  els.respectLiveStreams.addEventListener('change', () => void savePatch({ respectLiveStreams: els.respectLiveStreams.checked }));
  els.debugLogging.addEventListener('change', () => void savePatch({ debugLogging: els.debugLogging.checked }));

  els.notificationsEnabled.addEventListener('change', async () => {
    if (els.notificationsEnabled.checked && chrome.permissions) {
      const granted = await chrome.permissions.request({ permissions: ['notifications'] }).catch(() => false);
      if (!granted) {
        els.notificationsEnabled.checked = false;
        showToast('Notification permission denied');
        return;
      }
    }
    void savePatch({ notificationsEnabled: els.notificationsEnabled.checked });
  });

  els.customOriginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pattern = normalizeOriginForRequest(els.customOriginInput.value);
    if (!pattern) {
      showToast('Enter a valid domain (e.g. tubitv.com)');
      return;
    }
    try {
      const granted = await chrome.permissions.request({ origins: [pattern] });
      if (!granted) {
        showToast('Site permission was not granted');
        return;
      }
      const res = await sendBg<{ ok: boolean; origins?: string[] }>({
        type: MESSAGE_TYPES.REGISTER_CUSTOM_ORIGIN,
        origin: els.customOriginInput.value.trim()
      });
      if (res?.ok && res.origins) {
        els.customOriginInput.value = '';
        renderCustomOrigins(res.origins);
        showToast(`Enabled on ${pattern}`);
      }
    } catch {
      showToast('Unable to request permission');
    }
  });

  els.resetStatsBtn.addEventListener('click', async () => {
    const res = await sendBg<{ ok: boolean; stats?: StreamShieldStats }>({ type: MESSAGE_TYPES.RESET_STATS });
    if (res?.stats) {
      renderStats(res.stats);
      showToast('Statistics reset');
    }
  });

  els.refreshDebugBtn.addEventListener('click', () => void refreshDebugLogs());
  els.clearDebugBtn.addEventListener('click', async () => {
    await sendBg({ type: MESSAGE_TYPES.CLEAR_DEBUG_LOGS });
    els.debugBox.textContent = 'Diagnostic logs cleared.';
  });
}

async function init(): Promise<void> {
  bindEvents();

  const [settingsRes, statsRes, originsRes] = await Promise.all([
    sendBg<{ ok: boolean; settings?: StreamShieldSettings }>({ type: MESSAGE_TYPES.GET_SETTINGS }),
    sendBg<{ ok: boolean; stats?: StreamShieldStats }>({ type: MESSAGE_TYPES.GET_STATS }),
    sendBg<{ ok: boolean; origins?: string[] }>({ type: MESSAGE_TYPES.GET_CUSTOM_ORIGINS })
  ]);

  if (settingsRes?.settings) {
    currentSettings = settingsRes.settings;
    renderSettings(currentSettings);
  }
  if (statsRes?.stats) renderStats(statsRes.stats);
  if (originsRes?.origins) renderCustomOrigins(originsRes.origins);

  onStorageChange<StreamShieldStats>(STORAGE_KEYS.STATS, (next) => renderStats(next));
  onStorageChange<StreamShieldSettings>(STORAGE_KEYS.SETTINGS, (next) => {
    if (next) {
      currentSettings = next;
      renderSettings(next);
    }
  });
}

void init();
