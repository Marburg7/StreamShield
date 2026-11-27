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
  var CONTENT_SCRIPT_REL_PATH = "content/content-entry.js";
  var CONTENT_CSS_REL_PATH = "styles/overlay.css";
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
  function createDefaultStats() {
    return {
      adsDetected: 0,
      adsSkipped: 0,
      adsHandledOther: 0,
      adsNotHandled: 0,
      adsMuted: 0,
      adsFastForwarded: 0,
      estimatedTimeSavedSeconds: 0,
      byPlatform: {},
      lastEvent: null,
      updatedAt: Date.now()
    };
  }

  // src/shared/storage.ts
  var memoryFallback = /* @__PURE__ */ new Map();
  function cloneSafe(value) {
    if (value === null || typeof value !== "object") return value;
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return value;
    }
  }
  function hasChromeLocalStorage() {
    return typeof chrome !== "undefined" && Boolean(chrome?.storage?.local) && typeof chrome.storage.local.get === "function";
  }
  async function storageGet(key, defaultValue) {
    if (!hasChromeLocalStorage()) {
      return memoryFallback.has(key) ? cloneSafe(memoryFallback.get(key)) : defaultValue;
    }
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get([key], (result) => {
          if (chrome.runtime?.lastError) {
            resolve(defaultValue);
            return;
          }
          if (result && Object.prototype.hasOwnProperty.call(result, key) && result[key] !== void 0) {
            resolve(result[key]);
          } else {
            resolve(defaultValue);
          }
        });
      } catch {
        resolve(defaultValue);
      }
    });
  }
  async function storageSet(key, value) {
    if (!hasChromeLocalStorage()) {
      memoryFallback.set(key, cloneSafe(value));
      return true;
    }
    return new Promise((resolve) => {
      try {
        chrome.storage.local.set({ [key]: value }, () => {
          if (chrome.runtime?.lastError) {
            resolve(false);
            return;
          }
          resolve(true);
        });
      } catch {
        resolve(false);
      }
    });
  }

  // src/utils/logger.ts
  var PREFIX = "[StreamShield]";
  var MAX_RING_ENTRIES = 80;
  var ringBuffer = [];
  var debugEnabled = false;
  function setDebugEnabled(enabled) {
    debugEnabled = Boolean(enabled);
  }
  function getDebugLogs() {
    return ringBuffer.map((item) => ({ ...item }));
  }
  function clearDebugLogs() {
    ringBuffer.length = 0;
  }
  function recordEntry(level, scope, message) {
    if (ringBuffer.length >= MAX_RING_ENTRIES) {
      ringBuffer.shift();
    }
    ringBuffer.push({
      ts: Date.now(),
      level,
      scope,
      message: message.slice(0, 260)
    });
  }
  function formatArgs(args) {
    return args.map((arg) => {
      if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
      if (typeof arg === "string") return arg;
      try {
        return JSON.stringify(arg);
      } catch {
        return String(arg);
      }
    }).join(" ");
  }
  function createLogger(scope) {
    const tag = `${PREFIX}[${scope}]`;
    return {
      debug(...args) {
        if (!debugEnabled) return;
        const msg = formatArgs(args);
        recordEntry("debug", scope, msg);
        if (typeof console !== "undefined" && console.debug) {
          console.debug(tag, msg);
        }
      },
      info(...args) {
        if (!debugEnabled) return;
        const msg = formatArgs(args);
        recordEntry("info", scope, msg);
        if (typeof console !== "undefined" && console.info) {
          console.info(tag, msg);
        }
      },
      warn(...args) {
        const msg = formatArgs(args);
        recordEntry("warn", scope, msg);
        if (debugEnabled && typeof console !== "undefined" && console.warn) {
          console.warn(tag, msg);
        }
      },
      error(...args) {
        const msg = formatArgs(args);
        recordEntry("error", scope, msg);
        if (typeof console !== "undefined" && console.error) {
          console.error(tag, msg);
        }
      }
    };
  }

  // src/core/settings-manager.ts
  function clampNumber(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }
  function mergeSettings(raw) {
    const defaults = createDefaultSettings();
    if (!raw || typeof raw !== "object") {
      return defaults;
    }
    const obj = raw;
    const merged = {
      settingsVersion: typeof obj.settingsVersion === "number" ? obj.settingsVersion : defaults.settingsVersion,
      enabled: typeof obj.enabled === "boolean" ? obj.enabled : defaults.enabled,
      autoHandle: typeof obj.autoHandle === "boolean" ? obj.autoHandle : defaults.autoHandle,
      autoSkip: typeof obj.autoSkip === "boolean" ? obj.autoSkip : defaults.autoSkip,
      muteFallback: typeof obj.muteFallback === "boolean" ? obj.muteFallback : defaults.muteFallback,
      speedUpFallback: typeof obj.speedUpFallback === "boolean" ? obj.speedUpFallback : defaults.speedUpFallback,
      speedUpRate: clampNumber(obj.speedUpRate, 1.25, 30, defaults.speedUpRate),
      showOverlay: typeof obj.showOverlay === "boolean" ? obj.showOverlay : defaults.showOverlay,
      notificationsEnabled: typeof obj.notificationsEnabled === "boolean" ? obj.notificationsEnabled : defaults.notificationsEnabled,
      respectLiveStreams: typeof obj.respectLiveStreams === "boolean" ? obj.respectLiveStreams : defaults.respectLiveStreams,
      skipDelayMs: clampNumber(obj.skipDelayMs, 0, 1500, defaults.skipDelayMs),
      debugLogging: typeof obj.debugLogging === "boolean" ? obj.debugLogging : defaults.debugLogging,
      platforms: {}
    };
    const rawPlatforms = obj.platforms && typeof obj.platforms === "object" ? obj.platforms : {};
    Object.keys(PLATFORMS).forEach((id) => {
      const defP = defaults.platforms[id];
      const userP = rawPlatforms[id] && typeof rawPlatforms[id] === "object" ? rawPlatforms[id] : {};
      const caps = PLATFORMS[id].capabilities;
      merged.platforms[id] = {
        enabled: typeof userP.enabled === "boolean" ? userP.enabled : defP.enabled,
        autoHandle: typeof userP.autoHandle === "boolean" ? userP.autoHandle : defP.autoHandle,
        autoSkip: typeof userP.autoSkip === "boolean" ? userP.autoSkip : defP.autoSkip,
        muteFallback: typeof userP.muteFallback === "boolean" ? userP.muteFallback : defP.muteFallback,
        // Strict capability enforcement: DRM platforms never get speedUpFallback
        speedUpFallback: caps.supportsSpeedUp ? typeof userP.speedUpFallback === "boolean" ? userP.speedUpFallback : defP.speedUpFallback : false
      };
    });
    return merged;
  }
  function migrateRawSettings(raw) {
    const defaults = createDefaultSettings();
    if (!raw || typeof raw !== "object") {
      return { settings: defaults, upgraded: false };
    }
    const obj = raw;
    const ver = typeof obj.settingsVersion === "number" ? obj.settingsVersion : 0;
    if (ver >= 7) {
      return { settings: mergeSettings(obj), upgraded: false };
    }
    const rawPlatforms = obj.platforms && typeof obj.platforms === "object" ? { ...obj.platforms } : {};
    const enableSpeedFor = (id) => {
      const cur = rawPlatforms[id] && typeof rawPlatforms[id] === "object" ? { ...rawPlatforms[id] } : {};
      cur.speedUpFallback = true;
      rawPlatforms[id] = cur;
    };
    if (ver < 5) {
      enableSpeedFor("jiohotstar");
    }
    if (ver < 6) {
      enableSpeedFor("primevideo");
    }
    if (ver < 7) {
      enableSpeedFor("sonyliv");
      enableSpeedFor("zee5");
      enableSpeedFor("hulu");
      enableSpeedFor("generic");
    }
    const patch = {
      ...obj,
      settingsVersion: 7,
      speedUpFallback: defaults.speedUpFallback,
      speedUpRate: ver < 2 ? defaults.speedUpRate : clampNumber(obj.speedUpRate, 1.25, 30, defaults.speedUpRate),
      platforms: rawPlatforms
    };
    delete patch.hideAdVisuals;
    return { settings: mergeSettings(patch), upgraded: true };
  }

  // src/core/statistics-manager.ts
  function emptyPlatformStats() {
    return {
      detected: 0,
      skipped: 0,
      handledOther: 0,
      notHandled: 0,
      muted: 0,
      fastForwarded: 0,
      estimatedTimeSavedSeconds: 0
    };
  }
  var StatisticsManager = class {
    writeQueue = Promise.resolve(createDefaultStats());
    async getStats() {
      const stored = await storageGet(STORAGE_KEYS.STATS, null);
      if (!stored || typeof stored !== "object") {
        return createDefaultStats();
      }
      const base = createDefaultStats();
      return {
        ...base,
        ...stored,
        byPlatform: stored.byPlatform && typeof stored.byPlatform === "object" ? stored.byPlatform : {}
      };
    }
    recordEvent(event) {
      this.writeQueue = this.writeQueue.then(async () => {
        const stats = await this.getStats();
        const pid = event.platformId || "generic";
        if (!stats.byPlatform[pid]) {
          stats.byPlatform[pid] = emptyPlatformStats();
        }
        const pStats = stats.byPlatform[pid];
        const saved = Math.max(0, Math.round(Number(event.estimatedSavedSeconds) || 0));
        switch (event.kind) {
          case "AD_DETECTED":
            stats.adsDetected += 1;
            pStats.detected += 1;
            break;
          case "AD_SKIPPED":
            stats.adsSkipped += 1;
            pStats.skipped += 1;
            stats.estimatedTimeSavedSeconds += saved;
            pStats.estimatedTimeSavedSeconds += saved;
            break;
          case "AD_HANDLED_OTHER":
            stats.adsHandledOther += 1;
            pStats.handledOther += 1;
            if (event.mechanism === "mute") {
              stats.adsMuted += 1;
              pStats.muted += 1;
            } else if (event.mechanism === "speed-up") {
              stats.adsFastForwarded += 1;
              pStats.fastForwarded += 1;
              stats.estimatedTimeSavedSeconds += saved;
              pStats.estimatedTimeSavedSeconds += saved;
            }
            break;
          case "AD_NOT_HANDLED":
            stats.adsNotHandled += 1;
            pStats.notHandled += 1;
            break;
          case "TIME_SAVED_ADJUST":
            stats.estimatedTimeSavedSeconds += saved;
            pStats.estimatedTimeSavedSeconds += saved;
            break;
        }
        stats.lastEvent = {
          ...event,
          platformId: pid,
          timestamp: event.timestamp || Date.now()
        };
        stats.updatedAt = Date.now();
        await storageSet(STORAGE_KEYS.STATS, stats);
        return stats;
      });
      return this.writeQueue;
    }
    async reset() {
      const fresh = createDefaultStats();
      await storageSet(STORAGE_KEYS.STATS, fresh);
      return fresh;
    }
  };

  // src/background/service-worker.ts
  var log = createLogger("ServiceWorker");
  var statsManager = new StatisticsManager();
  var SESSION_TAB_PREFIX = "tab_status_";
  var memoryTabStatus = /* @__PURE__ */ new Map();
  var recentlyClosedTabs = /* @__PURE__ */ new Set();
  function markTabClosed(tabId) {
    recentlyClosedTabs.add(tabId);
    if (recentlyClosedTabs.size > 300) {
      const oldest = recentlyClosedTabs.values().next().value;
      if (oldest !== void 0) recentlyClosedTabs.delete(oldest);
    }
  }
  function isExpectedTabLifecycleError(err) {
    const msg = err instanceof Error ? err.message : String(err || "");
    return /no tab with id|invalid tab id|tab was closed|tabs cannot be edited right now|cannot access a chrome:\/\/ url|frame with id .* was removed|receiving end does not exist/i.test(
      msg
    );
  }
  async function isTabValid(tabId) {
    if (typeof tabId !== "number" || !Number.isInteger(tabId) || tabId < 0) return false;
    if (recentlyClosedTabs.has(tabId)) return false;
    if (typeof chrome === "undefined" || !chrome.tabs?.get) return true;
    try {
      const tab = await chrome.tabs.get(tabId);
      return Boolean(tab && typeof tab.id === "number");
    } catch (err) {
      if (isExpectedTabLifecycleError(err)) {
        await purgeTabCache(tabId);
        return false;
      }
      log.warn(`Unexpected error validating tab ${tabId}`, err);
      return false;
    }
  }
  function hasSessionStorage() {
    return typeof chrome !== "undefined" && Boolean(chrome?.storage?.session);
  }
  async function purgeTabCache(tabId) {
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
  async function saveTabStatus(tabId, status) {
    if (typeof tabId !== "number" || !status) return;
    if (!await isTabValid(tabId)) return;
    const existing = memoryTabStatus.get(tabId);
    if (existing && existing.playerDetected && !status.playerDetected && status.frameRole === "iframe") {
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
  async function getTabStatus(tabId) {
    if (typeof tabId !== "number" || recentlyClosedTabs.has(tabId)) return null;
    if (memoryTabStatus.has(tabId)) {
      return memoryTabStatus.get(tabId) ?? null;
    }
    if (hasSessionStorage()) {
      try {
        const key = `${SESSION_TAB_PREFIX}${tabId}`;
        const res = await chrome.storage.session.get([key]);
        if (res && res[key]) {
          const snap = res[key];
          memoryTabStatus.set(tabId, snap);
          return snap;
        }
      } catch (err) {
        log.warn(`Failed reading session status for tab ${tabId}`, err);
      }
    }
    return null;
  }
  async function clearTabStatus(tabId, options = {}) {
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
    if (!options.tabRemoved && await isTabValid(tabId)) {
      await safeSetBadge(tabId, "");
    }
  }
  async function safeSetBadge(tabId, text, color) {
    if (typeof chrome === "undefined" || !chrome.action) return;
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
  async function updateTabBadge(tabId, status) {
    if (!status.enabled) {
      await safeSetBadge(tabId, "OFF", "#475569");
      return;
    }
    if (status.adActive) {
      await safeSetBadge(tabId, "AD", "#4f46e5");
      return;
    }
    await safeSetBadge(tabId, "");
  }
  async function pruneStaleSessionTabs() {
    if (!hasSessionStorage() || typeof chrome === "undefined" || !chrome.tabs?.query) return;
    try {
      const [openTabs, allSession] = await Promise.all([
        chrome.tabs.query({}),
        chrome.storage.session.get(null)
      ]);
      const aliveIds = new Set(
        openTabs.map((t) => t.id).filter((id) => typeof id === "number")
      );
      const staleKeys = [];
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
      log.warn("Failed pruning stale session tabs", err);
    }
  }
  async function getSettings() {
    const raw = await storageGet(STORAGE_KEYS.SETTINGS, null);
    const { settings, upgraded } = migrateRawSettings(raw);
    if (upgraded) {
      await storageSet(STORAGE_KEYS.SETTINGS, settings);
    }
    setDebugEnabled(settings.debugLogging);
    return settings;
  }
  async function updateSettings(patch) {
    const current = await getSettings();
    const nextPlatforms = patch?.platforms ? { ...current.platforms } : current.platforms;
    if (patch?.platforms) {
      for (const key of Object.keys(patch.platforms)) {
        nextPlatforms[key] = {
          ...current.platforms[key] || {},
          ...patch.platforms[key] || {}
        };
      }
    }
    const merged = mergeSettings({
      ...current,
      ...patch || {},
      platforms: nextPlatforms
    });
    await storageSet(STORAGE_KEYS.SETTINGS, merged);
    setDebugEnabled(merged.debugLogging);
    return merged;
  }
  async function getStats() {
    return statsManager.getStats();
  }
  async function recordAdEvent(event) {
    if (!event || !event.kind) return;
    const stats = await statsManager.recordEvent(event);
    if (event.kind === "AD_SKIPPED") {
      await maybeSendNotification(event);
    }
    return stats;
  }
  async function maybeSendNotification(event) {
    if (typeof chrome === "undefined" || !chrome.notifications) return;
    const settings = await getSettings();
    if (!settings.notificationsEnabled) return;
    try {
      const saved = event.estimatedSavedSeconds && event.estimatedSavedSeconds > 0 ? ` (~${event.estimatedSavedSeconds}s est. saved)` : "";
      await chrome.notifications.create({
        type: "basic",
        iconUrl: chrome.runtime.getURL("assets/icons/icon128.png"),
        title: "StreamShield",
        message: `Skipped ad on ${event.platformName || "streaming player"}${saved}`,
        silent: true
      });
    } catch (err) {
      log.debug("Notification skipped (permission unavailable)", err);
    }
  }
  async function resetStats() {
    return statsManager.reset();
  }
  function normalizeOriginPatterns(originOrHost) {
    if (!originOrHost || typeof originOrHost !== "string") return [];
    const trimmed = originOrHost.trim();
    if (!trimmed) return [];
    try {
      const url = trimmed.includes("://") ? new URL(trimmed) : new URL(`https://${trimmed}`);
      if (url.protocol !== "https:" && url.protocol !== "http:") return [];
      const base = `${url.protocol}//${url.hostname}/*`;
      if (!trimmed.includes("://") && !url.hostname.startsWith("www.") && url.hostname.split(".").length === 2) {
        return [base, `${url.protocol}//www.${url.hostname}/*`];
      }
      return [base];
    } catch {
      return [];
    }
  }
  function scriptIdForOrigin(pattern) {
    const slug = pattern.replace(/[^a-z0-9]/gi, "_").toLowerCase().slice(0, 64);
    return `streamshield_custom_${slug}`;
  }
  async function getCustomOrigins() {
    const list = await storageGet(STORAGE_KEYS.CUSTOM_ORIGINS, []);
    return Array.isArray(list) ? list : [];
  }
  async function syncCustomOriginScripts() {
    if (typeof chrome === "undefined" || !chrome.scripting) return;
    const origins = await getCustomOrigins();
    if (origins.length === 0) return;
    let existing = [];
    try {
      existing = await chrome.scripting.getRegisteredContentScripts();
    } catch (err) {
      log.warn("Failed reading registered content scripts", err);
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
            runAt: "document_start",
            allFrames: true,
            persistAcrossSessions: true
          }
        ]);
      } catch (err) {
        log.warn(`Failed syncing dynamic script for ${pattern}`, err);
      }
    }
  }
  async function registerCustomOrigin(originInput, activeTabId) {
    const patterns = normalizeOriginPatterns(originInput);
    if (patterns.length === 0) {
      return { ok: false, error: "Invalid website origin" };
    }
    const origins = await getCustomOrigins();
    for (const p of patterns) {
      if (!origins.includes(p)) origins.push(p);
    }
    await storageSet(STORAGE_KEYS.CUSTOM_ORIGINS, origins);
    if (typeof chrome !== "undefined" && chrome.scripting) {
      for (const pattern of patterns) {
        const id = scriptIdForOrigin(pattern);
        try {
          await chrome.scripting.unregisterContentScripts({ ids: [id] }).catch(() => {
          });
          await chrome.scripting.registerContentScripts([
            {
              id,
              matches: [pattern],
              js: [CONTENT_SCRIPT_REL_PATH],
              css: [CONTENT_CSS_REL_PATH],
              runAt: "document_start",
              allFrames: true,
              persistAcrossSessions: true
            }
          ]);
        } catch (err) {
          log.warn(`Failed registering dynamic script for ${pattern}`, err);
        }
      }
      if (typeof activeTabId === "number" && await isTabValid(activeTabId)) {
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
  async function unregisterCustomOrigin(originInput) {
    const origins = await getCustomOrigins();
    const filtered = origins.filter((item) => item !== originInput);
    await storageSet(STORAGE_KEYS.CUSTOM_ORIGINS, filtered);
    if (typeof chrome !== "undefined" && chrome.scripting) {
      const id = scriptIdForOrigin(originInput);
      try {
        await chrome.scripting.unregisterContentScripts({ ids: [id] });
      } catch (err) {
        log.debug(`Unregister content script ${id} skipped`, err);
      }
    }
    if (typeof chrome !== "undefined" && chrome.permissions) {
      try {
        await chrome.permissions.remove({ origins: [originInput] });
      } catch (err) {
        log.debug(`Permission removal for ${originInput} skipped`, err);
      }
    }
    return { ok: true, origins: filtered };
  }
  async function handleMessage(msg, sender) {
    if (!msg || typeof msg !== "object") return { ok: false };
    switch (msg.type) {
      case MESSAGE_TYPES.REPORT_STATUS: {
        const tabId = sender?.tab?.id ?? msg.tabId;
        if (msg.status && typeof tabId === "number") {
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
        return registerCustomOrigin(msg.origin || "", msg.tabId);
      }
      case MESSAGE_TYPES.UNREGISTER_CUSTOM_ORIGIN: {
        return unregisterCustomOrigin(msg.origin || "");
      }
      case MESSAGE_TYPES.GET_DEBUG_LOGS: {
        return { ok: true, logs: getDebugLogs() };
      }
      case MESSAGE_TYPES.CLEAR_DEBUG_LOGS: {
        clearDebugLogs();
        return { ok: true, logs: [] };
      }
      default:
        return { ok: false, error: "Unknown message type" };
    }
  }
  if (typeof chrome !== "undefined" && chrome.runtime && !globalThis.__STREAMSHIELD_TEST_MODE__) {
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
          log.warn("Error during onInstalled initialization", err);
        }
      })();
    });
    chrome.runtime.onStartup.addListener(() => {
      void (async () => {
        try {
          await syncCustomOriginScripts();
          await pruneStaleSessionTabs();
        } catch (err) {
          log.warn("Error during onStartup sync", err);
        }
      })();
    });
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      handleMessage(msg, sender).then((res) => {
        try {
          sendResponse(res);
        } catch {
        }
      }).catch((err) => {
        log.warn(`Message handler error (${msg?.type || "unknown"})`, err);
        try {
          sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
        } catch {
        }
      });
      return true;
    });
    if (chrome.tabs) {
      chrome.tabs.onCreated.addListener((tab) => {
        if (typeof tab.id === "number") {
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
        if (changeInfo.status === "loading" && changeInfo.url) {
          void clearTabStatus(tabId, { tabRemoved: false });
        }
      });
      chrome.tabs.onActivated.addListener(({ tabId }) => {
        recentlyClosedTabs.delete(tabId);
        void (async () => {
          const cached = await getTabStatus(tabId);
          if (cached && await isTabValid(tabId)) {
            await updateTabBadge(tabId, cached);
          }
        })();
      });
    }
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vLi4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCAiLi4vLi4vLi4vc3JjL3NoYXJlZC9zdG9yYWdlLnRzIiwgIi4uLy4uLy4uL3NyYy91dGlscy9sb2dnZXIudHMiLCAiLi4vLi4vLi4vc3JjL2NvcmUvc2V0dGluZ3MtbWFuYWdlci50cyIsICIuLi8uLi8uLi9zcmMvY29yZS9zdGF0aXN0aWNzLW1hbmFnZXIudHMiLCAiLi4vLi4vLi4vc3JjL2JhY2tncm91bmQvc2VydmljZS13b3JrZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBTaGFyZWQgQ29uc3RhbnRzLCBFbnVtcywgUGxhdGZvcm0gQ2FwYWJpbGl0aWVzICYgRG9jdW1lbnRlZCBMaW1pdGF0aW9uc1xuICovXG5pbXBvcnQgdHlwZSB7XG4gIEFkQWN0aW9uLFxuICBBZFR5cGUsXG4gIEVuZ2luZVN0YXRlLFxuICBQbGF0Zm9ybURlZmluaXRpb24sXG4gIFBsYXRmb3JtSWQsXG4gIFBsYXRmb3JtVXNlckNvbmZpZyxcbiAgU3RyZWFtU2hpZWxkU2V0dGluZ3MsXG4gIFN0cmVhbVNoaWVsZFN0YXRzXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgRVhURU5TSU9OX1ZFUlNJT04gPSAnMS4wLjAnO1xuXG5leHBvcnQgY29uc3QgU1RBVEVTID0ge1xuICBJRExFOiAnSURMRScsXG4gIFBMQVRGT1JNX0RFVEVDVEVEOiAnUExBVEZPUk1fREVURUNURUQnLFxuICBQTEFZRVJfSU5JVElBTElaSU5HOiAnUExBWUVSX0lOSVRJQUxJWklORycsXG4gIFBMQVlFUl9SRUFEWTogJ1BMQVlFUl9SRUFEWScsXG4gIENPTlRFTlRfUExBWUlORzogJ0NPTlRFTlRfUExBWUlORycsXG4gIEFEX0RFVEVDVEVEOiAnQURfREVURUNURUQnLFxuICBBRF9XQUlUSU5HX0ZPUl9TS0lQOiAnQURfV0FJVElOR19GT1JfU0tJUCcsXG4gIEFEX1NLSVBfQVZBSUxBQkxFOiAnQURfU0tJUF9BVkFJTEFCTEUnLFxuICBBRF9IQU5ETElORzogJ0FEX0hBTkRMSU5HJyxcbiAgQURfSEFORExFRDogJ0FEX0hBTkRMRUQnLFxuICBBRF9DT01QTEVURUQ6ICdBRF9DT01QTEVURUQnLFxuICBDT05URU5UX1JFU1VNRUQ6ICdDT05URU5UX1JFU1VNRUQnLFxuICBVTlNVUFBPUlRFRDogJ1VOU1VQUE9SVEVEJyxcbiAgRVJST1I6ICdFUlJPUidcbn0gYXMgY29uc3Qgc2F0aXNmaWVzIFJlY29yZDxFbmdpbmVTdGF0ZSwgRW5naW5lU3RhdGU+O1xuXG5leHBvcnQgY29uc3QgQURfQUNUSVZFX1NUQVRFUzogUmVhZG9ubHlTZXQ8RW5naW5lU3RhdGU+ID0gbmV3IFNldDxFbmdpbmVTdGF0ZT4oW1xuICBTVEFURVMuQURfREVURUNURUQsXG4gIFNUQVRFUy5BRF9XQUlUSU5HX0ZPUl9TS0lQLFxuICBTVEFURVMuQURfU0tJUF9BVkFJTEFCTEUsXG4gIFNUQVRFUy5BRF9IQU5ETElORyxcbiAgU1RBVEVTLkFEX0hBTkRMRUQsXG4gIFNUQVRFUy5BRF9DT01QTEVURUQsXG4gIFNUQVRFUy5VTlNVUFBPUlRFRFxuXSk7XG5cbmV4cG9ydCBjb25zdCBBQ1RJT05TID0ge1xuICBOT05FOiAnTk9ORScsXG4gIFdBSVRJTkdfRk9SX1NLSVA6ICdXQUlUSU5HX0ZPUl9TS0lQJyxcbiAgQ0xJQ0tJTkdfU0tJUDogJ0NMSUNLSU5HX1NLSVAnLFxuICBTS0lQX1ZFUklGSUVEOiAnU0tJUF9WRVJJRklFRCcsXG4gIEZBU1RfRk9SV0FSREVEOiAnRkFTVF9GT1JXQVJERUQnLFxuICBNVVRFRDogJ01VVEVEJyxcbiAgU0tJUF9BTkRfTVVURTogJ1NLSVBfQU5EX01VVEUnLFxuICBVTkhBTkRMRUQ6ICdVTkhBTkRMRUQnLFxuICBVTlNVUFBPUlRFRDogJ1VOU1VQUE9SVEVEJyxcbiAgUkVTVE9SRUQ6ICdSRVNUT1JFRCdcbn0gYXMgY29uc3Qgc2F0aXNmaWVzIFJlY29yZDxBZEFjdGlvbiwgQWRBY3Rpb24+O1xuXG5leHBvcnQgY29uc3QgQURfVFlQRVMgPSB7XG4gIFVOS05PV046ICdVTktOT1dOJyxcbiAgUFJFX1JPTEw6ICdQUkVfUk9MTCcsXG4gIE1JRF9ST0xMOiAnTUlEX1JPTEwnLFxuICBQT1NUX1JPTEw6ICdQT1NUX1JPTEwnLFxuICBTS0lQUEFCTEU6ICdTS0lQUEFCTEUnLFxuICBOT05fU0tJUFBBQkxFOiAnTk9OX1NLSVBQQUJMRScsXG4gIExJVkVfQlJFQUs6ICdMSVZFX0JSRUFLJyxcbiAgQlVNUEVSOiAnQlVNUEVSJyxcbiAgU1NBSTogJ1NTQUknXG59IGFzIGNvbnN0IHNhdGlzZmllcyBSZWNvcmQ8QWRUeXBlLCBBZFR5cGU+O1xuXG5leHBvcnQgY29uc3QgUExBVEZPUk1TOiBSZWFkb25seTxSZWNvcmQ8UGxhdGZvcm1JZCwgUGxhdGZvcm1EZWZpbml0aW9uPj4gPSB7XG4gIHlvdXR1YmU6IHtcbiAgICBpZDogJ3lvdXR1YmUnLFxuICAgIG5hbWU6ICdZb3VUdWJlJyxcbiAgICBzaG9ydE5hbWU6ICdZb3VUdWJlJyxcbiAgICBob3N0UGF0dGVybnM6IFsneW91dHViZS5jb20nXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IGZhbHNlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogWydOYXRpdmUgU2tpcCBidXR0b24gY2xpY2snLCAnUGVybWl0dGVkIHBsYXliYWNrIHNwZWVkLXVwJywgJ0F1ZGlvIG11dGUgZmFsbGJhY2snLCAnT3ZlcmxheSBiYW5uZXIgZGlzbWlzc2FsJ11cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnU2VydmVyLXNpZGUgc3RpdGNoZWQgKFNTQUkpIGFkcyB3aXRob3V0IHBsYXllciBza2lwIGNvbnRyb2xzIG9yIERPTSBhZCBtYXJrZXJzIGNhbm5vdCBiZSBza2lwcGVkIGNsaWVudC1zaWRlLicsXG4gICAgICAnTm9uLXNraXBwYWJsZSBidW1wZXIvbWlkLXJvbGwgYWRzIHdpdGhvdXQgc2tpcCBjb250cm9scyByZWx5IG9uIHNwZWVkLXVwIChpZiBlbmFibGVkKSBvciBtdXRlIGZhbGxiYWNrLidcbiAgICBdXG4gIH0sXG4gIHByaW1ldmlkZW86IHtcbiAgICBpZDogJ3ByaW1ldmlkZW8nLFxuICAgIG5hbWU6ICdBbWF6b24gUHJpbWUgVmlkZW8nLFxuICAgIHNob3J0TmFtZTogJ1ByaW1lIFZpZGVvJyxcbiAgICBob3N0UGF0dGVybnM6IFsncHJpbWV2aWRlby5jb20nLCAnYW1hem9uLmNvbScsICdhbWF6b24uaW4nLCAnYW1hem9uLmNvLnVrJywgJ2FtYXpvbi5kZScsICdhbWF6b24uY2EnLCAnYW1hem9uLmNvLmpwJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiB0cnVlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiB0cnVlLFxuICAgICAgZHJtUHJvdGVjdGVkOiB0cnVlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogW1xuICAgICAgICAnTmF0aXZlIFNraXAgQWQgLyBTa2lwIFByb21vIGNsaWNrJyxcbiAgICAgICAgJ1ZPRCBhZCBzcGVlZC11cCAod2l0aCBEUk0gc3RlcC1kb3duIGZhbGxiYWNrKScsXG4gICAgICAgICdDb3VudGRvd24gJiBIVUQgbWFya2VyIGRldGVjdGlvbicsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIFByaW1lIGNoYW5uZWxzIC8gc3BvcnRzIHJlbWFpbiBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjayBvbmx5LicsXG4gICAgICAnRFJNLXByb3RlY3RlZCBtYW5kYXRvcnkgYWQgYnJlYWtzIGF0dGVtcHQgcGVybWl0dGVkIHNwZWVkLXVwIGFuZCBhdXRvbWF0aWNhbGx5IHN0ZXAgZG93biBvciBtdXRlIGlmIFdpZGV2aW5lIGNsYW1wcyBwbGF5YmFja1JhdGUuJyxcbiAgICAgICdTa2lwIEludHJvIC8gU2tpcCBSZWNhcCAvIE5leHQgVXAgYnV0dG9ucyBhcmUgc3RyaWN0bHkgZXhjbHVkZWQgc28gbWFpbiBlcGlzb2RlIG5hdmlnYXRpb24gaXMgbmV2ZXIgYWx0ZXJlZC4nXG4gICAgXVxuICB9LFxuICBqaW9ob3RzdGFyOiB7XG4gICAgaWQ6ICdqaW9ob3RzdGFyJyxcbiAgICBuYW1lOiAnSmlvSG90c3RhcicsXG4gICAgc2hvcnROYW1lOiAnSmlvSG90c3RhcicsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ2hvdHN0YXIuY29tJywgJ2ppb2hvdHN0YXIuY29tJywgJ2ppb2NpbmVtYS5jb20nXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbXG4gICAgICAgICdDbGllbnQtc2lkZSBTa2lwIEFkIGJ1dHRvbiBjbGljaycsXG4gICAgICAgICdWT0QgYWQgc3BlZWQtdXAgKHVwIHRvIENocm9tZSAxNnggbGltaXQsIGF1dG8tc3RlcHMgZG93biBpZiBEUk0gY2xhbXBzKScsXG4gICAgICAgICdMaXZlIHZzIFZPRCBkaWZmZXJlbnRpYXRpb24nLFxuICAgICAgICAnQXVkaW8gbXV0ZSBmYWxsYmFjaydcbiAgICAgIF1cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnTGl2ZSBzcG9ydHMgKGUuZy4sIGNyaWNrZXQpIHVzZSBTZXJ2ZXItU2lkZSBBZCBJbnNlcnRpb24gKFNTQUkpIGFuZCByZW1haW4gc3RyaWN0bHkgYXQgMS4weCB3aXRoIG11dGUgZmFsbGJhY2sgb25seS4nLFxuICAgICAgJ1ZPRCBhZHMgYXR0ZW1wdCBwbGF5YmFja1JhdGUgYWNjZWxlcmF0aW9uIHVwIHRvIENocm9tZSBtYXggKDE2eCkgYW5kIGF1dG9tYXRpY2FsbHkgc3RlcCBkb3duIG9yIGZhbGwgYmFjayB0byBtdXRlIGlmIFdpZGV2aW5lIERSTSByZXN0cmljdHMgc3BlZWQgY2hhbmdlcy4nLFxuICAgICAgJ1doZW4gSG90c3RhciBWT0QgYnJlYWtzIGV4cG9zZSBubyBTa2lwIEFkIGJ1dHRvbiwgU3RyZWFtU2hpZWxkIHNwZWVkcyB1cCAod2hlbiBwZXJtaXR0ZWQpIGFuZCBtdXRlcyByYXRoZXIgdGhhbiBibG9ja2luZyBEUk0gc3RyZWFtcy4nXG4gICAgXVxuICB9LFxuICBuZXRmbGl4OiB7XG4gICAgaWQ6ICduZXRmbGl4JyxcbiAgICBuYW1lOiAnTmV0ZmxpeCcsXG4gICAgc2hvcnROYW1lOiAnTmV0ZmxpeCcsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ25ldGZsaXguY29tJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiBmYWxzZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogZmFsc2UsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbJ0FjY2Vzc2libGUgYWQtdGllciBiYWRnZSBkZXRlY3Rpb24nLCAnTmF0aXZlIFNraXAgQWQgY2xpY2sgaWYgZXhwb3NlZCcsICdBdWRpbyBtdXRlIGZhbGxiYWNrJ11cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnTmV0ZmxpeCBhZC1zdXBwb3J0ZWQgdGllciB1c2VzIERSTS1lbmZvcmNlZCBjb21tZXJjaWFsIGJyZWFrcyB0aGF0IGdlbmVyYWxseSBkbyBub3QgZXhwb3NlIGEgU2tpcCBBZCBidXR0b24uJyxcbiAgICAgICdEUk0gcHJldmVudHMgc2Vla2luZyBvciBwbGF5YmFjay1yYXRlIGNoYW5nZXM7IG5vbi1za2lwcGFibGUgYnJlYWtzIGNhbiBvbmx5IGJlIG11dGVkIGFuZCB0cmFja2VkLidcbiAgICBdXG4gIH0sXG4gIHNvbnlsaXY6IHtcbiAgICBpZDogJ3NvbnlsaXYnLFxuICAgIG5hbWU6ICdTb255IExJVicsXG4gICAgc2hvcnROYW1lOiAnU29ueSBMSVYnLFxuICAgIGhvc3RQYXR0ZXJuczogWydzb255bGl2LmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0lNQS9WQVNUIFNraXAgQWQgY2xpY2snLFxuICAgICAgICAnVk9EIGFkIHNwZWVkLXVwICh3aXRoIERSTSBzdGVwLWRvd24gJiBjb29sZG93biByZWNvdmVyeSknLFxuICAgICAgICAnQ291bnRkb3duICYgc3BsaXQtSFVEIGRldGVjdGlvbicsXG4gICAgICAgICdMaXZlIHNwb3J0cyBndWFyZCAoMS4weCknLFxuICAgICAgICAnQXVkaW8gbXV0ZSBmYWxsYmFjaydcbiAgICAgIF1cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnTGl2ZSBzcG9ydHMgU1NBSSBzdHJlYW1zIChlLmcuIGNyaWNrZXQvbGl2ZSBjaGFubmVscykgc3RheSBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjay4nLFxuICAgICAgJ1ZPRCBhZHMgYXR0ZW1wdCBwbGF5YmFja1JhdGUgYWNjZWxlcmF0aW9uICh1cCB0byAxNngvMzB4KSBhbmQgc3RlcCBkb3duIG9yIGZhbGwgYmFjayB0byBtdXRlIGlmIERSTSByZXN0cmljdHMgc3BlZWQuJ1xuICAgIF1cbiAgfSxcbiAgemVlNToge1xuICAgIGlkOiAnemVlNScsXG4gICAgbmFtZTogJ1pFRTUnLFxuICAgIHNob3J0TmFtZTogJ1pFRTUnLFxuICAgIGhvc3RQYXR0ZXJuczogWyd6ZWU1LmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0lNQS9WQVNUIFNraXAgQWQgY2xpY2snLFxuICAgICAgICAnVk9EIGFkIHNwZWVkLXVwICh3aXRoIERSTSBzdGVwLWRvd24gJiBjb29sZG93biByZWNvdmVyeSknLFxuICAgICAgICAnQ291bnRkb3duICYgc3BsaXQtSFVEIGRldGVjdGlvbicsXG4gICAgICAgICdMaXZlIFRWIGd1YXJkICgxLjB4KScsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIFRWIC8gY2hhbm5lbCBzdHJlYW1zIHN0YXkgc3RyaWN0bHkgYXQgMS4weCB3aXRoIG11dGUgZmFsbGJhY2suJyxcbiAgICAgICdWT0QgYWRzIGF0dGVtcHQgcGxheWJhY2tSYXRlIGFjY2VsZXJhdGlvbiAodXAgdG8gMTZ4LzMweCkgYW5kIHN0ZXAgZG93biBvciBmYWxsIGJhY2sgdG8gbXV0ZSBpZiBEUk0gcmVzdHJpY3RzIHNwZWVkLidcbiAgICBdXG4gIH0sXG4gIGh1bHU6IHtcbiAgICBpZDogJ2h1bHUnLFxuICAgIG5hbWU6ICdIdWx1JyxcbiAgICBzaG9ydE5hbWU6ICdIdWx1JyxcbiAgICBob3N0UGF0dGVybnM6IFsnaHVsdS5jb20nXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbXG4gICAgICAgICdBZFVuaXQgY291bnRkb3duICYgcG9kIGRldGVjdGlvbicsXG4gICAgICAgICdWT0QgYWQgc3BlZWQtdXAgKHdpdGggRFJNIHN0ZXAtZG93biAmIGNvb2xkb3duIHJlY292ZXJ5KScsXG4gICAgICAgICdOYXRpdmUgU2tpcCBjbGljayB3aGVuIGV4cG9zZWQnLFxuICAgICAgICAnTGl2ZSBUViBndWFyZCAoMS4weCknLFxuICAgICAgICAnQXVkaW8gbXV0ZSBmYWxsYmFjaydcbiAgICAgIF1cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnTGl2ZSBUViBzdHJlYW1zIHN0YXkgc3RyaWN0bHkgYXQgMS4weCB3aXRoIG11dGUgZmFsbGJhY2suJyxcbiAgICAgICdWT0QgY29tbWVyY2lhbCBwb2RzIGF0dGVtcHQgcGVybWl0dGVkIHBsYXliYWNrUmF0ZSBhY2NlbGVyYXRpb24gYW5kIHN0ZXAgZG93biBvciBtdXRlIGlmIFdpZGV2aW5lIGVuZm9yY2VzIDEuMHguJ1xuICAgIF1cbiAgfSxcbiAgZGlzbmV5cGx1czoge1xuICAgIGlkOiAnZGlzbmV5cGx1cycsXG4gICAgbmFtZTogJ0Rpc25leSsnLFxuICAgIHNob3J0TmFtZTogJ0Rpc25leSsnLFxuICAgIGhvc3RQYXR0ZXJuczogWydkaXNuZXlwbHVzLmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogZmFsc2UsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbJ1NoYWRvdy1ET00gcGxheWVyIFVJIGRldGVjdGlvbicsICdOYXRpdmUgU2tpcCBBZCBjbGljayBpZiBleHBvc2VkJywgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdEaXNuZXkrIGFkLXRpZXIgYnJlYWtzIGFyZSBEUk0tcHJvdGVjdGVkIGFuZCByYXJlbHkgZXhwb3NlIHNraXAgYnV0dG9uczsgbXV0ZSBmYWxsYmFjayBpcyBhcHBsaWVkIGR1cmluZyBhY3RpdmUgYWQgaW5kaWNhdG9ycy4nXG4gICAgXVxuICB9LFxuICBnZW5lcmljOiB7XG4gICAgaWQ6ICdnZW5lcmljJyxcbiAgICBuYW1lOiAnR2VuZXJpYyBWaWRlbyBQbGF5ZXInLFxuICAgIHNob3J0TmFtZTogJ0dlbmVyaWMnLFxuICAgIGhvc3RQYXR0ZXJuczogW10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiB0cnVlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiB0cnVlLFxuICAgICAgZHJtUHJvdGVjdGVkOiBmYWxzZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0dvb2dsZSBJTUEgLyBWaWRlby5qcyAvIEpXIFBsYXllciAvIFZBU1QgVUkgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ05hdGl2ZSBTa2lwIEFkIGNsaWNrJyxcbiAgICAgICAgJ05vbi1EUk0gYWQgc3BlZWQtdXAgKHVwIHRvIDE2eC8zMHgpJyxcbiAgICAgICAgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXG4gICAgICBdXG4gICAgfSxcbiAgICBsaW1pdGF0aW9uczogW1xuICAgICAgJ09ubHkgYWN0cyBvbiB3ZWJzaXRlcyB1c2luZyByZWNvZ25pemFibGUgYWQgZnJhbWV3b3JrIFVJIG9yIGV4cGxpY2l0IFNraXAgQWQgY29udHJvbHMuJyxcbiAgICAgICdDdXN0b20gb2JmdXNjYXRlZCBwbGF5ZXJzIHdpdGhvdXQgc3RhbmRhcmQgYWQgbWFya2VycyBhcmUgbGVmdCB1bnRvdWNoZWQgdG8gYXZvaWQgZmFsc2UgcG9zaXRpdmVzLidcbiAgICBdXG4gIH1cbn07XG5cbmV4cG9ydCBjb25zdCBNRVNTQUdFX1RZUEVTID0ge1xuICBHRVRfVEFCX1NUQVRVUzogJ1NUUkVBTVNISUVMRF9HRVRfVEFCX1NUQVRVUycsXG4gIFJFUE9SVF9TVEFUVVM6ICdTVFJFQU1TSElFTERfUkVQT1JUX1NUQVRVUycsXG4gIFJFUE9SVF9BRF9FVkVOVDogJ1NUUkVBTVNISUVMRF9SRVBPUlRfQURfRVZFTlQnLFxuICBHRVRfU0VUVElOR1M6ICdTVFJFQU1TSElFTERfR0VUX1NFVFRJTkdTJyxcbiAgVVBEQVRFX1NFVFRJTkdTOiAnU1RSRUFNU0hJRUxEX1VQREFURV9TRVRUSU5HUycsXG4gIEdFVF9TVEFUUzogJ1NUUkVBTVNISUVMRF9HRVRfU1RBVFMnLFxuICBSRVNFVF9TVEFUUzogJ1NUUkVBTVNISUVMRF9SRVNFVF9TVEFUUycsXG4gIFJFR0lTVEVSX0NVU1RPTV9PUklHSU46ICdTVFJFQU1TSElFTERfUkVHSVNURVJfQ1VTVE9NX09SSUdJTicsXG4gIFVOUkVHSVNURVJfQ1VTVE9NX09SSUdJTjogJ1NUUkVBTVNISUVMRF9VTlJFR0lTVEVSX0NVU1RPTV9PUklHSU4nLFxuICBHRVRfQ1VTVE9NX09SSUdJTlM6ICdTVFJFQU1TSElFTERfR0VUX0NVU1RPTV9PUklHSU5TJyxcbiAgR0VUX0RFQlVHX0xPR1M6ICdTVFJFQU1TSElFTERfR0VUX0RFQlVHX0xPR1MnLFxuICBDTEVBUl9ERUJVR19MT0dTOiAnU1RSRUFNU0hJRUxEX0NMRUFSX0RFQlVHX0xPR1MnLFxuICBQSU5HX0NPTlRFTlQ6ICdTVFJFQU1TSElFTERfUElOR19DT05URU5UJyxcbiAgRk9SQ0VfUkVTQ0FOOiAnU1RSRUFNU0hJRUxEX0ZPUkNFX1JFU0NBTidcbn0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBTVE9SQUdFX0tFWVMgPSB7XG4gIFNFVFRJTkdTOiAnc3RyZWFtc2hpZWxkX3NldHRpbmdzX3YxJyxcbiAgU1RBVFM6ICdzdHJlYW1zaGllbGRfc3RhdHNfdjEnLFxuICBDVVNUT01fT1JJR0lOUzogJ3N0cmVhbXNoaWVsZF9jdXN0b21fb3JpZ2luc192MSdcbn0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBDT05URU5UX1NDUklQVF9SRUxfUEFUSCA9ICdjb250ZW50L2NvbnRlbnQtZW50cnkuanMnO1xuZXhwb3J0IGNvbnN0IENPTlRFTlRfQ1NTX1JFTF9QQVRIID0gJ3N0eWxlcy9vdmVybGF5LmNzcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVEZWZhdWx0UGxhdGZvcm1Db25maWcoKTogUmVjb3JkPFBsYXRmb3JtSWQsIFBsYXRmb3JtVXNlckNvbmZpZz4ge1xuICBjb25zdCBvdXQgPSB7fSBhcyBSZWNvcmQ8UGxhdGZvcm1JZCwgUGxhdGZvcm1Vc2VyQ29uZmlnPjtcbiAgKE9iamVjdC5rZXlzKFBMQVRGT1JNUykgYXMgUGxhdGZvcm1JZFtdKS5mb3JFYWNoKChpZCkgPT4ge1xuICAgIG91dFtpZF0gPSB7XG4gICAgICBlbmFibGVkOiB0cnVlLFxuICAgICAgYXV0b0hhbmRsZTogdHJ1ZSxcbiAgICAgIGF1dG9Ta2lwOiB0cnVlLFxuICAgICAgbXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3BlZWRVcEZhbGxiYWNrOiBQTEFURk9STVNbaWRdLmNhcGFiaWxpdGllcy5zdXBwb3J0c1NwZWVkVXBcbiAgICB9O1xuICB9KTtcbiAgcmV0dXJuIG91dDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZURlZmF1bHRTZXR0aW5ncygpOiBTdHJlYW1TaGllbGRTZXR0aW5ncyB7XG4gIHJldHVybiB7XG4gICAgc2V0dGluZ3NWZXJzaW9uOiA3LFxuICAgIGVuYWJsZWQ6IHRydWUsXG4gICAgYXV0b0hhbmRsZTogdHJ1ZSxcbiAgICBhdXRvU2tpcDogdHJ1ZSxcbiAgICBtdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgc3BlZWRVcEZhbGxiYWNrOiB0cnVlLCAvLyBBY2NlbGVyYXRlcyBub24tbGl2ZSBhZCBzZWdtZW50cyB1cCB0byBDaHJvbWl1bSdzIDE2eCBtYXhpbXVtIHBsYXliYWNrUmF0ZVxuICAgIHNwZWVkVXBSYXRlOiAxNi4wLFxuICAgIHNob3dPdmVybGF5OiB0cnVlLFxuICAgIG5vdGlmaWNhdGlvbnNFbmFibGVkOiBmYWxzZSxcbiAgICByZXNwZWN0TGl2ZVN0cmVhbXM6IHRydWUsXG4gICAgc2tpcERlbGF5TXM6IDUwLFxuICAgIGRlYnVnTG9nZ2luZzogZmFsc2UsXG4gICAgcGxhdGZvcm1zOiBjcmVhdGVEZWZhdWx0UGxhdGZvcm1Db25maWcoKVxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlRGVmYXVsdFN0YXRzKCk6IFN0cmVhbVNoaWVsZFN0YXRzIHtcbiAgcmV0dXJuIHtcbiAgICBhZHNEZXRlY3RlZDogMCxcbiAgICBhZHNTa2lwcGVkOiAwLFxuICAgIGFkc0hhbmRsZWRPdGhlcjogMCxcbiAgICBhZHNOb3RIYW5kbGVkOiAwLFxuICAgIGFkc011dGVkOiAwLFxuICAgIGFkc0Zhc3RGb3J3YXJkZWQ6IDAsXG4gICAgZXN0aW1hdGVkVGltZVNhdmVkU2Vjb25kczogMCxcbiAgICBieVBsYXRmb3JtOiB7fSxcbiAgICBsYXN0RXZlbnQ6IG51bGwsXG4gICAgdXBkYXRlZEF0OiBEYXRlLm5vdygpXG4gIH07XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IENocm9tZSBTdG9yYWdlIFdyYXBwZXIgd2l0aCBJbi1NZW1vcnkgVGVzdCBGYWxsYmFja1xuICovXG5cbmNvbnN0IG1lbW9yeUZhbGxiYWNrID0gbmV3IE1hcDxzdHJpbmcsIHVua25vd24+KCk7XG5cbmZ1bmN0aW9uIGNsb25lU2FmZTxUPih2YWx1ZTogVCk6IFQge1xuICBpZiAodmFsdWUgPT09IG51bGwgfHwgdHlwZW9mIHZhbHVlICE9PSAnb2JqZWN0JykgcmV0dXJuIHZhbHVlO1xuICB0cnkge1xuICAgIHJldHVybiBKU09OLnBhcnNlKEpTT04uc3RyaW5naWZ5KHZhbHVlKSkgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIGhhc0Nocm9tZUxvY2FsU3RvcmFnZSgpOiBib29sZWFuIHtcbiAgcmV0dXJuIChcbiAgICB0eXBlb2YgY2hyb21lICE9PSAndW5kZWZpbmVkJyAmJlxuICAgIEJvb2xlYW4oY2hyb21lPy5zdG9yYWdlPy5sb2NhbCkgJiZcbiAgICB0eXBlb2YgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0ID09PSAnZnVuY3Rpb24nXG4gICk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzdG9yYWdlR2V0PFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgaWYgKCFoYXNDaHJvbWVMb2NhbFN0b3JhZ2UoKSkge1xuICAgIHJldHVybiBtZW1vcnlGYWxsYmFjay5oYXMoa2V5KSA/IGNsb25lU2FmZShtZW1vcnlGYWxsYmFjay5nZXQoa2V5KSBhcyBUKSA6IGRlZmF1bHRWYWx1ZTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHtcbiAgICB0cnkge1xuICAgICAgY2hyb21lLnN0b3JhZ2UubG9jYWwuZ2V0KFtrZXldLCAocmVzdWx0KSA9PiB7XG4gICAgICAgIGlmIChjaHJvbWUucnVudGltZT8ubGFzdEVycm9yKSB7XG4gICAgICAgICAgcmVzb2x2ZShkZWZhdWx0VmFsdWUpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBpZiAocmVzdWx0ICYmIE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChyZXN1bHQsIGtleSkgJiYgcmVzdWx0W2tleV0gIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgIHJlc29sdmUocmVzdWx0W2tleV0gYXMgVCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmVzb2x2ZShkZWZhdWx0VmFsdWUpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJlc29sdmUoZGVmYXVsdFZhbHVlKTtcbiAgICB9XG4gIH0pO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc3RvcmFnZVNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPGJvb2xlYW4+IHtcbiAgaWYgKCFoYXNDaHJvbWVMb2NhbFN0b3JhZ2UoKSkge1xuICAgIG1lbW9yeUZhbGxiYWNrLnNldChrZXksIGNsb25lU2FmZSh2YWx1ZSkpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgIHRyeSB7XG4gICAgICBjaHJvbWUuc3RvcmFnZS5sb2NhbC5zZXQoeyBba2V5XTogdmFsdWUgfSwgKCkgPT4ge1xuICAgICAgICBpZiAoY2hyb21lLnJ1bnRpbWU/Lmxhc3RFcnJvcikge1xuICAgICAgICAgIHJlc29sdmUoZmFsc2UpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICByZXNvbHZlKHRydWUpO1xuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXNvbHZlKGZhbHNlKTtcbiAgICB9XG4gIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gb25TdG9yYWdlQ2hhbmdlPFQ+KFxuICBrZXk6IHN0cmluZyxcbiAgY2FsbGJhY2s6IChuZXdWYWx1ZTogVCB8IHVuZGVmaW5lZCwgb2xkVmFsdWU6IFQgfCB1bmRlZmluZWQpID0+IHZvaWRcbik6ICgpID0+IHZvaWQge1xuICBpZiAodHlwZW9mIGNocm9tZSA9PT0gJ3VuZGVmaW5lZCcgfHwgIWNocm9tZT8uc3RvcmFnZT8ub25DaGFuZ2VkKSB7XG4gICAgcmV0dXJuICgpID0+IHt9O1xuICB9XG4gIGNvbnN0IGxpc3RlbmVyID0gKGNoYW5nZXM6IFJlY29yZDxzdHJpbmcsIGNocm9tZS5zdG9yYWdlLlN0b3JhZ2VDaGFuZ2U+LCBhcmVhTmFtZTogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGFyZWFOYW1lICE9PSAnbG9jYWwnKSByZXR1cm47XG4gICAgaWYgKGNoYW5nZXMgJiYgT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eS5jYWxsKGNoYW5nZXMsIGtleSkpIHtcbiAgICAgIGNhbGxiYWNrKGNoYW5nZXNba2V5XS5uZXdWYWx1ZSBhcyBUIHwgdW5kZWZpbmVkLCBjaGFuZ2VzW2tleV0ub2xkVmFsdWUgYXMgVCB8IHVuZGVmaW5lZCk7XG4gICAgfVxuICB9O1xuICBjaHJvbWUuc3RvcmFnZS5vbkNoYW5nZWQuYWRkTGlzdGVuZXIobGlzdGVuZXIpO1xuICByZXR1cm4gKCkgPT4ge1xuICAgIHRyeSB7XG4gICAgICBjaHJvbWUuc3RvcmFnZS5vbkNoYW5nZWQucmVtb3ZlTGlzdGVuZXIobGlzdGVuZXIpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRXh0ZW5zaW9uIGNvbnRleHQgbWF5IGJlIGludmFsaWRhdGVkXG4gICAgfVxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2xlYXJNZW1vcnlTdG9yYWdlKCk6IHZvaWQge1xuICBtZW1vcnlGYWxsYmFjay5jbGVhcigpO1xufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBQcml2YWN5LVNhZmUgU3RydWN0dXJlZCBMb2dnZXIgJiBEaWFnbm9zdGljIFJpbmcgQnVmZmVyXG4gKiBOZXZlciBsb2dzIHZpZGVvIHRpdGxlcywgZnVsbCBVUkxzLCBvciBwZXJzb25hbCBpZGVudGlmaWVycy5cbiAqL1xuaW1wb3J0IHR5cGUgeyBEZWJ1Z0xvZ0VudHJ5IH0gZnJvbSAnLi4vc2hhcmVkL3R5cGVzJztcblxuY29uc3QgUFJFRklYID0gJ1tTdHJlYW1TaGllbGRdJztcbmNvbnN0IE1BWF9SSU5HX0VOVFJJRVMgPSA4MDtcbmNvbnN0IHJpbmdCdWZmZXI6IERlYnVnTG9nRW50cnlbXSA9IFtdO1xubGV0IGRlYnVnRW5hYmxlZCA9IGZhbHNlO1xuXG5leHBvcnQgZnVuY3Rpb24gc2V0RGVidWdFbmFibGVkKGVuYWJsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgZGVidWdFbmFibGVkID0gQm9vbGVhbihlbmFibGVkKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzRGVidWdFbmFibGVkKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gZGVidWdFbmFibGVkO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0RGVidWdMb2dzKCk6IERlYnVnTG9nRW50cnlbXSB7XG4gIHJldHVybiByaW5nQnVmZmVyLm1hcCgoaXRlbSkgPT4gKHsgLi4uaXRlbSB9KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjbGVhckRlYnVnTG9ncygpOiB2b2lkIHtcbiAgcmluZ0J1ZmZlci5sZW5ndGggPSAwO1xufVxuXG5mdW5jdGlvbiByZWNvcmRFbnRyeShsZXZlbDogRGVidWdMb2dFbnRyeVsnbGV2ZWwnXSwgc2NvcGU6IHN0cmluZywgbWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gIGlmIChyaW5nQnVmZmVyLmxlbmd0aCA+PSBNQVhfUklOR19FTlRSSUVTKSB7XG4gICAgcmluZ0J1ZmZlci5zaGlmdCgpO1xuICB9XG4gIHJpbmdCdWZmZXIucHVzaCh7XG4gICAgdHM6IERhdGUubm93KCksXG4gICAgbGV2ZWwsXG4gICAgc2NvcGUsXG4gICAgbWVzc2FnZTogbWVzc2FnZS5zbGljZSgwLCAyNjApXG4gIH0pO1xufVxuXG5mdW5jdGlvbiBmb3JtYXRBcmdzKGFyZ3M6IHVua25vd25bXSk6IHN0cmluZyB7XG4gIHJldHVybiBhcmdzXG4gICAgLm1hcCgoYXJnKSA9PiB7XG4gICAgICBpZiAoYXJnIGluc3RhbmNlb2YgRXJyb3IpIHJldHVybiBgJHthcmcubmFtZX06ICR7YXJnLm1lc3NhZ2V9YDtcbiAgICAgIGlmICh0eXBlb2YgYXJnID09PSAnc3RyaW5nJykgcmV0dXJuIGFyZztcbiAgICAgIHRyeSB7XG4gICAgICAgIHJldHVybiBKU09OLnN0cmluZ2lmeShhcmcpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybiBTdHJpbmcoYXJnKTtcbiAgICAgIH1cbiAgICB9KVxuICAgIC5qb2luKCcgJyk7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NvcGVkTG9nZ2VyIHtcbiAgZGVidWcoLi4uYXJnczogdW5rbm93bltdKTogdm9pZDtcbiAgaW5mbyguLi5hcmdzOiB1bmtub3duW10pOiB2b2lkO1xuICB3YXJuKC4uLmFyZ3M6IHVua25vd25bXSk6IHZvaWQ7XG4gIGVycm9yKC4uLmFyZ3M6IHVua25vd25bXSk6IHZvaWQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVMb2dnZXIoc2NvcGU6IHN0cmluZyk6IFNjb3BlZExvZ2dlciB7XG4gIGNvbnN0IHRhZyA9IGAke1BSRUZJWH1bJHtzY29wZX1dYDtcbiAgcmV0dXJuIHtcbiAgICBkZWJ1ZyguLi5hcmdzOiB1bmtub3duW10pIHtcbiAgICAgIGlmICghZGVidWdFbmFibGVkKSByZXR1cm47XG4gICAgICBjb25zdCBtc2cgPSBmb3JtYXRBcmdzKGFyZ3MpO1xuICAgICAgcmVjb3JkRW50cnkoJ2RlYnVnJywgc2NvcGUsIG1zZyk7XG4gICAgICBpZiAodHlwZW9mIGNvbnNvbGUgIT09ICd1bmRlZmluZWQnICYmIGNvbnNvbGUuZGVidWcpIHtcbiAgICAgICAgY29uc29sZS5kZWJ1Zyh0YWcsIG1zZyk7XG4gICAgICB9XG4gICAgfSxcbiAgICBpbmZvKC4uLmFyZ3M6IHVua25vd25bXSkge1xuICAgICAgaWYgKCFkZWJ1Z0VuYWJsZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IG1zZyA9IGZvcm1hdEFyZ3MoYXJncyk7XG4gICAgICByZWNvcmRFbnRyeSgnaW5mbycsIHNjb3BlLCBtc2cpO1xuICAgICAgaWYgKHR5cGVvZiBjb25zb2xlICE9PSAndW5kZWZpbmVkJyAmJiBjb25zb2xlLmluZm8pIHtcbiAgICAgICAgY29uc29sZS5pbmZvKHRhZywgbXNnKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHdhcm4oLi4uYXJnczogdW5rbm93bltdKSB7XG4gICAgICBjb25zdCBtc2cgPSBmb3JtYXRBcmdzKGFyZ3MpO1xuICAgICAgcmVjb3JkRW50cnkoJ3dhcm4nLCBzY29wZSwgbXNnKTtcbiAgICAgIGlmIChkZWJ1Z0VuYWJsZWQgJiYgdHlwZW9mIGNvbnNvbGUgIT09ICd1bmRlZmluZWQnICYmIGNvbnNvbGUud2Fybikge1xuICAgICAgICBjb25zb2xlLndhcm4odGFnLCBtc2cpO1xuICAgICAgfVxuICAgIH0sXG4gICAgZXJyb3IoLi4uYXJnczogdW5rbm93bltdKSB7XG4gICAgICBjb25zdCBtc2cgPSBmb3JtYXRBcmdzKGFyZ3MpO1xuICAgICAgcmVjb3JkRW50cnkoJ2Vycm9yJywgc2NvcGUsIG1zZyk7XG4gICAgICBpZiAodHlwZW9mIGNvbnNvbGUgIT09ICd1bmRlZmluZWQnICYmIGNvbnNvbGUuZXJyb3IpIHtcbiAgICAgICAgY29uc29sZS5lcnJvcih0YWcsIG1zZyk7XG4gICAgICB9XG4gICAgfVxuICB9O1xufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBTZXR0aW5ncyBNYW5hZ2VyICYgQ2FwYWJpbGl0eSBHdWFyZFxuICovXG5pbXBvcnQgeyBQTEFURk9STVMsIFNUT1JBR0VfS0VZUywgY3JlYXRlRGVmYXVsdFNldHRpbmdzIH0gZnJvbSAnLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgeyBvblN0b3JhZ2VDaGFuZ2UsIHN0b3JhZ2VHZXQsIHN0b3JhZ2VTZXQgfSBmcm9tICcuLi9zaGFyZWQvc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7XG4gIEVmZmVjdGl2ZVBsYXRmb3JtQ29uZmlnLFxuICBQbGF0Zm9ybUlkLFxuICBQbGF0Zm9ybVVzZXJDb25maWcsXG4gIFN0cmVhbVNoaWVsZFNldHRpbmdzXG59IGZyb20gJy4uL3NoYXJlZC90eXBlcyc7XG5pbXBvcnQgeyBzZXREZWJ1Z0VuYWJsZWQgfSBmcm9tICcuLi91dGlscy9sb2dnZXInO1xuXG5mdW5jdGlvbiBjbGFtcE51bWJlcih2YWw6IHVua25vd24sIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlciwgZmFsbGJhY2s6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IG4gPSBOdW1iZXIodmFsKTtcbiAgaWYgKCFOdW1iZXIuaXNGaW5pdGUobikpIHJldHVybiBmYWxsYmFjaztcbiAgcmV0dXJuIE1hdGgubWluKG1heCwgTWF0aC5tYXgobWluLCBuKSk7XG59XG5cbmV4cG9ydCB0eXBlIFNldHRpbmdzUGF0Y2ggPSBQYXJ0aWFsPE9taXQ8U3RyZWFtU2hpZWxkU2V0dGluZ3MsICdwbGF0Zm9ybXMnPj4gJiB7XG4gIHBsYXRmb3Jtcz86IFBhcnRpYWw8UmVjb3JkPFBsYXRmb3JtSWQsIFBhcnRpYWw8UGxhdGZvcm1Vc2VyQ29uZmlnPj4+O1xufTtcblxuZXhwb3J0IGZ1bmN0aW9uIG1lcmdlU2V0dGluZ3MocmF3OiB1bmtub3duKTogU3RyZWFtU2hpZWxkU2V0dGluZ3Mge1xuICBjb25zdCBkZWZhdWx0cyA9IGNyZWF0ZURlZmF1bHRTZXR0aW5ncygpO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiBkZWZhdWx0cztcbiAgfVxuXG4gIGNvbnN0IG9iaiA9IHJhdyBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgY29uc3QgbWVyZ2VkOiBTdHJlYW1TaGllbGRTZXR0aW5ncyA9IHtcbiAgICBzZXR0aW5nc1ZlcnNpb246IHR5cGVvZiBvYmouc2V0dGluZ3NWZXJzaW9uID09PSAnbnVtYmVyJyA/IG9iai5zZXR0aW5nc1ZlcnNpb24gOiBkZWZhdWx0cy5zZXR0aW5nc1ZlcnNpb24sXG4gICAgZW5hYmxlZDogdHlwZW9mIG9iai5lbmFibGVkID09PSAnYm9vbGVhbicgPyBvYmouZW5hYmxlZCA6IGRlZmF1bHRzLmVuYWJsZWQsXG4gICAgYXV0b0hhbmRsZTogdHlwZW9mIG9iai5hdXRvSGFuZGxlID09PSAnYm9vbGVhbicgPyBvYmouYXV0b0hhbmRsZSA6IGRlZmF1bHRzLmF1dG9IYW5kbGUsXG4gICAgYXV0b1NraXA6IHR5cGVvZiBvYmouYXV0b1NraXAgPT09ICdib29sZWFuJyA/IG9iai5hdXRvU2tpcCA6IGRlZmF1bHRzLmF1dG9Ta2lwLFxuICAgIG11dGVGYWxsYmFjazogdHlwZW9mIG9iai5tdXRlRmFsbGJhY2sgPT09ICdib29sZWFuJyA/IG9iai5tdXRlRmFsbGJhY2sgOiBkZWZhdWx0cy5tdXRlRmFsbGJhY2ssXG4gICAgc3BlZWRVcEZhbGxiYWNrOiB0eXBlb2Ygb2JqLnNwZWVkVXBGYWxsYmFjayA9PT0gJ2Jvb2xlYW4nID8gb2JqLnNwZWVkVXBGYWxsYmFjayA6IGRlZmF1bHRzLnNwZWVkVXBGYWxsYmFjayxcbiAgICBzcGVlZFVwUmF0ZTogY2xhbXBOdW1iZXIob2JqLnNwZWVkVXBSYXRlLCAxLjI1LCAzMC4wLCBkZWZhdWx0cy5zcGVlZFVwUmF0ZSksXG4gICAgc2hvd092ZXJsYXk6IHR5cGVvZiBvYmouc2hvd092ZXJsYXkgPT09ICdib29sZWFuJyA/IG9iai5zaG93T3ZlcmxheSA6IGRlZmF1bHRzLnNob3dPdmVybGF5LFxuICAgIG5vdGlmaWNhdGlvbnNFbmFibGVkOiB0eXBlb2Ygb2JqLm5vdGlmaWNhdGlvbnNFbmFibGVkID09PSAnYm9vbGVhbicgPyBvYmoubm90aWZpY2F0aW9uc0VuYWJsZWQgOiBkZWZhdWx0cy5ub3RpZmljYXRpb25zRW5hYmxlZCxcbiAgICByZXNwZWN0TGl2ZVN0cmVhbXM6IHR5cGVvZiBvYmoucmVzcGVjdExpdmVTdHJlYW1zID09PSAnYm9vbGVhbicgPyBvYmoucmVzcGVjdExpdmVTdHJlYW1zIDogZGVmYXVsdHMucmVzcGVjdExpdmVTdHJlYW1zLFxuICAgIHNraXBEZWxheU1zOiBjbGFtcE51bWJlcihvYmouc2tpcERlbGF5TXMsIDAsIDE1MDAsIGRlZmF1bHRzLnNraXBEZWxheU1zKSxcbiAgICBkZWJ1Z0xvZ2dpbmc6IHR5cGVvZiBvYmouZGVidWdMb2dnaW5nID09PSAnYm9vbGVhbicgPyBvYmouZGVidWdMb2dnaW5nIDogZGVmYXVsdHMuZGVidWdMb2dnaW5nLFxuICAgIHBsYXRmb3Jtczoge30gYXMgUmVjb3JkPFBsYXRmb3JtSWQsIFBsYXRmb3JtVXNlckNvbmZpZz5cbiAgfTtcblxuICBjb25zdCByYXdQbGF0Zm9ybXMgPSAob2JqLnBsYXRmb3JtcyAmJiB0eXBlb2Ygb2JqLnBsYXRmb3JtcyA9PT0gJ29iamVjdCcgPyBvYmoucGxhdGZvcm1zIDoge30pIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICAoT2JqZWN0LmtleXMoUExBVEZPUk1TKSBhcyBQbGF0Zm9ybUlkW10pLmZvckVhY2goKGlkKSA9PiB7XG4gICAgY29uc3QgZGVmUCA9IGRlZmF1bHRzLnBsYXRmb3Jtc1tpZF07XG4gICAgY29uc3QgdXNlclAgPSAocmF3UGxhdGZvcm1zW2lkXSAmJiB0eXBlb2YgcmF3UGxhdGZvcm1zW2lkXSA9PT0gJ29iamVjdCcgPyByYXdQbGF0Zm9ybXNbaWRdIDoge30pIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICAgIGNvbnN0IGNhcHMgPSBQTEFURk9STVNbaWRdLmNhcGFiaWxpdGllcztcbiAgICBtZXJnZWQucGxhdGZvcm1zW2lkXSA9IHtcbiAgICAgIGVuYWJsZWQ6IHR5cGVvZiB1c2VyUC5lbmFibGVkID09PSAnYm9vbGVhbicgPyB1c2VyUC5lbmFibGVkIDogZGVmUC5lbmFibGVkLFxuICAgICAgYXV0b0hhbmRsZTogdHlwZW9mIHVzZXJQLmF1dG9IYW5kbGUgPT09ICdib29sZWFuJyA/IHVzZXJQLmF1dG9IYW5kbGUgOiBkZWZQLmF1dG9IYW5kbGUsXG4gICAgICBhdXRvU2tpcDogdHlwZW9mIHVzZXJQLmF1dG9Ta2lwID09PSAnYm9vbGVhbicgPyB1c2VyUC5hdXRvU2tpcCA6IGRlZlAuYXV0b1NraXAsXG4gICAgICBtdXRlRmFsbGJhY2s6IHR5cGVvZiB1c2VyUC5tdXRlRmFsbGJhY2sgPT09ICdib29sZWFuJyA/IHVzZXJQLm11dGVGYWxsYmFjayA6IGRlZlAubXV0ZUZhbGxiYWNrLFxuICAgICAgLy8gU3RyaWN0IGNhcGFiaWxpdHkgZW5mb3JjZW1lbnQ6IERSTSBwbGF0Zm9ybXMgbmV2ZXIgZ2V0IHNwZWVkVXBGYWxsYmFja1xuICAgICAgc3BlZWRVcEZhbGxiYWNrOiBjYXBzLnN1cHBvcnRzU3BlZWRVcFxuICAgICAgICA/ICh0eXBlb2YgdXNlclAuc3BlZWRVcEZhbGxiYWNrID09PSAnYm9vbGVhbicgPyB1c2VyUC5zcGVlZFVwRmFsbGJhY2sgOiBkZWZQLnNwZWVkVXBGYWxsYmFjaylcbiAgICAgICAgOiBmYWxzZVxuICAgIH07XG4gIH0pO1xuXG4gIHJldHVybiBtZXJnZWQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZXNvbHZlRWZmZWN0aXZlQ29uZmlnKHNldHRpbmdzOiBTdHJlYW1TaGllbGRTZXR0aW5ncyB8IHVua25vd24sIHBsYXRmb3JtSWQ6IFBsYXRmb3JtSWQpOiBFZmZlY3RpdmVQbGF0Zm9ybUNvbmZpZyB7XG4gIGNvbnN0IHNhZmUgPSBtZXJnZVNldHRpbmdzKHNldHRpbmdzKTtcbiAgY29uc3QgbWV0YSA9IFBMQVRGT1JNU1twbGF0Zm9ybUlkXSB8fCBQTEFURk9STVMuZ2VuZXJpYztcbiAgY29uc3QgcENmZyA9IHNhZmUucGxhdGZvcm1zW21ldGEuaWRdIHx8IHNhZmUucGxhdGZvcm1zLmdlbmVyaWM7XG4gIGNvbnN0IGNhcHMgPSBtZXRhLmNhcGFiaWxpdGllcztcblxuICBjb25zdCBhdXRvSGFuZGxlID0gQm9vbGVhbihzYWZlLmF1dG9IYW5kbGUgJiYgcENmZy5hdXRvSGFuZGxlKTtcblxuICByZXR1cm4ge1xuICAgIHBsYXRmb3JtSWQ6IG1ldGEuaWQsXG4gICAgcGxhdGZvcm1OYW1lOiBtZXRhLm5hbWUsXG4gICAgZW5hYmxlZDogQm9vbGVhbihzYWZlLmVuYWJsZWQgJiYgcENmZy5lbmFibGVkKSxcbiAgICBhdXRvSGFuZGxlLFxuICAgIGF1dG9Ta2lwOiBCb29sZWFuKGF1dG9IYW5kbGUgJiYgc2FmZS5hdXRvU2tpcCAmJiBwQ2ZnLmF1dG9Ta2lwICYmIGNhcHMuc3VwcG9ydHNTa2lwQ2xpY2spLFxuICAgIG11dGVGYWxsYmFjazogQm9vbGVhbihhdXRvSGFuZGxlICYmIHNhZmUubXV0ZUZhbGxiYWNrICYmIHBDZmcubXV0ZUZhbGxiYWNrICYmIGNhcHMuc3VwcG9ydHNNdXRlRmFsbGJhY2spLFxuICAgIHNwZWVkVXBGYWxsYmFjazogQm9vbGVhbihhdXRvSGFuZGxlICYmIHNhZmUuc3BlZWRVcEZhbGxiYWNrICYmIHBDZmcuc3BlZWRVcEZhbGxiYWNrICYmIGNhcHMuc3VwcG9ydHNTcGVlZFVwKSxcbiAgICBzcGVlZFVwUmF0ZTogc2FmZS5zcGVlZFVwUmF0ZSxcbiAgICBzaG93T3ZlcmxheTogc2FmZS5zaG93T3ZlcmxheSxcbiAgICBub3RpZmljYXRpb25zRW5hYmxlZDogc2FmZS5ub3RpZmljYXRpb25zRW5hYmxlZCxcbiAgICByZXNwZWN0TGl2ZVN0cmVhbXM6IHNhZmUucmVzcGVjdExpdmVTdHJlYW1zLFxuICAgIHNraXBEZWxheU1zOiBzYWZlLnNraXBEZWxheU1zLFxuICAgIGRlYnVnTG9nZ2luZzogc2FmZS5kZWJ1Z0xvZ2dpbmcsXG4gICAgY2FwYWJpbGl0aWVzOiBjYXBzLFxuICAgIGxpbWl0YXRpb25zOiBtZXRhLmxpbWl0YXRpb25zXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBtaWdyYXRlUmF3U2V0dGluZ3MocmF3OiB1bmtub3duKTogeyBzZXR0aW5nczogU3RyZWFtU2hpZWxkU2V0dGluZ3M7IHVwZ3JhZGVkOiBib29sZWFuIH0ge1xuICBjb25zdCBkZWZhdWx0cyA9IGNyZWF0ZURlZmF1bHRTZXR0aW5ncygpO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiB7IHNldHRpbmdzOiBkZWZhdWx0cywgdXBncmFkZWQ6IGZhbHNlIH07XG4gIH1cbiAgY29uc3Qgb2JqID0gcmF3IGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICBjb25zdCB2ZXIgPSB0eXBlb2Ygb2JqLnNldHRpbmdzVmVyc2lvbiA9PT0gJ251bWJlcicgPyBvYmouc2V0dGluZ3NWZXJzaW9uIDogMDtcbiAgaWYgKHZlciA+PSA3KSB7XG4gICAgcmV0dXJuIHsgc2V0dGluZ3M6IG1lcmdlU2V0dGluZ3Mob2JqKSwgdXBncmFkZWQ6IGZhbHNlIH07XG4gIH1cbiAgY29uc3QgcmF3UGxhdGZvcm1zID0gKG9iai5wbGF0Zm9ybXMgJiYgdHlwZW9mIG9iai5wbGF0Zm9ybXMgPT09ICdvYmplY3QnID8geyAuLi4ob2JqLnBsYXRmb3JtcyBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikgfSA6IHt9KSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgY29uc3QgZW5hYmxlU3BlZWRGb3IgPSAoaWQ6IFBsYXRmb3JtSWQpID0+IHtcbiAgICBjb25zdCBjdXIgPSAocmF3UGxhdGZvcm1zW2lkXSAmJiB0eXBlb2YgcmF3UGxhdGZvcm1zW2lkXSA9PT0gJ29iamVjdCcgPyB7IC4uLihyYXdQbGF0Zm9ybXNbaWRdIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSB9IDoge30pIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICAgIGN1ci5zcGVlZFVwRmFsbGJhY2sgPSB0cnVlO1xuICAgIHJhd1BsYXRmb3Jtc1tpZF0gPSBjdXI7XG4gIH07XG4gIGlmICh2ZXIgPCA1KSB7XG4gICAgZW5hYmxlU3BlZWRGb3IoJ2ppb2hvdHN0YXInKTtcbiAgfVxuICBpZiAodmVyIDwgNikge1xuICAgIGVuYWJsZVNwZWVkRm9yKCdwcmltZXZpZGVvJyk7XG4gIH1cbiAgaWYgKHZlciA8IDcpIHtcbiAgICBlbmFibGVTcGVlZEZvcignc29ueWxpdicpO1xuICAgIGVuYWJsZVNwZWVkRm9yKCd6ZWU1Jyk7XG4gICAgZW5hYmxlU3BlZWRGb3IoJ2h1bHUnKTtcbiAgICBlbmFibGVTcGVlZEZvcignZ2VuZXJpYycpO1xuICB9XG4gIGNvbnN0IHBhdGNoOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiA9IHtcbiAgICAuLi5vYmosXG4gICAgc2V0dGluZ3NWZXJzaW9uOiA3LFxuICAgIHNwZWVkVXBGYWxsYmFjazogZGVmYXVsdHMuc3BlZWRVcEZhbGxiYWNrLFxuICAgIHNwZWVkVXBSYXRlOiB2ZXIgPCAyID8gZGVmYXVsdHMuc3BlZWRVcFJhdGUgOiBjbGFtcE51bWJlcihvYmouc3BlZWRVcFJhdGUsIDEuMjUsIDMwLjAsIGRlZmF1bHRzLnNwZWVkVXBSYXRlKSxcbiAgICBwbGF0Zm9ybXM6IHJhd1BsYXRmb3Jtc1xuICB9O1xuICBkZWxldGUgcGF0Y2guaGlkZUFkVmlzdWFscztcbiAgcmV0dXJuIHsgc2V0dGluZ3M6IG1lcmdlU2V0dGluZ3MocGF0Y2gpLCB1cGdyYWRlZDogdHJ1ZSB9O1xufVxuXG5leHBvcnQgY2xhc3MgU2V0dGluZ3NNYW5hZ2VyIHtcbiAgcHJpdmF0ZSBjdXJyZW50OiBTdHJlYW1TaGllbGRTZXR0aW5ncyA9IGNyZWF0ZURlZmF1bHRTZXR0aW5ncygpO1xuICBwcml2YXRlIHJlYWRvbmx5IGxpc3RlbmVycyA9IG5ldyBTZXQ8KHNldHRpbmdzOiBTdHJlYW1TaGllbGRTZXR0aW5ncykgPT4gdm9pZD4oKTtcbiAgcHJpdmF0ZSB1bnN1YlN0b3JhZ2U6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIGFzeW5jIGxvYWQoKTogUHJvbWlzZTxTdHJlYW1TaGllbGRTZXR0aW5ncz4ge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IHN0b3JhZ2VHZXQ8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCBudWxsPihTVE9SQUdFX0tFWVMuU0VUVElOR1MsIG51bGwpO1xuICAgIGNvbnN0IHsgc2V0dGluZ3MsIHVwZ3JhZGVkIH0gPSBtaWdyYXRlUmF3U2V0dGluZ3MocmF3KTtcbiAgICB0aGlzLmN1cnJlbnQgPSBzZXR0aW5ncztcbiAgICBpZiAodXBncmFkZWQpIHtcbiAgICAgIGF3YWl0IHN0b3JhZ2VTZXQoU1RPUkFHRV9LRVlTLlNFVFRJTkdTLCBzZXR0aW5ncyk7XG4gICAgfVxuICAgIHNldERlYnVnRW5hYmxlZCh0aGlzLmN1cnJlbnQuZGVidWdMb2dnaW5nKTtcbiAgICByZXR1cm4gdGhpcy5jdXJyZW50O1xuICB9XG5cbiAgYXN5bmMgdXBkYXRlKHBhdGNoOiBTZXR0aW5nc1BhdGNoKTogUHJvbWlzZTxTdHJlYW1TaGllbGRTZXR0aW5ncz4ge1xuICAgIGNvbnN0IG1lcmdlZFBsYXRmb3JtcyA9IHBhdGNoLnBsYXRmb3Jtc1xuICAgICAgPyB7IC4uLnRoaXMuY3VycmVudC5wbGF0Zm9ybXMgfVxuICAgICAgOiB0aGlzLmN1cnJlbnQucGxhdGZvcm1zO1xuXG4gICAgaWYgKHBhdGNoLnBsYXRmb3Jtcykge1xuICAgICAgZm9yIChjb25zdCBpZCBvZiBPYmplY3Qua2V5cyhwYXRjaC5wbGF0Zm9ybXMpIGFzIFBsYXRmb3JtSWRbXSkge1xuICAgICAgICBtZXJnZWRQbGF0Zm9ybXNbaWRdID0ge1xuICAgICAgICAgIC4uLih0aGlzLmN1cnJlbnQucGxhdGZvcm1zW2lkXSB8fCB7fSksXG4gICAgICAgICAgLi4uKHBhdGNoLnBsYXRmb3Jtc1tpZF0gfHwge30pXG4gICAgICAgIH0gYXMgUGxhdGZvcm1Vc2VyQ29uZmlnO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuY3VycmVudCA9IG1lcmdlU2V0dGluZ3Moe1xuICAgICAgLi4udGhpcy5jdXJyZW50LFxuICAgICAgLi4ucGF0Y2gsXG4gICAgICBwbGF0Zm9ybXM6IG1lcmdlZFBsYXRmb3Jtc1xuICAgIH0pO1xuICAgIHNldERlYnVnRW5hYmxlZCh0aGlzLmN1cnJlbnQuZGVidWdMb2dnaW5nKTtcbiAgICBhd2FpdCBzdG9yYWdlU2V0KFNUT1JBR0VfS0VZUy5TRVRUSU5HUywgdGhpcy5jdXJyZW50KTtcbiAgICB0aGlzLm5vdGlmeSgpO1xuICAgIHJldHVybiB0aGlzLmN1cnJlbnQ7XG4gIH1cblxuICBnZXRDdXJyZW50KCk6IFN0cmVhbVNoaWVsZFNldHRpbmdzIHtcbiAgICByZXR1cm4gdGhpcy5jdXJyZW50O1xuICB9XG5cbiAgcmVzb2x2ZUZvclBsYXRmb3JtKHBsYXRmb3JtSWQ6IFBsYXRmb3JtSWQpOiBFZmZlY3RpdmVQbGF0Zm9ybUNvbmZpZyB7XG4gICAgcmV0dXJuIHJlc29sdmVFZmZlY3RpdmVDb25maWcodGhpcy5jdXJyZW50LCBwbGF0Zm9ybUlkKTtcbiAgfVxuXG4gIHN1YnNjcmliZShmbjogKHNldHRpbmdzOiBTdHJlYW1TaGllbGRTZXR0aW5ncykgPT4gdm9pZCk6ICgpID0+IHZvaWQge1xuICAgIHRoaXMubGlzdGVuZXJzLmFkZChmbik7XG4gICAgcmV0dXJuICgpID0+IHRoaXMubGlzdGVuZXJzLmRlbGV0ZShmbik7XG4gIH1cblxuICB3YXRjaFN0b3JhZ2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudW5zdWJTdG9yYWdlKSByZXR1cm47XG4gICAgdGhpcy51bnN1YlN0b3JhZ2UgPSBvblN0b3JhZ2VDaGFuZ2U8dW5rbm93bj4oU1RPUkFHRV9LRVlTLlNFVFRJTkdTLCAobmV4dFZhbCkgPT4ge1xuICAgICAgdGhpcy5jdXJyZW50ID0gbWVyZ2VTZXR0aW5ncyhuZXh0VmFsKTtcbiAgICAgIHNldERlYnVnRW5hYmxlZCh0aGlzLmN1cnJlbnQuZGVidWdMb2dnaW5nKTtcbiAgICAgIHRoaXMubm90aWZ5KCk7XG4gICAgfSk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVuc3ViU3RvcmFnZSkge1xuICAgICAgdGhpcy51bnN1YlN0b3JhZ2UoKTtcbiAgICAgIHRoaXMudW5zdWJTdG9yYWdlID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5saXN0ZW5lcnMuY2xlYXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgbm90aWZ5KCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgZm4gb2YgdGhpcy5saXN0ZW5lcnMpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGZuKHRoaXMuY3VycmVudCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSXNvbGF0ZVxuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBTdGF0aXN0aWNzIE1hbmFnZXJcbiAqIEFjY3VyYXRlbHkgc2VwYXJhdGVzIERldGVjdGVkLCBWZXJpZmllZCBTa2lwcGVkLCBIYW5kbGVkIChPdGhlciksIGFuZCBOb3QgSGFuZGxlZCBhZHMuXG4gKi9cbmltcG9ydCB7IFNUT1JBR0VfS0VZUywgY3JlYXRlRGVmYXVsdFN0YXRzIH0gZnJvbSAnLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgeyBzdG9yYWdlR2V0LCBzdG9yYWdlU2V0IH0gZnJvbSAnLi4vc2hhcmVkL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUgeyBBZEV2ZW50UmVjb3JkLCBQbGF0Zm9ybUlkLCBQbGF0Zm9ybVN0YXRzLCBTdHJlYW1TaGllbGRTdGF0cyB9IGZyb20gJy4uL3NoYXJlZC90eXBlcyc7XG5cbmZ1bmN0aW9uIGVtcHR5UGxhdGZvcm1TdGF0cygpOiBQbGF0Zm9ybVN0YXRzIHtcbiAgcmV0dXJuIHtcbiAgICBkZXRlY3RlZDogMCxcbiAgICBza2lwcGVkOiAwLFxuICAgIGhhbmRsZWRPdGhlcjogMCxcbiAgICBub3RIYW5kbGVkOiAwLFxuICAgIG11dGVkOiAwLFxuICAgIGZhc3RGb3J3YXJkZWQ6IDAsXG4gICAgZXN0aW1hdGVkVGltZVNhdmVkU2Vjb25kczogMFxuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgU3RhdGlzdGljc01hbmFnZXIge1xuICBwcml2YXRlIHdyaXRlUXVldWU6IFByb21pc2U8U3RyZWFtU2hpZWxkU3RhdHM+ID0gUHJvbWlzZS5yZXNvbHZlKGNyZWF0ZURlZmF1bHRTdGF0cygpKTtcblxuICBhc3luYyBnZXRTdGF0cygpOiBQcm9taXNlPFN0cmVhbVNoaWVsZFN0YXRzPiB7XG4gICAgY29uc3Qgc3RvcmVkID0gYXdhaXQgc3RvcmFnZUdldDxQYXJ0aWFsPFN0cmVhbVNoaWVsZFN0YXRzPiB8IG51bGw+KFNUT1JBR0VfS0VZUy5TVEFUUywgbnVsbCk7XG4gICAgaWYgKCFzdG9yZWQgfHwgdHlwZW9mIHN0b3JlZCAhPT0gJ29iamVjdCcpIHtcbiAgICAgIHJldHVybiBjcmVhdGVEZWZhdWx0U3RhdHMoKTtcbiAgICB9XG4gICAgY29uc3QgYmFzZSA9IGNyZWF0ZURlZmF1bHRTdGF0cygpO1xuICAgIHJldHVybiB7XG4gICAgICAuLi5iYXNlLFxuICAgICAgLi4uc3RvcmVkLFxuICAgICAgYnlQbGF0Zm9ybTogc3RvcmVkLmJ5UGxhdGZvcm0gJiYgdHlwZW9mIHN0b3JlZC5ieVBsYXRmb3JtID09PSAnb2JqZWN0JyA/IHN0b3JlZC5ieVBsYXRmb3JtIDoge31cbiAgICB9O1xuICB9XG5cbiAgcmVjb3JkRXZlbnQoZXZlbnQ6IEFkRXZlbnRSZWNvcmQpOiBQcm9taXNlPFN0cmVhbVNoaWVsZFN0YXRzPiB7XG4gICAgdGhpcy53cml0ZVF1ZXVlID0gdGhpcy53cml0ZVF1ZXVlLnRoZW4oYXN5bmMgKCkgPT4ge1xuICAgICAgY29uc3Qgc3RhdHMgPSBhd2FpdCB0aGlzLmdldFN0YXRzKCk7XG4gICAgICBjb25zdCBwaWQ6IFBsYXRmb3JtSWQgPSBldmVudC5wbGF0Zm9ybUlkIHx8ICdnZW5lcmljJztcbiAgICAgIGlmICghc3RhdHMuYnlQbGF0Zm9ybVtwaWRdKSB7XG4gICAgICAgIHN0YXRzLmJ5UGxhdGZvcm1bcGlkXSA9IGVtcHR5UGxhdGZvcm1TdGF0cygpO1xuICAgICAgfVxuICAgICAgY29uc3QgcFN0YXRzID0gc3RhdHMuYnlQbGF0Zm9ybVtwaWRdITtcblxuICAgICAgY29uc3Qgc2F2ZWQgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKE51bWJlcihldmVudC5lc3RpbWF0ZWRTYXZlZFNlY29uZHMpIHx8IDApKTtcblxuICAgICAgc3dpdGNoIChldmVudC5raW5kKSB7XG4gICAgICAgIGNhc2UgJ0FEX0RFVEVDVEVEJzpcbiAgICAgICAgICBzdGF0cy5hZHNEZXRlY3RlZCArPSAxO1xuICAgICAgICAgIHBTdGF0cy5kZXRlY3RlZCArPSAxO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdBRF9TS0lQUEVEJzpcbiAgICAgICAgICBzdGF0cy5hZHNTa2lwcGVkICs9IDE7XG4gICAgICAgICAgcFN0YXRzLnNraXBwZWQgKz0gMTtcbiAgICAgICAgICBzdGF0cy5lc3RpbWF0ZWRUaW1lU2F2ZWRTZWNvbmRzICs9IHNhdmVkO1xuICAgICAgICAgIHBTdGF0cy5lc3RpbWF0ZWRUaW1lU2F2ZWRTZWNvbmRzICs9IHNhdmVkO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdBRF9IQU5ETEVEX09USEVSJzpcbiAgICAgICAgICBzdGF0cy5hZHNIYW5kbGVkT3RoZXIgKz0gMTtcbiAgICAgICAgICBwU3RhdHMuaGFuZGxlZE90aGVyICs9IDE7XG4gICAgICAgICAgaWYgKGV2ZW50Lm1lY2hhbmlzbSA9PT0gJ211dGUnKSB7XG4gICAgICAgICAgICBzdGF0cy5hZHNNdXRlZCArPSAxO1xuICAgICAgICAgICAgcFN0YXRzLm11dGVkICs9IDE7XG4gICAgICAgICAgfSBlbHNlIGlmIChldmVudC5tZWNoYW5pc20gPT09ICdzcGVlZC11cCcpIHtcbiAgICAgICAgICAgIHN0YXRzLmFkc0Zhc3RGb3J3YXJkZWQgKz0gMTtcbiAgICAgICAgICAgIHBTdGF0cy5mYXN0Rm9yd2FyZGVkICs9IDE7XG4gICAgICAgICAgICBzdGF0cy5lc3RpbWF0ZWRUaW1lU2F2ZWRTZWNvbmRzICs9IHNhdmVkO1xuICAgICAgICAgICAgcFN0YXRzLmVzdGltYXRlZFRpbWVTYXZlZFNlY29uZHMgKz0gc2F2ZWQ7XG4gICAgICAgICAgfVxuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdBRF9OT1RfSEFORExFRCc6XG4gICAgICAgICAgc3RhdHMuYWRzTm90SGFuZGxlZCArPSAxO1xuICAgICAgICAgIHBTdGF0cy5ub3RIYW5kbGVkICs9IDE7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ1RJTUVfU0FWRURfQURKVVNUJzpcbiAgICAgICAgICBzdGF0cy5lc3RpbWF0ZWRUaW1lU2F2ZWRTZWNvbmRzICs9IHNhdmVkO1xuICAgICAgICAgIHBTdGF0cy5lc3RpbWF0ZWRUaW1lU2F2ZWRTZWNvbmRzICs9IHNhdmVkO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBzdGF0cy5sYXN0RXZlbnQgPSB7XG4gICAgICAgIC4uLmV2ZW50LFxuICAgICAgICBwbGF0Zm9ybUlkOiBwaWQsXG4gICAgICAgIHRpbWVzdGFtcDogZXZlbnQudGltZXN0YW1wIHx8IERhdGUubm93KClcbiAgICAgIH07XG4gICAgICBzdGF0cy51cGRhdGVkQXQgPSBEYXRlLm5vdygpO1xuXG4gICAgICBhd2FpdCBzdG9yYWdlU2V0KFNUT1JBR0VfS0VZUy5TVEFUUywgc3RhdHMpO1xuICAgICAgcmV0dXJuIHN0YXRzO1xuICAgIH0pO1xuXG4gICAgcmV0dXJuIHRoaXMud3JpdGVRdWV1ZTtcbiAgfVxuXG4gIGFzeW5jIHJlc2V0KCk6IFByb21pc2U8U3RyZWFtU2hpZWxkU3RhdHM+IHtcbiAgICBjb25zdCBmcmVzaCA9IGNyZWF0ZURlZmF1bHRTdGF0cygpO1xuICAgIGF3YWl0IHN0b3JhZ2VTZXQoU1RPUkFHRV9LRVlTLlNUQVRTLCBmcmVzaCk7XG4gICAgcmV0dXJuIGZyZXNoO1xuICB9XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IE1hbmlmZXN0IFYzIEJhY2tncm91bmQgU2VydmljZSBXb3JrZXJcbiAqIFRhYi1saWZlY3ljbGUtc2FmZSBjb250cm9sbGVyOiB2YWxpZGF0ZXMgdGFiIElEcyBiZWZvcmUgZXZlcnkgY2hyb21lLmFjdGlvbiAvXG4gKiBjaHJvbWUuc2NyaXB0aW5nIGNhbGwsIGhhbmRsZXMgYXN5bmMgcmVqZWN0aW9ucyBwcm9wZXJseSwgY2xlYW5zIGNsb3NlZC9yZXBsYWNlZC9cbiAqIGRpc2NhcmRlZCB0YWJzLCBhbmQgcHJldmVudHMgdW5oYW5kbGVkIHByb21pc2UgcmVqZWN0aW9ucy5cbiAqL1xuaW1wb3J0IHsgbWVyZ2VTZXR0aW5ncywgbWlncmF0ZVJhd1NldHRpbmdzLCB0eXBlIFNldHRpbmdzUGF0Y2ggfSBmcm9tICcuLi9jb3JlL3NldHRpbmdzLW1hbmFnZXInO1xuaW1wb3J0IHsgU3RhdGlzdGljc01hbmFnZXIgfSBmcm9tICcuLi9jb3JlL3N0YXRpc3RpY3MtbWFuYWdlcic7XG5pbXBvcnQge1xuICBDT05URU5UX0NTU19SRUxfUEFUSCxcbiAgQ09OVEVOVF9TQ1JJUFRfUkVMX1BBVEgsXG4gIE1FU1NBR0VfVFlQRVMsXG4gIFNUT1JBR0VfS0VZUyxcbiAgY3JlYXRlRGVmYXVsdFN0YXRzXG59IGZyb20gJy4uL3NoYXJlZC9jb25zdGFudHMnO1xuaW1wb3J0IHsgc3RvcmFnZUdldCwgc3RvcmFnZVNldCB9IGZyb20gJy4uL3NoYXJlZC9zdG9yYWdlJztcbmltcG9ydCB0eXBlIHsgQWRFdmVudFJlY29yZCwgU3RyZWFtU2hpZWxkU2V0dGluZ3MsIFN0cmVhbVNoaWVsZFN0YXRzLCBUYWJTdGF0dXNTbmFwc2hvdCB9IGZyb20gJy4uL3NoYXJlZC90eXBlcyc7XG5pbXBvcnQgeyBjbGVhckRlYnVnTG9ncywgY3JlYXRlTG9nZ2VyLCBnZXREZWJ1Z0xvZ3MsIHNldERlYnVnRW5hYmxlZCB9IGZyb20gJy4uL3V0aWxzL2xvZ2dlcic7XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgdmFyIF9fU1RSRUFNU0hJRUxEX1RFU1RfTU9ERV9fOiBib29sZWFuIHwgdW5kZWZpbmVkO1xufVxuXG5jb25zdCBsb2cgPSBjcmVhdGVMb2dnZXIoJ1NlcnZpY2VXb3JrZXInKTtcbmNvbnN0IHN0YXRzTWFuYWdlciA9IG5ldyBTdGF0aXN0aWNzTWFuYWdlcigpO1xuY29uc3QgU0VTU0lPTl9UQUJfUFJFRklYID0gJ3RhYl9zdGF0dXNfJztcbmNvbnN0IG1lbW9yeVRhYlN0YXR1cyA9IG5ldyBNYXA8bnVtYmVyLCBUYWJTdGF0dXNTbmFwc2hvdD4oKTtcbmNvbnN0IHJlY2VudGx5Q2xvc2VkVGFicyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuXG5mdW5jdGlvbiBtYXJrVGFiQ2xvc2VkKHRhYklkOiBudW1iZXIpOiB2b2lkIHtcbiAgcmVjZW50bHlDbG9zZWRUYWJzLmFkZCh0YWJJZCk7XG4gIC8vIEtlZXAgY2xvc2VkLXRhYiBndWFyZCBib3VuZGVkIHRvIGF2b2lkIHVuYm91bmRlZCBncm93dGhcbiAgaWYgKHJlY2VudGx5Q2xvc2VkVGFicy5zaXplID4gMzAwKSB7XG4gICAgY29uc3Qgb2xkZXN0ID0gcmVjZW50bHlDbG9zZWRUYWJzLnZhbHVlcygpLm5leHQoKS52YWx1ZTtcbiAgICBpZiAob2xkZXN0ICE9PSB1bmRlZmluZWQpIHJlY2VudGx5Q2xvc2VkVGFicy5kZWxldGUob2xkZXN0KTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNFeHBlY3RlZFRhYkxpZmVjeWNsZUVycm9yKGVycjogdW5rbm93bik6IGJvb2xlYW4ge1xuICBjb25zdCBtc2cgPSBlcnIgaW5zdGFuY2VvZiBFcnJvciA/IGVyci5tZXNzYWdlIDogU3RyaW5nKGVyciB8fCAnJyk7XG4gIHJldHVybiAvbm8gdGFiIHdpdGggaWR8aW52YWxpZCB0YWIgaWR8dGFiIHdhcyBjbG9zZWR8dGFicyBjYW5ub3QgYmUgZWRpdGVkIHJpZ2h0IG5vd3xjYW5ub3QgYWNjZXNzIGEgY2hyb21lOlxcL1xcLyB1cmx8ZnJhbWUgd2l0aCBpZCAuKiB3YXMgcmVtb3ZlZHxyZWNlaXZpbmcgZW5kIGRvZXMgbm90IGV4aXN0L2kudGVzdChcbiAgICBtc2dcbiAgKTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gaXNUYWJWYWxpZCh0YWJJZDogbnVtYmVyKTogUHJvbWlzZTxib29sZWFuPiB7XG4gIGlmICh0eXBlb2YgdGFiSWQgIT09ICdudW1iZXInIHx8ICFOdW1iZXIuaXNJbnRlZ2VyKHRhYklkKSB8fCB0YWJJZCA8IDApIHJldHVybiBmYWxzZTtcbiAgaWYgKHJlY2VudGx5Q2xvc2VkVGFicy5oYXModGFiSWQpKSByZXR1cm4gZmFsc2U7XG4gIGlmICh0eXBlb2YgY2hyb21lID09PSAndW5kZWZpbmVkJyB8fCAhY2hyb21lLnRhYnM/LmdldCkgcmV0dXJuIHRydWU7IC8vIFVuaXQtdGVzdCBmYWxsYmFja1xuXG4gIHRyeSB7XG4gICAgY29uc3QgdGFiID0gYXdhaXQgY2hyb21lLnRhYnMuZ2V0KHRhYklkKTtcbiAgICByZXR1cm4gQm9vbGVhbih0YWIgJiYgdHlwZW9mIHRhYi5pZCA9PT0gJ251bWJlcicpO1xuICB9IGNhdGNoIChlcnIpIHtcbiAgICBpZiAoaXNFeHBlY3RlZFRhYkxpZmVjeWNsZUVycm9yKGVycikpIHtcbiAgICAgIGF3YWl0IHB1cmdlVGFiQ2FjaGUodGFiSWQpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBsb2cud2FybihgVW5leHBlY3RlZCBlcnJvciB2YWxpZGF0aW5nIHRhYiAke3RhYklkfWAsIGVycik7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG59XG5cbmZ1bmN0aW9uIGhhc1Nlc3Npb25TdG9yYWdlKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gdHlwZW9mIGNocm9tZSAhPT0gJ3VuZGVmaW5lZCcgJiYgQm9vbGVhbihjaHJvbWU/LnN0b3JhZ2U/LnNlc3Npb24pO1xufVxuXG5hc3luYyBmdW5jdGlvbiBwdXJnZVRhYkNhY2hlKHRhYklkOiBudW1iZXIpOiBQcm9taXNlPHZvaWQ+IHtcbiAgbWFya1RhYkNsb3NlZCh0YWJJZCk7XG4gIG1lbW9yeVRhYlN0YXR1cy5kZWxldGUodGFiSWQpO1xuICBpZiAoaGFzU2Vzc2lvblN0b3JhZ2UoKSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjaHJvbWUuc3RvcmFnZS5zZXNzaW9uLnJlbW92ZShbYCR7U0VTU0lPTl9UQUJfUFJFRklYfSR7dGFiSWR9YF0pO1xuICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgbG9nLndhcm4oYEZhaWxlZCBwdXJnaW5nIHNlc3Npb24gY2FjaGUgZm9yIHRhYiAke3RhYklkfWAsIGVycik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHNhdmVUYWJTdGF0dXModGFiSWQ6IG51bWJlciB8IHVuZGVmaW5lZCwgc3RhdHVzOiBUYWJTdGF0dXNTbmFwc2hvdCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAodHlwZW9mIHRhYklkICE9PSAnbnVtYmVyJyB8fCAhc3RhdHVzKSByZXR1cm47XG4gIGlmICghKGF3YWl0IGlzVGFiVmFsaWQodGFiSWQpKSkgcmV0dXJuO1xuXG4gIGNvbnN0IGV4aXN0aW5nID0gbWVtb3J5VGFiU3RhdHVzLmdldCh0YWJJZCk7XG4gIC8vIE5ldmVyIGxldCBhbiBpZGxlIGNoaWxkIGlmcmFtZSBvdmVyd3JpdGUgYW4gYWN0aXZlIHBsYXllciBzdGF0dXNcbiAgaWYgKGV4aXN0aW5nICYmIGV4aXN0aW5nLnBsYXllckRldGVjdGVkICYmICFzdGF0dXMucGxheWVyRGV0ZWN0ZWQgJiYgc3RhdHVzLmZyYW1lUm9sZSA9PT0gJ2lmcmFtZScpIHtcbiAgICByZXR1cm47XG4gIH1cblxuICBtZW1vcnlUYWJTdGF0dXMuc2V0KHRhYklkLCBzdGF0dXMpO1xuICBpZiAoaGFzU2Vzc2lvblN0b3JhZ2UoKSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjaHJvbWUuc3RvcmFnZS5zZXNzaW9uLnNldCh7IFtgJHtTRVNTSU9OX1RBQl9QUkVGSVh9JHt0YWJJZH1gXTogc3RhdHVzIH0pO1xuICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgbG9nLndhcm4oYEZhaWxlZCBjYWNoaW5nIHNlc3Npb24gc3RhdHVzIGZvciB0YWIgJHt0YWJJZH1gLCBlcnIpO1xuICAgIH1cbiAgfVxuXG4gIGF3YWl0IHVwZGF0ZVRhYkJhZGdlKHRhYklkLCBzdGF0dXMpO1xufVxuXG5hc3luYyBmdW5jdGlvbiBnZXRUYWJTdGF0dXModGFiSWQ6IG51bWJlciB8IHVuZGVmaW5lZCk6IFByb21pc2U8VGFiU3RhdHVzU25hcHNob3QgfCBudWxsPiB7XG4gIGlmICh0eXBlb2YgdGFiSWQgIT09ICdudW1iZXInIHx8IHJlY2VudGx5Q2xvc2VkVGFicy5oYXModGFiSWQpKSByZXR1cm4gbnVsbDtcbiAgaWYgKG1lbW9yeVRhYlN0YXR1cy5oYXModGFiSWQpKSB7XG4gICAgcmV0dXJuIG1lbW9yeVRhYlN0YXR1cy5nZXQodGFiSWQpID8/IG51bGw7XG4gIH1cbiAgaWYgKGhhc1Nlc3Npb25TdG9yYWdlKCkpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3Qga2V5ID0gYCR7U0VTU0lPTl9UQUJfUFJFRklYfSR7dGFiSWR9YDtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGNocm9tZS5zdG9yYWdlLnNlc3Npb24uZ2V0KFtrZXldKTtcbiAgICAgIGlmIChyZXMgJiYgcmVzW2tleV0pIHtcbiAgICAgICAgY29uc3Qgc25hcCA9IHJlc1trZXldIGFzIFRhYlN0YXR1c1NuYXBzaG90O1xuICAgICAgICBtZW1vcnlUYWJTdGF0dXMuc2V0KHRhYklkLCBzbmFwKTtcbiAgICAgICAgcmV0dXJuIHNuYXA7XG4gICAgICB9XG4gICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICBsb2cud2FybihgRmFpbGVkIHJlYWRpbmcgc2Vzc2lvbiBzdGF0dXMgZm9yIHRhYiAke3RhYklkfWAsIGVycik7XG4gICAgfVxuICB9XG4gIHJldHVybiBudWxsO1xufVxuXG5hc3luYyBmdW5jdGlvbiBjbGVhclRhYlN0YXR1cyh0YWJJZDogbnVtYmVyLCBvcHRpb25zOiB7IHRhYlJlbW92ZWQ/OiBib29sZWFuIH0gPSB7fSk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAob3B0aW9ucy50YWJSZW1vdmVkKSB7XG4gICAgbWFya1RhYkNsb3NlZCh0YWJJZCk7XG4gIH1cbiAgbWVtb3J5VGFiU3RhdHVzLmRlbGV0ZSh0YWJJZCk7XG4gIGlmIChoYXNTZXNzaW9uU3RvcmFnZSgpKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNocm9tZS5zdG9yYWdlLnNlc3Npb24ucmVtb3ZlKFtgJHtTRVNTSU9OX1RBQl9QUkVGSVh9JHt0YWJJZH1gXSk7XG4gICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICBsb2cud2FybihgRmFpbGVkIHJlbW92aW5nIHNlc3Npb24gc3RhdHVzIGZvciB0YWIgJHt0YWJJZH1gLCBlcnIpO1xuICAgIH1cbiAgfVxuXG4gIC8vIE5ldmVyIGNhbGwgY2hyb21lLmFjdGlvbi5zZXRCYWRnZVRleHQgb24gYW4gYWxyZWFkeS1yZW1vdmVkIHRhYiFcbiAgaWYgKCFvcHRpb25zLnRhYlJlbW92ZWQgJiYgKGF3YWl0IGlzVGFiVmFsaWQodGFiSWQpKSkge1xuICAgIGF3YWl0IHNhZmVTZXRCYWRnZSh0YWJJZCwgJycpO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHNhZmVTZXRCYWRnZSh0YWJJZDogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yPzogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmICh0eXBlb2YgY2hyb21lID09PSAndW5kZWZpbmVkJyB8fCAhY2hyb21lLmFjdGlvbikgcmV0dXJuO1xuICBpZiAocmVjZW50bHlDbG9zZWRUYWJzLmhhcyh0YWJJZCkpIHJldHVybjtcblxuICB0cnkge1xuICAgIGF3YWl0IGNocm9tZS5hY3Rpb24uc2V0QmFkZ2VUZXh0KHsgdGFiSWQsIHRleHQgfSk7XG4gICAgaWYgKGNvbG9yKSB7XG4gICAgICBhd2FpdCBjaHJvbWUuYWN0aW9uLnNldEJhZGdlQmFja2dyb3VuZENvbG9yKHsgdGFiSWQsIGNvbG9yIH0pO1xuICAgIH1cbiAgfSBjYXRjaCAoZXJyKSB7XG4gICAgaWYgKGlzRXhwZWN0ZWRUYWJMaWZlY3ljbGVFcnJvcihlcnIpKSB7XG4gICAgICBhd2FpdCBwdXJnZVRhYkNhY2hlKHRhYklkKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgbG9nLndhcm4oYFVuZXhwZWN0ZWQgYmFkZ2UgdXBkYXRlIGVycm9yIGZvciB0YWIgJHt0YWJJZH1gLCBlcnIpO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHVwZGF0ZVRhYkJhZGdlKHRhYklkOiBudW1iZXIsIHN0YXR1czogVGFiU3RhdHVzU25hcHNob3QpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKCFzdGF0dXMuZW5hYmxlZCkge1xuICAgIGF3YWl0IHNhZmVTZXRCYWRnZSh0YWJJZCwgJ09GRicsICcjNDc1NTY5Jyk7XG4gICAgcmV0dXJuO1xuICB9XG4gIGlmIChzdGF0dXMuYWRBY3RpdmUpIHtcbiAgICBhd2FpdCBzYWZlU2V0QmFkZ2UodGFiSWQsICdBRCcsICcjNGY0NmU1Jyk7XG4gICAgcmV0dXJuO1xuICB9XG4gIGF3YWl0IHNhZmVTZXRCYWRnZSh0YWJJZCwgJycpO1xufVxuXG5hc3luYyBmdW5jdGlvbiBwcnVuZVN0YWxlU2Vzc2lvblRhYnMoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmICghaGFzU2Vzc2lvblN0b3JhZ2UoKSB8fCB0eXBlb2YgY2hyb21lID09PSAndW5kZWZpbmVkJyB8fCAhY2hyb21lLnRhYnM/LnF1ZXJ5KSByZXR1cm47XG4gIHRyeSB7XG4gICAgY29uc3QgW29wZW5UYWJzLCBhbGxTZXNzaW9uXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGNocm9tZS50YWJzLnF1ZXJ5KHt9KSxcbiAgICAgIGNocm9tZS5zdG9yYWdlLnNlc3Npb24uZ2V0KG51bGwpXG4gICAgXSk7XG4gICAgY29uc3QgYWxpdmVJZHMgPSBuZXcgU2V0PG51bWJlcj4oXG4gICAgICBvcGVuVGFicy5tYXAoKHQpID0+IHQuaWQpLmZpbHRlcigoaWQpOiBpZCBpcyBudW1iZXIgPT4gdHlwZW9mIGlkID09PSAnbnVtYmVyJylcbiAgICApO1xuICAgIGNvbnN0IHN0YWxlS2V5czogc3RyaW5nW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IGtleSBvZiBPYmplY3Qua2V5cyhhbGxTZXNzaW9uIHx8IHt9KSkge1xuICAgICAgaWYgKCFrZXkuc3RhcnRzV2l0aChTRVNTSU9OX1RBQl9QUkVGSVgpKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHRhYklkID0gTnVtYmVyKGtleS5zbGljZShTRVNTSU9OX1RBQl9QUkVGSVgubGVuZ3RoKSk7XG4gICAgICBpZiAoIU51bWJlci5pc0ludGVnZXIodGFiSWQpIHx8ICFhbGl2ZUlkcy5oYXModGFiSWQpKSB7XG4gICAgICAgIHN0YWxlS2V5cy5wdXNoKGtleSk7XG4gICAgICAgIG1lbW9yeVRhYlN0YXR1cy5kZWxldGUodGFiSWQpO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoc3RhbGVLZXlzLmxlbmd0aCA+IDApIHtcbiAgICAgIGF3YWl0IGNocm9tZS5zdG9yYWdlLnNlc3Npb24ucmVtb3ZlKHN0YWxlS2V5cyk7XG4gICAgfVxuICB9IGNhdGNoIChlcnIpIHtcbiAgICBsb2cud2FybignRmFpbGVkIHBydW5pbmcgc3RhbGUgc2Vzc2lvbiB0YWJzJywgZXJyKTtcbiAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZ2V0U2V0dGluZ3MoKTogUHJvbWlzZTxTdHJlYW1TaGllbGRTZXR0aW5ncz4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBzdG9yYWdlR2V0PFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgbnVsbD4oU1RPUkFHRV9LRVlTLlNFVFRJTkdTLCBudWxsKTtcbiAgY29uc3QgeyBzZXR0aW5ncywgdXBncmFkZWQgfSA9IG1pZ3JhdGVSYXdTZXR0aW5ncyhyYXcpO1xuICBpZiAodXBncmFkZWQpIHtcbiAgICBhd2FpdCBzdG9yYWdlU2V0KFNUT1JBR0VfS0VZUy5TRVRUSU5HUywgc2V0dGluZ3MpO1xuICB9XG4gIHNldERlYnVnRW5hYmxlZChzZXR0aW5ncy5kZWJ1Z0xvZ2dpbmcpO1xuICByZXR1cm4gc2V0dGluZ3M7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiB1cGRhdGVTZXR0aW5ncyhwYXRjaDogU2V0dGluZ3NQYXRjaCB8IHVuZGVmaW5lZCk6IFByb21pc2U8U3RyZWFtU2hpZWxkU2V0dGluZ3M+IHtcbiAgY29uc3QgY3VycmVudCA9IGF3YWl0IGdldFNldHRpbmdzKCk7XG4gIGNvbnN0IG5leHRQbGF0Zm9ybXMgPSBwYXRjaD8ucGxhdGZvcm1zID8geyAuLi5jdXJyZW50LnBsYXRmb3JtcyB9IDogY3VycmVudC5wbGF0Zm9ybXM7XG4gIGlmIChwYXRjaD8ucGxhdGZvcm1zKSB7XG4gICAgZm9yIChjb25zdCBrZXkgb2YgT2JqZWN0LmtleXMocGF0Y2gucGxhdGZvcm1zKSBhcyBBcnJheTxrZXlvZiB0eXBlb2YgbmV4dFBsYXRmb3Jtcz4pIHtcbiAgICAgIG5leHRQbGF0Zm9ybXNba2V5XSA9IHtcbiAgICAgICAgLi4uKGN1cnJlbnQucGxhdGZvcm1zW2tleV0gfHwge30pLFxuICAgICAgICAuLi4ocGF0Y2gucGxhdGZvcm1zW2tleV0gfHwge30pXG4gICAgICB9O1xuICAgIH1cbiAgfVxuICBjb25zdCBtZXJnZWQgPSBtZXJnZVNldHRpbmdzKHtcbiAgICAuLi5jdXJyZW50LFxuICAgIC4uLihwYXRjaCB8fCB7fSksXG4gICAgcGxhdGZvcm1zOiBuZXh0UGxhdGZvcm1zXG4gIH0pO1xuICBhd2FpdCBzdG9yYWdlU2V0KFNUT1JBR0VfS0VZUy5TRVRUSU5HUywgbWVyZ2VkKTtcbiAgc2V0RGVidWdFbmFibGVkKG1lcmdlZC5kZWJ1Z0xvZ2dpbmcpO1xuICByZXR1cm4gbWVyZ2VkO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZ2V0U3RhdHMoKTogUHJvbWlzZTxTdHJlYW1TaGllbGRTdGF0cz4ge1xuICByZXR1cm4gc3RhdHNNYW5hZ2VyLmdldFN0YXRzKCk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiByZWNvcmRBZEV2ZW50KGV2ZW50OiBBZEV2ZW50UmVjb3JkKTogUHJvbWlzZTxTdHJlYW1TaGllbGRTdGF0cyB8IHZvaWQ+IHtcbiAgaWYgKCFldmVudCB8fCAhZXZlbnQua2luZCkgcmV0dXJuO1xuICBjb25zdCBzdGF0cyA9IGF3YWl0IHN0YXRzTWFuYWdlci5yZWNvcmRFdmVudChldmVudCk7XG4gIGlmIChldmVudC5raW5kID09PSAnQURfU0tJUFBFRCcpIHtcbiAgICBhd2FpdCBtYXliZVNlbmROb3RpZmljYXRpb24oZXZlbnQpO1xuICB9XG4gIHJldHVybiBzdGF0cztcbn1cblxuYXN5bmMgZnVuY3Rpb24gbWF5YmVTZW5kTm90aWZpY2F0aW9uKGV2ZW50OiBBZEV2ZW50UmVjb3JkKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmICh0eXBlb2YgY2hyb21lID09PSAndW5kZWZpbmVkJyB8fCAhY2hyb21lLm5vdGlmaWNhdGlvbnMpIHJldHVybjtcbiAgY29uc3Qgc2V0dGluZ3MgPSBhd2FpdCBnZXRTZXR0aW5ncygpO1xuICBpZiAoIXNldHRpbmdzLm5vdGlmaWNhdGlvbnNFbmFibGVkKSByZXR1cm47XG4gIHRyeSB7XG4gICAgY29uc3Qgc2F2ZWQgPSBldmVudC5lc3RpbWF0ZWRTYXZlZFNlY29uZHMgJiYgZXZlbnQuZXN0aW1hdGVkU2F2ZWRTZWNvbmRzID4gMFxuICAgICAgPyBgICh+JHtldmVudC5lc3RpbWF0ZWRTYXZlZFNlY29uZHN9cyBlc3QuIHNhdmVkKWBcbiAgICAgIDogJyc7XG4gICAgYXdhaXQgY2hyb21lLm5vdGlmaWNhdGlvbnMuY3JlYXRlKHtcbiAgICAgIHR5cGU6ICdiYXNpYycsXG4gICAgICBpY29uVXJsOiBjaHJvbWUucnVudGltZS5nZXRVUkwoJ2Fzc2V0cy9pY29ucy9pY29uMTI4LnBuZycpLFxuICAgICAgdGl0bGU6ICdTdHJlYW1TaGllbGQnLFxuICAgICAgbWVzc2FnZTogYFNraXBwZWQgYWQgb24gJHtldmVudC5wbGF0Zm9ybU5hbWUgfHwgJ3N0cmVhbWluZyBwbGF5ZXInfSR7c2F2ZWR9YCxcbiAgICAgIHNpbGVudDogdHJ1ZVxuICAgIH0pO1xuICB9IGNhdGNoIChlcnIpIHtcbiAgICBsb2cuZGVidWcoJ05vdGlmaWNhdGlvbiBza2lwcGVkIChwZXJtaXNzaW9uIHVuYXZhaWxhYmxlKScsIGVycik7XG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHJlc2V0U3RhdHMoKTogUHJvbWlzZTxTdHJlYW1TaGllbGRTdGF0cz4ge1xuICByZXR1cm4gc3RhdHNNYW5hZ2VyLnJlc2V0KCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBub3JtYWxpemVPcmlnaW5QYXR0ZXJucyhvcmlnaW5Pckhvc3Q6IHN0cmluZyk6IHN0cmluZ1tdIHtcbiAgaWYgKCFvcmlnaW5Pckhvc3QgfHwgdHlwZW9mIG9yaWdpbk9ySG9zdCAhPT0gJ3N0cmluZycpIHJldHVybiBbXTtcbiAgY29uc3QgdHJpbW1lZCA9IG9yaWdpbk9ySG9zdC50cmltKCk7XG4gIGlmICghdHJpbW1lZCkgcmV0dXJuIFtdO1xuICB0cnkge1xuICAgIGNvbnN0IHVybCA9IHRyaW1tZWQuaW5jbHVkZXMoJzovLycpID8gbmV3IFVSTCh0cmltbWVkKSA6IG5ldyBVUkwoYGh0dHBzOi8vJHt0cmltbWVkfWApO1xuICAgIGlmICh1cmwucHJvdG9jb2wgIT09ICdodHRwczonICYmIHVybC5wcm90b2NvbCAhPT0gJ2h0dHA6JykgcmV0dXJuIFtdO1xuICAgIGNvbnN0IGJhc2UgPSBgJHt1cmwucHJvdG9jb2x9Ly8ke3VybC5ob3N0bmFtZX0vKmA7XG4gICAgaWYgKCF0cmltbWVkLmluY2x1ZGVzKCc6Ly8nKSAmJiAhdXJsLmhvc3RuYW1lLnN0YXJ0c1dpdGgoJ3d3dy4nKSAmJiB1cmwuaG9zdG5hbWUuc3BsaXQoJy4nKS5sZW5ndGggPT09IDIpIHtcbiAgICAgIHJldHVybiBbYmFzZSwgYCR7dXJsLnByb3RvY29sfS8vd3d3LiR7dXJsLmhvc3RuYW1lfS8qYF07XG4gICAgfVxuICAgIHJldHVybiBbYmFzZV07XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBbXTtcbiAgfVxufVxuXG5mdW5jdGlvbiBzY3JpcHRJZEZvck9yaWdpbihwYXR0ZXJuOiBzdHJpbmcpOiBzdHJpbmcge1xuICBjb25zdCBzbHVnID0gcGF0dGVybi5yZXBsYWNlKC9bXmEtejAtOV0vZ2ksICdfJykudG9Mb3dlckNhc2UoKS5zbGljZSgwLCA2NCk7XG4gIHJldHVybiBgc3RyZWFtc2hpZWxkX2N1c3RvbV8ke3NsdWd9YDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gZ2V0Q3VzdG9tT3JpZ2lucygpOiBQcm9taXNlPHN0cmluZ1tdPiB7XG4gIGNvbnN0IGxpc3QgPSBhd2FpdCBzdG9yYWdlR2V0PHN0cmluZ1tdPihTVE9SQUdFX0tFWVMuQ1VTVE9NX09SSUdJTlMsIFtdKTtcbiAgcmV0dXJuIEFycmF5LmlzQXJyYXkobGlzdCkgPyBsaXN0IDogW107XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHN5bmNDdXN0b21PcmlnaW5TY3JpcHRzKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAodHlwZW9mIGNocm9tZSA9PT0gJ3VuZGVmaW5lZCcgfHwgIWNocm9tZS5zY3JpcHRpbmcpIHJldHVybjtcbiAgY29uc3Qgb3JpZ2lucyA9IGF3YWl0IGdldEN1c3RvbU9yaWdpbnMoKTtcbiAgaWYgKG9yaWdpbnMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgbGV0IGV4aXN0aW5nOiBjaHJvbWUuc2NyaXB0aW5nLlJlZ2lzdGVyZWRDb250ZW50U2NyaXB0W10gPSBbXTtcbiAgdHJ5IHtcbiAgICBleGlzdGluZyA9IGF3YWl0IGNocm9tZS5zY3JpcHRpbmcuZ2V0UmVnaXN0ZXJlZENvbnRlbnRTY3JpcHRzKCk7XG4gIH0gY2F0Y2ggKGVycikge1xuICAgIGxvZy53YXJuKCdGYWlsZWQgcmVhZGluZyByZWdpc3RlcmVkIGNvbnRlbnQgc2NyaXB0cycsIGVycik7XG4gIH1cbiAgY29uc3QgZXhpc3RpbmdJZHMgPSBuZXcgU2V0KGV4aXN0aW5nLm1hcCgocykgPT4gcy5pZCkpO1xuXG4gIGZvciAoY29uc3QgcGF0dGVybiBvZiBvcmlnaW5zKSB7XG4gICAgY29uc3QgaWQgPSBzY3JpcHRJZEZvck9yaWdpbihwYXR0ZXJuKTtcbiAgICBpZiAoZXhpc3RpbmdJZHMuaGFzKGlkKSkgY29udGludWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNocm9tZS5zY3JpcHRpbmcucmVnaXN0ZXJDb250ZW50U2NyaXB0cyhbXG4gICAgICAgIHtcbiAgICAgICAgICBpZCxcbiAgICAgICAgICBtYXRjaGVzOiBbcGF0dGVybl0sXG4gICAgICAgICAganM6IFtDT05URU5UX1NDUklQVF9SRUxfUEFUSF0sXG4gICAgICAgICAgY3NzOiBbQ09OVEVOVF9DU1NfUkVMX1BBVEhdLFxuICAgICAgICAgIHJ1bkF0OiAnZG9jdW1lbnRfc3RhcnQnLFxuICAgICAgICAgIGFsbEZyYW1lczogdHJ1ZSxcbiAgICAgICAgICBwZXJzaXN0QWNyb3NzU2Vzc2lvbnM6IHRydWVcbiAgICAgICAgfVxuICAgICAgXSk7XG4gICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICBsb2cud2FybihgRmFpbGVkIHN5bmNpbmcgZHluYW1pYyBzY3JpcHQgZm9yICR7cGF0dGVybn1gLCBlcnIpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiByZWdpc3RlckN1c3RvbU9yaWdpbihvcmlnaW5JbnB1dDogc3RyaW5nLCBhY3RpdmVUYWJJZD86IG51bWJlcikge1xuICBjb25zdCBwYXR0ZXJucyA9IG5vcm1hbGl6ZU9yaWdpblBhdHRlcm5zKG9yaWdpbklucHV0KTtcbiAgaWYgKHBhdHRlcm5zLmxlbmd0aCA9PT0gMCkge1xuICAgIHJldHVybiB7IG9rOiBmYWxzZSwgZXJyb3I6ICdJbnZhbGlkIHdlYnNpdGUgb3JpZ2luJyB9O1xuICB9XG5cbiAgY29uc3Qgb3JpZ2lucyA9IGF3YWl0IGdldEN1c3RvbU9yaWdpbnMoKTtcbiAgZm9yIChjb25zdCBwIG9mIHBhdHRlcm5zKSB7XG4gICAgaWYgKCFvcmlnaW5zLmluY2x1ZGVzKHApKSBvcmlnaW5zLnB1c2gocCk7XG4gIH1cbiAgYXdhaXQgc3RvcmFnZVNldChTVE9SQUdFX0tFWVMuQ1VTVE9NX09SSUdJTlMsIG9yaWdpbnMpO1xuXG4gIGlmICh0eXBlb2YgY2hyb21lICE9PSAndW5kZWZpbmVkJyAmJiBjaHJvbWUuc2NyaXB0aW5nKSB7XG4gICAgZm9yIChjb25zdCBwYXR0ZXJuIG9mIHBhdHRlcm5zKSB7XG4gICAgICBjb25zdCBpZCA9IHNjcmlwdElkRm9yT3JpZ2luKHBhdHRlcm4pO1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgY2hyb21lLnNjcmlwdGluZy51bnJlZ2lzdGVyQ29udGVudFNjcmlwdHMoeyBpZHM6IFtpZF0gfSkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgICBhd2FpdCBjaHJvbWUuc2NyaXB0aW5nLnJlZ2lzdGVyQ29udGVudFNjcmlwdHMoW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkLFxuICAgICAgICAgICAgbWF0Y2hlczogW3BhdHRlcm5dLFxuICAgICAgICAgICAganM6IFtDT05URU5UX1NDUklQVF9SRUxfUEFUSF0sXG4gICAgICAgICAgICBjc3M6IFtDT05URU5UX0NTU19SRUxfUEFUSF0sXG4gICAgICAgICAgICBydW5BdDogJ2RvY3VtZW50X3N0YXJ0JyxcbiAgICAgICAgICAgIGFsbEZyYW1lczogdHJ1ZSxcbiAgICAgICAgICAgIHBlcnNpc3RBY3Jvc3NTZXNzaW9uczogdHJ1ZVxuICAgICAgICAgIH1cbiAgICAgICAgXSk7XG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgbG9nLndhcm4oYEZhaWxlZCByZWdpc3RlcmluZyBkeW5hbWljIHNjcmlwdCBmb3IgJHtwYXR0ZXJufWAsIGVycik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHR5cGVvZiBhY3RpdmVUYWJJZCA9PT0gJ251bWJlcicgJiYgKGF3YWl0IGlzVGFiVmFsaWQoYWN0aXZlVGFiSWQpKSkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgdGFiID0gYXdhaXQgY2hyb21lLnRhYnMuZ2V0KGFjdGl2ZVRhYklkKTtcbiAgICAgICAgaWYgKHRhYj8udXJsICYmIC9eaHR0cHM/Oi9pLnRlc3QodGFiLnVybCkpIHtcbiAgICAgICAgICBhd2FpdCBjaHJvbWUuc2NyaXB0aW5nLmluc2VydENTUyh7XG4gICAgICAgICAgICB0YXJnZXQ6IHsgdGFiSWQ6IGFjdGl2ZVRhYklkLCBhbGxGcmFtZXM6IHRydWUgfSxcbiAgICAgICAgICAgIGZpbGVzOiBbQ09OVEVOVF9DU1NfUkVMX1BBVEhdXG4gICAgICAgICAgfSk7XG4gICAgICAgICAgYXdhaXQgY2hyb21lLnNjcmlwdGluZy5leGVjdXRlU2NyaXB0KHtcbiAgICAgICAgICAgIHRhcmdldDogeyB0YWJJZDogYWN0aXZlVGFiSWQsIGFsbEZyYW1lczogdHJ1ZSB9LFxuICAgICAgICAgICAgZmlsZXM6IFtDT05URU5UX1NDUklQVF9SRUxfUEFUSF1cbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgIGlmICghaXNFeHBlY3RlZFRhYkxpZmVjeWNsZUVycm9yKGVycikpIHtcbiAgICAgICAgICBsb2cud2FybihgSW1tZWRpYXRlIGFjdGl2ZSB0YWIgaW5qZWN0aW9uIGZhaWxlZCBmb3IgdGFiICR7YWN0aXZlVGFiSWR9YCwgZXJyKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB7IG9rOiB0cnVlLCBwYXR0ZXJucywgb3JpZ2lucyB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiB1bnJlZ2lzdGVyQ3VzdG9tT3JpZ2luKG9yaWdpbklucHV0OiBzdHJpbmcpIHtcbiAgY29uc3Qgb3JpZ2lucyA9IGF3YWl0IGdldEN1c3RvbU9yaWdpbnMoKTtcbiAgY29uc3QgZmlsdGVyZWQgPSBvcmlnaW5zLmZpbHRlcigoaXRlbSkgPT4gaXRlbSAhPT0gb3JpZ2luSW5wdXQpO1xuICBhd2FpdCBzdG9yYWdlU2V0KFNUT1JBR0VfS0VZUy5DVVNUT01fT1JJR0lOUywgZmlsdGVyZWQpO1xuXG4gIGlmICh0eXBlb2YgY2hyb21lICE9PSAndW5kZWZpbmVkJyAmJiBjaHJvbWUuc2NyaXB0aW5nKSB7XG4gICAgY29uc3QgaWQgPSBzY3JpcHRJZEZvck9yaWdpbihvcmlnaW5JbnB1dCk7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNocm9tZS5zY3JpcHRpbmcudW5yZWdpc3RlckNvbnRlbnRTY3JpcHRzKHsgaWRzOiBbaWRdIH0pO1xuICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgbG9nLmRlYnVnKGBVbnJlZ2lzdGVyIGNvbnRlbnQgc2NyaXB0ICR7aWR9IHNraXBwZWRgLCBlcnIpO1xuICAgIH1cbiAgfVxuICBpZiAodHlwZW9mIGNocm9tZSAhPT0gJ3VuZGVmaW5lZCcgJiYgY2hyb21lLnBlcm1pc3Npb25zKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNocm9tZS5wZXJtaXNzaW9ucy5yZW1vdmUoeyBvcmlnaW5zOiBbb3JpZ2luSW5wdXRdIH0pO1xuICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgbG9nLmRlYnVnKGBQZXJtaXNzaW9uIHJlbW92YWwgZm9yICR7b3JpZ2luSW5wdXR9IHNraXBwZWRgLCBlcnIpO1xuICAgIH1cbiAgfVxuICByZXR1cm4geyBvazogdHJ1ZSwgb3JpZ2luczogZmlsdGVyZWQgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTZXJ2aWNlV29ya2VyTWVzc2FnZSB7XG4gIHR5cGU6IHN0cmluZztcbiAgdGFiSWQ/OiBudW1iZXI7XG4gIHN0YXR1cz86IFRhYlN0YXR1c1NuYXBzaG90O1xuICBldmVudD86IEFkRXZlbnRSZWNvcmQ7XG4gIHBhdGNoPzogU2V0dGluZ3NQYXRjaDtcbiAgb3JpZ2luPzogc3RyaW5nO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gaGFuZGxlTWVzc2FnZShtc2c6IFNlcnZpY2VXb3JrZXJNZXNzYWdlLCBzZW5kZXI/OiBjaHJvbWUucnVudGltZS5NZXNzYWdlU2VuZGVyKTogUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPj4ge1xuICBpZiAoIW1zZyB8fCB0eXBlb2YgbXNnICE9PSAnb2JqZWN0JykgcmV0dXJuIHsgb2s6IGZhbHNlIH07XG5cbiAgc3dpdGNoIChtc2cudHlwZSkge1xuICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5SRVBPUlRfU1RBVFVTOiB7XG4gICAgICBjb25zdCB0YWJJZCA9IHNlbmRlcj8udGFiPy5pZCA/PyBtc2cudGFiSWQ7XG4gICAgICBpZiAobXNnLnN0YXR1cyAmJiB0eXBlb2YgdGFiSWQgPT09ICdudW1iZXInKSB7XG4gICAgICAgIGF3YWl0IHNhdmVUYWJTdGF0dXModGFiSWQsIG1zZy5zdGF0dXMpO1xuICAgICAgfVxuICAgICAgcmV0dXJuIHsgb2s6IHRydWUgfTtcbiAgICB9XG4gICAgY2FzZSBNRVNTQUdFX1RZUEVTLlJFUE9SVF9BRF9FVkVOVDoge1xuICAgICAgaWYgKG1zZy5ldmVudCkge1xuICAgICAgICBhd2FpdCByZWNvcmRBZEV2ZW50KG1zZy5ldmVudCk7XG4gICAgICB9XG4gICAgICByZXR1cm4geyBvazogdHJ1ZSB9O1xuICAgIH1cbiAgICBjYXNlIE1FU1NBR0VfVFlQRVMuR0VUX1RBQl9TVEFUVVM6IHtcbiAgICAgIGNvbnN0IHN0YXR1cyA9IGF3YWl0IGdldFRhYlN0YXR1cyhtc2cudGFiSWQpO1xuICAgICAgcmV0dXJuIHsgb2s6IHRydWUsIHN0YXR1cyB9O1xuICAgIH1cbiAgICBjYXNlIE1FU1NBR0VfVFlQRVMuR0VUX1NFVFRJTkdTOiB7XG4gICAgICBjb25zdCBzZXR0aW5ncyA9IGF3YWl0IGdldFNldHRpbmdzKCk7XG4gICAgICByZXR1cm4geyBvazogdHJ1ZSwgc2V0dGluZ3MgfTtcbiAgICB9XG4gICAgY2FzZSBNRVNTQUdFX1RZUEVTLlVQREFURV9TRVRUSU5HUzoge1xuICAgICAgY29uc3Qgc2V0dGluZ3MgPSBhd2FpdCB1cGRhdGVTZXR0aW5ncyhtc2cucGF0Y2gpO1xuICAgICAgcmV0dXJuIHsgb2s6IHRydWUsIHNldHRpbmdzIH07XG4gICAgfVxuICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5HRVRfU1RBVFM6IHtcbiAgICAgIGNvbnN0IHN0YXRzID0gYXdhaXQgZ2V0U3RhdHMoKTtcbiAgICAgIHJldHVybiB7IG9rOiB0cnVlLCBzdGF0cyB9O1xuICAgIH1cbiAgICBjYXNlIE1FU1NBR0VfVFlQRVMuUkVTRVRfU1RBVFM6IHtcbiAgICAgIGNvbnN0IHN0YXRzID0gYXdhaXQgcmVzZXRTdGF0cygpO1xuICAgICAgcmV0dXJuIHsgb2s6IHRydWUsIHN0YXRzIH07XG4gICAgfVxuICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5HRVRfQ1VTVE9NX09SSUdJTlM6IHtcbiAgICAgIGNvbnN0IG9yaWdpbnMgPSBhd2FpdCBnZXRDdXN0b21PcmlnaW5zKCk7XG4gICAgICByZXR1cm4geyBvazogdHJ1ZSwgb3JpZ2lucyB9O1xuICAgIH1cbiAgICBjYXNlIE1FU1NBR0VfVFlQRVMuUkVHSVNURVJfQ1VTVE9NX09SSUdJTjoge1xuICAgICAgcmV0dXJuIHJlZ2lzdGVyQ3VzdG9tT3JpZ2luKG1zZy5vcmlnaW4gfHwgJycsIG1zZy50YWJJZCk7XG4gICAgfVxuICAgIGNhc2UgTUVTU0FHRV9UWVBFUy5VTlJFR0lTVEVSX0NVU1RPTV9PUklHSU46IHtcbiAgICAgIHJldHVybiB1bnJlZ2lzdGVyQ3VzdG9tT3JpZ2luKG1zZy5vcmlnaW4gfHwgJycpO1xuICAgIH1cbiAgICBjYXNlIE1FU1NBR0VfVFlQRVMuR0VUX0RFQlVHX0xPR1M6IHtcbiAgICAgIHJldHVybiB7IG9rOiB0cnVlLCBsb2dzOiBnZXREZWJ1Z0xvZ3MoKSB9O1xuICAgIH1cbiAgICBjYXNlIE1FU1NBR0VfVFlQRVMuQ0xFQVJfREVCVUdfTE9HUzoge1xuICAgICAgY2xlYXJEZWJ1Z0xvZ3MoKTtcbiAgICAgIHJldHVybiB7IG9rOiB0cnVlLCBsb2dzOiBbXSB9O1xuICAgIH1cbiAgICBkZWZhdWx0OlxuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBlcnJvcjogJ1Vua25vd24gbWVzc2FnZSB0eXBlJyB9O1xuICB9XG59XG5cbmlmICh0eXBlb2YgY2hyb21lICE9PSAndW5kZWZpbmVkJyAmJiBjaHJvbWUucnVudGltZSAmJiAhZ2xvYmFsVGhpcy5fX1NUUkVBTVNISUVMRF9URVNUX01PREVfXykge1xuICBjaHJvbWUucnVudGltZS5vbkluc3RhbGxlZC5hZGRMaXN0ZW5lcigoKSA9PiB7XG4gICAgdm9pZCAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgZ2V0U2V0dGluZ3MoKTtcbiAgICAgICAgY29uc3QgZXhpc3RpbmdTdGF0cyA9IGF3YWl0IHN0b3JhZ2VHZXQoU1RPUkFHRV9LRVlTLlNUQVRTLCBudWxsKTtcbiAgICAgICAgaWYgKCFleGlzdGluZ1N0YXRzKSB7XG4gICAgICAgICAgYXdhaXQgc3RvcmFnZVNldChTVE9SQUdFX0tFWVMuU1RBVFMsIGNyZWF0ZURlZmF1bHRTdGF0cygpKTtcbiAgICAgICAgfVxuICAgICAgICBhd2FpdCBzeW5jQ3VzdG9tT3JpZ2luU2NyaXB0cygpO1xuICAgICAgICBhd2FpdCBwcnVuZVN0YWxlU2Vzc2lvblRhYnMoKTtcbiAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICBsb2cud2FybignRXJyb3IgZHVyaW5nIG9uSW5zdGFsbGVkIGluaXRpYWxpemF0aW9uJywgZXJyKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICB9KTtcblxuICBjaHJvbWUucnVudGltZS5vblN0YXJ0dXAuYWRkTGlzdGVuZXIoKCkgPT4ge1xuICAgIHZvaWQgKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IHN5bmNDdXN0b21PcmlnaW5TY3JpcHRzKCk7XG4gICAgICAgIGF3YWl0IHBydW5lU3RhbGVTZXNzaW9uVGFicygpO1xuICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgIGxvZy53YXJuKCdFcnJvciBkdXJpbmcgb25TdGFydHVwIHN5bmMnLCBlcnIpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gIH0pO1xuXG4gIGNocm9tZS5ydW50aW1lLm9uTWVzc2FnZS5hZGRMaXN0ZW5lcigobXNnOiBTZXJ2aWNlV29ya2VyTWVzc2FnZSwgc2VuZGVyLCBzZW5kUmVzcG9uc2UpID0+IHtcbiAgICBoYW5kbGVNZXNzYWdlKG1zZywgc2VuZGVyKVxuICAgICAgLnRoZW4oKHJlcykgPT4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIHNlbmRSZXNwb25zZShyZXMpO1xuICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAvLyBSZXNwb25zZSBjaGFubmVsIGNsb3NlZCBpZiBzZW5kZXIgbmF2aWdhdGVkL2Nsb3NlZFxuICAgICAgICB9XG4gICAgICB9KVxuICAgICAgLmNhdGNoKChlcnI6IHVua25vd24pID0+IHtcbiAgICAgICAgbG9nLndhcm4oYE1lc3NhZ2UgaGFuZGxlciBlcnJvciAoJHttc2c/LnR5cGUgfHwgJ3Vua25vd24nfSlgLCBlcnIpO1xuICAgICAgICB0cnkge1xuICAgICAgICAgIHNlbmRSZXNwb25zZSh7IG9rOiBmYWxzZSwgZXJyb3I6IGVyciBpbnN0YW5jZW9mIEVycm9yID8gZXJyLm1lc3NhZ2UgOiBTdHJpbmcoZXJyKSB9KTtcbiAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgLy8gUmVzcG9uc2UgY2hhbm5lbCBjbG9zZWRcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH0pO1xuXG4gIGlmIChjaHJvbWUudGFicykge1xuICAgIGNocm9tZS50YWJzLm9uQ3JlYXRlZC5hZGRMaXN0ZW5lcigodGFiKSA9PiB7XG4gICAgICBpZiAodHlwZW9mIHRhYi5pZCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgcmVjZW50bHlDbG9zZWRUYWJzLmRlbGV0ZSh0YWIuaWQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY2hyb21lLnRhYnMub25SZW1vdmVkLmFkZExpc3RlbmVyKCh0YWJJZCkgPT4ge1xuICAgICAgdm9pZCBjbGVhclRhYlN0YXR1cyh0YWJJZCwgeyB0YWJSZW1vdmVkOiB0cnVlIH0pO1xuICAgIH0pO1xuXG4gICAgY2hyb21lLnRhYnMub25SZXBsYWNlZD8uYWRkTGlzdGVuZXIoKF9hZGRlZFRhYklkLCByZW1vdmVkVGFiSWQpID0+IHtcbiAgICAgIHZvaWQgY2xlYXJUYWJTdGF0dXMocmVtb3ZlZFRhYklkLCB7IHRhYlJlbW92ZWQ6IHRydWUgfSk7XG4gICAgfSk7XG5cbiAgICBjaHJvbWUudGFicy5vblVwZGF0ZWQuYWRkTGlzdGVuZXIoKHRhYklkLCBjaGFuZ2VJbmZvKSA9PiB7XG4gICAgICBpZiAoY2hhbmdlSW5mby5zdGF0dXMgPT09ICdsb2FkaW5nJyAmJiBjaGFuZ2VJbmZvLnVybCkge1xuICAgICAgICB2b2lkIGNsZWFyVGFiU3RhdHVzKHRhYklkLCB7IHRhYlJlbW92ZWQ6IGZhbHNlIH0pO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY2hyb21lLnRhYnMub25BY3RpdmF0ZWQuYWRkTGlzdGVuZXIoKHsgdGFiSWQgfSkgPT4ge1xuICAgICAgcmVjZW50bHlDbG9zZWRUYWJzLmRlbGV0ZSh0YWJJZCk7XG4gICAgICB2b2lkIChhc3luYyAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGNhY2hlZCA9IGF3YWl0IGdldFRhYlN0YXR1cyh0YWJJZCk7XG4gICAgICAgIGlmIChjYWNoZWQgJiYgKGF3YWl0IGlzVGFiVmFsaWQodGFiSWQpKSkge1xuICAgICAgICAgIGF3YWl0IHVwZGF0ZVRhYkJhZGdlKHRhYklkLCBjYWNoZWQpO1xuICAgICAgICB9XG4gICAgICB9KSgpO1xuICAgIH0pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7QUFnQk8sTUFBTSxTQUFTO0FBQUEsSUFDcEIsTUFBTTtBQUFBLElBQ04sbUJBQW1CO0FBQUEsSUFDbkIscUJBQXFCO0FBQUEsSUFDckIsY0FBYztBQUFBLElBQ2QsaUJBQWlCO0FBQUEsSUFDakIsYUFBYTtBQUFBLElBQ2IscUJBQXFCO0FBQUEsSUFDckIsbUJBQW1CO0FBQUEsSUFDbkIsYUFBYTtBQUFBLElBQ2IsWUFBWTtBQUFBLElBQ1osY0FBYztBQUFBLElBQ2QsaUJBQWlCO0FBQUEsSUFDakIsYUFBYTtBQUFBLElBQ2IsT0FBTztBQUFBLEVBQ1Q7QUFFTyxNQUFNLG1CQUE2QyxvQkFBSSxJQUFpQjtBQUFBLElBQzdFLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxFQUNULENBQUM7QUEyQk0sTUFBTSxZQUE4RDtBQUFBLElBQ3pFLFNBQVM7QUFBQSxNQUNQLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLGNBQWMsQ0FBQyxhQUFhO0FBQUEsTUFDNUIsY0FBYztBQUFBLFFBQ1osbUJBQW1CO0FBQUEsUUFDbkIsc0JBQXNCO0FBQUEsUUFDdEIsaUJBQWlCO0FBQUEsUUFDakIsdUJBQXVCO0FBQUEsUUFDdkIsY0FBYztBQUFBLFFBQ2QsY0FBYztBQUFBLFFBQ2QscUJBQXFCLENBQUMsNEJBQTRCLCtCQUErQix1QkFBdUIsMEJBQTBCO0FBQUEsTUFDcEk7QUFBQSxNQUNBLGFBQWE7QUFBQSxRQUNYO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQSxZQUFZO0FBQUEsTUFDVixJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFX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
