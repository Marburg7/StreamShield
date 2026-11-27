"use strict";
(() => {
  // src/shared/constants.ts
  var STATES = {
    IDLE: "IDLE",
    PLATFORM_DETECTED: "PLATFORM_DETECTED",
    PLAYER_INITIALIZING: "PLAYER_INITIALIZING",
    PLAYER_READY: "PLAYER_READY",
    CONTENT_PLAYING: "CONTENT_PLAYING",
    AD_DETECTED: "AD_DETECTED",
    AD_WAITING_FOR_SKIP: "AD_WAITING_FOR_SKIP",
    AD_SKIP_AVAILABLE: "AD_SKIP_AVAILABLE",
    AD_HANDLING: "AD_HANDLING",
    AD_HANDLED: "AD_HANDLED",
    AD_COMPLETED: "AD_COMPLETED",
    CONTENT_RESUMED: "CONTENT_RESUMED",
    UNSUPPORTED: "UNSUPPORTED",
    ERROR: "ERROR"
  };
  var AD_ACTIVE_STATES = /* @__PURE__ */ new Set([
    STATES.AD_DETECTED,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_SKIP_AVAILABLE,
    STATES.AD_HANDLING,
    STATES.AD_HANDLED,
    STATES.AD_COMPLETED,
    STATES.UNSUPPORTED
  ]);
  var PLATFORMS = {
    youtube: {
      id: "youtube",
      name: "YouTube",
      shortName: "YouTube",
      hostPatterns: ["youtube.com"],
      capabilities: {
        supportsSkipClick: true,
        supportsMuteFallback: true,
        supportsSpeedUp: true,
        supportsLiveDetection: true,
        drmProtected: false,
        ssaiPossible: true,
        supportedMechanisms: ["Native Skip button click", "Permitted playback speed-up", "Audio mute fallback", "Overlay banner dismissal"]
      },
      limitations: [
        "Server-side stitched (SSAI) ads without player skip controls or DOM ad markers cannot be skipped client-side.",
        "Non-skippable bumper/mid-roll ads without skip controls rely on speed-up (if enabled) or mute fallback."
      ]
    },
    primevideo: {
      id: "primevideo",
      name: "Amazon Prime Video",
      shortName: "Prime Video",
      hostPatterns: ["primevideo.com", "amazon.com", "amazon.in", "amazon.co.uk", "amazon.de", "amazon.ca", "amazon.co.jp"],
      capabilities: {
        supportsSkipClick: true,
        supportsMuteFallback: true,
        supportsSpeedUp: true,
        supportsLiveDetection: true,
        drmProtected: true,
        ssaiPossible: true,
        supportedMechanisms: [
          "Native Skip Ad / Skip Promo click",
          "VOD ad speed-up (with DRM step-down fallback)",
          "Countdown & HUD marker detection",
          "Audio mute fallback"
        ]
      },
      limitations: [
        "Live Prime channels / sports remain strictly at 1.0x with mute fallback only.",
        "DRM-protected mandatory ad breaks attempt permitted speed-up and automatically step down or mute if Widevine clamps playbackRate.",
        "Skip Intro / Skip Recap / Next Up buttons are strictly excluded so main episode navigation is never altered."
      ]
    },
    jiohotstar: {
      id: "jiohotstar",
      name: "JioHotstar",
      shortName: "JioHotstar",
      hostPatterns: ["hotstar.com", "jiohotstar.com", "jiocinema.com"],
      capabilities: {
        supportsSkipClick: true,
        supportsMuteFallback: true,
        supportsSpeedUp: true,
        supportsLiveDetection: true,
        drmProtected: true,
        ssaiPossible: true,
        supportedMechanisms: [
          "Client-side Skip Ad button click",
          "VOD ad speed-up (up to Chrome 16x limit, auto-steps down if DRM clamps)",
          "Live vs VOD differentiation",
          "Audio mute fallback"
        ]
      },
      limitations: [
        "Live sports (e.g., cricket) use Server-Side Ad Insertion (SSAI) and remain strictly at 1.0x with mute fallback only.",
        "VOD ads attempt playbackRate acceleration up to Chrome max (16x) and automatically step down or fall back to mute if Widevine DRM restricts speed changes.",
        "When Hotstar VOD breaks expose no Skip Ad button, StreamShield speeds up (when permitted) and mutes rather than blocking DRM streams."
      ]
    },
    netflix: {
      id: "netflix",
      name: "Netflix",
      shortName: "Netflix",
      hostPatterns: ["netflix.com"],
      capabilities: {
        supportsSkipClick: true,
        supportsMuteFallback: true,
        supportsSpeedUp: false,
        supportsLiveDetection: false,
        drmProtected: true,
        ssaiPossible: true,
        supportedMechanisms: ["Accessible ad-tier badge detection", "Native Skip Ad click if exposed", "Audio mute fallback"]
      },
      limitations: [
        "Netflix ad-supported tier uses DRM-enforced commercial breaks that generally do not expose a Skip Ad button.",
        "DRM prevents seeking or playback-rate changes; non-skippable breaks can only be muted and tracked."
      ]
    },
    sonyliv: {
      id: "sonyliv",
      name: "Sony LIV",
      shortName: "Sony LIV",
      hostPatterns: ["sonyliv.com"],
      capabilities: {
        supportsSkipClick: true,
        supportsMuteFallback: true,
        supportsSpeedUp: true,
        supportsLiveDetection: true,
        drmProtected: true,
        ssaiPossible: true,
        supportedMechanisms: [
          "IMA/VAST Skip Ad click",
          "VOD ad speed-up (with DRM step-down & cooldown recovery)",
          "Countdown & split-HUD detection",
          "Live sports guard (1.0x)",
          "Audio mute fallback"
        ]
      },
      limitations: [
        "Live sports SSAI streams (e.g. cricket/live channels) stay strictly at 1.0x with mute fallback.",
        "VOD ads attempt playbackRate acceleration (up to 16x/30x) and step down or fall back to mute if DRM restricts speed."
      ]
    },
    zee5: {
      id: "zee5",
      name: "ZEE5",
      shortName: "ZEE5",
      hostPatterns: ["zee5.com"],
      capabilities: {
        supportsSkipClick: true,
        supportsMuteFallback: true,
        supportsSpeedUp: true,
        supportsLiveDetection: true,
        drmProtected: true,
        ssaiPossible: true,
        supportedMechanisms: [
          "IMA/VAST Skip Ad click",
          "VOD ad speed-up (with DRM step-down & cooldown recovery)",
          "Countdown & split-HUD detection",
          "Live TV guard (1.0x)",
          "Audio mute fallback"
        ]
      },
      limitations: [
        "Live TV / channel streams stay strictly at 1.0x with mute fallback.",
        "VOD ads attempt playbackRate acceleration (up to 16x/30x) and step down or fall back to mute if DRM restricts speed."
      ]
    },
    hulu: {
      id: "hulu",
      name: "Hulu",
      shortName: "Hulu",
      hostPatterns: ["hulu.com"],
      capabilities: {
        supportsSkipClick: true,
        supportsMuteFallback: true,
        supportsSpeedUp: true,
        supportsLiveDetection: true,
        drmProtected: true,
        ssaiPossible: true,
        supportedMechanisms: [
          "AdUnit countdown & pod detection",
          "VOD ad speed-up (with DRM step-down & cooldown recovery)",
          "Native Skip click when exposed",
          "Live TV guard (1.0x)",
          "Audio mute fallback"
        ]
      },
      limitations: [
        "Live TV streams stay strictly at 1.0x with mute fallback.",
        "VOD commercial pods attempt permitted playbackRate acceleration and step down or mute if Widevine enforces 1.0x."
      ]
    },
    disneyplus: {
      id: "disneyplus",
      name: "Disney+",
      shortName: "Disney+",
      hostPatterns: ["disneyplus.com"],
      capabilities: {
        supportsSkipClick: true,
        supportsMuteFallback: true,
        supportsSpeedUp: false,
        supportsLiveDetection: true,
        drmProtected: true,
        ssaiPossible: true,
        supportedMechanisms: ["Shadow-DOM player UI detection", "Native Skip Ad click if exposed", "Audio mute fallback"]
      },
      limitations: [
        "Disney+ ad-tier breaks are DRM-protected and rarely expose skip buttons; mute fallback is applied during active ad indicators."
      ]
    },
    generic: {
      id: "generic",
      name: "Generic Video Player",
      shortName: "Generic",
      hostPatterns: [],
      capabilities: {
        supportsSkipClick: true,
        supportsMuteFallback: true,
        supportsSpeedUp: true,
        supportsLiveDetection: true,
        drmProtected: false,
        ssaiPossible: true,
        supportedMechanisms: [
          "Google IMA / Video.js / JW Player / VAST UI detection",
          "Native Skip Ad click",
          "Non-DRM ad speed-up (up to 16x/30x)",
          "Audio mute fallback"
        ]
      },
      limitations: [
        "Only acts on websites using recognizable ad framework UI or explicit Skip Ad controls.",
        "Custom obfuscated players without standard ad markers are left untouched to avoid false positives."
      ]
    }
  };
  var MESSAGE_TYPES = {
    GET_TAB_STATUS: "STREAMSHIELD_GET_TAB_STATUS",
    REPORT_STATUS: "STREAMSHIELD_REPORT_STATUS",
    REPORT_AD_EVENT: "STREAMSHIELD_REPORT_AD_EVENT",
    GET_SETTINGS: "STREAMSHIELD_GET_SETTINGS",
    UPDATE_SETTINGS: "STREAMSHIELD_UPDATE_SETTINGS",
    GET_STATS: "STREAMSHIELD_GET_STATS",
    RESET_STATS: "STREAMSHIELD_RESET_STATS",
    REGISTER_CUSTOM_ORIGIN: "STREAMSHIELD_REGISTER_CUSTOM_ORIGIN",
    UNREGISTER_CUSTOM_ORIGIN: "STREAMSHIELD_UNREGISTER_CUSTOM_ORIGIN",
    GET_CUSTOM_ORIGINS: "STREAMSHIELD_GET_CUSTOM_ORIGINS",
    GET_DEBUG_LOGS: "STREAMSHIELD_GET_DEBUG_LOGS",
    CLEAR_DEBUG_LOGS: "STREAMSHIELD_CLEAR_DEBUG_LOGS",
    PING_CONTENT: "STREAMSHIELD_PING_CONTENT",
    FORCE_RESCAN: "STREAMSHIELD_FORCE_RESCAN"
  };
  var STORAGE_KEYS = {
    SETTINGS: "streamshield_settings_v1",
    STATS: "streamshield_stats_v1",
    CUSTOM_ORIGINS: "streamshield_custom_origins_v1"
  };
  function createDefaultPlatformConfig() {
    const out = {};
    Object.keys(PLATFORMS).forEach((id) => {
      out[id] = {
        enabled: true,
        autoHandle: true,
        autoSkip: true,
        muteFallback: true,
        speedUpFallback: PLATFORMS[id].capabilities.supportsSpeedUp
      };
    });
    return out;
  }
  function createDefaultSettings() {
    return {
      settingsVersion: 7,
      enabled: true,
      autoHandle: true,
      autoSkip: true,
      muteFallback: true,
      speedUpFallback: true,
      // Accelerates non-live ad segments up to Chromium's 16x maximum playbackRate
      speedUpRate: 16,
      showOverlay: true,
      notificationsEnabled: false,
      respectLiveStreams: true,
      skipDelayMs: 50,
      debugLogging: false,
      platforms: createDefaultPlatformConfig()
    };
  }

  // src/shared/storage.ts
  function onStorageChange(key, callback) {
    if (typeof chrome === "undefined" || !chrome?.storage?.onChanged) {
      return () => {
      };
    }
    const listener = (changes, areaName) => {
      if (areaName !== "local") return;
      if (changes && Object.prototype.hasOwnProperty.call(changes, key)) {
        callback(changes[key].newValue, changes[key].oldValue);
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => {
      try {
        chrome.storage.onChanged.removeListener(listener);
      } catch {
      }
    };
  }

  // src/settings/settings.ts
  function byId(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing settings element #${id}`);
    return el;
  }
  var els = {
    masterEnabled: byId("masterEnabled"),
    autoHandle: byId("autoHandle"),
    autoSkip: byId("autoSkip"),
    skipDelayMs: byId("skipDelayMs"),
    muteFallback: byId("muteFallback"),
    speedUpFallback: byId("speedUpFallback"),
    speedUpRate: byId("speedUpRate"),
    showOverlay: byId("showOverlay"),
    respectLiveStreams: byId("respectLiveStreams"),
    notificationsEnabled: byId("notificationsEnabled"),
    debugLogging: byId("debugLogging"),
    platformGrid: byId("platformGrid"),
    customOriginForm: byId("customOriginForm"),
    customOriginInput: byId("customOriginInput"),
    customOriginList: byId("customOriginList"),
    statsTableBody: byId("statsTableBody"),
    resetStatsBtn: byId("resetStatsBtn"),
    debugPanel: byId("debugPanel"),
    debugBox: byId("debugBox"),
    refreshDebugBtn: byId("refreshDebugBtn"),
    clearDebugBtn: byId("clearDebugBtn"),
    toast: byId("toast")
  };
  var currentSettings = createDefaultSettings();
  var toastTimer = null;
  function showToast(msg = "Saved") {
    els.toast.textContent = msg;
    els.toast.classList.add("visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("visible"), 1800);
  }
  function sendBg(msg) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (res) => {
          if (chrome.runtime.lastError) {
            resolve(null);
            return;
          }
          resolve(res || null);
        });
      } catch {
        resolve(null);
      }
    });
  }
  async function savePatch(patch, toastMsg = "Settings saved") {
    const res = await sendBg({
      type: MESSAGE_TYPES.UPDATE_SETTINGS,
      patch
    });
    if (res?.settings) {
      currentSettings = res.settings;
      renderSettings(currentSettings);
      showToast(toastMsg);
    }
  }
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function renderSettings(settings) {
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
    els.debugPanel.classList.toggle("hidden", !settings.debugLogging);
    if (settings.debugLogging) {
      void refreshDebugLogs();
    }
    renderPlatforms(settings);
  }
  function renderPlatforms(settings) {
    els.platformGrid.innerHTML = "";
    for (const meta of Object.values(PLATFORMS)) {
      const pCfg = settings.platforms[meta.id];
      const card = document.createElement("div");
      card.className = `platform-card${pCfg.enabled ? "" : " is-disabled"}`;
      const capsHtml = [
        meta.capabilities.supportsSkipClick ? '<span class="cap-chip accent">Skip Control</span>' : "",
        meta.capabilities.supportsMuteFallback ? '<span class="cap-chip">Mute Fallback</span>' : "",
        meta.capabilities.supportsSpeedUp ? '<span class="cap-chip accent">Speed-Up</span>' : "",
        meta.capabilities.drmProtected ? '<span class="cap-chip">DRM-Safe</span>' : "",
        meta.capabilities.ssaiPossible ? '<span class="cap-chip">SSAI-Aware</span>' : ""
      ].filter(Boolean).join("");
      const limsHtml = meta.limitations.map((l) => `<li>${escapeHtml(l)}</li>`).join("");
      card.innerHTML = `
      <div class="platform-card-top">
        <span class="platform-name">${escapeHtml(meta.name)}</span>
        <label class="switch" title="Enable on ${escapeHtml(meta.name)}">
          <input type="checkbox" data-role="enabled" ${pCfg.enabled ? "checked" : ""} />
          <span class="switch-track"></span>
        </label>
      </div>
      <div class="platform-caps">${capsHtml}</div>
      <ul class="platform-limitations">${limsHtml}</ul>
      <div class="platform-subcontrols">
        <div class="subcontrol-row">
          <span>Auto-Skip</span>
          <label class="switch">
            <input type="checkbox" data-role="autoSkip" ${pCfg.autoSkip ? "checked" : ""} ${pCfg.enabled ? "" : "disabled"} />
            <span class="switch-track"></span>
          </label>
        </div>
        <div class="subcontrol-row">
          <span>Mute Fallback</span>
          <label class="switch">
            <input type="checkbox" data-role="muteFallback" ${pCfg.muteFallback ? "checked" : ""} ${pCfg.enabled ? "" : "disabled"} />
            <span class="switch-track"></span>
          </label>
        </div>
        ${meta.capabilities.supportsSpeedUp ? `<div class="subcontrol-row">
                <span>Safe Speed-Up</span>
                <label class="switch">
                  <input type="checkbox" data-role="speedUpFallback" ${pCfg.speedUpFallback ? "checked" : ""} ${pCfg.enabled ? "" : "disabled"} />
                  <span class="switch-track"></span>
                </label>
              </div>` : ""}
      </div>
    `;
      card.querySelectorAll("input[data-role]").forEach((input) => {
        input.addEventListener("change", () => {
          const role = input.dataset.role;
          void savePatch(
            { platforms: { [meta.id]: { [role]: input.checked } } },
            `${meta.shortName} updated`
          );
        });
      });
      els.platformGrid.appendChild(card);
    }
  }
  function renderCustomOrigins(origins) {
    els.customOriginList.innerHTML = "";
    if (!origins.length) {
      els.customOriginList.innerHTML = '<div class="origin-empty">No additional generic streaming websites added yet.</div>';
      return;
    }
    for (const pattern of origins) {
      const row = document.createElement("div");
      row.className = "origin-item";
      row.innerHTML = `
      <span>${escapeHtml(pattern)}</span>
      <button type="button" class="btn btn-danger-ghost">Remove</button>
    `;
      row.querySelector("button")?.addEventListener("click", async () => {
        const res = await sendBg({
          type: MESSAGE_TYPES.UNREGISTER_CUSTOM_ORIGIN,
          origin: pattern
        });
        if (res?.ok && res.origins) {
          renderCustomOrigins(res.origins);
          showToast("Website removed");
        }
      });
      els.customOriginList.appendChild(row);
    }
  }
  function formatSeconds(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return `~${s}s (est.)`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem ? `~${m}m ${rem}s (est.)` : `~${m}m (est.)`;
  }
  function renderStats(stats) {
    els.statsTableBody.innerHTML = "";
    const byPlatform = stats?.byPlatform || {};
    const keys = Object.keys(byPlatform);
    if (keys.length === 0) {
      els.statsTableBody.innerHTML = '<tr><td colspan="6" style="color:var(--text-muted);text-align:center;padding:18px;">No ad events recorded yet.</td></tr>';
      return;
    }
    for (const id of keys) {
      const row = byPlatform[id];
      if (!row) continue;
      const meta = PLATFORMS[id];
      const tr = document.createElement("tr");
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
  async function refreshDebugLogs() {
    const res = await sendBg({ type: MESSAGE_TYPES.GET_DEBUG_LOGS });
    const logs = res?.logs || [];
    if (logs.length === 0) {
      els.debugBox.textContent = "No diagnostic logs captured yet.";
      return;
    }
    els.debugBox.textContent = logs.map((entry) => `[${new Date(entry.ts).toISOString()}] [${entry.level.toUpperCase()}] [${entry.scope}] ${entry.message}`).join("\n");
  }
  function normalizeOriginForRequest(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      const url = trimmed.includes("://") ? new URL(trimmed) : new URL(`https://${trimmed}`);
      if (url.protocol !== "https:" && url.protocol !== "http:") return null;
      return `${url.protocol}//${url.hostname}/*`;
    } catch {
      return null;
    }
  }
  function bindEvents() {
    els.masterEnabled.addEventListener("change", () => void savePatch({ enabled: els.masterEnabled.checked }));
    els.autoHandle.addEventListener("change", () => void savePatch({ autoHandle: els.autoHandle.checked }));
    els.autoSkip.addEventListener("change", () => void savePatch({ autoSkip: els.autoSkip.checked }));
    els.skipDelayMs.addEventListener("change", () => void savePatch({ skipDelayMs: Number(els.skipDelayMs.value) }));
    els.muteFallback.addEventListener("change", () => void savePatch({ muteFallback: els.muteFallback.checked }));
    els.speedUpFallback.addEventListener("change", () => void savePatch({ speedUpFallback: els.speedUpFallback.checked }));
    els.speedUpRate.addEventListener("change", () => void savePatch({ speedUpRate: Number(els.speedUpRate.value) }));
    els.showOverlay.addEventListener("change", () => void savePatch({ showOverlay: els.showOverlay.checked }));
    els.respectLiveStreams.addEventListener("change", () => void savePatch({ respectLiveStreams: els.respectLiveStreams.checked }));
    els.debugLogging.addEventListener("change", () => void savePatch({ debugLogging: els.debugLogging.checked }));
    els.notificationsEnabled.addEventListener("change", async () => {
      if (els.notificationsEnabled.checked && chrome.permissions) {
        const granted = await chrome.permissions.request({ permissions: ["notifications"] }).catch(() => false);
        if (!granted) {
          els.notificationsEnabled.checked = false;
          showToast("Notification permission denied");
          return;
        }
      }
      void savePatch({ notificationsEnabled: els.notificationsEnabled.checked });
    });
    els.customOriginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pattern = normalizeOriginForRequest(els.customOriginInput.value);
      if (!pattern) {
        showToast("Enter a valid domain (e.g. tubitv.com)");
        return;
      }
      try {
        const granted = await chrome.permissions.request({ origins: [pattern] });
        if (!granted) {
          showToast("Site permission was not granted");
          return;
        }
        const res = await sendBg({
          type: MESSAGE_TYPES.REGISTER_CUSTOM_ORIGIN,
          origin: els.customOriginInput.value.trim()
        });
        if (res?.ok && res.origins) {
          els.customOriginInput.value = "";
          renderCustomOrigins(res.origins);
          showToast(`Enabled on ${pattern}`);
        }
      } catch {
        showToast("Unable to request permission");
      }
    });
    els.resetStatsBtn.addEventListener("click", async () => {
      const res = await sendBg({ type: MESSAGE_TYPES.RESET_STATS });
      if (res?.stats) {
        renderStats(res.stats);
        showToast("Statistics reset");
      }
    });
    els.refreshDebugBtn.addEventListener("click", () => void refreshDebugLogs());
    els.clearDebugBtn.addEventListener("click", async () => {
      await sendBg({ type: MESSAGE_TYPES.CLEAR_DEBUG_LOGS });
      els.debugBox.textContent = "Diagnostic logs cleared.";
    });
  }
  async function init() {
    bindEvents();
    const [settingsRes, statsRes, originsRes] = await Promise.all([
      sendBg({ type: MESSAGE_TYPES.GET_SETTINGS }),
      sendBg({ type: MESSAGE_TYPES.GET_STATS }),
      sendBg({ type: MESSAGE_TYPES.GET_CUSTOM_ORIGINS })
    ]);
    if (settingsRes?.settings) {
      currentSettings = settingsRes.settings;
      renderSettings(currentSettings);
    }
    if (statsRes?.stats) renderStats(statsRes.stats);
    if (originsRes?.origins) renderCustomOrigins(originsRes.origins);
    onStorageChange(STORAGE_KEYS.STATS, (next) => renderStats(next));
    onStorageChange(STORAGE_KEYS.SETTINGS, (next) => {
      if (next) {
        currentSettings = next;
        renderSettings(next);
      }
    });
  }
  void init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vLi4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCAiLi4vLi4vLi4vc3JjL3NoYXJlZC9zdG9yYWdlLnRzIiwgIi4uLy4uLy4uL3NyYy9zZXR0aW5ncy9zZXR0aW5ncy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFNoYXJlZCBDb25zdGFudHMsIEVudW1zLCBQbGF0Zm9ybSBDYXBhYmlsaXRpZXMgJiBEb2N1bWVudGVkIExpbWl0YXRpb25zXG4gKi9cbmltcG9ydCB0eXBlIHtcbiAgQWRBY3Rpb24sXG4gIEFkVHlwZSxcbiAgRW5naW5lU3RhdGUsXG4gIFBsYXRmb3JtRGVmaW5pdGlvbixcbiAgUGxhdGZvcm1JZCxcbiAgUGxhdGZvcm1Vc2VyQ29uZmlnLFxuICBTdHJlYW1TaGllbGRTZXR0aW5ncyxcbiAgU3RyZWFtU2hpZWxkU3RhdHNcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBFWFRFTlNJT05fVkVSU0lPTiA9ICcxLjAuMCc7XG5cbmV4cG9ydCBjb25zdCBTVEFURVMgPSB7XG4gIElETEU6ICdJRExFJyxcbiAgUExBVEZPUk1fREVURUNURUQ6ICdQTEFURk9STV9ERVRFQ1RFRCcsXG4gIFBMQVlFUl9JTklUSUFMSVpJTkc6ICdQTEFZRVJfSU5JVElBTElaSU5HJyxcbiAgUExBWUVSX1JFQURZOiAnUExBWUVSX1JFQURZJyxcbiAgQ09OVEVOVF9QTEFZSU5HOiAnQ09OVEVOVF9QTEFZSU5HJyxcbiAgQURfREVURUNURUQ6ICdBRF9ERVRFQ1RFRCcsXG4gIEFEX1dBSVRJTkdfRk9SX1NLSVA6ICdBRF9XQUlUSU5HX0ZPUl9TS0lQJyxcbiAgQURfU0tJUF9BVkFJTEFCTEU6ICdBRF9TS0lQX0FWQUlMQUJMRScsXG4gIEFEX0hBTkRMSU5HOiAnQURfSEFORExJTkcnLFxuICBBRF9IQU5ETEVEOiAnQURfSEFORExFRCcsXG4gIEFEX0NPTVBMRVRFRDogJ0FEX0NPTVBMRVRFRCcsXG4gIENPTlRFTlRfUkVTVU1FRDogJ0NPTlRFTlRfUkVTVU1FRCcsXG4gIFVOU1VQUE9SVEVEOiAnVU5TVVBQT1JURUQnLFxuICBFUlJPUjogJ0VSUk9SJ1xufSBhcyBjb25zdCBzYXRpc2ZpZXMgUmVjb3JkPEVuZ2luZVN0YXRlLCBFbmdpbmVTdGF0ZT47XG5cbmV4cG9ydCBjb25zdCBBRF9BQ1RJVkVfU1RBVEVTOiBSZWFkb25seVNldDxFbmdpbmVTdGF0ZT4gPSBuZXcgU2V0PEVuZ2luZVN0YXRlPihbXG4gIFNUQVRFUy5BRF9ERVRFQ1RFRCxcbiAgU1RBVEVTLkFEX1dBSVRJTkdfRk9SX1NLSVAsXG4gIFNUQVRFUy5BRF9TS0lQX0FWQUlMQUJMRSxcbiAgU1RBVEVTLkFEX0hBTkRMSU5HLFxuICBTVEFURVMuQURfSEFORExFRCxcbiAgU1RBVEVTLkFEX0NPTVBMRVRFRCxcbiAgU1RBVEVTLlVOU1VQUE9SVEVEXG5dKTtcblxuZXhwb3J0IGNvbnN0IEFDVElPTlMgPSB7XG4gIE5PTkU6ICdOT05FJyxcbiAgV0FJVElOR19GT1JfU0tJUDogJ1dBSVRJTkdfRk9SX1NLSVAnLFxuICBDTElDS0lOR19TS0lQOiAnQ0xJQ0tJTkdfU0tJUCcsXG4gIFNLSVBfVkVSSUZJRUQ6ICdTS0lQX1ZFUklGSUVEJyxcbiAgRkFTVF9GT1JXQVJERUQ6ICdGQVNUX0ZPUldBUkRFRCcsXG4gIE1VVEVEOiAnTVVURUQnLFxuICBTS0lQX0FORF9NVVRFOiAnU0tJUF9BTkRfTVVURScsXG4gIFVOSEFORExFRDogJ1VOSEFORExFRCcsXG4gIFVOU1VQUE9SVEVEOiAnVU5TVVBQT1JURUQnLFxuICBSRVNUT1JFRDogJ1JFU1RPUkVEJ1xufSBhcyBjb25zdCBzYXRpc2ZpZXMgUmVjb3JkPEFkQWN0aW9uLCBBZEFjdGlvbj47XG5cbmV4cG9ydCBjb25zdCBBRF9UWVBFUyA9IHtcbiAgVU5LTk9XTjogJ1VOS05PV04nLFxuICBQUkVfUk9MTDogJ1BSRV9ST0xMJyxcbiAgTUlEX1JPTEw6ICdNSURfUk9MTCcsXG4gIFBPU1RfUk9MTDogJ1BPU1RfUk9MTCcsXG4gIFNLSVBQQUJMRTogJ1NLSVBQQUJMRScsXG4gIE5PTl9TS0lQUEFCTEU6ICdOT05fU0tJUFBBQkxFJyxcbiAgTElWRV9CUkVBSzogJ0xJVkVfQlJFQUsnLFxuICBCVU1QRVI6ICdCVU1QRVInLFxuICBTU0FJOiAnU1NBSSdcbn0gYXMgY29uc3Qgc2F0aXNmaWVzIFJlY29yZDxBZFR5cGUsIEFkVHlwZT47XG5cbmV4cG9ydCBjb25zdCBQTEFURk9STVM6IFJlYWRvbmx5PFJlY29yZDxQbGF0Zm9ybUlkLCBQbGF0Zm9ybURlZmluaXRpb24+PiA9IHtcbiAgeW91dHViZToge1xuICAgIGlkOiAneW91dHViZScsXG4gICAgbmFtZTogJ1lvdVR1YmUnLFxuICAgIHNob3J0TmFtZTogJ1lvdVR1YmUnLFxuICAgIGhvc3RQYXR0ZXJuczogWyd5b3V0dWJlLmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogZmFsc2UsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbJ05hdGl2ZSBTa2lwIGJ1dHRvbiBjbGljaycsICdQZXJtaXR0ZWQgcGxheWJhY2sgc3BlZWQtdXAnLCAnQXVkaW8gbXV0ZSBmYWxsYmFjaycsICdPdmVybGF5IGJhbm5lciBkaXNtaXNzYWwnXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdTZXJ2ZXItc2lkZSBzdGl0Y2hlZCAoU1NBSSkgYWRzIHdpdGhvdXQgcGxheWVyIHNraXAgY29udHJvbHMgb3IgRE9NIGFkIG1hcmtlcnMgY2Fubm90IGJlIHNraXBwZWQgY2xpZW50LXNpZGUuJyxcbiAgICAgICdOb24tc2tpcHBhYmxlIGJ1bXBlci9taWQtcm9sbCBhZHMgd2l0aG91dCBza2lwIGNvbnRyb2xzIHJlbHkgb24gc3BlZWQtdXAgKGlmIGVuYWJsZWQpIG9yIG11dGUgZmFsbGJhY2suJ1xuICAgIF1cbiAgfSxcbiAgcHJpbWV2aWRlbzoge1xuICAgIGlkOiAncHJpbWV2aWRlbycsXG4gICAgbmFtZTogJ0FtYXpvbiBQcmltZSBWaWRlbycsXG4gICAgc2hvcnROYW1lOiAnUHJpbWUgVmlkZW8nLFxuICAgIGhvc3RQYXR0ZXJuczogWydwcmltZXZpZGVvLmNvbScsICdhbWF6b24uY29tJywgJ2FtYXpvbi5pbicsICdhbWF6b24uY28udWsnLCAnYW1hem9uLmRlJywgJ2FtYXpvbi5jYScsICdhbWF6b24uY28uanAnXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbXG4gICAgICAgICdOYXRpdmUgU2tpcCBBZCAvIFNraXAgUHJvbW8gY2xpY2snLFxuICAgICAgICAnVk9EIGFkIHNwZWVkLXVwICh3aXRoIERSTSBzdGVwLWRvd24gZmFsbGJhY2spJyxcbiAgICAgICAgJ0NvdW50ZG93biAmIEhVRCBtYXJrZXIgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXG4gICAgICBdXG4gICAgfSxcbiAgICBsaW1pdGF0aW9uczogW1xuICAgICAgJ0xpdmUgUHJpbWUgY2hhbm5lbHMgLyBzcG9ydHMgcmVtYWluIHN0cmljdGx5IGF0IDEuMHggd2l0aCBtdXRlIGZhbGxiYWNrIG9ubHkuJyxcbiAgICAgICdEUk0tcHJvdGVjdGVkIG1hbmRhdG9yeSBhZCBicmVha3MgYXR0ZW1wdCBwZXJtaXR0ZWQgc3BlZWQtdXAgYW5kIGF1dG9tYXRpY2FsbHkgc3RlcCBkb3duIG9yIG11dGUgaWYgV2lkZXZpbmUgY2xhbXBzIHBsYXliYWNrUmF0ZS4nLFxuICAgICAgJ1NraXAgSW50cm8gLyBTa2lwIFJlY2FwIC8gTmV4dCBVcCBidXR0b25zIGFyZSBzdHJpY3RseSBleGNsdWRlZCBzbyBtYWluIGVwaXNvZGUgbmF2aWdhdGlvbiBpcyBuZXZlciBhbHRlcmVkLidcbiAgICBdXG4gIH0sXG4gIGppb2hvdHN0YXI6IHtcbiAgICBpZDogJ2ppb2hvdHN0YXInLFxuICAgIG5hbWU6ICdKaW9Ib3RzdGFyJyxcbiAgICBzaG9ydE5hbWU6ICdKaW9Ib3RzdGFyJyxcbiAgICBob3N0UGF0dGVybnM6IFsnaG90c3Rhci5jb20nLCAnamlvaG90c3Rhci5jb20nLCAnamlvY2luZW1hLmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0NsaWVudC1zaWRlIFNraXAgQWQgYnV0dG9uIGNsaWNrJyxcbiAgICAgICAgJ1ZPRCBhZCBzcGVlZC11cCAodXAgdG8gQ2hyb21lIDE2eCBsaW1pdCwgYXV0by1zdGVwcyBkb3duIGlmIERSTSBjbGFtcHMpJyxcbiAgICAgICAgJ0xpdmUgdnMgVk9EIGRpZmZlcmVudGlhdGlvbicsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIHNwb3J0cyAoZS5nLiwgY3JpY2tldCkgdXNlIFNlcnZlci1TaWRlIEFkIEluc2VydGlvbiAoU1NBSSkgYW5kIHJlbWFpbiBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjayBvbmx5LicsXG4gICAgICAnVk9EIGFkcyBhdHRlbXB0IHBsYXliYWNrUmF0ZSBhY2NlbGVyYXRpb24gdXAgdG8gQ2hyb21lIG1heCAoMTZ4KSBhbmQgYXV0b21hdGljYWxseSBzdGVwIGRvd24gb3IgZmFsbCBiYWNrIHRvIG11dGUgaWYgV2lkZXZpbmUgRFJNIHJlc3RyaWN0cyBzcGVlZCBjaGFuZ2VzLicsXG4gICAgICAnV2hlbiBIb3RzdGFyIFZPRCBicmVha3MgZXhwb3NlIG5vIFNraXAgQWQgYnV0dG9uLCBTdHJlYW1TaGllbGQgc3BlZWRzIHVwICh3aGVuIHBlcm1pdHRlZCkgYW5kIG11dGVzIHJhdGhlciB0aGFuIGJsb2NraW5nIERSTSBzdHJlYW1zLidcbiAgICBdXG4gIH0sXG4gIG5ldGZsaXg6IHtcbiAgICBpZDogJ25ldGZsaXgnLFxuICAgIG5hbWU6ICdOZXRmbGl4JyxcbiAgICBzaG9ydE5hbWU6ICdOZXRmbGl4JyxcbiAgICBob3N0UGF0dGVybnM6IFsnbmV0ZmxpeC5jb20nXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IGZhbHNlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiBmYWxzZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFsnQWNjZXNzaWJsZSBhZC10aWVyIGJhZGdlIGRldGVjdGlvbicsICdOYXRpdmUgU2tpcCBBZCBjbGljayBpZiBleHBvc2VkJywgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdOZXRmbGl4IGFkLXN1cHBvcnRlZCB0aWVyIHVzZXMgRFJNLWVuZm9yY2VkIGNvbW1lcmNpYWwgYnJlYWtzIHRoYXQgZ2VuZXJhbGx5IGRvIG5vdCBleHBvc2UgYSBTa2lwIEFkIGJ1dHRvbi4nLFxuICAgICAgJ0RSTSBwcmV2ZW50cyBzZWVraW5nIG9yIHBsYXliYWNrLXJhdGUgY2hhbmdlczsgbm9uLXNraXBwYWJsZSBicmVha3MgY2FuIG9ubHkgYmUgbXV0ZWQgYW5kIHRyYWNrZWQuJ1xuICAgIF1cbiAgfSxcbiAgc29ueWxpdjoge1xuICAgIGlkOiAnc29ueWxpdicsXG4gICAgbmFtZTogJ1NvbnkgTElWJyxcbiAgICBzaG9ydE5hbWU6ICdTb255IExJVicsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ3NvbnlsaXYuY29tJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiB0cnVlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiB0cnVlLFxuICAgICAgZHJtUHJvdGVjdGVkOiB0cnVlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogW1xuICAgICAgICAnSU1BL1ZBU1QgU2tpcCBBZCBjbGljaycsXG4gICAgICAgICdWT0QgYWQgc3BlZWQtdXAgKHdpdGggRFJNIHN0ZXAtZG93biAmIGNvb2xkb3duIHJlY292ZXJ5KScsXG4gICAgICAgICdDb3VudGRvd24gJiBzcGxpdC1IVUQgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ0xpdmUgc3BvcnRzIGd1YXJkICgxLjB4KScsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIHNwb3J0cyBTU0FJIHN0cmVhbXMgKGUuZy4gY3JpY2tldC9saXZlIGNoYW5uZWxzKSBzdGF5IHN0cmljdGx5IGF0IDEuMHggd2l0aCBtdXRlIGZhbGxiYWNrLicsXG4gICAgICAnVk9EIGFkcyBhdHRlbXB0IHBsYXliYWNrUmF0ZSBhY2NlbGVyYXRpb24gKHVwIHRvIDE2eC8zMHgpIGFuZCBzdGVwIGRvd24gb3IgZmFsbCBiYWNrIHRvIG11dGUgaWYgRFJNIHJlc3RyaWN0cyBzcGVlZC4nXG4gICAgXVxuICB9LFxuICB6ZWU1OiB7XG4gICAgaWQ6ICd6ZWU1JyxcbiAgICBuYW1lOiAnWkVFNScsXG4gICAgc2hvcnROYW1lOiAnWkVFNScsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ3plZTUuY29tJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiB0cnVlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiB0cnVlLFxuICAgICAgZHJtUHJvdGVjdGVkOiB0cnVlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogW1xuICAgICAgICAnSU1BL1ZBU1QgU2tpcCBBZCBjbGljaycsXG4gICAgICAgICdWT0QgYWQgc3BlZWQtdXAgKHdpdGggRFJNIHN0ZXAtZG93biAmIGNvb2xkb3duIHJlY292ZXJ5KScsXG4gICAgICAgICdDb3VudGRvd24gJiBzcGxpdC1IVUQgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ0xpdmUgVFYgZ3VhcmQgKDEuMHgpJyxcbiAgICAgICAgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXG4gICAgICBdXG4gICAgfSxcbiAgICBsaW1pdGF0aW9uczogW1xuICAgICAgJ0xpdmUgVFYgLyBjaGFubmVsIHN0cmVhbXMgc3RheSBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjay4nLFxuICAgICAgJ1ZPRCBhZHMgYXR0ZW1wdCBwbGF5YmFja1JhdGUgYWNjZWxlcmF0aW9uICh1cCB0byAxNngvMzB4KSBhbmQgc3RlcCBkb3duIG9yIGZhbGwgYmFjayB0byBtdXRlIGlmIERSTSByZXN0cmljdHMgc3BlZWQuJ1xuICAgIF1cbiAgfSxcbiAgaHVsdToge1xuICAgIGlkOiAnaHVsdScsXG4gICAgbmFtZTogJ0h1bHUnLFxuICAgIHNob3J0TmFtZTogJ0h1bHUnLFxuICAgIGhvc3RQYXR0ZXJuczogWydodWx1LmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0FkVW5pdCBjb3VudGRvd24gJiBwb2QgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ1ZPRCBhZCBzcGVlZC11cCAod2l0aCBEUk0gc3RlcC1kb3duICYgY29vbGRvd24gcmVjb3ZlcnkpJyxcbiAgICAgICAgJ05hdGl2ZSBTa2lwIGNsaWNrIHdoZW4gZXhwb3NlZCcsXG4gICAgICAgICdMaXZlIFRWIGd1YXJkICgxLjB4KScsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIFRWIHN0cmVhbXMgc3RheSBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjay4nLFxuICAgICAgJ1ZPRCBjb21tZXJjaWFsIHBvZHMgYXR0ZW1wdCBwZXJtaXR0ZWQgcGxheWJhY2tSYXRlIGFjY2VsZXJhdGlvbiBhbmQgc3RlcCBkb3duIG9yIG11dGUgaWYgV2lkZXZpbmUgZW5mb3JjZXMgMS4weC4nXG4gICAgXVxuICB9LFxuICBkaXNuZXlwbHVzOiB7XG4gICAgaWQ6ICdkaXNuZXlwbHVzJyxcbiAgICBuYW1lOiAnRGlzbmV5KycsXG4gICAgc2hvcnROYW1lOiAnRGlzbmV5KycsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ2Rpc25leXBsdXMuY29tJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiBmYWxzZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFsnU2hhZG93LURPTSBwbGF5ZXIgVUkgZGV0ZWN0aW9uJywgJ05hdGl2ZSBTa2lwIEFkIGNsaWNrIGlmIGV4cG9zZWQnLCAnQXVkaW8gbXV0ZSBmYWxsYmFjayddXG4gICAgfSxcbiAgICBsaW1pdGF0aW9uczogW1xuICAgICAgJ0Rpc25leSsgYWQtdGllciBicmVha3MgYXJlIERSTS1wcm90ZWN0ZWQgYW5kIHJhcmVseSBleHBvc2Ugc2tpcCBidXR0b25zOyBtdXRlIGZhbGxiYWNrIGlzIGFwcGxpZWQgZHVyaW5nIGFjdGl2ZSBhZCBpbmRpY2F0b3JzLidcbiAgICBdXG4gIH0sXG4gIGdlbmVyaWM6IHtcbiAgICBpZDogJ2dlbmVyaWMnLFxuICAgIG5hbWU6ICdHZW5lcmljIFZpZGVvIFBsYXllcicsXG4gICAgc2hvcnROYW1lOiAnR2VuZXJpYycsXG4gICAgaG9zdFBhdHRlcm5zOiBbXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IGZhbHNlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogW1xuICAgICAgICAnR29vZ2xlIElNQSAvIFZpZGVvLmpzIC8gSlcgUGxheWVyIC8gVkFTVCBVSSBkZXRlY3Rpb24nLFxuICAgICAgICAnTmF0aXZlIFNraXAgQWQgY2xpY2snLFxuICAgICAgICAnTm9uLURSTSBhZCBzcGVlZC11cCAodXAgdG8gMTZ4LzMweCknLFxuICAgICAgICAnQXVkaW8gbXV0ZSBmYWxsYmFjaydcbiAgICAgIF1cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnT25seSBhY3RzIG9uIHdlYnNpdGVzIHVzaW5nIHJlY29nbml6YWJsZSBhZCBmcmFtZXdvcmsgVUkgb3IgZXhwbGljaXQgU2tpcCBBZCBjb250cm9scy4nLFxuICAgICAgJ0N1c3RvbSBvYmZ1c2NhdGVkIHBsYXllcnMgd2l0aG91dCBzdGFuZGFyZCBhZCBtYXJrZXJzIGFyZSBsZWZ0IHVudG91Y2hlZCB0byBhdm9pZCBmYWxzZSBwb3NpdGl2ZXMuJ1xuICAgIF1cbiAgfVxufTtcblxuZXhwb3J0IGNvbnN0IE1FU1NBR0VfVFlQRVMgPSB7XG4gIEdFVF9UQUJfU1RBVFVTOiAnU1RSRUFNU0hJRUxEX0dFVF9UQUJfU1RBVFVTJyxcbiAgUkVQT1JUX1NUQVRVUzogJ1NUUkVBTVNISUVMRF9SRVBPUlRfU1RBVFVTJyxcbiAgUkVQT1JUX0FEX0VWRU5UOiAnU1RSRUFNU0hJRUxEX1JFUE9SVF9BRF9FVkVOVCcsXG4gIEdFVF9TRVRUSU5HUzogJ1NUUkVBTVNISUVMRF9HRVRfU0VUVElOR1MnLFxuICBVUERBVEVfU0VUVElOR1M6ICdTVFJFQU1TSElFTERfVVBEQVRFX1NFVFRJTkdTJyxcbiAgR0VUX1NUQVRTOiAnU1RSRUFNU0hJRUxEX0dFVF9TVEFUUycsXG4gIFJFU0VUX1NUQVRTOiAnU1RSRUFNU0hJRUxEX1JFU0VUX1NUQVRTJyxcbiAgUkVHSVNURVJfQ1VTVE9NX09SSUdJTjogJ1NUUkVBTVNISUVMRF9SRUdJU1RFUl9DVVNUT01fT1JJR0lOJyxcbiAgVU5SRUdJU1RFUl9DVVNUT01fT1JJR0lOOiAnU1RSRUFNU0hJRUxEX1VOUkVHSVNURVJfQ1VTVE9NX09SSUdJTicsXG4gIEdFVF9DVVNUT01fT1JJR0lOUzogJ1NUUkVBTVNISUVMRF9HRVRfQ1VTVE9NX09SSUdJTlMnLFxuICBHRVRfREVCVUdfTE9HUzogJ1NUUkVBTVNISUVMRF9HRVRfREVCVUdfTE9HUycsXG4gIENMRUFSX0RFQlVHX0xPR1M6ICdTVFJFQU1TSElFTERfQ0xFQVJfREVCVUdfTE9HUycsXG4gIFBJTkdfQ09OVEVOVDogJ1NUUkVBTVNISUVMRF9QSU5HX0NPTlRFTlQnLFxuICBGT1JDRV9SRVNDQU46ICdTVFJFQU1TSElFTERfRk9SQ0VfUkVTQ0FOJ1xufSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IFNUT1JBR0VfS0VZUyA9IHtcbiAgU0VUVElOR1M6ICdzdHJlYW1zaGllbGRfc2V0dGluZ3NfdjEnLFxuICBTVEFUUzogJ3N0cmVhbXNoaWVsZF9zdGF0c192MScsXG4gIENVU1RPTV9PUklHSU5TOiAnc3RyZWFtc2hpZWxkX2N1c3RvbV9vcmlnaW5zX3YxJ1xufSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IENPTlRFTlRfU0NSSVBUX1JFTF9QQVRIID0gJ2NvbnRlbnQvY29udGVudC1lbnRyeS5qcyc7XG5leHBvcnQgY29uc3QgQ09OVEVOVF9DU1NfUkVMX1BBVEggPSAnc3R5bGVzL292ZXJsYXkuY3NzJztcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZURlZmF1bHRQbGF0Zm9ybUNvbmZpZygpOiBSZWNvcmQ8UGxhdGZvcm1JZCwgUGxhdGZvcm1Vc2VyQ29uZmlnPiB7XG4gIGNvbnN0IG91dCA9IHt9IGFzIFJlY29yZDxQbGF0Zm9ybUlkLCBQbGF0Zm9ybVVzZXJDb25maWc+O1xuICAoT2JqZWN0LmtleXMoUExBVEZPUk1TKSBhcyBQbGF0Zm9ybUlkW10pLmZvckVhY2goKGlkKSA9PiB7XG4gICAgb3V0W2lkXSA9IHtcbiAgICAgIGVuYWJsZWQ6IHRydWUsXG4gICAgICBhdXRvSGFuZGxlOiB0cnVlLFxuICAgICAgYXV0b1NraXA6IHRydWUsXG4gICAgICBtdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzcGVlZFVwRmFsbGJhY2s6IFBMQVRGT1JNU1tpZF0uY2FwYWJpbGl0aWVzLnN1cHBvcnRzU3BlZWRVcFxuICAgIH07XG4gIH0pO1xuICByZXR1cm4gb3V0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlRGVmYXVsdFNldHRpbmdzKCk6IFN0cmVhbVNoaWVsZFNldHRpbmdzIHtcbiAgcmV0dXJuIHtcbiAgICBzZXR0aW5nc1ZlcnNpb246IDcsXG4gICAgZW5hYmxlZDogdHJ1ZSxcbiAgICBhdXRvSGFuZGxlOiB0cnVlLFxuICAgIGF1dG9Ta2lwOiB0cnVlLFxuICAgIG11dGVGYWxsYmFjazogdHJ1ZSxcbiAgICBzcGVlZFVwRmFsbGJhY2s6IHRydWUsIC8vIEFjY2VsZXJhdGVzIG5vbi1saXZlIGFkIHNlZ21lbnRzIHVwIHRvIENocm9taXVtJ3MgMTZ4IG1heGltdW0gcGxheWJhY2tSYXRlXG4gICAgc3BlZWRVcFJhdGU6IDE2LjAsXG4gICAgc2hvd092ZXJsYXk6IHRydWUsXG4gICAgbm90aWZpY2F0aW9uc0VuYWJsZWQ6IGZhbHNlLFxuICAgIHJlc3BlY3RMaXZlU3RyZWFtczogdHJ1ZSxcbiAgICBza2lwRGVsYXlNczogNTAsXG4gICAgZGVidWdMb2dnaW5nOiBmYWxzZSxcbiAgICBwbGF0Zm9ybXM6IGNyZWF0ZURlZmF1bHRQbGF0Zm9ybUNvbmZpZygpXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVEZWZhdWx0U3RhdHMoKTogU3RyZWFtU2hpZWxkU3RhdHMge1xuICByZXR1cm4ge1xuICAgIGFkc0RldGVjdGVkOiAwLFxuICAgIGFkc1NraXBwZWQ6IDAsXG4gICAgYWRzSGFuZGxlZE90aGVyOiAwLFxuICAgIGFkc05vdEhhbmRsZWQ6IDAsXG4gICAgYWRzTXV0ZWQ6IDAsXG4gICAgYWRzRmFzdEZvcndhcmRlZDogMCxcbiAgICBlc3RpbWF0ZWRUaW1lU2F2ZWRTZWNvbmRzOiAwLFxuICAgIGJ5UGxhdGZvcm06IHt9LFxuICAgIGxhc3RFdmVudDogbnVsbCxcbiAgICB1cGRhdGVkQXQ6IERhdGUubm93KClcbiAgfTtcbn1cbiIsICIvKipcbiAqIFN0cmVhbVNoaWVsZCBcdTIwMTQgQ2hyb21lIFN0b3JhZ2UgV3JhcHBlciB3aXRoIEluLU1lbW9yeSBUZXN0IEZhbGxiYWNrXG4gKi9cblxuY29uc3QgbWVtb3J5RmFsbGJhY2sgPSBuZXcgTWFwPHN0cmluZywgdW5rbm93bj4oKTtcblxuZnVuY3Rpb24gY2xvbmVTYWZlPFQ+KHZhbHVlOiBUKTogVCB7XG4gIGlmICh2YWx1ZSA9PT0gbnVsbCB8fCB0eXBlb2YgdmFsdWUgIT09ICdvYmplY3QnKSByZXR1cm4gdmFsdWU7XG4gIHRyeSB7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UoSlNPTi5zdHJpbmdpZnkodmFsdWUpKSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gdmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gaGFzQ2hyb21lTG9jYWxTdG9yYWdlKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gKFxuICAgIHR5cGVvZiBjaHJvbWUgIT09ICd1bmRlZmluZWQnICYmXG4gICAgQm9vbGVhbihjaHJvbWU/LnN0b3JhZ2U/LmxvY2FsKSAmJlxuICAgIHR5cGVvZiBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQgPT09ICdmdW5jdGlvbidcbiAgKTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHN0b3JhZ2VHZXQ8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBpZiAoIWhhc0Nocm9tZUxvY2FsU3RvcmFnZSgpKSB7XG4gICAgcmV0dXJuIG1lbW9yeUZhbGxiYWNrLmhhcyhrZXkpID8gY2xvbmVTYWZlKG1lbW9yeUZhbGxiYWNrLmdldChrZXkpIGFzIFQpIDogZGVmYXVsdFZhbHVlO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgIHRyeSB7XG4gICAgICBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQoW2tleV0sIChyZXN1bHQpID0+IHtcbiAgICAgICAgaWYgKGNocm9tZS5ydW50aW1lPy5sYXN0RXJyb3IpIHtcbiAgICAgICAgICByZXNvbHZlKGRlZmF1bHRWYWx1ZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChyZXN1bHQgJiYgT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eS5jYWxsKHJlc3VsdCwga2V5KSAmJiByZXN1bHRba2V5XSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgcmVzb2x2ZShyZXN1bHRba2V5XSBhcyBUKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXNvbHZlKGRlZmF1bHRWYWx1ZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmVzb2x2ZShkZWZhdWx0VmFsdWUpO1xuICAgIH1cbiAgfSk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzdG9yYWdlU2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICBpZiAoIWhhc0Nocm9tZUxvY2FsU3RvcmFnZSgpKSB7XG4gICAgbWVtb3J5RmFsbGJhY2suc2V0KGtleSwgY2xvbmVTYWZlKHZhbHVlKSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB7XG4gICAgdHJ5IHtcbiAgICAgIGNocm9tZS5zdG9yYWdlLmxvY2FsLnNldCh7IFtrZXldOiB2YWx1ZSB9LCAoKSA9PiB7XG4gICAgICAgIGlmIChjaHJvbWUucnVudGltZT8ubGFzdEVycm9yKSB7XG4gICAgICAgICAgcmVzb2x2ZShmYWxzZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHJlc29sdmUodHJ1ZSk7XG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJlc29sdmUoZmFsc2UpO1xuICAgIH1cbiAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBvblN0b3JhZ2VDaGFuZ2U8VD4oXG4gIGtleTogc3RyaW5nLFxuICBjYWxsYmFjazogKG5ld1ZhbHVlOiBUIHwgdW5kZWZpbmVkLCBvbGRWYWx1ZTogVCB8IHVuZGVmaW5lZCkgPT4gdm9pZFxuKTogKCkgPT4gdm9pZCB7XG4gIGlmICh0eXBlb2YgY2hyb21lID09PSAndW5kZWZpbmVkJyB8fCAhY2hyb21lPy5zdG9yYWdlPy5vbkNoYW5nZWQpIHtcbiAgICByZXR1cm4gKCkgPT4ge307XG4gIH1cbiAgY29uc3QgbGlzdGVuZXIgPSAoY2hhbmdlczogUmVjb3JkPHN0cmluZywgY2hyb21lLnN0b3JhZ2UuU3RvcmFnZUNoYW5nZT4sIGFyZWFOYW1lOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoYXJlYU5hbWUgIT09ICdsb2NhbCcpIHJldHVybjtcbiAgICBpZiAoY2hhbmdlcyAmJiBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwoY2hhbmdlcywga2V5KSkge1xuICAgICAgY2FsbGJhY2soY2hhbmdlc1trZXldLm5ld1ZhbHVlIGFzIFQgfCB1bmRlZmluZWQsIGNoYW5nZXNba2V5XS5vbGRWYWx1ZSBhcyBUIHwgdW5kZWZpbmVkKTtcbiAgICB9XG4gIH07XG4gIGNocm9tZS5zdG9yYWdlLm9uQ2hhbmdlZC5hZGRMaXN0ZW5lcihsaXN0ZW5lcik7XG4gIHJldHVybiAoKSA9PiB7XG4gICAgdHJ5IHtcbiAgICAgIGNocm9tZS5zdG9yYWdlLm9uQ2hhbmdlZC5yZW1vdmVMaXN0ZW5lcihsaXN0ZW5lcik7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBFeHRlbnNpb24gY29udGV4dCBtYXkgYmUgaW52YWxpZGF0ZWRcbiAgICB9XG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjbGVhck1lbW9yeVN0b3JhZ2UoKTogdm9pZCB7XG4gIG1lbW9yeUZhbGxiYWNrLmNsZWFyKCk7XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IEZ1bGwgU2V0dGluZ3MgJiBEaWFnbm9zdGljcyBDb250cm9sbGVyXG4gKi9cbmltcG9ydCB0eXBlIHsgU2V0dGluZ3NQYXRjaCB9IGZyb20gJy4uL2NvcmUvc2V0dGluZ3MtbWFuYWdlcic7XG5pbXBvcnQgeyBNRVNTQUdFX1RZUEVTLCBQTEFURk9STVMsIFNUT1JBR0VfS0VZUywgY3JlYXRlRGVmYXVsdFNldHRpbmdzIH0gZnJvbSAnLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgeyBvblN0b3JhZ2VDaGFuZ2UgfSBmcm9tICcuLi9zaGFyZWQvc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7IERlYnVnTG9nRW50cnksIFBsYXRmb3JtSWQsIFN0cmVhbVNoaWVsZFNldHRpbmdzLCBTdHJlYW1TaGllbGRTdGF0cyB9IGZyb20gJy4uL3NoYXJlZC90eXBlcyc7XG5cbmZ1bmN0aW9uIGJ5SWQ8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3Npbmcgc2V0dGluZ3MgZWxlbWVudCAjJHtpZH1gKTtcbiAgcmV0dXJuIGVsIGFzIFQ7XG59XG5cbmNvbnN0IGVscyA9IHtcbiAgbWFzdGVyRW5hYmxlZDogYnlJZDxIVE1MSW5wdXRFbGVtZW50PignbWFzdGVyRW5hYmxlZCcpLFxuICBhdXRvSGFuZGxlOiBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdhdXRvSGFuZGxlJyksXG4gIGF1dG9Ta2lwOiBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdhdXRvU2tpcCcpLFxuICBza2lwRGVsYXlNczogYnlJZDxIVE1MU2VsZWN0RWxlbWVudD4oJ3NraXBEZWxheU1zJyksXG4gIG11dGVGYWxsYmFjazogYnlJZDxIVE1MSW5wdXRFbGVtZW50PignbXV0ZUZhbGxiYWNrJyksXG4gIHNwZWVkVXBGYWxsYmFjazogYnlJZDxIVE1MSW5wdXRFbGVtZW50Pignc3BlZWRVcEZhbGxiYWNrJyksXG4gIHNwZWVkVXBSYXRlOiBieUlkPEhUTUxTZWxlY3RFbGVtZW50Pignc3BlZWRVcFJhdGUnKSxcbiAgc2hvd092ZXJsYXk6IGJ5SWQ8SFRNTElucHV0RWxlbWVudD4oJ3Nob3dPdmVybGF5JyksXG4gIHJlc3BlY3RMaXZlU3RyZWFtczogYnlJZDxIVE1MSW5wdXRFbGVtZW50PigncmVzcGVjdExpdmVTdHJlYW1zJyksXG4gIG5vdGlmaWNhdGlvbnNFbmFibGVkOiBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdub3RpZmljYXRpb25zRW5hYmxlZCcpLFxuICBkZWJ1Z0xvZ2dpbmc6IGJ5SWQ8SFRNTElucHV0RWxlbWVudD4oJ2RlYnVnTG9nZ2luZycpLFxuICBwbGF0Zm9ybUdyaWQ6IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdwbGF0Zm9ybUdyaWQnKSxcbiAgY3VzdG9tT3JpZ2luRm9ybTogYnlJZDxIVE1MRm9ybUVsZW1lbnQ+KCdjdXN0b21PcmlnaW5Gb3JtJyksXG4gIGN1c3RvbU9yaWdpbklucHV0OiBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdjdXN0b21PcmlnaW5JbnB1dCcpLFxuICBjdXN0b21PcmlnaW5MaXN0OiBieUlkPEhUTUxEaXZFbGVtZW50PignY3VzdG9tT3JpZ2luTGlzdCcpLFxuICBzdGF0c1RhYmxlQm9keTogYnlJZDxIVE1MVGFibGVTZWN0aW9uRWxlbWVudD4oJ3N0YXRzVGFibGVCb2R5JyksXG4gIHJlc2V0U3RhdHNCdG46IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdyZXNldFN0YXRzQnRuJyksXG4gIGRlYnVnUGFuZWw6IGJ5SWQ8SFRNTEVsZW1lbnQ+KCdkZWJ1Z1BhbmVsJyksXG4gIGRlYnVnQm94OiBieUlkPEhUTUxQcmVFbGVtZW50PignZGVidWdCb3gnKSxcbiAgcmVmcmVzaERlYnVnQnRuOiBieUlkPEhUTUxCdXR0b25FbGVtZW50PigncmVmcmVzaERlYnVnQnRuJyksXG4gIGNsZWFyRGVidWdCdG46IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdjbGVhckRlYnVnQnRuJyksXG4gIHRvYXN0OiBieUlkPEhUTUxEaXZFbGVtZW50PigndG9hc3QnKVxufTtcblxubGV0IGN1cnJlbnRTZXR0aW5nczogU3RyZWFtU2hpZWxkU2V0dGluZ3MgPSBjcmVhdGVEZWZhdWx0U2V0dGluZ3MoKTtcbmxldCB0b2FzdFRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRUaW1lb3V0PiB8IG51bGwgPSBudWxsO1xuXG5mdW5jdGlvbiBzaG93VG9hc3QobXNnID0gJ1NhdmVkJyk6IHZvaWQge1xuICBlbHMudG9hc3QudGV4dENvbnRlbnQgPSBtc2c7XG4gIGVscy50b2FzdC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gIGlmICh0b2FzdFRpbWVyKSBjbGVhclRpbWVvdXQodG9hc3RUaW1lcik7XG4gIHRvYXN0VGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IGVscy50b2FzdC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyksIDE4MDApO1xufVxuXG5mdW5jdGlvbiBzZW5kQmc8VCA9IFJlY29yZDxzdHJpbmcsIHVua25vd24+Pihtc2c6IFJlY29yZDxzdHJpbmcsIHVua25vd24+KTogUHJvbWlzZTxUIHwgbnVsbD4ge1xuICByZXR1cm4gbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHtcbiAgICB0cnkge1xuICAgICAgY2hyb21lLnJ1bnRpbWUuc2VuZE1lc3NhZ2UobXNnLCAocmVzKSA9PiB7XG4gICAgICAgIGlmIChjaHJvbWUucnVudGltZS5sYXN0RXJyb3IpIHtcbiAgICAgICAgICByZXNvbHZlKG51bGwpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICByZXNvbHZlKChyZXMgYXMgVCkgfHwgbnVsbCk7XG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJlc29sdmUobnVsbCk7XG4gICAgfVxuICB9KTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gc2F2ZVBhdGNoKHBhdGNoOiBTZXR0aW5nc1BhdGNoLCB0b2FzdE1zZyA9ICdTZXR0aW5ncyBzYXZlZCcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgcmVzID0gYXdhaXQgc2VuZEJnPHsgb2s6IGJvb2xlYW47IHNldHRpbmdzPzogU3RyZWFtU2hpZWxkU2V0dGluZ3MgfT4oe1xuICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuVVBEQVRFX1NFVFRJTkdTLFxuICAgIHBhdGNoXG4gIH0pO1xuICBpZiAocmVzPy5zZXR0aW5ncykge1xuICAgIGN1cnJlbnRTZXR0aW5ncyA9IHJlcy5zZXR0aW5ncztcbiAgICByZW5kZXJTZXR0aW5ncyhjdXJyZW50U2V0dGluZ3MpO1xuICAgIHNob3dUb2FzdCh0b2FzdE1zZyk7XG4gIH1cbn1cblxuZnVuY3Rpb24gZXNjYXBlSHRtbChzdHI6IHN0cmluZyk6IHN0cmluZyB7XG4gIHJldHVybiBzdHJcbiAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgIC5yZXBsYWNlKC88L2csICcmbHQ7JylcbiAgICAucmVwbGFjZSgvPi9nLCAnJmd0OycpXG4gICAgLnJlcGxhY2UoL1wiL2csICcmcXVvdDsnKTtcbn1cblxuZnVuY3Rpb24gcmVuZGVyU2V0dGluZ3Moc2V0dGluZ3M6IFN0cmVhbVNoaWVsZFNldHRpbmdzKTogdm9pZCB7XG4gIGVscy5tYXN0ZXJFbmFibGVkLmNoZWNrZWQgPSBzZXR0aW5ncy5lbmFibGVkO1xuICBlbHMuYXV0b0hhbmRsZS5jaGVja2VkID0gc2V0dGluZ3MuYXV0b0hhbmRsZTtcbiAgZWxzLmF1dG9Ta2lwLmNoZWNrZWQgPSBzZXR0aW5ncy5hdXRvU2tpcDtcbiAgZWxzLnNraXBEZWxheU1zLnZhbHVlID0gU3RyaW5nKHNldHRpbmdzLnNraXBEZWxheU1zKTtcbiAgZWxzLm11dGVGYWxsYmFjay5jaGVja2VkID0gc2V0dGluZ3MubXV0ZUZhbGxiYWNrO1xuICBlbHMuc3BlZWRVcEZhbGxiYWNrLmNoZWNrZWQgPSBzZXR0aW5ncy5zcGVlZFVwRmFsbGJhY2s7XG4gIGVscy5zcGVlZFVwUmF0ZS52YWx1ZSA9IFN0cmluZyhzZXR0aW5ncy5zcGVlZFVwUmF0ZSk7XG4gIGVscy5zaG93T3ZlcmxheS5jaGVja2VkID0gc2V0dGluZ3Muc2hvd092ZXJsYXk7XG4gIGVscy5yZXNwZWN0TGl2ZVN0cmVhbXMuY2hlY2tlZCA9IHNldHRpbmdzLnJlc3BlY3RMaXZlU3RyZWFtcztcbiAgZWxzLm5vdGlmaWNhdGlvbnNFbmFibGVkLmNoZWNrZWQgPSBzZXR0aW5ncy5ub3RpZmljYXRpb25zRW5hYmxlZDtcbiAgZWxzLmRlYnVnTG9nZ2luZy5jaGVja2VkID0gc2V0dGluZ3MuZGVidWdMb2dnaW5nO1xuICBlbHMuZGVidWdQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2V0dGluZ3MuZGVidWdMb2dnaW5nKTtcbiAgaWYgKHNldHRpbmdzLmRlYnVnTG9nZ2luZykge1xuICAgIHZvaWQgcmVmcmVzaERlYnVnTG9ncygpO1xuICB9XG4gIHJlbmRlclBsYXRmb3JtcyhzZXR0aW5ncyk7XG59XG5cbmZ1bmN0aW9uIHJlbmRlclBsYXRmb3JtcyhzZXR0aW5nczogU3RyZWFtU2hpZWxkU2V0dGluZ3MpOiB2b2lkIHtcbiAgZWxzLnBsYXRmb3JtR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgZm9yIChjb25zdCBtZXRhIG9mIE9iamVjdC52YWx1ZXMoUExBVEZPUk1TKSkge1xuICAgIGNvbnN0IHBDZmcgPSBzZXR0aW5ncy5wbGF0Zm9ybXNbbWV0YS5pZF07XG4gICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGNhcmQuY2xhc3NOYW1lID0gYHBsYXRmb3JtLWNhcmQke3BDZmcuZW5hYmxlZCA/ICcnIDogJyBpcy1kaXNhYmxlZCd9YDtcblxuICAgIGNvbnN0IGNhcHNIdG1sID0gW1xuICAgICAgbWV0YS5jYXBhYmlsaXRpZXMuc3VwcG9ydHNTa2lwQ2xpY2sgPyAnPHNwYW4gY2xhc3M9XCJjYXAtY2hpcCBhY2NlbnRcIj5Ta2lwIENvbnRyb2w8L3NwYW4+JyA6ICcnLFxuICAgICAgbWV0YS5jYXBhYmlsaXRpZXMuc3VwcG9ydHNNdXRlRmFsbGJhY2sgPyAnPHNwYW4gY2xhc3M9XCJjYXAtY2hpcFwiPk11dGUgRmFsbGJhY2s8L3NwYW4+JyA6ICcnLFxuICAgICAgbWV0YS5jYXBhYmlsaXRpZXMuc3VwcG9ydHNTcGVlZFVwID8gJzxzcGFuIGNsYXNzPVwiY2FwLWNoaXAgYWNjZW50XCI+U3BlZWQtVXA8L3NwYW4+JyA6ICcnLFxuICAgICAgbWV0YS5jYXBhYmlsaXRpZXMuZHJtUHJvdGVjdGVkID8gJzxzcGFuIGNsYXNzPVwiY2FwLWNoaXBcIj5EUk0tU2FmZTwvc3Bhbj4nIDogJycsXG4gICAgICBtZXRhLmNhcGFiaWxpdGllcy5zc2FpUG9zc2libGUgPyAnPHNwYW4gY2xhc3M9XCJjYXAtY2hpcFwiPlNTQUktQXdhcmU8L3NwYW4+JyA6ICcnXG4gICAgXVxuICAgICAgLmZpbHRlcihCb29sZWFuKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgbGltc0h0bWwgPSBtZXRhLmxpbWl0YXRpb25zLm1hcCgobCkgPT4gYDxsaT4ke2VzY2FwZUh0bWwobCl9PC9saT5gKS5qb2luKCcnKTtcblxuICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInBsYXRmb3JtLWNhcmQtdG9wXCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwicGxhdGZvcm0tbmFtZVwiPiR7ZXNjYXBlSHRtbChtZXRhLm5hbWUpfTwvc3Bhbj5cbiAgICAgICAgPGxhYmVsIGNsYXNzPVwic3dpdGNoXCIgdGl0bGU9XCJFbmFibGUgb24gJHtlc2NhcGVIdG1sKG1ldGEubmFtZSl9XCI+XG4gICAgICAgICAgPGlucHV0IHR5cGU9XCJjaGVja2JveFwiIGRhdGEtcm9sZT1cImVuYWJsZWRcIiAke3BDZmcuZW5hYmxlZCA/ICdjaGVja2VkJyA6ICcnfSAvPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3dpdGNoLXRyYWNrXCI+PC9zcGFuPlxuICAgICAgICA8L2xhYmVsPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwicGxhdGZvcm0tY2Fwc1wiPiR7Y2Fwc0h0bWx9PC9kaXY+XG4gICAgICA8dWwgY2xhc3M9XCJwbGF0Zm9ybS1saW1pdGF0aW9uc1wiPiR7bGltc0h0bWx9PC91bD5cbiAgICAgIDxkaXYgY2xhc3M9XCJwbGF0Zm9ybS1zdWJjb250cm9sc1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3ViY29udHJvbC1yb3dcIj5cbiAgICAgICAgICA8c3Bhbj5BdXRvLVNraXA8L3NwYW4+XG4gICAgICAgICAgPGxhYmVsIGNsYXNzPVwic3dpdGNoXCI+XG4gICAgICAgICAgICA8aW5wdXQgdHlwZT1cImNoZWNrYm94XCIgZGF0YS1yb2xlPVwiYXV0b1NraXBcIiAke3BDZmcuYXV0b1NraXAgPyAnY2hlY2tlZCcgOiAnJ30gJHtwQ2ZnLmVuYWJsZWQgPyAnJyA6ICdkaXNhYmxlZCd9IC8+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN3aXRjaC10cmFja1wiPjwvc3Bhbj5cbiAgICAgICAgICA8L2xhYmVsPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1YmNvbnRyb2wtcm93XCI+XG4gICAgICAgICAgPHNwYW4+TXV0ZSBGYWxsYmFjazwvc3Bhbj5cbiAgICAgICAgICA8bGFiZWwgY2xhc3M9XCJzd2l0Y2hcIj5cbiAgICAgICAgICAgIDxpbnB1dCB0eXBlPVwiY2hlY2tib3hcIiBkYXRhLXJvbGU9XCJtdXRlRmFsbGJhY2tcIiAke3BDZmcubXV0ZUZhbGxiYWNrID8gJ2NoZWNrZWQnIDogJyd9ICR7cENmZy5lbmFibGVkID8gJycgOiAnZGlzYWJsZWQnfSAvPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzd2l0Y2gtdHJhY2tcIj48L3NwYW4+XG4gICAgICAgICAgPC9sYWJlbD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgICR7XG4gICAgICAgICAgbWV0YS5jYXBhYmlsaXRpZXMuc3VwcG9ydHNTcGVlZFVwXG4gICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwic3ViY29udHJvbC1yb3dcIj5cbiAgICAgICAgICAgICAgICA8c3Bhbj5TYWZlIFNwZWVkLVVwPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxsYWJlbCBjbGFzcz1cInN3aXRjaFwiPlxuICAgICAgICAgICAgICAgICAgPGlucHV0IHR5cGU9XCJjaGVja2JveFwiIGRhdGEtcm9sZT1cInNwZWVkVXBGYWxsYmFja1wiICR7cENmZy5zcGVlZFVwRmFsbGJhY2sgPyAnY2hlY2tlZCcgOiAnJ30gJHtwQ2ZnLmVuYWJsZWQgPyAnJyA6ICdkaXNhYmxlZCd9IC8+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN3aXRjaC10cmFja1wiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2xhYmVsPlxuICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgICA6ICcnXG4gICAgICAgIH1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBjYXJkLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTElucHV0RWxlbWVudD4oJ2lucHV0W2RhdGEtcm9sZV0nKS5mb3JFYWNoKChpbnB1dCkgPT4ge1xuICAgICAgaW5wdXQuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4ge1xuICAgICAgICBjb25zdCByb2xlID0gaW5wdXQuZGF0YXNldC5yb2xlIGFzICdlbmFibGVkJyB8ICdhdXRvU2tpcCcgfCAnbXV0ZUZhbGxiYWNrJyB8ICdzcGVlZFVwRmFsbGJhY2snO1xuICAgICAgICB2b2lkIHNhdmVQYXRjaChcbiAgICAgICAgICB7IHBsYXRmb3JtczogeyBbbWV0YS5pZF06IHsgW3JvbGVdOiBpbnB1dC5jaGVja2VkIH0gfSB9LFxuICAgICAgICAgIGAke21ldGEuc2hvcnROYW1lfSB1cGRhdGVkYFxuICAgICAgICApO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBlbHMucGxhdGZvcm1HcmlkLmFwcGVuZENoaWxkKGNhcmQpO1xuICB9XG59XG5cbmZ1bmN0aW9uIHJlbmRlckN1c3RvbU9yaWdpbnMob3JpZ2luczogc3RyaW5nW10pOiB2b2lkIHtcbiAgZWxzLmN1c3RvbU9yaWdpbkxpc3QuaW5uZXJIVE1MID0gJyc7XG4gIGlmICghb3JpZ2lucy5sZW5ndGgpIHtcbiAgICBlbHMuY3VzdG9tT3JpZ2luTGlzdC5pbm5lckhUTUwgPSAnPGRpdiBjbGFzcz1cIm9yaWdpbi1lbXB0eVwiPk5vIGFkZGl0aW9uYWwgZ2VuZXJpYyBzdHJlYW1pbmcgd2Vic2l0ZXMgYWRkZWQgeWV0LjwvZGl2Pic7XG4gICAgcmV0dXJuO1xuICB9XG4gIGZvciAoY29uc3QgcGF0dGVybiBvZiBvcmlnaW5zKSB7XG4gICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgcm93LmNsYXNzTmFtZSA9ICdvcmlnaW4taXRlbSc7XG4gICAgcm93LmlubmVySFRNTCA9IGBcbiAgICAgIDxzcGFuPiR7ZXNjYXBlSHRtbChwYXR0ZXJuKX08L3NwYW4+XG4gICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0biBidG4tZGFuZ2VyLWdob3N0XCI+UmVtb3ZlPC9idXR0b24+XG4gICAgYDtcbiAgICByb3cucXVlcnlTZWxlY3RvcignYnV0dG9uJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4ge1xuICAgICAgY29uc3QgcmVzID0gYXdhaXQgc2VuZEJnPHsgb2s6IGJvb2xlYW47IG9yaWdpbnM/OiBzdHJpbmdbXSB9Pih7XG4gICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuVU5SRUdJU1RFUl9DVVNUT01fT1JJR0lOLFxuICAgICAgICBvcmlnaW46IHBhdHRlcm5cbiAgICAgIH0pO1xuICAgICAgaWYgKHJlcz8ub2sgJiYgcmVzLm9yaWdpbnMpIHtcbiAgICAgICAgcmVuZGVyQ3VzdG9tT3JpZ2lucyhyZXMub3JpZ2lucyk7XG4gICAgICAgIHNob3dUb2FzdCgnV2Vic2l0ZSByZW1vdmVkJyk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgZWxzLmN1c3RvbU9yaWdpbkxpc3QuYXBwZW5kQ2hpbGQocm93KTtcbiAgfVxufVxuXG5mdW5jdGlvbiBmb3JtYXRTZWNvbmRzKHNlYzogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgcyA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQoTnVtYmVyKHNlYykgfHwgMCkpO1xuICBpZiAocyA8IDYwKSByZXR1cm4gYH4ke3N9cyAoZXN0LilgO1xuICBjb25zdCBtID0gTWF0aC5mbG9vcihzIC8gNjApO1xuICBjb25zdCByZW0gPSBzICUgNjA7XG4gIHJldHVybiByZW0gPyBgfiR7bX1tICR7cmVtfXMgKGVzdC4pYCA6IGB+JHttfW0gKGVzdC4pYDtcbn1cblxuZnVuY3Rpb24gcmVuZGVyU3RhdHMoc3RhdHM6IFN0cmVhbVNoaWVsZFN0YXRzIHwgdW5kZWZpbmVkKTogdm9pZCB7XG4gIGVscy5zdGF0c1RhYmxlQm9keS5pbm5lckhUTUwgPSAnJztcbiAgY29uc3QgYnlQbGF0Zm9ybSA9IHN0YXRzPy5ieVBsYXRmb3JtIHx8IHt9O1xuICBjb25zdCBrZXlzID0gT2JqZWN0LmtleXMoYnlQbGF0Zm9ybSkgYXMgUGxhdGZvcm1JZFtdO1xuICBpZiAoa2V5cy5sZW5ndGggPT09IDApIHtcbiAgICBlbHMuc3RhdHNUYWJsZUJvZHkuaW5uZXJIVE1MID1cbiAgICAgICc8dHI+PHRkIGNvbHNwYW49XCI2XCIgc3R5bGU9XCJjb2xvcjp2YXIoLS10ZXh0LW11dGVkKTt0ZXh0LWFsaWduOmNlbnRlcjtwYWRkaW5nOjE4cHg7XCI+Tm8gYWQgZXZlbnRzIHJlY29yZGVkIHlldC48L3RkPjwvdHI+JztcbiAgICByZXR1cm47XG4gIH1cblxuICBmb3IgKGNvbnN0IGlkIG9mIGtleXMpIHtcbiAgICBjb25zdCByb3cgPSBieVBsYXRmb3JtW2lkXTtcbiAgICBpZiAoIXJvdykgY29udGludWU7XG4gICAgY29uc3QgbWV0YSA9IFBMQVRGT1JNU1tpZF07XG4gICAgY29uc3QgdHIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCd0cicpO1xuICAgIHRyLmlubmVySFRNTCA9IGBcbiAgICAgIDx0ZD4ke2VzY2FwZUh0bWwobWV0YSA/IG1ldGEubmFtZSA6IGlkKX08L3RkPlxuICAgICAgPHRkIGNsYXNzPVwibnVtXCI+JHtyb3cuZGV0ZWN0ZWQgfHwgMH08L3RkPlxuICAgICAgPHRkIGNsYXNzPVwibnVtXCI+JHtyb3cuc2tpcHBlZCB8fCAwfTwvdGQ+XG4gICAgICA8dGQgY2xhc3M9XCJudW1cIj4ke3Jvdy5oYW5kbGVkT3RoZXIgfHwgMH08L3RkPlxuICAgICAgPHRkIGNsYXNzPVwibnVtXCI+JHtyb3cubm90SGFuZGxlZCB8fCAwfTwvdGQ+XG4gICAgICA8dGQgY2xhc3M9XCJudW1cIj4ke2Zvcm1hdFNlY29uZHMocm93LmVzdGltYXRlZFRpbWVTYXZlZFNlY29uZHMgfHwgMCl9PC90ZD5cbiAgICBgO1xuICAgIGVscy5zdGF0c1RhYmxlQm9keS5hcHBlbmRDaGlsZCh0cik7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVmcmVzaERlYnVnTG9ncygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgcmVzID0gYXdhaXQgc2VuZEJnPHsgb2s6IGJvb2xlYW47IGxvZ3M/OiBEZWJ1Z0xvZ0VudHJ5W10gfT4oeyB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9ERUJVR19MT0dTIH0pO1xuICBjb25zdCBsb2dzID0gcmVzPy5sb2dzIHx8IFtdO1xuICBpZiAobG9ncy5sZW5ndGggPT09IDApIHtcbiAgICBlbHMuZGVidWdCb3gudGV4dENvbnRlbnQgPSAnTm8gZGlhZ25vc3RpYyBsb2dzIGNhcHR1cmVkIHlldC4nO1xuICAgIHJldHVybjtcbiAgfVxuICBlbHMuZGVidWdCb3gudGV4dENvbnRlbnQgPSBsb2dzXG4gICAgLm1hcCgoZW50cnkpID0+IGBbJHtuZXcgRGF0ZShlbnRyeS50cykudG9JU09TdHJpbmcoKX1dIFske2VudHJ5LmxldmVsLnRvVXBwZXJDYXNlKCl9XSBbJHtlbnRyeS5zY29wZX1dICR7ZW50cnkubWVzc2FnZX1gKVxuICAgIC5qb2luKCdcXG4nKTtcbn1cblxuZnVuY3Rpb24gbm9ybWFsaXplT3JpZ2luRm9yUmVxdWVzdChyYXc6IHN0cmluZyk6IHN0cmluZyB8IG51bGwge1xuICBjb25zdCB0cmltbWVkID0gcmF3LnRyaW0oKTtcbiAgaWYgKCF0cmltbWVkKSByZXR1cm4gbnVsbDtcbiAgdHJ5IHtcbiAgICBjb25zdCB1cmwgPSB0cmltbWVkLmluY2x1ZGVzKCc6Ly8nKSA/IG5ldyBVUkwodHJpbW1lZCkgOiBuZXcgVVJMKGBodHRwczovLyR7dHJpbW1lZH1gKTtcbiAgICBpZiAodXJsLnByb3RvY29sICE9PSAnaHR0cHM6JyAmJiB1cmwucHJvdG9jb2wgIT09ICdodHRwOicpIHJldHVybiBudWxsO1xuICAgIHJldHVybiBgJHt1cmwucHJvdG9jb2x9Ly8ke3VybC5ob3N0bmFtZX0vKmA7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBudWxsO1xuICB9XG59XG5cbmZ1bmN0aW9uIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gIGVscy5tYXN0ZXJFbmFibGVkLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHZvaWQgc2F2ZVBhdGNoKHsgZW5hYmxlZDogZWxzLm1hc3RlckVuYWJsZWQuY2hlY2tlZCB9KSk7XG4gIGVscy5hdXRvSGFuZGxlLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHZvaWQgc2F2ZVBhdGNoKHsgYXV0b0hhbmRsZTogZWxzLmF1dG9IYW5kbGUuY2hlY2tlZCB9KSk7XG4gIGVscy5hdXRvU2tpcC5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB2b2lkIHNhdmVQYXRjaCh7IGF1dG9Ta2lwOiBlbHMuYXV0b1NraXAuY2hlY2tlZCB9KSk7XG4gIGVscy5za2lwRGVsYXlNcy5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB2b2lkIHNhdmVQYXRjaCh7IHNraXBEZWxheU1zOiBOdW1iZXIoZWxzLnNraXBEZWxheU1zLnZhbHVlKSB9KSk7XG4gIGVscy5tdXRlRmFsbGJhY2suYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdm9pZCBzYXZlUGF0Y2goeyBtdXRlRmFsbGJhY2s6IGVscy5tdXRlRmFsbGJhY2suY2hlY2tlZCB9KSk7XG4gIGVscy5zcGVlZFVwRmFsbGJhY2suYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdm9pZCBzYXZlUGF0Y2goeyBzcGVlZFVwRmFsbGJhY2s6IGVscy5zcGVlZFVwRmFsbGJhY2suY2hlY2tlZCB9KSk7XG4gIGVscy5zcGVlZFVwUmF0ZS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB2b2lkIHNhdmVQYXRjaCh7IHNwZWVkVXBSYXRlOiBOdW1iZXIoZWxzLnNwZWVkVXBSYXRlLnZhbHVlKSB9KSk7XG4gIGVscy5zaG93T3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB2b2lkIHNhdmVQYXRjaCh7IHNob3dPdmVybGF5OiBlbHMuc2hvd092ZXJsYXkuY2hlY2tlZCB9KSk7XG4gIGVscy5yZXNwZWN0TGl2ZVN0cmVhbXMuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdm9pZCBzYXZlUGF0Y2goeyByZXNwZWN0TGl2ZVN0cmVhbXM6IGVscy5yZXNwZWN0TGl2ZVN0cmVhbXMuY2hlY2tlZCB9KSk7XG4gIGVscy5kZWJ1Z0xvZ2dpbmcuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdm9pZCBzYXZlUGF0Y2goeyBkZWJ1Z0xvZ2dpbmc6IGVscy5kZWJ1Z0xvZ2dpbmcuY2hlY2tlZCB9KSk7XG5cbiAgZWxzLm5vdGlmaWNhdGlvbnNFbmFibGVkLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIGFzeW5jICgpID0+IHtcbiAgICBpZiAoZWxzLm5vdGlmaWNhdGlvbnNFbmFibGVkLmNoZWNrZWQgJiYgY2hyb21lLnBlcm1pc3Npb25zKSB7XG4gICAgICBjb25zdCBncmFudGVkID0gYXdhaXQgY2hyb21lLnBlcm1pc3Npb25zLnJlcXVlc3QoeyBwZXJtaXNzaW9uczogWydub3RpZmljYXRpb25zJ10gfSkuY2F0Y2goKCkgPT4gZmFsc2UpO1xuICAgICAgaWYgKCFncmFudGVkKSB7XG4gICAgICAgIGVscy5ub3RpZmljYXRpb25zRW5hYmxlZC5jaGVja2VkID0gZmFsc2U7XG4gICAgICAgIHNob3dUb2FzdCgnTm90aWZpY2F0aW9uIHBlcm1pc3Npb24gZGVuaWVkJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgdm9pZCBzYXZlUGF0Y2goeyBub3RpZmljYXRpb25zRW5hYmxlZDogZWxzLm5vdGlmaWNhdGlvbnNFbmFibGVkLmNoZWNrZWQgfSk7XG4gIH0pO1xuXG4gIGVscy5jdXN0b21PcmlnaW5Gb3JtLmFkZEV2ZW50TGlzdGVuZXIoJ3N1Ym1pdCcsIGFzeW5jIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIGNvbnN0IHBhdHRlcm4gPSBub3JtYWxpemVPcmlnaW5Gb3JSZXF1ZXN0KGVscy5jdXN0b21PcmlnaW5JbnB1dC52YWx1ZSk7XG4gICAgaWYgKCFwYXR0ZXJuKSB7XG4gICAgICBzaG93VG9hc3QoJ0VudGVyIGEgdmFsaWQgZG9tYWluIChlLmcuIHR1Yml0di5jb20pJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRyeSB7XG4gICAgICBjb25zdCBncmFudGVkID0gYXdhaXQgY2hyb21lLnBlcm1pc3Npb25zLnJlcXVlc3QoeyBvcmlnaW5zOiBbcGF0dGVybl0gfSk7XG4gICAgICBpZiAoIWdyYW50ZWQpIHtcbiAgICAgICAgc2hvd1RvYXN0KCdTaXRlIHBlcm1pc3Npb24gd2FzIG5vdCBncmFudGVkJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHNlbmRCZzx7IG9rOiBib29sZWFuOyBvcmlnaW5zPzogc3RyaW5nW10gfT4oe1xuICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLlJFR0lTVEVSX0NVU1RPTV9PUklHSU4sXG4gICAgICAgIG9yaWdpbjogZWxzLmN1c3RvbU9yaWdpbklucHV0LnZhbHVlLnRyaW0oKVxuICAgICAgfSk7XG4gICAgICBpZiAocmVzPy5vayAmJiByZXMub3JpZ2lucykge1xuICAgICAgICBlbHMuY3VzdG9tT3JpZ2luSW5wdXQudmFsdWUgPSAnJztcbiAgICAgICAgcmVuZGVyQ3VzdG9tT3JpZ2lucyhyZXMub3JpZ2lucyk7XG4gICAgICAgIHNob3dUb2FzdChgRW5hYmxlZCBvbiAke3BhdHRlcm59YCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICBzaG93VG9hc3QoJ1VuYWJsZSB0byByZXF1ZXN0IHBlcm1pc3Npb24nKTtcbiAgICB9XG4gIH0pO1xuXG4gIGVscy5yZXNldFN0YXRzQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4ge1xuICAgIGNvbnN0IHJlcyA9IGF3YWl0IHNlbmRCZzx7IG9rOiBib29sZWFuOyBzdGF0cz86IFN0cmVhbVNoaWVsZFN0YXRzIH0+KHsgdHlwZTogTUVTU0FHRV9UWVBFUy5SRVNFVF9TVEFUUyB9KTtcbiAgICBpZiAocmVzPy5zdGF0cykge1xuICAgICAgcmVuZGVyU3RhdHMocmVzLnN0YXRzKTtcbiAgICAgIHNob3dUb2FzdCgnU3RhdGlzdGljcyByZXNldCcpO1xuICAgIH1cbiAgfSk7XG5cbiAgZWxzLnJlZnJlc2hEZWJ1Z0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHZvaWQgcmVmcmVzaERlYnVnTG9ncygpKTtcbiAgZWxzLmNsZWFyRGVidWdCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7XG4gICAgYXdhaXQgc2VuZEJnKHsgdHlwZTogTUVTU0FHRV9UWVBFUy5DTEVBUl9ERUJVR19MT0dTIH0pO1xuICAgIGVscy5kZWJ1Z0JveC50ZXh0Q29udGVudCA9ICdEaWFnbm9zdGljIGxvZ3MgY2xlYXJlZC4nO1xuICB9KTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgYmluZEV2ZW50cygpO1xuXG4gIGNvbnN0IFtzZXR0aW5nc1Jlcywgc3RhdHNSZXMsIG9yaWdpbnNSZXNdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgIHNlbmRCZzx7IG9rOiBib29sZWFuOyBzZXR0aW5ncz86IFN0cmVhbVNoaWVsZFNldHRpbmdzIH0+KHsgdHlwZTogTUVTU0FHRV9UWVBFUy5HRVRfU0VUVElOR1MgfSksXG4gICAgc2VuZEJnPHsgb2s6IGJvb2xlYW47IHN0YXRzPzogU3RyZWFtU2hpZWxkU3RhdHMgfT4oeyB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9TVEFUUyB9KSxcbiAgICBzZW5kQmc8eyBvazogYm9vbGVhbjsgb3JpZ2lucz86IHN0cmluZ1tdIH0+KHsgdHlwZTogTUVTU0FHRV9UWVBFUy5HRVRfQ1VTVE9NX09SSUdJTlMgfSlcbiAgXSk7XG5cbiAgaWYgKHNldHRpbmdzUmVzPy5zZXR0aW5ncykge1xuICAgIGN1cnJlbnRTZXR0aW5ncyA9IHNldHRpbmdzUmVzLnNldHRpbmdzO1xuICAgIHJlbmRlclNldHRpbmdzKGN1cnJlbnRTZXR0aW5ncyk7XG4gIH1cbiAgaWYgKHN0YXRzUmVzPy5zdGF0cykgcmVuZGVyU3RhdHMoc3RhdHNSZXMuc3RhdHMpO1xuICBpZiAob3JpZ2luc1Jlcz8ub3JpZ2lucykgcmVuZGVyQ3VzdG9tT3JpZ2lucyhvcmlnaW5zUmVzLm9yaWdpbnMpO1xuXG4gIG9uU3RvcmFnZUNoYW5nZTxTdHJlYW1TaGllbGRTdGF0cz4oU1RPUkFHRV9LRVlTLlNUQVRTLCAobmV4dCkgPT4gcmVuZGVyU3RhdHMobmV4dCkpO1xuICBvblN0b3JhZ2VDaGFuZ2U8U3RyZWFtU2hpZWxkU2V0dGluZ3M+KFNUT1JBR0VfS0VZUy5TRVRUSU5HUywgKG5leHQpID0+IHtcbiAgICBpZiAobmV4dCkge1xuICAgICAgY3VycmVudFNldHRpbmdzID0gbmV4dDtcbiAgICAgIHJlbmRlclNldHRpbmdzKG5leHQpO1xuICAgIH1cbiAgfSk7XG59XG5cbnZvaWQgaW5pdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7O0FBZ0JPLE1BQU0sU0FBUztBQUFBLElBQ3BCLE1BQU07QUFBQSxJQUNOLG1CQUFtQjtBQUFBLElBQ25CLHFCQUFxQjtBQUFBLElBQ3JCLGNBQWM7QUFBQSxJQUNkLGlCQUFpQjtBQUFBLElBQ2pCLGFBQWE7QUFBQSxJQUNiLHFCQUFxQjtBQUFBLElBQ3JCLG1CQUFtQjtBQUFBLElBQ25CLGFBQWE7QUFBQSxJQUNiLFlBQVk7QUFBQSxJQUNaLGNBQWM7QUFBQSxJQUNkLGlCQUFpQjtBQUFBLElBQ2pCLGFBQWE7QUFBQSxJQUNiLE9BQU87QUFBQSxFQUNUO0FBRU8sTUFBTSxtQkFBNkMsb0JBQUksSUFBaUI7QUFBQSxJQUM3RSxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsRUFDVCxDQUFDO0FBMkJNLE1BQU0sWUFBOEQ7QUFBQSxJQUN6RSxTQUFTO0FBQUEsTUFDUCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxjQUFjLENBQUMsYUFBYTtBQUFBLE1BQzVCLGNBQWM7QUFBQSxRQUNaLG1CQUFtQjtBQUFBLFFBQ25CLHNCQUFzQjtBQUFBLFFBQ3RCLGlCQUFpQjtBQUFBLFFBQ2pCLHVCQUF1QjtBQUFBLFFBQ3ZCLGNBQWM7QUFBQSxRQUNkLGNBQWM7QUFBQSxRQUNkLHFCQUFxQixDQUFDLDRCQUE0QiwrQkFBK0IsdUJBQXVCLDBCQUEwQjtBQUFBLE1BQ3BJO0FBQUEsTUFDQSxhQUFhO0FBQUEsUUFDWDtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEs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
