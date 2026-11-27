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
  var ACTIONS = {
    NONE: "NONE",
    WAITING_FOR_SKIP: "WAITING_FOR_SKIP",
    CLICKING_SKIP: "CLICKING_SKIP",
    SKIP_VERIFIED: "SKIP_VERIFIED",
    FAST_FORWARDED: "FAST_FORWARDED",
    MUTED: "MUTED",
    SKIP_AND_MUTE: "SKIP_AND_MUTE",
    UNHANDLED: "UNHANDLED",
    UNSUPPORTED: "UNSUPPORTED",
    RESTORED: "RESTORED"
  };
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

  // src/popup/popup.ts
  function byId(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing popup element #${id}`);
    return el;
  }
  var els = {
    root: byId("popupRoot"),
    masterToggle: byId("masterToggle"),
    masterStateLabel: byId("masterStateLabel"),
    siteName: byId("siteName"),
    siteHost: byId("siteHost"),
    adStateBadge: byId("adStateBadge"),
    adStateBadgeText: byId("adStateBadgeText"),
    playerStatus: byId("playerStatus"),
    actionStatus: byId("actionStatus"),
    platformNote: byId("platformNote"),
    platformQuickRow: byId("platformQuickRow"),
    platformToggleLabel: byId("platformToggleLabel"),
    platformToggle: byId("platformToggle"),
    genericEnableRow: byId("genericEnableRow"),
    enableGenericSiteBtn: byId("enableGenericSiteBtn"),
    statDetected: byId("statDetected"),
    statSkipped: byId("statSkipped"),
    statHandledOther: byId("statHandledOther"),
    statNotHandled: byId("statNotHandled"),
    statTimeSaved: byId("statTimeSaved"),
    lastEventText: byId("lastEventText"),
    autoHandleToggle: byId("autoHandleToggle"),
    autoSkipToggle: byId("autoSkipToggle"),
    muteFallbackToggle: byId("muteFallbackToggle"),
    speedSelect: byId("speedSelect"),
    overlayToggle: byId("overlayToggle"),
    openSettingsBtn: byId("openSettingsBtn"),
    resetStatsBtn: byId("resetStatsBtn")
  };
  var currentSettings = createDefaultSettings();
  var activeTab = null;
  var activePlatformId = null;
  var pollTimer = null;
  function sendBg(msg) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (response) => {
          if (chrome.runtime.lastError) {
            resolve(null);
            return;
          }
          resolve(response || null);
        });
      } catch {
        resolve(null);
      }
    });
  }
  function queryActiveTab() {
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
  function queryTabContentStatus(tabId) {
    return new Promise((resolve) => {
      try {
        const maybePromise = chrome.tabs.sendMessage(
          tabId,
          { type: MESSAGE_TYPES.GET_TAB_STATUS },
          (res) => {
            if (chrome.runtime.lastError || !res?.ok || !res.status) {
              resolve(null);
              return;
            }
            resolve(res.status);
          }
        );
        if (maybePromise && typeof maybePromise.catch === "function") {
          maybePromise.catch(() => resolve(null));
        }
      } catch {
        resolve(null);
      }
    });
  }
  function inferPlatformFromUrl(urlStr) {
    try {
      const url = new URL(urlStr);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return { supportedBuiltIn: false, webPage: false, hostname: url.protocol.replace(":", "") };
      }
      const host = url.hostname.toLowerCase();
      const path = url.pathname;
      if (/(^|\.)youtube\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: "youtube", name: "YouTube", hostname: host };
      if (/(^|\.)primevideo\.com$/.test(host) || /(^|\.)amazon\./.test(host) && /^\/(?:-\/[^/]+\/)?(?:gp\/video|Amazon-Video)/i.test(path)) {
        return { supportedBuiltIn: true, webPage: true, id: "primevideo", name: "Amazon Prime Video", hostname: host };
      }
      if (/(^|\.)(hotstar|jiohotstar|jiocinema)\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: "jiohotstar", name: "JioHotstar", hostname: host };
      if (/(^|\.)netflix\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: "netflix", name: "Netflix", hostname: host };
      if (/(^|\.)sonyliv\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: "sonyliv", name: "Sony LIV", hostname: host };
      if (/(^|\.)zee5\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: "zee5", name: "ZEE5", hostname: host };
      if (/(^|\.)hulu\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: "hulu", name: "Hulu", hostname: host };
      if (/(^|\.)disneyplus\.com$/.test(host)) return { supportedBuiltIn: true, webPage: true, id: "disneyplus", name: "Disney+", hostname: host };
      return { supportedBuiltIn: false, webPage: true, id: "generic", name: host.replace(/^www\./, ""), hostname: host, origin: url.origin };
    } catch {
      return { supportedBuiltIn: false, webPage: false, hostname: "Browser page" };
    }
  }
  function formatDuration(seconds) {
    const s = Math.max(0, Math.round(Number(seconds) || 0));
    if (s < 60) return `~${s}s (est.)`;
    const mins = Math.floor(s / 60);
    const remS = s % 60;
    if (mins < 60) return remS > 0 ? `~${mins}m ${remS}s (est.)` : `~${mins}m (est.)`;
    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;
    return `~${hrs}h ${remM}m (est.)`;
  }
  function formatRelativeTime(ts) {
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1e3));
    if (diffSec < 10) return "just now";
    if (diffSec < 60) return `${diffSec}s ago`;
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return hrs < 24 ? `${hrs}h ago` : `${Math.floor(hrs / 24)}d ago`;
  }
  function formatActionLabel(action) {
    switch (action) {
      case ACTIONS.CLICKING_SKIP:
        return "Clicking Skip\u2026";
      case ACTIONS.SKIP_VERIFIED:
        return "Skip Verified";
      case ACTIONS.WAITING_FOR_SKIP:
        return "Waiting for Skip";
      case ACTIONS.FAST_FORWARDED:
        return "Speeding Up Ad";
      case ACTIONS.MUTED:
        return "Muted Ad";
      case ACTIONS.SKIP_AND_MUTE:
        return "Muted \xB7 Waiting";
      case ACTIONS.UNSUPPORTED:
        return "Unsupported Ad";
      case ACTIONS.UNHANDLED:
        return "Not Handled";
      case ACTIONS.RESTORED:
        return "Playback Restored";
      default:
        return "Standby";
    }
  }
  function renderSettings(settings) {
    currentSettings = settings;
    els.masterToggle.checked = settings.enabled;
    els.autoHandleToggle.checked = settings.autoHandle;
    els.autoSkipToggle.checked = settings.autoSkip;
    els.muteFallbackToggle.checked = settings.muteFallback;
    if (!settings.speedUpFallback) {
      els.speedSelect.value = "off";
    } else {
      const allowed = ["2", "4", "8", "12", "16", "20", "25", "30"];
      const closest = allowed.reduce(
        (prev, cur) => Math.abs(Number(cur) - settings.speedUpRate) < Math.abs(Number(prev) - settings.speedUpRate) ? cur : prev
      );
      els.speedSelect.value = closest;
    }
    els.overlayToggle.checked = settings.showOverlay;
    els.masterStateLabel.textContent = settings.enabled ? "Active & monitoring" : "Paused globally";
    els.root.classList.toggle("disabled-shell", !settings.enabled);
    if (activePlatformId && settings.platforms[activePlatformId]) {
      els.platformToggle.checked = settings.platforms[activePlatformId].enabled;
    }
  }
  function renderStats(stats) {
    if (!stats) return;
    els.statDetected.textContent = String(stats.adsDetected || 0);
    els.statSkipped.textContent = String(stats.adsSkipped || 0);
    els.statHandledOther.textContent = String(stats.adsHandledOther || 0);
    els.statNotHandled.textContent = String(stats.adsNotHandled || 0);
    els.statTimeSaved.textContent = formatDuration(stats.estimatedTimeSavedSeconds || 0);
    if (stats.lastEvent) {
      const evt = stats.lastEvent;
      const labels = {
        AD_DETECTED: "Detected ad",
        AD_SKIPPED: "Verified skip",
        AD_HANDLED_OTHER: evt.mechanism === "speed-up" ? "Accelerated ad" : "Muted ad",
        AD_NOT_HANDLED: "Ad not handled",
        TIME_SAVED_ADJUST: "Completed ad"
      };
      const verb = labels[evt.kind] || "Ad event";
      els.lastEventText.textContent = `${verb} on ${evt.platformName} \xB7 ${formatRelativeTime(evt.timestamp)}`;
    } else {
      els.lastEventText.textContent = "No ad events yet";
    }
  }
  function setBadge(variant, label, pulse) {
    els.adStateBadge.className = "badge";
    if (variant) els.adStateBadge.classList.add(`badge-${variant}`);
    const dot = els.adStateBadge.querySelector(".badge-dot");
    dot?.classList.toggle("pulse", pulse);
    els.adStateBadgeText.textContent = label;
  }
  function renderTabState(tab, status) {
    if (!tab?.url) {
      els.siteName.textContent = "No Active Tab";
      els.siteHost.textContent = "\u2014";
      els.playerStatus.textContent = "Unavailable";
      els.actionStatus.textContent = "None";
      setBadge("", "Idle", false);
      els.platformNote.classList.add("hidden");
      els.platformQuickRow.classList.add("hidden");
      els.genericEnableRow.classList.add("hidden");
      return;
    }
    const inferred = inferPlatformFromUrl(tab.url);
    els.siteHost.textContent = inferred.hostname;
    if (!inferred.webPage) {
      els.siteName.textContent = "Browser System Page";
      els.playerStatus.textContent = "Not applicable";
      els.actionStatus.textContent = "None";
      setBadge("", "Inactive", false);
      els.platformNote.classList.add("hidden");
      els.platformQuickRow.classList.add("hidden");
      els.genericEnableRow.classList.add("hidden");
      return;
    }
    if (status) {
      activePlatformId = status.platformId;
      const meta = PLATFORMS[activePlatformId];
      els.siteName.textContent = status.platformName || meta.name;
      els.playerStatus.textContent = status.playerDetected ? `${meta.shortName} \xB7 Player Active` : `${meta.shortName} \xB7 No Player`;
      els.actionStatus.textContent = formatActionLabel(status.action);
      if (!currentSettings.enabled || !status.enabled) {
        setBadge("warning", "Paused", false);
      } else if (status.state === STATES.UNSUPPORTED) {
        setBadge("warning", "Unsupported Ad", false);
      } else if (status.adActive) {
        const cd = status.adInfo?.countdownSeconds ? ` (${Math.ceil(status.adInfo.countdownSeconds)}s)` : "";
        setBadge("active", status.state === STATES.AD_SKIP_AVAILABLE ? "Skip Available" : `Ad Active${cd}`, true);
      } else if (status.playerDetected) {
        setBadge("success", "Content Playing", false);
      } else {
        setBadge("info", "Platform Ready", false);
      }
      if (status.adInfo?.unsupportedReason) {
        els.platformNote.textContent = status.adInfo.unsupportedReason;
        els.platformNote.classList.remove("hidden");
      } else {
        els.platformNote.classList.add("hidden");
      }
      els.platformToggleLabel.textContent = `Enable on ${meta.shortName}`;
      els.platformToggle.checked = Boolean(currentSettings.platforms[activePlatformId]?.enabled);
      els.platformQuickRow.classList.remove("hidden");
      els.genericEnableRow.classList.add("hidden");
      return;
    }
    els.platformNote.classList.add("hidden");
    if (inferred.supportedBuiltIn && inferred.id) {
      activePlatformId = inferred.id;
      const meta = PLATFORMS[activePlatformId];
      els.siteName.textContent = meta.name;
      els.playerStatus.textContent = "Reload tab to attach";
      els.actionStatus.textContent = "Standby";
      setBadge("info", "Supported", false);
      els.platformToggleLabel.textContent = `Enable on ${meta.shortName}`;
      els.platformToggle.checked = Boolean(currentSettings.platforms[activePlatformId]?.enabled);
      els.platformQuickRow.classList.remove("hidden");
      els.genericEnableRow.classList.add("hidden");
    } else {
      activePlatformId = "generic";
      els.siteName.textContent = inferred.name || inferred.hostname;
      els.playerStatus.textContent = "Not enabled on site";
      els.actionStatus.textContent = "Standby";
      setBadge("", "Generic Site", false);
      els.platformQuickRow.classList.add("hidden");
      els.genericEnableRow.classList.remove("hidden");
    }
  }
  async function refreshLiveStatus() {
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
      const bg = await sendBg({
        type: MESSAGE_TYPES.GET_TAB_STATUS,
        tabId: activeTab.id
      });
      status = bg?.status || null;
    }
    renderTabState(activeTab, status);
  }
  async function patchSettings(patch) {
    const res = await sendBg({
      type: MESSAGE_TYPES.UPDATE_SETTINGS,
      patch
    });
    if (res?.settings) {
      renderSettings(res.settings);
    }
  }
  function bindEvents() {
    els.masterToggle.addEventListener("change", () => void patchSettings({ enabled: els.masterToggle.checked }));
    els.autoHandleToggle.addEventListener("change", () => void patchSettings({ autoHandle: els.autoHandleToggle.checked }));
    els.autoSkipToggle.addEventListener("change", () => void patchSettings({ autoSkip: els.autoSkipToggle.checked }));
    els.muteFallbackToggle.addEventListener("change", () => void patchSettings({ muteFallback: els.muteFallbackToggle.checked }));
    els.speedSelect.addEventListener("change", () => {
      const val = els.speedSelect.value;
      if (val === "off") {
        void patchSettings({ speedUpFallback: false });
      } else {
        void patchSettings({ speedUpFallback: true, speedUpRate: Number(val) });
      }
    });
    els.overlayToggle.addEventListener("change", () => void patchSettings({ showOverlay: els.overlayToggle.checked }));
    els.platformToggle.addEventListener("change", () => {
      if (!activePlatformId) return;
      void patchSettings({
        platforms: { [activePlatformId]: { enabled: els.platformToggle.checked } }
      });
    });
    els.enableGenericSiteBtn.addEventListener("click", async () => {
      if (!activeTab?.url || !activeTab.id) return;
      const inferred = inferPlatformFromUrl(activeTab.url);
      if (!inferred.origin) return;
      const originPattern = `${inferred.origin}/*`;
      try {
        const granted = await chrome.permissions.request({ origins: [originPattern] });
        if (!granted) return;
        els.enableGenericSiteBtn.disabled = true;
        els.enableGenericSiteBtn.textContent = "Enabling\u2026";
        await sendBg({
          type: MESSAGE_TYPES.REGISTER_CUSTOM_ORIGIN,
          origin: originPattern,
          tabId: activeTab.id
        });
        setTimeout(() => {
          els.enableGenericSiteBtn.disabled = false;
          els.enableGenericSiteBtn.textContent = "Enable";
          void refreshLiveStatus();
        }, 350);
      } catch {
        els.enableGenericSiteBtn.disabled = false;
        els.enableGenericSiteBtn.textContent = "Enable";
      }
    });
    els.openSettingsBtn.addEventListener("click", () => {
      chrome.runtime.openOptionsPage?.();
    });
    els.resetStatsBtn.addEventListener("click", async () => {
      const res = await sendBg({ type: MESSAGE_TYPES.RESET_STATS });
      if (res?.stats) renderStats(res.stats);
    });
  }
  async function init() {
    bindEvents();
    const [settingsRes, statsRes] = await Promise.all([
      sendBg({ type: MESSAGE_TYPES.GET_SETTINGS }),
      sendBg({ type: MESSAGE_TYPES.GET_STATS })
    ]);
    if (settingsRes?.settings) renderSettings(settingsRes.settings);
    if (statsRes?.stats) renderStats(statsRes.stats);
    await refreshLiveStatus();
    onStorageChange(STORAGE_KEYS.STATS, (next) => renderStats(next));
    onStorageChange(STORAGE_KEYS.SETTINGS, (next) => {
      if (next) renderSettings(next);
    });
    pollTimer = setInterval(() => void refreshLiveStatus(), 1200);
    window.addEventListener("unload", () => {
      if (pollTimer) clearInterval(pollTimer);
    });
  }
  void init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vLi4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCAiLi4vLi4vLi4vc3JjL3NoYXJlZC9zdG9yYWdlLnRzIiwgIi4uLy4uLy4uL3NyYy9wb3B1cC9wb3B1cC50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFNoYXJlZCBDb25zdGFudHMsIEVudW1zLCBQbGF0Zm9ybSBDYXBhYmlsaXRpZXMgJiBEb2N1bWVudGVkIExpbWl0YXRpb25zXG4gKi9cbmltcG9ydCB0eXBlIHtcbiAgQWRBY3Rpb24sXG4gIEFkVHlwZSxcbiAgRW5naW5lU3RhdGUsXG4gIFBsYXRmb3JtRGVmaW5pdGlvbixcbiAgUGxhdGZvcm1JZCxcbiAgUGxhdGZvcm1Vc2VyQ29uZmlnLFxuICBTdHJlYW1TaGllbGRTZXR0aW5ncyxcbiAgU3RyZWFtU2hpZWxkU3RhdHNcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBFWFRFTlNJT05fVkVSU0lPTiA9ICcxLjAuMCc7XG5cbmV4cG9ydCBjb25zdCBTVEFURVMgPSB7XG4gIElETEU6ICdJRExFJyxcbiAgUExBVEZPUk1fREVURUNURUQ6ICdQTEFURk9STV9ERVRFQ1RFRCcsXG4gIFBMQVlFUl9JTklUSUFMSVpJTkc6ICdQTEFZRVJfSU5JVElBTElaSU5HJyxcbiAgUExBWUVSX1JFQURZOiAnUExBWUVSX1JFQURZJyxcbiAgQ09OVEVOVF9QTEFZSU5HOiAnQ09OVEVOVF9QTEFZSU5HJyxcbiAgQURfREVURUNURUQ6ICdBRF9ERVRFQ1RFRCcsXG4gIEFEX1dBSVRJTkdfRk9SX1NLSVA6ICdBRF9XQUlUSU5HX0ZPUl9TS0lQJyxcbiAgQURfU0tJUF9BVkFJTEFCTEU6ICdBRF9TS0lQX0FWQUlMQUJMRScsXG4gIEFEX0hBTkRMSU5HOiAnQURfSEFORExJTkcnLFxuICBBRF9IQU5ETEVEOiAnQURfSEFORExFRCcsXG4gIEFEX0NPTVBMRVRFRDogJ0FEX0NPTVBMRVRFRCcsXG4gIENPTlRFTlRfUkVTVU1FRDogJ0NPTlRFTlRfUkVTVU1FRCcsXG4gIFVOU1VQUE9SVEVEOiAnVU5TVVBQT1JURUQnLFxuICBFUlJPUjogJ0VSUk9SJ1xufSBhcyBjb25zdCBzYXRpc2ZpZXMgUmVjb3JkPEVuZ2luZVN0YXRlLCBFbmdpbmVTdGF0ZT47XG5cbmV4cG9ydCBjb25zdCBBRF9BQ1RJVkVfU1RBVEVTOiBSZWFkb25seVNldDxFbmdpbmVTdGF0ZT4gPSBuZXcgU2V0PEVuZ2luZVN0YXRlPihbXG4gIFNUQVRFUy5BRF9ERVRFQ1RFRCxcbiAgU1RBVEVTLkFEX1dBSVRJTkdfRk9SX1NLSVAsXG4gIFNUQVRFUy5BRF9TS0lQX0FWQUlMQUJMRSxcbiAgU1RBVEVTLkFEX0hBTkRMSU5HLFxuICBTVEFURVMuQURfSEFORExFRCxcbiAgU1RBVEVTLkFEX0NPTVBMRVRFRCxcbiAgU1RBVEVTLlVOU1VQUE9SVEVEXG5dKTtcblxuZXhwb3J0IGNvbnN0IEFDVElPTlMgPSB7XG4gIE5PTkU6ICdOT05FJyxcbiAgV0FJVElOR19GT1JfU0tJUDogJ1dBSVRJTkdfRk9SX1NLSVAnLFxuICBDTElDS0lOR19TS0lQOiAnQ0xJQ0tJTkdfU0tJUCcsXG4gIFNLSVBfVkVSSUZJRUQ6ICdTS0lQX1ZFUklGSUVEJyxcbiAgRkFTVF9GT1JXQVJERUQ6ICdGQVNUX0ZPUldBUkRFRCcsXG4gIE1VVEVEOiAnTVVURUQnLFxuICBTS0lQX0FORF9NVVRFOiAnU0tJUF9BTkRfTVVURScsXG4gIFVOSEFORExFRDogJ1VOSEFORExFRCcsXG4gIFVOU1VQUE9SVEVEOiAnVU5TVVBQT1JURUQnLFxuICBSRVNUT1JFRDogJ1JFU1RPUkVEJ1xufSBhcyBjb25zdCBzYXRpc2ZpZXMgUmVjb3JkPEFkQWN0aW9uLCBBZEFjdGlvbj47XG5cbmV4cG9ydCBjb25zdCBBRF9UWVBFUyA9IHtcbiAgVU5LTk9XTjogJ1VOS05PV04nLFxuICBQUkVfUk9MTDogJ1BSRV9ST0xMJyxcbiAgTUlEX1JPTEw6ICdNSURfUk9MTCcsXG4gIFBPU1RfUk9MTDogJ1BPU1RfUk9MTCcsXG4gIFNLSVBQQUJMRTogJ1NLSVBQQUJMRScsXG4gIE5PTl9TS0lQUEFCTEU6ICdOT05fU0tJUFBBQkxFJyxcbiAgTElWRV9CUkVBSzogJ0xJVkVfQlJFQUsnLFxuICBCVU1QRVI6ICdCVU1QRVInLFxuICBTU0FJOiAnU1NBSSdcbn0gYXMgY29uc3Qgc2F0aXNmaWVzIFJlY29yZDxBZFR5cGUsIEFkVHlwZT47XG5cbmV4cG9ydCBjb25zdCBQTEFURk9STVM6IFJlYWRvbmx5PFJlY29yZDxQbGF0Zm9ybUlkLCBQbGF0Zm9ybURlZmluaXRpb24+PiA9IHtcbiAgeW91dHViZToge1xuICAgIGlkOiAneW91dHViZScsXG4gICAgbmFtZTogJ1lvdVR1YmUnLFxuICAgIHNob3J0TmFtZTogJ1lvdVR1YmUnLFxuICAgIGhvc3RQYXR0ZXJuczogWyd5b3V0dWJlLmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogZmFsc2UsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbJ05hdGl2ZSBTa2lwIGJ1dHRvbiBjbGljaycsICdQZXJtaXR0ZWQgcGxheWJhY2sgc3BlZWQtdXAnLCAnQXVkaW8gbXV0ZSBmYWxsYmFjaycsICdPdmVybGF5IGJhbm5lciBkaXNtaXNzYWwnXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdTZXJ2ZXItc2lkZSBzdGl0Y2hlZCAoU1NBSSkgYWRzIHdpdGhvdXQgcGxheWVyIHNraXAgY29udHJvbHMgb3IgRE9NIGFkIG1hcmtlcnMgY2Fubm90IGJlIHNraXBwZWQgY2xpZW50LXNpZGUuJyxcbiAgICAgICdOb24tc2tpcHBhYmxlIGJ1bXBlci9taWQtcm9sbCBhZHMgd2l0aG91dCBza2lwIGNvbnRyb2xzIHJlbHkgb24gc3BlZWQtdXAgKGlmIGVuYWJsZWQpIG9yIG11dGUgZmFsbGJhY2suJ1xuICAgIF1cbiAgfSxcbiAgcHJpbWV2aWRlbzoge1xuICAgIGlkOiAncHJpbWV2aWRlbycsXG4gICAgbmFtZTogJ0FtYXpvbiBQcmltZSBWaWRlbycsXG4gICAgc2hvcnROYW1lOiAnUHJpbWUgVmlkZW8nLFxuICAgIGhvc3RQYXR0ZXJuczogWydwcmltZXZpZGVvLmNvbScsICdhbWF6b24uY29tJywgJ2FtYXpvbi5pbicsICdhbWF6b24uY28udWsnLCAnYW1hem9uLmRlJywgJ2FtYXpvbi5jYScsICdhbWF6b24uY28uanAnXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbXG4gICAgICAgICdOYXRpdmUgU2tpcCBBZCAvIFNraXAgUHJvbW8gY2xpY2snLFxuICAgICAgICAnVk9EIGFkIHNwZWVkLXVwICh3aXRoIERSTSBzdGVwLWRvd24gZmFsbGJhY2spJyxcbiAgICAgICAgJ0NvdW50ZG93biAmIEhVRCBtYXJrZXIgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXG4gICAgICBdXG4gICAgfSxcbiAgICBsaW1pdGF0aW9uczogW1xuICAgICAgJ0xpdmUgUHJpbWUgY2hhbm5lbHMgLyBzcG9ydHMgcmVtYWluIHN0cmljdGx5IGF0IDEuMHggd2l0aCBtdXRlIGZhbGxiYWNrIG9ubHkuJyxcbiAgICAgICdEUk0tcHJvdGVjdGVkIG1hbmRhdG9yeSBhZCBicmVha3MgYXR0ZW1wdCBwZXJtaXR0ZWQgc3BlZWQtdXAgYW5kIGF1dG9tYXRpY2FsbHkgc3RlcCBkb3duIG9yIG11dGUgaWYgV2lkZXZpbmUgY2xhbXBzIHBsYXliYWNrUmF0ZS4nLFxuICAgICAgJ1NraXAgSW50cm8gLyBTa2lwIFJlY2FwIC8gTmV4dCBVcCBidXR0b25zIGFyZSBzdHJpY3RseSBleGNsdWRlZCBzbyBtYWluIGVwaXNvZGUgbmF2aWdhdGlvbiBpcyBuZXZlciBhbHRlcmVkLidcbiAgICBdXG4gIH0sXG4gIGppb2hvdHN0YXI6IHtcbiAgICBpZDogJ2ppb2hvdHN0YXInLFxuICAgIG5hbWU6ICdKaW9Ib3RzdGFyJyxcbiAgICBzaG9ydE5hbWU6ICdKaW9Ib3RzdGFyJyxcbiAgICBob3N0UGF0dGVybnM6IFsnaG90c3Rhci5jb20nLCAnamlvaG90c3Rhci5jb20nLCAnamlvY2luZW1hLmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0NsaWVudC1zaWRlIFNraXAgQWQgYnV0dG9uIGNsaWNrJyxcbiAgICAgICAgJ1ZPRCBhZCBzcGVlZC11cCAodXAgdG8gQ2hyb21lIDE2eCBsaW1pdCwgYXV0by1zdGVwcyBkb3duIGlmIERSTSBjbGFtcHMpJyxcbiAgICAgICAgJ0xpdmUgdnMgVk9EIGRpZmZlcmVudGlhdGlvbicsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIHNwb3J0cyAoZS5nLiwgY3JpY2tldCkgdXNlIFNlcnZlci1TaWRlIEFkIEluc2VydGlvbiAoU1NBSSkgYW5kIHJlbWFpbiBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjayBvbmx5LicsXG4gICAgICAnVk9EIGFkcyBhdHRlbXB0IHBsYXliYWNrUmF0ZSBhY2NlbGVyYXRpb24gdXAgdG8gQ2hyb21lIG1heCAoMTZ4KSBhbmQgYXV0b21hdGljYWxseSBzdGVwIGRvd24gb3IgZmFsbCBiYWNrIHRvIG11dGUgaWYgV2lkZXZpbmUgRFJNIHJlc3RyaWN0cyBzcGVlZCBjaGFuZ2VzLicsXG4gICAgICAnV2hlbiBIb3RzdGFyIFZPRCBicmVha3MgZXhwb3NlIG5vIFNraXAgQWQgYnV0dG9uLCBTdHJlYW1TaGllbGQgc3BlZWRzIHVwICh3aGVuIHBlcm1pdHRlZCkgYW5kIG11dGVzIHJhdGhlciB0aGFuIGJsb2NraW5nIERSTSBzdHJlYW1zLidcbiAgICBdXG4gIH0sXG4gIG5ldGZsaXg6IHtcbiAgICBpZDogJ25ldGZsaXgnLFxuICAgIG5hbWU6ICdOZXRmbGl4JyxcbiAgICBzaG9ydE5hbWU6ICdOZXRmbGl4JyxcbiAgICBob3N0UGF0dGVybnM6IFsnbmV0ZmxpeC5jb20nXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IGZhbHNlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiBmYWxzZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFsnQWNjZXNzaWJsZSBhZC10aWVyIGJhZGdlIGRldGVjdGlvbicsICdOYXRpdmUgU2tpcCBBZCBjbGljayBpZiBleHBvc2VkJywgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdOZXRmbGl4IGFkLXN1cHBvcnRlZCB0aWVyIHVzZXMgRFJNLWVuZm9yY2VkIGNvbW1lcmNpYWwgYnJlYWtzIHRoYXQgZ2VuZXJhbGx5IGRvIG5vdCBleHBvc2UgYSBTa2lwIEFkIGJ1dHRvbi4nLFxuICAgICAgJ0RSTSBwcmV2ZW50cyBzZWVraW5nIG9yIHBsYXliYWNrLXJhdGUgY2hhbmdlczsgbm9uLXNraXBwYWJsZSBicmVha3MgY2FuIG9ubHkgYmUgbXV0ZWQgYW5kIHRyYWNrZWQuJ1xuICAgIF1cbiAgfSxcbiAgc29ueWxpdjoge1xuICAgIGlkOiAnc29ueWxpdicsXG4gICAgbmFtZTogJ1NvbnkgTElWJyxcbiAgICBzaG9ydE5hbWU6ICdTb255IExJVicsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ3NvbnlsaXYuY29tJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiB0cnVlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiB0cnVlLFxuICAgICAgZHJtUHJvdGVjdGVkOiB0cnVlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogW1xuICAgICAgICAnSU1BL1ZBU1QgU2tpcCBBZCBjbGljaycsXG4gICAgICAgICdWT0QgYWQgc3BlZWQtdXAgKHdpdGggRFJNIHN0ZXAtZG93biAmIGNvb2xkb3duIHJlY292ZXJ5KScsXG4gICAgICAgICdDb3VudGRvd24gJiBzcGxpdC1IVUQgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ0xpdmUgc3BvcnRzIGd1YXJkICgxLjB4KScsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIHNwb3J0cyBTU0FJIHN0cmVhbXMgKGUuZy4gY3JpY2tldC9saXZlIGNoYW5uZWxzKSBzdGF5IHN0cmljdGx5IGF0IDEuMHggd2l0aCBtdXRlIGZhbGxiYWNrLicsXG4gICAgICAnVk9EIGFkcyBhdHRlbXB0IHBsYXliYWNrUmF0ZSBhY2NlbGVyYXRpb24gKHVwIHRvIDE2eC8zMHgpIGFuZCBzdGVwIGRvd24gb3IgZmFsbCBiYWNrIHRvIG11dGUgaWYgRFJNIHJlc3RyaWN0cyBzcGVlZC4nXG4gICAgXVxuICB9LFxuICB6ZWU1OiB7XG4gICAgaWQ6ICd6ZWU1JyxcbiAgICBuYW1lOiAnWkVFNScsXG4gICAgc2hvcnROYW1lOiAnWkVFNScsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ3plZTUuY29tJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiB0cnVlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiB0cnVlLFxuICAgICAgZHJtUHJvdGVjdGVkOiB0cnVlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogW1xuICAgICAgICAnSU1BL1ZBU1QgU2tpcCBBZCBjbGljaycsXG4gICAgICAgICdWT0QgYWQgc3BlZWQtdXAgKHdpdGggRFJNIHN0ZXAtZG93biAmIGNvb2xkb3duIHJlY292ZXJ5KScsXG4gICAgICAgICdDb3VudGRvd24gJiBzcGxpdC1IVUQgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ0xpdmUgVFYgZ3VhcmQgKDEuMHgpJyxcbiAgICAgICAgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXG4gICAgICBdXG4gICAgfSxcbiAgICBsaW1pdGF0aW9uczogW1xuICAgICAgJ0xpdmUgVFYgLyBjaGFubmVsIHN0cmVhbXMgc3RheSBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjay4nLFxuICAgICAgJ1ZPRCBhZHMgYXR0ZW1wdCBwbGF5YmFja1JhdGUgYWNjZWxlcmF0aW9uICh1cCB0byAxNngvMzB4KSBhbmQgc3RlcCBkb3duIG9yIGZhbGwgYmFjayB0byBtdXRlIGlmIERSTSByZXN0cmljdHMgc3BlZWQuJ1xuICAgIF1cbiAgfSxcbiAgaHVsdToge1xuICAgIGlkOiAnaHVsdScsXG4gICAgbmFtZTogJ0h1bHUnLFxuICAgIHNob3J0TmFtZTogJ0h1bHUnLFxuICAgIGhvc3RQYXR0ZXJuczogWydodWx1LmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0FkVW5pdCBjb3VudGRvd24gJiBwb2QgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ1ZPRCBhZCBzcGVlZC11cCAod2l0aCBEUk0gc3RlcC1kb3duICYgY29vbGRvd24gcmVjb3ZlcnkpJyxcbiAgICAgICAgJ05hdGl2ZSBTa2lwIGNsaWNrIHdoZW4gZXhwb3NlZCcsXG4gICAgICAgICdMaXZlIFRWIGd1YXJkICgxLjB4KScsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIFRWIHN0cmVhbXMgc3RheSBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjay4nLFxuICAgICAgJ1ZPRCBjb21tZXJjaWFsIHBvZHMgYXR0ZW1wdCBwZXJtaXR0ZWQgcGxheWJhY2tSYXRlIGFjY2VsZXJhdGlvbiBhbmQgc3RlcCBkb3duIG9yIG11dGUgaWYgV2lkZXZpbmUgZW5mb3JjZXMgMS4weC4nXG4gICAgXVxuICB9LFxuICBkaXNuZXlwbHVzOiB7XG4gICAgaWQ6ICdkaXNuZXlwbHVzJyxcbiAgICBuYW1lOiAnRGlzbmV5KycsXG4gICAgc2hvcnROYW1lOiAnRGlzbmV5KycsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ2Rpc25leXBsdXMuY29tJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiBmYWxzZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFsnU2hhZG93LURPTSBwbGF5ZXIgVUkgZGV0ZWN0aW9uJywgJ05hdGl2ZSBTa2lwIEFkIGNsaWNrIGlmIGV4cG9zZWQnLCAnQXVkaW8gbXV0ZSBmYWxsYmFjayddXG4gICAgfSxcbiAgICBsaW1pdGF0aW9uczogW1xuICAgICAgJ0Rpc25leSsgYWQtdGllciBicmVha3MgYXJlIERSTS1wcm90ZWN0ZWQgYW5kIHJhcmVseSBleHBvc2Ugc2tpcCBidXR0b25zOyBtdXRlIGZhbGxiYWNrIGlzIGFwcGxpZWQgZHVyaW5nIGFjdGl2ZSBhZCBpbmRpY2F0b3JzLidcbiAgICBdXG4gIH0sXG4gIGdlbmVyaWM6IHtcbiAgICBpZDogJ2dlbmVyaWMnLFxuICAgIG5hbWU6ICdHZW5lcmljIFZpZGVvIFBsYXllcicsXG4gICAgc2hvcnROYW1lOiAnR2VuZXJpYycsXG4gICAgaG9zdFBhdHRlcm5zOiBbXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IGZhbHNlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogW1xuICAgICAgICAnR29vZ2xlIElNQSAvIFZpZGVvLmpzIC8gSlcgUGxheWVyIC8gVkFTVCBVSSBkZXRlY3Rpb24nLFxuICAgICAgICAnTmF0aXZlIFNraXAgQWQgY2xpY2snLFxuICAgICAgICAnTm9uLURSTSBhZCBzcGVlZC11cCAodXAgdG8gMTZ4LzMweCknLFxuICAgICAgICAnQXVkaW8gbXV0ZSBmYWxsYmFjaydcbiAgICAgIF1cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnT25seSBhY3RzIG9uIHdlYnNpdGVzIHVzaW5nIHJlY29nbml6YWJsZSBhZCBmcmFtZXdvcmsgVUkgb3IgZXhwbGljaXQgU2tpcCBBZCBjb250cm9scy4nLFxuICAgICAgJ0N1c3RvbSBvYmZ1c2NhdGVkIHBsYXllcnMgd2l0aG91dCBzdGFuZGFyZCBhZCBtYXJrZXJzIGFyZSBsZWZ0IHVudG91Y2hlZCB0byBhdm9pZCBmYWxzZSBwb3NpdGl2ZXMuJ1xuICAgIF1cbiAgfVxufTtcblxuZXhwb3J0IGNvbnN0IE1FU1NBR0VfVFlQRVMgPSB7XG4gIEdFVF9UQUJfU1RBVFVTOiAnU1RSRUFNU0hJRUxEX0dFVF9UQUJfU1RBVFVTJyxcbiAgUkVQT1JUX1NUQVRVUzogJ1NUUkVBTVNISUVMRF9SRVBPUlRfU1RBVFVTJyxcbiAgUkVQT1JUX0FEX0VWRU5UOiAnU1RSRUFNU0hJRUxEX1JFUE9SVF9BRF9FVkVOVCcsXG4gIEdFVF9TRVRUSU5HUzogJ1NUUkVBTVNISUVMRF9HRVRfU0VUVElOR1MnLFxuICBVUERBVEVfU0VUVElOR1M6ICdTVFJFQU1TSElFTERfVVBEQVRFX1NFVFRJTkdTJyxcbiAgR0VUX1NUQVRTOiAnU1RSRUFNU0hJRUxEX0dFVF9TVEFUUycsXG4gIFJFU0VUX1NUQVRTOiAnU1RSRUFNU0hJRUxEX1JFU0VUX1NUQVRTJyxcbiAgUkVHSVNURVJfQ1VTVE9NX09SSUdJTjogJ1NUUkVBTVNISUVMRF9SRUdJU1RFUl9DVVNUT01fT1JJR0lOJyxcbiAgVU5SRUdJU1RFUl9DVVNUT01fT1JJR0lOOiAnU1RSRUFNU0hJRUxEX1VOUkVHSVNURVJfQ1VTVE9NX09SSUdJTicsXG4gIEdFVF9DVVNUT01fT1JJR0lOUzogJ1NUUkVBTVNISUVMRF9HRVRfQ1VTVE9NX09SSUdJTlMnLFxuICBHRVRfREVCVUdfTE9HUzogJ1NUUkVBTVNISUVMRF9HRVRfREVCVUdfTE9HUycsXG4gIENMRUFSX0RFQlVHX0xPR1M6ICdTVFJFQU1TSElFTERfQ0xFQVJfREVCVUdfTE9HUycsXG4gIFBJTkdfQ09OVEVOVDogJ1NUUkVBTVNISUVMRF9QSU5HX0NPTlRFTlQnLFxuICBGT1JDRV9SRVNDQU46ICdTVFJFQU1TSElFTERfRk9SQ0VfUkVTQ0FOJ1xufSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IFNUT1JBR0VfS0VZUyA9IHtcbiAgU0VUVElOR1M6ICdzdHJlYW1zaGllbGRfc2V0dGluZ3NfdjEnLFxuICBTVEFUUzogJ3N0cmVhbXNoaWVsZF9zdGF0c192MScsXG4gIENVU1RPTV9PUklHSU5TOiAnc3RyZWFtc2hpZWxkX2N1c3RvbV9vcmlnaW5zX3YxJ1xufSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IENPTlRFTlRfU0NSSVBUX1JFTF9QQVRIID0gJ2NvbnRlbnQvY29udGVudC1lbnRyeS5qcyc7XG5leHBvcnQgY29uc3QgQ09OVEVOVF9DU1NfUkVMX1BBVEggPSAnc3R5bGVzL292ZXJsYXkuY3NzJztcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZURlZmF1bHRQbGF0Zm9ybUNvbmZpZygpOiBSZWNvcmQ8UGxhdGZvcm1JZCwgUGxhdGZvcm1Vc2VyQ29uZmlnPiB7XG4gIGNvbnN0IG91dCA9IHt9IGFzIFJlY29yZDxQbGF0Zm9ybUlkLCBQbGF0Zm9ybVVzZXJDb25maWc+O1xuICAoT2JqZWN0LmtleXMoUExBVEZPUk1TKSBhcyBQbGF0Zm9ybUlkW10pLmZvckVhY2goKGlkKSA9PiB7XG4gICAgb3V0W2lkXSA9IHtcbiAgICAgIGVuYWJsZWQ6IHRydWUsXG4gICAgICBhdXRvSGFuZGxlOiB0cnVlLFxuICAgICAgYXV0b1NraXA6IHRydWUsXG4gICAgICBtdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzcGVlZFVwRmFsbGJhY2s6IFBMQVRGT1JNU1tpZF0uY2FwYWJpbGl0aWVzLnN1cHBvcnRzU3BlZWRVcFxuICAgIH07XG4gIH0pO1xuICByZXR1cm4gb3V0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlRGVmYXVsdFNldHRpbmdzKCk6IFN0cmVhbVNoaWVsZFNldHRpbmdzIHtcbiAgcmV0dXJuIHtcbiAgICBzZXR0aW5nc1ZlcnNpb246IDcsXG4gICAgZW5hYmxlZDogdHJ1ZSxcbiAgICBhdXRvSGFuZGxlOiB0cnVlLFxuICAgIGF1dG9Ta2lwOiB0cnVlLFxuICAgIG11dGVGYWxsYmFjazogdHJ1ZSxcbiAgICBzcGVlZFVwRmFsbGJhY2s6IHRydWUsIC8vIEFjY2VsZXJhdGVzIG5vbi1saXZlIGFkIHNlZ21lbnRzIHVwIHRvIENocm9taXVtJ3MgMTZ4IG1heGltdW0gcGxheWJhY2tSYXRlXG4gICAgc3BlZWRVcFJhdGU6IDE2LjAsXG4gICAgc2hvd092ZXJsYXk6IHRydWUsXG4gICAgbm90aWZpY2F0aW9uc0VuYWJsZWQ6IGZhbHNlLFxuICAgIHJlc3BlY3RMaXZlU3RyZWFtczogdHJ1ZSxcbiAgICBza2lwRGVsYXlNczogNTAsXG4gICAgZGVidWdMb2dnaW5nOiBmYWxzZSxcbiAgICBwbGF0Zm9ybXM6IGNyZWF0ZURlZmF1bHRQbGF0Zm9ybUNvbmZpZygpXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVEZWZhdWx0U3RhdHMoKTogU3RyZWFtU2hpZWxkU3RhdHMge1xuICByZXR1cm4ge1xuICAgIGFkc0RldGVjdGVkOiAwLFxuICAgIGFkc1NraXBwZWQ6IDAsXG4gICAgYWRzSGFuZGxlZE90aGVyOiAwLFxuICAgIGFkc05vdEhhbmRsZWQ6IDAsXG4gICAgYWRzTXV0ZWQ6IDAsXG4gICAgYWRzRmFzdEZvcndhcmRlZDogMCxcbiAgICBlc3RpbWF0ZWRUaW1lU2F2ZWRTZWNvbmRzOiAwLFxuICAgIGJ5UGxhdGZvcm06IHt9LFxuICAgIGxhc3RFdmVudDogbnVsbCxcbiAgICB1cGRhdGVkQXQ6IERhdGUubm93KClcbiAgfTtcbn1cbiIsICIvKipcbiAqIFN0cmVhbVNoaWVsZCBcdTIwMTQgQ2hyb21lIFN0b3JhZ2UgV3JhcHBlciB3aXRoIEluLU1lbW9yeSBUZXN0IEZhbGxiYWNrXG4gKi9cblxuY29uc3QgbWVtb3J5RmFsbGJhY2sgPSBuZXcgTWFwPHN0cmluZywgdW5rbm93bj4oKTtcblxuZnVuY3Rpb24gY2xvbmVTYWZlPFQ+KHZhbHVlOiBUKTogVCB7XG4gIGlmICh2YWx1ZSA9PT0gbnVsbCB8fCB0eXBlb2YgdmFsdWUgIT09ICdvYmplY3QnKSByZXR1cm4gdmFsdWU7XG4gIHRyeSB7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UoSlNPTi5zdHJpbmdpZnkodmFsdWUpKSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gdmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gaGFzQ2hyb21lTG9jYWxTdG9yYWdlKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gKFxuICAgIHR5cGVvZiBjaHJvbWUgIT09ICd1bmRlZmluZWQnICYmXG4gICAgQm9vbGVhbihjaHJvbWU/LnN0b3JhZ2U/LmxvY2FsKSAmJlxuICAgIHR5cGVvZiBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQgPT09ICdmdW5jdGlvbidcbiAgKTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHN0b3JhZ2VHZXQ8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBpZiAoIWhhc0Nocm9tZUxvY2FsU3RvcmFnZSgpKSB7XG4gICAgcmV0dXJuIG1lbW9yeUZhbGxiYWNrLmhhcyhrZXkpID8gY2xvbmVTYWZlKG1lbW9yeUZhbGxiYWNrLmdldChrZXkpIGFzIFQpIDogZGVmYXVsdFZhbHVlO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgIHRyeSB7XG4gICAgICBjaHJvbWUuc3RvcmFnZS5sb2NhbC5nZXQoW2tleV0sIChyZXN1bHQpID0+IHtcbiAgICAgICAgaWYgKGNocm9tZS5ydW50aW1lPy5sYXN0RXJyb3IpIHtcbiAgICAgICAgICByZXNvbHZlKGRlZmF1bHRWYWx1ZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChyZXN1bHQgJiYgT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eS5jYWxsKHJlc3VsdCwga2V5KSAmJiByZXN1bHRba2V5XSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgcmVzb2x2ZShyZXN1bHRba2V5XSBhcyBUKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXNvbHZlKGRlZmF1bHRWYWx1ZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmVzb2x2ZShkZWZhdWx0VmFsdWUpO1xuICAgIH1cbiAgfSk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzdG9yYWdlU2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICBpZiAoIWhhc0Nocm9tZUxvY2FsU3RvcmFnZSgpKSB7XG4gICAgbWVtb3J5RmFsbGJhY2suc2V0KGtleSwgY2xvbmVTYWZlKHZhbHVlKSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB7XG4gICAgdHJ5IHtcbiAgICAgIGNocm9tZS5zdG9yYWdlLmxvY2FsLnNldCh7IFtrZXldOiB2YWx1ZSB9LCAoKSA9PiB7XG4gICAgICAgIGlmIChjaHJvbWUucnVudGltZT8ubGFzdEVycm9yKSB7XG4gICAgICAgICAgcmVzb2x2ZShmYWxzZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHJlc29sdmUodHJ1ZSk7XG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJlc29sdmUoZmFsc2UpO1xuICAgIH1cbiAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBvblN0b3JhZ2VDaGFuZ2U8VD4oXG4gIGtleTogc3RyaW5nLFxuICBjYWxsYmFjazogKG5ld1ZhbHVlOiBUIHwgdW5kZWZpbmVkLCBvbGRWYWx1ZTogVCB8IHVuZGVmaW5lZCkgPT4gdm9pZFxuKTogKCkgPT4gdm9pZCB7XG4gIGlmICh0eXBlb2YgY2hyb21lID09PSAndW5kZWZpbmVkJyB8fCAhY2hyb21lPy5zdG9yYWdlPy5vbkNoYW5nZWQpIHtcbiAgICByZXR1cm4gKCkgPT4ge307XG4gIH1cbiAgY29uc3QgbGlzdGVuZXIgPSAoY2hhbmdlczogUmVjb3JkPHN0cmluZywgY2hyb21lLnN0b3JhZ2UuU3RvcmFnZUNoYW5nZT4sIGFyZWFOYW1lOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoYXJlYU5hbWUgIT09ICdsb2NhbCcpIHJldHVybjtcbiAgICBpZiAoY2hhbmdlcyAmJiBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwoY2hhbmdlcywga2V5KSkge1xuICAgICAgY2FsbGJhY2soY2hhbmdlc1trZXldLm5ld1ZhbHVlIGFzIFQgfCB1bmRlZmluZWQsIGNoYW5nZXNba2V5XS5vbGRWYWx1ZSBhcyBUIHwgdW5kZWZpbmVkKTtcbiAgICB9XG4gIH07XG4gIGNocm9tZS5zdG9yYWdlLm9uQ2hhbmdlZC5hZGRMaXN0ZW5lcihsaXN0ZW5lcik7XG4gIHJldHVybiAoKSA9PiB7XG4gICAgdHJ5IHtcbiAgICAgIGNocm9tZS5zdG9yYWdlLm9uQ2hhbmdlZC5yZW1vdmVMaXN0ZW5lcihsaXN0ZW5lcik7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBFeHRlbnNpb24gY29udGV4dCBtYXkgYmUgaW52YWxpZGF0ZWRcbiAgICB9XG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjbGVhck1lbW9yeVN0b3JhZ2UoKTogdm9pZCB7XG4gIG1lbW9yeUZhbGxiYWNrLmNsZWFyKCk7XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFBvcHVwIERhc2hib2FyZCBDb250cm9sbGVyXG4gKi9cbmltcG9ydCB0eXBlIHsgU2V0dGluZ3NQYXRjaCB9IGZyb20gJy4uL2NvcmUvc2V0dGluZ3MtbWFuYWdlcic7XG5pbXBvcnQge1xuICBBQ1RJT05TLFxuICBNRVNTQUdFX1RZUEVTLFxuICBQTEFURk9STVMsXG4gIFNUQVRFUyxcbiAgU1RPUkFHRV9LRVlTLFxuICBjcmVhdGVEZWZhdWx0U2V0dGluZ3Ncbn0gZnJvbSAnLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgeyBvblN0b3JhZ2VDaGFuZ2UgfSBmcm9tICcuLi9zaGFyZWQvc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7XG4gIEFkQWN0aW9uLFxuICBQbGF0Zm9ybUlkLFxuICBTdHJlYW1TaGllbGRTZXR0aW5ncyxcbiAgU3RyZWFtU2hpZWxkU3RhdHMsXG4gIFRhYlN0YXR1c1NuYXBzaG90XG59IGZyb20gJy4uL3NoYXJlZC90eXBlcyc7XG5cbmZ1bmN0aW9uIGJ5SWQ8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgcG9wdXAgZWxlbWVudCAjJHtpZH1gKTtcbiAgcmV0dXJuIGVsIGFzIFQ7XG59XG5cbmNvbnN0IGVscyA9IHtcbiAgcm9vdDogYnlJZDxIVE1MRGl2RWxlbWVudD4oJ3BvcHVwUm9vdCcpLFxuICBtYXN0ZXJUb2dnbGU6IGJ5SWQ8SFRNTElucHV0RWxlbWVudD4oJ21hc3RlclRvZ2dsZScpLFxuICBtYXN0ZXJTdGF0ZUxhYmVsOiBieUlkPEhUTUxQYXJhZ3JhcGhFbGVtZW50PignbWFzdGVyU3RhdGVMYWJlbCcpLFxuICBzaXRlTmFtZTogYnlJZDxIVE1MRGl2RWxlbWVudD4oJ3NpdGVOYW1lJyksXG4gIHNpdGVIb3N0OiBieUlkPEhUTUxEaXZFbGVtZW50Pignc2l0ZUhvc3QnKSxcbiAgYWRTdGF0ZUJhZGdlOiBieUlkPEhUTUxTcGFuRWxlbWVudD4oJ2FkU3RhdGVCYWRnZScpLFxuICBhZFN0YXRlQmFkZ2VUZXh0OiBieUlkPEhUTUxTcGFuRWxlbWVudD4oJ2FkU3RhdGVCYWRnZVRleHQnKSxcbiAgcGxheWVyU3RhdHVzOiBieUlkPEhUTUxEaXZFbGVtZW50PigncGxheWVyU3RhdHVzJyksXG4gIGFjdGlvblN0YXR1czogYnlJZDxIVE1MRGl2RWxlbWVudD4oJ2FjdGlvblN0YXR1cycpLFxuICBwbGF0Zm9ybU5vdGU6IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdwbGF0Zm9ybU5vdGUnKSxcbiAgcGxhdGZvcm1RdWlja1JvdzogYnlJZDxIVE1MRGl2RWxlbWVudD4oJ3BsYXRmb3JtUXVpY2tSb3cnKSxcbiAgcGxhdGZvcm1Ub2dnbGVMYWJlbDogYnlJZDxIVE1MU3BhbkVsZW1lbnQ+KCdwbGF0Zm9ybVRvZ2dsZUxhYmVsJyksXG4gIHBsYXRmb3JtVG9nZ2xlOiBieUlkPEhUTUxJbnB1dEVsZW1lbnQ+KCdwbGF0Zm9ybVRvZ2dsZScpLFxuICBnZW5lcmljRW5hYmxlUm93OiBieUlkPEhUTUxEaXZFbGVtZW50PignZ2VuZXJpY0VuYWJsZVJvdycpLFxuICBlbmFibGVHZW5lcmljU2l0ZUJ0bjogYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ2VuYWJsZUdlbmVyaWNTaXRlQnRuJyksXG4gIHN0YXREZXRlY3RlZDogYnlJZDxIVE1MRGl2RWxlbWVudD4oJ3N0YXREZXRlY3RlZCcpLFxuICBzdGF0U2tpcHBlZDogYnlJZDxIVE1MRGl2RWxlbWVudD4oJ3N0YXRTa2lwcGVkJyksXG4gIHN0YXRIYW5kbGVkT3RoZXI6IGJ5SWQ8SFRNTERpdkVsZW1lbnQ+KCdzdGF0SGFuZGxlZE90aGVyJyksXG4gIHN0YXROb3RIYW5kbGVkOiBieUlkPEhUTUxEaXZFbGVtZW50Pignc3RhdE5vdEhhbmRsZWQnKSxcbiAgc3RhdFRpbWVTYXZlZDogYnlJZDxIVE1MRGl2RWxlbWVudD4oJ3N0YXRUaW1lU2F2ZWQnKSxcbiAgbGFzdEV2ZW50VGV4dDogYnlJZDxIVE1MU3BhbkVsZW1lbnQ+KCdsYXN0RXZlbnRUZXh0JyksXG4gIGF1dG9IYW5kbGVUb2dnbGU6IGJ5SWQ8SFRNTElucHV0RWxlbWVudD4oJ2F1dG9IYW5kbGVUb2dnbGUnKSxcbiAgYXV0b1NraXBUb2dnbGU6IGJ5SWQ8SFRNTElucHV0RWxlbWVudD4oJ2F1dG9Ta2lwVG9nZ2xlJyksXG4gIG11dGVGYWxsYmFja1RvZ2dsZTogYnlJZDxIVE1MSW5wdXRFbGVtZW50PignbXV0ZUZhbGxiYWNrVG9nZ2xlJyksXG4gIHNwZWVkU2VsZWN0OiBieUlkPEhUTUxTZWxlY3RFbGVtZW50Pignc3BlZWRTZWxlY3QnKSxcbiAgb3ZlcmxheVRvZ2dsZTogYnlJZDxIVE1MSW5wdXRFbGVtZW50Pignb3ZlcmxheVRvZ2dsZScpLFxuICBvcGVuU2V0dGluZ3NCdG46IGJ5SWQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdvcGVuU2V0dGluZ3NCdG4nKSxcbiAgcmVzZXRTdGF0c0J0bjogYnlJZDxIVE1MQnV0dG9uRWxlbWVudD4oJ3Jlc2V0U3RhdHNCdG4nKVxufTtcblxubGV0IGN1cnJlbnRTZXR0aW5nczogU3RyZWFtU2hpZWxkU2V0dGluZ3MgPSBjcmVhdGVEZWZhdWx0U2V0dGluZ3MoKTtcbmxldCBhY3RpdmVUYWI6IGNocm9tZS50YWJzLlRhYiB8IG51bGwgPSBudWxsO1xubGV0IGFjdGl2ZVBsYXRmb3JtSWQ6IFBsYXRmb3JtSWQgfCBudWxsID0gbnVsbDtcbmxldCBwb2xsVGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuXG5mdW5jdGlvbiBzZW5kQmc8VCA9IFJlY29yZDxzdHJpbmcsIHVua25vd24+Pihtc2c6IFJlY29yZDxzdHJpbmcsIHVua25vd24+KTogUHJvbWlzZTxUIHwgbnVsbD4ge1xuICByZXR1cm4gbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHtcbiAgICB0cnkge1xuICAgICAgY2hyb21lLnJ1bnRpbWUuc2VuZE1lc3NhZ2UobXNnLCAocmVzcG9uc2UpID0+IHtcbiAgICAgICAgaWYgKGNocm9tZS5ydW50aW1lLmxhc3RFcnJvcikge1xuICAgICAgICAgIHJlc29sdmUobnVsbCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHJlc29sdmUoKHJlc3BvbnNlIGFzIFQpIHx8IG51bGwpO1xuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXNvbHZlKG51bGwpO1xuICAgIH1cbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHF1ZXJ5QWN0aXZlVGFiKCk6IFByb21pc2U8Y2hyb21lLnRhYnMuVGFiIHwgbnVsbD4ge1xuICByZXR1cm4gbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHtcbiAgICB0cnkge1xuICAgICAgY2hyb21lLnRhYnMucXVlcnkoeyBhY3RpdmU6IHRydWUsIGN1cnJlbnRXaW5kb3c6IHRydWUgfSwgKHRhYnMpID0+IHtcbiAgICAgICAgaWYgKGNocm9tZS5ydW50aW1lLmxhc3RFcnJvciB8fCAhdGFicz8ubGVuZ3RoKSB7XG4gICAgICAgICAgcmVzb2x2ZShudWxsKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgcmVzb2x2ZSh0YWJzWzBdKTtcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmVzb2x2ZShudWxsKTtcbiAgICB9XG4gIH0pO1xufVxuXG5mdW5jdGlvbiBxdWVyeVRhYkNvbnRlbnRTdGF0dXModGFiSWQ6IG51bWJlcik6IFByb21pc2U8VGFiU3RhdHVzU25hcHNob3QgfCBudWxsPiB7XG4gIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBtYXliZVByb21pc2UgPSBjaHJvbWUudGFicy5zZW5kTWVzc2FnZShcbiAgICAgICAgdGFiSWQsXG4gICAgICAgIHsgdHlwZTogTUVTU0FHRV9UWVBFUy5HRVRfVEFCX1NUQVRVUyB9LFxuICAgICAgICAocmVzPzogeyBvaz86IGJvb2xlYW47IHN0YXR1cz86IFRhYlN0YXR1c1NuYXBzaG90IH0pID0+IHtcbiAgICAgICAgICBpZiAoY2hyb21lLnJ1bnRpbWUubGFzdEVycm9yIHx8ICFyZXM/Lm9rIHx8ICFyZXMuc3RhdHVzKSB7XG4gICAgICAgICAgICByZXNvbHZlKG51bGwpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgICByZXNvbHZlKHJlcy5zdGF0dXMpO1xuICAgICAgICB9XG4gICAgICApIGFzIHVua25vd247XG4gICAgICBpZiAobWF5YmVQcm9taXNlICYmIHR5cGVvZiAobWF5YmVQcm9taXNlIGFzIFByb21pc2U8dW5rbm93bj4pLmNhdGNoID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgIChtYXliZVByb21pc2UgYXMgUHJvbWlzZTx1bmtub3duPikuY2F0Y2goKCkgPT4gcmVzb2x2ZShudWxsKSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXNvbHZlKG51bGwpO1xuICAgIH1cbiAgfSk7XG59XG5cbmludGVyZmFjZSBJbmZlcnJlZFNpdGUge1xuICBzdXBwb3J0ZWRCdWlsdEluOiBib29sZWFuO1xuICB3ZWJQYWdlOiBib29sZWFuO1xuICBpZD86IFBsYXRmb3JtSWQ7XG4gIG5hbWU/OiBzdHJpbmc7XG4gIGhvc3RuYW1lOiBzdHJpbmc7XG4gIG9yaWdpbj86IHN0cmluZztcbn1cblxuZnVuY3Rpb24gaW5mZXJQbGF0Zm9ybUZyb21VcmwodXJsU3RyOiBzdHJpbmcpOiBJbmZlcnJlZFNpdGUge1xuICB0cnkge1xuICAgIGNvbnN0IHVybCA9IG5ldyBVUkwodXJsU3RyKTtcbiAgICBpZiAodXJsLnByb3RvY29sICE9PSAnaHR0cDonICYmIHVybC5wcm90b2NvbCAhPT0gJ2h0dHBzOicpIHtcbiAgICAgIHJldHVybiB7IHN1cHBvcnRlZEJ1aWx0SW46IGZhbHNlLCB3ZWJQYWdlOiBmYWxzZSwgaG9zdG5hbWU6IHVybC5wcm90b2NvbC5yZXBsYWNlKCc6JywgJycpIH07XG4gICAgfVxuICAgIGNvbnN0IGhvc3QgPSB1cmwuaG9zdG5hbWUudG9Mb3dlckNhc2UoKTtcbiAgICBjb25zdCBwYXRoID0gdXJsLnBhdGhuYW1lO1xuICAgIGlmICgvKF58XFwuKXlvdXR1YmVcXC5jb20kLy50ZXN0KGhvc3QpKSByZXR1cm4geyBzdXBwb3J0ZWRCdWlsdEluOiB0cnVlLCB3ZWJQYWdlOiB0cnVlLCBpZDogJ3lvdXR1YmUnLCBuYW1lOiAnWW91VHViZScsIGhvc3RuYW1lOiBob3N0IH07XG4gICAgaWYgKC8oXnxcXC4pcHJpbWV2aWRlb1xcLmNvbSQvLnRlc3QoaG9zdCkgfHwgKC8oXnxcXC4pYW1hem9uXFwuLy50ZXN0KGhvc3QpICYmIC9eXFwvKD86LVxcL1teL10rXFwvKT8oPzpncFxcL3ZpZGVvfEFtYXpvbi1WaWRlbykvaS50ZXN0KHBhdGgpKSkge1xuICAgICAgcmV0dXJuIHsgc3VwcG9ydGVkQnVpbHRJbjogdHJ1ZSwgd2ViUGFnZTogdHJ1ZSwgaWQ6ICdwcmltZXZpZGVvJywgbmFtZTogJ0FtYXpvbiBQcmltZSBWaWRlbycsIGhvc3RuYW1lOiBob3N0IH07XG4gICAgfVxuICAgIGlmICgvKF58XFwuKShob3RzdGFyfGppb2hvdHN0YXJ8amlvY2luZW1hKVxcLmNvbSQvLnRlc3QoaG9zdCkpIHJldHVybiB7IHN1cHBvcnRlZEJ1aWx0SW46IHRydWUsIHdlYlBhZ2U6IHRydWUsIGlkOiAnamlvaG90c3RhcicsIG5hbWU6ICdKaW9Ib3RzdGFyJywgaG9zdG5hbWU6IGhvc3QgfTtcbiAgICBpZiAoLyhefFxcLiluZXRmbGl4XFwuY29tJC8udGVzdChob3N0KSkgcmV0dXJuIHsgc3VwcG9ydGVkQnVpbHRJbjogdHJ1ZSwgd2ViUGFnZTogdHJ1ZSwgaWQ6ICduZXRmbGl4JywgbmFtZTogJ05ldGZsaXgnLCBob3N0bmFtZTogaG9zdCB9O1xuICAgIGlmICgvKF58XFwuKXNvbnlsaXZcXC5jb20kLy50ZXN0KGhvc3QpKSByZXR1cm4geyBzdXBwb3J0ZWRCdWlsdEluOiB0cnVlLCB3ZWJQYWdlOiB0cnVlLCBpZDogJ3NvbnlsaXYnLCBuYW1lOiAnU29ueSBMSVYnLCBob3N0bmFtZTogaG9zdCB9O1xuICAgIGlmICgvKF58XFwuKXplZTVcXC5jb20kLy50ZXN0KGhvc3QpKSByZXR1cm4geyBzdXBwb3J0ZWRCdWlsdEluOiB0cnVlLCB3ZWJQYWdlOiB0cnVlLCBpZDogJ3plZTUnLCBuYW1lOiAnWkVFNScsIGhvc3RuYW1lOiBob3N0IH07XG4gICAgaWYgKC8oXnxcXC4paHVsdVxcLmNvbSQvLnRlc3QoaG9zdCkpIHJldHVybiB7IHN1cHBvcnRlZEJ1aWx0SW46IHRydWUsIHdlYlBhZ2U6IHRydWUsIGlkOiAnaHVsdScsIG5hbWU6ICdIdWx1JywgaG9zdG5hbWU6IGhvc3QgfTtcbiAgICBpZiAoLyhefFxcLilkaXNuZXlwbHVzXFwuY29tJC8udGVzdChob3N0KSkgcmV0dXJuIHsgc3VwcG9ydGVkQnVpbHRJbjogdHJ1ZSwgd2ViUGFnZTogdHJ1ZSwgaWQ6ICdkaXNuZXlwbHVzJywgbmFtZTogJ0Rpc25leSsnLCBob3N0bmFtZTogaG9zdCB9O1xuICAgIHJldHVybiB7IHN1cHBvcnRlZEJ1aWx0SW46IGZhbHNlLCB3ZWJQYWdlOiB0cnVlLCBpZDogJ2dlbmVyaWMnLCBuYW1lOiBob3N0LnJlcGxhY2UoL153d3dcXC4vLCAnJyksIGhvc3RuYW1lOiBob3N0LCBvcmlnaW46IHVybC5vcmlnaW4gfTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHsgc3VwcG9ydGVkQnVpbHRJbjogZmFsc2UsIHdlYlBhZ2U6IGZhbHNlLCBob3N0bmFtZTogJ0Jyb3dzZXIgcGFnZScgfTtcbiAgfVxufVxuXG5mdW5jdGlvbiBmb3JtYXREdXJhdGlvbihzZWNvbmRzOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBzID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChOdW1iZXIoc2Vjb25kcykgfHwgMCkpO1xuICBpZiAocyA8IDYwKSByZXR1cm4gYH4ke3N9cyAoZXN0LilgO1xuICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcihzIC8gNjApO1xuICBjb25zdCByZW1TID0gcyAlIDYwO1xuICBpZiAobWlucyA8IDYwKSByZXR1cm4gcmVtUyA+IDAgPyBgfiR7bWluc31tICR7cmVtU31zIChlc3QuKWAgOiBgfiR7bWluc31tIChlc3QuKWA7XG4gIGNvbnN0IGhycyA9IE1hdGguZmxvb3IobWlucyAvIDYwKTtcbiAgY29uc3QgcmVtTSA9IG1pbnMgJSA2MDtcbiAgcmV0dXJuIGB+JHtocnN9aCAke3JlbU19bSAoZXN0LilgO1xufVxuXG5mdW5jdGlvbiBmb3JtYXRSZWxhdGl2ZVRpbWUodHM6IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IGRpZmZTZWMgPSBNYXRoLm1heCgwLCBNYXRoLmZsb29yKChEYXRlLm5vdygpIC0gdHMpIC8gMTAwMCkpO1xuICBpZiAoZGlmZlNlYyA8IDEwKSByZXR1cm4gJ2p1c3Qgbm93JztcbiAgaWYgKGRpZmZTZWMgPCA2MCkgcmV0dXJuIGAke2RpZmZTZWN9cyBhZ29gO1xuICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcihkaWZmU2VjIC8gNjApO1xuICBpZiAobWlucyA8IDYwKSByZXR1cm4gYCR7bWluc31tIGFnb2A7XG4gIGNvbnN0IGhycyA9IE1hdGguZmxvb3IobWlucyAvIDYwKTtcbiAgcmV0dXJuIGhycyA8IDI0ID8gYCR7aHJzfWggYWdvYCA6IGAke01hdGguZmxvb3IoaHJzIC8gMjQpfWQgYWdvYDtcbn1cblxuZnVuY3Rpb24gZm9ybWF0QWN0aW9uTGFiZWwoYWN0aW9uOiBBZEFjdGlvbik6IHN0cmluZyB7XG4gIHN3aXRjaCAoYWN0aW9uKSB7XG4gICAgY2FzZSBBQ1RJT05TLkNMSUNLSU5HX1NLSVA6IHJldHVybiAnQ2xpY2tpbmcgU2tpcFx1MjAyNic7XG4gICAgY2FzZSBBQ1RJT05TLlNLSVBfVkVSSUZJRUQ6IHJldHVybiAnU2tpcCBWZXJpZmllZCc7XG4gICAgY2FzZSBBQ1RJT05TLldBSVRJTkdfRk9SX1NLSVA6IHJldHVybiAnV2FpdGluZyBmb3IgU2tpcCc7XG4gICAgY2FzZSBBQ1RJT05TLkZBU1RfRk9SV0FSREVEOiByZXR1cm4gJ1NwZWVkaW5nIFVwIEFkJztcbiAgICBjYXNlIEFDVElPTlMuTVVURUQ6IHJldHVybiAnTXV0ZWQgQWQnO1xuICAgIGNhc2UgQUNUSU9OUy5TS0lQX0FORF9NVVRFOiByZXR1cm4gJ011dGVkIFx1MDBCNyBXYWl0aW5nJztcbiAgICBjYXNlIEFDVElPTlMuVU5TVVBQT1JURUQ6IHJldHVybiAnVW5zdXBwb3J0ZWQgQWQnO1xuICAgIGNhc2UgQUNUSU9OUy5VTkhBTkRMRUQ6IHJldHVybiAnTm90IEhhbmRsZWQnO1xuICAgIGNhc2UgQUNUSU9OUy5SRVNUT1JFRDogcmV0dXJuICdQbGF5YmFjayBSZXN0b3JlZCc7XG4gICAgZGVmYXVsdDogcmV0dXJuICdTdGFuZGJ5JztcbiAgfVxufVxuXG5mdW5jdGlvbiByZW5kZXJTZXR0aW5ncyhzZXR0aW5nczogU3RyZWFtU2hpZWxkU2V0dGluZ3MpOiB2b2lkIHtcbiAgY3VycmVudFNldHRpbmdzID0gc2V0dGluZ3M7XG4gIGVscy5tYXN0ZXJUb2dnbGUuY2hlY2tlZCA9IHNldHRpbmdzLmVuYWJsZWQ7XG4gIGVscy5hdXRvSGFuZGxlVG9nZ2xlLmNoZWNrZWQgPSBzZXR0aW5ncy5hdXRvSGFuZGxlO1xuICBlbHMuYXV0b1NraXBUb2dnbGUuY2hlY2tlZCA9IHNldHRpbmdzLmF1dG9Ta2lwO1xuICBlbHMubXV0ZUZhbGxiYWNrVG9nZ2xlLmNoZWNrZWQgPSBzZXR0aW5ncy5tdXRlRmFsbGJhY2s7XG4gIGlmICghc2V0dGluZ3Muc3BlZWRVcEZhbGxiYWNrKSB7XG4gICAgZWxzLnNwZWVkU2VsZWN0LnZhbHVlID0gJ29mZic7XG4gIH0gZWxzZSB7XG4gICAgY29uc3QgYWxsb3dlZCA9IFsnMicsICc0JywgJzgnLCAnMTInLCAnMTYnLCAnMjAnLCAnMjUnLCAnMzAnXTtcbiAgICBjb25zdCBjbG9zZXN0ID0gYWxsb3dlZC5yZWR1Y2UoKHByZXYsIGN1cikgPT5cbiAgICAgIE1hdGguYWJzKE51bWJlcihjdXIpIC0gc2V0dGluZ3Muc3BlZWRVcFJhdGUpIDwgTWF0aC5hYnMoTnVtYmVyKHByZXYpIC0gc2V0dGluZ3Muc3BlZWRVcFJhdGUpID8gY3VyIDogcHJldlxuICAgICk7XG4gICAgZWxzLnNwZWVkU2VsZWN0LnZhbHVlID0gY2xvc2VzdDtcbiAgfVxuICBlbHMub3ZlcmxheVRvZ2dsZS5jaGVja2VkID0gc2V0dGluZ3Muc2hvd092ZXJsYXk7XG5cbiAgZWxzLm1hc3RlclN0YXRlTGFiZWwudGV4dENvbnRlbnQgPSBzZXR0aW5ncy5lbmFibGVkID8gJ0FjdGl2ZSAmIG1vbml0b3JpbmcnIDogJ1BhdXNlZCBnbG9iYWxseSc7XG4gIGVscy5yb290LmNsYXNzTGlzdC50b2dnbGUoJ2Rpc2FibGVkLXNoZWxsJywgIXNldHRpbmdzLmVuYWJsZWQpO1xuXG4gIGlmIChhY3RpdmVQbGF0Zm9ybUlkICYmIHNldHRpbmdzLnBsYXRmb3Jtc1thY3RpdmVQbGF0Zm9ybUlkXSkge1xuICAgIGVscy5wbGF0Zm9ybVRvZ2dsZS5jaGVja2VkID0gc2V0dGluZ3MucGxhdGZvcm1zW2FjdGl2ZVBsYXRmb3JtSWRdLmVuYWJsZWQ7XG4gIH1cbn1cblxuZnVuY3Rpb24gcmVuZGVyU3RhdHMoc3RhdHM6IFN0cmVhbVNoaWVsZFN0YXRzIHwgdW5kZWZpbmVkKTogdm9pZCB7XG4gIGlmICghc3RhdHMpIHJldHVybjtcbiAgZWxzLnN0YXREZXRlY3RlZC50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0cy5hZHNEZXRlY3RlZCB8fCAwKTtcbiAgZWxzLnN0YXRTa2lwcGVkLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLmFkc1NraXBwZWQgfHwgMCk7XG4gIGVscy5zdGF0SGFuZGxlZE90aGVyLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLmFkc0hhbmRsZWRPdGhlciB8fCAwKTtcbiAgZWxzLnN0YXROb3RIYW5kbGVkLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLmFkc05vdEhhbmRsZWQgfHwgMCk7XG4gIGVscy5zdGF0VGltZVNhdmVkLnRleHRDb250ZW50ID0gZm9ybWF0RHVyYXRpb24oc3RhdHMuZXN0aW1hdGVkVGltZVNhdmVkU2Vjb25kcyB8fCAwKTtcblxuICBpZiAoc3RhdHMubGFzdEV2ZW50KSB7XG4gICAgY29uc3QgZXZ0ID0gc3RhdHMubGFzdEV2ZW50O1xuICAgIGNvbnN0IGxhYmVsczogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgICAgIEFEX0RFVEVDVEVEOiAnRGV0ZWN0ZWQgYWQnLFxuICAgICAgQURfU0tJUFBFRDogJ1ZlcmlmaWVkIHNraXAnLFxuICAgICAgQURfSEFORExFRF9PVEhFUjogZXZ0Lm1lY2hhbmlzbSA9PT0gJ3NwZWVkLXVwJyA/ICdBY2NlbGVyYXRlZCBhZCcgOiAnTXV0ZWQgYWQnLFxuICAgICAgQURfTk9UX0hBTkRMRUQ6ICdBZCBub3QgaGFuZGxlZCcsXG4gICAgICBUSU1FX1NBVkVEX0FESlVTVDogJ0NvbXBsZXRlZCBhZCdcbiAgICB9O1xuICAgIGNvbnN0IHZlcmIgPSBsYWJlbHNbZXZ0LmtpbmRdIHx8ICdBZCBldmVudCc7XG4gICAgZWxzLmxhc3RFdmVudFRleHQudGV4dENvbnRlbnQgPSBgJHt2ZXJifSBvbiAke2V2dC5wbGF0Zm9ybU5hbWV9IFx1MDBCNyAke2Zvcm1hdFJlbGF0aXZlVGltZShldnQudGltZXN0YW1wKX1gO1xuICB9IGVsc2Uge1xuICAgIGVscy5sYXN0RXZlbnRUZXh0LnRleHRDb250ZW50ID0gJ05vIGFkIGV2ZW50cyB5ZXQnO1xuICB9XG59XG5cbmZ1bmN0aW9uIHNldEJhZGdlKHZhcmlhbnQ6ICcnIHwgJ3N1Y2Nlc3MnIHwgJ2FjdGl2ZScgfCAnd2FybmluZycgfCAnaW5mbycsIGxhYmVsOiBzdHJpbmcsIHB1bHNlOiBib29sZWFuKTogdm9pZCB7XG4gIGVscy5hZFN0YXRlQmFkZ2UuY2xhc3NOYW1lID0gJ2JhZGdlJztcbiAgaWYgKHZhcmlhbnQpIGVscy5hZFN0YXRlQmFkZ2UuY2xhc3NMaXN0LmFkZChgYmFkZ2UtJHt2YXJpYW50fWApO1xuICBjb25zdCBkb3QgPSBlbHMuYWRTdGF0ZUJhZGdlLnF1ZXJ5U2VsZWN0b3IoJy5iYWRnZS1kb3QnKTtcbiAgZG90Py5jbGFzc0xpc3QudG9nZ2xlKCdwdWxzZScsIHB1bHNlKTtcbiAgZWxzLmFkU3RhdGVCYWRnZVRleHQudGV4dENvbnRlbnQgPSBsYWJlbDtcbn1cblxuZnVuY3Rpb24gcmVuZGVyVGFiU3RhdGUodGFiOiBjaHJvbWUudGFicy5UYWIgfCBudWxsLCBzdGF0dXM6IFRhYlN0YXR1c1NuYXBzaG90IHwgbnVsbCk6IHZvaWQge1xuICBpZiAoIXRhYj8udXJsKSB7XG4gICAgZWxzLnNpdGVOYW1lLnRleHRDb250ZW50ID0gJ05vIEFjdGl2ZSBUYWInO1xuICAgIGVscy5zaXRlSG9zdC50ZXh0Q29udGVudCA9ICdcdTIwMTQnO1xuICAgIGVscy5wbGF5ZXJTdGF0dXMudGV4dENvbnRlbnQgPSAnVW5hdmFpbGFibGUnO1xuICAgIGVscy5hY3Rpb25TdGF0dXMudGV4dENvbnRlbnQgPSAnTm9uZSc7XG4gICAgc2V0QmFkZ2UoJycsICdJZGxlJywgZmFsc2UpO1xuICAgIGVscy5wbGF0Zm9ybU5vdGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgZWxzLnBsYXRmb3JtUXVpY2tSb3cuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgZWxzLmdlbmVyaWNFbmFibGVSb3cuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgcmV0dXJuO1xuICB9XG5cbiAgY29uc3QgaW5mZXJyZWQgPSBpbmZlclBsYXRmb3JtRnJvbVVybCh0YWIudXJsKTtcbiAgZWxzLnNpdGVIb3N0LnRleHRDb250ZW50ID0gaW5mZXJyZWQuaG9zdG5hbWU7XG5cbiAgaWYgKCFpbmZlcnJlZC53ZWJQYWdlKSB7XG4gICAgZWxzLnNpdGVOYW1lLnRleHRDb250ZW50ID0gJ0Jyb3dzZXIgU3lzdGVtIFBhZ2UnO1xuICAgIGVscy5wbGF5ZXJTdGF0dXMudGV4dENvbnRlbnQgPSAnTm90IGFwcGxpY2FibGUnO1xuICAgIGVscy5hY3Rpb25TdGF0dXMudGV4dENvbnRlbnQgPSAnTm9uZSc7XG4gICAgc2V0QmFkZ2UoJycsICdJbmFjdGl2ZScsIGZhbHNlKTtcbiAgICBlbHMucGxhdGZvcm1Ob3RlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGVscy5wbGF0Zm9ybVF1aWNrUm93LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGVscy5nZW5lcmljRW5hYmxlUm93LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIGlmIChzdGF0dXMpIHtcbiAgICBhY3RpdmVQbGF0Zm9ybUlkID0gc3RhdHVzLnBsYXRmb3JtSWQ7XG4gICAgY29uc3QgbWV0YSA9IFBMQVRGT1JNU1thY3RpdmVQbGF0Zm9ybUlkXTtcbiAgICBlbHMuc2l0ZU5hbWUudGV4dENvbnRlbnQgPSBzdGF0dXMucGxhdGZvcm1OYW1lIHx8IG1ldGEubmFtZTtcbiAgICBlbHMucGxheWVyU3RhdHVzLnRleHRDb250ZW50ID0gc3RhdHVzLnBsYXllckRldGVjdGVkID8gYCR7bWV0YS5zaG9ydE5hbWV9IFx1MDBCNyBQbGF5ZXIgQWN0aXZlYCA6IGAke21ldGEuc2hvcnROYW1lfSBcdTAwQjcgTm8gUGxheWVyYDtcbiAgICBlbHMuYWN0aW9uU3RhdHVzLnRleHRDb250ZW50ID0gZm9ybWF0QWN0aW9uTGFiZWwoc3RhdHVzLmFjdGlvbik7XG5cbiAgICBpZiAoIWN1cnJlbnRTZXR0aW5ncy5lbmFibGVkIHx8ICFzdGF0dXMuZW5hYmxlZCkge1xuICAgICAgc2V0QmFkZ2UoJ3dhcm5pbmcnLCAnUGF1c2VkJywgZmFsc2UpO1xuICAgIH0gZWxzZSBpZiAoc3RhdHVzLnN0YXRlID09PSBTVEFURVMuVU5TVVBQT1JURUQpIHtcbiAgICAgIHNldEJhZGdlKCd3YXJuaW5nJywgJ1Vuc3VwcG9ydGVkIEFkJywgZmFsc2UpO1xuICAgIH0gZWxzZSBpZiAoc3RhdHVzLmFkQWN0aXZlKSB7XG4gICAgICBjb25zdCBjZCA9IHN0YXR1cy5hZEluZm8/LmNvdW50ZG93blNlY29uZHMgPyBgICgke01hdGguY2VpbChzdGF0dXMuYWRJbmZvLmNvdW50ZG93blNlY29uZHMpfXMpYCA6ICcnO1xuICAgICAgc2V0QmFkZ2UoJ2FjdGl2ZScsIHN0YXR1cy5zdGF0ZSA9PT0gU1RBVEVTLkFEX1NLSVBfQVZBSUxBQkxFID8gJ1NraXAgQXZhaWxhYmxlJyA6IGBBZCBBY3RpdmUke2NkfWAsIHRydWUpO1xuICAgIH0gZWxzZSBpZiAoc3RhdHVzLnBsYXllckRldGVjdGVkKSB7XG4gICAgICBzZXRCYWRnZSgnc3VjY2VzcycsICdDb250ZW50IFBsYXlpbmcnLCBmYWxzZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNldEJhZGdlKCdpbmZvJywgJ1BsYXRmb3JtIFJlYWR5JywgZmFsc2UpO1xuICAgIH1cblxuICAgIGlmIChzdGF0dXMuYWRJbmZvPy51bnN1cHBvcnRlZFJlYXNvbikge1xuICAgICAgZWxzLnBsYXRmb3JtTm90ZS50ZXh0Q29udGVudCA9IHN0YXR1cy5hZEluZm8udW5zdXBwb3J0ZWRSZWFzb247XG4gICAgICBlbHMucGxhdGZvcm1Ob3RlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICBlbHMucGxhdGZvcm1Ob3RlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIGVscy5wbGF0Zm9ybVRvZ2dsZUxhYmVsLnRleHRDb250ZW50ID0gYEVuYWJsZSBvbiAke21ldGEuc2hvcnROYW1lfWA7XG4gICAgZWxzLnBsYXRmb3JtVG9nZ2xlLmNoZWNrZWQgPSBCb29sZWFuKGN1cnJlbnRTZXR0aW5ncy5wbGF0Zm9ybXNbYWN0aXZlUGxhdGZvcm1JZF0/LmVuYWJsZWQpO1xuICAgIGVscy5wbGF0Zm9ybVF1aWNrUm93LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGVscy5nZW5lcmljRW5hYmxlUm93LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIGVscy5wbGF0Zm9ybU5vdGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgaWYgKGluZmVycmVkLnN1cHBvcnRlZEJ1aWx0SW4gJiYgaW5mZXJyZWQuaWQpIHtcbiAgICBhY3RpdmVQbGF0Zm9ybUlkID0gaW5mZXJyZWQuaWQ7XG4gICAgY29uc3QgbWV0YSA9IFBMQVRGT1JNU1thY3RpdmVQbGF0Zm9ybUlkXTtcbiAgICBlbHMuc2l0ZU5hbWUudGV4dENvbnRlbnQgPSBtZXRhLm5hbWU7XG4gICAgZWxzLnBsYXllclN0YXR1cy50ZXh0Q29udGVudCA9ICdSZWxvYWQgdGFiIHRvIGF0dGFjaCc7XG4gICAgZWxzLmFjdGlvblN0YXR1cy50ZXh0Q29udGVudCA9ICdTdGFuZGJ5JztcbiAgICBzZXRCYWRnZSgnaW5mbycsICdTdXBwb3J0ZWQnLCBmYWxzZSk7XG4gICAgZWxzLnBsYXRmb3JtVG9nZ2xlTGFiZWwudGV4dENvbnRlbnQgPSBgRW5hYmxlIG9uICR7bWV0YS5zaG9ydE5hbWV9YDtcbiAgICBlbHMucGxhdGZvcm1Ub2dnbGUuY2hlY2tlZCA9IEJvb2xlYW4oY3VycmVudFNldHRpbmdzLnBsYXRmb3Jtc1thY3RpdmVQbGF0Zm9ybUlkXT8uZW5hYmxlZCk7XG4gICAgZWxzLnBsYXRmb3JtUXVpY2tSb3cuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgZWxzLmdlbmVyaWNFbmFibGVSb3cuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH0gZWxzZSB7XG4gICAgYWN0aXZlUGxhdGZvcm1JZCA9ICdnZW5lcmljJztcbiAgICBlbHMuc2l0ZU5hbWUudGV4dENvbnRlbnQgPSBpbmZlcnJlZC5uYW1lIHx8IGluZmVycmVkLmhvc3RuYW1lO1xuICAgIGVscy5wbGF5ZXJTdGF0dXMudGV4dENvbnRlbnQgPSAnTm90IGVuYWJsZWQgb24gc2l0ZSc7XG4gICAgZWxzLmFjdGlvblN0YXR1cy50ZXh0Q29udGVudCA9ICdTdGFuZGJ5JztcbiAgICBzZXRCYWRnZSgnJywgJ0dlbmVyaWMgU2l0ZScsIGZhbHNlKTtcbiAgICBlbHMucGxhdGZvcm1RdWlja1Jvdy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBlbHMuZ2VuZXJpY0VuYWJsZVJvdy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiByZWZyZXNoTGl2ZVN0YXR1cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgYWN0aXZlVGFiID0gYXdhaXQgcXVlcnlBY3RpdmVUYWIoKTtcbiAgaWYgKCFhY3RpdmVUYWI/LmlkIHx8ICFhY3RpdmVUYWIudXJsKSB7XG4gICAgcmVuZGVyVGFiU3RhdGUobnVsbCwgbnVsbCk7XG4gICAgcmV0dXJuO1xuICB9XG4gIGNvbnN0IGluZmVycmVkID0gaW5mZXJQbGF0Zm9ybUZyb21VcmwoYWN0aXZlVGFiLnVybCk7XG4gIGlmICghaW5mZXJyZWQud2ViUGFnZSkge1xuICAgIHJlbmRlclRhYlN0YXRlKGFjdGl2ZVRhYiwgbnVsbCk7XG4gICAgcmV0dXJuO1xuICB9XG4gIGxldCBzdGF0dXMgPSBhd2FpdCBxdWVyeVRhYkNvbnRlbnRTdGF0dXMoYWN0aXZlVGFiLmlkKTtcbiAgaWYgKCFzdGF0dXMpIHtcbiAgICBjb25zdCBiZyA9IGF3YWl0IHNlbmRCZzx7IG9rOiBib29sZWFuOyBzdGF0dXM/OiBUYWJTdGF0dXNTbmFwc2hvdCB9Pih7XG4gICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9UQUJfU1RBVFVTLFxuICAgICAgdGFiSWQ6IGFjdGl2ZVRhYi5pZFxuICAgIH0pO1xuICAgIHN0YXR1cyA9IGJnPy5zdGF0dXMgfHwgbnVsbDtcbiAgfVxuICByZW5kZXJUYWJTdGF0ZShhY3RpdmVUYWIsIHN0YXR1cyk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBhdGNoU2V0dGluZ3MocGF0Y2g6IFNldHRpbmdzUGF0Y2gpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgcmVzID0gYXdhaXQgc2VuZEJnPHsgb2s6IGJvb2xlYW47IHNldHRpbmdzPzogU3RyZWFtU2hpZWxkU2V0dGluZ3MgfT4oe1xuICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuVVBEQVRFX1NFVFRJTkdTLFxuICAgIHBhdGNoXG4gIH0pO1xuICBpZiAocmVzPy5zZXR0aW5ncykge1xuICAgIHJlbmRlclNldHRpbmdzKHJlcy5zZXR0aW5ncyk7XG4gIH1cbn1cblxuZnVuY3Rpb24gYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgZWxzLm1hc3RlclRvZ2dsZS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB2b2lkIHBhdGNoU2V0dGluZ3MoeyBlbmFibGVkOiBlbHMubWFzdGVyVG9nZ2xlLmNoZWNrZWQgfSkpO1xuICBlbHMuYXV0b0hhbmRsZVRvZ2dsZS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB2b2lkIHBhdGNoU2V0dGluZ3MoeyBhdXRvSGFuZGxlOiBlbHMuYXV0b0hhbmRsZVRvZ2dsZS5jaGVja2VkIH0pKTtcbiAgZWxzLmF1dG9Ta2lwVG9nZ2xlLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IHZvaWQgcGF0Y2hTZXR0aW5ncyh7IGF1dG9Ta2lwOiBlbHMuYXV0b1NraXBUb2dnbGUuY2hlY2tlZCB9KSk7XG4gIGVscy5tdXRlRmFsbGJhY2tUb2dnbGUuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdm9pZCBwYXRjaFNldHRpbmdzKHsgbXV0ZUZhbGxiYWNrOiBlbHMubXV0ZUZhbGxiYWNrVG9nZ2xlLmNoZWNrZWQgfSkpO1xuICBlbHMuc3BlZWRTZWxlY3QuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4ge1xuICAgIGNvbnN0IHZhbCA9IGVscy5zcGVlZFNlbGVjdC52YWx1ZTtcbiAgICBpZiAodmFsID09PSAnb2ZmJykge1xuICAgICAgdm9pZCBwYXRjaFNldHRpbmdzKHsgc3BlZWRVcEZhbGxiYWNrOiBmYWxzZSB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdm9pZCBwYXRjaFNldHRpbmdzKHsgc3BlZWRVcEZhbGxiYWNrOiB0cnVlLCBzcGVlZFVwUmF0ZTogTnVtYmVyKHZhbCkgfSk7XG4gICAgfVxuICB9KTtcbiAgZWxzLm92ZXJsYXlUb2dnbGUuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdm9pZCBwYXRjaFNldHRpbmdzKHsgc2hvd092ZXJsYXk6IGVscy5vdmVybGF5VG9nZ2xlLmNoZWNrZWQgfSkpO1xuXG4gIGVscy5wbGF0Zm9ybVRvZ2dsZS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB7XG4gICAgaWYgKCFhY3RpdmVQbGF0Zm9ybUlkKSByZXR1cm47XG4gICAgdm9pZCBwYXRjaFNldHRpbmdzKHtcbiAgICAgIHBsYXRmb3JtczogeyBbYWN0aXZlUGxhdGZvcm1JZF06IHsgZW5hYmxlZDogZWxzLnBsYXRmb3JtVG9nZ2xlLmNoZWNrZWQgfSB9XG4gICAgfSk7XG4gIH0pO1xuXG4gIGVscy5lbmFibGVHZW5lcmljU2l0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHtcbiAgICBpZiAoIWFjdGl2ZVRhYj8udXJsIHx8ICFhY3RpdmVUYWIuaWQpIHJldHVybjtcbiAgICBjb25zdCBpbmZlcnJlZCA9IGluZmVyUGxhdGZvcm1Gcm9tVXJsKGFjdGl2ZVRhYi51cmwpO1xuICAgIGlmICghaW5mZXJyZWQub3JpZ2luKSByZXR1cm47XG4gICAgY29uc3Qgb3JpZ2luUGF0dGVybiA9IGAke2luZmVycmVkLm9yaWdpbn0vKmA7XG5cbiAgICB0cnkge1xuICAgICAgY29uc3QgZ3JhbnRlZCA9IGF3YWl0IGNocm9tZS5wZXJtaXNzaW9ucy5yZXF1ZXN0KHsgb3JpZ2luczogW29yaWdpblBhdHRlcm5dIH0pO1xuICAgICAgaWYgKCFncmFudGVkKSByZXR1cm47XG4gICAgICBlbHMuZW5hYmxlR2VuZXJpY1NpdGVCdG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgZWxzLmVuYWJsZUdlbmVyaWNTaXRlQnRuLnRleHRDb250ZW50ID0gJ0VuYWJsaW5nXHUyMDI2JztcbiAgICAgIGF3YWl0IHNlbmRCZyh7XG4gICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuUkVHSVNURVJfQ1VTVE9NX09SSUdJTixcbiAgICAgICAgb3JpZ2luOiBvcmlnaW5QYXR0ZXJuLFxuICAgICAgICB0YWJJZDogYWN0aXZlVGFiLmlkXG4gICAgICB9KTtcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICBlbHMuZW5hYmxlR2VuZXJpY1NpdGVCdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgICAgZWxzLmVuYWJsZUdlbmVyaWNTaXRlQnRuLnRleHRDb250ZW50ID0gJ0VuYWJsZSc7XG4gICAgICAgIHZvaWQgcmVmcmVzaExpdmVTdGF0dXMoKTtcbiAgICAgIH0sIDM1MCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICBlbHMuZW5hYmxlR2VuZXJpY1NpdGVCdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgIGVscy5lbmFibGVHZW5lcmljU2l0ZUJ0bi50ZXh0Q29udGVudCA9ICdFbmFibGUnO1xuICAgIH1cbiAgfSk7XG5cbiAgZWxzLm9wZW5TZXR0aW5nc0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBjaHJvbWUucnVudGltZS5vcGVuT3B0aW9uc1BhZ2U/LigpO1xuICB9KTtcblxuICBlbHMucmVzZXRTdGF0c0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHtcbiAgICBjb25zdCByZXMgPSBhd2FpdCBzZW5kQmc8eyBvazogYm9vbGVhbjsgc3RhdHM/OiBTdHJlYW1TaGllbGRTdGF0cyB9Pih7IHR5cGU6IE1FU1NBR0VfVFlQRVMuUkVTRVRfU1RBVFMgfSk7XG4gICAgaWYgKHJlcz8uc3RhdHMpIHJlbmRlclN0YXRzKHJlcy5zdGF0cyk7XG4gIH0pO1xufVxuXG5hc3luYyBmdW5jdGlvbiBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICBiaW5kRXZlbnRzKCk7XG5cbiAgY29uc3QgW3NldHRpbmdzUmVzLCBzdGF0c1Jlc10gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgc2VuZEJnPHsgb2s6IGJvb2xlYW47IHNldHRpbmdzPzogU3RyZWFtU2hpZWxkU2V0dGluZ3MgfT4oeyB0eXBlOiBNRVNTQUdFX1RZUEVTLkdFVF9TRVRUSU5HUyB9KSxcbiAgICBzZW5kQmc8eyBvazogYm9vbGVhbjsgc3RhdHM/OiBTdHJlYW1TaGllbGRTdGF0cyB9Pih7IHR5cGU6IE1FU1NBR0VfVFlQRVMuR0VUX1NUQVRTIH0pXG4gIF0pO1xuXG4gIGlmIChzZXR0aW5nc1Jlcz8uc2V0dGluZ3MpIHJlbmRlclNldHRpbmdzKHNldHRpbmdzUmVzLnNldHRpbmdzKTtcbiAgaWYgKHN0YXRzUmVzPy5zdGF0cykgcmVuZGVyU3RhdHMoc3RhdHNSZXMuc3RhdHMpO1xuXG4gIGF3YWl0IHJlZnJlc2hMaXZlU3RhdHVzKCk7XG5cbiAgb25TdG9yYWdlQ2hhbmdlPFN0cmVhbVNoaWVsZFN0YXRzPihTVE9SQUdFX0tFWVMuU1RBVFMsIChuZXh0KSA9PiByZW5kZXJTdGF0cyhuZXh0KSk7XG4gIG9uU3RvcmFnZUNoYW5nZTxTdHJlYW1TaGllbGRTZXR0aW5ncz4oU1RPUkFHRV9LRVlTLlNFVFRJTkdTLCAobmV4dCkgPT4ge1xuICAgIGlmIChuZXh0KSByZW5kZXJTZXR0aW5ncyhuZXh0KTtcbiAgfSk7XG5cbiAgcG9sbFRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCByZWZyZXNoTGl2ZVN0YXR1cygpLCAxMjAwKTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3VubG9hZCcsICgpID0+IHtcbiAgICBpZiAocG9sbFRpbWVyKSBjbGVhckludGVydmFsKHBvbGxUaW1lcik7XG4gIH0pO1xufVxuXG52b2lkIGluaXQoKTtcbiJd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
