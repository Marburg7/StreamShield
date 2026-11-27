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
  var AD_TYPES = {
    UNKNOWN: "UNKNOWN",
    PRE_ROLL: "PRE_ROLL",
    MID_ROLL: "MID_ROLL",
    POST_ROLL: "POST_ROLL",
    SKIPPABLE: "SKIPPABLE",
    NON_SKIPPABLE: "NON_SKIPPABLE",
    LIVE_BREAK: "LIVE_BREAK",
    BUMPER: "BUMPER",
    SSAI: "SSAI"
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

  // src/utils/dom.ts
  var clickCooldownMap = /* @__PURE__ */ new WeakMap();
  var DEFAULT_CLICK_COOLDOWN_MS = 1e3;
  function getOpenShadowRoots(root, maxDepth = 4) {
    const roots = [];
    const queue = [{ node: root, depth: 0 }];
    const visited = /* @__PURE__ */ new Set();
    while (queue.length > 0) {
      const item = queue.shift();
      if (visited.has(item.node) || item.depth > maxDepth) continue;
      visited.add(item.node);
      if (item.node instanceof Element && item.node.shadowRoot) {
        roots.push(item.node.shadowRoot);
        queue.push({ node: item.node.shadowRoot, depth: item.depth + 1 });
      }
      if ("querySelectorAll" in item.node) {
        try {
          const children = item.node.querySelectorAll("*");
          for (let i = 0; i < children.length && i < 250; i++) {
            const child = children[i];
            if (child.shadowRoot) {
              roots.push(child.shadowRoot);
              queue.push({ node: child.shadowRoot, depth: item.depth + 1 });
            }
          }
        } catch {
        }
      }
    }
    return roots;
  }
  function queryAll(root, selectors, pierceShadow = false) {
    if (!root || typeof root.querySelectorAll !== "function") return [];
    const results = [];
    const seen = /* @__PURE__ */ new Set();
    const scanRoot = (scope) => {
      for (let i = 0; i < selectors.length; i++) {
        try {
          const list = scope.querySelectorAll(selectors[i]);
          for (let j = 0; j < list.length; j++) {
            if (!seen.has(list[j])) {
              seen.add(list[j]);
              results.push(list[j]);
            }
          }
        } catch {
        }
      }
    };
    scanRoot(root);
    if (pierceShadow) {
      for (const sr of getOpenShadowRoots(root)) {
        scanRoot(sr);
      }
    }
    return results;
  }
  function queryFirstVisible(root, selectors, pierceShadow = false) {
    const all = queryAll(root, selectors, pierceShadow);
    for (let i = 0; i < all.length; i++) {
      if (isElementVisible(all[i])) return all[i];
    }
    return null;
  }
  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    let cur = el;
    let hops = 0;
    const hasComputedStyle = typeof window !== "undefined" && typeof window.getComputedStyle === "function";
    while (cur && hops < 6) {
      if (cur instanceof HTMLElement && cur.hidden) return false;
      if (cur.getAttribute("aria-hidden") === "true") return false;
      if (hasComputedStyle) {
        const style = window.getComputedStyle(cur);
        if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse" || parseFloat(style.opacity) === 0) {
          return false;
        }
      }
      cur = cur.parentElement;
      hops += 1;
    }
    if (typeof el.getBoundingClientRect === "function") {
      const rect = el.getBoundingClientRect();
      const hasLayoutEngine = typeof navigator !== "undefined" && !/jsdom/i.test(navigator.userAgent || "");
      if (hasLayoutEngine && (rect.width <= 0 || rect.height <= 0)) {
        return false;
      }
    }
    return true;
  }
  function isButtonActionable(el) {
    if (!el || !isElementVisible(el)) return false;
    if (el.disabled === true) return false;
    if (el.getAttribute("disabled") !== null) return false;
    if (el.getAttribute("aria-disabled") === "true") return false;
    if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
      const style = window.getComputedStyle(el);
      if (style.pointerEvents === "none") return false;
    }
    return true;
  }
  function safeClick(el, cooldownMs = DEFAULT_CLICK_COOLDOWN_MS) {
    if (!isButtonActionable(el)) return false;
    const now = Date.now();
    const lastClick = clickCooldownMap.get(el) || 0;
    if (now - lastClick < cooldownMs) {
      return false;
    }
    clickCooldownMap.set(el, now);
    try {
      if (typeof el.focus === "function") {
        try {
          el.focus({ preventScroll: true });
        } catch {
        }
      }
      const rect = typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : null;
      const cx = rect && rect.width > 0 ? Math.round(rect.left + rect.width / 2) : 0;
      const cy = rect && rect.height > 0 ? Math.round(rect.top + rect.height / 2) : 0;
      const mouseOpts = {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        detail: 1,
        clientX: cx,
        clientY: cy
      };
      if (typeof PointerEvent === "function") {
        el.dispatchEvent(new PointerEvent("pointerdown", { ...mouseOpts, isPrimary: true, pointerType: "mouse" }));
      }
      if (typeof MouseEvent === "function") {
        el.dispatchEvent(new MouseEvent("mousedown", mouseOpts));
      }
      if (typeof PointerEvent === "function") {
        el.dispatchEvent(new PointerEvent("pointerup", { ...mouseOpts, isPrimary: true, pointerType: "mouse" }));
      }
      if (typeof MouseEvent === "function") {
        el.dispatchEvent(new MouseEvent("mouseup", mouseOpts));
      }
      if (typeof el.click === "function") {
        el.click();
      } else if (typeof MouseEvent === "function") {
        el.dispatchEvent(new MouseEvent("click", mouseOpts));
      }
      return true;
    } catch {
      return false;
    }
  }
  function getTextContent(el) {
    if (!el) return "";
    const htmlEl = el;
    const raw = typeof htmlEl.innerText === "string" && htmlEl.innerText.trim() ? htmlEl.innerText : el.textContent || "";
    return raw.replace(/\s+/g, " ").trim().slice(0, 240);
  }
  function parseCountdownSeconds(text) {
    if (!text || typeof text !== "string") return null;
    const clean = text.trim();
    if (!clean) return null;
    const clockMatch = clean.match(/\b(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\b/);
    if (clockMatch) {
      const hours = clockMatch[1] ? parseInt(clockMatch[1], 10) : 0;
      const mins = parseInt(clockMatch[2], 10);
      const secs = parseInt(clockMatch[3], 10);
      if (Number.isFinite(hours) && Number.isFinite(mins) && Number.isFinite(secs)) {
        return hours * 3600 + mins * 60 + secs;
      }
    }
    const secMatch = clean.match(/\b(?:in\s+)?(\d{1,3})\s*(?:s|sec|secs|second|seconds)\b/i);
    if (secMatch) {
      const val = parseInt(secMatch[1], 10);
      if (Number.isFinite(val)) return val;
    }
    const skipInMatch = clean.match(/\bskip(?:\s+ad)?\s+in\s+(\d{1,3})\b/i);
    if (skipInMatch) {
      const val = parseInt(skipInMatch[1], 10);
      if (Number.isFinite(val)) return val;
    }
    const pureNum = clean.match(/^(\d{1,3})$/);
    if (pureNum) {
      const val = parseInt(pureNum[1], 10);
      if (Number.isFinite(val) && val <= 600) return val;
    }
    return null;
  }
  function findPlayerStageContainer(video, maxSteps = 12) {
    if (!video || !video.parentElement) return null;
    if (typeof document !== "undefined" && document.fullscreenElement instanceof HTMLElement && document.fullscreenElement.contains(video)) {
      return document.fullscreenElement;
    }
    let best = video.parentElement;
    let cur = video.parentElement;
    const vRect = typeof video.getBoundingClientRect === "function" ? video.getBoundingClientRect() : null;
    const vh = typeof window !== "undefined" ? window.innerHeight || 1080 : 1080;
    for (let i = 0; i < maxSteps && cur && cur !== document.body && cur !== document.documentElement; i++) {
      const tag = cur.tagName;
      if (tag === "MAIN" || tag === "BODY" || tag === "HTML") break;
      if (vRect && vRect.width > 100 && typeof cur.getBoundingClientRect === "function") {
        const cRect = cur.getBoundingClientRect();
        if (cRect.height > Math.max(vRect.height * 1.6, vh + 80)) {
          break;
        }
        if (cRect.width >= vRect.width * 0.85 && cRect.height >= vRect.height * 0.85) {
          best = cur;
        }
      } else {
        if (typeof cur.getBoundingClientRect === "function") {
          const cRect = cur.getBoundingClientRect();
          if (cRect.height > vh + 120) {
            break;
          }
        }
        const cls = `${cur.className || ""} ${cur.id || ""}`.toLowerCase();
        if (/player|video|shaka|stage|watch|container|wrapper|overlay/.test(cls) || i < 4) {
          best = cur;
        }
      }
      cur = cur.parentElement;
    }
    return best;
  }
  function findPrimaryVideo(root, pierceShadow = false) {
    const scope = root && typeof root.querySelectorAll === "function" ? root : typeof document !== "undefined" ? document : null;
    if (!scope) return null;
    const videos = queryAll(scope, ["video"], pierceShadow);
    if (videos.length === 0) return null;
    if (videos.length === 1) {
      return videos[0].isConnected ? videos[0] : null;
    }
    let bestVideo = null;
    let bestScore = -1;
    for (let i = 0; i < videos.length; i++) {
      const v = videos[i];
      if (!v.isConnected) continue;
      let score = 0;
      if (isElementVisible(v)) score += 1e3;
      if (typeof v.getBoundingClientRect === "function") {
        const rect = v.getBoundingClientRect();
        const area = rect.width * rect.height;
        if (area >= 4e4) score += 500;
        score += Math.min(400, Math.floor(area / 2e3));
      }
      if (v.readyState >= 2) score += 300;
      if (!v.paused && !v.ended) score += 450;
      if (v.currentSrc || v.src) score += 150;
      if (Number.isFinite(v.duration) && v.duration > 0) score += 100;
      if (score > bestScore) {
        bestScore = score;
        bestVideo = v;
      }
    }
    return bestVideo;
  }
  function findButtonByText(root, patterns, selector = 'button, [role="button"], a[role="button"]', pierceShadow = false) {
    if (!root) return null;
    const candidates = queryAll(root, [selector], pierceShadow);
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!isButtonActionable(el)) continue;
      const label = [
        getTextContent(el),
        el.getAttribute("aria-label") || "",
        el.getAttribute("title") || ""
      ].join(" ").trim();
      if (!label) continue;
      for (let p = 0; p < patterns.length; p++) {
        if (patterns[p].test(label)) {
          return el;
        }
      }
    }
    return null;
  }

  // src/utils/timing.ts
  function debounce(fn, waitMs) {
    let timerId = null;
    const debounced = function(...args) {
      if (timerId !== null) clearTimeout(timerId);
      timerId = setTimeout(() => {
        timerId = null;
        fn.apply(this, args);
      }, waitMs);
    };
    debounced.cancel = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    };
    return debounced;
  }
  function throttle(fn, limitMs) {
    let lastRun = 0;
    let trailingTimer = null;
    let pendingArgs = null;
    let pendingThis = null;
    const throttled = function(...args) {
      const now = Date.now();
      const remaining = limitMs - (now - lastRun);
      if (remaining <= 0) {
        if (trailingTimer !== null) {
          clearTimeout(trailingTimer);
          trailingTimer = null;
        }
        lastRun = now;
        fn.apply(this, args);
      } else {
        pendingArgs = args;
        pendingThis = this;
        if (trailingTimer === null) {
          trailingTimer = setTimeout(() => {
            trailingTimer = null;
            lastRun = Date.now();
            const a = pendingArgs;
            const t = pendingThis;
            pendingArgs = null;
            pendingThis = null;
            if (a) fn.apply(t, a);
          }, remaining);
        }
      }
    };
    throttled.cancel = () => {
      if (trailingTimer !== null) {
        clearTimeout(trailingTimer);
        trailingTimer = null;
      }
      pendingArgs = null;
      pendingThis = null;
    };
    return throttled;
  }
  function createTimerRegistry() {
    const timeouts = /* @__PURE__ */ new Set();
    const intervals = /* @__PURE__ */ new Set();
    return {
      setTimeout(fn, delayMs) {
        const id = setTimeout(() => {
          timeouts.delete(id);
          fn();
        }, delayMs);
        timeouts.add(id);
        return id;
      },
      clearTimeout(id) {
        if (id != null) {
          clearTimeout(id);
          timeouts.delete(id);
        }
      },
      setInterval(fn, intervalMs) {
        const id = setInterval(fn, intervalMs);
        intervals.add(id);
        return id;
      },
      clearInterval(id) {
        if (id != null) {
          clearInterval(id);
          intervals.delete(id);
        }
      },
      clearAll() {
        for (const id of timeouts) clearTimeout(id);
        for (const id of intervals) clearInterval(id);
        timeouts.clear();
        intervals.clear();
      },
      get activeCount() {
        return timeouts.size + intervals.size;
      }
    };
  }

  // src/core/ad-state-machine.ts
  var ALLOWED_TRANSITIONS = {
    [STATES.IDLE]: /* @__PURE__ */ new Set([
      STATES.PLATFORM_DETECTED,
      STATES.PLAYER_INITIALIZING,
      STATES.PLAYER_READY,
      STATES.ERROR
    ]),
    [STATES.PLATFORM_DETECTED]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.PLAYER_READY,
      STATES.AD_DETECTED,
      STATES.ERROR
    ]),
    [STATES.PLAYER_INITIALIZING]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_READY,
      STATES.CONTENT_PLAYING,
      STATES.AD_DETECTED,
      STATES.AD_WAITING_FOR_SKIP,
      STATES.AD_SKIP_AVAILABLE,
      STATES.UNSUPPORTED,
      STATES.ERROR
    ]),
    [STATES.PLAYER_READY]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.CONTENT_PLAYING,
      STATES.AD_DETECTED,
      STATES.AD_WAITING_FOR_SKIP,
      STATES.AD_SKIP_AVAILABLE,
      STATES.UNSUPPORTED,
      STATES.ERROR
    ]),
    [STATES.CONTENT_PLAYING]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.PLAYER_READY,
      STATES.AD_DETECTED,
      STATES.AD_WAITING_FOR_SKIP,
      STATES.AD_SKIP_AVAILABLE,
      STATES.UNSUPPORTED,
      STATES.ERROR
    ]),
    [STATES.AD_DETECTED]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.AD_WAITING_FOR_SKIP,
      STATES.AD_SKIP_AVAILABLE,
      STATES.AD_HANDLING,
      STATES.AD_COMPLETED,
      STATES.UNSUPPORTED,
      STATES.ERROR
    ]),
    [STATES.AD_WAITING_FOR_SKIP]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.AD_SKIP_AVAILABLE,
      STATES.AD_HANDLING,
      STATES.AD_COMPLETED,
      STATES.UNSUPPORTED,
      STATES.ERROR
    ]),
    [STATES.AD_SKIP_AVAILABLE]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.AD_WAITING_FOR_SKIP,
      STATES.AD_HANDLING,
      STATES.AD_COMPLETED,
      STATES.ERROR
    ]),
    [STATES.AD_HANDLING]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.AD_WAITING_FOR_SKIP,
      STATES.AD_SKIP_AVAILABLE,
      STATES.AD_HANDLED,
      STATES.AD_COMPLETED,
      STATES.UNSUPPORTED,
      STATES.ERROR
    ]),
    [STATES.AD_HANDLED]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.AD_DETECTED,
      STATES.AD_WAITING_FOR_SKIP,
      STATES.AD_SKIP_AVAILABLE,
      STATES.AD_COMPLETED,
      STATES.CONTENT_RESUMED,
      STATES.ERROR
    ]),
    [STATES.AD_COMPLETED]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.AD_DETECTED,
      STATES.AD_WAITING_FOR_SKIP,
      STATES.AD_SKIP_AVAILABLE,
      STATES.CONTENT_RESUMED,
      STATES.CONTENT_PLAYING,
      STATES.ERROR
    ]),
    [STATES.CONTENT_RESUMED]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.PLAYER_READY,
      STATES.CONTENT_PLAYING,
      STATES.AD_DETECTED,
      STATES.AD_WAITING_FOR_SKIP,
      STATES.AD_SKIP_AVAILABLE,
      STATES.ERROR
    ]),
    [STATES.UNSUPPORTED]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLAYER_INITIALIZING,
      STATES.AD_SKIP_AVAILABLE,
      STATES.AD_HANDLING,
      STATES.AD_COMPLETED,
      STATES.CONTENT_RESUMED,
      STATES.CONTENT_PLAYING,
      STATES.ERROR
    ]),
    [STATES.ERROR]: /* @__PURE__ */ new Set([
      STATES.IDLE,
      STATES.PLATFORM_DETECTED,
      STATES.PLAYER_INITIALIZING,
      STATES.PLAYER_READY,
      STATES.CONTENT_PLAYING
    ])
  };
  var AdStateMachine = class {
    constructor(eventBus, logger) {
      this.eventBus = eventBus;
      this.logger = logger;
    }
    state = STATES.IDLE;
    previousState = null;
    enteredAt = Date.now();
    transitionCount = 0;
    context = {};
    getState() {
      return this.state;
    }
    getPreviousState() {
      return this.previousState;
    }
    getEnteredAt() {
      return this.enteredAt;
    }
    getContext() {
      return { ...this.context };
    }
    getTransitionCount() {
      return this.transitionCount;
    }
    isAdActive() {
      return AD_ACTIVE_STATES.has(this.state);
    }
    canTransition(nextState) {
      if (nextState === this.state) return false;
      return ALLOWED_TRANSITIONS[this.state]?.has(nextState) ?? false;
    }
    transition(nextState, nextContext) {
      if (nextState === this.state) {
        if (nextContext) {
          this.context = { ...this.context, ...nextContext };
        }
        return false;
      }
      if (!this.canTransition(nextState)) {
        this.logger?.debug(`Blocked invalid transition: ${this.state} -> ${nextState}`);
        return false;
      }
      const from = this.state;
      this.previousState = from;
      this.state = nextState;
      this.enteredAt = Date.now();
      this.transitionCount += 1;
      this.context = nextContext ? { ...nextContext } : {};
      this.logger?.debug(`State transition: ${from} -> ${nextState}`);
      this.eventBus?.emit("state:change", {
        from,
        to: nextState,
        enteredAt: this.enteredAt,
        transitionCount: this.transitionCount,
        context: { ...this.context }
      });
      return true;
    }
    reset(reason) {
      if (this.state === STATES.IDLE) return false;
      const from = this.state;
      this.previousState = from;
      this.state = STATES.IDLE;
      this.enteredAt = Date.now();
      this.transitionCount += 1;
      this.context = reason ? { reason } : {};
      this.eventBus?.emit("state:change", {
        from,
        to: STATES.IDLE,
        enteredAt: this.enteredAt,
        transitionCount: this.transitionCount,
        context: { ...this.context }
      });
      return true;
    }
  };

  // src/core/overlay.ts
  var OverlayController = class {
    hostEl = null;
    pillEl = null;
    labelEl = null;
    timerEl = null;
    dotEl = null;
    currentContainer = null;
    visible = false;
    buildStyles() {
      return `
      :host {
        all: initial;
        position: absolute;
        top: 16px;
        right: 16px;
        z-index: 2147483640;
        pointer-events: none;
        font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
      }
      :host([data-fixed="true"]) {
        position: fixed;
        bottom: 24px;
        right: 24px;
        top: auto;
      }
      .pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 12px;
        border-radius: 999px;
        background: rgba(11, 15, 26, 0.88);
        border: 1px solid rgba(148, 163, 184, 0.24);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #f1f5f9;
        font-size: 12px;
        font-weight: 500;
        line-height: 1;
        opacity: 0;
        transform: translateY(-4px) scale(0.98);
        transition: opacity 160ms ease, transform 160ms ease;
        user-select: none;
      }
      .pill.visible {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #38bdf8;
        box-shadow: 0 0 8px rgba(56, 189, 248, 0.8);
        flex-shrink: 0;
      }
      .dot.skipped {
        background: #34d399;
        box-shadow: 0 0 8px rgba(52, 211, 153, 0.85);
      }
      .dot.muted {
        background: #a78bfa;
        box-shadow: 0 0 8px rgba(167, 139, 250, 0.85);
      }
      .dot.unsupported {
        background: #fbbf24;
        box-shadow: 0 0 8px rgba(251, 191, 36, 0.85);
      }
      .label {
        white-space: nowrap;
      }
      .timer {
        color: #94a3b8;
        font-variant-numeric: tabular-nums;
        padding-left: 6px;
        border-left: 1px solid rgba(148, 163, 184, 0.22);
      }
      .timer:empty {
        display: none;
      }
    `;
    }
    resolveMountTarget(container) {
      if (container && container.isConnected && container.tagName !== "VIDEO" && container !== document.body) {
        if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
          const pos = window.getComputedStyle(container).position;
          if (pos === "relative" || pos === "absolute" || pos === "fixed" || pos === "sticky") {
            return { mountTarget: container, useFixed: false };
          }
          let parent = container.parentElement;
          for (let i = 0; i < 2 && parent && parent !== document.body; i++) {
            const pPos = window.getComputedStyle(parent).position;
            if (pPos === "relative" || pPos === "absolute" || pPos === "fixed" || pPos === "sticky") {
              return { mountTarget: parent, useFixed: false };
            }
            parent = parent.parentElement;
          }
        } else {
          return { mountTarget: container, useFixed: false };
        }
      }
      return { mountTarget: document.body, useFixed: true };
    }
    ensureMounted(container) {
      if (typeof document === "undefined" || !document.body) return false;
      const { mountTarget, useFixed } = this.resolveMountTarget(container);
      if (this.hostEl && this.hostEl.isConnected && this.currentContainer === mountTarget) {
        return true;
      }
      this.destroy();
      const host = document.createElement("div");
      host.setAttribute("data-streamshield-overlay", "true");
      host.className = "streamshield-overlay-host";
      if (useFixed) host.setAttribute("data-fixed", "true");
      const pill = document.createElement("div");
      pill.className = "pill";
      const dot = document.createElement("span");
      dot.className = "dot";
      const label = document.createElement("span");
      label.className = "label";
      const timer = document.createElement("span");
      timer.className = "timer";
      pill.append(dot, label, timer);
      if (typeof host.attachShadow === "function") {
        const shadow = host.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = this.buildStyles();
        shadow.append(style, pill);
      } else {
        host.appendChild(pill);
      }
      mountTarget.appendChild(host);
      this.hostEl = host;
      this.pillEl = pill;
      this.dotEl = dot;
      this.labelEl = label;
      this.timerEl = timer;
      this.currentContainer = mountTarget;
      return true;
    }
    formatCountdown(seconds) {
      if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) return "";
      const rounded = Math.ceil(seconds);
      if (rounded >= 60) {
        const m = Math.floor(rounded / 60);
        const s = String(rounded % 60).padStart(2, "0");
        return `${m}:${s}`;
      }
      return `${rounded}s`;
    }
    show(container, options) {
      if (!this.ensureMounted(container)) return;
      if (!this.pillEl || !this.labelEl || !this.timerEl || !this.dotEl) return;
      this.labelEl.textContent = options.message;
      this.timerEl.textContent = this.formatCountdown(options.countdownSeconds);
      this.dotEl.className = "dot";
      if (options.variant && options.variant !== "default") {
        this.dotEl.classList.add(options.variant);
      }
      this.pillEl.classList.add("visible");
      this.visible = true;
    }
    hide() {
      if (!this.visible && !this.hostEl) return;
      this.pillEl?.classList.remove("visible");
      this.visible = false;
    }
    destroy() {
      if (this.hostEl?.parentNode) {
        this.hostEl.parentNode.removeChild(this.hostEl);
      }
      this.hostEl = null;
      this.pillEl = null;
      this.dotEl = null;
      this.labelEl = null;
      this.timerEl = null;
      this.currentContainer = null;
      this.visible = false;
    }
    isVisible() {
      return this.visible;
    }
  };

  // src/core/player-manager.ts
  var PlayerManager = class {
    constructor(logger) {
      this.logger = logger;
    }
    snapshot = null;
    appliedMute = false;
    appliedMuteAt = 0;
    suppressingWatcher = false;
    appliedSpeedUp = false;
    appliedRate = null;
    userOverrodeMute = false;
    trackedVideo = null;
    volumeListener = null;
    attachOverrideWatcher(video) {
      this.detachOverrideWatcher();
      if (!video || typeof video.addEventListener !== "function") return;
      this.trackedVideo = video;
      this.volumeListener = () => {
        if (this.suppressingWatcher) return;
        if (this.appliedMute && this.trackedVideo && this.trackedVideo.muted === false) {
          const navAny = typeof navigator !== "undefined" ? navigator : null;
          const userTriggered = navAny && typeof navAny.userActivation?.isActive === "boolean" ? navAny.userActivation.isActive && Date.now() - this.appliedMuteAt > 500 : true;
          if (!userTriggered) {
            try {
              this.trackedVideo.muted = true;
              this.logger?.debug("Preserved ad mute against non-user player volumechange");
            } catch {
            }
            return;
          }
          this.userOverrodeMute = true;
          this.appliedMute = false;
          this.logger?.debug("User unmuted during ad; preserving user choice");
        }
      };
      video.addEventListener("volumechange", this.volumeListener, { passive: true });
    }
    detachOverrideWatcher() {
      if (this.trackedVideo && this.volumeListener && typeof this.trackedVideo.removeEventListener === "function") {
        try {
          this.trackedVideo.removeEventListener("volumechange", this.volumeListener);
        } catch {
        }
      }
      this.trackedVideo = null;
      this.volumeListener = null;
    }
    capture(video) {
      if (this.snapshot || !video) return this.snapshot;
      this.snapshot = {
        muted: Boolean(video.muted),
        volume: typeof video.volume === "number" && Number.isFinite(video.volume) ? video.volume : 1,
        playbackRate: typeof video.playbackRate === "number" && Number.isFinite(video.playbackRate) && video.playbackRate > 0 ? video.playbackRate : 1,
        capturedAt: Date.now()
      };
      this.appliedMute = false;
      this.appliedSpeedUp = false;
      this.appliedRate = null;
      this.userOverrodeMute = false;
      this.logger?.debug("Captured pre-ad playback snapshot", this.snapshot);
      return this.snapshot;
    }
    applyMute(video) {
      if (!video || this.userOverrodeMute) return false;
      if (!this.snapshot) this.capture(video);
      if (this.trackedVideo !== video) {
        this.attachOverrideWatcher(video);
      }
      if (video.muted) {
        return this.appliedMute;
      }
      try {
        video.muted = true;
        this.appliedMute = true;
        this.appliedMuteAt = Date.now();
        this.logger?.debug("Applied mute fallback during ad");
        return true;
      } catch (err) {
        this.logger?.warn("Failed applying mute fallback", err);
        return false;
      }
    }
    applySpeedUp(video, targetRate) {
      if (!video) return false;
      if (!this.snapshot) this.capture(video);
      const requested = Math.min(16, Math.max(1.25, Number(targetRate) || 16));
      if (Math.abs((video.playbackRate || 1) - requested) < 0.05) {
        this.appliedSpeedUp = true;
        this.appliedRate = video.playbackRate;
        return true;
      }
      const candidates = [requested, 16, 12, 8, 4, 2, 1.5].filter(
        (r, idx, arr) => r <= requested + 0.01 && arr.indexOf(r) === idx
      );
      for (const candidate of candidates) {
        try {
          video.playbackRate = candidate;
          if (Math.abs(video.playbackRate - candidate) < 0.25 && video.playbackRate > 1.15) {
            this.appliedSpeedUp = true;
            this.appliedRate = video.playbackRate;
            this.logger?.debug(`Accelerated ad playback to ${video.playbackRate}x`);
            return true;
          }
        } catch {
        }
      }
      this.logger?.warn("Playback rate adjustment rejected by media pipeline");
      return false;
    }
    applySnapshotValues(target, saved, applyMute, applySpeed) {
      if (!target) return false;
      let restored = false;
      this.suppressingWatcher = true;
      try {
        if (applyMute) {
          target.muted = saved.muted;
          if (!saved.muted && target.volume === 0 && saved.volume > 0) {
            target.volume = saved.volume;
          }
          restored = true;
        }
        if (applySpeed) {
          target.playbackRate = saved.playbackRate;
          restored = true;
        }
      } catch (err) {
        this.logger?.warn("Partial failure restoring playback state", err);
      } finally {
        this.suppressingWatcher = false;
      }
      return restored;
    }
    getRestoreInfo() {
      if (!this.snapshot) return null;
      return {
        snapshot: { ...this.snapshot },
        appliedMute: this.appliedMute,
        appliedSpeedUp: this.appliedSpeedUp,
        userOverrodeMute: this.userOverrodeMute
      };
    }
    applySavedAudio(target, saved) {
      return this.applySnapshotValues(target, saved, true, true);
    }
    restoreMediaOnly(video) {
      if (this.trackedVideo && this.trackedVideo === video) {
        this.detachOverrideWatcher();
      }
      if (!this.snapshot) return false;
      return this.applySnapshotValues(
        video,
        this.snapshot,
        this.appliedMute && !this.userOverrodeMute,
        this.appliedSpeedUp
      );
    }
    restore(video) {
      this.detachOverrideWatcher();
      if (!this.snapshot) {
        this.appliedMute = false;
        this.appliedSpeedUp = false;
        this.appliedRate = null;
        this.userOverrodeMute = false;
        return false;
      }
      const target = video || this.trackedVideo;
      const saved = this.snapshot;
      const restored = this.applySnapshotValues(
        target,
        saved,
        this.appliedMute && !this.userOverrodeMute,
        this.appliedSpeedUp
      );
      if (restored) {
        this.logger?.debug("Restored playback state after ad break", saved);
      }
      this.snapshot = null;
      this.appliedMute = false;
      this.appliedSpeedUp = false;
      this.appliedRate = null;
      this.userOverrodeMute = false;
      return restored;
    }
    hasSnapshot() {
      return this.snapshot !== null;
    }
    isUserMuteOverridden() {
      return this.userOverrodeMute;
    }
    getState() {
      return {
        hasSnapshot: this.snapshot !== null,
        appliedMute: this.appliedMute,
        appliedSpeedUp: this.appliedSpeedUp,
        appliedRate: this.appliedRate,
        userOverrodeMute: this.userOverrodeMute,
        snapshot: this.snapshot ? { ...this.snapshot } : null
      };
    }
    dispose(video) {
      this.restore(video);
      this.detachOverrideWatcher();
    }
  };

  // src/core/ad-engine.ts
  var ACTIVE_AD_POLL_MS = 250;
  var IDLE_WATCHDOG_MS = 1500;
  var MUTATION_THROTTLE_MS = 100;
  var AD_END_CONFIRM_MS = 280;
  var SKIP_VERIFY_TIMEOUT_MS = 2200;
  var MAX_CREDIBLE_SAVED_SECONDS = 240;
  var SPEED_STABLE_HEAL_MS = 3e3;
  var SPEED_REPROBE_COOLDOWN_MS = 1e4;
  var MAX_SPEED_REJECTION_ROUNDS = 4;
  var AdEngine = class {
    adapter;
    eventBus;
    log;
    timers;
    fsm;
    playback;
    overlay;
    throttledEvaluate;
    frameRole;
    hostname;
    config;
    started = false;
    destroyed = false;
    videoEl = null;
    containerEl = null;
    playerObserver = null;
    videoCleanups = [];
    adWatchdogId = null;
    pendingSkipTimerId = null;
    skipVerifyTimerId = null;
    pendingEndTimerId = null;
    consecutiveErrors = 0;
    session = null;
    lastAction = ACTIONS.NONE;
    lastAdInfo = null;
    lastStatusHash = "";
    lastEventSummary = null;
    postAdAudioGuard = null;
    postAdGuardTimerIds = [];
    constructor(options) {
      this.adapter = options.adapter;
      this.eventBus = options.eventBus;
      this.config = options.config;
      this.frameRole = options.frameRole || "top";
      this.hostname = options.hostname || "";
      this.log = createLogger(`Engine:${this.adapter.platformId}`);
      this.timers = createTimerRegistry();
      this.fsm = new AdStateMachine(this.eventBus, this.log);
      this.playback = new PlayerManager(this.log);
      this.overlay = new OverlayController();
      this.throttledEvaluate = throttle(() => {
        if (!this.started || this.destroyed) return;
        this.evaluateNow("observer");
      }, MUTATION_THROTTLE_MS);
    }
    start() {
      if (this.started || this.destroyed) return;
      this.started = true;
      this.log.info("Starting AdEngine");
      this.fsm.transition(STATES.PLATFORM_DETECTED, { platformId: this.adapter.platformId });
      try {
        const maybePromise = this.adapter.initialize();
        if (maybePromise && typeof maybePromise.catch === "function") {
          maybePromise.catch((err) => this.handleError("Async adapter init failed", err));
        }
      } catch (err) {
        this.handleError("Adapter initialization failed", err);
        return;
      }
      this.syncPlayer();
      this.evaluateNow("start");
      this.timers.setInterval(() => {
        if (!this.started || this.destroyed) return;
        if (typeof document !== "undefined" && document.hidden && !this.fsm.isAdActive()) return;
        this.evaluateNow("watchdog");
      }, IDLE_WATCHDOG_MS);
      this.emitStatus(true);
    }
    updateConfig(nextConfig) {
      const wasEnabled = this.config.enabled;
      this.config = nextConfig;
      this.log.debug("Engine config updated", { enabled: nextConfig.enabled, autoHandle: nextConfig.autoHandle });
      if (wasEnabled && !nextConfig.enabled) {
        this.playback.restore(this.videoEl);
        this.overlay.hide();
        this.clearAdTimers();
        if (this.session && !this.session.finalized) {
          this.finalizeCurrentSession("disabled-by-user");
        }
        if (this.fsm.isAdActive()) {
          this.fsm.transition(STATES.AD_COMPLETED, { reason: "disabled" });
          this.fsm.transition(STATES.CONTENT_RESUMED, { reason: "disabled" });
          this.fsm.transition(STATES.CONTENT_PLAYING, { reason: "disabled" });
        }
        this.lastAction = ACTIONS.NONE;
        this.emitStatus(true);
      } else if (!wasEnabled && nextConfig.enabled && this.started) {
        this.evaluateNow("config-reenabled");
      } else if (!nextConfig.showOverlay) {
        this.overlay.hide();
      }
    }
    evaluateNow(trigger = "manual") {
      if (!this.started || this.destroyed) return;
      const synced = this.syncPlayer();
      if (!synced) return;
      if (!this.config.enabled) {
        if (this.fsm.getState() === STATES.PLAYER_INITIALIZING) {
          this.fsm.transition(STATES.PLAYER_READY);
        }
        if (this.fsm.getState() === STATES.PLAYER_READY) {
          this.fsm.transition(STATES.CONTENT_PLAYING);
        }
        return;
      }
      let adState;
      try {
        adState = this.adapter.detectAdState(this.videoEl, this.containerEl);
        this.consecutiveErrors = 0;
      } catch (err) {
        this.handleError("detectAdState failed", err);
        return;
      }
      if (this.fsm.getState() === STATES.PLAYER_INITIALIZING) {
        if (this.isMediaReady(this.videoEl)) {
          this.fsm.transition(STATES.PLAYER_READY);
        } else if (!adState.isAd) {
          this.fsm.transition(STATES.PLAYER_READY);
        }
      } else if (this.fsm.getState() === STATES.ERROR) {
        this.fsm.transition(STATES.PLAYER_READY);
      }
      if (adState.isLiveStream && this.config.respectLiveStreams && !adState.isAd) {
        if (this.fsm.isAdActive()) {
          this.processNoAd();
          return;
        }
        if (this.fsm.getState() === STATES.PLAYER_READY || this.fsm.getState() === STATES.PLAYER_INITIALIZING) {
          this.fsm.transition(STATES.CONTENT_PLAYING, { isLiveStream: true });
        }
        this.emitStatus();
        return;
      }
      if (adState.isAd) {
        this.clearPostAdAudioGuard();
        if (this.pendingEndTimerId !== null) {
          this.timers.clearTimeout(this.pendingEndTimerId);
          this.pendingEndTimerId = null;
        }
        this.processActiveAd(adState, trigger);
      } else {
        if (!this.fsm.isAdActive() && this.postAdAudioGuard && this.videoEl) {
          this.applyPostAdAudioGuardIfNeeded(this.videoEl);
        }
        this.processNoAd();
      }
    }
    syncPlayer() {
      if (this.destroyed) return false;
      let video = null;
      try {
        video = this.adapter.discoverPlayer();
      } catch (err) {
        this.handleError("discoverPlayer failed", err);
        return false;
      }
      if (!video || !video.isConnected) {
        if (this.videoEl) {
          this.detachObservers();
          if (this.session && !this.session.finalized) {
            this.finalizeCurrentSession("player-disconnected");
          }
          const preRestore = this.playback.getRestoreInfo();
          this.playback.restore(this.videoEl);
          if (preRestore && preRestore.appliedMute && !preRestore.userOverrodeMute && !preRestore.snapshot.muted) {
            this.armPostAdAudioGuard(preRestore.snapshot);
          }
          this.overlay.hide();
          this.videoEl = null;
          this.containerEl = null;
          this.lastAdInfo = null;
          this.lastAction = ACTIONS.NONE;
          this.fsm.reset("player-lost");
          this.fsm.transition(STATES.PLATFORM_DETECTED);
          this.emitStatus(true);
        }
        return false;
      }
      const container = this.adapter.getPlayerContainer(video) || video.parentElement;
      const changed = this.videoEl !== video || this.containerEl !== container;
      if (changed) {
        this.log.info("Attached to active player instance");
        if (this.videoEl && this.videoEl !== video && this.playback.hasSnapshot()) {
          this.playback.restoreMediaOnly(this.videoEl);
        }
        this.detachObservers();
        this.videoEl = video;
        this.containerEl = container;
        this.attachObservers(video, container);
        const st = this.fsm.getState();
        if (st === STATES.IDLE || st === STATES.PLATFORM_DETECTED || st === STATES.ERROR) {
          this.fsm.transition(this.isMediaReady(video) ? STATES.PLAYER_READY : STATES.PLAYER_INITIALIZING);
        }
        this.emitStatus(true);
      }
      return true;
    }
    isMediaReady(video) {
      if (!video) return false;
      return video.readyState >= 1 || Boolean(video.currentSrc || video.src);
    }
    attachObservers(video, container) {
      if (typeof MutationObserver === "function" && container && container.isConnected) {
        const obsConfig = this.adapter.getObserverConfig ? this.adapter.getObserverConfig() : {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["class", "style", "hidden", "disabled", "aria-hidden", "data-ad-state"]
        };
        this.playerObserver = new MutationObserver(() => {
          if (typeof document !== "undefined" && document.hidden) return;
          this.throttledEvaluate();
        });
        try {
          this.playerObserver.observe(container, obsConfig);
        } catch (err) {
          this.log.warn("Failed attaching MutationObserver", err);
        }
      }
      if (typeof video.addEventListener === "function") {
        const events = ["play", "playing", "loadedmetadata", "loadeddata", "canplay", "durationchange", "emptied", "ended"];
        const handler = () => this.throttledEvaluate();
        for (const evt of events) {
          video.addEventListener(evt, handler, { passive: true });
          this.videoCleanups.push(() => {
            try {
              video.removeEventListener(evt, handler);
            } catch {
            }
          });
        }
        try {
          if (video.textTracks && typeof video.textTracks.addEventListener === "function") {
            video.textTracks.addEventListener("change", handler);
            this.videoCleanups.push(() => {
              try {
                video.textTracks.removeEventListener("change", handler);
              } catch {
              }
            });
          }
        } catch {
        }
      }
    }
    detachObservers() {
      if (this.playerObserver) {
        try {
          this.playerObserver.disconnect();
        } catch {
        }
        this.playerObserver = null;
      }
      for (const fn of this.videoCleanups) fn();
      this.videoCleanups = [];
    }
    startAdWatchdog() {
      if (this.adWatchdogId !== null) return;
      this.adWatchdogId = this.timers.setInterval(() => {
        if (!this.started || this.destroyed) return;
        this.evaluateNow("ad-watchdog");
      }, ACTIVE_AD_POLL_MS);
    }
    clearAdTimers() {
      if (this.adWatchdogId !== null) {
        this.timers.clearInterval(this.adWatchdogId);
        this.adWatchdogId = null;
      }
      if (this.pendingSkipTimerId !== null) {
        this.timers.clearTimeout(this.pendingSkipTimerId);
        this.pendingSkipTimerId = null;
      }
      if (this.skipVerifyTimerId !== null) {
        this.timers.clearTimeout(this.skipVerifyTimerId);
        this.skipVerifyTimerId = null;
      }
      if (this.pendingEndTimerId !== null) {
        this.timers.clearTimeout(this.pendingEndTimerId);
        this.pendingEndTimerId = null;
      }
    }
    isNewAdSegmentInPod(current, adState) {
      if (current.finalized) return true;
      if (adState.adPodIndex !== null && current.adPodIndex !== null && adState.adPodIndex !== current.adPodIndex) {
        return true;
      }
      if (adState.adMarkerId && current.adMarkerId && adState.adMarkerId !== current.adMarkerId) {
        return true;
      }
      if (current.pendingSkip) {
        const btnChanged = adState.skipControl && current.pendingSkip.buttonRef && adState.skipControl !== current.pendingSkip.buttonRef;
        const countdownReset = adState.countdownSeconds !== null && current.lastCountdownSeconds !== null && adState.countdownSeconds > current.lastCountdownSeconds + 3;
        const buttonReappearedAfterDisappearing = current.pendingSkip.disappeared && adState.skipAvailable;
        if (btnChanged || countdownReset || buttonReappearedAfterDisappearing) {
          return true;
        }
      }
      if (adState.countdownSeconds !== null && current.lastCountdownSeconds !== null && adState.countdownSeconds > current.lastCountdownSeconds + 4) {
        return true;
      }
      const srcNow = this.videoEl?.currentSrc || this.videoEl?.src || "";
      if (srcNow && current.videoSrc && srcNow !== current.videoSrc) {
        return true;
      }
      const timeNow = this.videoEl?.currentTime ?? 0;
      if (timeNow < 1.2 && current.maxVideoTimeSeen > 3.5) {
        return true;
      }
      return false;
    }
    processActiveAd(adState, _trigger) {
      this.lastAdInfo = {
        adType: adState.adType || AD_TYPES.UNKNOWN,
        skippable: Boolean(adState.skippable),
        skipAvailable: Boolean(adState.skipAvailable),
        countdownSeconds: adState.countdownSeconds,
        durationSeconds: adState.durationSeconds,
        adPodIndex: adState.adPodIndex,
        adPodTotal: adState.adPodTotal,
        isLiveStream: Boolean(adState.isLiveStream),
        deliveryMechanism: adState.deliveryMechanism,
        supported: adState.supported,
        unsupportedReason: adState.unsupportedReason ?? null,
        reason: adState.reason
      };
      this.playback.capture(this.videoEl);
      this.startAdWatchdog();
      if (this.session && !this.session.finalized && this.session.pendingSkip) {
        const pSkip = this.session.pendingSkip;
        if (!adState.skipAvailable && (!pSkip.buttonRef || !pSkip.buttonRef.isConnected || !isButtonActionable(pSkip.buttonRef))) {
          pSkip.disappeared = true;
        }
      }
      const startFresh = !this.session || this.isNewAdSegmentInPod(this.session, adState);
      if (startFresh) {
        if (this.session && !this.session.finalized) {
          this.finalizeCurrentSession("pod-transition");
          this.fsm.transition(STATES.AD_COMPLETED, { reason: "pod-transition" });
        }
        if (this.pendingSkipTimerId !== null) {
          this.timers.clearTimeout(this.pendingSkipTimerId);
          this.pendingSkipTimerId = null;
        }
        if (this.skipVerifyTimerId !== null) {
          this.timers.clearTimeout(this.skipVerifyTimerId);
          this.skipVerifyTimerId = null;
        }
        this.session = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          adPodIndex: adState.adPodIndex,
          adPodTotal: adState.adPodTotal,
          adMarkerId: adState.adMarkerId,
          startedAt: Date.now(),
          lastCountdownSeconds: adState.countdownSeconds,
          maxVideoTimeSeen: this.videoEl?.currentTime ?? 0,
          videoSrc: this.videoEl?.currentSrc || this.videoEl?.src || "",
          detectedReported: false,
          finalized: false,
          pendingSkip: null,
          skipAttemptCount: 0,
          lastSkipAttemptAt: 0,
          skipFailed: false,
          muted: false,
          accelerated: false,
          speedUpStartedAt: 0,
          speedUpRate: 1,
          targetSpeedRate: Math.min(16, this.config.speedUpRate),
          stableWorkingRate: null,
          speedStableSince: 0,
          lastConfigSpeedRate: this.config.speedUpRate,
          rateResetCount: 0,
          speedFailCount: 0,
          speedUpRejected: false,
          speedRejectedAt: 0,
          speedRejectionRounds: 0,
          lastBoostAt: 0,
          lastBoostTargetTime: -1,
          seekRevertCount: 0,
          seekBoostRejected: false
        };
      }
      const session = this.session;
      if (adState.countdownSeconds !== null) {
        session.lastCountdownSeconds = adState.countdownSeconds;
      }
      if (this.videoEl && Number.isFinite(this.videoEl.currentTime)) {
        session.maxVideoTimeSeen = Math.max(session.maxVideoTimeSeen, this.videoEl.currentTime);
      }
      if (!session.detectedReported) {
        session.detectedReported = true;
        this.emitAdEvent({
          kind: "AD_DETECTED",
          platformId: this.adapter.platformId,
          platformName: this.adapter.displayName,
          adType: adState.adType,
          timestamp: Date.now()
        });
      }
      if (session.pendingSkip && !session.pendingSkip.disappeared) {
        const elapsed = Date.now() - session.pendingSkip.clickedAt;
        const isDedicatedAd = Boolean(this.videoEl && this.isDedicatedYouTubeAdStream(this.videoEl, adState));
        const maxRetries = isDedicatedAd ? 6 : 2;
        if (adState.skipAvailable && elapsed >= 140) {
          if (session.pendingSkip.retries < maxRetries && this.config.autoSkip) {
            session.pendingSkip.retries += 1;
            session.pendingSkip.clickedAt = Date.now();
            this.log.debug("Skip button still present; retrying click and advancing dedicated ad stream if eligible");
            this.runAdapterSyncOrAsync(adState, "skip", () => {
            });
            if (this.videoEl && isDedicatedAd && this.isMediaPipelinePrimed(this.videoEl)) {
              this.advanceYouTubeAdToEnd(this.videoEl);
            }
          } else if (elapsed >= SKIP_VERIFY_TIMEOUT_MS) {
            this.log.warn("Skip button did not dismiss ad; clearing pending skip and falling back");
            session.pendingSkip = null;
            session.skipFailed = true;
          }
        }
      }
      if (!adState.supported && !adState.skipAvailable && !this.config.muteFallback) {
        this.fsm.transition(STATES.UNSUPPORTED, { reason: adState.unsupportedReason || "unsupported-delivery" });
        this.lastAction = ACTIONS.UNSUPPORTED;
        if (this.config.showOverlay) {
          this.overlay.show(this.containerEl, {
            message: adState.unsupportedReason || "Ad cannot be skipped",
            countdownSeconds: adState.countdownSeconds,
            variant: "unsupported"
          });
        }
        this.emitStatus();
        return;
      }
      if (!this.fsm.isAdActive()) {
        this.fsm.transition(STATES.AD_DETECTED, { adType: adState.adType });
      }
      if (adState.skipAvailable && !session.pendingSkip && !session.skipFailed) {
        if (this.fsm.getState() !== STATES.AD_HANDLING) {
          this.fsm.transition(STATES.AD_SKIP_AVAILABLE);
        }
      } else if (adState.skippable && !adState.skipAvailable && this.fsm.getState() === STATES.AD_DETECTED) {
        this.fsm.transition(STATES.AD_WAITING_FOR_SKIP);
      }
      if (!this.config.autoHandle) {
        this.lastAction = adState.skipAvailable ? ACTIONS.WAITING_FOR_SKIP : ACTIONS.UNHANDLED;
        this.emitStatus();
        return;
      }
      this.executeAdHandling(adState, session);
      this.emitStatus();
    }
    isPromiseLike(val) {
      return Boolean(val && typeof val.then === "function");
    }
    runAdapterSyncOrAsync(adState, action, onResult, rateOverride) {
      let raw;
      try {
        raw = this.adapter.handleAd(adState, {
          action,
          rate: rateOverride ?? this.config.speedUpRate,
          playerManager: this.playback,
          config: this.config
        });
      } catch (err) {
        this.log.warn(`Adapter handleAd(${action}) failed`, err);
        onResult(null);
        return;
      }
      if (this.isPromiseLike(raw)) {
        raw.then((resolved) => onResult(resolved)).catch((err) => {
          this.log.warn(`Async adapter handleAd(${action}) failed`, err);
          onResult(null);
        });
      } else {
        onResult(raw);
      }
    }
    executeAdHandling(adState, session) {
      if (this.destroyed || !this.started || !this.config.enabled || session.finalized) return;
      if (session.lastConfigSpeedRate !== this.config.speedUpRate) {
        session.lastConfigSpeedRate = this.config.speedUpRate;
        session.targetSpeedRate = Math.min(16, this.config.speedUpRate);
        session.stableWorkingRate = null;
        session.speedStableSince = 0;
        session.rateResetCount = 0;
        session.speedFailCount = 0;
        session.speedUpRejected = false;
        session.speedRejectedAt = 0;
        session.speedRejectionRounds = 0;
        session.seekRevertCount = 0;
        session.seekBoostRejected = false;
      }
      const canRetrySkip = !session.skipFailed && (session.skipAttemptCount === 0 || session.skipAttemptCount < 4 && Date.now() - session.lastSkipAttemptAt >= 300);
      if (this.config.autoSkip && adState.skipAvailable && !session.pendingSkip && canRetrySkip) {
        if (this.pendingSkipTimerId === null) {
          this.fsm.transition(STATES.AD_HANDLING, { mechanism: "skip-click" });
          const delay = Math.max(0, Number(this.config.skipDelayMs) || 0);
          const runSkip = () => {
            this.pendingSkipTimerId = null;
            if (this.destroyed || !this.started || !this.config.enabled || session.finalized) return;
            const remaining = this.computeRemainingSeconds(adState);
            this.lastAction = ACTIONS.CLICKING_SKIP;
            session.skipAttemptCount += 1;
            session.lastSkipAttemptAt = Date.now();
            this.runAdapterSyncOrAsync(adState, "skip", (res) => {
              if (this.destroyed || !this.started || session.finalized) return;
              if (res?.skipClicked) {
                session.pendingSkip = {
                  clickedAt: Date.now(),
                  buttonRef: adState.skipControl,
                  remainingBeforeSkip: remaining,
                  retries: 0,
                  disappeared: false
                };
                if (this.config.showOverlay) {
                  this.overlay.show(this.containerEl, {
                    message: "Skipping ad\u2026",
                    variant: "skipped"
                  });
                }
                if (this.skipVerifyTimerId !== null) {
                  this.timers.clearTimeout(this.skipVerifyTimerId);
                }
                this.skipVerifyTimerId = this.timers.setTimeout(() => {
                  this.skipVerifyTimerId = null;
                  if (!this.destroyed && this.started) {
                    this.evaluateNow("skip-verify");
                  }
                }, 160);
                this.emitStatus(true);
              } else if (session.skipAttemptCount >= 3) {
                session.skipFailed = true;
              }
            });
          };
          if (delay === 0) {
            runSkip();
          } else {
            this.pendingSkipTimerId = this.timers.setTimeout(runSkip, delay);
          }
        }
        return;
      }
      const finalizeFallbackStep = () => {
        if (this.destroyed || !this.started || session.finalized) return;
        if (session.accelerated || session.muted) {
          if (this.fsm.getState() !== STATES.AD_HANDLING) {
            this.fsm.transition(STATES.AD_HANDLING, {
              muted: session.muted,
              accelerated: session.accelerated
            });
          }
        } else if (!adState.supported) {
          this.fsm.transition(STATES.UNSUPPORTED, { reason: adState.unsupportedReason || "no-fallback" });
        }
        if (session.pendingSkip) {
          this.lastAction = ACTIONS.CLICKING_SKIP;
        } else if (adState.skippable && !adState.skipAvailable) {
          this.lastAction = session.muted ? ACTIONS.SKIP_AND_MUTE : ACTIONS.WAITING_FOR_SKIP;
        } else if (session.accelerated && !session.speedUpRejected) {
          this.lastAction = ACTIONS.FAST_FORWARDED;
        } else if (session.muted) {
          this.lastAction = ACTIONS.MUTED;
        } else if (!adState.supported) {
          this.lastAction = ACTIONS.UNSUPPORTED;
        } else {
          this.lastAction = ACTIONS.UNHANDLED;
        }
        if (this.config.showOverlay) {
          const pod = adState.adPodIndex && adState.adPodTotal ? ` (${adState.adPodIndex}/${adState.adPodTotal})` : "";
          let msg = `Ad detected${pod}`;
          let variant = "default";
          if (session.pendingSkip) {
            msg = "Skipping ad\u2026";
            variant = "skipped";
          } else if (adState.skippable && !adState.skipAvailable) {
            msg = session.muted ? `Waiting for skip \xB7 Muted${pod}` : `Waiting for skip${pod}`;
            variant = "muted";
          } else if (session.accelerated && !session.speedUpRejected) {
            const boostActive = this.config.speedUpRate > 16 && session.speedUpRate >= 15.5 && !session.seekBoostRejected && session.lastBoostAt > 0;
            const displayRate = boostActive ? this.config.speedUpRate : session.speedUpRate;
            msg = session.muted ? `Fast-forwarding ${displayRate}x \xB7 Muted${pod}` : `Fast-forwarding ${displayRate}x${pod}`;
            variant = "skipped";
          } else if (session.muted) {
            msg = adState.isLiveStream ? "Live ad break \xB7 Muted" : session.speedUpRejected ? `Ad muted (DRM 1x)${pod}` : `Ad muted${pod}`;
            variant = "muted";
          } else if (!adState.supported) {
            msg = adState.unsupportedReason || "Unskippable ad";
            variant = "unsupported";
          }
          this.overlay.show(this.containerEl, {
            message: msg,
            countdownSeconds: adState.countdownSeconds ?? this.computeRemainingSeconds(adState),
            variant
          });
        } else {
          this.overlay.hide();
        }
        this.emitStatus();
      };
      const runMuteStep = () => {
        if (this.config.muteFallback && !this.playback.isUserMuteOverridden()) {
          this.runAdapterSyncOrAsync(adState, "mute", (res) => {
            if (res?.muted) {
              session.muted = true;
            }
            finalizeFallbackStep();
          });
        } else {
          finalizeFallbackStep();
        }
      };
      const now = Date.now();
      const currentRate = this.videoEl?.playbackRate ?? 1;
      const buffering = this.isActivelyBuffering(this.videoEl);
      const remainingSecs = this.computeRemainingSeconds(adState);
      if (session.speedUpRejected && !adState.isLiveStream && this.config.speedUpFallback && this.adapter.capabilities.supportsSpeedUp && !buffering && session.speedRejectionRounds < MAX_SPEED_REJECTION_ROUNDS && session.speedRejectedAt > 0 && now - session.speedRejectedAt >= SPEED_REPROBE_COOLDOWN_MS && (remainingSecs === null || remainingSecs >= 8)) {
        session.speedUpRejected = false;
        session.rateResetCount = 0;
        session.speedFailCount = 0;
        session.speedStableSince = 0;
        session.targetSpeedRate = Math.min(
          this.config.speedUpRate,
          session.stableWorkingRate || Math.min(4, this.config.speedUpRate)
        );
        session.stableWorkingRate = null;
      }
      const rateWasResetByPlayer = session.accelerated && Math.abs(currentRate - session.speedUpRate) > 0.25;
      if (session.accelerated && !session.speedUpRejected && !rateWasResetByPlayer && currentRate >= 1.35 && !buffering) {
        if (session.speedStableSince === 0) {
          session.speedStableSince = now;
        } else if (now - session.speedStableSince >= SPEED_STABLE_HEAL_MS) {
          session.rateResetCount = 0;
          session.speedFailCount = 0;
          session.stableWorkingRate = session.speedUpRate;
        }
      }
      if (rateWasResetByPlayer && !buffering) {
        session.rateResetCount += 1;
        session.speedStableSince = 0;
        const stepThreshold = session.stableWorkingRate !== null ? 3 : 2;
        if (session.rateResetCount >= stepThreshold && currentRate >= 1.4 && currentRate < session.targetSpeedRate - 0.25) {
          session.targetSpeedRate = Math.max(1.5, Math.floor(currentRate * 2) / 2);
        } else if (session.rateResetCount >= stepThreshold && Math.abs(currentRate - 1) < 0.1) {
          const lowerSteps = [8, 4, 2, 1.5].filter((r) => r < session.targetSpeedRate - 0.1);
          if (lowerSteps.length > 0 && session.rateResetCount <= 6) {
            session.targetSpeedRate = lowerSteps[0];
          } else if (session.rateResetCount >= 7) {
            session.speedUpRejected = true;
            session.accelerated = false;
            session.speedRejectedAt = now;
            session.speedRejectionRounds += 1;
          }
        } else if (session.rateResetCount >= 7) {
          session.speedUpRejected = true;
          session.accelerated = false;
          session.speedRejectedAt = now;
          session.speedRejectionRounds += 1;
        }
      }
      const needsSpeedUp = this.config.speedUpFallback && !adState.isLiveStream && !session.speedUpRejected && !buffering && this.adapter.capabilities.supportsSpeedUp && this.isMediaPipelinePrimed(this.videoEl) && (!session.accelerated || rateWasResetByPlayer);
      if (needsSpeedUp) {
        this.runAdapterSyncOrAsync(
          adState,
          "speedup",
          (res) => {
            if (res?.accelerated) {
              if (!session.accelerated) {
                session.accelerated = true;
                session.speedUpStartedAt = Date.now();
              }
              const appliedRate = res.rateApplied || this.videoEl?.playbackRate || session.targetSpeedRate;
              session.speedUpRate = appliedRate;
              if (appliedRate < session.targetSpeedRate - 0.1) {
                session.targetSpeedRate = appliedRate;
              }
              session.speedFailCount = 0;
              if (session.speedStableSince === 0) {
                session.speedStableSince = Date.now();
              }
            } else {
              session.speedFailCount += 1;
              session.speedStableSince = 0;
              if (session.speedFailCount >= 3) {
                session.speedUpRejected = true;
                session.accelerated = false;
                session.speedRejectedAt = Date.now();
                session.speedRejectionRounds += 1;
              }
            }
            if (this.videoEl) {
              this.applyHybridSeekBoost(this.videoEl, adState, session);
            }
            runMuteStep();
          },
          session.targetSpeedRate
        );
      } else {
        if (this.videoEl) {
          this.applyHybridSeekBoost(this.videoEl, adState, session);
        }
        runMuteStep();
      }
    }
    processNoAd() {
      if (this.fsm.isAdActive()) {
        if (this.pendingEndTimerId === null) {
          this.pendingEndTimerId = this.timers.setTimeout(() => {
            this.pendingEndTimerId = null;
            if (this.destroyed || !this.started) return;
            this.confirmAndFinalizeAdEnd();
          }, AD_END_CONFIRM_MS);
        }
        return;
      }
      const st = this.fsm.getState();
      if (st === STATES.PLAYER_READY || st === STATES.CONTENT_RESUMED || st === STATES.PLAYER_INITIALIZING) {
        this.fsm.transition(STATES.CONTENT_PLAYING);
      }
      this.lastAction = ACTIONS.NONE;
      this.emitStatus();
    }
    confirmAndFinalizeAdEnd() {
      if (!this.syncPlayer()) return;
      try {
        const recheck = this.adapter.detectAdState(this.videoEl, this.containerEl);
        if (recheck.isAd) {
          this.processActiveAd(recheck, "end-recheck");
          return;
        }
      } catch {
      }
      this.finalizeCurrentSession("ad-ended");
      this.clearAdTimers();
      try {
        this.adapter.handleAdEnd?.(this.videoEl, this.containerEl);
      } catch (err) {
        this.log.warn("Adapter handleAdEnd failed", err);
      }
      const preRestore = this.playback.getRestoreInfo();
      const restored = this.playback.restore(this.videoEl);
      if (preRestore && preRestore.appliedMute && !preRestore.userOverrodeMute && !preRestore.snapshot.muted) {
        this.armPostAdAudioGuard(preRestore.snapshot);
      }
      this.overlay.hide();
      this.lastAdInfo = null;
      this.lastAction = restored ? ACTIONS.RESTORED : ACTIONS.NONE;
      this.fsm.transition(STATES.AD_COMPLETED, { reason: "ad-ended" });
      this.fsm.transition(STATES.CONTENT_RESUMED);
      this.fsm.transition(STATES.CONTENT_PLAYING);
      this.emitStatus(true);
    }
    finalizeCurrentSession(reason) {
      const s = this.session;
      if (!s || s.finalized) return;
      s.finalized = true;
      if (s.pendingSkip) {
        const estSaved = this.sanitizeSavedSeconds(s.pendingSkip.remainingBeforeSkip);
        this.fsm.transition(STATES.AD_HANDLED, { mechanism: "skip-click" });
        this.lastAction = ACTIONS.SKIP_VERIFIED;
        this.emitAdEvent({
          kind: "AD_SKIPPED",
          platformId: this.adapter.platformId,
          platformName: this.adapter.displayName,
          mechanism: "skip-click",
          estimatedSavedSeconds: estSaved,
          reason,
          timestamp: Date.now()
        });
        return;
      }
      if (s.accelerated) {
        const elapsedSec = s.speedUpStartedAt > 0 ? (Date.now() - s.speedUpStartedAt) / 1e3 : 0;
        const saved = this.sanitizeSavedSeconds(elapsedSec * Math.max(0, s.speedUpRate - 1));
        this.fsm.transition(STATES.AD_HANDLED, { mechanism: "speed-up" });
        this.emitAdEvent({
          kind: "AD_HANDLED_OTHER",
          platformId: this.adapter.platformId,
          platformName: this.adapter.displayName,
          mechanism: "speed-up",
          estimatedSavedSeconds: saved,
          reason,
          timestamp: Date.now()
        });
        return;
      }
      if (s.muted) {
        this.fsm.transition(STATES.AD_HANDLED, { mechanism: "mute" });
        this.emitAdEvent({
          kind: "AD_HANDLED_OTHER",
          platformId: this.adapter.platformId,
          platformName: this.adapter.displayName,
          mechanism: "mute",
          estimatedSavedSeconds: 0,
          reason,
          timestamp: Date.now()
        });
        return;
      }
      this.emitAdEvent({
        kind: "AD_NOT_HANDLED",
        platformId: this.adapter.platformId,
        platformName: this.adapter.displayName,
        mechanism: "none",
        estimatedSavedSeconds: 0,
        reason,
        timestamp: Date.now()
      });
    }
    applyHybridSeekBoost(video, adState, session) {
      if (!this.config.speedUpFallback || this.config.speedUpRate <= 16 || !session.accelerated || session.speedUpRate < 15.5 || adState.isLiveStream || session.seekBoostRejected || session.pendingSkip || !this.isMediaPipelinePrimed(video) || video.paused || video.ended) {
        return;
      }
      const withKeys = video;
      if (withKeys.mediaKeys) {
        session.seekBoostRejected = true;
        return;
      }
      const dur = video.duration;
      if (!Number.isFinite(dur) || dur <= 3 || dur > 600) return;
      const now = Date.now();
      const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      if (session.lastBoostTargetTime > 0 && cur < session.lastBoostTargetTime - 1.2) {
        session.seekRevertCount += 1;
        if (session.seekRevertCount >= 2) {
          session.seekBoostRejected = true;
          return;
        }
      }
      if (session.lastBoostAt === 0) {
        session.lastBoostAt = now;
        session.lastBoostTargetTime = cur;
        return;
      }
      const dtMs = now - session.lastBoostAt;
      if (dtMs < 140) return;
      let seekableEnd = dur;
      try {
        if (video.seekable && video.seekable.length > 0) {
          seekableEnd = video.seekable.end(video.seekable.length - 1);
        }
      } catch {
        seekableEnd = dur;
      }
      const safeCeiling = Math.min(dur - 0.35, seekableEnd - 0.15);
      if (cur >= safeCeiling - 0.15) return;
      const effectiveWindowMs = Math.min(500, dtMs);
      const extraSec = (this.config.speedUpRate - session.speedUpRate) * (effectiveWindowMs / 1e3);
      if (extraSec <= 0.1) return;
      const targetTime = Math.min(safeCeiling, cur + extraSec);
      if (targetTime <= cur + 0.15) return;
      try {
        video.currentTime = targetTime;
        session.lastBoostAt = now;
        session.lastBoostTargetTime = targetTime;
      } catch {
        session.seekBoostRejected = true;
      }
    }
    clearPostAdAudioGuard() {
      this.postAdAudioGuard = null;
      for (const tid of this.postAdGuardTimerIds) {
        this.timers.clearTimeout(tid);
      }
      this.postAdGuardTimerIds = [];
    }
    applyPostAdAudioGuardIfNeeded(video) {
      const guard = this.postAdAudioGuard;
      if (!guard || !video || !video.isConnected) return;
      if (Date.now() > guard.expiresAt) {
        this.clearPostAdAudioGuard();
        return;
      }
      if (!guard.snapshot.muted && video.muted) {
        this.playback.applySavedAudio(video, guard.snapshot);
      }
    }
    armPostAdAudioGuard(snapshot) {
      this.clearPostAdAudioGuard();
      if (snapshot.muted) return;
      this.postAdAudioGuard = { snapshot, expiresAt: Date.now() + 2500 };
      for (const delayMs of [150, 500, 1100]) {
        const tid = this.timers.setTimeout(() => {
          if (this.destroyed || !this.started || this.fsm.isAdActive()) return;
          this.applyPostAdAudioGuardIfNeeded(this.videoEl);
        }, delayMs);
        this.postAdGuardTimerIds.push(tid);
      }
    }
    isMediaPipelinePrimed(video) {
      if (!video) return false;
      if (!video.currentSrc) return true;
      if (video.readyState >= 2 || video.currentTime > 0.05) return true;
      try {
        return Boolean(video.buffered && video.buffered.length > 0);
      } catch {
        return true;
      }
    }
    isActivelyBuffering(video) {
      if (!video || !video.currentSrc || video.paused || video.ended) return false;
      if (video.readyState < 1 || video.readyState >= 3) return false;
      try {
        const buf = video.buffered;
        if (!buf || buf.length === 0) return false;
        const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
        let ahead = 0;
        for (let i = 0; i < buf.length; i++) {
          if (cur >= buf.start(i) - 0.25 && cur <= buf.end(i)) {
            ahead = Math.max(ahead, buf.end(i) - cur);
          }
        }
        return ahead < 1;
      } catch {
        return false;
      }
    }
    isDedicatedYouTubeAdStream(video, adState) {
      if (this.adapter.platformId !== "youtube" || adState.isLiveStream) return false;
      const dur = video.duration;
      if (!Number.isFinite(dur) || dur <= 1.5) return false;
      if (dur <= 300) return true;
      const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      if (adState.countdownSeconds !== null && Math.abs(dur - cur - adState.countdownSeconds) <= 12) {
        return true;
      }
      return dur <= 600 && cur < 60 && Boolean(this.containerEl?.classList?.contains("ad-showing"));
    }
    advanceYouTubeAdToEnd(video) {
      const dur = video.duration;
      if (!Number.isFinite(dur) || dur <= 1.5) return;
      const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      if (cur >= dur - 0.1) return;
      try {
        video.currentTime = dur;
      } catch {
      }
      if (video.currentTime < dur - 0.5) {
        try {
          const seekEnd = video.seekable && video.seekable.length > 0 ? video.seekable.end(video.seekable.length - 1) : Math.max(0, dur - 0.1);
          if (Number.isFinite(seekEnd) && seekEnd > video.currentTime + 0.25) {
            video.currentTime = Math.min(dur, seekEnd);
          }
        } catch {
        }
      }
    }
    computeRemainingSeconds(adState) {
      if (adState.countdownSeconds !== null && Number.isFinite(adState.countdownSeconds) && adState.countdownSeconds >= 0) {
        return adState.countdownSeconds;
      }
      if (this.videoEl && Number.isFinite(this.videoEl.duration) && this.videoEl.duration > 0 && this.videoEl.duration < 600 && Number.isFinite(this.videoEl.currentTime)) {
        return Math.max(0, this.videoEl.duration - this.videoEl.currentTime);
      }
      if (adState.durationSeconds !== null && Number.isFinite(adState.durationSeconds)) {
        return adState.durationSeconds;
      }
      return null;
    }
    sanitizeSavedSeconds(val) {
      if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) return 0;
      return Math.min(MAX_CREDIBLE_SAVED_SECONDS, Math.round(val));
    }
    handleError(label, err) {
      this.consecutiveErrors += 1;
      this.log.warn(label, err);
      if (this.consecutiveErrors >= 3) {
        this.playback.restore(this.videoEl);
        this.overlay.hide();
        this.fsm.transition(STATES.ERROR, { message: label });
        this.emitStatus(true);
      }
    }
    emitAdEvent(record) {
      this.lastEventSummary = record;
      this.eventBus.emit("engine:ad-event", record);
    }
    getStatus() {
      return {
        platformId: this.adapter.platformId,
        platformName: this.adapter.displayName,
        hostname: this.hostname,
        frameRole: this.frameRole,
        enabled: Boolean(this.config.enabled),
        platformSupported: this.adapter.isSupported(),
        state: this.fsm.getState(),
        playerDetected: Boolean(this.videoEl && this.videoEl.isConnected),
        adActive: this.fsm.isAdActive(),
        action: this.lastAction,
        adInfo: this.lastAdInfo ? { ...this.lastAdInfo } : null,
        capabilities: this.adapter.capabilities,
        limitations: this.adapter.limitations,
        playbackRestorable: this.playback.hasSnapshot(),
        lastEvent: this.lastEventSummary ? { ...this.lastEventSummary } : null,
        debugTail: this.config.debugLogging ? getDebugLogs().slice(-15) : void 0,
        updatedAt: Date.now()
      };
    }
    emitStatus(force = false) {
      const status = this.getStatus();
      const hash = JSON.stringify([
        status.enabled,
        status.state,
        status.playerDetected,
        status.adActive,
        status.action,
        status.adInfo?.countdownSeconds,
        status.adInfo?.skipAvailable,
        status.adInfo?.supported
      ]);
      if (force || hash !== this.lastStatusHash) {
        this.lastStatusHash = hash;
        this.eventBus.emit("engine:status", status);
      }
    }
    handleNavigation() {
      this.log.info("Handling SPA navigation \u2014 resetting player references");
      this.clearAdTimers();
      this.clearPostAdAudioGuard();
      this.throttledEvaluate.cancel();
      if (this.session && !this.session.finalized) {
        this.finalizeCurrentSession("spa-navigation");
      }
      this.detachObservers();
      this.playback.restore(this.videoEl);
      this.overlay.hide();
      this.videoEl = null;
      this.containerEl = null;
      this.session = null;
      this.lastAdInfo = null;
      this.lastAction = ACTIONS.NONE;
      this.fsm.reset("spa-navigation");
      this.fsm.transition(STATES.PLATFORM_DETECTED);
      try {
        this.adapter.onNavigate?.();
      } catch (err) {
        this.log.warn("Adapter onNavigate failed", err);
      }
      this.syncPlayer();
      this.emitStatus(true);
    }
    cleanup() {
      if (this.destroyed) return;
      this.destroyed = true;
      this.started = false;
      this.clearAdTimers();
      this.clearPostAdAudioGuard();
      this.timers.clearAll();
      this.throttledEvaluate.cancel();
      if (this.session && !this.session.finalized) {
        this.finalizeCurrentSession("cleanup");
      }
      this.detachObservers();
      this.playback.dispose(this.videoEl);
      this.overlay.destroy();
      try {
        this.adapter.cleanup();
      } catch (err) {
        this.log.warn("Adapter cleanup failed", err);
      }
      this.videoEl = null;
      this.containerEl = null;
      this.session = null;
      this.fsm.reset("cleanup");
    }
    getStateMachine() {
      return this.fsm;
    }
    getPlayerManager() {
      return this.playback;
    }
  };

  // src/core/event-bus.ts
  var EventBus = class {
    handlers = /* @__PURE__ */ new Map();
    on(event, handler) {
      let set = this.handlers.get(event);
      if (!set) {
        set = /* @__PURE__ */ new Set();
        this.handlers.set(event, set);
      }
      set.add(handler);
      return () => this.off(event, handler);
    }
    once(event, handler) {
      const unsub = this.on(event, (payload) => {
        unsub();
        handler(payload);
      });
      return unsub;
    }
    off(event, handler) {
      const set = this.handlers.get(event);
      if (!set) return;
      set.delete(handler);
      if (set.size === 0) {
        this.handlers.delete(event);
      }
    }
    emit(event, payload) {
      const set = this.handlers.get(event);
      if (!set || set.size === 0) return;
      const snapshot = Array.from(set);
      for (let i = 0; i < snapshot.length; i++) {
        try {
          snapshot[i](payload);
        } catch {
        }
      }
    }
    clear() {
      this.handlers.clear();
    }
  };

  // src/core/platform-registry.ts
  function normalizeLocation(loc) {
    if (loc && typeof loc === "object" && "hostname" in loc) {
      return {
        hostname: String(loc.hostname || "").toLowerCase(),
        pathname: String(loc.pathname || "/"),
        href: String(loc.href || "")
      };
    }
    if (typeof loc === "string") {
      try {
        const parsed = new URL(loc);
        return {
          hostname: parsed.hostname.toLowerCase(),
          pathname: parsed.pathname || "/",
          href: parsed.href
        };
      } catch {
        return { hostname: "", pathname: "/", href: "" };
      }
    }
    if (typeof window !== "undefined" && window.location) {
      return {
        hostname: (window.location.hostname || "").toLowerCase(),
        pathname: window.location.pathname || "/",
        href: window.location.href || ""
      };
    }
    return { hostname: "", pathname: "/", href: "" };
  }
  var PlatformRegistry = class {
    entries = [];
    register(registration) {
      const idx = this.entries.findIndex((e) => e.id === registration.id);
      if (idx >= 0) {
        this.entries[idx] = registration;
      } else {
        this.entries.push(registration);
      }
      this.entries.sort((a, b) => b.priority - a.priority);
    }
    resolve(loc) {
      const normalized = normalizeLocation(loc);
      for (let i = 0; i < this.entries.length; i++) {
        try {
          if (this.entries[i].matches(normalized)) {
            return this.entries[i];
          }
        } catch {
        }
      }
      return null;
    }
    createForLocation(loc) {
      const match = this.resolve(loc);
      return match ? match.create() : null;
    }
    list() {
      return this.entries.map((e) => ({ id: e.id, name: e.name, priority: e.priority }));
    }
  };
  var defaultPlatformRegistry = new PlatformRegistry();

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
  function resolveEffectiveConfig(settings, platformId) {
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
  var SettingsManager = class {
    current = createDefaultSettings();
    listeners = /* @__PURE__ */ new Set();
    unsubStorage = null;
    async load() {
      const raw = await storageGet(STORAGE_KEYS.SETTINGS, null);
      const { settings, upgraded } = migrateRawSettings(raw);
      this.current = settings;
      if (upgraded) {
        await storageSet(STORAGE_KEYS.SETTINGS, settings);
      }
      setDebugEnabled(this.current.debugLogging);
      return this.current;
    }
    async update(patch) {
      const mergedPlatforms = patch.platforms ? { ...this.current.platforms } : this.current.platforms;
      if (patch.platforms) {
        for (const id of Object.keys(patch.platforms)) {
          mergedPlatforms[id] = {
            ...this.current.platforms[id] || {},
            ...patch.platforms[id] || {}
          };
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
    getCurrent() {
      return this.current;
    }
    resolveForPlatform(platformId) {
      return resolveEffectiveConfig(this.current, platformId);
    }
    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }
    watchStorage() {
      if (this.unsubStorage) return;
      this.unsubStorage = onStorageChange(STORAGE_KEYS.SETTINGS, (nextVal) => {
        this.current = mergeSettings(nextVal);
        setDebugEnabled(this.current.debugLogging);
        this.notify();
      });
    }
    dispose() {
      if (this.unsubStorage) {
        this.unsubStorage();
        this.unsubStorage = null;
      }
      this.listeners.clear();
    }
    notify() {
      for (const fn of this.listeners) {
        try {
          fn(this.current);
        } catch {
        }
      }
    }
  };

  // src/platforms/base-adapter.ts
  var NON_AD_SKIP_EXCLUSION = /\b(intro|recap|credits|opening|ending|preview|episode|chapter|back|forward|rewind|ahead|next)\b|\bskip\s*(?:ahead|back|forward|rewind)?\s*\d+\s*(?:s|sec|secs|second|seconds)\b|\b(?:10|15|30)\s*(?:s|sec|secs|second|seconds)\b/i;
  var AD_SKIP_TEXT_PATTERNS = [
    /^skip\s*ads?$/i,
    /^skip\s*advertisement$/i,
    /^skip\s*commercial$/i,
    /\bskip\s+(?:this\s+)?(?:ad|ads|advertisement|commercial)\b/i,
    /^skip$/i
  ];
  function isSafeAdSkipButton(el, insideExplicitAdContext) {
    if (!isButtonActionable(el)) return false;
    const text = [
      getTextContent(el),
      el.getAttribute("aria-label") || "",
      el.getAttribute("title") || ""
    ].join(" ").trim();
    if (!text) {
      return insideExplicitAdContext;
    }
    if (NON_AD_SKIP_EXCLUSION.test(text)) {
      return false;
    }
    if (/\bskip(?:\s+ad)?\s+in\s+\d+/i.test(text) || /\bwill\s+play\s+after\b/i.test(text)) {
      return false;
    }
    if (insideExplicitAdContext) {
      return /\bskip\b/i.test(text);
    }
    return AD_SKIP_TEXT_PATTERNS.some((re) => re.test(text));
  }
  function parseAdPodInfo(text) {
    if (!text || typeof text !== "string") {
      return { adPodIndex: null, adPodTotal: null };
    }
    const m = text.match(/\b(\d{1,2})\s*(?:of|\/)\s*(\d{1,2})\b/i);
    if (m) {
      const idx = parseInt(m[1], 10);
      const total = parseInt(m[2], 10);
      if (idx >= 1 && total >= idx && total <= 20) {
        return { adPodIndex: idx, adPodTotal: total };
      }
    }
    return { adPodIndex: null, adPodTotal: null };
  }
  function inspectTextTracksForAdCue(video) {
    if (!video) return { hasAdCue: false, cueText: "" };
    try {
      const tracks = video.textTracks;
      if (!tracks || tracks.length === 0) return { hasAdCue: false, cueText: "" };
      for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i];
        if (track.kind !== "metadata" && track.kind !== "captions" && track.kind !== "subtitles") continue;
        const cues = track.activeCues;
        if (!cues || cues.length === 0) continue;
        for (let j = 0; j < cues.length; j++) {
          const cue = cues[j];
          const rawText = typeof cue.text === "string" ? cue.text : cue.value ? JSON.stringify(cue.value) : "";
          if (/\b(ad_break|adbreak|scte-?35|commercial|midroll|preroll|ad_start|splice_insert)\b/i.test(rawText)) {
            return { hasAdCue: true, cueText: rawText.slice(0, 120) };
          }
        }
      }
    } catch {
    }
    return { hasAdCue: false, cueText: "" };
  }
  var HUD_NON_AD_CONTROL_REGEX = /\b(?:skip\s+(?:intro|recap|credits|opening)|next\s+episode|up\s+next|x-?ray|watch\s+credits)\b/i;
  var HUD_POD_TIMER_SEP_REGEX = /\b(\d{1,2})\s*(?:of|\/)\s*(\d{1,2})\s*(?:[·•|:\-]|\s+)\s*(\d{1,2}:\d{2})\b/i;
  var HUD_POD_TIMER_CONCAT_REGEX = /\b(\d{1,2})\s*(?:of|\/)\s*(\d{1,2}?)(\d{2}:\d{2})\b/i;
  var HUD_AD_TIMER_REGEX = /\b(?:ad|ads|advertisement|commercial|sponsored|promo)(?:\s+break)?(?=\s|[·•|:\-\d])\s*[·•|:\-]?\s*(?:(\d{1,2})\s*(?:of|\/)\s*(\d{1,2}))?\s*[·•|:\-]?\s*(\d{1,2}:\d{2}|\d{1,3}\s*s(?:ec)?)\b/i;
  var HUD_AD_PILL_REGEX = /^(?:ad|ads|sponsored|advertisement|ad\s+break)$/i;
  var HUD_AD_CTA_REGEX = /^(?:learn more|shop now|visit site|install now|sign up|try now|buy now|order now|book now|know more|explore now|download now|get started)$/i;
  function scanPlayerHud(container, opts = {}) {
    if (typeof document === "undefined" || typeof document.createTreeWalker !== "function") {
      return null;
    }
    const prefix = opts.reasonPrefix || "ott";
    const maxPillWidth = opts.maxPillWidth ?? 180;
    const allowStandalonePill = opts.allowStandalonePill ?? true;
    const allowStandalonePod = opts.allowStandalonePod ?? false;
    const scopes = [container];
    if (opts.pierceShadow) {
      for (const sr of getOpenShadowRoots(container)) {
        scopes.push(sr);
      }
    }
    const seenElements = /* @__PURE__ */ new Set();
    let sawStandaloneAdPill = false;
    let sawAdCta = false;
    let shortClockSeconds = null;
    let podCandidate = null;
    let textNodeCount = 0;
    for (const scope of scopes) {
      if (textNodeCount >= 600) break;
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node && textNodeCount < 600) {
        textNodeCount += 1;
        const raw = node.nodeValue;
        if (raw && raw.trim()) {
          const el = node.parentElement;
          if (el && !seenElements.has(el)) {
            seenElements.add(el);
            const candidates = el.parentElement ? [el, el.parentElement] : [el];
            for (const target of candidates) {
              if (!isElementVisible(target)) continue;
              const text = getTextContent(target);
              if (!text || text.length > 72) continue;
              if (HUD_NON_AD_CONTROL_REGEX.test(text)) continue;
              const podTimerMatch = text.match(HUD_POD_TIMER_SEP_REGEX) || text.match(HUD_POD_TIMER_CONCAT_REGEX);
              if (podTimerMatch) {
                const index = parseInt(podTimerMatch[1], 10);
                const total = parseInt(podTimerMatch[2], 10);
                if (index >= 1 && total >= index && total <= 20) {
                  return {
                    matched: true,
                    text,
                    podIndex: index,
                    podTotal: total,
                    countdownSeconds: parseCountdownSeconds(podTimerMatch[3]),
                    reason: `${prefix}-pod-timer`
                  };
                }
              }
              const adTimerMatch = text.match(HUD_AD_TIMER_REGEX);
              if (adTimerMatch) {
                const index = adTimerMatch[1] ? parseInt(adTimerMatch[1], 10) : null;
                const total = adTimerMatch[2] ? parseInt(adTimerMatch[2], 10) : null;
                return {
                  matched: true,
                  text,
                  podIndex: index,
                  podTotal: total,
                  countdownSeconds: parseCountdownSeconds(adTimerMatch[3]),
                  reason: `${prefix}-ad-timer`
                };
              }
              if (target === el && (HUD_AD_PILL_REGEX.test(text) || opts.extraPillRegex && opts.extraPillRegex.test(text))) {
                const rect = typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : null;
                const hasLayout = typeof navigator !== "undefined" && !/jsdom/i.test(navigator.userAgent || "");
                if (!hasLayout || !rect || rect.width <= maxPillWidth && rect.height <= 48) {
                  sawStandaloneAdPill = true;
                }
              } else if (target === el && (HUD_AD_CTA_REGEX.test(text) || opts.extraCtaRegex && opts.extraCtaRegex.test(text))) {
                sawAdCta = true;
              } else if (target === el && /^0?\d:\d{2}$/.test(text)) {
                const secs = parseCountdownSeconds(text);
                if (secs !== null && secs <= 360) {
                  shortClockSeconds = secs;
                }
              } else if (target === el && /^\d{1,2}\s*(?:of|\/)\s*\d{1,2}$/i.test(text)) {
                const parsed = parseAdPodInfo(text);
                if (parsed.adPodIndex && parsed.adPodTotal) {
                  podCandidate = { index: parsed.adPodIndex, total: parsed.adPodTotal, text };
                }
              }
            }
          }
        }
        node = walker.nextNode();
      }
    }
    if (sawAdCta && shortClockSeconds !== null) {
      return {
        matched: true,
        text: `Ad \xB7 ${shortClockSeconds}s`,
        podIndex: podCandidate?.index ?? null,
        podTotal: podCandidate?.total ?? null,
        countdownSeconds: shortClockSeconds,
        reason: `${prefix}-cta-timer`
      };
    }
    if (sawStandaloneAdPill && (sawAdCta || podCandidate || shortClockSeconds !== null || allowStandalonePill)) {
      return {
        matched: true,
        text: podCandidate?.text || "Ad",
        podIndex: podCandidate?.index ?? null,
        podTotal: podCandidate?.total ?? null,
        countdownSeconds: shortClockSeconds,
        reason: `${prefix}-ad-pill`
      };
    }
    if (podCandidate && (shortClockSeconds !== null || allowStandalonePod)) {
      return {
        matched: true,
        text: shortClockSeconds !== null ? `${podCandidate.text} \xB7 ${shortClockSeconds}s` : podCandidate.text,
        podIndex: podCandidate.index,
        podTotal: podCandidate.total,
        countdownSeconds: shortClockSeconds,
        reason: shortClockSeconds !== null ? `${prefix}-pod-clock` : `${prefix}-pod-badge`
      };
    }
    return null;
  }
  function scanOuterStageHud(activeContainer, opts = {}) {
    if (typeof document === "undefined" || !activeContainer.parentElement || activeContainer.parentElement === document.body || activeContainer.parentElement === document.documentElement) {
      return null;
    }
    const pRect = typeof activeContainer.parentElement.getBoundingClientRect === "function" ? activeContainer.parentElement.getBoundingClientRect() : null;
    const vh = typeof window !== "undefined" ? window.innerHeight || 1080 : 1080;
    if (pRect && pRect.height > vh + 120) {
      return null;
    }
    return scanPlayerHud(activeContainer.parentElement, opts);
  }
  function detectDualVideoAdSwap(activeVideo, isLiveStream, maxAdDurationSec = 300) {
    if (typeof document === "undefined" || isLiveStream) return false;
    if (!Number.isFinite(activeVideo.duration) || activeVideo.duration <= 0 || activeVideo.duration > maxAdDurationSec) {
      return false;
    }
    const allVideos = document.querySelectorAll("video");
    if (allVideos.length < 2) return false;
    for (let i = 0; i < allVideos.length; i++) {
      const other = allVideos[i];
      if (other === activeVideo || !other.paused) continue;
      if (Number.isFinite(other.duration) && other.duration > 240 || !isElementVisible(other)) {
        return true;
      }
    }
    return false;
  }
  function detectStandardLiveStream(container, liveSelectors, activeVideo, options = {}) {
    if (activeVideo && activeVideo.duration === Infinity) return true;
    const pathname = typeof window !== "undefined" && window.location ? window.location.pathname : "";
    const isVodRoute = Boolean(options.vodRouteRegex && options.vodRouteRegex.test(pathname));
    const isLiveRoute = Boolean(options.liveRouteRegex && options.liveRouteRegex.test(pathname));
    if (isVodRoute && !isLiveRoute) {
      return false;
    }
    const liveEl = queryFirstVisible(container, liveSelectors, Boolean(options.pierceShadow));
    if (liveEl && (typeof liveEl.closest !== "function" || !liveEl.closest('a, [role="link"]'))) {
      return true;
    }
    if (isLiveRoute) {
      const liveTextEl = queryFirstVisible(container, ['[class*="live" i]', '[aria-label*="Live" i]'], Boolean(options.pierceShadow));
      if (liveTextEl && /\blive\b/i.test(getTextContent(liveTextEl))) {
        return true;
      }
    }
    return false;
  }
  function createIdleAdState(overrides) {
    return {
      isAd: false,
      adType: AD_TYPES.UNKNOWN,
      skippable: false,
      skipAvailable: false,
      skipControl: null,
      countdownSeconds: null,
      durationSeconds: null,
      adPodIndex: null,
      adPodTotal: null,
      isLiveStream: false,
      adMarkerId: null,
      deliveryMechanism: "unknown",
      supported: true,
      unsupportedReason: null,
      reason: null,
      ...overrides
    };
  }
  var BaseStreamingAdapter = class {
    platformId;
    displayName;
    capabilities;
    limitations;
    lastVideo = null;
    lastContainer = null;
    containerSelectors;
    pierceShadowDom;
    resolveOuterStage;
    constructor(platformId, containerSelectors = [], pierceShadowDom = false, resolveOuterStage = false) {
      const def = PLATFORMS[platformId] || PLATFORMS.generic;
      this.platformId = def.id;
      this.displayName = def.name;
      this.capabilities = def.capabilities;
      this.limitations = def.limitations;
      this.containerSelectors = containerSelectors;
      this.pierceShadowDom = pierceShadowDom;
      this.resolveOuterStage = resolveOuterStage;
    }
    isSupported() {
      return true;
    }
    initialize() {
    }
    discoverPlayer() {
      if (typeof document === "undefined") return null;
      const explicitContainer = this.containerSelectors.length > 0 ? queryFirstVisible(document, this.containerSelectors, this.pierceShadowDom) : null;
      const video = findPrimaryVideo(explicitContainer || document, this.pierceShadowDom);
      if (!video || !video.isConnected) {
        this.lastVideo = null;
        this.lastContainer = null;
        return null;
      }
      if (this.resolveOuterStage) {
        const stageContainer = findPlayerStageContainer(video, 14);
        if (explicitContainer && explicitContainer.contains(video)) {
          this.lastContainer = stageContainer && stageContainer.contains(explicitContainer) ? stageContainer : explicitContainer;
        } else {
          this.lastContainer = stageContainer || explicitContainer || video.parentElement;
        }
      } else {
        this.lastContainer = (explicitContainer && explicitContainer.tagName !== "VIDEO" ? explicitContainer : null) || video.parentElement;
      }
      this.lastVideo = video;
      return video;
    }
    getPlayerContainer(video) {
      const targetVideo = video || this.lastVideo;
      if (this.resolveOuterStage && targetVideo && targetVideo.isConnected) {
        if (typeof document !== "undefined" && document.fullscreenElement instanceof HTMLElement && document.fullscreenElement.contains(targetVideo)) {
          this.lastContainer = document.fullscreenElement;
          return document.fullscreenElement;
        }
        const explicitContainer = this.containerSelectors.length > 0 && typeof document !== "undefined" ? queryFirstVisible(document, this.containerSelectors, this.pierceShadowDom) : null;
        const stageContainer = findPlayerStageContainer(targetVideo, 14);
        let resolved = null;
        if (explicitContainer && explicitContainer.contains(targetVideo)) {
          resolved = stageContainer && stageContainer.contains(explicitContainer) ? stageContainer : explicitContainer;
        } else {
          resolved = stageContainer || explicitContainer || targetVideo.parentElement;
        }
        this.lastContainer = resolved;
        return resolved;
      }
      if (this.lastContainer && this.lastContainer.isConnected && (!targetVideo || this.lastContainer.contains(targetVideo) || this.pierceShadowDom)) {
        return this.lastContainer;
      }
      if (this.containerSelectors.length > 0 && typeof document !== "undefined") {
        const container = queryFirstVisible(document, this.containerSelectors, this.pierceShadowDom);
        if (container && container.tagName !== "VIDEO") {
          this.lastContainer = container;
          return container;
        }
      }
      return targetVideo?.parentElement || null;
    }
    getEffectiveStageContainer(activeVideo, rawContainer) {
      return typeof document !== "undefined" && document.fullscreenElement instanceof HTMLElement && document.fullscreenElement.contains(activeVideo) ? document.fullscreenElement : rawContainer;
    }
    handleAd(adState, intent) {
      const state = adState || this.detectAdState(this.lastVideo, this.lastContainer);
      const video = this.lastVideo;
      if (!intent) {
        if (state.skipAvailable && state.skipControl && safeClick(state.skipControl)) {
          return {
            handled: true,
            mechanism: "skip-click",
            actionTaken: "CLICKING_SKIP",
            skipClicked: true,
            muted: false,
            accelerated: false
          };
        }
        return {
          handled: false,
          mechanism: "none",
          actionTaken: "UNHANDLED",
          skipClicked: false,
          muted: false,
          accelerated: false
        };
      }
      if (intent.action === "skip") {
        const clicked = Boolean(state.skipControl && safeClick(state.skipControl, 300));
        return {
          handled: clicked,
          mechanism: clicked ? "skip-click" : "none",
          actionTaken: clicked ? "CLICKING_SKIP" : "UNHANDLED",
          skipClicked: clicked,
          muted: false,
          accelerated: false
        };
      }
      if (intent.action === "speedup") {
        if (!this.capabilities.supportsSpeedUp || state.isLiveStream || !video) {
          return {
            handled: false,
            mechanism: "none",
            actionTaken: "UNSUPPORTED",
            skipClicked: false,
            muted: false,
            accelerated: false,
            unsupported: true,
            reason: state.isLiveStream ? "Live stream forbids speed-up" : "Platform DRM forbids speed-up"
          };
        }
        const rate = intent.rate ?? 2;
        const ok = intent.playerManager.applySpeedUp(video, rate);
        return {
          handled: ok,
          mechanism: ok ? "speed-up" : "none",
          actionTaken: ok ? "FAST_FORWARDED" : "UNHANDLED",
          skipClicked: false,
          muted: false,
          accelerated: ok,
          rateApplied: ok ? video.playbackRate : void 0
        };
      }
      if (intent.action === "mute") {
        if (!video) {
          return {
            handled: false,
            mechanism: "none",
            actionTaken: "UNHANDLED",
            skipClicked: false,
            muted: false,
            accelerated: false
          };
        }
        const ok = intent.playerManager.applyMute(video);
        const isMutedNow = ok || Boolean(video.muted);
        return {
          handled: isMutedNow,
          mechanism: isMutedNow ? "mute" : "none",
          actionTaken: isMutedNow ? "MUTED" : "UNHANDLED",
          skipClicked: false,
          muted: isMutedNow,
          accelerated: false
        };
      }
      return {
        handled: false,
        mechanism: "none",
        actionTaken: "NONE",
        skipClicked: false,
        muted: false,
        accelerated: false
      };
    }
    handleAdEnd() {
    }
    onNavigate() {
      this.lastVideo = null;
      this.lastContainer = null;
    }
    getObserverConfig() {
      return {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style", "hidden", "disabled", "aria-hidden", "data-ad-state"]
      };
    }
    cleanup() {
      this.lastVideo = null;
      this.lastContainer = null;
    }
  };

  // src/platforms/disney-plus/index.ts
  var PLAYER_CONTAINERS = [
    "disney-web-player",
    "#hudson-wrapper",
    ".btm-media-client-element",
    '[data-testid="web-player"]'
  ];
  var AD_INDICATOR_SELECTORS = [
    '[data-testid="ad-badge"]',
    '[data-testid="ad-timer"]',
    '[data-testid="ad-countdown"]',
    '[data-testid*="ad-info" i]',
    ".ad-badge",
    ".ad-countdown",
    ".overlay__ad-info",
    '[class*="ad-badge" i]',
    '[class*="ad-countdown" i]',
    '[aria-label*="Advertisement" i]'
  ];
  var SKIP_BUTTON_SELECTORS = [
    '[data-testid="skip-ad-button"]',
    '[data-testid="ad-skip-button"]',
    'button[aria-label*="Skip Ad" i]',
    'button[class*="skip-ad" i]'
  ];
  var LIVE_SELECTORS = ['[data-testid="live-badge"]', ".live-badge", '[aria-label="LIVE"]'];
  var DisneyPlusAdapter = class extends BaseStreamingAdapter {
    constructor() {
      super("disneyplus", PLAYER_CONTAINERS, true, true);
    }
    detectAdState(video, container) {
      const activeVideo = video || this.lastVideo;
      const rawContainer = container || this.lastContainer;
      if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
        return createIdleAdState();
      }
      const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
      const isLiveStream = detectStandardLiveStream(activeContainer, LIVE_SELECTORS, activeVideo, {
        pierceShadow: true,
        vodRouteRegex: /\/(video|movies|series|episode)\b/i,
        liveRouteRegex: /\/(live|sports|channels?)\b/i
      });
      const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS, true);
      const indicatorVisible = Boolean(indicatorEl);
      const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : "";
      const indicatorHasDetails = indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);
      const hudMatch = !indicatorHasDetails ? scanPlayerHud(activeContainer, { pierceShadow: true, reasonPrefix: "disney" }) || scanOuterStageHud(activeContainer, { pierceShadow: true, reasonPrefix: "disney" }) : null;
      const cueInfo = inspectTextTracksForAdCue(activeVideo);
      const hasAdUi = indicatorVisible || Boolean(hudMatch?.matched);
      let skipBtn = null;
      const candidates = queryAll(activeContainer, SKIP_BUTTON_SELECTORS, true);
      for (let i = 0; i < candidates.length; i++) {
        if (isSafeAdSkipButton(candidates[i], hasAdUi)) {
          skipBtn = candidates[i];
          break;
        }
      }
      if (!skipBtn && hasAdUi) {
        const found = findButtonByText(
          activeContainer,
          [/^skip\s*ads?$/i, /\bskip\s+(?:this\s+)?ad\b/i, /^skip$/i],
          void 0,
          true
        );
        if (found && isSafeAdSkipButton(found, true)) {
          skipBtn = found;
        }
      }
      const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
      if (!isAd) return createIdleAdState({ isLiveStream });
      const effectiveText = indicatorText || hudMatch?.text || "";
      const countdownSeconds = hudMatch?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
      const parsedPod = parseAdPodInfo(effectiveText);
      const podIndex = hudMatch?.podIndex ?? parsedPod.adPodIndex;
      const podTotal = hudMatch?.podTotal ?? parsedPod.adPodTotal;
      return {
        isAd: true,
        adType: isLiveStream ? AD_TYPES.LIVE_BREAK : skipBtn ? AD_TYPES.SKIPPABLE : AD_TYPES.NON_SKIPPABLE,
        skippable: Boolean(skipBtn),
        skipAvailable: Boolean(skipBtn),
        skipControl: skipBtn,
        countdownSeconds,
        durationSeconds: null,
        adPodIndex: podIndex,
        adPodTotal: podTotal,
        isLiveStream,
        adMarkerId: podIndex ? `disney-pod-${podIndex}-${podTotal ?? 0}` : cueInfo.hasAdCue ? cueInfo.cueText.slice(0, 32) : hudMatch?.matched ? `disney-hud-${hudMatch.reason}` : null,
        deliveryMechanism: cueInfo.hasAdCue && !hasAdUi && !skipBtn ? "text-track" : "ssai",
        supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
        unsupportedReason: !skipBtn ? "Disney+ ad break has no skip button; mute fallback only" : null,
        reason: skipBtn ? "disney-skip-btn" : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? "disney-texttrack-cue" : "disney-ad-badge"
      };
    }
  };

  // src/platforms/generic/index.ts
  var FRAMEWORK_AD_CLASSES = [
    "vjs-ad-playing",
    "vjs-ad-loading",
    "jw-flag-ads",
    "ad-showing",
    "ad-playing",
    "is-ad-playing"
  ];
  var AD_INDICATOR_SELECTORS2 = [
    ".ima-ad-container",
    ".videoAdUi",
    ".videoAdUiAttribution",
    ".vjs-ad-playing",
    ".jw-flag-ads",
    '[data-ad-playing="true"]',
    '[data-ad-state="playing"]',
    '[data-testid="ad-badge"]',
    '[data-testid="ad-countdown"]',
    '[data-testid="ad-timer"]',
    ".ad-countdown",
    ".ad-timer",
    ".ad-badge",
    ".ad-indicator",
    '[aria-label*="Advertisement" i]'
  ];
  var SKIP_BUTTON_SELECTORS2 = [
    ".videoAdUiSkipButton",
    ".jw-skip",
    ".vjs-skip-ad-button",
    '[data-testid="skip-ad-button"]',
    '[data-testid="ad-skip-button"]',
    'button[aria-label*="Skip Ad" i]',
    'button[aria-label*="Skip Advertisement" i]',
    'button[class*="skip-ad" i]',
    'button[class*="skipAd" i]'
  ];
  var LIVE_SELECTORS2 = [".vjs-live", ".live-badge", '[data-testid="live-badge"]', '[aria-label="LIVE"]'];
  var GenericAdapter = class extends BaseStreamingAdapter {
    constructor() {
      super("generic", [], true, false);
    }
    discoverPlayer() {
      if (typeof document === "undefined") return null;
      const video = findPrimaryVideo(document, true);
      if (!video || !video.isConnected) {
        this.lastVideo = null;
        this.lastContainer = null;
        return null;
      }
      let container = video.parentElement;
      let depth = 0;
      while (container && container.parentElement && container.parentElement !== document.body && depth < 4) {
        const cls = (container.className || "").toString().toLowerCase();
        if (/player|video|media|stage|wrapper|ima|shaka/.test(cls) || container.id && /player|video/.test(container.id.toLowerCase())) {
          break;
        }
        container = container.parentElement;
        depth += 1;
      }
      const stage = findPlayerStageContainer(video, 8);
      this.lastVideo = video;
      this.lastContainer = (stage && container && stage.contains(container) ? stage : container) || stage || video.parentElement;
      return video;
    }
    getPlayerContainer(video) {
      const target = video || this.lastVideo;
      if (target && target.isConnected && typeof document !== "undefined" && document.fullscreenElement instanceof HTMLElement && document.fullscreenElement.contains(target)) {
        this.lastContainer = document.fullscreenElement;
        return document.fullscreenElement;
      }
      return super.getPlayerContainer(target);
    }
    detectAdState(video, container) {
      const activeVideo = video || this.lastVideo;
      const rawContainer = container || this.lastContainer;
      if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
        return createIdleAdState();
      }
      const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
      const isLiveStream = detectStandardLiveStream(activeContainer, LIVE_SELECTORS2, activeVideo, { pierceShadow: true });
      const hasFrameworkClass = Boolean(
        activeContainer.classList && FRAMEWORK_AD_CLASSES.some((c) => activeContainer.classList.contains(c))
      );
      const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS2, true);
      const indicatorVisible = Boolean(indicatorEl);
      const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : "";
      const indicatorHasDetails = indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);
      const hudMatch = !indicatorHasDetails ? scanPlayerHud(activeContainer, {
        pierceShadow: true,
        allowStandalonePill: false,
        reasonPrefix: "generic"
      }) || scanOuterStageHud(activeContainer, {
        pierceShadow: true,
        allowStandalonePill: false,
        reasonPrefix: "generic"
      }) : null;
      const cueInfo = inspectTextTracksForAdCue(activeVideo);
      const hasAdUi = hasFrameworkClass || indicatorVisible || Boolean(hudMatch?.matched);
      let skipBtn = null;
      const candidates = queryAll(activeContainer, SKIP_BUTTON_SELECTORS2, true);
      for (let i = 0; i < candidates.length; i++) {
        if (isSafeAdSkipButton(candidates[i], hasAdUi)) {
          skipBtn = candidates[i];
          break;
        }
      }
      if (!skipBtn && hasAdUi) {
        const found = findButtonByText(
          activeContainer,
          [/^skip\s*ads?$/i, /^skip\s*advertisement$/i, /^skip\s*commercial$/i, /^skip$/i],
          void 0,
          true
        );
        if (found && isSafeAdSkipButton(found, true)) {
          skipBtn = found;
        }
      }
      const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
      if (!isAd) {
        return createIdleAdState({ isLiveStream });
      }
      const effectiveText = indicatorText || hudMatch?.text || "";
      const countdownSeconds = hudMatch?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
      const parsedPod = parseAdPodInfo(effectiveText);
      const podIndex = hudMatch?.podIndex ?? parsedPod.adPodIndex;
      const podTotal = hudMatch?.podTotal ?? parsedPod.adPodTotal;
      const skippable = Boolean(skipBtn) || /\bskip\s+(?:ad\s+)?in\s+\d+/i.test(effectiveText);
      return {
        isAd: true,
        adType: isLiveStream ? AD_TYPES.LIVE_BREAK : skippable ? AD_TYPES.SKIPPABLE : AD_TYPES.NON_SKIPPABLE,
        skippable,
        skipAvailable: Boolean(skipBtn),
        skipControl: skipBtn,
        countdownSeconds,
        durationSeconds: null,
        adPodIndex: podIndex,
        adPodTotal: podTotal,
        isLiveStream,
        adMarkerId: podIndex ? `generic-pod-${podIndex}-${podTotal ?? 0}` : cueInfo.hasAdCue ? cueInfo.cueText.slice(0, 32) : hudMatch?.matched ? `generic-hud-${hudMatch.reason}` : null,
        deliveryMechanism: activeContainer.querySelector(".ima-ad-container, .videoAdUiSkipButton") ? "ima" : cueInfo.hasAdCue && !hasAdUi && !skipBtn ? "text-track" : "client-dom",
        supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
        unsupportedReason: isLiveStream ? "Live stream break; mute fallback active (1.0x preserved)" : null,
        reason: skipBtn ? "generic-skip-btn" : hasFrameworkClass ? "generic-framework-class" : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? "generic-texttrack-cue" : "generic-ad-marker"
      };
    }
  };

  // src/platforms/hulu/index.ts
  var PLAYER_CONTAINERS2 = [
    "#dash-player-container",
    ".PlayerContainer",
    '[data-testid="player-container"]',
    ".DashPlayer",
    '[class*="PlayerContainer" i]'
  ];
  var AD_INDICATOR_SELECTORS3 = [
    ".AdUnitView",
    ".AdUnitView__countdown",
    ".AdUnitView__ad-badge",
    ".AdChoiceBadge",
    ".ControlsContainer--ad",
    '[data-testid="ad-countdown"]',
    '[data-testid="ad-badge"]',
    '[data-automationid*="ad" i]',
    '[class*="AdCountdown" i]',
    '[class*="AdUnit" i]',
    '[aria-label*="Advertisement" i]'
  ];
  var SKIP_BUTTON_SELECTORS3 = [
    '[data-testid="skip-ad-button"]',
    ".AdUnitView__skip-button",
    'button[class*="SkipAd" i]',
    'button[aria-label*="Skip Ad" i]'
  ];
  var LIVE_SELECTORS3 = [
    '[data-testid="live-badge"]',
    ".LiveBadge",
    ".ControlsContainer--live",
    '[aria-label="LIVE"]'
  ];
  var HuluAdapter = class extends BaseStreamingAdapter {
    constructor() {
      super("hulu", PLAYER_CONTAINERS2, true, true);
    }
    detectAdState(video, container) {
      const activeVideo = video || this.lastVideo;
      const rawContainer = container || this.lastContainer;
      if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
        return createIdleAdState();
      }
      const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
      const isLiveStream = detectStandardLiveStream(activeContainer, LIVE_SELECTORS3, activeVideo, {
        pierceShadow: true,
        vodRouteRegex: /\/(watch|movie|series|episode)\b/i,
        liveRouteRegex: /\/live\b/i
      });
      const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS3, true);
      const indicatorVisible = Boolean(indicatorEl);
      const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : "";
      const indicatorHasDetails = indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);
      const hudMatch = !indicatorHasDetails ? scanPlayerHud(activeContainer, {
        pierceShadow: true,
        extraPillRegex: /^ad\s*choices$/i,
        reasonPrefix: "hulu"
      }) || scanOuterStageHud(activeContainer, {
        pierceShadow: true,
        extraPillRegex: /^ad\s*choices$/i,
        reasonPrefix: "hulu"
      }) : null;
      const cueInfo = inspectTextTracksForAdCue(activeVideo);
      const dualVideoAd = !indicatorVisible && !hudMatch?.matched ? detectDualVideoAdSwap(activeVideo, isLiveStream, 300) : false;
      const hasAdUi = indicatorVisible || Boolean(hudMatch?.matched) || dualVideoAd;
      let skipBtn = null;
      const candidates = queryAll(activeContainer, SKIP_BUTTON_SELECTORS3, true);
      for (let i = 0; i < candidates.length; i++) {
        if (isSafeAdSkipButton(candidates[i], hasAdUi)) {
          skipBtn = candidates[i];
          break;
        }
      }
      if (!skipBtn && hasAdUi) {
        const found = findButtonByText(
          activeContainer,
          [/^skip\s*ads?$/i, /^skip\s*promo$/i, /\bskip\s+(?:this\s+)?ad\b/i, /^skip$/i],
          void 0,
          true
        );
        if (found && isSafeAdSkipButton(found, true)) {
          skipBtn = found;
        }
      }
      const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
      if (!isAd) return createIdleAdState({ isLiveStream });
      const effectiveText = indicatorText || hudMatch?.text || "";
      const countdownSeconds = hudMatch?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
      const parsedPod = parseAdPodInfo(effectiveText);
      const podIndex = hudMatch?.podIndex ?? parsedPod.adPodIndex;
      const podTotal = hudMatch?.podTotal ?? parsedPod.adPodTotal;
      return {
        isAd: true,
        adType: isLiveStream ? AD_TYPES.LIVE_BREAK : skipBtn ? AD_TYPES.SKIPPABLE : AD_TYPES.NON_SKIPPABLE,
        skippable: Boolean(skipBtn),
        skipAvailable: Boolean(skipBtn),
        skipControl: skipBtn,
        countdownSeconds,
        durationSeconds: null,
        adPodIndex: podIndex,
        adPodTotal: podTotal,
        isLiveStream,
        adMarkerId: podIndex ? `hulu-pod-${podIndex}-${podTotal ?? 0}` : cueInfo.hasAdCue ? cueInfo.cueText.slice(0, 32) : hudMatch?.matched ? `hulu-hud-${hudMatch.reason}` : null,
        deliveryMechanism: cueInfo.hasAdCue && !hasAdUi && !skipBtn ? "text-track" : "ssai",
        supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
        unsupportedReason: !skipBtn ? isLiveStream ? "Hulu live break has no skip button; mute fallback active (1.0x preserved)" : "Hulu commercial pod has no skip control; accelerating when permitted & muting" : null,
        reason: skipBtn ? "hulu-skip-btn" : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? "hulu-texttrack-cue" : "hulu-ad-unit"
      };
    }
  };

  // src/platforms/jiohotstar/index.ts
  var PLAYER_CONTAINERS3 = [
    '[data-testid="player-container"]',
    "#video-player",
    ".player-container",
    '[class*="PlayerContainer"]',
    '[class*="playerWrapper"]'
  ];
  var AD_INDICATOR_SELECTORS4 = [
    '[data-testid="ad-badge"]',
    '[data-testid="ad-timer"]',
    '[data-testid="ad-countdown"]',
    '[data-testid*="ad-info"]',
    '[data-testid*="ad-banner"]',
    '[data-testid*="ad-pod"]',
    ".ad-badge",
    ".ad-timer",
    ".ad-countdown",
    ".ima-ad-container",
    ".vjs-ad-playing",
    '[class*="AdTimer"]',
    '[class*="AdBadge"]',
    '[class*="ad-indicator"]',
    '[class*="adOverlay"]',
    '[aria-label*="Advertisement" i]'
  ];
  var SKIP_BUTTON_SELECTORS4 = [
    '[data-testid="skip-ad-button"]',
    '[data-testid="ad-skip-button"]',
    ".videoAdUiSkipButton",
    'button[class*="skip-ad" i]',
    'button[class*="SkipAd"]',
    'button[aria-label*="Skip Ad" i]'
  ];
  var LIVE_SELECTORS4 = [
    '[data-testid="live-badge"]',
    '[data-testid="live-indicator"]',
    ".live-badge",
    ".live-indicator",
    '[class*="LiveBadge"]',
    '[aria-label="LIVE"]'
  ];
  var JioHotstarAdapter = class extends BaseStreamingAdapter {
    constructor() {
      super("jiohotstar", PLAYER_CONTAINERS3, true, true);
    }
    detectAdState(video, container) {
      const activeVideo = video || this.lastVideo;
      const rawContainer = container || this.lastContainer;
      if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
        return createIdleAdState();
      }
      const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
      const isLiveStream = detectStandardLiveStream(activeContainer, LIVE_SELECTORS4, activeVideo, {
        pierceShadow: true,
        vodRouteRegex: /\/(movies|shows|episode|series|trailer)\b/i,
        liveRouteRegex: /\/(live|sports|cricket)\b/i
      });
      const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS4, true);
      const indicatorVisible = Boolean(indicatorEl);
      const indicatorText = indicatorEl ? getTextContent(indicatorEl) : "";
      const hudOpts = {
        pierceShadow: true,
        allowStandalonePill: true,
        allowStandalonePod: true,
        maxPillWidth: 110,
        reasonPrefix: "jiohotstar"
      };
      const effectiveHud = !indicatorVisible ? scanPlayerHud(activeContainer, hudOpts) || scanOuterStageHud(activeContainer, hudOpts) : null;
      const cueInfo = inspectTextTracksForAdCue(activeVideo);
      const dualVideoAd = !indicatorVisible && !effectiveHud?.matched ? detectDualVideoAdSwap(activeVideo, isLiveStream, 300) : false;
      let skipBtn = null;
      const hasAdUi = indicatorVisible || Boolean(effectiveHud?.matched) || dualVideoAd;
      const candidates = queryAll(activeContainer, SKIP_BUTTON_SELECTORS4, true);
      for (let i = 0; i < candidates.length; i++) {
        if (isSafeAdSkipButton(candidates[i], hasAdUi)) {
          skipBtn = candidates[i];
          break;
        }
      }
      if (!skipBtn && hasAdUi) {
        const found = findButtonByText(activeContainer, [/^skip\s*ads?$/i, /\bskip\s+ad\b/i], void 0, true);
        if (found && isSafeAdSkipButton(found, true)) {
          skipBtn = found;
        }
      }
      const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
      if (!isAd) {
        return createIdleAdState({ isLiveStream });
      }
      const effectiveText = indicatorText || effectiveHud?.text || "";
      const countdownSeconds = effectiveHud?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
      const parsedPod = parseAdPodInfo(effectiveText);
      const podIndex = effectiveHud?.podIndex ?? parsedPod.adPodIndex;
      const podTotal = effectiveHud?.podTotal ?? parsedPod.adPodTotal;
      const skippable = Boolean(skipBtn) || /\bskip\s+(?:ad\s+)?in\s+\d+/i.test(effectiveText);
      let deliveryMechanism = "client-dom";
      if (activeContainer.querySelector(".ima-ad-container, .videoAdUiSkipButton")) {
        deliveryMechanism = "ima";
      } else if (cueInfo.hasAdCue && !hasAdUi && !skipBtn) {
        deliveryMechanism = "text-track";
      } else if (isLiveStream || !skippable && !skipBtn) {
        deliveryMechanism = "ssai";
      }
      const unsupportedReason = !skippable && !skipBtn && deliveryMechanism === "ssai" ? isLiveStream ? "JioHotstar live SSAI break has no skip control; mute fallback active (1.0x preserved)" : "JioHotstar VOD break has no skip control; accelerating (up to 16x) and muting" : null;
      return {
        isAd: true,
        adType: isLiveStream ? AD_TYPES.LIVE_BREAK : skippable ? AD_TYPES.SKIPPABLE : deliveryMechanism === "ssai" ? AD_TYPES.SSAI : AD_TYPES.NON_SKIPPABLE,
        skippable,
        skipAvailable: Boolean(skipBtn),
        skipControl: skipBtn,
        countdownSeconds,
        durationSeconds: null,
        adPodIndex: podIndex,
        adPodTotal: podTotal,
        isLiveStream,
        adMarkerId: podIndex ? `jiohotstar-pod-${podIndex}-${podTotal ?? 0}` : cueInfo.hasAdCue ? cueInfo.cueText.slice(0, 32) : effectiveHud?.matched ? `jiohotstar-hud-${effectiveHud.reason}` : null,
        deliveryMechanism,
        supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
        unsupportedReason,
        reason: skipBtn ? "jiohotstar-skip-btn" : effectiveHud?.matched ? effectiveHud.reason : cueInfo.hasAdCue ? "jiohotstar-texttrack-cue" : isLiveStream ? "jiohotstar-live-ad" : "jiohotstar-ad-marker"
      };
    }
  };

  // src/platforms/netflix/index.ts
  var PLAYER_CONTAINERS4 = [
    ".watch-video--player-view",
    ".watch-video",
    '[data-uia="video-canvas"]',
    ".NFPlayer",
    '[data-uia="player"]'
  ];
  var AD_INDICATOR_SELECTORS5 = [
    '[data-uia="ads-info-container"]',
    '[data-uia="ad-badge"]',
    '[data-uia="ad-countdown"]',
    '[data-uia="ads-timer"]',
    '[data-uia="ad-break-indicator"]',
    '[data-uia*="ads-info" i]',
    '[data-uia*="ad-countdown" i]',
    ".watch-video--ads-playing",
    ".ads-info-text",
    '[aria-label*="Advertisement" i]'
  ];
  var SKIP_AD_SELECTORS = [
    '[data-uia="ad-skip-button"]',
    '[data-uia="skip-ad-button"]',
    'button[aria-label*="Skip Ad" i]'
  ];
  var NetflixAdapter = class extends BaseStreamingAdapter {
    constructor() {
      super("netflix", PLAYER_CONTAINERS4, false, true);
    }
    detectAdState(video, container) {
      const activeVideo = video || this.lastVideo;
      const rawContainer = container || this.lastContainer;
      if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
        return createIdleAdState();
      }
      const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
      const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS5);
      const indicatorVisible = Boolean(indicatorEl);
      const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : "";
      const indicatorHasDetails = indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);
      const hudMatch = !indicatorHasDetails ? scanPlayerHud(activeContainer, { reasonPrefix: "netflix" }) || scanOuterStageHud(activeContainer, { reasonPrefix: "netflix" }) : null;
      const cueInfo = inspectTextTracksForAdCue(activeVideo);
      const hasAdUi = indicatorVisible || Boolean(hudMatch?.matched);
      let skipBtn = null;
      const candidates = queryAll(activeContainer, SKIP_AD_SELECTORS);
      for (let i = 0; i < candidates.length; i++) {
        if (isSafeAdSkipButton(candidates[i], true)) {
          skipBtn = candidates[i];
          break;
        }
      }
      if (!skipBtn && hasAdUi) {
        const found = findButtonByText(
          activeContainer,
          [/^skip\s*ads?$/i, /\bskip\s+(?:this\s+)?ad\b/i, /^skip$/i],
          void 0,
          false
        );
        if (found && isSafeAdSkipButton(found, true)) {
          skipBtn = found;
        }
      }
      const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
      if (!isAd) {
        return createIdleAdState();
      }
      const effectiveText = indicatorText || hudMatch?.text || "";
      const countdownSeconds = hudMatch?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
      const parsedPod = parseAdPodInfo(effectiveText);
      const podIndex = hudMatch?.podIndex ?? parsedPod.adPodIndex;
      const podTotal = hudMatch?.podTotal ?? parsedPod.adPodTotal;
      return {
        isAd: true,
        adType: skipBtn ? AD_TYPES.SKIPPABLE : AD_TYPES.NON_SKIPPABLE,
        skippable: Boolean(skipBtn),
        skipAvailable: Boolean(skipBtn),
        skipControl: skipBtn,
        countdownSeconds,
        durationSeconds: null,
        adPodIndex: podIndex,
        adPodTotal: podTotal,
        isLiveStream: false,
        adMarkerId: podIndex ? `netflix-pod-${podIndex}-${podTotal ?? 0}` : cueInfo.hasAdCue ? cueInfo.cueText.slice(0, 32) : hudMatch?.matched ? `netflix-hud-${hudMatch.reason}` : null,
        deliveryMechanism: cueInfo.hasAdCue && !hasAdUi && !skipBtn ? "text-track" : "ssai",
        supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
        unsupportedReason: !skipBtn ? "Netflix DRM ad break has no skip button; mute fallback only" : null,
        reason: skipBtn ? "netflix-skip-ad" : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? "netflix-texttrack-cue" : "netflix-ad-badge"
      };
    }
  };

  // src/platforms/prime-video/index.ts
  var PLAYER_CONTAINERS5 = [
    ".webPlayerSDKContainer",
    "#dv-web-player",
    ".dv-player-fullscreen",
    '[class*="dv-web-player"]',
    '[class*="atvwebplayersdk"]',
    '[data-testid="web-player-container"]',
    ".atvwebplayersdk-overlays-container"
  ];
  var AD_INDICATOR_SELECTORS6 = [
    ".atvwebplayersdk-adtimeindicator-text",
    ".atvwebplayersdk-ad-timer",
    ".atvwebplayersdk-ad-timer-remaining-time",
    ".atvwebplayersdk-timer-text",
    ".atvwebplayersdk-adbadge-text",
    '[data-testid="ad-badge"]',
    '[data-testid="ad-timer"]',
    '[data-testid*="ad-countdown"]',
    '[class*="adTimeIndicator" i]',
    '[class*="ad-time-indicator" i]',
    '[class*="adBadge" i]',
    '[class*="adTimer" i]',
    '[class*="ad-timer" i]',
    '[aria-label*="Advertisement" i]'
  ];
  var SKIP_AD_SELECTORS2 = [
    ".atvwebplayersdk-skipelement-button",
    '[class*="skipelement-button" i]',
    ".adSkipButton.skippable",
    ".adSkipButton",
    '[class*="adSkipButton" i]',
    '[class*="adSkip" i]',
    '[data-testid="skip-ad-button"]',
    'button[class*="skipAd" i]',
    'button[class*="ad-skip" i]',
    'button[aria-label*="Skip Ad" i]'
  ];
  var LIVE_SELECTORS5 = [
    '[data-testid="live-badge"]',
    ".atvwebplayersdk-live-badge",
    '[class*="liveBadge" i]',
    '[aria-label="LIVE"]'
  ];
  var AD_TEXT_PATTERN = /\b(ad|ads|advertisement|commercial|sponsored|promo|ad\s+free|go\s+ad[\s-]*free)\b/i;
  var PRIME_PILL_REGEX = /^(?:go\s+ad[\s-]*free|watch\s+ad[\s-]*free)$/i;
  var PRIME_CTA_REGEX = /^(?:go\s+ad[\s-]*free|watch\s+ad[\s-]*free|subscribe)$/i;
  var PrimeVideoAdapter = class extends BaseStreamingAdapter {
    constructor() {
      super("primevideo", PLAYER_CONTAINERS5, true, true);
    }
    detectAdState(video, container) {
      const activeVideo = video || this.lastVideo;
      const rawContainer = container || this.lastContainer;
      if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
        return createIdleAdState();
      }
      const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
      const isLiveStream = detectStandardLiveStream(activeContainer, LIVE_SELECTORS5, activeVideo, {
        pierceShadow: true,
        liveRouteRegex: /\/live\b/i
      });
      const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS6, true);
      const indicatorVisible = Boolean(indicatorEl);
      const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : "";
      const hasExplicitIndicatorAd = indicatorVisible && (AD_TEXT_PATTERN.test(indicatorText) || parseCountdownSeconds(indicatorText) !== null);
      const hudOpts = {
        pierceShadow: true,
        extraPillRegex: PRIME_PILL_REGEX,
        extraCtaRegex: PRIME_CTA_REGEX,
        allowStandalonePill: true,
        reasonPrefix: "prime"
      };
      const effectiveHud = !hasExplicitIndicatorAd ? scanPlayerHud(activeContainer, hudOpts) || scanOuterStageHud(activeContainer, hudOpts) : null;
      const cueInfo = inspectTextTracksForAdCue(activeVideo);
      const dualVideoAd = !hasExplicitIndicatorAd && !effectiveHud?.matched ? detectDualVideoAdSwap(activeVideo, isLiveStream, 300) : false;
      const hasAdUi = hasExplicitIndicatorAd || Boolean(effectiveHud?.matched) || dualVideoAd;
      let skipBtn = null;
      const candidates = queryAll(activeContainer, SKIP_AD_SELECTORS2, true);
      for (let i = 0; i < candidates.length; i++) {
        if (isSafeAdSkipButton(candidates[i], hasAdUi)) {
          skipBtn = candidates[i];
          break;
        }
      }
      if (!skipBtn && hasAdUi) {
        const found = findButtonByText(
          activeContainer,
          [/^skip\s*ads?$/i, /^skip\s*promo$/i, /\bskip\s+(?:this\s+)?ad\b/i, /^skip$/i],
          void 0,
          true
        );
        if (found && isSafeAdSkipButton(found, true)) {
          skipBtn = found;
        }
      }
      const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
      if (!isAd) {
        return createIdleAdState({ isLiveStream });
      }
      const effectiveText = hasExplicitIndicatorAd ? indicatorText : effectiveHud?.text || "";
      const countdownSeconds = effectiveHud?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
      const parsedPod = parseAdPodInfo(effectiveText);
      const podIndex = effectiveHud?.podIndex ?? parsedPod.adPodIndex;
      const podTotal = effectiveHud?.podTotal ?? parsedPod.adPodTotal;
      return {
        isAd: true,
        adType: isLiveStream ? AD_TYPES.LIVE_BREAK : skipBtn ? AD_TYPES.SKIPPABLE : AD_TYPES.NON_SKIPPABLE,
        skippable: Boolean(skipBtn),
        skipAvailable: Boolean(skipBtn),
        skipControl: skipBtn,
        countdownSeconds,
        durationSeconds: null,
        adPodIndex: podIndex,
        adPodTotal: podTotal,
        isLiveStream,
        adMarkerId: podIndex ? `prime-pod-${podIndex}-${podTotal ?? 0}` : effectiveHud?.matched ? `prime-hud-${effectiveHud.reason}` : null,
        deliveryMechanism: cueInfo.hasAdCue && !hasAdUi && !skipBtn ? "text-track" : "client-dom",
        supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
        unsupportedReason: !skipBtn ? "Prime Video break has no skip button; accelerating when allowed & muting" : null,
        reason: skipBtn ? "prime-skip-ad" : effectiveHud?.matched ? effectiveHud.reason : "prime-ad-indicator"
      };
    }
  };

  // src/platforms/sony-liv/index.ts
  var PLAYER_CONTAINERS6 = [
    ".video-player-container",
    "#player-container",
    ".shaka-video-container",
    '[data-testid="player-container"]',
    '[class*="PlayerWrapper" i]'
  ];
  var AD_INDICATOR_SELECTORS7 = [
    ".ima-ad-container",
    ".vjs-ad-playing",
    ".ad-countdown",
    ".ad-badge",
    ".ad-timer",
    '[class*="adTimer" i]',
    '[class*="adBadge" i]',
    '[class*="ad-info" i]',
    '[class*="adOverlay" i]',
    '[data-testid="ad-badge"]',
    '[data-testid="ad-timer"]',
    '[data-testid*="ad-countdown" i]',
    '[aria-label*="Advertisement" i]'
  ];
  var SKIP_BUTTON_SELECTORS5 = [
    ".videoAdUiSkipButton",
    '[data-testid="skip-ad-button"]',
    '[data-testid="ad-skip-button"]',
    'button[class*="skipAd" i]',
    'button[class*="skip-ad" i]',
    'button[aria-label*="Skip Ad" i]'
  ];
  var LIVE_SELECTORS6 = [
    ".live-badge",
    '[class*="liveTag" i]',
    '[class*="LiveBadge" i]',
    '[data-testid="live-badge"]',
    '[aria-label="LIVE"]'
  ];
  var SonyLivAdapter = class extends BaseStreamingAdapter {
    constructor() {
      super("sonyliv", PLAYER_CONTAINERS6, true, true);
    }
    detectAdState(video, container) {
      const activeVideo = video || this.lastVideo;
      const rawContainer = container || this.lastContainer;
      if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
        return createIdleAdState();
      }
      const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
      const isLiveStream = detectStandardLiveStream(activeContainer, LIVE_SELECTORS6, activeVideo, {
        pierceShadow: true,
        vodRouteRegex: /\/(movies|shows|episode|series|originals|trailer)\b/i,
        liveRouteRegex: /\/(live|sports|cricket|match|channels?)\b/i
      });
      const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS7, true);
      const indicatorVisible = Boolean(indicatorEl);
      const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : "";
      const indicatorHasDetails = indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);
      const hudMatch = !indicatorHasDetails ? scanPlayerHud(activeContainer, { pierceShadow: true, reasonPrefix: "sonyliv" }) || scanOuterStageHud(activeContainer, { pierceShadow: true, reasonPrefix: "sonyliv" }) : null;
      const cueInfo = inspectTextTracksForAdCue(activeVideo);
      const dualVideoAd = !indicatorVisible && !hudMatch?.matched ? detectDualVideoAdSwap(activeVideo, isLiveStream, 300) : false;
      const hasAdUi = indicatorVisible || Boolean(hudMatch?.matched) || dualVideoAd;
      let skipBtn = null;
      const candidates = queryAll(activeContainer, SKIP_BUTTON_SELECTORS5, true);
      for (let i = 0; i < candidates.length; i++) {
        if (isSafeAdSkipButton(candidates[i], hasAdUi)) {
          skipBtn = candidates[i];
          break;
        }
      }
      if (!skipBtn && hasAdUi) {
        const found = findButtonByText(
          activeContainer,
          [/^skip\s*ads?$/i, /^skip\s*promo$/i, /\bskip\s+(?:this\s+)?(?:ad|advertisement)\b/i, /^skip$/i],
          void 0,
          true
        );
        if (found && isSafeAdSkipButton(found, true)) {
          skipBtn = found;
        }
      }
      const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
      if (!isAd) return createIdleAdState({ isLiveStream });
      const effectiveText = indicatorText || hudMatch?.text || "";
      const countdownSeconds = hudMatch?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
      const parsedPod = parseAdPodInfo(effectiveText);
      const podIndex = hudMatch?.podIndex ?? parsedPod.adPodIndex;
      const podTotal = hudMatch?.podTotal ?? parsedPod.adPodTotal;
      const skippable = Boolean(skipBtn) || /\bskip\s+(?:ad\s+)?in\s+\d+/i.test(effectiveText);
      let deliveryMechanism = "client-dom";
      if (activeContainer.querySelector(".ima-ad-container, .videoAdUiSkipButton")) {
        deliveryMechanism = "ima";
      } else if (cueInfo.hasAdCue && !hasAdUi && !skipBtn) {
        deliveryMechanism = "text-track";
      } else if (isLiveStream || !skippable && !skipBtn) {
        deliveryMechanism = "ssai";
      }
      return {
        isAd: true,
        adType: isLiveStream ? AD_TYPES.LIVE_BREAK : skippable ? AD_TYPES.SKIPPABLE : AD_TYPES.NON_SKIPPABLE,
        skippable,
        skipAvailable: Boolean(skipBtn),
        skipControl: skipBtn,
        countdownSeconds,
        durationSeconds: null,
        adPodIndex: podIndex,
        adPodTotal: podTotal,
        isLiveStream,
        adMarkerId: podIndex ? `sonyliv-pod-${podIndex}-${podTotal ?? 0}` : cueInfo.hasAdCue ? cueInfo.cueText.slice(0, 32) : hudMatch?.matched ? `sonyliv-hud-${hudMatch.reason}` : null,
        deliveryMechanism,
        supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
        unsupportedReason: !skippable && !skipBtn ? isLiveStream ? "Sony LIV live break has no skip button; mute fallback active (1.0x preserved)" : "Sony LIV VOD break has no skip button; accelerating when permitted & muting" : null,
        reason: skipBtn ? "sonyliv-skip-btn" : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? "sonyliv-texttrack-cue" : "sonyliv-ad-marker"
      };
    }
  };

  // src/platforms/youtube/index.ts
  var WATCH_PLAYER_SELECTORS = [
    "ytd-watch-flexy #movie_player",
    "ytd-watch-grid #movie_player",
    "#player #movie_player",
    "#movie_player",
    "ytd-player #movie_player"
  ];
  var SHORTS_PLAYER_SELECTORS = [
    "ytd-reel-video-renderer[is-active] #shorts-player",
    "#shorts-player"
  ];
  var INLINE_PREVIEW_BLACKLIST = [
    "#inline-preview-player",
    "ytd-video-preview",
    ".ytp-inline-preview-ui"
  ];
  var SKIP_BUTTON_SELECTORS6 = [
    ".ytp-skip-ad-button",
    'button[class*="ytp-skip-ad" i]',
    ".ytp-ad-skip-button-modern",
    ".ytp-ad-skip-button",
    '[class*="ytp-ad-skip-button"]',
    ".ytp-skip-ad button",
    ".ytp-ad-skip-button-container button",
    ".ytp-ad-skip-button-slot button",
    '.ytp-ad-skip-button-slot [role="button"]',
    "button.ytp-ad-skip-button-modern",
    'button[aria-label="Skip"]',
    'button[aria-label*="Skip ad" i]',
    '[id^="skip-button:"] button',
    '[id^="skip-button:"]',
    '.ytp-ad-player-overlay-layout button[class*="skip" i]',
    '.video-ads.ytp-ad-module button[class*="skip" i]',
    '.ytp-ad-player-overlay-layout [role="button"][aria-label*="skip" i]'
  ];
  var SKIP_PREVIEW_SELECTORS = [
    ".ytp-preview-ad",
    ".ytp-ad-preview-container",
    ".ytp-ad-preview-slot",
    ".ytp-ad-preview-text-modern",
    ".ytp-ad-preview-text"
  ];
  var AD_BADGE_SELECTORS = [
    ".ytp-ad-simple-ad-badge",
    ".ytp-ad-badge",
    ".ytp-ad-duration-remaining",
    ".ytp-ad-text",
    ".ytp-ad-visit-advertiser-button",
    '[id^="ad-text:"]',
    ".ytp-ad-player-overlay-layout",
    ".video-ads.ytp-ad-module .ytp-ad-player-overlay-instream-info"
  ];
  var OVERLAY_BANNER_CLOSE_SELECTORS = [
    ".ytp-ad-overlay-close-button",
    ".ytp-ad-overlay-close-container button"
  ];
  var LIVE_BADGE_SELECTORS = [
    ".ytp-live",
    ".ytp-live-badge[disabled]",
    ".ytp-chrome-controls .ytp-live-badge"
  ];
  var YouTubeAdapter = class extends BaseStreamingAdapter {
    seenContentStarted = false;
    contentEnded = false;
    constructor() {
      super("youtube", WATCH_PLAYER_SELECTORS, false);
    }
    initialize() {
      this.seenContentStarted = false;
      this.contentEnded = false;
    }
    onNavigate() {
      super.onNavigate();
      this.seenContentStarted = false;
      this.contentEnded = false;
    }
    discoverPlayer() {
      if (typeof document === "undefined") return null;
      const pathname = typeof window !== "undefined" && window.location ? window.location.pathname : "";
      const isShorts = /^\/shorts\//i.test(pathname);
      let container = null;
      if (isShorts) {
        container = this.findVisibleNonPreviewContainer(SHORTS_PLAYER_SELECTORS);
      }
      if (!container) {
        container = this.findVisibleNonPreviewContainer(WATCH_PLAYER_SELECTORS);
      }
      if (!container && !isShorts) {
        container = this.findVisibleNonPreviewContainer([".html5-video-player"]);
      }
      if (!container || !container.isConnected) {
        this.lastVideo = null;
        this.lastContainer = null;
        return null;
      }
      const video = findPrimaryVideo(container);
      if (!video || !video.isConnected) {
        this.lastVideo = null;
        this.lastContainer = null;
        return null;
      }
      this.lastVideo = video;
      this.lastContainer = container;
      return video;
    }
    findVisibleNonPreviewContainer(selectors) {
      const candidates = queryAll(document, selectors);
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (!el.isConnected || this.isInlinePreview(el)) continue;
        if (isElementVisible(el)) {
          return el;
        }
      }
      return null;
    }
    isInlinePreview(el) {
      if (!el) return false;
      if (el.id === "inline-preview-player") return true;
      if (typeof el.closest === "function") {
        for (const sel of INLINE_PREVIEW_BLACKLIST) {
          if (el.closest(sel)) return true;
        }
      }
      return false;
    }
    detectAdState(video, container) {
      const activeVideo = video || this.lastVideo;
      const activeContainer = container || this.lastContainer;
      if (!activeVideo || !activeContainer || !activeContainer.isConnected) {
        return createIdleAdState();
      }
      const isLiveStream = this.detectLiveStream(activeContainer);
      const bannerClose = queryFirstVisible(activeContainer, OVERLAY_BANNER_CLOSE_SELECTORS);
      if (bannerClose && isButtonActionable(bannerClose)) {
        safeClick(bannerClose, 2500);
      }
      const hasAdClass = Boolean(
        activeContainer.classList && (activeContainer.classList.contains("ad-showing") || activeContainer.classList.contains("ad-interrupting"))
      );
      const skipBtn = this.findSkipButton(activeContainer, hasAdClass);
      const previewEl = queryFirstVisible(activeContainer, SKIP_PREVIEW_SELECTORS);
      const previewVisible = Boolean(previewEl);
      const badgeEl = queryFirstVisible(activeContainer, AD_BADGE_SELECTORS);
      const badgeText = badgeEl ? getTextContent(badgeEl) : "";
      const badgeActive = Boolean(
        badgeText.length > 0 && (hasAdClass || /\b(ad|sponsored)\b/i.test(badgeText) || /\d+:\d{2}/.test(badgeText))
      );
      const adModule = activeContainer.querySelector(".video-ads.ytp-ad-module");
      const adModuleActive = Boolean(
        adModule && adModule.children.length > 0 && isElementVisible(adModule) && (hasAdClass || getTextContent(adModule).length > 0)
      );
      const isAd = hasAdClass || Boolean(skipBtn) || previewVisible || badgeActive || adModuleActive;
      if (!isAd) {
        if (activeVideo.ended) {
          this.contentEnded = true;
        } else if (activeVideo.currentTime > 1.5 && !activeVideo.paused) {
          this.seenContentStarted = true;
          this.contentEnded = false;
        }
        return createIdleAdState({ isLiveStream });
      }
      const previewText = previewEl ? getTextContent(previewEl) : "";
      const durationEl = queryFirstVisible(activeContainer, [".ytp-ad-duration-remaining"]);
      const durationText = durationEl ? getTextContent(durationEl) : "";
      const moduleText = adModuleActive ? getTextContent(adModule) : "";
      const combined = `${badgeText} ${previewText} ${durationText} ${moduleText}`.trim();
      const podInfo = parseAdPodInfo(combined);
      const countdownSeconds = parseCountdownSeconds(previewText) ?? parseCountdownSeconds(durationText) ?? parseCountdownSeconds(badgeText);
      const skippable = Boolean(skipBtn) || previewVisible;
      const skipAvailable = Boolean(skipBtn);
      let adType = AD_TYPES.NON_SKIPPABLE;
      if (isLiveStream) {
        adType = AD_TYPES.LIVE_BREAK;
      } else if (skippable) {
        adType = AD_TYPES.SKIPPABLE;
      } else if (Number.isFinite(activeVideo.duration) && activeVideo.duration > 0 && activeVideo.duration <= 7) {
        adType = AD_TYPES.BUMPER;
      } else if (this.contentEnded) {
        adType = AD_TYPES.POST_ROLL;
      } else if (!this.seenContentStarted) {
        adType = AD_TYPES.PRE_ROLL;
      } else {
        adType = AD_TYPES.MID_ROLL;
      }
      const durationSeconds = Number.isFinite(activeVideo.duration) && activeVideo.duration > 0 && activeVideo.duration < 600 ? activeVideo.duration : null;
      return {
        isAd: true,
        adType,
        skippable,
        skipAvailable,
        skipControl: skipBtn,
        countdownSeconds,
        durationSeconds,
        adPodIndex: podInfo.adPodIndex,
        adPodTotal: podInfo.adPodTotal,
        isLiveStream,
        adMarkerId: badgeText ? badgeText.slice(0, 48) : hasAdClass ? "yt-ad-showing" : null,
        deliveryMechanism: "client-dom",
        supported: true,
        reason: hasAdClass ? "yt-ad-showing" : skipBtn ? "yt-skip-btn" : "yt-ad-overlay"
      };
    }
    findSkipButton(container, hasAdClass) {
      const candidates = queryAll(container, SKIP_BUTTON_SELECTORS6);
      for (let i = 0; i < candidates.length; i++) {
        if (isSafeAdSkipButton(candidates[i], true)) {
          return candidates[i];
        }
      }
      const adModule = container.querySelector(".video-ads.ytp-ad-module");
      if (adModule) {
        const btn = findButtonByText(adModule, [/^skip(?:\s*ads?)?$/i, /\bskip\s+ads?\b/i]);
        if (btn && isSafeAdSkipButton(btn, true)) {
          return btn;
        }
      }
      if (hasAdClass) {
        const btn = findButtonByText(container, [/^skip(?:\s*ads?)?$/i, /\bskip\s+ads?\b/i]);
        if (btn && isSafeAdSkipButton(btn, true)) {
          return btn;
        }
      }
      return null;
    }
    detectLiveStream(container) {
      if (container.classList?.contains("ytp-live")) return true;
      return Boolean(queryFirstVisible(container, LIVE_BADGE_SELECTORS));
    }
    getObserverConfig() {
      return {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style", "hidden", "disabled", "aria-hidden"]
      };
    }
  };

  // src/platforms/zee5/index.ts
  var PLAYER_CONTAINERS7 = [
    "#playerContainer",
    ".playerWrapper",
    ".shaka-video-container",
    '[data-testid="player-container"]',
    '[class*="playerContainer" i]'
  ];
  var AD_INDICATOR_SELECTORS8 = [
    ".ima-ad-container",
    ".videoAdUi",
    ".ad-badge",
    ".ad-countdown",
    '[class*="adTimer" i]',
    '[class*="adBadge" i]',
    '[class*="ad-info" i]',
    '[class*="adOverlay" i]',
    '[data-testid="ad-badge"]',
    '[data-testid="ad-countdown"]',
    '[data-testid*="ad-timer" i]',
    '[aria-label*="Advertisement" i]'
  ];
  var SKIP_BUTTON_SELECTORS7 = [
    ".videoAdUiSkipButton",
    '[data-testid="skip-ad-button"]',
    '[data-testid="ad-skip-button"]',
    'button[class*="skipAd" i]',
    'button[class*="skip-ad" i]',
    'button[aria-label*="Skip Ad" i]'
  ];
  var LIVE_SELECTORS7 = [
    ".liveTag",
    ".live-badge",
    '[class*="liveIndicator" i]',
    '[data-testid="live-badge"]',
    '[aria-label="LIVE"]'
  ];
  var Zee5Adapter = class extends BaseStreamingAdapter {
    constructor() {
      super("zee5", PLAYER_CONTAINERS7, true, true);
    }
    detectAdState(video, container) {
      const activeVideo = video || this.lastVideo;
      const rawContainer = container || this.lastContainer;
      if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
        return createIdleAdState();
      }
      const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
      const isLiveStream = detectStandardLiveStream(activeContainer, LIVE_SELECTORS7, activeVideo, {
        pierceShadow: true,
        vodRouteRegex: /\/(movies|tv-shows|web-series|originals|episode|trailer)\b/i,
        liveRouteRegex: /\/(live|live-tv|news|channels?)\b/i
      });
      const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS8, true);
      const indicatorVisible = Boolean(indicatorEl);
      const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : "";
      const indicatorHasDetails = indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);
      const hudMatch = !indicatorHasDetails ? scanPlayerHud(activeContainer, { pierceShadow: true, reasonPrefix: "zee5" }) || scanOuterStageHud(activeContainer, { pierceShadow: true, reasonPrefix: "zee5" }) : null;
      const cueInfo = inspectTextTracksForAdCue(activeVideo);
      const dualVideoAd = !indicatorVisible && !hudMatch?.matched ? detectDualVideoAdSwap(activeVideo, isLiveStream, 300) : false;
      const hasAdUi = indicatorVisible || Boolean(hudMatch?.matched) || dualVideoAd;
      let skipBtn = null;
      const candidates = queryAll(activeContainer, SKIP_BUTTON_SELECTORS7, true);
      for (let i = 0; i < candidates.length; i++) {
        if (isSafeAdSkipButton(candidates[i], hasAdUi)) {
          skipBtn = candidates[i];
          break;
        }
      }
      if (!skipBtn && hasAdUi) {
        const found = findButtonByText(
          activeContainer,
          [/^skip\s*ads?$/i, /^skip\s*promo$/i, /\bskip\s+(?:this\s+)?(?:ad|advertisement)\b/i, /^skip$/i],
          void 0,
          true
        );
        if (found && isSafeAdSkipButton(found, true)) {
          skipBtn = found;
        }
      }
      const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
      if (!isAd) return createIdleAdState({ isLiveStream });
      const effectiveText = indicatorText || hudMatch?.text || "";
      const countdownSeconds = hudMatch?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
      const parsedPod = parseAdPodInfo(effectiveText);
      const podIndex = hudMatch?.podIndex ?? parsedPod.adPodIndex;
      const podTotal = hudMatch?.podTotal ?? parsedPod.adPodTotal;
      const skippable = Boolean(skipBtn) || /\bskip\s+(?:ad\s+)?in\s+\d+/i.test(effectiveText);
      let deliveryMechanism = "client-dom";
      if (activeContainer.querySelector(".ima-ad-container, .videoAdUiSkipButton")) {
        deliveryMechanism = "ima";
      } else if (cueInfo.hasAdCue && !hasAdUi && !skipBtn) {
        deliveryMechanism = "text-track";
      } else if (isLiveStream || !skippable && !skipBtn) {
        deliveryMechanism = "ssai";
      }
      return {
        isAd: true,
        adType: isLiveStream ? AD_TYPES.LIVE_BREAK : skippable ? AD_TYPES.SKIPPABLE : AD_TYPES.NON_SKIPPABLE,
        skippable,
        skipAvailable: Boolean(skipBtn),
        skipControl: skipBtn,
        countdownSeconds,
        durationSeconds: null,
        adPodIndex: podIndex,
        adPodTotal: podTotal,
        isLiveStream,
        adMarkerId: podIndex ? `zee5-pod-${podIndex}-${podTotal ?? 0}` : cueInfo.hasAdCue ? cueInfo.cueText.slice(0, 32) : hudMatch?.matched ? `zee5-hud-${hudMatch.reason}` : null,
        deliveryMechanism,
        supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
        unsupportedReason: !skippable && !skipBtn ? isLiveStream ? "ZEE5 live break has no skip button; mute fallback active (1.0x preserved)" : "ZEE5 VOD break has no skip button; accelerating when permitted & muting" : null,
        reason: skipBtn ? "zee5-skip-btn" : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? "zee5-texttrack-cue" : "zee5-ad-marker"
      };
    }
  };

  // src/platforms/register-platforms.ts
  function registerAllPlatforms(registry) {
    registry.register({
      id: "youtube",
      name: "YouTube",
      priority: 100,
      matches: (loc) => /(^|\.)youtube\.com$/.test(loc.hostname),
      create: () => new YouTubeAdapter()
    });
    registry.register({
      id: "jiohotstar",
      name: "JioHotstar",
      priority: 95,
      matches: (loc) => /(^|\.)(hotstar|jiohotstar|jiocinema)\.com$/.test(loc.hostname),
      create: () => new JioHotstarAdapter()
    });
    registry.register({
      id: "primevideo",
      name: "Amazon Prime Video",
      priority: 95,
      matches: (loc) => {
        if (/(^|\.)primevideo\.com$/.test(loc.hostname)) return true;
        if (/(^|\.)amazon\.(com|in|co\.uk|de|ca|co\.jp)$/.test(loc.hostname)) {
          return /^\/(?:-\/[^/]+\/)?(?:gp\/video|Amazon-Video)/i.test(loc.pathname);
        }
        return false;
      },
      create: () => new PrimeVideoAdapter()
    });
    registry.register({
      id: "netflix",
      name: "Netflix",
      priority: 95,
      matches: (loc) => /(^|\.)netflix\.com$/.test(loc.hostname),
      create: () => new NetflixAdapter()
    });
    registry.register({
      id: "sonyliv",
      name: "Sony LIV",
      priority: 90,
      matches: (loc) => /(^|\.)sonyliv\.com$/.test(loc.hostname),
      create: () => new SonyLivAdapter()
    });
    registry.register({
      id: "zee5",
      name: "ZEE5",
      priority: 90,
      matches: (loc) => /(^|\.)zee5\.com$/.test(loc.hostname),
      create: () => new Zee5Adapter()
    });
    registry.register({
      id: "hulu",
      name: "Hulu",
      priority: 90,
      matches: (loc) => /(^|\.)hulu\.com$/.test(loc.hostname),
      create: () => new HuluAdapter()
    });
    registry.register({
      id: "disneyplus",
      name: "Disney+",
      priority: 90,
      matches: (loc) => /(^|\.)disneyplus\.com$/.test(loc.hostname),
      create: () => new DisneyPlusAdapter()
    });
    registry.register({
      id: "generic",
      name: "Generic Video Player",
      priority: 1,
      matches: () => true,
      create: () => new GenericAdapter()
    });
    return registry;
  }

  // src/content/navigation-observer.ts
  var NavigationObserver = class {
    constructor(onNavigate) {
      this.onNavigate = onNavigate;
      this.lastHref = typeof window !== "undefined" && window.location ? window.location.href : "";
      this.checkUrlChange = debounce((source) => {
        if (!this.active || typeof window === "undefined" || !window.location) return;
        const current = window.location.href;
        if (current !== this.lastHref) {
          const from = this.lastHref;
          this.lastHref = current;
          try {
            this.onNavigate({ from, to: current, source });
          } catch {
          }
        }
      }, 120);
    }
    lastHref;
    active = false;
    cleanups = [];
    timers = createTimerRegistry();
    checkUrlChange;
    start() {
      if (this.active || typeof window === "undefined") return;
      this.active = true;
      this.lastHref = window.location ? window.location.href : "";
      const bind = (eventName) => {
        const fn = () => this.checkUrlChange(eventName);
        window.addEventListener(eventName, fn, { passive: true });
        this.cleanups.push(() => window.removeEventListener(eventName, fn));
      };
      bind("popstate");
      bind("hashchange");
      bind("yt-navigate-finish");
      bind("yt-page-data-updated");
      const winWithNav = window;
      if (winWithNav.navigation && typeof winWithNav.navigation.addEventListener === "function") {
        const navFn = () => this.checkUrlChange("navigation-api");
        winWithNav.navigation.addEventListener("navigatesuccess", navFn);
        this.cleanups.push(() => {
          try {
            winWithNav.navigation?.removeEventListener("navigatesuccess", navFn);
          } catch {
          }
        });
      }
      this.timers.setInterval(() => {
        if (typeof document !== "undefined" && document.hidden) return;
        if (window.location && window.location.href !== this.lastHref) {
          this.checkUrlChange("href-poll");
        }
      }, 800);
    }
    stop() {
      this.active = false;
      this.checkUrlChange.cancel();
      this.timers.clearAll();
      for (const fn of this.cleanups) fn();
      this.cleanups.length = 0;
    }
  };

  // src/content/player-discovery.ts
  var PlayerDiscovery = class {
    detectFn;
    onPlayerFound;
    throttledScan;
    timers = createTimerRegistry();
    observer = null;
    armed = false;
    constructor(options) {
      this.detectFn = options.detectFn;
      this.onPlayerFound = options.onPlayerFound;
      this.throttledScan = throttle(() => {
        if (!this.armed) return;
        const found = this.safeDetect();
        if (found) {
          this.disarm();
          try {
            this.onPlayerFound(found);
          } catch {
          }
        }
      }, 240);
    }
    safeDetect() {
      try {
        return this.detectFn();
      } catch {
        return null;
      }
    }
    arm() {
      if (this.armed) return;
      const immediate = this.safeDetect();
      if (immediate) {
        try {
          this.onPlayerFound(immediate);
        } catch {
        }
        return;
      }
      this.armed = true;
      if (typeof MutationObserver !== "function" || typeof document === "undefined") {
        return;
      }
      const attachObserver = () => {
        if (!this.armed || !document.documentElement) return;
        const target = document.body || document.documentElement;
        this.observer = new MutationObserver((mutations) => {
          if (document.hidden) return;
          for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            if (m.addedNodes && m.addedNodes.length > 0 || m.type === "attributes") {
              this.throttledScan();
              return;
            }
          }
        });
        try {
          this.observer.observe(target, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["hidden", "style", "class"]
          });
        } catch {
          this.disarm();
        }
      };
      if (document.body || document.documentElement) {
        attachObserver();
      } else {
        const waitBody = this.timers.setInterval(() => {
          if (!this.armed) {
            this.timers.clearInterval(waitBody);
            return;
          }
          if (document.body || document.documentElement) {
            this.timers.clearInterval(waitBody);
            const foundNow = this.safeDetect();
            if (foundNow) {
              this.disarm();
              this.onPlayerFound(foundNow);
            } else {
              attachObserver();
            }
          }
        }, 50);
      }
    }
    disarm() {
      this.armed = false;
      this.throttledScan.cancel();
      this.timers.clearAll();
      if (this.observer) {
        try {
          this.observer.disconnect();
        } catch {
        }
        this.observer = null;
      }
    }
    isArmed() {
      return this.armed;
    }
  };

  // src/content/content-entry.ts
  registerAllPlatforms(defaultPlatformRegistry);
  function sendRuntimeMessage(payload) {
    if (typeof chrome === "undefined" || !chrome?.runtime?.id || typeof chrome.runtime.sendMessage !== "function") {
      return;
    }
    try {
      const res = chrome.runtime.sendMessage(payload);
      if (res && typeof res.catch === "function") {
        res.catch(() => {
        });
      }
    } catch {
    }
  }
  function isEligibleFrame() {
    if (typeof window === "undefined") return { eligible: false, frameRole: "top" };
    const isTop = window.top === window.self;
    if (isTop) return { eligible: true, frameRole: "top" };
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    if (w > 0 && w < 140 || h > 0 && h < 90) {
      return { eligible: false, frameRole: "iframe" };
    }
    return { eligible: true, frameRole: "iframe" };
  }
  var ContentController = class {
    constructor(frameRole = "top") {
      this.frameRole = frameRole;
    }
    log = createLogger("Content");
    eventBus = new EventBus();
    settingsManager = new SettingsManager();
    adapter = null;
    engine = null;
    discovery = null;
    navObserver = null;
    messageListener = null;
    domReadyListener = null;
    pageHideListener = null;
    prerenderListener = null;
    initialized = false;
    unloading = false;
    engineStarted = false;
    async init() {
      if (this.initialized) return;
      this.initialized = true;
      this.unloading = false;
      await this.settingsManager.load();
      if (!this.initialized || this.unloading) return;
      this.settingsManager.watchStorage();
      this.adapter = defaultPlatformRegistry.createForLocation(window.location);
      if (!this.adapter) {
        this.log.warn("No matching platform adapter resolved");
        return;
      }
      const hostname = typeof window !== "undefined" && window.location ? window.location.hostname.replace(/^www\./i, "") : "";
      const effective = this.settingsManager.resolveForPlatform(this.adapter.platformId);
      this.engine = new AdEngine({
        adapter: this.adapter,
        eventBus: this.eventBus,
        config: effective,
        frameRole: this.frameRole,
        hostname
      });
      this.eventBus.on("engine:status", (status) => {
        if (this.unloading) return;
        if (!status.playerDetected && this.discovery && !this.discovery.isArmed()) {
          this.discovery.arm();
        }
        if (this.frameRole === "iframe" && !status.playerDetected) {
          return;
        }
        if (typeof document !== "undefined" && document.prerendering) {
          return;
        }
        sendRuntimeMessage({
          type: MESSAGE_TYPES.REPORT_STATUS,
          status
        });
      });
      this.eventBus.on("engine:ad-event", (event) => {
        if (this.unloading) return;
        sendRuntimeMessage({
          type: MESSAGE_TYPES.REPORT_AD_EVENT,
          event
        });
      });
      this.settingsManager.subscribe(() => {
        if (!this.engine || !this.adapter) return;
        this.engine.updateConfig(this.settingsManager.resolveForPlatform(this.adapter.platformId));
      });
      const startEngineOnce = () => {
        if (!this.initialized || this.unloading || !this.engine || this.engineStarted) return;
        this.engineStarted = true;
        this.engine.start();
        if (!this.engine.getStatus().playerDetected) {
          this.discovery?.arm();
        }
        this.navObserver?.start();
      };
      this.discovery = new PlayerDiscovery({
        detectFn: () => this.adapter?.discoverPlayer() ?? null,
        onPlayerFound: () => {
          if (!this.engineStarted) {
            startEngineOnce();
          } else {
            this.engine?.evaluateNow("player-discovered");
          }
        }
      });
      this.navObserver = new NavigationObserver(() => {
        if (!this.engine || this.unloading) return;
        if (!this.engineStarted) {
          startEngineOnce();
        } else {
          this.engine.handleNavigation();
          this.discovery?.arm();
        }
      });
      if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
        this.messageListener = (msg, _sender, sendResponse) => {
          if (!msg || typeof msg !== "object") return false;
          if (msg.type === MESSAGE_TYPES.PING_CONTENT) {
            sendResponse({ ok: true, platformId: this.adapter?.platformId, frameRole: this.frameRole });
            return false;
          }
          if (msg.type === MESSAGE_TYPES.GET_TAB_STATUS) {
            const status = this.engine?.getStatus() ?? { state: STATES.IDLE, playerDetected: false };
            if (this.frameRole === "iframe" && !status.playerDetected) {
              return false;
            }
            sendResponse({ ok: true, status });
            return false;
          }
          if (msg.type === MESSAGE_TYPES.FORCE_RESCAN) {
            this.engine?.evaluateNow("manual-rescan");
            sendResponse({ ok: true, status: this.engine?.getStatus() ?? null });
            return false;
          }
          return false;
        };
        chrome.runtime.onMessage.addListener(this.messageListener);
      }
      if (typeof window !== "undefined") {
        this.pageHideListener = () => this.destroy();
        window.addEventListener("pagehide", this.pageHideListener, { once: true });
      }
      const docAny = typeof document !== "undefined" ? document : null;
      if (docAny?.prerendering) {
        this.prerenderListener = () => {
          if (document.readyState === "loading") {
            this.discovery?.arm();
            this.navObserver?.start();
            this.domReadyListener = () => startEngineOnce();
            document.addEventListener("DOMContentLoaded", this.domReadyListener, { once: true });
          } else {
            startEngineOnce();
          }
        };
        document.addEventListener("prerenderingchange", this.prerenderListener, { once: true });
      } else if (typeof document !== "undefined" && document.readyState === "loading") {
        this.discovery.arm();
        this.navObserver.start();
        this.domReadyListener = () => startEngineOnce();
        document.addEventListener("DOMContentLoaded", this.domReadyListener, { once: true });
      } else {
        startEngineOnce();
      }
      this.log.info(`Initialized StreamShield for ${this.adapter.displayName} (${this.frameRole})`);
    }
    destroy() {
      if (!this.initialized) return;
      this.unloading = true;
      this.initialized = false;
      this.engineStarted = false;
      globalThis.__STREAMSHIELD_CONTENT_ACTIVE__ = false;
      this.navObserver?.stop();
      this.navObserver = null;
      this.discovery?.disarm();
      this.discovery = null;
      this.engine?.cleanup();
      this.engine = null;
      this.settingsManager.dispose();
      this.eventBus.clear();
      if (this.messageListener && typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
        try {
          chrome.runtime.onMessage.removeListener(this.messageListener);
        } catch {
        }
        this.messageListener = null;
      }
      if (this.domReadyListener && typeof document !== "undefined") {
        document.removeEventListener("DOMContentLoaded", this.domReadyListener);
        this.domReadyListener = null;
      }
      if (this.prerenderListener && typeof document !== "undefined") {
        document.removeEventListener("prerenderingchange", this.prerenderListener);
        this.prerenderListener = null;
      }
      if (this.pageHideListener && typeof window !== "undefined") {
        window.removeEventListener("pagehide", this.pageHideListener);
        this.pageHideListener = null;
      }
    }
    getEngine() {
      return this.engine;
    }
    getAdapter() {
      return this.adapter;
    }
  };
  if (typeof window !== "undefined" && typeof document !== "undefined" && !globalThis.__STREAMSHIELD_TEST_MODE__) {
    const { eligible, frameRole } = isEligibleFrame();
    if (eligible && !globalThis.__STREAMSHIELD_CONTENT_ACTIVE__) {
      globalThis.__STREAMSHIELD_CONTENT_ACTIVE__ = true;
      const controller = new ContentController(frameRole);
      controller.init().catch(() => {
      });
    }
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vLi4vc3JjL3NoYXJlZC9jb25zdGFudHMudHMiLCAiLi4vLi4vLi4vc3JjL3V0aWxzL2xvZ2dlci50cyIsICIuLi8uLi8uLi9zcmMvdXRpbHMvZG9tLnRzIiwgIi4uLy4uLy4uL3NyYy91dGlscy90aW1pbmcudHMiLCAiLi4vLi4vLi4vc3JjL2NvcmUvYWQtc3RhdGUtbWFjaGluZS50cyIsICIuLi8uLi8uLi9zcmMvY29yZS9vdmVybGF5LnRzIiwgIi4uLy4uLy4uL3NyYy9jb3JlL3BsYXllci1tYW5hZ2VyLnRzIiwgIi4uLy4uLy4uL3NyYy9jb3JlL2FkLWVuZ2luZS50cyIsICIuLi8uLi8uLi9zcmMvY29yZS9ldmVudC1idXMudHMiLCAiLi4vLi4vLi4vc3JjL2NvcmUvcGxhdGZvcm0tcmVnaXN0cnkudHMiLCAiLi4vLi4vLi4vc3JjL3NoYXJlZC9zdG9yYWdlLnRzIiwgIi4uLy4uLy4uL3NyYy9jb3JlL3NldHRpbmdzLW1hbmFnZXIudHMiLCAiLi4vLi4vLi4vc3JjL3BsYXRmb3Jtcy9iYXNlLWFkYXB0ZXIudHMiLCAiLi4vLi4vLi4vc3JjL3BsYXRmb3Jtcy9kaXNuZXktcGx1cy9pbmRleC50cyIsICIuLi8uLi8uLi9zcmMvcGxhdGZvcm1zL2dlbmVyaWMvaW5kZXgudHMiLCAiLi4vLi4vLi4vc3JjL3BsYXRmb3Jtcy9odWx1L2luZGV4LnRzIiwgIi4uLy4uLy4uL3NyYy9wbGF0Zm9ybXMvamlvaG90c3Rhci9pbmRleC50cyIsICIuLi8uLi8uLi9zcmMvcGxhdGZvcm1zL25ldGZsaXgvaW5kZXgudHMiLCAiLi4vLi4vLi4vc3JjL3BsYXRmb3Jtcy9wcmltZS12aWRlby9pbmRleC50cyIsICIuLi8uLi8uLi9zcmMvcGxhdGZvcm1zL3NvbnktbGl2L2luZGV4LnRzIiwgIi4uLy4uLy4uL3NyYy9wbGF0Zm9ybXMveW91dHViZS9pbmRleC50cyIsICIuLi8uLi8uLi9zcmMvcGxhdGZvcm1zL3plZTUvaW5kZXgudHMiLCAiLi4vLi4vLi4vc3JjL3BsYXRmb3Jtcy9yZWdpc3Rlci1wbGF0Zm9ybXMudHMiLCAiLi4vLi4vLi4vc3JjL2NvbnRlbnQvbmF2aWdhdGlvbi1vYnNlcnZlci50cyIsICIuLi8uLi8uLi9zcmMvY29udGVudC9wbGF5ZXItZGlzY292ZXJ5LnRzIiwgIi4uLy4uLy4uL3NyYy9jb250ZW50L2NvbnRlbnQtZW50cnkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBTaGFyZWQgQ29uc3RhbnRzLCBFbnVtcywgUGxhdGZvcm0gQ2FwYWJpbGl0aWVzICYgRG9jdW1lbnRlZCBMaW1pdGF0aW9uc1xuICovXG5pbXBvcnQgdHlwZSB7XG4gIEFkQWN0aW9uLFxuICBBZFR5cGUsXG4gIEVuZ2luZVN0YXRlLFxuICBQbGF0Zm9ybURlZmluaXRpb24sXG4gIFBsYXRmb3JtSWQsXG4gIFBsYXRmb3JtVXNlckNvbmZpZyxcbiAgU3RyZWFtU2hpZWxkU2V0dGluZ3MsXG4gIFN0cmVhbVNoaWVsZFN0YXRzXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgRVhURU5TSU9OX1ZFUlNJT04gPSAnMS4wLjAnO1xuXG5leHBvcnQgY29uc3QgU1RBVEVTID0ge1xuICBJRExFOiAnSURMRScsXG4gIFBMQVRGT1JNX0RFVEVDVEVEOiAnUExBVEZPUk1fREVURUNURUQnLFxuICBQTEFZRVJfSU5JVElBTElaSU5HOiAnUExBWUVSX0lOSVRJQUxJWklORycsXG4gIFBMQVlFUl9SRUFEWTogJ1BMQVlFUl9SRUFEWScsXG4gIENPTlRFTlRfUExBWUlORzogJ0NPTlRFTlRfUExBWUlORycsXG4gIEFEX0RFVEVDVEVEOiAnQURfREVURUNURUQnLFxuICBBRF9XQUlUSU5HX0ZPUl9TS0lQOiAnQURfV0FJVElOR19GT1JfU0tJUCcsXG4gIEFEX1NLSVBfQVZBSUxBQkxFOiAnQURfU0tJUF9BVkFJTEFCTEUnLFxuICBBRF9IQU5ETElORzogJ0FEX0hBTkRMSU5HJyxcbiAgQURfSEFORExFRDogJ0FEX0hBTkRMRUQnLFxuICBBRF9DT01QTEVURUQ6ICdBRF9DT01QTEVURUQnLFxuICBDT05URU5UX1JFU1VNRUQ6ICdDT05URU5UX1JFU1VNRUQnLFxuICBVTlNVUFBPUlRFRDogJ1VOU1VQUE9SVEVEJyxcbiAgRVJST1I6ICdFUlJPUidcbn0gYXMgY29uc3Qgc2F0aXNmaWVzIFJlY29yZDxFbmdpbmVTdGF0ZSwgRW5naW5lU3RhdGU+O1xuXG5leHBvcnQgY29uc3QgQURfQUNUSVZFX1NUQVRFUzogUmVhZG9ubHlTZXQ8RW5naW5lU3RhdGU+ID0gbmV3IFNldDxFbmdpbmVTdGF0ZT4oW1xuICBTVEFURVMuQURfREVURUNURUQsXG4gIFNUQVRFUy5BRF9XQUlUSU5HX0ZPUl9TS0lQLFxuICBTVEFURVMuQURfU0tJUF9BVkFJTEFCTEUsXG4gIFNUQVRFUy5BRF9IQU5ETElORyxcbiAgU1RBVEVTLkFEX0hBTkRMRUQsXG4gIFNUQVRFUy5BRF9DT01QTEVURUQsXG4gIFNUQVRFUy5VTlNVUFBPUlRFRFxuXSk7XG5cbmV4cG9ydCBjb25zdCBBQ1RJT05TID0ge1xuICBOT05FOiAnTk9ORScsXG4gIFdBSVRJTkdfRk9SX1NLSVA6ICdXQUlUSU5HX0ZPUl9TS0lQJyxcbiAgQ0xJQ0tJTkdfU0tJUDogJ0NMSUNLSU5HX1NLSVAnLFxuICBTS0lQX1ZFUklGSUVEOiAnU0tJUF9WRVJJRklFRCcsXG4gIEZBU1RfRk9SV0FSREVEOiAnRkFTVF9GT1JXQVJERUQnLFxuICBNVVRFRDogJ01VVEVEJyxcbiAgU0tJUF9BTkRfTVVURTogJ1NLSVBfQU5EX01VVEUnLFxuICBVTkhBTkRMRUQ6ICdVTkhBTkRMRUQnLFxuICBVTlNVUFBPUlRFRDogJ1VOU1VQUE9SVEVEJyxcbiAgUkVTVE9SRUQ6ICdSRVNUT1JFRCdcbn0gYXMgY29uc3Qgc2F0aXNmaWVzIFJlY29yZDxBZEFjdGlvbiwgQWRBY3Rpb24+O1xuXG5leHBvcnQgY29uc3QgQURfVFlQRVMgPSB7XG4gIFVOS05PV046ICdVTktOT1dOJyxcbiAgUFJFX1JPTEw6ICdQUkVfUk9MTCcsXG4gIE1JRF9ST0xMOiAnTUlEX1JPTEwnLFxuICBQT1NUX1JPTEw6ICdQT1NUX1JPTEwnLFxuICBTS0lQUEFCTEU6ICdTS0lQUEFCTEUnLFxuICBOT05fU0tJUFBBQkxFOiAnTk9OX1NLSVBQQUJMRScsXG4gIExJVkVfQlJFQUs6ICdMSVZFX0JSRUFLJyxcbiAgQlVNUEVSOiAnQlVNUEVSJyxcbiAgU1NBSTogJ1NTQUknXG59IGFzIGNvbnN0IHNhdGlzZmllcyBSZWNvcmQ8QWRUeXBlLCBBZFR5cGU+O1xuXG5leHBvcnQgY29uc3QgUExBVEZPUk1TOiBSZWFkb25seTxSZWNvcmQ8UGxhdGZvcm1JZCwgUGxhdGZvcm1EZWZpbml0aW9uPj4gPSB7XG4gIHlvdXR1YmU6IHtcbiAgICBpZDogJ3lvdXR1YmUnLFxuICAgIG5hbWU6ICdZb3VUdWJlJyxcbiAgICBzaG9ydE5hbWU6ICdZb3VUdWJlJyxcbiAgICBob3N0UGF0dGVybnM6IFsneW91dHViZS5jb20nXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IGZhbHNlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogWydOYXRpdmUgU2tpcCBidXR0b24gY2xpY2snLCAnUGVybWl0dGVkIHBsYXliYWNrIHNwZWVkLXVwJywgJ0F1ZGlvIG11dGUgZmFsbGJhY2snLCAnT3ZlcmxheSBiYW5uZXIgZGlzbWlzc2FsJ11cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnU2VydmVyLXNpZGUgc3RpdGNoZWQgKFNTQUkpIGFkcyB3aXRob3V0IHBsYXllciBza2lwIGNvbnRyb2xzIG9yIERPTSBhZCBtYXJrZXJzIGNhbm5vdCBiZSBza2lwcGVkIGNsaWVudC1zaWRlLicsXG4gICAgICAnTm9uLXNraXBwYWJsZSBidW1wZXIvbWlkLXJvbGwgYWRzIHdpdGhvdXQgc2tpcCBjb250cm9scyByZWx5IG9uIHNwZWVkLXVwIChpZiBlbmFibGVkKSBvciBtdXRlIGZhbGxiYWNrLidcbiAgICBdXG4gIH0sXG4gIHByaW1ldmlkZW86IHtcbiAgICBpZDogJ3ByaW1ldmlkZW8nLFxuICAgIG5hbWU6ICdBbWF6b24gUHJpbWUgVmlkZW8nLFxuICAgIHNob3J0TmFtZTogJ1ByaW1lIFZpZGVvJyxcbiAgICBob3N0UGF0dGVybnM6IFsncHJpbWV2aWRlby5jb20nLCAnYW1hem9uLmNvbScsICdhbWF6b24uaW4nLCAnYW1hem9uLmNvLnVrJywgJ2FtYXpvbi5kZScsICdhbWF6b24uY2EnLCAnYW1hem9uLmNvLmpwJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiB0cnVlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiB0cnVlLFxuICAgICAgZHJtUHJvdGVjdGVkOiB0cnVlLFxuICAgICAgc3NhaVBvc3NpYmxlOiB0cnVlLFxuICAgICAgc3VwcG9ydGVkTWVjaGFuaXNtczogW1xuICAgICAgICAnTmF0aXZlIFNraXAgQWQgLyBTa2lwIFByb21vIGNsaWNrJyxcbiAgICAgICAgJ1ZPRCBhZCBzcGVlZC11cCAod2l0aCBEUk0gc3RlcC1kb3duIGZhbGxiYWNrKScsXG4gICAgICAgICdDb3VudGRvd24gJiBIVUQgbWFya2VyIGRldGVjdGlvbicsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIFByaW1lIGNoYW5uZWxzIC8gc3BvcnRzIHJlbWFpbiBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjayBvbmx5LicsXG4gICAgICAnRFJNLXByb3RlY3RlZCBtYW5kYXRvcnkgYWQgYnJlYWtzIGF0dGVtcHQgcGVybWl0dGVkIHNwZWVkLXVwIGFuZCBhdXRvbWF0aWNhbGx5IHN0ZXAgZG93biBvciBtdXRlIGlmIFdpZGV2aW5lIGNsYW1wcyBwbGF5YmFja1JhdGUuJyxcbiAgICAgICdTa2lwIEludHJvIC8gU2tpcCBSZWNhcCAvIE5leHQgVXAgYnV0dG9ucyBhcmUgc3RyaWN0bHkgZXhjbHVkZWQgc28gbWFpbiBlcGlzb2RlIG5hdmlnYXRpb24gaXMgbmV2ZXIgYWx0ZXJlZC4nXG4gICAgXVxuICB9LFxuICBqaW9ob3RzdGFyOiB7XG4gICAgaWQ6ICdqaW9ob3RzdGFyJyxcbiAgICBuYW1lOiAnSmlvSG90c3RhcicsXG4gICAgc2hvcnROYW1lOiAnSmlvSG90c3RhcicsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ2hvdHN0YXIuY29tJywgJ2ppb2hvdHN0YXIuY29tJywgJ2ppb2NpbmVtYS5jb20nXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbXG4gICAgICAgICdDbGllbnQtc2lkZSBTa2lwIEFkIGJ1dHRvbiBjbGljaycsXG4gICAgICAgICdWT0QgYWQgc3BlZWQtdXAgKHVwIHRvIENocm9tZSAxNnggbGltaXQsIGF1dG8tc3RlcHMgZG93biBpZiBEUk0gY2xhbXBzKScsXG4gICAgICAgICdMaXZlIHZzIFZPRCBkaWZmZXJlbnRpYXRpb24nLFxuICAgICAgICAnQXVkaW8gbXV0ZSBmYWxsYmFjaydcbiAgICAgIF1cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnTGl2ZSBzcG9ydHMgKGUuZy4sIGNyaWNrZXQpIHVzZSBTZXJ2ZXItU2lkZSBBZCBJbnNlcnRpb24gKFNTQUkpIGFuZCByZW1haW4gc3RyaWN0bHkgYXQgMS4weCB3aXRoIG11dGUgZmFsbGJhY2sgb25seS4nLFxuICAgICAgJ1ZPRCBhZHMgYXR0ZW1wdCBwbGF5YmFja1JhdGUgYWNjZWxlcmF0aW9uIHVwIHRvIENocm9tZSBtYXggKDE2eCkgYW5kIGF1dG9tYXRpY2FsbHkgc3RlcCBkb3duIG9yIGZhbGwgYmFjayB0byBtdXRlIGlmIFdpZGV2aW5lIERSTSByZXN0cmljdHMgc3BlZWQgY2hhbmdlcy4nLFxuICAgICAgJ1doZW4gSG90c3RhciBWT0QgYnJlYWtzIGV4cG9zZSBubyBTa2lwIEFkIGJ1dHRvbiwgU3RyZWFtU2hpZWxkIHNwZWVkcyB1cCAod2hlbiBwZXJtaXR0ZWQpIGFuZCBtdXRlcyByYXRoZXIgdGhhbiBibG9ja2luZyBEUk0gc3RyZWFtcy4nXG4gICAgXVxuICB9LFxuICBuZXRmbGl4OiB7XG4gICAgaWQ6ICduZXRmbGl4JyxcbiAgICBuYW1lOiAnTmV0ZmxpeCcsXG4gICAgc2hvcnROYW1lOiAnTmV0ZmxpeCcsXG4gICAgaG9zdFBhdHRlcm5zOiBbJ25ldGZsaXguY29tJ10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiBmYWxzZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogZmFsc2UsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbJ0FjY2Vzc2libGUgYWQtdGllciBiYWRnZSBkZXRlY3Rpb24nLCAnTmF0aXZlIFNraXAgQWQgY2xpY2sgaWYgZXhwb3NlZCcsICdBdWRpbyBtdXRlIGZhbGxiYWNrJ11cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnTmV0ZmxpeCBhZC1zdXBwb3J0ZWQgdGllciB1c2VzIERSTS1lbmZvcmNlZCBjb21tZXJjaWFsIGJyZWFrcyB0aGF0IGdlbmVyYWxseSBkbyBub3QgZXhwb3NlIGEgU2tpcCBBZCBidXR0b24uJyxcbiAgICAgICdEUk0gcHJldmVudHMgc2Vla2luZyBvciBwbGF5YmFjay1yYXRlIGNoYW5nZXM7IG5vbi1za2lwcGFibGUgYnJlYWtzIGNhbiBvbmx5IGJlIG11dGVkIGFuZCB0cmFja2VkLidcbiAgICBdXG4gIH0sXG4gIHNvbnlsaXY6IHtcbiAgICBpZDogJ3NvbnlsaXYnLFxuICAgIG5hbWU6ICdTb255IExJVicsXG4gICAgc2hvcnROYW1lOiAnU29ueSBMSVYnLFxuICAgIGhvc3RQYXR0ZXJuczogWydzb255bGl2LmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0lNQS9WQVNUIFNraXAgQWQgY2xpY2snLFxuICAgICAgICAnVk9EIGFkIHNwZWVkLXVwICh3aXRoIERSTSBzdGVwLWRvd24gJiBjb29sZG93biByZWNvdmVyeSknLFxuICAgICAgICAnQ291bnRkb3duICYgc3BsaXQtSFVEIGRldGVjdGlvbicsXG4gICAgICAgICdMaXZlIHNwb3J0cyBndWFyZCAoMS4weCknLFxuICAgICAgICAnQXVkaW8gbXV0ZSBmYWxsYmFjaydcbiAgICAgIF1cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnTGl2ZSBzcG9ydHMgU1NBSSBzdHJlYW1zIChlLmcuIGNyaWNrZXQvbGl2ZSBjaGFubmVscykgc3RheSBzdHJpY3RseSBhdCAxLjB4IHdpdGggbXV0ZSBmYWxsYmFjay4nLFxuICAgICAgJ1ZPRCBhZHMgYXR0ZW1wdCBwbGF5YmFja1JhdGUgYWNjZWxlcmF0aW9uICh1cCB0byAxNngvMzB4KSBhbmQgc3RlcCBkb3duIG9yIGZhbGwgYmFjayB0byBtdXRlIGlmIERSTSByZXN0cmljdHMgc3BlZWQuJ1xuICAgIF1cbiAgfSxcbiAgemVlNToge1xuICAgIGlkOiAnemVlNScsXG4gICAgbmFtZTogJ1pFRTUnLFxuICAgIHNob3J0TmFtZTogJ1pFRTUnLFxuICAgIGhvc3RQYXR0ZXJuczogWyd6ZWU1LmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTGl2ZURldGVjdGlvbjogdHJ1ZSxcbiAgICAgIGRybVByb3RlY3RlZDogdHJ1ZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0lNQS9WQVNUIFNraXAgQWQgY2xpY2snLFxuICAgICAgICAnVk9EIGFkIHNwZWVkLXVwICh3aXRoIERSTSBzdGVwLWRvd24gJiBjb29sZG93biByZWNvdmVyeSknLFxuICAgICAgICAnQ291bnRkb3duICYgc3BsaXQtSFVEIGRldGVjdGlvbicsXG4gICAgICAgICdMaXZlIFRWIGd1YXJkICgxLjB4KScsXG4gICAgICAgICdBdWRpbyBtdXRlIGZhbGxiYWNrJ1xuICAgICAgXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdMaXZlIFRWIC8gY2hhbm5lbCBzdHJlYW1zIHN0YXkgc3RyaWN0bHkgYXQgMS4weCB3aXRoIG11dGUgZmFsbGJhY2suJyxcbiAgICAgICdWT0QgYWRzIGF0dGVtcHQgcGxheWJhY2tSYXRlIGFjY2VsZXJhdGlvbiAodXAgdG8gMTZ4LzMweCkgYW5kIHN0ZXAgZG93biBvciBmYWxsIGJhY2sgdG8gbXV0ZSBpZiBEUk0gcmVzdHJpY3RzIHNwZWVkLidcbiAgICBdXG4gIH0sXG4gIGh1bHU6IHtcbiAgICBpZDogJ2h1bHUnLFxuICAgIG5hbWU6ICdIdWx1JyxcbiAgICBzaG9ydE5hbWU6ICdIdWx1JyxcbiAgICBob3N0UGF0dGVybnM6IFsnaHVsdS5jb20nXSxcbiAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgIHN1cHBvcnRzU2tpcENsaWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNNdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c1NwZWVkVXA6IHRydWUsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbXG4gICAgICAgICdBZFVuaXQgY291bnRkb3duICYgcG9kIGRldGVjdGlvbicsXG4gICAgICAgICdWT0QgYWQgc3BlZWQtdXAgKHdpdGggRFJNIHN0ZXAtZG93biAmIGNvb2xkb3duIHJlY292ZXJ5KScsXG4gICAgICAgICdOYXRpdmUgU2tpcCBjbGljayB3aGVuIGV4cG9zZWQnLFxuICAgICAgICAnTGl2ZSBUViBndWFyZCAoMS4weCknLFxuICAgICAgICAnQXVkaW8gbXV0ZSBmYWxsYmFjaydcbiAgICAgIF1cbiAgICB9LFxuICAgIGxpbWl0YXRpb25zOiBbXG4gICAgICAnTGl2ZSBUViBzdHJlYW1zIHN0YXkgc3RyaWN0bHkgYXQgMS4weCB3aXRoIG11dGUgZmFsbGJhY2suJyxcbiAgICAgICdWT0QgY29tbWVyY2lhbCBwb2RzIGF0dGVtcHQgcGVybWl0dGVkIHBsYXliYWNrUmF0ZSBhY2NlbGVyYXRpb24gYW5kIHN0ZXAgZG93biBvciBtdXRlIGlmIFdpZGV2aW5lIGVuZm9yY2VzIDEuMHguJ1xuICAgIF1cbiAgfSxcbiAgZGlzbmV5cGx1czoge1xuICAgIGlkOiAnZGlzbmV5cGx1cycsXG4gICAgbmFtZTogJ0Rpc25leSsnLFxuICAgIHNob3J0TmFtZTogJ0Rpc25leSsnLFxuICAgIGhvc3RQYXR0ZXJuczogWydkaXNuZXlwbHVzLmNvbSddLFxuICAgIGNhcGFiaWxpdGllczoge1xuICAgICAgc3VwcG9ydHNTa2lwQ2xpY2s6IHRydWUsXG4gICAgICBzdXBwb3J0c011dGVGYWxsYmFjazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzU3BlZWRVcDogZmFsc2UsXG4gICAgICBzdXBwb3J0c0xpdmVEZXRlY3Rpb246IHRydWUsXG4gICAgICBkcm1Qcm90ZWN0ZWQ6IHRydWUsXG4gICAgICBzc2FpUG9zc2libGU6IHRydWUsXG4gICAgICBzdXBwb3J0ZWRNZWNoYW5pc21zOiBbJ1NoYWRvdy1ET00gcGxheWVyIFVJIGRldGVjdGlvbicsICdOYXRpdmUgU2tpcCBBZCBjbGljayBpZiBleHBvc2VkJywgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXVxuICAgIH0sXG4gICAgbGltaXRhdGlvbnM6IFtcbiAgICAgICdEaXNuZXkrIGFkLXRpZXIgYnJlYWtzIGFyZSBEUk0tcHJvdGVjdGVkIGFuZCByYXJlbHkgZXhwb3NlIHNraXAgYnV0dG9uczsgbXV0ZSBmYWxsYmFjayBpcyBhcHBsaWVkIGR1cmluZyBhY3RpdmUgYWQgaW5kaWNhdG9ycy4nXG4gICAgXVxuICB9LFxuICBnZW5lcmljOiB7XG4gICAgaWQ6ICdnZW5lcmljJyxcbiAgICBuYW1lOiAnR2VuZXJpYyBWaWRlbyBQbGF5ZXInLFxuICAgIHNob3J0TmFtZTogJ0dlbmVyaWMnLFxuICAgIGhvc3RQYXR0ZXJuczogW10sXG4gICAgY2FwYWJpbGl0aWVzOiB7XG4gICAgICBzdXBwb3J0c1NraXBDbGljazogdHJ1ZSxcbiAgICAgIHN1cHBvcnRzTXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3VwcG9ydHNTcGVlZFVwOiB0cnVlLFxuICAgICAgc3VwcG9ydHNMaXZlRGV0ZWN0aW9uOiB0cnVlLFxuICAgICAgZHJtUHJvdGVjdGVkOiBmYWxzZSxcbiAgICAgIHNzYWlQb3NzaWJsZTogdHJ1ZSxcbiAgICAgIHN1cHBvcnRlZE1lY2hhbmlzbXM6IFtcbiAgICAgICAgJ0dvb2dsZSBJTUEgLyBWaWRlby5qcyAvIEpXIFBsYXllciAvIFZBU1QgVUkgZGV0ZWN0aW9uJyxcbiAgICAgICAgJ05hdGl2ZSBTa2lwIEFkIGNsaWNrJyxcbiAgICAgICAgJ05vbi1EUk0gYWQgc3BlZWQtdXAgKHVwIHRvIDE2eC8zMHgpJyxcbiAgICAgICAgJ0F1ZGlvIG11dGUgZmFsbGJhY2snXG4gICAgICBdXG4gICAgfSxcbiAgICBsaW1pdGF0aW9uczogW1xuICAgICAgJ09ubHkgYWN0cyBvbiB3ZWJzaXRlcyB1c2luZyByZWNvZ25pemFibGUgYWQgZnJhbWV3b3JrIFVJIG9yIGV4cGxpY2l0IFNraXAgQWQgY29udHJvbHMuJyxcbiAgICAgICdDdXN0b20gb2JmdXNjYXRlZCBwbGF5ZXJzIHdpdGhvdXQgc3RhbmRhcmQgYWQgbWFya2VycyBhcmUgbGVmdCB1bnRvdWNoZWQgdG8gYXZvaWQgZmFsc2UgcG9zaXRpdmVzLidcbiAgICBdXG4gIH1cbn07XG5cbmV4cG9ydCBjb25zdCBNRVNTQUdFX1RZUEVTID0ge1xuICBHRVRfVEFCX1NUQVRVUzogJ1NUUkVBTVNISUVMRF9HRVRfVEFCX1NUQVRVUycsXG4gIFJFUE9SVF9TVEFUVVM6ICdTVFJFQU1TSElFTERfUkVQT1JUX1NUQVRVUycsXG4gIFJFUE9SVF9BRF9FVkVOVDogJ1NUUkVBTVNISUVMRF9SRVBPUlRfQURfRVZFTlQnLFxuICBHRVRfU0VUVElOR1M6ICdTVFJFQU1TSElFTERfR0VUX1NFVFRJTkdTJyxcbiAgVVBEQVRFX1NFVFRJTkdTOiAnU1RSRUFNU0hJRUxEX1VQREFURV9TRVRUSU5HUycsXG4gIEdFVF9TVEFUUzogJ1NUUkVBTVNISUVMRF9HRVRfU1RBVFMnLFxuICBSRVNFVF9TVEFUUzogJ1NUUkVBTVNISUVMRF9SRVNFVF9TVEFUUycsXG4gIFJFR0lTVEVSX0NVU1RPTV9PUklHSU46ICdTVFJFQU1TSElFTERfUkVHSVNURVJfQ1VTVE9NX09SSUdJTicsXG4gIFVOUkVHSVNURVJfQ1VTVE9NX09SSUdJTjogJ1NUUkVBTVNISUVMRF9VTlJFR0lTVEVSX0NVU1RPTV9PUklHSU4nLFxuICBHRVRfQ1VTVE9NX09SSUdJTlM6ICdTVFJFQU1TSElFTERfR0VUX0NVU1RPTV9PUklHSU5TJyxcbiAgR0VUX0RFQlVHX0xPR1M6ICdTVFJFQU1TSElFTERfR0VUX0RFQlVHX0xPR1MnLFxuICBDTEVBUl9ERUJVR19MT0dTOiAnU1RSRUFNU0hJRUxEX0NMRUFSX0RFQlVHX0xPR1MnLFxuICBQSU5HX0NPTlRFTlQ6ICdTVFJFQU1TSElFTERfUElOR19DT05URU5UJyxcbiAgRk9SQ0VfUkVTQ0FOOiAnU1RSRUFNU0hJRUxEX0ZPUkNFX1JFU0NBTidcbn0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBTVE9SQUdFX0tFWVMgPSB7XG4gIFNFVFRJTkdTOiAnc3RyZWFtc2hpZWxkX3NldHRpbmdzX3YxJyxcbiAgU1RBVFM6ICdzdHJlYW1zaGllbGRfc3RhdHNfdjEnLFxuICBDVVNUT01fT1JJR0lOUzogJ3N0cmVhbXNoaWVsZF9jdXN0b21fb3JpZ2luc192MSdcbn0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBDT05URU5UX1NDUklQVF9SRUxfUEFUSCA9ICdjb250ZW50L2NvbnRlbnQtZW50cnkuanMnO1xuZXhwb3J0IGNvbnN0IENPTlRFTlRfQ1NTX1JFTF9QQVRIID0gJ3N0eWxlcy9vdmVybGF5LmNzcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVEZWZhdWx0UGxhdGZvcm1Db25maWcoKTogUmVjb3JkPFBsYXRmb3JtSWQsIFBsYXRmb3JtVXNlckNvbmZpZz4ge1xuICBjb25zdCBvdXQgPSB7fSBhcyBSZWNvcmQ8UGxhdGZvcm1JZCwgUGxhdGZvcm1Vc2VyQ29uZmlnPjtcbiAgKE9iamVjdC5rZXlzKFBMQVRGT1JNUykgYXMgUGxhdGZvcm1JZFtdKS5mb3JFYWNoKChpZCkgPT4ge1xuICAgIG91dFtpZF0gPSB7XG4gICAgICBlbmFibGVkOiB0cnVlLFxuICAgICAgYXV0b0hhbmRsZTogdHJ1ZSxcbiAgICAgIGF1dG9Ta2lwOiB0cnVlLFxuICAgICAgbXV0ZUZhbGxiYWNrOiB0cnVlLFxuICAgICAgc3BlZWRVcEZhbGxiYWNrOiBQTEFURk9STVNbaWRdLmNhcGFiaWxpdGllcy5zdXBwb3J0c1NwZWVkVXBcbiAgICB9O1xuICB9KTtcbiAgcmV0dXJuIG91dDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZURlZmF1bHRTZXR0aW5ncygpOiBTdHJlYW1TaGllbGRTZXR0aW5ncyB7XG4gIHJldHVybiB7XG4gICAgc2V0dGluZ3NWZXJzaW9uOiA3LFxuICAgIGVuYWJsZWQ6IHRydWUsXG4gICAgYXV0b0hhbmRsZTogdHJ1ZSxcbiAgICBhdXRvU2tpcDogdHJ1ZSxcbiAgICBtdXRlRmFsbGJhY2s6IHRydWUsXG4gICAgc3BlZWRVcEZhbGxiYWNrOiB0cnVlLCAvLyBBY2NlbGVyYXRlcyBub24tbGl2ZSBhZCBzZWdtZW50cyB1cCB0byBDaHJvbWl1bSdzIDE2eCBtYXhpbXVtIHBsYXliYWNrUmF0ZVxuICAgIHNwZWVkVXBSYXRlOiAxNi4wLFxuICAgIHNob3dPdmVybGF5OiB0cnVlLFxuICAgIG5vdGlmaWNhdGlvbnNFbmFibGVkOiBmYWxzZSxcbiAgICByZXNwZWN0TGl2ZVN0cmVhbXM6IHRydWUsXG4gICAgc2tpcERlbGF5TXM6IDUwLFxuICAgIGRlYnVnTG9nZ2luZzogZmFsc2UsXG4gICAgcGxhdGZvcm1zOiBjcmVhdGVEZWZhdWx0UGxhdGZvcm1Db25maWcoKVxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlRGVmYXVsdFN0YXRzKCk6IFN0cmVhbVNoaWVsZFN0YXRzIHtcbiAgcmV0dXJuIHtcbiAgICBhZHNEZXRlY3RlZDogMCxcbiAgICBhZHNTa2lwcGVkOiAwLFxuICAgIGFkc0hhbmRsZWRPdGhlcjogMCxcbiAgICBhZHNOb3RIYW5kbGVkOiAwLFxuICAgIGFkc011dGVkOiAwLFxuICAgIGFkc0Zhc3RGb3J3YXJkZWQ6IDAsXG4gICAgZXN0aW1hdGVkVGltZVNhdmVkU2Vjb25kczogMCxcbiAgICBieVBsYXRmb3JtOiB7fSxcbiAgICBsYXN0RXZlbnQ6IG51bGwsXG4gICAgdXBkYXRlZEF0OiBEYXRlLm5vdygpXG4gIH07XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFByaXZhY3ktU2FmZSBTdHJ1Y3R1cmVkIExvZ2dlciAmIERpYWdub3N0aWMgUmluZyBCdWZmZXJcbiAqIE5ldmVyIGxvZ3MgdmlkZW8gdGl0bGVzLCBmdWxsIFVSTHMsIG9yIHBlcnNvbmFsIGlkZW50aWZpZXJzLlxuICovXG5pbXBvcnQgdHlwZSB7IERlYnVnTG9nRW50cnkgfSBmcm9tICcuLi9zaGFyZWQvdHlwZXMnO1xuXG5jb25zdCBQUkVGSVggPSAnW1N0cmVhbVNoaWVsZF0nO1xuY29uc3QgTUFYX1JJTkdfRU5UUklFUyA9IDgwO1xuY29uc3QgcmluZ0J1ZmZlcjogRGVidWdMb2dFbnRyeVtdID0gW107XG5sZXQgZGVidWdFbmFibGVkID0gZmFsc2U7XG5cbmV4cG9ydCBmdW5jdGlvbiBzZXREZWJ1Z0VuYWJsZWQoZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICBkZWJ1Z0VuYWJsZWQgPSBCb29sZWFuKGVuYWJsZWQpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNEZWJ1Z0VuYWJsZWQoKTogYm9vbGVhbiB7XG4gIHJldHVybiBkZWJ1Z0VuYWJsZWQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXREZWJ1Z0xvZ3MoKTogRGVidWdMb2dFbnRyeVtdIHtcbiAgcmV0dXJuIHJpbmdCdWZmZXIubWFwKChpdGVtKSA9PiAoeyAuLi5pdGVtIH0pKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNsZWFyRGVidWdMb2dzKCk6IHZvaWQge1xuICByaW5nQnVmZmVyLmxlbmd0aCA9IDA7XG59XG5cbmZ1bmN0aW9uIHJlY29yZEVudHJ5KGxldmVsOiBEZWJ1Z0xvZ0VudHJ5WydsZXZlbCddLCBzY29wZTogc3RyaW5nLCBtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgaWYgKHJpbmdCdWZmZXIubGVuZ3RoID49IE1BWF9SSU5HX0VOVFJJRVMpIHtcbiAgICByaW5nQnVmZmVyLnNoaWZ0KCk7XG4gIH1cbiAgcmluZ0J1ZmZlci5wdXNoKHtcbiAgICB0czogRGF0ZS5ub3coKSxcbiAgICBsZXZlbCxcbiAgICBzY29wZSxcbiAgICBtZXNzYWdlOiBtZXNzYWdlLnNsaWNlKDAsIDI2MClcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIGZvcm1hdEFyZ3MoYXJnczogdW5rbm93bltdKTogc3RyaW5nIHtcbiAgcmV0dXJuIGFyZ3NcbiAgICAubWFwKChhcmcpID0+IHtcbiAgICAgIGlmIChhcmcgaW5zdGFuY2VvZiBFcnJvcikgcmV0dXJuIGAke2FyZy5uYW1lfTogJHthcmcubWVzc2FnZX1gO1xuICAgICAgaWYgKHR5cGVvZiBhcmcgPT09ICdzdHJpbmcnKSByZXR1cm4gYXJnO1xuICAgICAgdHJ5IHtcbiAgICAgICAgcmV0dXJuIEpTT04uc3RyaW5naWZ5KGFyZyk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuIFN0cmluZyhhcmcpO1xuICAgICAgfVxuICAgIH0pXG4gICAgLmpvaW4oJyAnKTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTY29wZWRMb2dnZXIge1xuICBkZWJ1ZyguLi5hcmdzOiB1bmtub3duW10pOiB2b2lkO1xuICBpbmZvKC4uLmFyZ3M6IHVua25vd25bXSk6IHZvaWQ7XG4gIHdhcm4oLi4uYXJnczogdW5rbm93bltdKTogdm9pZDtcbiAgZXJyb3IoLi4uYXJnczogdW5rbm93bltdKTogdm9pZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUxvZ2dlcihzY29wZTogc3RyaW5nKTogU2NvcGVkTG9nZ2VyIHtcbiAgY29uc3QgdGFnID0gYCR7UFJFRklYfVske3Njb3BlfV1gO1xuICByZXR1cm4ge1xuICAgIGRlYnVnKC4uLmFyZ3M6IHVua25vd25bXSkge1xuICAgICAgaWYgKCFkZWJ1Z0VuYWJsZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IG1zZyA9IGZvcm1hdEFyZ3MoYXJncyk7XG4gICAgICByZWNvcmRFbnRyeSgnZGVidWcnLCBzY29wZSwgbXNnKTtcbiAgICAgIGlmICh0eXBlb2YgY29uc29sZSAhPT0gJ3VuZGVmaW5lZCcgJiYgY29uc29sZS5kZWJ1Zykge1xuICAgICAgICBjb25zb2xlLmRlYnVnKHRhZywgbXNnKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIGluZm8oLi4uYXJnczogdW5rbm93bltdKSB7XG4gICAgICBpZiAoIWRlYnVnRW5hYmxlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgbXNnID0gZm9ybWF0QXJncyhhcmdzKTtcbiAgICAgIHJlY29yZEVudHJ5KCdpbmZvJywgc2NvcGUsIG1zZyk7XG4gICAgICBpZiAodHlwZW9mIGNvbnNvbGUgIT09ICd1bmRlZmluZWQnICYmIGNvbnNvbGUuaW5mbykge1xuICAgICAgICBjb25zb2xlLmluZm8odGFnLCBtc2cpO1xuICAgICAgfVxuICAgIH0sXG4gICAgd2FybiguLi5hcmdzOiB1bmtub3duW10pIHtcbiAgICAgIGNvbnN0IG1zZyA9IGZvcm1hdEFyZ3MoYXJncyk7XG4gICAgICByZWNvcmRFbnRyeSgnd2FybicsIHNjb3BlLCBtc2cpO1xuICAgICAgaWYgKGRlYnVnRW5hYmxlZCAmJiB0eXBlb2YgY29uc29sZSAhPT0gJ3VuZGVmaW5lZCcgJiYgY29uc29sZS53YXJuKSB7XG4gICAgICAgIGNvbnNvbGUud2Fybih0YWcsIG1zZyk7XG4gICAgICB9XG4gICAgfSxcbiAgICBlcnJvciguLi5hcmdzOiB1bmtub3duW10pIHtcbiAgICAgIGNvbnN0IG1zZyA9IGZvcm1hdEFyZ3MoYXJncyk7XG4gICAgICByZWNvcmRFbnRyeSgnZXJyb3InLCBzY29wZSwgbXNnKTtcbiAgICAgIGlmICh0eXBlb2YgY29uc29sZSAhPT0gJ3VuZGVmaW5lZCcgJiYgY29uc29sZS5lcnJvcikge1xuICAgICAgICBjb25zb2xlLmVycm9yKHRhZywgbXNnKTtcbiAgICAgIH1cbiAgICB9XG4gIH07XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFRhcmdldGVkLCBTaGFkb3ctRE9NLUF3YXJlIERPTSBVdGlsaXRpZXNcbiAqIE9wdGltaXplZCBmb3IgbG93IENQVSBvdmVyaGVhZCwgYWNjdXJhdGUgYW5jZXN0b3IgdmlzaWJpbGl0eSBjaGVja3MsIGFuZCBkZWR1cGxpY2F0ZWQgY2xpY2tzLlxuICovXG5cbmNvbnN0IGNsaWNrQ29vbGRvd25NYXAgPSBuZXcgV2Vha01hcDxIVE1MRWxlbWVudCwgbnVtYmVyPigpO1xuY29uc3QgREVGQVVMVF9DTElDS19DT09MRE9XTl9NUyA9IDEwMDA7XG5cbmV4cG9ydCB0eXBlIFF1ZXJ5Um9vdCA9IERvY3VtZW50IHwgRWxlbWVudCB8IFNoYWRvd1Jvb3Q7XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRPcGVuU2hhZG93Um9vdHMocm9vdDogUXVlcnlSb290LCBtYXhEZXB0aCA9IDQpOiBTaGFkb3dSb290W10ge1xuICBjb25zdCByb290czogU2hhZG93Um9vdFtdID0gW107XG4gIGNvbnN0IHF1ZXVlOiBBcnJheTx7IG5vZGU6IFF1ZXJ5Um9vdDsgZGVwdGg6IG51bWJlciB9PiA9IFt7IG5vZGU6IHJvb3QsIGRlcHRoOiAwIH1dO1xuICBjb25zdCB2aXNpdGVkID0gbmV3IFNldDxRdWVyeVJvb3Q+KCk7XG5cbiAgd2hpbGUgKHF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICBjb25zdCBpdGVtID0gcXVldWUuc2hpZnQoKSE7XG4gICAgaWYgKHZpc2l0ZWQuaGFzKGl0ZW0ubm9kZSkgfHwgaXRlbS5kZXB0aCA+IG1heERlcHRoKSBjb250aW51ZTtcbiAgICB2aXNpdGVkLmFkZChpdGVtLm5vZGUpO1xuXG4gICAgaWYgKGl0ZW0ubm9kZSBpbnN0YW5jZW9mIEVsZW1lbnQgJiYgaXRlbS5ub2RlLnNoYWRvd1Jvb3QpIHtcbiAgICAgIHJvb3RzLnB1c2goaXRlbS5ub2RlLnNoYWRvd1Jvb3QpO1xuICAgICAgcXVldWUucHVzaCh7IG5vZGU6IGl0ZW0ubm9kZS5zaGFkb3dSb290LCBkZXB0aDogaXRlbS5kZXB0aCArIDEgfSk7XG4gICAgfVxuXG4gICAgaWYgKCdxdWVyeVNlbGVjdG9yQWxsJyBpbiBpdGVtLm5vZGUpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IGNoaWxkcmVuID0gaXRlbS5ub2RlLnF1ZXJ5U2VsZWN0b3JBbGwoJyonKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjaGlsZHJlbi5sZW5ndGggJiYgaSA8IDI1MDsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgY2hpbGQgPSBjaGlsZHJlbltpXTtcbiAgICAgICAgICBpZiAoY2hpbGQuc2hhZG93Um9vdCkge1xuICAgICAgICAgICAgcm9vdHMucHVzaChjaGlsZC5zaGFkb3dSb290KTtcbiAgICAgICAgICAgIHF1ZXVlLnB1c2goeyBub2RlOiBjaGlsZC5zaGFkb3dSb290LCBkZXB0aDogaXRlbS5kZXB0aCArIDEgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlIGluYWNjZXNzaWJsZSBzaGFkb3cgcm9vdHNcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJvb3RzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcXVlcnlGaXJzdChyb290OiBRdWVyeVJvb3QgfCBudWxsIHwgdW5kZWZpbmVkLCBzZWxlY3RvcnM6IHJlYWRvbmx5IHN0cmluZ1tdLCBwaWVyY2VTaGFkb3cgPSBmYWxzZSk6IEhUTUxFbGVtZW50IHwgbnVsbCB7XG4gIGlmICghcm9vdCB8fCB0eXBlb2Ygcm9vdC5xdWVyeVNlbGVjdG9yICE9PSAnZnVuY3Rpb24nKSByZXR1cm4gbnVsbDtcblxuICBmb3IgKGxldCBpID0gMDsgaSA8IHNlbGVjdG9ycy5sZW5ndGg7IGkrKykge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBlbCA9IHJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oc2VsZWN0b3JzW2ldKTtcbiAgICAgIGlmIChlbCkgcmV0dXJuIGVsO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHVuc3VwcG9ydGVkIHBzZXVkby1zZWxlY3RvcnNcbiAgICB9XG4gIH1cblxuICBpZiAocGllcmNlU2hhZG93KSB7XG4gICAgY29uc3Qgc2hhZG93cyA9IGdldE9wZW5TaGFkb3dSb290cyhyb290KTtcbiAgICBmb3IgKGNvbnN0IHNyIG9mIHNoYWRvd3MpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VsZWN0b3JzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgY29uc3QgZWwgPSBzci5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PihzZWxlY3RvcnNbaV0pO1xuICAgICAgICAgIGlmIChlbCkgcmV0dXJuIGVsO1xuICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAvLyBJZ25vcmVcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiBudWxsO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcXVlcnlBbGwocm9vdDogUXVlcnlSb290IHwgbnVsbCB8IHVuZGVmaW5lZCwgc2VsZWN0b3JzOiByZWFkb25seSBzdHJpbmdbXSwgcGllcmNlU2hhZG93ID0gZmFsc2UpOiBIVE1MRWxlbWVudFtdIHtcbiAgaWYgKCFyb290IHx8IHR5cGVvZiByb290LnF1ZXJ5U2VsZWN0b3JBbGwgIT09ICdmdW5jdGlvbicpIHJldHVybiBbXTtcbiAgY29uc3QgcmVzdWx0czogSFRNTEVsZW1lbnRbXSA9IFtdO1xuICBjb25zdCBzZWVuID0gbmV3IFNldDxIVE1MRWxlbWVudD4oKTtcblxuICBjb25zdCBzY2FuUm9vdCA9IChzY29wZTogUXVlcnlSb290KSA9PiB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWxlY3RvcnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IGxpc3QgPSBzY29wZS5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PihzZWxlY3RvcnNbaV0pO1xuICAgICAgICBmb3IgKGxldCBqID0gMDsgaiA8IGxpc3QubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICBpZiAoIXNlZW4uaGFzKGxpc3Rbal0pKSB7XG4gICAgICAgICAgICBzZWVuLmFkZChsaXN0W2pdKTtcbiAgICAgICAgICAgIHJlc3VsdHMucHVzaChsaXN0W2pdKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgaW52YWxpZCBzZWxlY3RvcnNcbiAgICAgIH1cbiAgICB9XG4gIH07XG5cbiAgc2NhblJvb3Qocm9vdCk7XG4gIGlmIChwaWVyY2VTaGFkb3cpIHtcbiAgICBmb3IgKGNvbnN0IHNyIG9mIGdldE9wZW5TaGFkb3dSb290cyhyb290KSkge1xuICAgICAgc2NhblJvb3Qoc3IpO1xuICAgIH1cbiAgfVxuICByZXR1cm4gcmVzdWx0cztcbn1cblxuLyoqXG4gKiBSZXR1cm5zIHRoZSBGSVJTVCBtYXRjaGluZyBlbGVtZW50IHRoYXQgaXMgYWN0dWFsbHkgdmlzaWJsZSAobmV2ZXIgc3RvcHMgb24gYSBoaWRkZW4gc3RhbGUgRE9NIG5vZGUpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcXVlcnlGaXJzdFZpc2libGUoXG4gIHJvb3Q6IFF1ZXJ5Um9vdCB8IG51bGwgfCB1bmRlZmluZWQsXG4gIHNlbGVjdG9yczogcmVhZG9ubHkgc3RyaW5nW10sXG4gIHBpZXJjZVNoYWRvdyA9IGZhbHNlXG4pOiBIVE1MRWxlbWVudCB8IG51bGwge1xuICBjb25zdCBhbGwgPSBxdWVyeUFsbChyb290LCBzZWxlY3RvcnMsIHBpZXJjZVNoYWRvdyk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgYWxsLmxlbmd0aDsgaSsrKSB7XG4gICAgaWYgKGlzRWxlbWVudFZpc2libGUoYWxsW2ldKSkgcmV0dXJuIGFsbFtpXTtcbiAgfVxuICByZXR1cm4gbnVsbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzRWxlbWVudFZpc2libGUoZWw6IEVsZW1lbnQgfCBudWxsIHwgdW5kZWZpbmVkKTogYm9vbGVhbiB7XG4gIGlmICghZWwgfHwgIWVsLmlzQ29ubmVjdGVkKSByZXR1cm4gZmFsc2U7XG5cbiAgbGV0IGN1cjogRWxlbWVudCB8IG51bGwgPSBlbDtcbiAgbGV0IGhvcHMgPSAwO1xuICBjb25zdCBoYXNDb21wdXRlZFN0eWxlID0gdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiYgdHlwZW9mIHdpbmRvdy5nZXRDb21wdXRlZFN0eWxlID09PSAnZnVuY3Rpb24nO1xuXG4gIC8vIFdhbGsgYW5jZXN0b3JzIHVwIHRvIDYgbGV2ZWxzIHRvIGNhdGNoIGhpZGRlbiB3cmFwcGVycyAoZS5nLiwgeXRkLXdhdGNoLWZsZXh5W2hpZGRlbl0gb3IgaGlkZGVuIHNsb3RzKVxuICB3aGlsZSAoY3VyICYmIGhvcHMgPCA2KSB7XG4gICAgaWYgKGN1ciBpbnN0YW5jZW9mIEhUTUxFbGVtZW50ICYmIGN1ci5oaWRkZW4pIHJldHVybiBmYWxzZTtcbiAgICBpZiAoY3VyLmdldEF0dHJpYnV0ZSgnYXJpYS1oaWRkZW4nKSA9PT0gJ3RydWUnKSByZXR1cm4gZmFsc2U7XG5cbiAgICBpZiAoaGFzQ29tcHV0ZWRTdHlsZSkge1xuICAgICAgY29uc3Qgc3R5bGUgPSB3aW5kb3cuZ2V0Q29tcHV0ZWRTdHlsZShjdXIpO1xuICAgICAgaWYgKFxuICAgICAgICBzdHlsZS5kaXNwbGF5ID09PSAnbm9uZScgfHxcbiAgICAgICAgc3R5bGUudmlzaWJpbGl0eSA9PT0gJ2hpZGRlbicgfHxcbiAgICAgICAgc3R5bGUudmlzaWJpbGl0eSA9PT0gJ2NvbGxhcHNlJyB8fFxuICAgICAgICBwYXJzZUZsb2F0KHN0eWxlLm9wYWNpdHkpID09PSAwXG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGN1ciA9IGN1ci5wYXJlbnRFbGVtZW50O1xuICAgIGhvcHMgKz0gMTtcbiAgfVxuXG4gIGlmICh0eXBlb2YgZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0ID09PSAnZnVuY3Rpb24nKSB7XG4gICAgY29uc3QgcmVjdCA9IGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGhhc0xheW91dEVuZ2luZSA9XG4gICAgICB0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgIS9qc2RvbS9pLnRlc3QobmF2aWdhdG9yLnVzZXJBZ2VudCB8fCAnJyk7XG4gICAgaWYgKGhhc0xheW91dEVuZ2luZSAmJiAocmVjdC53aWR0aCA8PSAwIHx8IHJlY3QuaGVpZ2h0IDw9IDApKSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc0J1dHRvbkFjdGlvbmFibGUoZWw6IEhUTUxFbGVtZW50IHwgbnVsbCB8IHVuZGVmaW5lZCk6IGVsIGlzIEhUTUxFbGVtZW50IHtcbiAgaWYgKCFlbCB8fCAhaXNFbGVtZW50VmlzaWJsZShlbCkpIHJldHVybiBmYWxzZTtcbiAgaWYgKChlbCBhcyBIVE1MQnV0dG9uRWxlbWVudCkuZGlzYWJsZWQgPT09IHRydWUpIHJldHVybiBmYWxzZTtcbiAgaWYgKGVsLmdldEF0dHJpYnV0ZSgnZGlzYWJsZWQnKSAhPT0gbnVsbCkgcmV0dXJuIGZhbHNlO1xuICBpZiAoZWwuZ2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJykgPT09ICd0cnVlJykgcmV0dXJuIGZhbHNlO1xuXG4gIGlmICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB0eXBlb2Ygd2luZG93LmdldENvbXB1dGVkU3R5bGUgPT09ICdmdW5jdGlvbicpIHtcbiAgICBjb25zdCBzdHlsZSA9IHdpbmRvdy5nZXRDb21wdXRlZFN0eWxlKGVsKTtcbiAgICBpZiAoc3R5bGUucG9pbnRlckV2ZW50cyA9PT0gJ25vbmUnKSByZXR1cm4gZmFsc2U7XG4gIH1cbiAgcmV0dXJuIHRydWU7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzYWZlQ2xpY2soZWw6IEhUTUxFbGVtZW50IHwgbnVsbCB8IHVuZGVmaW5lZCwgY29vbGRvd25NcyA9IERFRkFVTFRfQ0xJQ0tfQ09PTERPV05fTVMpOiBib29sZWFuIHtcbiAgaWYgKCFpc0J1dHRvbkFjdGlvbmFibGUoZWwpKSByZXR1cm4gZmFsc2U7XG5cbiAgY29uc3Qgbm93ID0gRGF0ZS5ub3coKTtcbiAgY29uc3QgbGFzdENsaWNrID0gY2xpY2tDb29sZG93bk1hcC5nZXQoZWwpIHx8IDA7XG4gIGlmIChub3cgLSBsYXN0Q2xpY2sgPCBjb29sZG93bk1zKSB7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG4gIGNsaWNrQ29vbGRvd25NYXAuc2V0KGVsLCBub3cpO1xuXG4gIHRyeSB7XG4gICAgaWYgKHR5cGVvZiBlbC5mb2N1cyA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgZWwuZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIE5vbi1mb2N1c2FibGUgbm9kZVxuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCByZWN0ID0gdHlwZW9mIGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCA9PT0gJ2Z1bmN0aW9uJyA/IGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpIDogbnVsbDtcbiAgICBjb25zdCBjeCA9IHJlY3QgJiYgcmVjdC53aWR0aCA+IDAgPyBNYXRoLnJvdW5kKHJlY3QubGVmdCArIHJlY3Qud2lkdGggLyAyKSA6IDA7XG4gICAgY29uc3QgY3kgPSByZWN0ICYmIHJlY3QuaGVpZ2h0ID4gMCA/IE1hdGgucm91bmQocmVjdC50b3AgKyByZWN0LmhlaWdodCAvIDIpIDogMDtcbiAgICBjb25zdCBtb3VzZU9wdHM6IE1vdXNlRXZlbnRJbml0ID0ge1xuICAgICAgYnViYmxlczogdHJ1ZSxcbiAgICAgIGNhbmNlbGFibGU6IHRydWUsXG4gICAgICBidXR0b246IDAsXG4gICAgICBidXR0b25zOiAxLFxuICAgICAgZGV0YWlsOiAxLFxuICAgICAgY2xpZW50WDogY3gsXG4gICAgICBjbGllbnRZOiBjeVxuICAgIH07XG4gICAgaWYgKHR5cGVvZiBQb2ludGVyRXZlbnQgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgIGVsLmRpc3BhdGNoRXZlbnQobmV3IFBvaW50ZXJFdmVudCgncG9pbnRlcmRvd24nLCB7IC4uLm1vdXNlT3B0cywgaXNQcmltYXJ5OiB0cnVlLCBwb2ludGVyVHlwZTogJ21vdXNlJyB9KSk7XG4gICAgfVxuICAgIGlmICh0eXBlb2YgTW91c2VFdmVudCA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgZWwuZGlzcGF0Y2hFdmVudChuZXcgTW91c2VFdmVudCgnbW91c2Vkb3duJywgbW91c2VPcHRzKSk7XG4gICAgfVxuICAgIGlmICh0eXBlb2YgUG9pbnRlckV2ZW50ID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICBlbC5kaXNwYXRjaEV2ZW50KG5ldyBQb2ludGVyRXZlbnQoJ3BvaW50ZXJ1cCcsIHsgLi4ubW91c2VPcHRzLCBpc1ByaW1hcnk6IHRydWUsIHBvaW50ZXJUeXBlOiAnbW91c2UnIH0pKTtcbiAgICB9XG4gICAgaWYgKHR5cGVvZiBNb3VzZUV2ZW50ID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICBlbC5kaXNwYXRjaEV2ZW50KG5ldyBNb3VzZUV2ZW50KCdtb3VzZXVwJywgbW91c2VPcHRzKSk7XG4gICAgfVxuICAgIGlmICh0eXBlb2YgZWwuY2xpY2sgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgIGVsLmNsaWNrKCk7XG4gICAgfSBlbHNlIGlmICh0eXBlb2YgTW91c2VFdmVudCA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgZWwuZGlzcGF0Y2hFdmVudChuZXcgTW91c2VFdmVudCgnY2xpY2snLCBtb3VzZU9wdHMpKTtcbiAgICB9XG4gICAgcmV0dXJuIHRydWU7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VGV4dENvbnRlbnQoZWw6IEVsZW1lbnQgfCBudWxsIHwgdW5kZWZpbmVkKTogc3RyaW5nIHtcbiAgaWYgKCFlbCkgcmV0dXJuICcnO1xuICBjb25zdCBodG1sRWwgPSBlbCBhcyBIVE1MRWxlbWVudDtcbiAgY29uc3QgcmF3ID0gdHlwZW9mIGh0bWxFbC5pbm5lclRleHQgPT09ICdzdHJpbmcnICYmIGh0bWxFbC5pbm5lclRleHQudHJpbSgpXG4gICAgPyBodG1sRWwuaW5uZXJUZXh0XG4gICAgOiAoZWwudGV4dENvbnRlbnQgfHwgJycpO1xuICByZXR1cm4gcmF3LnJlcGxhY2UoL1xccysvZywgJyAnKS50cmltKCkuc2xpY2UoMCwgMjQwKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlQ291bnRkb3duU2Vjb25kcyh0ZXh0OiBzdHJpbmcgfCBudWxsIHwgdW5kZWZpbmVkKTogbnVtYmVyIHwgbnVsbCB7XG4gIGlmICghdGV4dCB8fCB0eXBlb2YgdGV4dCAhPT0gJ3N0cmluZycpIHJldHVybiBudWxsO1xuICBjb25zdCBjbGVhbiA9IHRleHQudHJpbSgpO1xuICBpZiAoIWNsZWFuKSByZXR1cm4gbnVsbDtcblxuICBjb25zdCBjbG9ja01hdGNoID0gY2xlYW4ubWF0Y2goL1xcYig/OihcXGR7MSwyfSk6KT8oXFxkezEsMn0pOihcXGR7Mn0pXFxiLyk7XG4gIGlmIChjbG9ja01hdGNoKSB7XG4gICAgY29uc3QgaG91cnMgPSBjbG9ja01hdGNoWzFdID8gcGFyc2VJbnQoY2xvY2tNYXRjaFsxXSwgMTApIDogMDtcbiAgICBjb25zdCBtaW5zID0gcGFyc2VJbnQoY2xvY2tNYXRjaFsyXSwgMTApO1xuICAgIGNvbnN0IHNlY3MgPSBwYXJzZUludChjbG9ja01hdGNoWzNdLCAxMCk7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShob3VycykgJiYgTnVtYmVyLmlzRmluaXRlKG1pbnMpICYmIE51bWJlci5pc0Zpbml0ZShzZWNzKSkge1xuICAgICAgcmV0dXJuIGhvdXJzICogMzYwMCArIG1pbnMgKiA2MCArIHNlY3M7XG4gICAgfVxuICB9XG5cbiAgY29uc3Qgc2VjTWF0Y2ggPSBjbGVhbi5tYXRjaCgvXFxiKD86aW5cXHMrKT8oXFxkezEsM30pXFxzKig/OnN8c2VjfHNlY3N8c2Vjb25kfHNlY29uZHMpXFxiL2kpO1xuICBpZiAoc2VjTWF0Y2gpIHtcbiAgICBjb25zdCB2YWwgPSBwYXJzZUludChzZWNNYXRjaFsxXSwgMTApO1xuICAgIGlmIChOdW1iZXIuaXNGaW5pdGUodmFsKSkgcmV0dXJuIHZhbDtcbiAgfVxuXG4gIGNvbnN0IHNraXBJbk1hdGNoID0gY2xlYW4ubWF0Y2goL1xcYnNraXAoPzpcXHMrYWQpP1xccytpblxccysoXFxkezEsM30pXFxiL2kpO1xuICBpZiAoc2tpcEluTWF0Y2gpIHtcbiAgICBjb25zdCB2YWwgPSBwYXJzZUludChza2lwSW5NYXRjaFsxXSwgMTApO1xuICAgIGlmIChOdW1iZXIuaXNGaW5pdGUodmFsKSkgcmV0dXJuIHZhbDtcbiAgfVxuXG4gIGNvbnN0IHB1cmVOdW0gPSBjbGVhbi5tYXRjaCgvXihcXGR7MSwzfSkkLyk7XG4gIGlmIChwdXJlTnVtKSB7XG4gICAgY29uc3QgdmFsID0gcGFyc2VJbnQocHVyZU51bVsxXSwgMTApO1xuICAgIGlmIChOdW1iZXIuaXNGaW5pdGUodmFsKSAmJiB2YWwgPD0gNjAwKSByZXR1cm4gdmFsO1xuICB9XG5cbiAgcmV0dXJuIG51bGw7XG59XG5cbi8qKlxuICogV2Fsa3MgdXAgZnJvbSA8dmlkZW8+IHRvIGZpbmQgdGhlIHBsYXllciBzdGFnZSByb290IHRoYXQgY292ZXJzIGJvdGggdGhlIHZpZGVvXG4gKiBhbmQgaXRzIHNpYmxpbmcgb3ZlcmxheSBIVUQgY29udHJvbHMgKGluY2x1ZGluZyBmdWxsc2NyZWVuIHdyYXBwZXJzIHVwIHRvIDEyIGhvcHMpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZmluZFBsYXllclN0YWdlQ29udGFpbmVyKHZpZGVvOiBIVE1MTWVkaWFFbGVtZW50LCBtYXhTdGVwcyA9IDEyKTogSFRNTEVsZW1lbnQgfCBudWxsIHtcbiAgaWYgKCF2aWRlbyB8fCAhdmlkZW8ucGFyZW50RWxlbWVudCkgcmV0dXJuIG51bGw7XG4gIGlmICh0eXBlb2YgZG9jdW1lbnQgIT09ICd1bmRlZmluZWQnICYmIGRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50IGluc3RhbmNlb2YgSFRNTEVsZW1lbnQgJiYgZG9jdW1lbnQuZnVsbHNjcmVlbkVsZW1lbnQuY29udGFpbnModmlkZW8pKSB7XG4gICAgcmV0dXJuIGRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50O1xuICB9XG5cbiAgbGV0IGJlc3Q6IEhUTUxFbGVtZW50ID0gdmlkZW8ucGFyZW50RWxlbWVudDtcbiAgbGV0IGN1cjogSFRNTEVsZW1lbnQgfCBudWxsID0gdmlkZW8ucGFyZW50RWxlbWVudDtcbiAgY29uc3QgdlJlY3QgPSB0eXBlb2YgdmlkZW8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0ID09PSAnZnVuY3Rpb24nID8gdmlkZW8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkgOiBudWxsO1xuICBjb25zdCB2aCA9IHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnID8gd2luZG93LmlubmVySGVpZ2h0IHx8IDEwODAgOiAxMDgwO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbWF4U3RlcHMgJiYgY3VyICYmIGN1ciAhPT0gZG9jdW1lbnQuYm9keSAmJiBjdXIgIT09IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudDsgaSsrKSB7XG4gICAgY29uc3QgdGFnID0gY3VyLnRhZ05hbWU7XG4gICAgaWYgKHRhZyA9PT0gJ01BSU4nIHx8IHRhZyA9PT0gJ0JPRFknIHx8IHRhZyA9PT0gJ0hUTUwnKSBicmVhaztcblxuICAgIGlmICh2UmVjdCAmJiB2UmVjdC53aWR0aCA+IDEwMCAmJiB0eXBlb2YgY3VyLmdldEJvdW5kaW5nQ2xpZW50UmVjdCA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgY29uc3QgY1JlY3QgPSBjdXIuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICAvLyBTdG9wIGNsaW1iaW5nIG9ubHkgaWYgY29udGFpbmVyIGJhbGxvb25zIHBhc3Qgdmlld3BvcnQvc2Nyb2xsYWJsZSBwYWdlIHdyYXBwZXJcbiAgICAgIGlmIChjUmVjdC5oZWlnaHQgPiBNYXRoLm1heCh2UmVjdC5oZWlnaHQgKiAxLjYsIHZoICsgODApKSB7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgaWYgKGNSZWN0LndpZHRoID49IHZSZWN0LndpZHRoICogMC44NSAmJiBjUmVjdC5oZWlnaHQgPj0gdlJlY3QuaGVpZ2h0ICogMC44NSkge1xuICAgICAgICBiZXN0ID0gY3VyO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBpZiAodHlwZW9mIGN1ci5nZXRCb3VuZGluZ0NsaWVudFJlY3QgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgY29uc3QgY1JlY3QgPSBjdXIuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICAgIGlmIChjUmVjdC5oZWlnaHQgPiB2aCArIDEyMCkge1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBjb25zdCBjbHMgPSBgJHtjdXIuY2xhc3NOYW1lIHx8ICcnfSAke2N1ci5pZCB8fCAnJ31gLnRvTG93ZXJDYXNlKCk7XG4gICAgICBpZiAoL3BsYXllcnx2aWRlb3xzaGFrYXxzdGFnZXx3YXRjaHxjb250YWluZXJ8d3JhcHBlcnxvdmVybGF5Ly50ZXN0KGNscykgfHwgaSA8IDQpIHtcbiAgICAgICAgYmVzdCA9IGN1cjtcbiAgICAgIH1cbiAgICB9XG4gICAgY3VyID0gY3VyLnBhcmVudEVsZW1lbnQ7XG4gIH1cblxuICByZXR1cm4gYmVzdDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZpbmRQcmltYXJ5VmlkZW8ocm9vdD86IFF1ZXJ5Um9vdCB8IG51bGwsIHBpZXJjZVNoYWRvdyA9IGZhbHNlKTogSFRNTFZpZGVvRWxlbWVudCB8IG51bGwge1xuICBjb25zdCBzY29wZTogUXVlcnlSb290IHwgbnVsbCA9IHJvb3QgJiYgdHlwZW9mIHJvb3QucXVlcnlTZWxlY3RvckFsbCA9PT0gJ2Z1bmN0aW9uJ1xuICAgID8gcm9vdFxuICAgIDogKHR5cGVvZiBkb2N1bWVudCAhPT0gJ3VuZGVmaW5lZCcgPyBkb2N1bWVudCA6IG51bGwpO1xuICBpZiAoIXNjb3BlKSByZXR1cm4gbnVsbDtcblxuICBjb25zdCB2aWRlb3MgPSBxdWVyeUFsbChzY29wZSwgWyd2aWRlbyddLCBwaWVyY2VTaGFkb3cpIGFzIEhUTUxWaWRlb0VsZW1lbnRbXTtcbiAgaWYgKHZpZGVvcy5sZW5ndGggPT09IDApIHJldHVybiBudWxsO1xuICBpZiAodmlkZW9zLmxlbmd0aCA9PT0gMSkge1xuICAgIHJldHVybiB2aWRlb3NbMF0uaXNDb25uZWN0ZWQgPyB2aWRlb3NbMF0gOiBudWxsO1xuICB9XG5cbiAgbGV0IGJlc3RWaWRlbzogSFRNTFZpZGVvRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBsZXQgYmVzdFNjb3JlID0gLTE7XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCB2aWRlb3MubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCB2ID0gdmlkZW9zW2ldO1xuICAgIGlmICghdi5pc0Nvbm5lY3RlZCkgY29udGludWU7XG5cbiAgICBsZXQgc2NvcmUgPSAwO1xuICAgIGlmIChpc0VsZW1lbnRWaXNpYmxlKHYpKSBzY29yZSArPSAxMDAwO1xuXG4gICAgaWYgKHR5cGVvZiB2LmdldEJvdW5kaW5nQ2xpZW50UmVjdCA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgY29uc3QgcmVjdCA9IHYuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBhcmVhID0gcmVjdC53aWR0aCAqIHJlY3QuaGVpZ2h0O1xuICAgICAgaWYgKGFyZWEgPj0gNDAwMDApIHNjb3JlICs9IDUwMDtcbiAgICAgIHNjb3JlICs9IE1hdGgubWluKDQwMCwgTWF0aC5mbG9vcihhcmVhIC8gMjAwMCkpO1xuICAgIH1cblxuICAgIGlmICh2LnJlYWR5U3RhdGUgPj0gMikgc2NvcmUgKz0gMzAwO1xuICAgIGlmICghdi5wYXVzZWQgJiYgIXYuZW5kZWQpIHNjb3JlICs9IDQ1MDtcbiAgICBpZiAodi5jdXJyZW50U3JjIHx8IHYuc3JjKSBzY29yZSArPSAxNTA7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZSh2LmR1cmF0aW9uKSAmJiB2LmR1cmF0aW9uID4gMCkgc2NvcmUgKz0gMTAwO1xuXG4gICAgaWYgKHNjb3JlID4gYmVzdFNjb3JlKSB7XG4gICAgICBiZXN0U2NvcmUgPSBzY29yZTtcbiAgICAgIGJlc3RWaWRlbyA9IHY7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIGJlc3RWaWRlbztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZpbmRCdXR0b25CeVRleHQoXG4gIHJvb3Q6IFF1ZXJ5Um9vdCB8IG51bGwgfCB1bmRlZmluZWQsXG4gIHBhdHRlcm5zOiByZWFkb25seSBSZWdFeHBbXSxcbiAgc2VsZWN0b3IgPSAnYnV0dG9uLCBbcm9sZT1cImJ1dHRvblwiXSwgYVtyb2xlPVwiYnV0dG9uXCJdJyxcbiAgcGllcmNlU2hhZG93ID0gZmFsc2Vcbik6IEhUTUxFbGVtZW50IHwgbnVsbCB7XG4gIGlmICghcm9vdCkgcmV0dXJuIG51bGw7XG4gIGNvbnN0IGNhbmRpZGF0ZXMgPSBxdWVyeUFsbChyb290LCBbc2VsZWN0b3JdLCBwaWVyY2VTaGFkb3cpO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGNhbmRpZGF0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBlbCA9IGNhbmRpZGF0ZXNbaV07XG4gICAgaWYgKCFpc0J1dHRvbkFjdGlvbmFibGUoZWwpKSBjb250aW51ZTtcbiAgICBjb25zdCBsYWJlbCA9IFtcbiAgICAgIGdldFRleHRDb250ZW50KGVsKSxcbiAgICAgIGVsLmdldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcpIHx8ICcnLFxuICAgICAgZWwuZ2V0QXR0cmlidXRlKCd0aXRsZScpIHx8ICcnXG4gICAgXS5qb2luKCcgJykudHJpbSgpO1xuICAgIGlmICghbGFiZWwpIGNvbnRpbnVlO1xuICAgIGZvciAobGV0IHAgPSAwOyBwIDwgcGF0dGVybnMubGVuZ3RoOyBwKyspIHtcbiAgICAgIGlmIChwYXR0ZXJuc1twXS50ZXN0KGxhYmVsKSkge1xuICAgICAgICByZXR1cm4gZWw7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiBudWxsO1xufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBUaW1pbmcsIERlYm91bmNlLCBUaHJvdHRsZSAmIExlYWstRnJlZSBUaW1lciBSZWdpc3RyeVxuICovXG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2FuY2VsbGFibGVGbjxUIGV4dGVuZHMgKC4uLmFyZ3M6IG5ldmVyW10pID0+IHZvaWQ+IHtcbiAgKC4uLmFyZ3M6IFBhcmFtZXRlcnM8VD4pOiB2b2lkO1xuICBjYW5jZWwoKTogdm9pZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGRlYm91bmNlPFQgZXh0ZW5kcyAoLi4uYXJnczogbmV2ZXJbXSkgPT4gdm9pZD4oZm46IFQsIHdhaXRNczogbnVtYmVyKTogQ2FuY2VsbGFibGVGbjxUPiB7XG4gIGxldCB0aW1lcklkOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRUaW1lb3V0PiB8IG51bGwgPSBudWxsO1xuICBjb25zdCBkZWJvdW5jZWQgPSBmdW5jdGlvbiAodGhpczogdW5rbm93biwgLi4uYXJnczogUGFyYW1ldGVyczxUPikge1xuICAgIGlmICh0aW1lcklkICE9PSBudWxsKSBjbGVhclRpbWVvdXQodGltZXJJZCk7XG4gICAgdGltZXJJZCA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGltZXJJZCA9IG51bGw7XG4gICAgICBmbi5hcHBseSh0aGlzLCBhcmdzKTtcbiAgICB9LCB3YWl0TXMpO1xuICB9IGFzIENhbmNlbGxhYmxlRm48VD47XG5cbiAgZGVib3VuY2VkLmNhbmNlbCA9ICgpID0+IHtcbiAgICBpZiAodGltZXJJZCAhPT0gbnVsbCkge1xuICAgICAgY2xlYXJUaW1lb3V0KHRpbWVySWQpO1xuICAgICAgdGltZXJJZCA9IG51bGw7XG4gICAgfVxuICB9O1xuICByZXR1cm4gZGVib3VuY2VkO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdGhyb3R0bGU8VCBleHRlbmRzICguLi5hcmdzOiBuZXZlcltdKSA9PiB2b2lkPihmbjogVCwgbGltaXRNczogbnVtYmVyKTogQ2FuY2VsbGFibGVGbjxUPiB7XG4gIGxldCBsYXN0UnVuID0gMDtcbiAgbGV0IHRyYWlsaW5nVGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldFRpbWVvdXQ+IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQXJnczogUGFyYW1ldGVyczxUPiB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ1RoaXM6IHVua25vd24gPSBudWxsO1xuXG4gIGNvbnN0IHRocm90dGxlZCA9IGZ1bmN0aW9uICh0aGlzOiB1bmtub3duLCAuLi5hcmdzOiBQYXJhbWV0ZXJzPFQ+KSB7XG4gICAgY29uc3Qgbm93ID0gRGF0ZS5ub3coKTtcbiAgICBjb25zdCByZW1haW5pbmcgPSBsaW1pdE1zIC0gKG5vdyAtIGxhc3RSdW4pO1xuICAgIGlmIChyZW1haW5pbmcgPD0gMCkge1xuICAgICAgaWYgKHRyYWlsaW5nVGltZXIgIT09IG51bGwpIHtcbiAgICAgICAgY2xlYXJUaW1lb3V0KHRyYWlsaW5nVGltZXIpO1xuICAgICAgICB0cmFpbGluZ1RpbWVyID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGxhc3RSdW4gPSBub3c7XG4gICAgICBmbi5hcHBseSh0aGlzLCBhcmdzKTtcbiAgICB9IGVsc2Uge1xuICAgICAgcGVuZGluZ0FyZ3MgPSBhcmdzO1xuICAgICAgcGVuZGluZ1RoaXMgPSB0aGlzO1xuICAgICAgaWYgKHRyYWlsaW5nVGltZXIgPT09IG51bGwpIHtcbiAgICAgICAgdHJhaWxpbmdUaW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgIHRyYWlsaW5nVGltZXIgPSBudWxsO1xuICAgICAgICAgIGxhc3RSdW4gPSBEYXRlLm5vdygpO1xuICAgICAgICAgIGNvbnN0IGEgPSBwZW5kaW5nQXJncztcbiAgICAgICAgICBjb25zdCB0ID0gcGVuZGluZ1RoaXM7XG4gICAgICAgICAgcGVuZGluZ0FyZ3MgPSBudWxsO1xuICAgICAgICAgIHBlbmRpbmdUaGlzID0gbnVsbDtcbiAgICAgICAgICBpZiAoYSkgZm4uYXBwbHkodCwgYSk7XG4gICAgICAgIH0sIHJlbWFpbmluZyk7XG4gICAgICB9XG4gICAgfVxuICB9IGFzIENhbmNlbGxhYmxlRm48VD47XG5cbiAgdGhyb3R0bGVkLmNhbmNlbCA9ICgpID0+IHtcbiAgICBpZiAodHJhaWxpbmdUaW1lciAhPT0gbnVsbCkge1xuICAgICAgY2xlYXJUaW1lb3V0KHRyYWlsaW5nVGltZXIpO1xuICAgICAgdHJhaWxpbmdUaW1lciA9IG51bGw7XG4gICAgfVxuICAgIHBlbmRpbmdBcmdzID0gbnVsbDtcbiAgICBwZW5kaW5nVGhpcyA9IG51bGw7XG4gIH07XG4gIHJldHVybiB0aHJvdHRsZWQ7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVGltZXJSZWdpc3RyeSB7XG4gIHNldFRpbWVvdXQoZm46ICgpID0+IHZvaWQsIGRlbGF5TXM6IG51bWJlcik6IFJldHVyblR5cGU8dHlwZW9mIHNldFRpbWVvdXQ+O1xuICBjbGVhclRpbWVvdXQoaWQ6IFJldHVyblR5cGU8dHlwZW9mIHNldFRpbWVvdXQ+IHwgbnVsbCB8IHVuZGVmaW5lZCk6IHZvaWQ7XG4gIHNldEludGVydmFsKGZuOiAoKSA9PiB2b2lkLCBpbnRlcnZhbE1zOiBudW1iZXIpOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD47XG4gIGNsZWFySW50ZXJ2YWwoaWQ6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgfCB1bmRlZmluZWQpOiB2b2lkO1xuICBjbGVhckFsbCgpOiB2b2lkO1xuICByZWFkb25seSBhY3RpdmVDb3VudDogbnVtYmVyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlVGltZXJSZWdpc3RyeSgpOiBUaW1lclJlZ2lzdHJ5IHtcbiAgY29uc3QgdGltZW91dHMgPSBuZXcgU2V0PFJldHVyblR5cGU8dHlwZW9mIHNldFRpbWVvdXQ+PigpO1xuICBjb25zdCBpbnRlcnZhbHMgPSBuZXcgU2V0PFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPj4oKTtcblxuICByZXR1cm4ge1xuICAgIHNldFRpbWVvdXQoZm4sIGRlbGF5TXMpIHtcbiAgICAgIGNvbnN0IGlkID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHRpbWVvdXRzLmRlbGV0ZShpZCk7XG4gICAgICAgIGZuKCk7XG4gICAgICB9LCBkZWxheU1zKTtcbiAgICAgIHRpbWVvdXRzLmFkZChpZCk7XG4gICAgICByZXR1cm4gaWQ7XG4gICAgfSxcbiAgICBjbGVhclRpbWVvdXQoaWQpIHtcbiAgICAgIGlmIChpZCAhPSBudWxsKSB7XG4gICAgICAgIGNsZWFyVGltZW91dChpZCk7XG4gICAgICAgIHRpbWVvdXRzLmRlbGV0ZShpZCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBzZXRJbnRlcnZhbChmbiwgaW50ZXJ2YWxNcykge1xuICAgICAgY29uc3QgaWQgPSBzZXRJbnRlcnZhbChmbiwgaW50ZXJ2YWxNcyk7XG4gICAgICBpbnRlcnZhbHMuYWRkKGlkKTtcbiAgICAgIHJldHVybiBpZDtcbiAgICB9LFxuICAgIGNsZWFySW50ZXJ2YWwoaWQpIHtcbiAgICAgIGlmIChpZCAhPSBudWxsKSB7XG4gICAgICAgIGNsZWFySW50ZXJ2YWwoaWQpO1xuICAgICAgICBpbnRlcnZhbHMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIGNsZWFyQWxsKCkge1xuICAgICAgZm9yIChjb25zdCBpZCBvZiB0aW1lb3V0cykgY2xlYXJUaW1lb3V0KGlkKTtcbiAgICAgIGZvciAoY29uc3QgaWQgb2YgaW50ZXJ2YWxzKSBjbGVhckludGVydmFsKGlkKTtcbiAgICAgIHRpbWVvdXRzLmNsZWFyKCk7XG4gICAgICBpbnRlcnZhbHMuY2xlYXIoKTtcbiAgICB9LFxuICAgIGdldCBhY3RpdmVDb3VudCgpIHtcbiAgICAgIHJldHVybiB0aW1lb3V0cy5zaXplICsgaW50ZXJ2YWxzLnNpemU7XG4gICAgfVxuICB9O1xufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCAxNC1TdGF0ZSBEZXRlcm1pbmlzdGljIEFkIFN0YXRlIE1hY2hpbmVcbiAqL1xuaW1wb3J0IHsgQURfQUNUSVZFX1NUQVRFUywgU1RBVEVTIH0gZnJvbSAnLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7IEVuZ2luZVN0YXRlIH0gZnJvbSAnLi4vc2hhcmVkL3R5cGVzJztcbmltcG9ydCB0eXBlIHsgU2NvcGVkTG9nZ2VyIH0gZnJvbSAnLi4vdXRpbHMvbG9nZ2VyJztcbmltcG9ydCB0eXBlIHsgRXZlbnRCdXMgfSBmcm9tICcuL2V2ZW50LWJ1cyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RhdGVDaGFuZ2VFdmVudCB7XG4gIGZyb206IEVuZ2luZVN0YXRlO1xuICB0bzogRW5naW5lU3RhdGU7XG4gIGVudGVyZWRBdDogbnVtYmVyO1xuICB0cmFuc2l0aW9uQ291bnQ6IG51bWJlcjtcbiAgY29udGV4dDogUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG59XG5cbmV4cG9ydCB0eXBlIEVuZ2luZUV2ZW50TWFwID0ge1xuICAnc3RhdGU6Y2hhbmdlJzogU3RhdGVDaGFuZ2VFdmVudDtcbiAgJ2VuZ2luZTpzdGF0dXMnOiBpbXBvcnQoJy4uL3NoYXJlZC90eXBlcycpLlRhYlN0YXR1c1NuYXBzaG90O1xuICAnZW5naW5lOmFkLWV2ZW50JzogaW1wb3J0KCcuLi9zaGFyZWQvdHlwZXMnKS5BZEV2ZW50UmVjb3JkO1xufTtcblxuZXhwb3J0IGNvbnN0IEFMTE9XRURfVFJBTlNJVElPTlM6IFJlYWRvbmx5PFJlY29yZDxFbmdpbmVTdGF0ZSwgUmVhZG9ubHlTZXQ8RW5naW5lU3RhdGU+Pj4gPSB7XG4gIFtTVEFURVMuSURMRV06IG5ldyBTZXQ8RW5naW5lU3RhdGU+KFtcbiAgICBTVEFURVMuUExBVEZPUk1fREVURUNURUQsXG4gICAgU1RBVEVTLlBMQVlFUl9JTklUSUFMSVpJTkcsXG4gICAgU1RBVEVTLlBMQVlFUl9SRUFEWSxcbiAgICBTVEFURVMuRVJST1JcbiAgXSksXG4gIFtTVEFURVMuUExBVEZPUk1fREVURUNURURdOiBuZXcgU2V0PEVuZ2luZVN0YXRlPihbXG4gICAgU1RBVEVTLklETEUsXG4gICAgU1RBVEVTLlBMQVlFUl9JTklUSUFMSVpJTkcsXG4gICAgU1RBVEVTLlBMQVlFUl9SRUFEWSxcbiAgICBTVEFURVMuQURfREVURUNURUQsXG4gICAgU1RBVEVTLkVSUk9SXG4gIF0pLFxuICBbU1RBVEVTLlBMQVlFUl9JTklUSUFMSVpJTkddOiBuZXcgU2V0PEVuZ2luZVN0YXRlPihbXG4gICAgU1RBVEVTLklETEUsXG4gICAgU1RBVEVTLlBMQVlFUl9SRUFEWSxcbiAgICBTVEFURVMuQ09OVEVOVF9QTEFZSU5HLFxuICAgIFNUQVRFUy5BRF9ERVRFQ1RFRCxcbiAgICBTVEFURVMuQURfV0FJVElOR19GT1JfU0tJUCxcbiAgICBTVEFURVMuQURfU0tJUF9BVkFJTEFCTEUsXG4gICAgU1RBVEVTLlVOU1VQUE9SVEVELFxuICAgIFNUQVRFUy5FUlJPUlxuICBdKSxcbiAgW1NUQVRFUy5QTEFZRVJfUkVBRFldOiBuZXcgU2V0PEVuZ2luZVN0YXRlPihbXG4gICAgU1RBVEVTLklETEUsXG4gICAgU1RBVEVTLlBMQVlFUl9JTklUSUFMSVpJTkcsXG4gICAgU1RBVEVTLkNPTlRFTlRfUExBWUlORyxcbiAgICBTVEFURVMuQURfREVURUNURUQsXG4gICAgU1RBVEVTLkFEX1dBSVRJTkdfRk9SX1NLSVAsXG4gICAgU1RBVEVTLkFEX1NLSVBfQVZBSUxBQkxFLFxuICAgIFNUQVRFUy5VTlNVUFBPUlRFRCxcbiAgICBTVEFURVMuRVJST1JcbiAgXSksXG4gIFtTVEFURVMuQ09OVEVOVF9QTEFZSU5HXTogbmV3IFNldDxFbmdpbmVTdGF0ZT4oW1xuICAgIFNUQVRFUy5JRExFLFxuICAgIFNUQVRFUy5QTEFZRVJfSU5JVElBTElaSU5HLFxuICAgIFNUQVRFUy5QTEFZRVJfUkVBRFksXG4gICAgU1RBVEVTLkFEX0RFVEVDVEVELFxuICAgIFNUQVRFUy5BRF9XQUlUSU5HX0ZPUl9TS0lQLFxuICAgIFNUQVRFUy5BRF9TS0lQX0FWQUlMQUJMRSxcbiAgICBTVEFURVMuVU5TVVBQT1JURUQsXG4gICAgU1RBVEVTLkVSUk9SXG4gIF0pLFxuICBbU1RBVEVTLkFEX0RFVEVDVEVEXTogbmV3IFNldDxFbmdpbmVTdGF0ZT4oW1xuICAgIFNUQVRFUy5JRExFLFxuICAgIFNUQVRFUy5QTEFZRVJfSU5JVElBTElaSU5HLFxuICAgIFNUQVRFUy5BRF9XQUlUSU5HX0ZPUl9TS0lQLFxuICAgIFNUQVRFUy5BRF9TS0lQX0FWQUlMQUJMRSxcbiAgICBTVEFURVMuQURfSEFORExJTkcsXG4gICAgU1RBVEVTLkFEX0NPTVBMRVRFRCxcbiAgICBTVEFURVMuVU5TVVBQT1JURUQsXG4gICAgU1RBVEVTLkVSUk9SXG4gIF0pLFxuICBbU1RBVEVTLkFEX1dBSVRJTkdfRk9SX1NLSVBdOiBuZXcgU2V0PEVuZ2luZVN0YXRlPihbXG4gICAgU1RBVEVTLklETEUsXG4gICAgU1RBVEVTLlBMQVlFUl9JTklUSUFMSVpJTkcsXG4gICAgU1RBVEVTLkFEX1NLSVBfQVZBSUxBQkxFLFxuICAgIFNUQVRFUy5BRF9IQU5ETElORyxcbiAgICBTVEFURVMuQURfQ09NUExFVEVELFxuICAgIFNUQVRFUy5VTlNVUFBPUlRFRCxcbiAgICBTVEFURVMuRVJST1JcbiAgXSksXG4gIFtTVEFURVMuQURfU0tJUF9BVkFJTEFCTEVdOiBuZXcgU2V0PEVuZ2luZVN0YXRlPihbXG4gICAgU1RBVEVTLklETEUsXG4gICAgU1RBVEVTLlBMQVlFUl9JTklUSUFMSVpJTkcsXG4gICAgU1RBVEVTLkFEX1dBSVRJTkdfRk9SX1NLSVAsXG4gICAgU1RBVEVTLkFEX0hBTkRMSU5HLFxuICAgIFNUQVRFUy5BRF9DT01QTEVURUQsXG4gICAgU1RBVEVTLkVSUk9SXG4gIF0pLFxuICBbU1RBVEVTLkFEX0hBTkRMSU5HXTogbmV3IFNldDxFbmdpbmVTdGF0ZT4oW1xuICAgIFNUQVRFUy5JRExFLFxuICAgIFNUQVRFUy5QTEFZRVJfSU5JVElBTElaSU5HLFxuICAgIFNUQVRFUy5BRF9XQUlUSU5HX0ZPUl9TS0lQLFxuICAgIFNUQVRFUy5BRF9TS0lQX0FWQUlMQUJMRSxcbiAgICBTVEFURVMuQURfSEFORExFRCxcbiAgICBTVEFURVMuQURfQ09NUExFVEVELFxuICAgIFNUQVRFUy5VTlNVUFBPUlRFRCxcbiAgICBTVEFURVMuRVJST1JcbiAgXSksXG4gIFtTVEFURVMuQURfSEFORExFRF06IG5ldyBTZXQ8RW5naW5lU3RhdGU+KFtcbiAgICBTVEFURVMuSURMRSxcbiAgICBTVEFURVMuUExBWUVSX0lOSVRJQUxJWklORyxcbiAgICBTVEFURVMuQURfREVURUNURUQsXG4gICAgU1RBVEVTLkFEX1dBSVRJTkdfRk9SX1NLSVAsXG4gICAgU1RBVEVTLkFEX1NLSVBfQVZBSUxBQkxFLFxuICAgIFNUQVRFUy5BRF9DT01QTEVURUQsXG4gICAgU1RBVEVTLkNPTlRFTlRfUkVTVU1FRCxcbiAgICBTVEFURVMuRVJST1JcbiAgXSksXG4gIFtTVEFURVMuQURfQ09NUExFVEVEXTogbmV3IFNldDxFbmdpbmVTdGF0ZT4oW1xuICAgIFNUQVRFUy5JRExFLFxuICAgIFNUQVRFUy5QTEFZRVJfSU5JVElBTElaSU5HLFxuICAgIFNUQVRFUy5BRF9ERVRFQ1RFRCxcbiAgICBTVEFURVMuQURfV0FJVElOR19GT1JfU0tJUCxcbiAgICBTVEFURVMuQURfU0tJUF9BVkFJTEFCTEUsXG4gICAgU1RBVEVTLkNPTlRFTlRfUkVTVU1FRCxcbiAgICBTVEFURVMuQ09OVEVOVF9QTEFZSU5HLFxuICAgIFNUQVRFUy5FUlJPUlxuICBdKSxcbiAgW1NUQVRFUy5DT05URU5UX1JFU1VNRURdOiBuZXcgU2V0PEVuZ2luZVN0YXRlPihbXG4gICAgU1RBVEVTLklETEUsXG4gICAgU1RBVEVTLlBMQVlFUl9JTklUSUFMSVpJTkcsXG4gICAgU1RBVEVTLlBMQVlFUl9SRUFEWSxcbiAgICBTVEFURVMuQ09OVEVOVF9QTEFZSU5HLFxuICAgIFNUQVRFUy5BRF9ERVRFQ1RFRCxcbiAgICBTVEFURVMuQURfV0FJVElOR19GT1JfU0tJUCxcbiAgICBTVEFURVMuQURfU0tJUF9BVkFJTEFCTEUsXG4gICAgU1RBVEVTLkVSUk9SXG4gIF0pLFxuICBbU1RBVEVTLlVOU1VQUE9SVEVEXTogbmV3IFNldDxFbmdpbmVTdGF0ZT4oW1xuICAgIFNUQVRFUy5JRExFLFxuICAgIFNUQVRFUy5QTEFZRVJfSU5JVElBTElaSU5HLFxuICAgIFNUQVRFUy5BRF9TS0lQX0FWQUlMQUJMRSxcbiAgICBTVEFURVMuQURfSEFORExJTkcsXG4gICAgU1RBVEVTLkFEX0NPTVBMRVRFRCxcbiAgICBTVEFURVMuQ09OVEVOVF9SRVNVTUVELFxuICAgIFNUQVRFUy5DT05URU5UX1BMQVlJTkcsXG4gICAgU1RBVEVTLkVSUk9SXG4gIF0pLFxuICBbU1RBVEVTLkVSUk9SXTogbmV3IFNldDxFbmdpbmVTdGF0ZT4oW1xuICAgIFNUQVRFUy5JRExFLFxuICAgIFNUQVRFUy5QTEFURk9STV9ERVRFQ1RFRCxcbiAgICBTVEFURVMuUExBWUVSX0lOSVRJQUxJWklORyxcbiAgICBTVEFURVMuUExBWUVSX1JFQURZLFxuICAgIFNUQVRFUy5DT05URU5UX1BMQVlJTkdcbiAgXSlcbn07XG5cbmV4cG9ydCBjbGFzcyBBZFN0YXRlTWFjaGluZSB7XG4gIHByaXZhdGUgc3RhdGU6IEVuZ2luZVN0YXRlID0gU1RBVEVTLklETEU7XG4gIHByaXZhdGUgcHJldmlvdXNTdGF0ZTogRW5naW5lU3RhdGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBlbnRlcmVkQXQgPSBEYXRlLm5vdygpO1xuICBwcml2YXRlIHRyYW5zaXRpb25Db3VudCA9IDA7XG4gIHByaXZhdGUgY29udGV4dDogUmVjb3JkPHN0cmluZywgdW5rbm93bj4gPSB7fTtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBwcml2YXRlIHJlYWRvbmx5IGV2ZW50QnVzPzogRXZlbnRCdXM8RW5naW5lRXZlbnRNYXA+LFxuICAgIHByaXZhdGUgcmVhZG9ubHkgbG9nZ2VyPzogU2NvcGVkTG9nZ2VyXG4gICkge31cblxuICBnZXRTdGF0ZSgpOiBFbmdpbmVTdGF0ZSB7XG4gICAgcmV0dXJuIHRoaXMuc3RhdGU7XG4gIH1cblxuICBnZXRQcmV2aW91c1N0YXRlKCk6IEVuZ2luZVN0YXRlIHwgbnVsbCB7XG4gICAgcmV0dXJuIHRoaXMucHJldmlvdXNTdGF0ZTtcbiAgfVxuXG4gIGdldEVudGVyZWRBdCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmVudGVyZWRBdDtcbiAgfVxuXG4gIGdldENvbnRleHQoKTogUmVjb3JkPHN0cmluZywgdW5rbm93bj4ge1xuICAgIHJldHVybiB7IC4uLnRoaXMuY29udGV4dCB9O1xuICB9XG5cbiAgZ2V0VHJhbnNpdGlvbkNvdW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMudHJhbnNpdGlvbkNvdW50O1xuICB9XG5cbiAgaXNBZEFjdGl2ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gQURfQUNUSVZFX1NUQVRFUy5oYXModGhpcy5zdGF0ZSk7XG4gIH1cblxuICBjYW5UcmFuc2l0aW9uKG5leHRTdGF0ZTogRW5naW5lU3RhdGUpOiBib29sZWFuIHtcbiAgICBpZiAobmV4dFN0YXRlID09PSB0aGlzLnN0YXRlKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIEFMTE9XRURfVFJBTlNJVElPTlNbdGhpcy5zdGF0ZV0/LmhhcyhuZXh0U3RhdGUpID8/IGZhbHNlO1xuICB9XG5cbiAgdHJhbnNpdGlvbihuZXh0U3RhdGU6IEVuZ2luZVN0YXRlLCBuZXh0Q29udGV4dD86IFJlY29yZDxzdHJpbmcsIHVua25vd24+KTogYm9vbGVhbiB7XG4gICAgaWYgKG5leHRTdGF0ZSA9PT0gdGhpcy5zdGF0ZSkge1xuICAgICAgaWYgKG5leHRDb250ZXh0KSB7XG4gICAgICAgIHRoaXMuY29udGV4dCA9IHsgLi4udGhpcy5jb250ZXh0LCAuLi5uZXh0Q29udGV4dCB9O1xuICAgICAgfVxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGlmICghdGhpcy5jYW5UcmFuc2l0aW9uKG5leHRTdGF0ZSkpIHtcbiAgICAgIHRoaXMubG9nZ2VyPy5kZWJ1ZyhgQmxvY2tlZCBpbnZhbGlkIHRyYW5zaXRpb246ICR7dGhpcy5zdGF0ZX0gLT4gJHtuZXh0U3RhdGV9YCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY29uc3QgZnJvbSA9IHRoaXMuc3RhdGU7XG4gICAgdGhpcy5wcmV2aW91c1N0YXRlID0gZnJvbTtcbiAgICB0aGlzLnN0YXRlID0gbmV4dFN0YXRlO1xuICAgIHRoaXMuZW50ZXJlZEF0ID0gRGF0ZS5ub3coKTtcbiAgICB0aGlzLnRyYW5zaXRpb25Db3VudCArPSAxO1xuICAgIHRoaXMuY29udGV4dCA9IG5leHRDb250ZXh0ID8geyAuLi5uZXh0Q29udGV4dCB9IDoge307XG5cbiAgICB0aGlzLmxvZ2dlcj8uZGVidWcoYFN0YXRlIHRyYW5zaXRpb246ICR7ZnJvbX0gLT4gJHtuZXh0U3RhdGV9YCk7XG5cbiAgICB0aGlzLmV2ZW50QnVzPy5lbWl0KCdzdGF0ZTpjaGFuZ2UnLCB7XG4gICAgICBmcm9tLFxuICAgICAgdG86IG5leHRTdGF0ZSxcbiAgICAgIGVudGVyZWRBdDogdGhpcy5lbnRlcmVkQXQsXG4gICAgICB0cmFuc2l0aW9uQ291bnQ6IHRoaXMudHJhbnNpdGlvbkNvdW50LFxuICAgICAgY29udGV4dDogeyAuLi50aGlzLmNvbnRleHQgfVxuICAgIH0pO1xuXG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICByZXNldChyZWFzb24/OiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zdGF0ZSA9PT0gU1RBVEVTLklETEUpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBmcm9tID0gdGhpcy5zdGF0ZTtcbiAgICB0aGlzLnByZXZpb3VzU3RhdGUgPSBmcm9tO1xuICAgIHRoaXMuc3RhdGUgPSBTVEFURVMuSURMRTtcbiAgICB0aGlzLmVudGVyZWRBdCA9IERhdGUubm93KCk7XG4gICAgdGhpcy50cmFuc2l0aW9uQ291bnQgKz0gMTtcbiAgICB0aGlzLmNvbnRleHQgPSByZWFzb24gPyB7IHJlYXNvbiB9IDoge307XG4gICAgdGhpcy5ldmVudEJ1cz8uZW1pdCgnc3RhdGU6Y2hhbmdlJywge1xuICAgICAgZnJvbSxcbiAgICAgIHRvOiBTVEFURVMuSURMRSxcbiAgICAgIGVudGVyZWRBdDogdGhpcy5lbnRlcmVkQXQsXG4gICAgICB0cmFuc2l0aW9uQ291bnQ6IHRoaXMudHJhbnNpdGlvbkNvdW50LFxuICAgICAgY29udGV4dDogeyAuLi50aGlzLmNvbnRleHQgfVxuICAgIH0pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IE1pbmltYWwgU2hhZG93LURPTSBQbGF5ZXIgU3RhdHVzIFBpbGxcbiAqL1xuXG5leHBvcnQgaW50ZXJmYWNlIE92ZXJsYXlPcHRpb25zIHtcbiAgbWVzc2FnZTogc3RyaW5nO1xuICBjb3VudGRvd25TZWNvbmRzPzogbnVtYmVyIHwgbnVsbDtcbiAgdmFyaWFudD86ICdkZWZhdWx0JyB8ICdza2lwcGVkJyB8ICdtdXRlZCcgfCAndW5zdXBwb3J0ZWQnO1xufVxuXG5leHBvcnQgY2xhc3MgT3ZlcmxheUNvbnRyb2xsZXIge1xuICBwcml2YXRlIGhvc3RFbDogSFRNTERpdkVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwaWxsRWw6IEhUTUxEaXZFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFiZWxFbDogSFRNTFNwYW5FbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdGltZXJFbDogSFRNTFNwYW5FbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZG90RWw6IEhUTUxTcGFuRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGN1cnJlbnRDb250YWluZXI6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdmlzaWJsZSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgYnVpbGRTdHlsZXMoKTogc3RyaW5nIHtcbiAgICByZXR1cm4gYFxuICAgICAgOmhvc3Qge1xuICAgICAgICBhbGw6IGluaXRpYWw7XG4gICAgICAgIHBvc2l0aW9uOiBhYnNvbHV0ZTtcbiAgICAgICAgdG9wOiAxNnB4O1xuICAgICAgICByaWdodDogMTZweDtcbiAgICAgICAgei1pbmRleDogMjE0NzQ4MzY0MDtcbiAgICAgICAgcG9pbnRlci1ldmVudHM6IG5vbmU7XG4gICAgICAgIGZvbnQtZmFtaWx5OiAtYXBwbGUtc3lzdGVtLCBCbGlua01hY1N5c3RlbUZvbnQsIFwiSW50ZXJcIiwgXCJTZWdvZSBVSVwiLCBSb2JvdG8sIHNhbnMtc2VyaWY7XG4gICAgICB9XG4gICAgICA6aG9zdChbZGF0YS1maXhlZD1cInRydWVcIl0pIHtcbiAgICAgICAgcG9zaXRpb246IGZpeGVkO1xuICAgICAgICBib3R0b206IDI0cHg7XG4gICAgICAgIHJpZ2h0OiAyNHB4O1xuICAgICAgICB0b3A6IGF1dG87XG4gICAgICB9XG4gICAgICAucGlsbCB7XG4gICAgICAgIGRpc3BsYXk6IGlubGluZS1mbGV4O1xuICAgICAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgICAgICBnYXA6IDhweDtcbiAgICAgICAgcGFkZGluZzogN3B4IDEycHg7XG4gICAgICAgIGJvcmRlci1yYWRpdXM6IDk5OXB4O1xuICAgICAgICBiYWNrZ3JvdW5kOiByZ2JhKDExLCAxNSwgMjYsIDAuODgpO1xuICAgICAgICBib3JkZXI6IDFweCBzb2xpZCByZ2JhKDE0OCwgMTYzLCAxODQsIDAuMjQpO1xuICAgICAgICBib3gtc2hhZG93OiAwIDhweCAyNHB4IHJnYmEoMCwgMCwgMCwgMC40NSk7XG4gICAgICAgIGJhY2tkcm9wLWZpbHRlcjogYmx1cigxMHB4KTtcbiAgICAgICAgLXdlYmtpdC1iYWNrZHJvcC1maWx0ZXI6IGJsdXIoMTBweCk7XG4gICAgICAgIGNvbG9yOiAjZjFmNWY5O1xuICAgICAgICBmb250LXNpemU6IDEycHg7XG4gICAgICAgIGZvbnQtd2VpZ2h0OiA1MDA7XG4gICAgICAgIGxpbmUtaGVpZ2h0OiAxO1xuICAgICAgICBvcGFjaXR5OiAwO1xuICAgICAgICB0cmFuc2Zvcm06IHRyYW5zbGF0ZVkoLTRweCkgc2NhbGUoMC45OCk7XG4gICAgICAgIHRyYW5zaXRpb246IG9wYWNpdHkgMTYwbXMgZWFzZSwgdHJhbnNmb3JtIDE2MG1zIGVhc2U7XG4gICAgICAgIHVzZXItc2VsZWN0OiBub25lO1xuICAgICAgfVxuICAgICAgLnBpbGwudmlzaWJsZSB7XG4gICAgICAgIG9wYWNpdHk6IDE7XG4gICAgICAgIHRyYW5zZm9ybTogdHJhbnNsYXRlWSgwKSBzY2FsZSgxKTtcbiAgICAgIH1cbiAgICAgIC5kb3Qge1xuICAgICAgICB3aWR0aDogN3B4O1xuICAgICAgICBoZWlnaHQ6IDdweDtcbiAgICAgICAgYm9yZGVyLXJhZGl1czogNTAlO1xuICAgICAgICBiYWNrZ3JvdW5kOiAjMzhiZGY4O1xuICAgICAgICBib3gtc2hhZG93OiAwIDAgOHB4IHJnYmEoNTYsIDE4OSwgMjQ4LCAwLjgpO1xuICAgICAgICBmbGV4LXNocmluazogMDtcbiAgICAgIH1cbiAgICAgIC5kb3Quc2tpcHBlZCB7XG4gICAgICAgIGJhY2tncm91bmQ6ICMzNGQzOTk7XG4gICAgICAgIGJveC1zaGFkb3c6IDAgMCA4cHggcmdiYSg1MiwgMjExLCAxNTMsIDAuODUpO1xuICAgICAgfVxuICAgICAgLmRvdC5tdXRlZCB7XG4gICAgICAgIGJhY2tncm91bmQ6ICNhNzhiZmE7XG4gICAgICAgIGJveC1zaGFkb3c6IDAgMCA4cHggcmdiYSgxNjcsIDEzOSwgMjUwLCAwLjg1KTtcbiAgICAgIH1cbiAgICAgIC5kb3QudW5zdXBwb3J0ZWQge1xuICAgICAgICBiYWNrZ3JvdW5kOiAjZmJiZjI0O1xuICAgICAgICBib3gtc2hhZG93OiAwIDAgOHB4IHJnYmEoMjUxLCAxOTEsIDM2LCAwLjg1KTtcbiAgICAgIH1cbiAgICAgIC5sYWJlbCB7XG4gICAgICAgIHdoaXRlLXNwYWNlOiBub3dyYXA7XG4gICAgICB9XG4gICAgICAudGltZXIge1xuICAgICAgICBjb2xvcjogIzk0YTNiODtcbiAgICAgICAgZm9udC12YXJpYW50LW51bWVyaWM6IHRhYnVsYXItbnVtcztcbiAgICAgICAgcGFkZGluZy1sZWZ0OiA2cHg7XG4gICAgICAgIGJvcmRlci1sZWZ0OiAxcHggc29saWQgcmdiYSgxNDgsIDE2MywgMTg0LCAwLjIyKTtcbiAgICAgIH1cbiAgICAgIC50aW1lcjplbXB0eSB7XG4gICAgICAgIGRpc3BsYXk6IG5vbmU7XG4gICAgICB9XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVzb2x2ZU1vdW50VGFyZ2V0KGNvbnRhaW5lcjogSFRNTEVsZW1lbnQgfCBudWxsIHwgdW5kZWZpbmVkKTogeyBtb3VudFRhcmdldDogSFRNTEVsZW1lbnQ7IHVzZUZpeGVkOiBib29sZWFuIH0ge1xuICAgIGlmIChjb250YWluZXIgJiYgY29udGFpbmVyLmlzQ29ubmVjdGVkICYmIGNvbnRhaW5lci50YWdOYW1lICE9PSAnVklERU8nICYmIGNvbnRhaW5lciAhPT0gZG9jdW1lbnQuYm9keSkge1xuICAgICAgaWYgKHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHR5cGVvZiB3aW5kb3cuZ2V0Q29tcHV0ZWRTdHlsZSA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICBjb25zdCBwb3MgPSB3aW5kb3cuZ2V0Q29tcHV0ZWRTdHlsZShjb250YWluZXIpLnBvc2l0aW9uO1xuICAgICAgICBpZiAocG9zID09PSAncmVsYXRpdmUnIHx8IHBvcyA9PT0gJ2Fic29sdXRlJyB8fCBwb3MgPT09ICdmaXhlZCcgfHwgcG9zID09PSAnc3RpY2t5Jykge1xuICAgICAgICAgIHJldHVybiB7IG1vdW50VGFyZ2V0OiBjb250YWluZXIsIHVzZUZpeGVkOiBmYWxzZSB9O1xuICAgICAgICB9XG4gICAgICAgIGxldCBwYXJlbnQgPSBjb250YWluZXIucGFyZW50RWxlbWVudDtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyICYmIHBhcmVudCAmJiBwYXJlbnQgIT09IGRvY3VtZW50LmJvZHk7IGkrKykge1xuICAgICAgICAgIGNvbnN0IHBQb3MgPSB3aW5kb3cuZ2V0Q29tcHV0ZWRTdHlsZShwYXJlbnQpLnBvc2l0aW9uO1xuICAgICAgICAgIGlmIChwUG9zID09PSAncmVsYXRpdmUnIHx8IHBQb3MgPT09ICdhYnNvbHV0ZScgfHwgcFBvcyA9PT0gJ2ZpeGVkJyB8fCBwUG9zID09PSAnc3RpY2t5Jykge1xuICAgICAgICAgICAgcmV0dXJuIHsgbW91bnRUYXJnZXQ6IHBhcmVudCwgdXNlRml4ZWQ6IGZhbHNlIH07XG4gICAgICAgICAgfVxuICAgICAgICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnRFbGVtZW50O1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4geyBtb3VudFRhcmdldDogY29udGFpbmVyLCB1c2VGaXhlZDogZmFsc2UgfTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHsgbW91bnRUYXJnZXQ6IGRvY3VtZW50LmJvZHksIHVzZUZpeGVkOiB0cnVlIH07XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZU1vdW50ZWQoY29udGFpbmVyOiBIVE1MRWxlbWVudCB8IG51bGwgfCB1bmRlZmluZWQpOiBib29sZWFuIHtcbiAgICBpZiAodHlwZW9mIGRvY3VtZW50ID09PSAndW5kZWZpbmVkJyB8fCAhZG9jdW1lbnQuYm9keSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHsgbW91bnRUYXJnZXQsIHVzZUZpeGVkIH0gPSB0aGlzLnJlc29sdmVNb3VudFRhcmdldChjb250YWluZXIpO1xuXG4gICAgaWYgKHRoaXMuaG9zdEVsICYmIHRoaXMuaG9zdEVsLmlzQ29ubmVjdGVkICYmIHRoaXMuY3VycmVudENvbnRhaW5lciA9PT0gbW91bnRUYXJnZXQpIHtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIHRoaXMuZGVzdHJveSgpO1xuXG4gICAgY29uc3QgaG9zdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGhvc3Quc2V0QXR0cmlidXRlKCdkYXRhLXN0cmVhbXNoaWVsZC1vdmVybGF5JywgJ3RydWUnKTtcbiAgICBob3N0LmNsYXNzTmFtZSA9ICdzdHJlYW1zaGllbGQtb3ZlcmxheS1ob3N0JztcbiAgICBpZiAodXNlRml4ZWQpIGhvc3Quc2V0QXR0cmlidXRlKCdkYXRhLWZpeGVkJywgJ3RydWUnKTtcblxuICAgIGNvbnN0IHBpbGwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBwaWxsLmNsYXNzTmFtZSA9ICdwaWxsJztcbiAgICBjb25zdCBkb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgZG90LmNsYXNzTmFtZSA9ICdkb3QnO1xuICAgIGNvbnN0IGxhYmVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgIGxhYmVsLmNsYXNzTmFtZSA9ICdsYWJlbCc7XG4gICAgY29uc3QgdGltZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgdGltZXIuY2xhc3NOYW1lID0gJ3RpbWVyJztcbiAgICBwaWxsLmFwcGVuZChkb3QsIGxhYmVsLCB0aW1lcik7XG5cbiAgICBpZiAodHlwZW9mIGhvc3QuYXR0YWNoU2hhZG93ID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICBjb25zdCBzaGFkb3cgPSBob3N0LmF0dGFjaFNoYWRvdyh7IG1vZGU6ICdvcGVuJyB9KTtcbiAgICAgIGNvbnN0IHN0eWxlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3R5bGUnKTtcbiAgICAgIHN0eWxlLnRleHRDb250ZW50ID0gdGhpcy5idWlsZFN0eWxlcygpO1xuICAgICAgc2hhZG93LmFwcGVuZChzdHlsZSwgcGlsbCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGhvc3QuYXBwZW5kQ2hpbGQocGlsbCk7XG4gICAgfVxuXG4gICAgbW91bnRUYXJnZXQuYXBwZW5kQ2hpbGQoaG9zdCk7XG4gICAgdGhpcy5ob3N0RWwgPSBob3N0O1xuICAgIHRoaXMucGlsbEVsID0gcGlsbDtcbiAgICB0aGlzLmRvdEVsID0gZG90O1xuICAgIHRoaXMubGFiZWxFbCA9IGxhYmVsO1xuICAgIHRoaXMudGltZXJFbCA9IHRpbWVyO1xuICAgIHRoaXMuY3VycmVudENvbnRhaW5lciA9IG1vdW50VGFyZ2V0O1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBmb3JtYXRDb3VudGRvd24oc2Vjb25kczogbnVtYmVyIHwgbnVsbCB8IHVuZGVmaW5lZCk6IHN0cmluZyB7XG4gICAgaWYgKHR5cGVvZiBzZWNvbmRzICE9PSAnbnVtYmVyJyB8fCAhTnVtYmVyLmlzRmluaXRlKHNlY29uZHMpIHx8IHNlY29uZHMgPD0gMCkgcmV0dXJuICcnO1xuICAgIGNvbnN0IHJvdW5kZWQgPSBNYXRoLmNlaWwoc2Vjb25kcyk7XG4gICAgaWYgKHJvdW5kZWQgPj0gNjApIHtcbiAgICAgIGNvbnN0IG0gPSBNYXRoLmZsb29yKHJvdW5kZWQgLyA2MCk7XG4gICAgICBjb25zdCBzID0gU3RyaW5nKHJvdW5kZWQgJSA2MCkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICAgIHJldHVybiBgJHttfToke3N9YDtcbiAgICB9XG4gICAgcmV0dXJuIGAke3JvdW5kZWR9c2A7XG4gIH1cblxuICBzaG93KGNvbnRhaW5lcjogSFRNTEVsZW1lbnQgfCBudWxsIHwgdW5kZWZpbmVkLCBvcHRpb25zOiBPdmVybGF5T3B0aW9ucyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5lbnN1cmVNb3VudGVkKGNvbnRhaW5lcikpIHJldHVybjtcbiAgICBpZiAoIXRoaXMucGlsbEVsIHx8ICF0aGlzLmxhYmVsRWwgfHwgIXRoaXMudGltZXJFbCB8fCAhdGhpcy5kb3RFbCkgcmV0dXJuO1xuXG4gICAgdGhpcy5sYWJlbEVsLnRleHRDb250ZW50ID0gb3B0aW9ucy5tZXNzYWdlO1xuICAgIHRoaXMudGltZXJFbC50ZXh0Q29udGVudCA9IHRoaXMuZm9ybWF0Q291bnRkb3duKG9wdGlvbnMuY291bnRkb3duU2Vjb25kcyk7XG4gICAgdGhpcy5kb3RFbC5jbGFzc05hbWUgPSAnZG90JztcbiAgICBpZiAob3B0aW9ucy52YXJpYW50ICYmIG9wdGlvbnMudmFyaWFudCAhPT0gJ2RlZmF1bHQnKSB7XG4gICAgICB0aGlzLmRvdEVsLmNsYXNzTGlzdC5hZGQob3B0aW9ucy52YXJpYW50KTtcbiAgICB9XG4gICAgdGhpcy5waWxsRWwuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIHRoaXMudmlzaWJsZSA9IHRydWU7XG4gIH1cblxuICBoaWRlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy52aXNpYmxlICYmICF0aGlzLmhvc3RFbCkgcmV0dXJuO1xuICAgIHRoaXMucGlsbEVsPy5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdGhpcy52aXNpYmxlID0gZmFsc2U7XG4gIH1cblxuICBkZXN0cm95KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmhvc3RFbD8ucGFyZW50Tm9kZSkge1xuICAgICAgdGhpcy5ob3N0RWwucGFyZW50Tm9kZS5yZW1vdmVDaGlsZCh0aGlzLmhvc3RFbCk7XG4gICAgfVxuICAgIHRoaXMuaG9zdEVsID0gbnVsbDtcbiAgICB0aGlzLnBpbGxFbCA9IG51bGw7XG4gICAgdGhpcy5kb3RFbCA9IG51bGw7XG4gICAgdGhpcy5sYWJlbEVsID0gbnVsbDtcbiAgICB0aGlzLnRpbWVyRWwgPSBudWxsO1xuICAgIHRoaXMuY3VycmVudENvbnRhaW5lciA9IG51bGw7XG4gICAgdGhpcy52aXNpYmxlID0gZmFsc2U7XG4gIH1cblxuICBpc1Zpc2libGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMudmlzaWJsZTtcbiAgfVxufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBQbGF5YmFjayBTdGF0ZSAmIEF1ZGlvIFJlc3RvcmF0aW9uIE1hbmFnZXJcbiAqL1xuaW1wb3J0IHR5cGUgeyBQbGF5YmFja1NuYXBzaG90LCBQbGF5ZXJNYW5hZ2VyQXBpIH0gZnJvbSAnLi4vc2hhcmVkL3R5cGVzJztcbmltcG9ydCB0eXBlIHsgU2NvcGVkTG9nZ2VyIH0gZnJvbSAnLi4vdXRpbHMvbG9nZ2VyJztcblxuZXhwb3J0IGNsYXNzIFBsYXllck1hbmFnZXIgaW1wbGVtZW50cyBQbGF5ZXJNYW5hZ2VyQXBpIHtcbiAgcHJpdmF0ZSBzbmFwc2hvdDogUGxheWJhY2tTbmFwc2hvdCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFwcGxpZWRNdXRlID0gZmFsc2U7XG4gIHByaXZhdGUgYXBwbGllZE11dGVBdCA9IDA7XG4gIHByaXZhdGUgc3VwcHJlc3NpbmdXYXRjaGVyID0gZmFsc2U7XG4gIHByaXZhdGUgYXBwbGllZFNwZWVkVXAgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhcHBsaWVkUmF0ZTogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdXNlck92ZXJyb2RlTXV0ZSA9IGZhbHNlO1xuICBwcml2YXRlIHRyYWNrZWRWaWRlbzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHZvbHVtZUxpc3RlbmVyOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3Rvcihwcml2YXRlIHJlYWRvbmx5IGxvZ2dlcj86IFNjb3BlZExvZ2dlcikge31cblxuICBwcml2YXRlIGF0dGFjaE92ZXJyaWRlV2F0Y2hlcih2aWRlbzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmRldGFjaE92ZXJyaWRlV2F0Y2hlcigpO1xuICAgIGlmICghdmlkZW8gfHwgdHlwZW9mIHZpZGVvLmFkZEV2ZW50TGlzdGVuZXIgIT09ICdmdW5jdGlvbicpIHJldHVybjtcbiAgICB0aGlzLnRyYWNrZWRWaWRlbyA9IHZpZGVvO1xuICAgIHRoaXMudm9sdW1lTGlzdGVuZXIgPSAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdXBwcmVzc2luZ1dhdGNoZXIpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLmFwcGxpZWRNdXRlICYmIHRoaXMudHJhY2tlZFZpZGVvICYmIHRoaXMudHJhY2tlZFZpZGVvLm11dGVkID09PSBmYWxzZSkge1xuICAgICAgICBjb25zdCBuYXZBbnkgPSB0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJ1xuICAgICAgICAgID8gKG5hdmlnYXRvciBhcyBOYXZpZ2F0b3IgJiB7IHVzZXJBY3RpdmF0aW9uPzogeyBpc0FjdGl2ZTogYm9vbGVhbiB9IH0pXG4gICAgICAgICAgOiBudWxsO1xuICAgICAgICBjb25zdCB1c2VyVHJpZ2dlcmVkID1cbiAgICAgICAgICBuYXZBbnkgJiYgdHlwZW9mIG5hdkFueS51c2VyQWN0aXZhdGlvbj8uaXNBY3RpdmUgPT09ICdib29sZWFuJ1xuICAgICAgICAgICAgPyBuYXZBbnkudXNlckFjdGl2YXRpb24uaXNBY3RpdmUgJiYgRGF0ZS5ub3coKSAtIHRoaXMuYXBwbGllZE11dGVBdCA+IDUwMFxuICAgICAgICAgICAgOiB0cnVlO1xuICAgICAgICBpZiAoIXVzZXJUcmlnZ2VyZWQpIHtcbiAgICAgICAgICAvLyBQbGF5ZXIgc2NyaXB0cyAoZS5nLiBZb3VUdWJlIGFkIGluaXQpIHVubXV0ZWQgcHJvZ3JhbW1hdGljYWxseTsgcmUtbXV0ZSB3aXRob3V0IGxvY2tpbmcgb3ZlcnJpZGVcbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdGhpcy50cmFja2VkVmlkZW8ubXV0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5sb2dnZXI/LmRlYnVnKCdQcmVzZXJ2ZWQgYWQgbXV0ZSBhZ2FpbnN0IG5vbi11c2VyIHBsYXllciB2b2x1bWVjaGFuZ2UnKTtcbiAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgIC8vIElnbm9yZVxuICAgICAgICAgIH1cbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy51c2VyT3ZlcnJvZGVNdXRlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hcHBsaWVkTXV0ZSA9IGZhbHNlO1xuICAgICAgICB0aGlzLmxvZ2dlcj8uZGVidWcoJ1VzZXIgdW5tdXRlZCBkdXJpbmcgYWQ7IHByZXNlcnZpbmcgdXNlciBjaG9pY2UnKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIHZpZGVvLmFkZEV2ZW50TGlzdGVuZXIoJ3ZvbHVtZWNoYW5nZScsIHRoaXMudm9sdW1lTGlzdGVuZXIsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZGV0YWNoT3ZlcnJpZGVXYXRjaGVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRyYWNrZWRWaWRlbyAmJiB0aGlzLnZvbHVtZUxpc3RlbmVyICYmIHR5cGVvZiB0aGlzLnRyYWNrZWRWaWRlby5yZW1vdmVFdmVudExpc3RlbmVyID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICB0cnkge1xuICAgICAgICB0aGlzLnRyYWNrZWRWaWRlby5yZW1vdmVFdmVudExpc3RlbmVyKCd2b2x1bWVjaGFuZ2UnLCB0aGlzLnZvbHVtZUxpc3RlbmVyKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBFbGVtZW50IG1heSBhbHJlYWR5IGJlIGRldGFjaGVkXG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMudHJhY2tlZFZpZGVvID0gbnVsbDtcbiAgICB0aGlzLnZvbHVtZUxpc3RlbmVyID0gbnVsbDtcbiAgfVxuXG4gIGNhcHR1cmUodmlkZW86IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsKTogUGxheWJhY2tTbmFwc2hvdCB8IG51bGwge1xuICAgIGlmICh0aGlzLnNuYXBzaG90IHx8ICF2aWRlbykgcmV0dXJuIHRoaXMuc25hcHNob3Q7XG4gICAgdGhpcy5zbmFwc2hvdCA9IHtcbiAgICAgIG11dGVkOiBCb29sZWFuKHZpZGVvLm11dGVkKSxcbiAgICAgIHZvbHVtZTogdHlwZW9mIHZpZGVvLnZvbHVtZSA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHZpZGVvLnZvbHVtZSkgPyB2aWRlby52b2x1bWUgOiAxLFxuICAgICAgcGxheWJhY2tSYXRlOlxuICAgICAgICB0eXBlb2YgdmlkZW8ucGxheWJhY2tSYXRlID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUodmlkZW8ucGxheWJhY2tSYXRlKSAmJiB2aWRlby5wbGF5YmFja1JhdGUgPiAwXG4gICAgICAgICAgPyB2aWRlby5wbGF5YmFja1JhdGVcbiAgICAgICAgICA6IDEsXG4gICAgICBjYXB0dXJlZEF0OiBEYXRlLm5vdygpXG4gICAgfTtcbiAgICB0aGlzLmFwcGxpZWRNdXRlID0gZmFsc2U7XG4gICAgdGhpcy5hcHBsaWVkU3BlZWRVcCA9IGZhbHNlO1xuICAgIHRoaXMuYXBwbGllZFJhdGUgPSBudWxsO1xuICAgIHRoaXMudXNlck92ZXJyb2RlTXV0ZSA9IGZhbHNlO1xuICAgIHRoaXMubG9nZ2VyPy5kZWJ1ZygnQ2FwdHVyZWQgcHJlLWFkIHBsYXliYWNrIHNuYXBzaG90JywgdGhpcy5zbmFwc2hvdCk7XG4gICAgcmV0dXJuIHRoaXMuc25hcHNob3Q7XG4gIH1cblxuICBhcHBseU11dGUodmlkZW86IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsKTogYm9vbGVhbiB7XG4gICAgaWYgKCF2aWRlbyB8fCB0aGlzLnVzZXJPdmVycm9kZU11dGUpIHJldHVybiBmYWxzZTtcbiAgICBpZiAoIXRoaXMuc25hcHNob3QpIHRoaXMuY2FwdHVyZSh2aWRlbyk7XG5cbiAgICBpZiAodGhpcy50cmFja2VkVmlkZW8gIT09IHZpZGVvKSB7XG4gICAgICB0aGlzLmF0dGFjaE92ZXJyaWRlV2F0Y2hlcih2aWRlbyk7XG4gICAgfVxuXG4gICAgaWYgKHZpZGVvLm11dGVkKSB7XG4gICAgICByZXR1cm4gdGhpcy5hcHBsaWVkTXV0ZTtcbiAgICB9XG5cbiAgICB0cnkge1xuICAgICAgdmlkZW8ubXV0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hcHBsaWVkTXV0ZSA9IHRydWU7XG4gICAgICB0aGlzLmFwcGxpZWRNdXRlQXQgPSBEYXRlLm5vdygpO1xuICAgICAgdGhpcy5sb2dnZXI/LmRlYnVnKCdBcHBsaWVkIG11dGUgZmFsbGJhY2sgZHVyaW5nIGFkJyk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgIHRoaXMubG9nZ2VyPy53YXJuKCdGYWlsZWQgYXBwbHlpbmcgbXV0ZSBmYWxsYmFjaycsIGVycik7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgYXBwbHlTcGVlZFVwKHZpZGVvOiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCwgdGFyZ2V0UmF0ZTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKCF2aWRlbykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICghdGhpcy5zbmFwc2hvdCkgdGhpcy5jYXB0dXJlKHZpZGVvKTtcblxuICAgIGNvbnN0IHJlcXVlc3RlZCA9IE1hdGgubWluKDE2LjAsIE1hdGgubWF4KDEuMjUsIE51bWJlcih0YXJnZXRSYXRlKSB8fCAxNi4wKSk7XG4gICAgaWYgKE1hdGguYWJzKCh2aWRlby5wbGF5YmFja1JhdGUgfHwgMSkgLSByZXF1ZXN0ZWQpIDwgMC4wNSkge1xuICAgICAgdGhpcy5hcHBsaWVkU3BlZWRVcCA9IHRydWU7XG4gICAgICB0aGlzLmFwcGxpZWRSYXRlID0gdmlkZW8ucGxheWJhY2tSYXRlO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgLy8gU3RlcCBkb3duIGdyYWNlZnVsbHkgaWYgRFJNIG9yIG1lZGlhIHBpcGVsaW5lIHJlamVjdHMgaGlnaGVyIHBsYXliYWNrUmF0ZVxuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBbcmVxdWVzdGVkLCAxNiwgMTIsIDgsIDQsIDIsIDEuNV0uZmlsdGVyKFxuICAgICAgKHIsIGlkeCwgYXJyKSA9PiByIDw9IHJlcXVlc3RlZCArIDAuMDEgJiYgYXJyLmluZGV4T2YocikgPT09IGlkeFxuICAgICk7XG5cbiAgICBmb3IgKGNvbnN0IGNhbmRpZGF0ZSBvZiBjYW5kaWRhdGVzKSB7XG4gICAgICB0cnkge1xuICAgICAgICB2aWRlby5wbGF5YmFja1JhdGUgPSBjYW5kaWRhdGU7XG4gICAgICAgIGlmIChNYXRoLmFicyh2aWRlby5wbGF5YmFja1JhdGUgLSBjYW5kaWRhdGUpIDwgMC4yNSAmJiB2aWRlby5wbGF5YmFja1JhdGUgPiAxLjE1KSB7XG4gICAgICAgICAgdGhpcy5hcHBsaWVkU3BlZWRVcCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5hcHBsaWVkUmF0ZSA9IHZpZGVvLnBsYXliYWNrUmF0ZTtcbiAgICAgICAgICB0aGlzLmxvZ2dlcj8uZGVidWcoYEFjY2VsZXJhdGVkIGFkIHBsYXliYWNrIHRvICR7dmlkZW8ucGxheWJhY2tSYXRlfXhgKTtcbiAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIFRyeSBuZXh0IGxvd2VyIHN1cHBvcnRlZCByYXRlXG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5sb2dnZXI/Lndhcm4oJ1BsYXliYWNrIHJhdGUgYWRqdXN0bWVudCByZWplY3RlZCBieSBtZWRpYSBwaXBlbGluZScpO1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlTbmFwc2hvdFZhbHVlcyh0YXJnZXQ6IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsLCBzYXZlZDogUGxheWJhY2tTbmFwc2hvdCwgYXBwbHlNdXRlOiBib29sZWFuLCBhcHBseVNwZWVkOiBib29sZWFuKTogYm9vbGVhbiB7XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybiBmYWxzZTtcbiAgICBsZXQgcmVzdG9yZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN1cHByZXNzaW5nV2F0Y2hlciA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChhcHBseU11dGUpIHtcbiAgICAgICAgdGFyZ2V0Lm11dGVkID0gc2F2ZWQubXV0ZWQ7XG4gICAgICAgIGlmICghc2F2ZWQubXV0ZWQgJiYgdGFyZ2V0LnZvbHVtZSA9PT0gMCAmJiBzYXZlZC52b2x1bWUgPiAwKSB7XG4gICAgICAgICAgdGFyZ2V0LnZvbHVtZSA9IHNhdmVkLnZvbHVtZTtcbiAgICAgICAgfVxuICAgICAgICByZXN0b3JlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAoYXBwbHlTcGVlZCkge1xuICAgICAgICB0YXJnZXQucGxheWJhY2tSYXRlID0gc2F2ZWQucGxheWJhY2tSYXRlO1xuICAgICAgICByZXN0b3JlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICB0aGlzLmxvZ2dlcj8ud2FybignUGFydGlhbCBmYWlsdXJlIHJlc3RvcmluZyBwbGF5YmFjayBzdGF0ZScsIGVycik7XG4gICAgfSBmaW5hbGx5IHtcbiAgICAgIHRoaXMuc3VwcHJlc3NpbmdXYXRjaGVyID0gZmFsc2U7XG4gICAgfVxuICAgIHJldHVybiByZXN0b3JlZDtcbiAgfVxuXG4gIGdldFJlc3RvcmVJbmZvKCk6IHsgc25hcHNob3Q6IFBsYXliYWNrU25hcHNob3Q7IGFwcGxpZWRNdXRlOiBib29sZWFuOyBhcHBsaWVkU3BlZWRVcDogYm9vbGVhbjsgdXNlck92ZXJyb2RlTXV0ZTogYm9vbGVhbiB9IHwgbnVsbCB7XG4gICAgaWYgKCF0aGlzLnNuYXBzaG90KSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4ge1xuICAgICAgc25hcHNob3Q6IHsgLi4udGhpcy5zbmFwc2hvdCB9LFxuICAgICAgYXBwbGllZE11dGU6IHRoaXMuYXBwbGllZE11dGUsXG4gICAgICBhcHBsaWVkU3BlZWRVcDogdGhpcy5hcHBsaWVkU3BlZWRVcCxcbiAgICAgIHVzZXJPdmVycm9kZU11dGU6IHRoaXMudXNlck92ZXJyb2RlTXV0ZVxuICAgIH07XG4gIH1cblxuICBhcHBseVNhdmVkQXVkaW8odGFyZ2V0OiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCwgc2F2ZWQ6IFBsYXliYWNrU25hcHNob3QpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hcHBseVNuYXBzaG90VmFsdWVzKHRhcmdldCwgc2F2ZWQsIHRydWUsIHRydWUpO1xuICB9XG5cbiAgcmVzdG9yZU1lZGlhT25seSh2aWRlbzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy50cmFja2VkVmlkZW8gJiYgdGhpcy50cmFja2VkVmlkZW8gPT09IHZpZGVvKSB7XG4gICAgICB0aGlzLmRldGFjaE92ZXJyaWRlV2F0Y2hlcigpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuc25hcHNob3QpIHJldHVybiBmYWxzZTtcbiAgICByZXR1cm4gdGhpcy5hcHBseVNuYXBzaG90VmFsdWVzKFxuICAgICAgdmlkZW8sXG4gICAgICB0aGlzLnNuYXBzaG90LFxuICAgICAgdGhpcy5hcHBsaWVkTXV0ZSAmJiAhdGhpcy51c2VyT3ZlcnJvZGVNdXRlLFxuICAgICAgdGhpcy5hcHBsaWVkU3BlZWRVcFxuICAgICk7XG4gIH1cblxuICByZXN0b3JlKHZpZGVvOiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuZGV0YWNoT3ZlcnJpZGVXYXRjaGVyKCk7XG4gICAgaWYgKCF0aGlzLnNuYXBzaG90KSB7XG4gICAgICB0aGlzLmFwcGxpZWRNdXRlID0gZmFsc2U7XG4gICAgICB0aGlzLmFwcGxpZWRTcGVlZFVwID0gZmFsc2U7XG4gICAgICB0aGlzLmFwcGxpZWRSYXRlID0gbnVsbDtcbiAgICAgIHRoaXMudXNlck92ZXJyb2RlTXV0ZSA9IGZhbHNlO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IHRhcmdldCA9IHZpZGVvIHx8IHRoaXMudHJhY2tlZFZpZGVvO1xuICAgIGNvbnN0IHNhdmVkID0gdGhpcy5zbmFwc2hvdDtcbiAgICBjb25zdCByZXN0b3JlZCA9IHRoaXMuYXBwbHlTbmFwc2hvdFZhbHVlcyhcbiAgICAgIHRhcmdldCxcbiAgICAgIHNhdmVkLFxuICAgICAgdGhpcy5hcHBsaWVkTXV0ZSAmJiAhdGhpcy51c2VyT3ZlcnJvZGVNdXRlLFxuICAgICAgdGhpcy5hcHBsaWVkU3BlZWRVcFxuICAgICk7XG5cbiAgICBpZiAocmVzdG9yZWQpIHtcbiAgICAgIHRoaXMubG9nZ2VyPy5kZWJ1ZygnUmVzdG9yZWQgcGxheWJhY2sgc3RhdGUgYWZ0ZXIgYWQgYnJlYWsnLCBzYXZlZCk7XG4gICAgfVxuXG4gICAgdGhpcy5zbmFwc2hvdCA9IG51bGw7XG4gICAgdGhpcy5hcHBsaWVkTXV0ZSA9IGZhbHNlO1xuICAgIHRoaXMuYXBwbGllZFNwZWVkVXAgPSBmYWxzZTtcbiAgICB0aGlzLmFwcGxpZWRSYXRlID0gbnVsbDtcbiAgICB0aGlzLnVzZXJPdmVycm9kZU11dGUgPSBmYWxzZTtcbiAgICByZXR1cm4gcmVzdG9yZWQ7XG4gIH1cblxuICBoYXNTbmFwc2hvdCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5zbmFwc2hvdCAhPT0gbnVsbDtcbiAgfVxuXG4gIGlzVXNlck11dGVPdmVycmlkZGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLnVzZXJPdmVycm9kZU11dGU7XG4gIH1cblxuICBnZXRTdGF0ZSgpIHtcbiAgICByZXR1cm4ge1xuICAgICAgaGFzU25hcHNob3Q6IHRoaXMuc25hcHNob3QgIT09IG51bGwsXG4gICAgICBhcHBsaWVkTXV0ZTogdGhpcy5hcHBsaWVkTXV0ZSxcbiAgICAgIGFwcGxpZWRTcGVlZFVwOiB0aGlzLmFwcGxpZWRTcGVlZFVwLFxuICAgICAgYXBwbGllZFJhdGU6IHRoaXMuYXBwbGllZFJhdGUsXG4gICAgICB1c2VyT3ZlcnJvZGVNdXRlOiB0aGlzLnVzZXJPdmVycm9kZU11dGUsXG4gICAgICBzbmFwc2hvdDogdGhpcy5zbmFwc2hvdCA/IHsgLi4udGhpcy5zbmFwc2hvdCB9IDogbnVsbFxuICAgIH07XG4gIH1cblxuICBkaXNwb3NlKHZpZGVvOiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMucmVzdG9yZSh2aWRlbyk7XG4gICAgdGhpcy5kZXRhY2hPdmVycmlkZVdhdGNoZXIoKTtcbiAgfVxufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBDZW50cmFsaXplZCBBZCBEZXRlY3Rpb24gJiBIYW5kbGluZyBFbmdpbmVcbiAqL1xuaW1wb3J0IHsgQUNUSU9OUywgQURfVFlQRVMsIFNUQVRFUyB9IGZyb20gJy4uL3NoYXJlZC9jb25zdGFudHMnO1xuaW1wb3J0IHR5cGUge1xuICBBZEFjdGlvbixcbiAgQWRFdmVudFJlY29yZCxcbiAgQWRIYW5kbGluZ1Jlc3VsdCxcbiAgQWRTdGF0ZSxcbiAgRWZmZWN0aXZlUGxhdGZvcm1Db25maWcsXG4gIFBsYXliYWNrU25hcHNob3QsXG4gIFN0cmVhbWluZ1BsYXRmb3JtQWRhcHRlcixcbiAgVGFiU3RhdHVzU25hcHNob3Rcbn0gZnJvbSAnLi4vc2hhcmVkL3R5cGVzJztcbmltcG9ydCB7IGdldERlYnVnTG9ncywgY3JlYXRlTG9nZ2VyLCB0eXBlIFNjb3BlZExvZ2dlciB9IGZyb20gJy4uL3V0aWxzL2xvZ2dlcic7XG5pbXBvcnQgeyBpc0J1dHRvbkFjdGlvbmFibGUgfSBmcm9tICcuLi91dGlscy9kb20nO1xuaW1wb3J0IHsgY3JlYXRlVGltZXJSZWdpc3RyeSwgdGhyb3R0bGUsIHR5cGUgQ2FuY2VsbGFibGVGbiwgdHlwZSBUaW1lclJlZ2lzdHJ5IH0gZnJvbSAnLi4vdXRpbHMvdGltaW5nJztcbmltcG9ydCB7IEFkU3RhdGVNYWNoaW5lLCB0eXBlIEVuZ2luZUV2ZW50TWFwIH0gZnJvbSAnLi9hZC1zdGF0ZS1tYWNoaW5lJztcbmltcG9ydCB0eXBlIHsgRXZlbnRCdXMgfSBmcm9tICcuL2V2ZW50LWJ1cyc7XG5pbXBvcnQgeyBPdmVybGF5Q29udHJvbGxlciB9IGZyb20gJy4vb3ZlcmxheSc7XG5pbXBvcnQgeyBQbGF5ZXJNYW5hZ2VyIH0gZnJvbSAnLi9wbGF5ZXItbWFuYWdlcic7XG5cbmNvbnN0IEFDVElWRV9BRF9QT0xMX01TID0gMjUwO1xuY29uc3QgSURMRV9XQVRDSERPR19NUyA9IDE1MDA7XG5jb25zdCBNVVRBVElPTl9USFJPVFRMRV9NUyA9IDEwMDtcbmNvbnN0IEFEX0VORF9DT05GSVJNX01TID0gMjgwO1xuY29uc3QgU0tJUF9WRVJJRllfVElNRU9VVF9NUyA9IDIyMDA7XG5jb25zdCBNQVhfQ1JFRElCTEVfU0FWRURfU0VDT05EUyA9IDI0MDtcbmNvbnN0IFNQRUVEX1NUQUJMRV9IRUFMX01TID0gMzAwMDtcbmNvbnN0IFNQRUVEX1JFUFJPQkVfQ09PTERPV05fTVMgPSAxMDAwMDtcbmNvbnN0IE1BWF9TUEVFRF9SRUpFQ1RJT05fUk9VTkRTID0gNDtcblxuaW50ZXJmYWNlIFBlbmRpbmdTa2lwSW5mbyB7XG4gIGNsaWNrZWRBdDogbnVtYmVyO1xuICBidXR0b25SZWY6IEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgcmVtYWluaW5nQmVmb3JlU2tpcDogbnVtYmVyIHwgbnVsbDtcbiAgcmV0cmllczogbnVtYmVyO1xuICBkaXNhcHBlYXJlZDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIEFkU2Vzc2lvbiB7XG4gIGlkOiBzdHJpbmc7XG4gIGFkUG9kSW5kZXg6IG51bWJlciB8IG51bGw7XG4gIGFkUG9kVG90YWw6IG51bWJlciB8IG51bGw7XG4gIGFkTWFya2VySWQ6IHN0cmluZyB8IG51bGw7XG4gIHN0YXJ0ZWRBdDogbnVtYmVyO1xuICBsYXN0Q291bnRkb3duU2Vjb25kczogbnVtYmVyIHwgbnVsbDtcbiAgbWF4VmlkZW9UaW1lU2VlbjogbnVtYmVyO1xuICB2aWRlb1NyYzogc3RyaW5nO1xuICBkZXRlY3RlZFJlcG9ydGVkOiBib29sZWFuO1xuICBmaW5hbGl6ZWQ6IGJvb2xlYW47XG4gIHBlbmRpbmdTa2lwOiBQZW5kaW5nU2tpcEluZm8gfCBudWxsO1xuICBza2lwQXR0ZW1wdENvdW50OiBudW1iZXI7XG4gIGxhc3RTa2lwQXR0ZW1wdEF0OiBudW1iZXI7XG4gIHNraXBGYWlsZWQ6IGJvb2xlYW47XG4gIG11dGVkOiBib29sZWFuO1xuICBhY2NlbGVyYXRlZDogYm9vbGVhbjtcbiAgc3BlZWRVcFN0YXJ0ZWRBdDogbnVtYmVyO1xuICBzcGVlZFVwUmF0ZTogbnVtYmVyO1xuICB0YXJnZXRTcGVlZFJhdGU6IG51bWJlcjtcbiAgc3RhYmxlV29ya2luZ1JhdGU6IG51bWJlciB8IG51bGw7XG4gIHNwZWVkU3RhYmxlU2luY2U6IG51bWJlcjtcbiAgbGFzdENvbmZpZ1NwZWVkUmF0ZTogbnVtYmVyO1xuICByYXRlUmVzZXRDb3VudDogbnVtYmVyO1xuICBzcGVlZEZhaWxDb3VudDogbnVtYmVyO1xuICBzcGVlZFVwUmVqZWN0ZWQ6IGJvb2xlYW47XG4gIHNwZWVkUmVqZWN0ZWRBdDogbnVtYmVyO1xuICBzcGVlZFJlamVjdGlvblJvdW5kczogbnVtYmVyO1xuICBsYXN0Qm9vc3RBdDogbnVtYmVyO1xuICBsYXN0Qm9vc3RUYXJnZXRUaW1lOiBudW1iZXI7XG4gIHNlZWtSZXZlcnRDb3VudDogbnVtYmVyO1xuICBzZWVrQm9vc3RSZWplY3RlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBBZEVuZ2luZU9wdGlvbnMge1xuICBhZGFwdGVyOiBTdHJlYW1pbmdQbGF0Zm9ybUFkYXB0ZXI7XG4gIGV2ZW50QnVzOiBFdmVudEJ1czxFbmdpbmVFdmVudE1hcD47XG4gIGNvbmZpZzogRWZmZWN0aXZlUGxhdGZvcm1Db25maWc7XG4gIGZyYW1lUm9sZT86ICd0b3AnIHwgJ2lmcmFtZSc7XG4gIGhvc3RuYW1lPzogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgQWRFbmdpbmUge1xuICBwcml2YXRlIHJlYWRvbmx5IGFkYXB0ZXI6IFN0cmVhbWluZ1BsYXRmb3JtQWRhcHRlcjtcbiAgcHJpdmF0ZSByZWFkb25seSBldmVudEJ1czogRXZlbnRCdXM8RW5naW5lRXZlbnRNYXA+O1xuICBwcml2YXRlIHJlYWRvbmx5IGxvZzogU2NvcGVkTG9nZ2VyO1xuICBwcml2YXRlIHJlYWRvbmx5IHRpbWVyczogVGltZXJSZWdpc3RyeTtcbiAgcHJpdmF0ZSByZWFkb25seSBmc206IEFkU3RhdGVNYWNoaW5lO1xuICBwcml2YXRlIHJlYWRvbmx5IHBsYXliYWNrOiBQbGF5ZXJNYW5hZ2VyO1xuICBwcml2YXRlIHJlYWRvbmx5IG92ZXJsYXk6IE92ZXJsYXlDb250cm9sbGVyO1xuICBwcml2YXRlIHJlYWRvbmx5IHRocm90dGxlZEV2YWx1YXRlOiBDYW5jZWxsYWJsZUZuPCgpID0+IHZvaWQ+O1xuICBwcml2YXRlIHJlYWRvbmx5IGZyYW1lUm9sZTogJ3RvcCcgfCAnaWZyYW1lJztcbiAgcHJpdmF0ZSByZWFkb25seSBob3N0bmFtZTogc3RyaW5nO1xuXG4gIHByaXZhdGUgY29uZmlnOiBFZmZlY3RpdmVQbGF0Zm9ybUNvbmZpZztcbiAgcHJpdmF0ZSBzdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgZGVzdHJveWVkID0gZmFsc2U7XG4gIHByaXZhdGUgdmlkZW9FbDogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNvbnRhaW5lckVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBsYXllck9ic2VydmVyOiBNdXRhdGlvbk9ic2VydmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdmlkZW9DbGVhbnVwczogQXJyYXk8KCkgPT4gdm9pZD4gPSBbXTtcbiAgcHJpdmF0ZSBhZFdhdGNoZG9nSWQ6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBlbmRpbmdTa2lwVGltZXJJZDogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0VGltZW91dD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBza2lwVmVyaWZ5VGltZXJJZDogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0VGltZW91dD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwZW5kaW5nRW5kVGltZXJJZDogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0VGltZW91dD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjb25zZWN1dGl2ZUVycm9ycyA9IDA7XG5cbiAgcHJpdmF0ZSBzZXNzaW9uOiBBZFNlc3Npb24gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0QWN0aW9uOiBBZEFjdGlvbiA9IEFDVElPTlMuTk9ORTtcbiAgcHJpdmF0ZSBsYXN0QWRJbmZvOiBUYWJTdGF0dXNTbmFwc2hvdFsnYWRJbmZvJ10gPSBudWxsO1xuICBwcml2YXRlIGxhc3RTdGF0dXNIYXNoID0gJyc7XG4gIHByaXZhdGUgbGFzdEV2ZW50U3VtbWFyeTogQWRFdmVudFJlY29yZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBvc3RBZEF1ZGlvR3VhcmQ6IHsgc25hcHNob3Q6IFBsYXliYWNrU25hcHNob3Q7IGV4cGlyZXNBdDogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwb3N0QWRHdWFyZFRpbWVySWRzOiBBcnJheTxSZXR1cm5UeXBlPHR5cGVvZiBzZXRUaW1lb3V0Pj4gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihvcHRpb25zOiBBZEVuZ2luZU9wdGlvbnMpIHtcbiAgICB0aGlzLmFkYXB0ZXIgPSBvcHRpb25zLmFkYXB0ZXI7XG4gICAgdGhpcy5ldmVudEJ1cyA9IG9wdGlvbnMuZXZlbnRCdXM7XG4gICAgdGhpcy5jb25maWcgPSBvcHRpb25zLmNvbmZpZztcbiAgICB0aGlzLmZyYW1lUm9sZSA9IG9wdGlvbnMuZnJhbWVSb2xlIHx8ICd0b3AnO1xuICAgIHRoaXMuaG9zdG5hbWUgPSBvcHRpb25zLmhvc3RuYW1lIHx8ICcnO1xuICAgIHRoaXMubG9nID0gY3JlYXRlTG9nZ2VyKGBFbmdpbmU6JHt0aGlzLmFkYXB0ZXIucGxhdGZvcm1JZH1gKTtcbiAgICB0aGlzLnRpbWVycyA9IGNyZWF0ZVRpbWVyUmVnaXN0cnkoKTtcbiAgICB0aGlzLmZzbSA9IG5ldyBBZFN0YXRlTWFjaGluZSh0aGlzLmV2ZW50QnVzLCB0aGlzLmxvZyk7XG4gICAgdGhpcy5wbGF5YmFjayA9IG5ldyBQbGF5ZXJNYW5hZ2VyKHRoaXMubG9nKTtcbiAgICB0aGlzLm92ZXJsYXkgPSBuZXcgT3ZlcmxheUNvbnRyb2xsZXIoKTtcblxuICAgIHRoaXMudGhyb3R0bGVkRXZhbHVhdGUgPSB0aHJvdHRsZSgoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuc3RhcnRlZCB8fCB0aGlzLmRlc3Ryb3llZCkgcmV0dXJuO1xuICAgICAgdGhpcy5ldmFsdWF0ZU5vdygnb2JzZXJ2ZXInKTtcbiAgICB9LCBNVVRBVElPTl9USFJPVFRMRV9NUyk7XG4gIH1cblxuICBzdGFydCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGFydGVkIHx8IHRoaXMuZGVzdHJveWVkKSByZXR1cm47XG4gICAgdGhpcy5zdGFydGVkID0gdHJ1ZTtcbiAgICB0aGlzLmxvZy5pbmZvKCdTdGFydGluZyBBZEVuZ2luZScpO1xuICAgIHRoaXMuZnNtLnRyYW5zaXRpb24oU1RBVEVTLlBMQVRGT1JNX0RFVEVDVEVELCB7IHBsYXRmb3JtSWQ6IHRoaXMuYWRhcHRlci5wbGF0Zm9ybUlkIH0pO1xuXG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IG1heWJlUHJvbWlzZSA9IHRoaXMuYWRhcHRlci5pbml0aWFsaXplKCk7XG4gICAgICBpZiAobWF5YmVQcm9taXNlICYmIHR5cGVvZiAobWF5YmVQcm9taXNlIGFzIFByb21pc2U8dm9pZD4pLmNhdGNoID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgIChtYXliZVByb21pc2UgYXMgUHJvbWlzZTx2b2lkPikuY2F0Y2goKGVycikgPT4gdGhpcy5oYW5kbGVFcnJvcignQXN5bmMgYWRhcHRlciBpbml0IGZhaWxlZCcsIGVycikpO1xuICAgICAgfVxuICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgdGhpcy5oYW5kbGVFcnJvcignQWRhcHRlciBpbml0aWFsaXphdGlvbiBmYWlsZWQnLCBlcnIpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1BsYXllcigpO1xuICAgIHRoaXMuZXZhbHVhdGVOb3coJ3N0YXJ0Jyk7XG4gICAgdGhpcy50aW1lcnMuc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnN0YXJ0ZWQgfHwgdGhpcy5kZXN0cm95ZWQpIHJldHVybjtcbiAgICAgIGlmICh0eXBlb2YgZG9jdW1lbnQgIT09ICd1bmRlZmluZWQnICYmIGRvY3VtZW50LmhpZGRlbiAmJiAhdGhpcy5mc20uaXNBZEFjdGl2ZSgpKSByZXR1cm47XG4gICAgICB0aGlzLmV2YWx1YXRlTm93KCd3YXRjaGRvZycpO1xuICAgIH0sIElETEVfV0FUQ0hET0dfTVMpO1xuXG4gICAgdGhpcy5lbWl0U3RhdHVzKHRydWUpO1xuICB9XG5cbiAgdXBkYXRlQ29uZmlnKG5leHRDb25maWc6IEVmZmVjdGl2ZVBsYXRmb3JtQ29uZmlnKTogdm9pZCB7XG4gICAgY29uc3Qgd2FzRW5hYmxlZCA9IHRoaXMuY29uZmlnLmVuYWJsZWQ7XG4gICAgdGhpcy5jb25maWcgPSBuZXh0Q29uZmlnO1xuICAgIHRoaXMubG9nLmRlYnVnKCdFbmdpbmUgY29uZmlnIHVwZGF0ZWQnLCB7IGVuYWJsZWQ6IG5leHRDb25maWcuZW5hYmxlZCwgYXV0b0hhbmRsZTogbmV4dENvbmZpZy5hdXRvSGFuZGxlIH0pO1xuXG4gICAgaWYgKHdhc0VuYWJsZWQgJiYgIW5leHRDb25maWcuZW5hYmxlZCkge1xuICAgICAgdGhpcy5wbGF5YmFjay5yZXN0b3JlKHRoaXMudmlkZW9FbCk7XG4gICAgICB0aGlzLm92ZXJsYXkuaGlkZSgpO1xuICAgICAgdGhpcy5jbGVhckFkVGltZXJzKCk7XG4gICAgICBpZiAodGhpcy5zZXNzaW9uICYmICF0aGlzLnNlc3Npb24uZmluYWxpemVkKSB7XG4gICAgICAgIHRoaXMuZmluYWxpemVDdXJyZW50U2Vzc2lvbignZGlzYWJsZWQtYnktdXNlcicpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZnNtLmlzQWRBY3RpdmUoKSkge1xuICAgICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5BRF9DT01QTEVURUQsIHsgcmVhc29uOiAnZGlzYWJsZWQnIH0pO1xuICAgICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5DT05URU5UX1JFU1VNRUQsIHsgcmVhc29uOiAnZGlzYWJsZWQnIH0pO1xuICAgICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5DT05URU5UX1BMQVlJTkcsIHsgcmVhc29uOiAnZGlzYWJsZWQnIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5sYXN0QWN0aW9uID0gQUNUSU9OUy5OT05FO1xuICAgICAgdGhpcy5lbWl0U3RhdHVzKHRydWUpO1xuICAgIH0gZWxzZSBpZiAoIXdhc0VuYWJsZWQgJiYgbmV4dENvbmZpZy5lbmFibGVkICYmIHRoaXMuc3RhcnRlZCkge1xuICAgICAgdGhpcy5ldmFsdWF0ZU5vdygnY29uZmlnLXJlZW5hYmxlZCcpO1xuICAgIH0gZWxzZSBpZiAoIW5leHRDb25maWcuc2hvd092ZXJsYXkpIHtcbiAgICAgIHRoaXMub3ZlcmxheS5oaWRlKCk7XG4gICAgfVxuICB9XG5cbiAgZXZhbHVhdGVOb3codHJpZ2dlciA9ICdtYW51YWwnKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YXJ0ZWQgfHwgdGhpcy5kZXN0cm95ZWQpIHJldHVybjtcblxuICAgIGNvbnN0IHN5bmNlZCA9IHRoaXMuc3luY1BsYXllcigpO1xuICAgIGlmICghc3luY2VkKSByZXR1cm47XG5cbiAgICBpZiAoIXRoaXMuY29uZmlnLmVuYWJsZWQpIHtcbiAgICAgIGlmICh0aGlzLmZzbS5nZXRTdGF0ZSgpID09PSBTVEFURVMuUExBWUVSX0lOSVRJQUxJWklORykge1xuICAgICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5QTEFZRVJfUkVBRFkpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZnNtLmdldFN0YXRlKCkgPT09IFNUQVRFUy5QTEFZRVJfUkVBRFkpIHtcbiAgICAgICAgdGhpcy5mc20udHJhbnNpdGlvbihTVEFURVMuQ09OVEVOVF9QTEFZSU5HKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBsZXQgYWRTdGF0ZTogQWRTdGF0ZTtcbiAgICB0cnkge1xuICAgICAgYWRTdGF0ZSA9IHRoaXMuYWRhcHRlci5kZXRlY3RBZFN0YXRlKHRoaXMudmlkZW9FbCwgdGhpcy5jb250YWluZXJFbCk7XG4gICAgICB0aGlzLmNvbnNlY3V0aXZlRXJyb3JzID0gMDtcbiAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgIHRoaXMuaGFuZGxlRXJyb3IoJ2RldGVjdEFkU3RhdGUgZmFpbGVkJywgZXJyKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5mc20uZ2V0U3RhdGUoKSA9PT0gU1RBVEVTLlBMQVlFUl9JTklUSUFMSVpJTkcpIHtcbiAgICAgIGlmICh0aGlzLmlzTWVkaWFSZWFkeSh0aGlzLnZpZGVvRWwpKSB7XG4gICAgICAgIHRoaXMuZnNtLnRyYW5zaXRpb24oU1RBVEVTLlBMQVlFUl9SRUFEWSk7XG4gICAgICB9IGVsc2UgaWYgKCFhZFN0YXRlLmlzQWQpIHtcbiAgICAgICAgdGhpcy5mc20udHJhbnNpdGlvbihTVEFURVMuUExBWUVSX1JFQURZKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuZnNtLmdldFN0YXRlKCkgPT09IFNUQVRFUy5FUlJPUikge1xuICAgICAgLy8gQXV0b21hdGljIHJlY292ZXJ5IGZyb20gdHJhbnNpZW50IGFkYXB0ZXIgZXJyb3JzXG4gICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5QTEFZRVJfUkVBRFkpO1xuICAgIH1cblxuICAgIGlmIChhZFN0YXRlLmlzTGl2ZVN0cmVhbSAmJiB0aGlzLmNvbmZpZy5yZXNwZWN0TGl2ZVN0cmVhbXMgJiYgIWFkU3RhdGUuaXNBZCkge1xuICAgICAgaWYgKHRoaXMuZnNtLmlzQWRBY3RpdmUoKSkge1xuICAgICAgICB0aGlzLnByb2Nlc3NOb0FkKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmZzbS5nZXRTdGF0ZSgpID09PSBTVEFURVMuUExBWUVSX1JFQURZIHx8IHRoaXMuZnNtLmdldFN0YXRlKCkgPT09IFNUQVRFUy5QTEFZRVJfSU5JVElBTElaSU5HKSB7XG4gICAgICAgIHRoaXMuZnNtLnRyYW5zaXRpb24oU1RBVEVTLkNPTlRFTlRfUExBWUlORywgeyBpc0xpdmVTdHJlYW06IHRydWUgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXRTdGF0dXMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoYWRTdGF0ZS5pc0FkKSB7XG4gICAgICB0aGlzLmNsZWFyUG9zdEFkQXVkaW9HdWFyZCgpO1xuICAgICAgaWYgKHRoaXMucGVuZGluZ0VuZFRpbWVySWQgIT09IG51bGwpIHtcbiAgICAgICAgdGhpcy50aW1lcnMuY2xlYXJUaW1lb3V0KHRoaXMucGVuZGluZ0VuZFRpbWVySWQpO1xuICAgICAgICB0aGlzLnBlbmRpbmdFbmRUaW1lcklkID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIHRoaXMucHJvY2Vzc0FjdGl2ZUFkKGFkU3RhdGUsIHRyaWdnZXIpO1xuICAgIH0gZWxzZSB7XG4gICAgICBpZiAoIXRoaXMuZnNtLmlzQWRBY3RpdmUoKSAmJiB0aGlzLnBvc3RBZEF1ZGlvR3VhcmQgJiYgdGhpcy52aWRlb0VsKSB7XG4gICAgICAgIHRoaXMuYXBwbHlQb3N0QWRBdWRpb0d1YXJkSWZOZWVkZWQodGhpcy52aWRlb0VsKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucHJvY2Vzc05vQWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNQbGF5ZXIoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuZGVzdHJveWVkKSByZXR1cm4gZmFsc2U7XG5cbiAgICBsZXQgdmlkZW86IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgdmlkZW8gPSB0aGlzLmFkYXB0ZXIuZGlzY292ZXJQbGF5ZXIoKTtcbiAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgIHRoaXMuaGFuZGxlRXJyb3IoJ2Rpc2NvdmVyUGxheWVyIGZhaWxlZCcsIGVycik7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgaWYgKCF2aWRlbyB8fCAhdmlkZW8uaXNDb25uZWN0ZWQpIHtcbiAgICAgIGlmICh0aGlzLnZpZGVvRWwpIHtcbiAgICAgICAgdGhpcy5kZXRhY2hPYnNlcnZlcnMoKTtcbiAgICAgICAgaWYgKHRoaXMuc2Vzc2lvbiAmJiAhdGhpcy5zZXNzaW9uLmZpbmFsaXplZCkge1xuICAgICAgICAgIHRoaXMuZmluYWxpemVDdXJyZW50U2Vzc2lvbigncGxheWVyLWRpc2Nvbm5lY3RlZCcpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHByZVJlc3RvcmUgPSB0aGlzLnBsYXliYWNrLmdldFJlc3RvcmVJbmZvKCk7XG4gICAgICAgIHRoaXMucGxheWJhY2sucmVzdG9yZSh0aGlzLnZpZGVvRWwpO1xuICAgICAgICBpZiAocHJlUmVzdG9yZSAmJiBwcmVSZXN0b3JlLmFwcGxpZWRNdXRlICYmICFwcmVSZXN0b3JlLnVzZXJPdmVycm9kZU11dGUgJiYgIXByZVJlc3RvcmUuc25hcHNob3QubXV0ZWQpIHtcbiAgICAgICAgICB0aGlzLmFybVBvc3RBZEF1ZGlvR3VhcmQocHJlUmVzdG9yZS5zbmFwc2hvdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5vdmVybGF5LmhpZGUoKTtcbiAgICAgICAgdGhpcy52aWRlb0VsID0gbnVsbDtcbiAgICAgICAgdGhpcy5jb250YWluZXJFbCA9IG51bGw7XG4gICAgICAgIHRoaXMubGFzdEFkSW5mbyA9IG51bGw7XG4gICAgICAgIHRoaXMubGFzdEFjdGlvbiA9IEFDVElPTlMuTk9ORTtcbiAgICAgICAgdGhpcy5mc20ucmVzZXQoJ3BsYXllci1sb3N0Jyk7XG4gICAgICAgIHRoaXMuZnNtLnRyYW5zaXRpb24oU1RBVEVTLlBMQVRGT1JNX0RFVEVDVEVEKTtcbiAgICAgICAgdGhpcy5lbWl0U3RhdHVzKHRydWUpO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRhcHRlci5nZXRQbGF5ZXJDb250YWluZXIodmlkZW8pIHx8IHZpZGVvLnBhcmVudEVsZW1lbnQ7XG4gICAgY29uc3QgY2hhbmdlZCA9IHRoaXMudmlkZW9FbCAhPT0gdmlkZW8gfHwgdGhpcy5jb250YWluZXJFbCAhPT0gY29udGFpbmVyO1xuXG4gICAgaWYgKGNoYW5nZWQpIHtcbiAgICAgIHRoaXMubG9nLmluZm8oJ0F0dGFjaGVkIHRvIGFjdGl2ZSBwbGF5ZXIgaW5zdGFuY2UnKTtcbiAgICAgIC8vIFJlc3RvcmUgb2xkIDx2aWRlbz4gbWVkaWEgcHJvcGVydGllcyBXSVRIT1VUIHdpcGluZyB0aGUgc25hcHNob3Qgc28gdGhlIGluY29taW5nIGZlYXR1cmUgPHZpZGVvPlxuICAgICAgLy8gYWxzbyByZWNlaXZlcyBhdWRpby9zcGVlZCByZXN0b3JhdGlvbiBvbmNlIHRoZSBhZCBmaW5pc2hlcyBvciBzd2l0Y2hlcyBwbGF5ZXJzIChlLmcuIEhvdHN0YXIgZHVhbC12aWRlbylcbiAgICAgIGlmICh0aGlzLnZpZGVvRWwgJiYgdGhpcy52aWRlb0VsICE9PSB2aWRlbyAmJiB0aGlzLnBsYXliYWNrLmhhc1NuYXBzaG90KCkpIHtcbiAgICAgICAgdGhpcy5wbGF5YmFjay5yZXN0b3JlTWVkaWFPbmx5KHRoaXMudmlkZW9FbCk7XG4gICAgICB9XG4gICAgICB0aGlzLmRldGFjaE9ic2VydmVycygpO1xuICAgICAgdGhpcy52aWRlb0VsID0gdmlkZW87XG4gICAgICB0aGlzLmNvbnRhaW5lckVsID0gY29udGFpbmVyO1xuICAgICAgdGhpcy5hdHRhY2hPYnNlcnZlcnModmlkZW8sIGNvbnRhaW5lcik7XG5cbiAgICAgIGNvbnN0IHN0ID0gdGhpcy5mc20uZ2V0U3RhdGUoKTtcbiAgICAgIGlmIChzdCA9PT0gU1RBVEVTLklETEUgfHwgc3QgPT09IFNUQVRFUy5QTEFURk9STV9ERVRFQ1RFRCB8fCBzdCA9PT0gU1RBVEVTLkVSUk9SKSB7XG4gICAgICAgIHRoaXMuZnNtLnRyYW5zaXRpb24odGhpcy5pc01lZGlhUmVhZHkodmlkZW8pID8gU1RBVEVTLlBMQVlFUl9SRUFEWSA6IFNUQVRFUy5QTEFZRVJfSU5JVElBTElaSU5HKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdFN0YXR1cyh0cnVlKTtcbiAgICB9XG5cbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgaXNNZWRpYVJlYWR5KHZpZGVvOiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCk6IGJvb2xlYW4ge1xuICAgIGlmICghdmlkZW8pIHJldHVybiBmYWxzZTtcbiAgICByZXR1cm4gdmlkZW8ucmVhZHlTdGF0ZSA+PSAxIHx8IEJvb2xlYW4odmlkZW8uY3VycmVudFNyYyB8fCB2aWRlby5zcmMpO1xuICB9XG5cbiAgcHJpdmF0ZSBhdHRhY2hPYnNlcnZlcnModmlkZW86IEhUTUxNZWRpYUVsZW1lbnQsIGNvbnRhaW5lcjogSFRNTEVsZW1lbnQgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKHR5cGVvZiBNdXRhdGlvbk9ic2VydmVyID09PSAnZnVuY3Rpb24nICYmIGNvbnRhaW5lciAmJiBjb250YWluZXIuaXNDb25uZWN0ZWQpIHtcbiAgICAgIGNvbnN0IG9ic0NvbmZpZzogTXV0YXRpb25PYnNlcnZlckluaXQgPSB0aGlzLmFkYXB0ZXIuZ2V0T2JzZXJ2ZXJDb25maWdcbiAgICAgICAgPyB0aGlzLmFkYXB0ZXIuZ2V0T2JzZXJ2ZXJDb25maWcoKVxuICAgICAgICA6IHtcbiAgICAgICAgICAgIGNoaWxkTGlzdDogdHJ1ZSxcbiAgICAgICAgICAgIHN1YnRyZWU6IHRydWUsXG4gICAgICAgICAgICBhdHRyaWJ1dGVzOiB0cnVlLFxuICAgICAgICAgICAgYXR0cmlidXRlRmlsdGVyOiBbJ2NsYXNzJywgJ3N0eWxlJywgJ2hpZGRlbicsICdkaXNhYmxlZCcsICdhcmlhLWhpZGRlbicsICdkYXRhLWFkLXN0YXRlJ11cbiAgICAgICAgICB9O1xuXG4gICAgICB0aGlzLnBsYXllck9ic2VydmVyID0gbmV3IE11dGF0aW9uT2JzZXJ2ZXIoKCkgPT4ge1xuICAgICAgICBpZiAodHlwZW9mIGRvY3VtZW50ICE9PSAndW5kZWZpbmVkJyAmJiBkb2N1bWVudC5oaWRkZW4pIHJldHVybjtcbiAgICAgICAgdGhpcy50aHJvdHRsZWRFdmFsdWF0ZSgpO1xuICAgICAgfSk7XG5cbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMucGxheWVyT2JzZXJ2ZXIub2JzZXJ2ZShjb250YWluZXIsIG9ic0NvbmZpZyk7XG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgdGhpcy5sb2cud2FybignRmFpbGVkIGF0dGFjaGluZyBNdXRhdGlvbk9ic2VydmVyJywgZXJyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodHlwZW9mIHZpZGVvLmFkZEV2ZW50TGlzdGVuZXIgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgIGNvbnN0IGV2ZW50cyA9IFsncGxheScsICdwbGF5aW5nJywgJ2xvYWRlZG1ldGFkYXRhJywgJ2xvYWRlZGRhdGEnLCAnY2FucGxheScsICdkdXJhdGlvbmNoYW5nZScsICdlbXB0aWVkJywgJ2VuZGVkJ107XG4gICAgICBjb25zdCBoYW5kbGVyID0gKCkgPT4gdGhpcy50aHJvdHRsZWRFdmFsdWF0ZSgpO1xuICAgICAgZm9yIChjb25zdCBldnQgb2YgZXZlbnRzKSB7XG4gICAgICAgIHZpZGVvLmFkZEV2ZW50TGlzdGVuZXIoZXZ0LCBoYW5kbGVyLCB7IHBhc3NpdmU6IHRydWUgfSk7XG4gICAgICAgIHRoaXMudmlkZW9DbGVhbnVwcy5wdXNoKCgpID0+IHtcbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmlkZW8ucmVtb3ZlRXZlbnRMaXN0ZW5lcihldnQsIGhhbmRsZXIpO1xuICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgLy8gRGV0YWNoZWRcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICAvLyBMaXN0ZW4gdG8gVGV4dFRyYWNrIGN1ZXMgd2hlbiBhdmFpbGFibGUgKHVzZWZ1bCBmb3IgU0NURS0zNS9WVFRDdWUgU1NBSSBhZCBtZXRhZGF0YSlcbiAgICAgIHRyeSB7XG4gICAgICAgIGlmICh2aWRlby50ZXh0VHJhY2tzICYmIHR5cGVvZiB2aWRlby50ZXh0VHJhY2tzLmFkZEV2ZW50TGlzdGVuZXIgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICB2aWRlby50ZXh0VHJhY2tzLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIGhhbmRsZXIpO1xuICAgICAgICAgIHRoaXMudmlkZW9DbGVhbnVwcy5wdXNoKCgpID0+IHtcbiAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgIHZpZGVvLnRleHRUcmFja3MucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgaGFuZGxlcik7XG4gICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgLy8gSWdub3JlXG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgaW5hY2Nlc3NpYmxlIGNyb3NzLW9yaWdpbiBUZXh0VHJhY2tMaXN0XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkZXRhY2hPYnNlcnZlcnMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGxheWVyT2JzZXJ2ZXIpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMucGxheWVyT2JzZXJ2ZXIuZGlzY29ubmVjdCgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZVxuICAgICAgfVxuICAgICAgdGhpcy5wbGF5ZXJPYnNlcnZlciA9IG51bGw7XG4gICAgfVxuICAgIGZvciAoY29uc3QgZm4gb2YgdGhpcy52aWRlb0NsZWFudXBzKSBmbigpO1xuICAgIHRoaXMudmlkZW9DbGVhbnVwcyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydEFkV2F0Y2hkb2coKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWRXYXRjaGRvZ0lkICE9PSBudWxsKSByZXR1cm47XG4gICAgdGhpcy5hZFdhdGNoZG9nSWQgPSB0aGlzLnRpbWVycy5zZXRJbnRlcnZhbCgoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuc3RhcnRlZCB8fCB0aGlzLmRlc3Ryb3llZCkgcmV0dXJuO1xuICAgICAgdGhpcy5ldmFsdWF0ZU5vdygnYWQtd2F0Y2hkb2cnKTtcbiAgICB9LCBBQ1RJVkVfQURfUE9MTF9NUyk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQWRUaW1lcnMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWRXYXRjaGRvZ0lkICE9PSBudWxsKSB7XG4gICAgICB0aGlzLnRpbWVycy5jbGVhckludGVydmFsKHRoaXMuYWRXYXRjaGRvZ0lkKTtcbiAgICAgIHRoaXMuYWRXYXRjaGRvZ0lkID0gbnVsbDtcbiAgICB9XG4gICAgaWYgKHRoaXMucGVuZGluZ1NraXBUaW1lcklkICE9PSBudWxsKSB7XG4gICAgICB0aGlzLnRpbWVycy5jbGVhclRpbWVvdXQodGhpcy5wZW5kaW5nU2tpcFRpbWVySWQpO1xuICAgICAgdGhpcy5wZW5kaW5nU2tpcFRpbWVySWQgPSBudWxsO1xuICAgIH1cbiAgICBpZiAodGhpcy5za2lwVmVyaWZ5VGltZXJJZCAhPT0gbnVsbCkge1xuICAgICAgdGhpcy50aW1lcnMuY2xlYXJUaW1lb3V0KHRoaXMuc2tpcFZlcmlmeVRpbWVySWQpO1xuICAgICAgdGhpcy5za2lwVmVyaWZ5VGltZXJJZCA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLnBlbmRpbmdFbmRUaW1lcklkICE9PSBudWxsKSB7XG4gICAgICB0aGlzLnRpbWVycy5jbGVhclRpbWVvdXQodGhpcy5wZW5kaW5nRW5kVGltZXJJZCk7XG4gICAgICB0aGlzLnBlbmRpbmdFbmRUaW1lcklkID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGlzTmV3QWRTZWdtZW50SW5Qb2QoY3VycmVudDogQWRTZXNzaW9uLCBhZFN0YXRlOiBBZFN0YXRlKTogYm9vbGVhbiB7XG4gICAgaWYgKGN1cnJlbnQuZmluYWxpemVkKSByZXR1cm4gdHJ1ZTtcblxuICAgIC8vIDEuIEV4cGxpY2l0IHBvZCBpbmRleCBhZHZhbmNlIChlLmcuLCAxIG9mIDIgLT4gMiBvZiAyKVxuICAgIGlmIChhZFN0YXRlLmFkUG9kSW5kZXggIT09IG51bGwgJiYgY3VycmVudC5hZFBvZEluZGV4ICE9PSBudWxsICYmIGFkU3RhdGUuYWRQb2RJbmRleCAhPT0gY3VycmVudC5hZFBvZEluZGV4KSB7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyAyLiBFeHBsaWNpdCBhZCBtYXJrZXIgY2hhbmdlXG4gICAgaWYgKGFkU3RhdGUuYWRNYXJrZXJJZCAmJiBjdXJyZW50LmFkTWFya2VySWQgJiYgYWRTdGF0ZS5hZE1hcmtlcklkICE9PSBjdXJyZW50LmFkTWFya2VySWQpIHtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIDMuIFBlbmRpbmcgc2tpcCB2ZXJpZmljYXRpb24gZm9sbG93ZWQgYnkgYnJhbmQgbmV3IHNraXAgYnV0dG9uIG9yIGNvdW50ZG93biBqdW1wLWJhY2tcbiAgICBpZiAoY3VycmVudC5wZW5kaW5nU2tpcCkge1xuICAgICAgY29uc3QgYnRuQ2hhbmdlZCA9IGFkU3RhdGUuc2tpcENvbnRyb2wgJiYgY3VycmVudC5wZW5kaW5nU2tpcC5idXR0b25SZWYgJiYgYWRTdGF0ZS5za2lwQ29udHJvbCAhPT0gY3VycmVudC5wZW5kaW5nU2tpcC5idXR0b25SZWY7XG4gICAgICBjb25zdCBjb3VudGRvd25SZXNldCA9XG4gICAgICAgIGFkU3RhdGUuY291bnRkb3duU2Vjb25kcyAhPT0gbnVsbCAmJlxuICAgICAgICBjdXJyZW50Lmxhc3RDb3VudGRvd25TZWNvbmRzICE9PSBudWxsICYmXG4gICAgICAgIGFkU3RhdGUuY291bnRkb3duU2Vjb25kcyA+IGN1cnJlbnQubGFzdENvdW50ZG93blNlY29uZHMgKyAzO1xuICAgICAgY29uc3QgYnV0dG9uUmVhcHBlYXJlZEFmdGVyRGlzYXBwZWFyaW5nID0gY3VycmVudC5wZW5kaW5nU2tpcC5kaXNhcHBlYXJlZCAmJiBhZFN0YXRlLnNraXBBdmFpbGFibGU7XG4gICAgICBpZiAoYnRuQ2hhbmdlZCB8fCBjb3VudGRvd25SZXNldCB8fCBidXR0b25SZWFwcGVhcmVkQWZ0ZXJEaXNhcHBlYXJpbmcpIHtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gQ291bnRkb3duIGp1bXBlZCBzaWduaWZpY2FudGx5IHVwd2FyZCAoc2Vjb25kIHVuc2tpcHBhYmxlIGFkIGluIGEgcG9kKVxuICAgIGlmIChcbiAgICAgIGFkU3RhdGUuY291bnRkb3duU2Vjb25kcyAhPT0gbnVsbCAmJlxuICAgICAgY3VycmVudC5sYXN0Q291bnRkb3duU2Vjb25kcyAhPT0gbnVsbCAmJlxuICAgICAgYWRTdGF0ZS5jb3VudGRvd25TZWNvbmRzID4gY3VycmVudC5sYXN0Q291bnRkb3duU2Vjb25kcyArIDRcbiAgICApIHtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIDUuIFZpZGVvIHNvdXJjZSBjaGFuZ2VkIG1pZC1wb2Qgb3IgdmlkZW8gdGltZSByZXNldCBiYWNrIHRvIHN0YXJ0IGFmdGVyIHBsYXlpbmcgPiAzc1xuICAgIGNvbnN0IHNyY05vdyA9IHRoaXMudmlkZW9FbD8uY3VycmVudFNyYyB8fCB0aGlzLnZpZGVvRWw/LnNyYyB8fCAnJztcbiAgICBpZiAoc3JjTm93ICYmIGN1cnJlbnQudmlkZW9TcmMgJiYgc3JjTm93ICE9PSBjdXJyZW50LnZpZGVvU3JjKSB7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgY29uc3QgdGltZU5vdyA9IHRoaXMudmlkZW9FbD8uY3VycmVudFRpbWUgPz8gMDtcbiAgICBpZiAodGltZU5vdyA8IDEuMiAmJiBjdXJyZW50Lm1heFZpZGVvVGltZVNlZW4gPiAzLjUpIHtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgcHJvY2Vzc0FjdGl2ZUFkKGFkU3RhdGU6IEFkU3RhdGUsIF90cmlnZ2VyOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RBZEluZm8gPSB7XG4gICAgICBhZFR5cGU6IGFkU3RhdGUuYWRUeXBlIHx8IEFEX1RZUEVTLlVOS05PV04sXG4gICAgICBza2lwcGFibGU6IEJvb2xlYW4oYWRTdGF0ZS5za2lwcGFibGUpLFxuICAgICAgc2tpcEF2YWlsYWJsZTogQm9vbGVhbihhZFN0YXRlLnNraXBBdmFpbGFibGUpLFxuICAgICAgY291bnRkb3duU2Vjb25kczogYWRTdGF0ZS5jb3VudGRvd25TZWNvbmRzLFxuICAgICAgZHVyYXRpb25TZWNvbmRzOiBhZFN0YXRlLmR1cmF0aW9uU2Vjb25kcyxcbiAgICAgIGFkUG9kSW5kZXg6IGFkU3RhdGUuYWRQb2RJbmRleCxcbiAgICAgIGFkUG9kVG90YWw6IGFkU3RhdGUuYWRQb2RUb3RhbCxcbiAgICAgIGlzTGl2ZVN0cmVhbTogQm9vbGVhbihhZFN0YXRlLmlzTGl2ZVN0cmVhbSksXG4gICAgICBkZWxpdmVyeU1lY2hhbmlzbTogYWRTdGF0ZS5kZWxpdmVyeU1lY2hhbmlzbSxcbiAgICAgIHN1cHBvcnRlZDogYWRTdGF0ZS5zdXBwb3J0ZWQsXG4gICAgICB1bnN1cHBvcnRlZFJlYXNvbjogYWRTdGF0ZS51bnN1cHBvcnRlZFJlYXNvbiA/PyBudWxsLFxuICAgICAgcmVhc29uOiBhZFN0YXRlLnJlYXNvblxuICAgIH07XG5cbiAgICB0aGlzLnBsYXliYWNrLmNhcHR1cmUodGhpcy52aWRlb0VsKTtcbiAgICB0aGlzLnN0YXJ0QWRXYXRjaGRvZygpO1xuXG4gICAgLy8gVmVyaWZ5IGV4aXN0aW5nIHBlbmRpbmcgc2tpcCBpZiBvbmUgaXMgaW4gZmxpZ2h0IChkb24ndCBtYXJrIGRpc2FwcGVhcmVkIHdoaWxlIHNraXAgVUkgcmVtYWlucyB1bmxvY2tlZClcbiAgICBpZiAodGhpcy5zZXNzaW9uICYmICF0aGlzLnNlc3Npb24uZmluYWxpemVkICYmIHRoaXMuc2Vzc2lvbi5wZW5kaW5nU2tpcCkge1xuICAgICAgY29uc3QgcFNraXAgPSB0aGlzLnNlc3Npb24ucGVuZGluZ1NraXA7XG4gICAgICBpZiAoXG4gICAgICAgICFhZFN0YXRlLnNraXBBdmFpbGFibGUgJiZcbiAgICAgICAgKCFwU2tpcC5idXR0b25SZWYgfHwgIXBTa2lwLmJ1dHRvblJlZi5pc0Nvbm5lY3RlZCB8fCAhaXNCdXR0b25BY3Rpb25hYmxlKHBTa2lwLmJ1dHRvblJlZikpXG4gICAgICApIHtcbiAgICAgICAgcFNraXAuZGlzYXBwZWFyZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHN0YXJ0RnJlc2ggPSAhdGhpcy5zZXNzaW9uIHx8IHRoaXMuaXNOZXdBZFNlZ21lbnRJblBvZCh0aGlzLnNlc3Npb24sIGFkU3RhdGUpO1xuICAgIGlmIChzdGFydEZyZXNoKSB7XG4gICAgICBpZiAodGhpcy5zZXNzaW9uICYmICF0aGlzLnNlc3Npb24uZmluYWxpemVkKSB7XG4gICAgICAgIC8vIFByZXZpb3VzIGFkIGluIHBvZCBmaW5pc2hlZCAtPiByZWNvcmQgYWNjdXJhdGUgb3V0Y29tZSBiZWZvcmUgc3RhcnRpbmcgbmV4dCBhZFxuICAgICAgICB0aGlzLmZpbmFsaXplQ3VycmVudFNlc3Npb24oJ3BvZC10cmFuc2l0aW9uJyk7XG4gICAgICAgIHRoaXMuZnNtLnRyYW5zaXRpb24oU1RBVEVTLkFEX0NPTVBMRVRFRCwgeyByZWFzb246ICdwb2QtdHJhbnNpdGlvbicgfSk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnBlbmRpbmdTa2lwVGltZXJJZCAhPT0gbnVsbCkge1xuICAgICAgICB0aGlzLnRpbWVycy5jbGVhclRpbWVvdXQodGhpcy5wZW5kaW5nU2tpcFRpbWVySWQpO1xuICAgICAgICB0aGlzLnBlbmRpbmdTa2lwVGltZXJJZCA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5za2lwVmVyaWZ5VGltZXJJZCAhPT0gbnVsbCkge1xuICAgICAgICB0aGlzLnRpbWVycy5jbGVhclRpbWVvdXQodGhpcy5za2lwVmVyaWZ5VGltZXJJZCk7XG4gICAgICAgIHRoaXMuc2tpcFZlcmlmeVRpbWVySWQgPSBudWxsO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnNlc3Npb24gPSB7XG4gICAgICAgIGlkOiBgJHtEYXRlLm5vdygpfS0ke01hdGgucmFuZG9tKCkudG9TdHJpbmcoMzYpLnNsaWNlKDIsIDcpfWAsXG4gICAgICAgIGFkUG9kSW5kZXg6IGFkU3RhdGUuYWRQb2RJbmRleCxcbiAgICAgICAgYWRQb2RUb3RhbDogYWRTdGF0ZS5hZFBvZFRvdGFsLFxuICAgICAgICBhZE1hcmtlcklkOiBhZFN0YXRlLmFkTWFya2VySWQsXG4gICAgICAgIHN0YXJ0ZWRBdDogRGF0ZS5ub3coKSxcbiAgICAgICAgbGFzdENvdW50ZG93blNlY29uZHM6IGFkU3RhdGUuY291bnRkb3duU2Vjb25kcyxcbiAgICAgICAgbWF4VmlkZW9UaW1lU2VlbjogdGhpcy52aWRlb0VsPy5jdXJyZW50VGltZSA/PyAwLFxuICAgICAgICB2aWRlb1NyYzogdGhpcy52aWRlb0VsPy5jdXJyZW50U3JjIHx8IHRoaXMudmlkZW9FbD8uc3JjIHx8ICcnLFxuICAgICAgICBkZXRlY3RlZFJlcG9ydGVkOiBmYWxzZSxcbiAgICAgICAgZmluYWxpemVkOiBmYWxzZSxcbiAgICAgICAgcGVuZGluZ1NraXA6IG51bGwsXG4gICAgICAgIHNraXBBdHRlbXB0Q291bnQ6IDAsXG4gICAgICAgIGxhc3RTa2lwQXR0ZW1wdEF0OiAwLFxuICAgICAgICBza2lwRmFpbGVkOiBmYWxzZSxcbiAgICAgICAgbXV0ZWQ6IGZhbHNlLFxuICAgICAgICBhY2NlbGVyYXRlZDogZmFsc2UsXG4gICAgICAgIHNwZWVkVXBTdGFydGVkQXQ6IDAsXG4gICAgICAgIHNwZWVkVXBSYXRlOiAxLFxuICAgICAgICB0YXJnZXRTcGVlZFJhdGU6IE1hdGgubWluKDE2LjAsIHRoaXMuY29uZmlnLnNwZWVkVXBSYXRlKSxcbiAgICAgICAgc3RhYmxlV29ya2luZ1JhdGU6IG51bGwsXG4gICAgICAgIHNwZWVkU3RhYmxlU2luY2U6IDAsXG4gICAgICAgIGxhc3RDb25maWdTcGVlZFJhdGU6IHRoaXMuY29uZmlnLnNwZWVkVXBSYXRlLFxuICAgICAgICByYXRlUmVzZXRDb3VudDogMCxcbiAgICAgICAgc3BlZWRGYWlsQ291bnQ6IDAsXG4gICAgICAgIHNwZWVkVXBSZWplY3RlZDogZmFsc2UsXG4gICAgICAgIHNwZWVkUmVqZWN0ZWRBdDogMCxcbiAgICAgICAgc3BlZWRSZWplY3Rpb25Sb3VuZHM6IDAsXG4gICAgICAgIGxhc3RCb29zdEF0OiAwLFxuICAgICAgICBsYXN0Qm9vc3RUYXJnZXRUaW1lOiAtMSxcbiAgICAgICAgc2Vla1JldmVydENvdW50OiAwLFxuICAgICAgICBzZWVrQm9vc3RSZWplY3RlZDogZmFsc2VcbiAgICAgIH07XG4gICAgfVxuXG4gICAgY29uc3Qgc2Vzc2lvbiA9IHRoaXMuc2Vzc2lvbiE7XG4gICAgaWYgKGFkU3RhdGUuY291bnRkb3duU2Vjb25kcyAhPT0gbnVsbCkge1xuICAgICAgc2Vzc2lvbi5sYXN0Q291bnRkb3duU2Vjb25kcyA9IGFkU3RhdGUuY291bnRkb3duU2Vjb25kcztcbiAgICB9XG4gICAgaWYgKHRoaXMudmlkZW9FbCAmJiBOdW1iZXIuaXNGaW5pdGUodGhpcy52aWRlb0VsLmN1cnJlbnRUaW1lKSkge1xuICAgICAgc2Vzc2lvbi5tYXhWaWRlb1RpbWVTZWVuID0gTWF0aC5tYXgoc2Vzc2lvbi5tYXhWaWRlb1RpbWVTZWVuLCB0aGlzLnZpZGVvRWwuY3VycmVudFRpbWUpO1xuICAgIH1cblxuICAgIGlmICghc2Vzc2lvbi5kZXRlY3RlZFJlcG9ydGVkKSB7XG4gICAgICBzZXNzaW9uLmRldGVjdGVkUmVwb3J0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5lbWl0QWRFdmVudCh7XG4gICAgICAgIGtpbmQ6ICdBRF9ERVRFQ1RFRCcsXG4gICAgICAgIHBsYXRmb3JtSWQ6IHRoaXMuYWRhcHRlci5wbGF0Zm9ybUlkLFxuICAgICAgICBwbGF0Zm9ybU5hbWU6IHRoaXMuYWRhcHRlci5kaXNwbGF5TmFtZSxcbiAgICAgICAgYWRUeXBlOiBhZFN0YXRlLmFkVHlwZSxcbiAgICAgICAgdGltZXN0YW1wOiBEYXRlLm5vdygpXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBIYW5kbGUgcGVuZGluZyBza2lwIHZlcmlmaWNhdGlvbiAmIGZhc3QgZmFsbGJhY2sgd2hlbiBZb3VUdWJlIGlnbm9yZXMgc3ludGhldGljIGlzVHJ1c3RlZD1mYWxzZSBjbGlja3NcbiAgICBpZiAoc2Vzc2lvbi5wZW5kaW5nU2tpcCAmJiAhc2Vzc2lvbi5wZW5kaW5nU2tpcC5kaXNhcHBlYXJlZCkge1xuICAgICAgY29uc3QgZWxhcHNlZCA9IERhdGUubm93KCkgLSBzZXNzaW9uLnBlbmRpbmdTa2lwLmNsaWNrZWRBdDtcbiAgICAgIGNvbnN0IGlzRGVkaWNhdGVkQWQgPSBCb29sZWFuKHRoaXMudmlkZW9FbCAmJiB0aGlzLmlzRGVkaWNhdGVkWW91VHViZUFkU3RyZWFtKHRoaXMudmlkZW9FbCwgYWRTdGF0ZSkpO1xuICAgICAgY29uc3QgbWF4UmV0cmllcyA9IGlzRGVkaWNhdGVkQWQgPyA2IDogMjtcbiAgICAgIGlmIChhZFN0YXRlLnNraXBBdmFpbGFibGUgJiYgZWxhcHNlZCA+PSAxNDApIHtcbiAgICAgICAgaWYgKHNlc3Npb24ucGVuZGluZ1NraXAucmV0cmllcyA8IG1heFJldHJpZXMgJiYgdGhpcy5jb25maWcuYXV0b1NraXApIHtcbiAgICAgICAgICBzZXNzaW9uLnBlbmRpbmdTa2lwLnJldHJpZXMgKz0gMTtcbiAgICAgICAgICBzZXNzaW9uLnBlbmRpbmdTa2lwLmNsaWNrZWRBdCA9IERhdGUubm93KCk7XG4gICAgICAgICAgdGhpcy5sb2cuZGVidWcoJ1NraXAgYnV0dG9uIHN0aWxsIHByZXNlbnQ7IHJldHJ5aW5nIGNsaWNrIGFuZCBhZHZhbmNpbmcgZGVkaWNhdGVkIGFkIHN0cmVhbSBpZiBlbGlnaWJsZScpO1xuICAgICAgICAgIHRoaXMucnVuQWRhcHRlclN5bmNPckFzeW5jKGFkU3RhdGUsICdza2lwJywgKCkgPT4ge30pO1xuICAgICAgICAgIGlmICh0aGlzLnZpZGVvRWwgJiYgaXNEZWRpY2F0ZWRBZCAmJiB0aGlzLmlzTWVkaWFQaXBlbGluZVByaW1lZCh0aGlzLnZpZGVvRWwpKSB7XG4gICAgICAgICAgICB0aGlzLmFkdmFuY2VZb3VUdWJlQWRUb0VuZCh0aGlzLnZpZGVvRWwpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmIChlbGFwc2VkID49IFNLSVBfVkVSSUZZX1RJTUVPVVRfTVMpIHtcbiAgICAgICAgICB0aGlzLmxvZy53YXJuKCdTa2lwIGJ1dHRvbiBkaWQgbm90IGRpc21pc3MgYWQ7IGNsZWFyaW5nIHBlbmRpbmcgc2tpcCBhbmQgZmFsbGluZyBiYWNrJyk7XG4gICAgICAgICAgc2Vzc2lvbi5wZW5kaW5nU2tpcCA9IG51bGw7XG4gICAgICAgICAgc2Vzc2lvbi5za2lwRmFpbGVkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBGU00gc3RhdGUgYWNjdXJhdGVseVxuICAgIGlmICghYWRTdGF0ZS5zdXBwb3J0ZWQgJiYgIWFkU3RhdGUuc2tpcEF2YWlsYWJsZSAmJiAhdGhpcy5jb25maWcubXV0ZUZhbGxiYWNrKSB7XG4gICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5VTlNVUFBPUlRFRCwgeyByZWFzb246IGFkU3RhdGUudW5zdXBwb3J0ZWRSZWFzb24gfHwgJ3Vuc3VwcG9ydGVkLWRlbGl2ZXJ5JyB9KTtcbiAgICAgIHRoaXMubGFzdEFjdGlvbiA9IEFDVElPTlMuVU5TVVBQT1JURUQ7XG4gICAgICBpZiAodGhpcy5jb25maWcuc2hvd092ZXJsYXkpIHtcbiAgICAgICAgdGhpcy5vdmVybGF5LnNob3codGhpcy5jb250YWluZXJFbCwge1xuICAgICAgICAgIG1lc3NhZ2U6IGFkU3RhdGUudW5zdXBwb3J0ZWRSZWFzb24gfHwgJ0FkIGNhbm5vdCBiZSBza2lwcGVkJyxcbiAgICAgICAgICBjb3VudGRvd25TZWNvbmRzOiBhZFN0YXRlLmNvdW50ZG93blNlY29uZHMsXG4gICAgICAgICAgdmFyaWFudDogJ3Vuc3VwcG9ydGVkJ1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdFN0YXR1cygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICghdGhpcy5mc20uaXNBZEFjdGl2ZSgpKSB7XG4gICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5BRF9ERVRFQ1RFRCwgeyBhZFR5cGU6IGFkU3RhdGUuYWRUeXBlIH0pO1xuICAgIH1cblxuICAgIGlmIChhZFN0YXRlLnNraXBBdmFpbGFibGUgJiYgIXNlc3Npb24ucGVuZGluZ1NraXAgJiYgIXNlc3Npb24uc2tpcEZhaWxlZCkge1xuICAgICAgaWYgKHRoaXMuZnNtLmdldFN0YXRlKCkgIT09IFNUQVRFUy5BRF9IQU5ETElORykge1xuICAgICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5BRF9TS0lQX0FWQUlMQUJMRSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChhZFN0YXRlLnNraXBwYWJsZSAmJiAhYWRTdGF0ZS5za2lwQXZhaWxhYmxlICYmIHRoaXMuZnNtLmdldFN0YXRlKCkgPT09IFNUQVRFUy5BRF9ERVRFQ1RFRCkge1xuICAgICAgdGhpcy5mc20udHJhbnNpdGlvbihTVEFURVMuQURfV0FJVElOR19GT1JfU0tJUCk7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLmNvbmZpZy5hdXRvSGFuZGxlKSB7XG4gICAgICB0aGlzLmxhc3RBY3Rpb24gPSBhZFN0YXRlLnNraXBBdmFpbGFibGUgPyBBQ1RJT05TLldBSVRJTkdfRk9SX1NLSVAgOiBBQ1RJT05TLlVOSEFORExFRDtcbiAgICAgIHRoaXMuZW1pdFN0YXR1cygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZXhlY3V0ZUFkSGFuZGxpbmcoYWRTdGF0ZSwgc2Vzc2lvbik7XG4gICAgdGhpcy5lbWl0U3RhdHVzKCk7XG4gIH1cblxuICBwcml2YXRlIGlzUHJvbWlzZUxpa2U8VD4odmFsOiBUIHwgUHJvbWlzZTxUPik6IHZhbCBpcyBQcm9taXNlPFQ+IHtcbiAgICByZXR1cm4gQm9vbGVhbih2YWwgJiYgdHlwZW9mICh2YWwgYXMgUHJvbWlzZTxUPikudGhlbiA9PT0gJ2Z1bmN0aW9uJyk7XG4gIH1cblxuICBwcml2YXRlIHJ1bkFkYXB0ZXJTeW5jT3JBc3luYyhcbiAgICBhZFN0YXRlOiBBZFN0YXRlLFxuICAgIGFjdGlvbjogJ3NraXAnIHwgJ3NwZWVkdXAnIHwgJ211dGUnLFxuICAgIG9uUmVzdWx0OiAocmVzOiBBZEhhbmRsaW5nUmVzdWx0IHwgbnVsbCkgPT4gdm9pZCxcbiAgICByYXRlT3ZlcnJpZGU/OiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgbGV0IHJhdzogQWRIYW5kbGluZ1Jlc3VsdCB8IFByb21pc2U8QWRIYW5kbGluZ1Jlc3VsdD47XG4gICAgdHJ5IHtcbiAgICAgIHJhdyA9IHRoaXMuYWRhcHRlci5oYW5kbGVBZChhZFN0YXRlLCB7XG4gICAgICAgIGFjdGlvbixcbiAgICAgICAgcmF0ZTogcmF0ZU92ZXJyaWRlID8/IHRoaXMuY29uZmlnLnNwZWVkVXBSYXRlLFxuICAgICAgICBwbGF5ZXJNYW5hZ2VyOiB0aGlzLnBsYXliYWNrLFxuICAgICAgICBjb25maWc6IHRoaXMuY29uZmlnXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgIHRoaXMubG9nLndhcm4oYEFkYXB0ZXIgaGFuZGxlQWQoJHthY3Rpb259KSBmYWlsZWRgLCBlcnIpO1xuICAgICAgb25SZXN1bHQobnVsbCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaXNQcm9taXNlTGlrZShyYXcpKSB7XG4gICAgICByYXdcbiAgICAgICAgLnRoZW4oKHJlc29sdmVkKSA9PiBvblJlc3VsdChyZXNvbHZlZCkpXG4gICAgICAgIC5jYXRjaCgoZXJyKSA9PiB7XG4gICAgICAgICAgdGhpcy5sb2cud2FybihgQXN5bmMgYWRhcHRlciBoYW5kbGVBZCgke2FjdGlvbn0pIGZhaWxlZGAsIGVycik7XG4gICAgICAgICAgb25SZXN1bHQobnVsbCk7XG4gICAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBvblJlc3VsdChyYXcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZXhlY3V0ZUFkSGFuZGxpbmcoYWRTdGF0ZTogQWRTdGF0ZSwgc2Vzc2lvbjogQWRTZXNzaW9uKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZGVzdHJveWVkIHx8ICF0aGlzLnN0YXJ0ZWQgfHwgIXRoaXMuY29uZmlnLmVuYWJsZWQgfHwgc2Vzc2lvbi5maW5hbGl6ZWQpIHJldHVybjtcblxuICAgIC8vIFJlLXN5bmMgdGFyZ2V0U3BlZWRSYXRlIE9OTFkgd2hlbiB0aGUgdXNlciBhY3RpdmVseSBjaGFuZ2VzIEFkIFNwZWVkLVVwIGluIFBvcHVwL1NldHRpbmdzLFxuICAgIC8vIG5ldmVyIG92ZXJ3cml0aW5nIGFkYXB0aXZlIERSTSBzdGVwLWRvd24gKDE2IC0+IDggLT4gNCAtPiAyIC0+IDEuNSkgb24gcGVyaW9kaWMgdGlja3NcbiAgICBpZiAoc2Vzc2lvbi5sYXN0Q29uZmlnU3BlZWRSYXRlICE9PSB0aGlzLmNvbmZpZy5zcGVlZFVwUmF0ZSkge1xuICAgICAgc2Vzc2lvbi5sYXN0Q29uZmlnU3BlZWRSYXRlID0gdGhpcy5jb25maWcuc3BlZWRVcFJhdGU7XG4gICAgICBzZXNzaW9uLnRhcmdldFNwZWVkUmF0ZSA9IE1hdGgubWluKDE2LjAsIHRoaXMuY29uZmlnLnNwZWVkVXBSYXRlKTtcbiAgICAgIHNlc3Npb24uc3RhYmxlV29ya2luZ1JhdGUgPSBudWxsO1xuICAgICAgc2Vzc2lvbi5zcGVlZFN0YWJsZVNpbmNlID0gMDtcbiAgICAgIHNlc3Npb24ucmF0ZVJlc2V0Q291bnQgPSAwO1xuICAgICAgc2Vzc2lvbi5zcGVlZEZhaWxDb3VudCA9IDA7XG4gICAgICBzZXNzaW9uLnNwZWVkVXBSZWplY3RlZCA9IGZhbHNlO1xuICAgICAgc2Vzc2lvbi5zcGVlZFJlamVjdGVkQXQgPSAwO1xuICAgICAgc2Vzc2lvbi5zcGVlZFJlamVjdGlvblJvdW5kcyA9IDA7XG4gICAgICBzZXNzaW9uLnNlZWtSZXZlcnRDb3VudCA9IDA7XG4gICAgICBzZXNzaW9uLnNlZWtCb29zdFJlamVjdGVkID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gMS4gTmF0aXZlIFNraXAgQ29udHJvbCAoaGlnaGVzdCBwcmlvcml0eSwgYWxsb3dzIHJhcGlkIGJvdW5kZWQgcmV0cmllcyBpZiBidXR0b24gd2FzIGFuaW1hdGluZylcbiAgICBjb25zdCBjYW5SZXRyeVNraXAgPVxuICAgICAgIXNlc3Npb24uc2tpcEZhaWxlZCAmJlxuICAgICAgKHNlc3Npb24uc2tpcEF0dGVtcHRDb3VudCA9PT0gMCB8fCAoc2Vzc2lvbi5za2lwQXR0ZW1wdENvdW50IDwgNCAmJiBEYXRlLm5vdygpIC0gc2Vzc2lvbi5sYXN0U2tpcEF0dGVtcHRBdCA+PSAzMDApKTtcblxuICAgIGlmICh0aGlzLmNvbmZpZy5hdXRvU2tpcCAmJiBhZFN0YXRlLnNraXBBdmFpbGFibGUgJiYgIXNlc3Npb24ucGVuZGluZ1NraXAgJiYgY2FuUmV0cnlTa2lwKSB7XG4gICAgICBpZiAodGhpcy5wZW5kaW5nU2tpcFRpbWVySWQgPT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5mc20udHJhbnNpdGlvbihTVEFURVMuQURfSEFORExJTkcsIHsgbWVjaGFuaXNtOiAnc2tpcC1jbGljaycgfSk7XG4gICAgICAgIGNvbnN0IGRlbGF5ID0gTWF0aC5tYXgoMCwgTnVtYmVyKHRoaXMuY29uZmlnLnNraXBEZWxheU1zKSB8fCAwKTtcblxuICAgICAgICBjb25zdCBydW5Ta2lwID0gKCkgPT4ge1xuICAgICAgICAgIHRoaXMucGVuZGluZ1NraXBUaW1lcklkID0gbnVsbDtcbiAgICAgICAgICBpZiAodGhpcy5kZXN0cm95ZWQgfHwgIXRoaXMuc3RhcnRlZCB8fCAhdGhpcy5jb25maWcuZW5hYmxlZCB8fCBzZXNzaW9uLmZpbmFsaXplZCkgcmV0dXJuO1xuICAgICAgICAgIGNvbnN0IHJlbWFpbmluZyA9IHRoaXMuY29tcHV0ZVJlbWFpbmluZ1NlY29uZHMoYWRTdGF0ZSk7XG4gICAgICAgICAgdGhpcy5sYXN0QWN0aW9uID0gQUNUSU9OUy5DTElDS0lOR19TS0lQO1xuICAgICAgICAgIHNlc3Npb24uc2tpcEF0dGVtcHRDb3VudCArPSAxO1xuICAgICAgICAgIHNlc3Npb24ubGFzdFNraXBBdHRlbXB0QXQgPSBEYXRlLm5vdygpO1xuICAgICAgICAgIHRoaXMucnVuQWRhcHRlclN5bmNPckFzeW5jKGFkU3RhdGUsICdza2lwJywgKHJlcykgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMuZGVzdHJveWVkIHx8ICF0aGlzLnN0YXJ0ZWQgfHwgc2Vzc2lvbi5maW5hbGl6ZWQpIHJldHVybjtcbiAgICAgICAgICAgIGlmIChyZXM/LnNraXBDbGlja2VkKSB7XG4gICAgICAgICAgICAgIHNlc3Npb24ucGVuZGluZ1NraXAgPSB7XG4gICAgICAgICAgICAgICAgY2xpY2tlZEF0OiBEYXRlLm5vdygpLFxuICAgICAgICAgICAgICAgIGJ1dHRvblJlZjogYWRTdGF0ZS5za2lwQ29udHJvbCxcbiAgICAgICAgICAgICAgICByZW1haW5pbmdCZWZvcmVTa2lwOiByZW1haW5pbmcsXG4gICAgICAgICAgICAgICAgcmV0cmllczogMCxcbiAgICAgICAgICAgICAgICBkaXNhcHBlYXJlZDogZmFsc2VcbiAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgaWYgKHRoaXMuY29uZmlnLnNob3dPdmVybGF5KSB7XG4gICAgICAgICAgICAgICAgdGhpcy5vdmVybGF5LnNob3codGhpcy5jb250YWluZXJFbCwge1xuICAgICAgICAgICAgICAgICAgbWVzc2FnZTogJ1NraXBwaW5nIGFkXHUyMDI2JyxcbiAgICAgICAgICAgICAgICAgIHZhcmlhbnQ6ICdza2lwcGVkJ1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIGlmICh0aGlzLnNraXBWZXJpZnlUaW1lcklkICE9PSBudWxsKSB7XG4gICAgICAgICAgICAgICAgdGhpcy50aW1lcnMuY2xlYXJUaW1lb3V0KHRoaXMuc2tpcFZlcmlmeVRpbWVySWQpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIHRoaXMuc2tpcFZlcmlmeVRpbWVySWQgPSB0aGlzLnRpbWVycy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgICAgICB0aGlzLnNraXBWZXJpZnlUaW1lcklkID0gbnVsbDtcbiAgICAgICAgICAgICAgICBpZiAoIXRoaXMuZGVzdHJveWVkICYmIHRoaXMuc3RhcnRlZCkge1xuICAgICAgICAgICAgICAgICAgdGhpcy5ldmFsdWF0ZU5vdygnc2tpcC12ZXJpZnknKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIH0sIDE2MCk7XG4gICAgICAgICAgICAgIHRoaXMuZW1pdFN0YXR1cyh0cnVlKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc2Vzc2lvbi5za2lwQXR0ZW1wdENvdW50ID49IDMpIHtcbiAgICAgICAgICAgICAgc2Vzc2lvbi5za2lwRmFpbGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgfTtcblxuICAgICAgICBpZiAoZGVsYXkgPT09IDApIHtcbiAgICAgICAgICBydW5Ta2lwKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5wZW5kaW5nU2tpcFRpbWVySWQgPSB0aGlzLnRpbWVycy5zZXRUaW1lb3V0KHJ1blNraXAsIGRlbGF5KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGZpbmFsaXplRmFsbGJhY2tTdGVwID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuZGVzdHJveWVkIHx8ICF0aGlzLnN0YXJ0ZWQgfHwgc2Vzc2lvbi5maW5hbGl6ZWQpIHJldHVybjtcblxuICAgICAgaWYgKHNlc3Npb24uYWNjZWxlcmF0ZWQgfHwgc2Vzc2lvbi5tdXRlZCkge1xuICAgICAgICBpZiAodGhpcy5mc20uZ2V0U3RhdGUoKSAhPT0gU1RBVEVTLkFEX0hBTkRMSU5HKSB7XG4gICAgICAgICAgdGhpcy5mc20udHJhbnNpdGlvbihTVEFURVMuQURfSEFORExJTkcsIHtcbiAgICAgICAgICAgIG11dGVkOiBzZXNzaW9uLm11dGVkLFxuICAgICAgICAgICAgYWNjZWxlcmF0ZWQ6IHNlc3Npb24uYWNjZWxlcmF0ZWRcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICghYWRTdGF0ZS5zdXBwb3J0ZWQpIHtcbiAgICAgICAgdGhpcy5mc20udHJhbnNpdGlvbihTVEFURVMuVU5TVVBQT1JURUQsIHsgcmVhc29uOiBhZFN0YXRlLnVuc3VwcG9ydGVkUmVhc29uIHx8ICduby1mYWxsYmFjaycgfSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChzZXNzaW9uLnBlbmRpbmdTa2lwKSB7XG4gICAgICAgIHRoaXMubGFzdEFjdGlvbiA9IEFDVElPTlMuQ0xJQ0tJTkdfU0tJUDtcbiAgICAgIH0gZWxzZSBpZiAoYWRTdGF0ZS5za2lwcGFibGUgJiYgIWFkU3RhdGUuc2tpcEF2YWlsYWJsZSkge1xuICAgICAgICB0aGlzLmxhc3RBY3Rpb24gPSBzZXNzaW9uLm11dGVkID8gQUNUSU9OUy5TS0lQX0FORF9NVVRFIDogQUNUSU9OUy5XQUlUSU5HX0ZPUl9TS0lQO1xuICAgICAgfSBlbHNlIGlmIChzZXNzaW9uLmFjY2VsZXJhdGVkICYmICFzZXNzaW9uLnNwZWVkVXBSZWplY3RlZCkge1xuICAgICAgICB0aGlzLmxhc3RBY3Rpb24gPSBBQ1RJT05TLkZBU1RfRk9SV0FSREVEO1xuICAgICAgfSBlbHNlIGlmIChzZXNzaW9uLm11dGVkKSB7XG4gICAgICAgIHRoaXMubGFzdEFjdGlvbiA9IEFDVElPTlMuTVVURUQ7XG4gICAgICB9IGVsc2UgaWYgKCFhZFN0YXRlLnN1cHBvcnRlZCkge1xuICAgICAgICB0aGlzLmxhc3RBY3Rpb24gPSBBQ1RJT05TLlVOU1VQUE9SVEVEO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5sYXN0QWN0aW9uID0gQUNUSU9OUy5VTkhBTkRMRUQ7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmNvbmZpZy5zaG93T3ZlcmxheSkge1xuICAgICAgICBjb25zdCBwb2QgPSBhZFN0YXRlLmFkUG9kSW5kZXggJiYgYWRTdGF0ZS5hZFBvZFRvdGFsID8gYCAoJHthZFN0YXRlLmFkUG9kSW5kZXh9LyR7YWRTdGF0ZS5hZFBvZFRvdGFsfSlgIDogJyc7XG4gICAgICAgIGxldCBtc2cgPSBgQWQgZGV0ZWN0ZWQke3BvZH1gO1xuICAgICAgICBsZXQgdmFyaWFudDogJ2RlZmF1bHQnIHwgJ3NraXBwZWQnIHwgJ211dGVkJyB8ICd1bnN1cHBvcnRlZCcgPSAnZGVmYXVsdCc7XG5cbiAgICAgICAgaWYgKHNlc3Npb24ucGVuZGluZ1NraXApIHtcbiAgICAgICAgICBtc2cgPSAnU2tpcHBpbmcgYWRcdTIwMjYnO1xuICAgICAgICAgIHZhcmlhbnQgPSAnc2tpcHBlZCc7XG4gICAgICAgIH0gZWxzZSBpZiAoYWRTdGF0ZS5za2lwcGFibGUgJiYgIWFkU3RhdGUuc2tpcEF2YWlsYWJsZSkge1xuICAgICAgICAgIG1zZyA9IHNlc3Npb24ubXV0ZWQgPyBgV2FpdGluZyBmb3Igc2tpcCBcdTAwQjcgTXV0ZWQke3BvZH1gIDogYFdhaXRpbmcgZm9yIHNraXAke3BvZH1gO1xuICAgICAgICAgIHZhcmlhbnQgPSAnbXV0ZWQnO1xuICAgICAgICB9IGVsc2UgaWYgKHNlc3Npb24uYWNjZWxlcmF0ZWQgJiYgIXNlc3Npb24uc3BlZWRVcFJlamVjdGVkKSB7XG4gICAgICAgICAgY29uc3QgYm9vc3RBY3RpdmUgPVxuICAgICAgICAgICAgdGhpcy5jb25maWcuc3BlZWRVcFJhdGUgPiAxNiAmJlxuICAgICAgICAgICAgc2Vzc2lvbi5zcGVlZFVwUmF0ZSA+PSAxNS41ICYmXG4gICAgICAgICAgICAhc2Vzc2lvbi5zZWVrQm9vc3RSZWplY3RlZCAmJlxuICAgICAgICAgICAgc2Vzc2lvbi5sYXN0Qm9vc3RBdCA+IDA7XG4gICAgICAgICAgY29uc3QgZGlzcGxheVJhdGUgPSBib29zdEFjdGl2ZSA/IHRoaXMuY29uZmlnLnNwZWVkVXBSYXRlIDogc2Vzc2lvbi5zcGVlZFVwUmF0ZTtcbiAgICAgICAgICBtc2cgPSBzZXNzaW9uLm11dGVkXG4gICAgICAgICAgICA/IGBGYXN0LWZvcndhcmRpbmcgJHtkaXNwbGF5UmF0ZX14IFx1MDBCNyBNdXRlZCR7cG9kfWBcbiAgICAgICAgICAgIDogYEZhc3QtZm9yd2FyZGluZyAke2Rpc3BsYXlSYXRlfXgke3BvZH1gO1xuICAgICAgICAgIHZhcmlhbnQgPSAnc2tpcHBlZCc7XG4gICAgICAgIH0gZWxzZSBpZiAoc2Vzc2lvbi5tdXRlZCkge1xuICAgICAgICAgIG1zZyA9IGFkU3RhdGUuaXNMaXZlU3RyZWFtXG4gICAgICAgICAgICA/ICdMaXZlIGFkIGJyZWFrIFx1MDBCNyBNdXRlZCdcbiAgICAgICAgICAgIDogc2Vzc2lvbi5zcGVlZFVwUmVqZWN0ZWRcbiAgICAgICAgICAgICAgPyBgQWQgbXV0ZWQgKERSTSAxeCkke3BvZH1gXG4gICAgICAgICAgICAgIDogYEFkIG11dGVkJHtwb2R9YDtcbiAgICAgICAgICB2YXJpYW50ID0gJ211dGVkJztcbiAgICAgICAgfSBlbHNlIGlmICghYWRTdGF0ZS5zdXBwb3J0ZWQpIHtcbiAgICAgICAgICBtc2cgPSBhZFN0YXRlLnVuc3VwcG9ydGVkUmVhc29uIHx8ICdVbnNraXBwYWJsZSBhZCc7XG4gICAgICAgICAgdmFyaWFudCA9ICd1bnN1cHBvcnRlZCc7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLm92ZXJsYXkuc2hvdyh0aGlzLmNvbnRhaW5lckVsLCB7XG4gICAgICAgICAgbWVzc2FnZTogbXNnLFxuICAgICAgICAgIGNvdW50ZG93blNlY29uZHM6IGFkU3RhdGUuY291bnRkb3duU2Vjb25kcyA/PyB0aGlzLmNvbXB1dGVSZW1haW5pbmdTZWNvbmRzKGFkU3RhdGUpLFxuICAgICAgICAgIHZhcmlhbnRcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLm92ZXJsYXkuaGlkZSgpO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0U3RhdHVzKCk7XG4gICAgfTtcblxuICAgIGNvbnN0IHJ1bk11dGVTdGVwID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuY29uZmlnLm11dGVGYWxsYmFjayAmJiAhdGhpcy5wbGF5YmFjay5pc1VzZXJNdXRlT3ZlcnJpZGRlbigpKSB7XG4gICAgICAgIHRoaXMucnVuQWRhcHRlclN5bmNPckFzeW5jKGFkU3RhdGUsICdtdXRlJywgKHJlcykgPT4ge1xuICAgICAgICAgIGlmIChyZXM/Lm11dGVkKSB7XG4gICAgICAgICAgICBzZXNzaW9uLm11dGVkID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgICAgZmluYWxpemVGYWxsYmFja1N0ZXAoKTtcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBmaW5hbGl6ZUZhbGxiYWNrU3RlcCgpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICAvLyAyLiBTYWZlIFNwZWVkLVVwIChub24tbGl2ZSBzdHJlYW1zIG9uIHBsYXRmb3JtcyBhbGxvd2luZyByYXRlIGNvbnRyb2wsIG5ldmVyIG9uIGxpdmUgU1NBSSBicmVha3MpXG4gICAgLy8gQWRhcHRpdmVseSBzdGVwcyBkb3duICgxNiAtPiA4IC0+IDQgLT4gMiAtPiAxLjUpLCBoZWFscyByZXNldHMgb25jZSBzcGVlZCBzdGFiaWxpemVzLFxuICAgIC8vIGlnbm9yZXMgTVNFIHJlYnVmZmVyaW5nIHdhaXRzLCBhbmQgcmUtcHJvYmVzIGxvbmcgMTIwcy0yMDBzKyBhZCBicmVha3MgYWZ0ZXIgY29vbGRvd24uXG4gICAgY29uc3Qgbm93ID0gRGF0ZS5ub3coKTtcbiAgICBjb25zdCBjdXJyZW50UmF0ZSA9IHRoaXMudmlkZW9FbD8ucGxheWJhY2tSYXRlID8/IDE7XG4gICAgY29uc3QgYnVmZmVyaW5nID0gdGhpcy5pc0FjdGl2ZWx5QnVmZmVyaW5nKHRoaXMudmlkZW9FbCk7XG4gICAgY29uc3QgcmVtYWluaW5nU2VjcyA9IHRoaXMuY29tcHV0ZVJlbWFpbmluZ1NlY29uZHMoYWRTdGF0ZSk7XG5cbiAgICBpZiAoXG4gICAgICBzZXNzaW9uLnNwZWVkVXBSZWplY3RlZCAmJlxuICAgICAgIWFkU3RhdGUuaXNMaXZlU3RyZWFtICYmXG4gICAgICB0aGlzLmNvbmZpZy5zcGVlZFVwRmFsbGJhY2sgJiZcbiAgICAgIHRoaXMuYWRhcHRlci5jYXBhYmlsaXRpZXMuc3VwcG9ydHNTcGVlZFVwICYmXG4gICAgICAhYnVmZmVyaW5nICYmXG4gICAgICBzZXNzaW9uLnNwZWVkUmVqZWN0aW9uUm91bmRzIDwgTUFYX1NQRUVEX1JFSkVDVElPTl9ST1VORFMgJiZcbiAgICAgIHNlc3Npb24uc3BlZWRSZWplY3RlZEF0ID4gMCAmJlxuICAgICAgbm93IC0gc2Vzc2lvbi5zcGVlZFJlamVjdGVkQXQgPj0gU1BFRURfUkVQUk9CRV9DT09MRE9XTl9NUyAmJlxuICAgICAgKHJlbWFpbmluZ1NlY3MgPT09IG51bGwgfHwgcmVtYWluaW5nU2VjcyA+PSA4KVxuICAgICkge1xuICAgICAgc2Vzc2lvbi5zcGVlZFVwUmVqZWN0ZWQgPSBmYWxzZTtcbiAgICAgIHNlc3Npb24ucmF0ZVJlc2V0Q291bnQgPSAwO1xuICAgICAgc2Vzc2lvbi5zcGVlZEZhaWxDb3VudCA9IDA7XG4gICAgICBzZXNzaW9uLnNwZWVkU3RhYmxlU2luY2UgPSAwO1xuICAgICAgc2Vzc2lvbi50YXJnZXRTcGVlZFJhdGUgPSBNYXRoLm1pbihcbiAgICAgICAgdGhpcy5jb25maWcuc3BlZWRVcFJhdGUsXG4gICAgICAgIHNlc3Npb24uc3RhYmxlV29ya2luZ1JhdGUgfHwgTWF0aC5taW4oNC4wLCB0aGlzLmNvbmZpZy5zcGVlZFVwUmF0ZSlcbiAgICAgICk7XG4gICAgICBzZXNzaW9uLnN0YWJsZVdvcmtpbmdSYXRlID0gbnVsbDtcbiAgICB9XG5cbiAgICBjb25zdCByYXRlV2FzUmVzZXRCeVBsYXllciA9IHNlc3Npb24uYWNjZWxlcmF0ZWQgJiYgTWF0aC5hYnMoY3VycmVudFJhdGUgLSBzZXNzaW9uLnNwZWVkVXBSYXRlKSA+IDAuMjU7XG5cbiAgICBpZiAoc2Vzc2lvbi5hY2NlbGVyYXRlZCAmJiAhc2Vzc2lvbi5zcGVlZFVwUmVqZWN0ZWQgJiYgIXJhdGVXYXNSZXNldEJ5UGxheWVyICYmIGN1cnJlbnRSYXRlID49IDEuMzUgJiYgIWJ1ZmZlcmluZykge1xuICAgICAgaWYgKHNlc3Npb24uc3BlZWRTdGFibGVTaW5jZSA9PT0gMCkge1xuICAgICAgICBzZXNzaW9uLnNwZWVkU3RhYmxlU2luY2UgPSBub3c7XG4gICAgICB9IGVsc2UgaWYgKG5vdyAtIHNlc3Npb24uc3BlZWRTdGFibGVTaW5jZSA+PSBTUEVFRF9TVEFCTEVfSEVBTF9NUykge1xuICAgICAgICBzZXNzaW9uLnJhdGVSZXNldENvdW50ID0gMDtcbiAgICAgICAgc2Vzc2lvbi5zcGVlZEZhaWxDb3VudCA9IDA7XG4gICAgICAgIHNlc3Npb24uc3RhYmxlV29ya2luZ1JhdGUgPSBzZXNzaW9uLnNwZWVkVXBSYXRlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChyYXRlV2FzUmVzZXRCeVBsYXllciAmJiAhYnVmZmVyaW5nKSB7XG4gICAgICBzZXNzaW9uLnJhdGVSZXNldENvdW50ICs9IDE7XG4gICAgICBzZXNzaW9uLnNwZWVkU3RhYmxlU2luY2UgPSAwO1xuICAgICAgY29uc3Qgc3RlcFRocmVzaG9sZCA9IHNlc3Npb24uc3RhYmxlV29ya2luZ1JhdGUgIT09IG51bGwgPyAzIDogMjtcbiAgICAgIC8vIElmIHBsYXllciBjYXBwZWQgdG8gYSBzbG93ZXIgcGVybWl0dGVkIHJhdGUgKGUuZy4gNHggb3IgMS41eCkgcmF0aGVyIHRoYW4gMS4weCwgYWRvcHQgdGhhdCBjZWlsaW5nXG4gICAgICBpZiAoc2Vzc2lvbi5yYXRlUmVzZXRDb3VudCA+PSBzdGVwVGhyZXNob2xkICYmIGN1cnJlbnRSYXRlID49IDEuNCAmJiBjdXJyZW50UmF0ZSA8IHNlc3Npb24udGFyZ2V0U3BlZWRSYXRlIC0gMC4yNSkge1xuICAgICAgICBzZXNzaW9uLnRhcmdldFNwZWVkUmF0ZSA9IE1hdGgubWF4KDEuNSwgTWF0aC5mbG9vcihjdXJyZW50UmF0ZSAqIDIpIC8gMik7XG4gICAgICB9IGVsc2UgaWYgKHNlc3Npb24ucmF0ZVJlc2V0Q291bnQgPj0gc3RlcFRocmVzaG9sZCAmJiBNYXRoLmFicyhjdXJyZW50UmF0ZSAtIDEuMCkgPCAwLjEpIHtcbiAgICAgICAgY29uc3QgbG93ZXJTdGVwcyA9IFs4LCA0LCAyLCAxLjVdLmZpbHRlcigocikgPT4gciA8IHNlc3Npb24udGFyZ2V0U3BlZWRSYXRlIC0gMC4xKTtcbiAgICAgICAgaWYgKGxvd2VyU3RlcHMubGVuZ3RoID4gMCAmJiBzZXNzaW9uLnJhdGVSZXNldENvdW50IDw9IDYpIHtcbiAgICAgICAgICBzZXNzaW9uLnRhcmdldFNwZWVkUmF0ZSA9IGxvd2VyU3RlcHNbMF07XG4gICAgICAgIH0gZWxzZSBpZiAoc2Vzc2lvbi5yYXRlUmVzZXRDb3VudCA+PSA3KSB7XG4gICAgICAgICAgc2Vzc2lvbi5zcGVlZFVwUmVqZWN0ZWQgPSB0cnVlO1xuICAgICAgICAgIHNlc3Npb24uYWNjZWxlcmF0ZWQgPSBmYWxzZTtcbiAgICAgICAgICBzZXNzaW9uLnNwZWVkUmVqZWN0ZWRBdCA9IG5vdztcbiAgICAgICAgICBzZXNzaW9uLnNwZWVkUmVqZWN0aW9uUm91bmRzICs9IDE7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoc2Vzc2lvbi5yYXRlUmVzZXRDb3VudCA+PSA3KSB7XG4gICAgICAgIHNlc3Npb24uc3BlZWRVcFJlamVjdGVkID0gdHJ1ZTtcbiAgICAgICAgc2Vzc2lvbi5hY2NlbGVyYXRlZCA9IGZhbHNlO1xuICAgICAgICBzZXNzaW9uLnNwZWVkUmVqZWN0ZWRBdCA9IG5vdztcbiAgICAgICAgc2Vzc2lvbi5zcGVlZFJlamVjdGlvblJvdW5kcyArPSAxO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IG5lZWRzU3BlZWRVcCA9XG4gICAgICB0aGlzLmNvbmZpZy5zcGVlZFVwRmFsbGJhY2sgJiZcbiAgICAgICFhZFN0YXRlLmlzTGl2ZVN0cmVhbSAmJlxuICAgICAgIXNlc3Npb24uc3BlZWRVcFJlamVjdGVkICYmXG4gICAgICAhYnVmZmVyaW5nICYmXG4gICAgICB0aGlzLmFkYXB0ZXIuY2FwYWJpbGl0aWVzLnN1cHBvcnRzU3BlZWRVcCAmJlxuICAgICAgdGhpcy5pc01lZGlhUGlwZWxpbmVQcmltZWQodGhpcy52aWRlb0VsKSAmJlxuICAgICAgKCFzZXNzaW9uLmFjY2VsZXJhdGVkIHx8IHJhdGVXYXNSZXNldEJ5UGxheWVyKTtcblxuICAgIGlmIChuZWVkc1NwZWVkVXApIHtcbiAgICAgIHRoaXMucnVuQWRhcHRlclN5bmNPckFzeW5jKFxuICAgICAgICBhZFN0YXRlLFxuICAgICAgICAnc3BlZWR1cCcsXG4gICAgICAgIChyZXMpID0+IHtcbiAgICAgICAgICBpZiAocmVzPy5hY2NlbGVyYXRlZCkge1xuICAgICAgICAgICAgaWYgKCFzZXNzaW9uLmFjY2VsZXJhdGVkKSB7XG4gICAgICAgICAgICAgIHNlc3Npb24uYWNjZWxlcmF0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgICBzZXNzaW9uLnNwZWVkVXBTdGFydGVkQXQgPSBEYXRlLm5vdygpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3QgYXBwbGllZFJhdGUgPSByZXMucmF0ZUFwcGxpZWQgfHwgdGhpcy52aWRlb0VsPy5wbGF5YmFja1JhdGUgfHwgc2Vzc2lvbi50YXJnZXRTcGVlZFJhdGU7XG4gICAgICAgICAgICBzZXNzaW9uLnNwZWVkVXBSYXRlID0gYXBwbGllZFJhdGU7XG4gICAgICAgICAgICBpZiAoYXBwbGllZFJhdGUgPCBzZXNzaW9uLnRhcmdldFNwZWVkUmF0ZSAtIDAuMSkge1xuICAgICAgICAgICAgICBzZXNzaW9uLnRhcmdldFNwZWVkUmF0ZSA9IGFwcGxpZWRSYXRlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgc2Vzc2lvbi5zcGVlZEZhaWxDb3VudCA9IDA7XG4gICAgICAgICAgICBpZiAoc2Vzc2lvbi5zcGVlZFN0YWJsZVNpbmNlID09PSAwKSB7XG4gICAgICAgICAgICAgIHNlc3Npb24uc3BlZWRTdGFibGVTaW5jZSA9IERhdGUubm93KCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNlc3Npb24uc3BlZWRGYWlsQ291bnQgKz0gMTtcbiAgICAgICAgICAgIHNlc3Npb24uc3BlZWRTdGFibGVTaW5jZSA9IDA7XG4gICAgICAgICAgICBpZiAoc2Vzc2lvbi5zcGVlZEZhaWxDb3VudCA+PSAzKSB7XG4gICAgICAgICAgICAgIHNlc3Npb24uc3BlZWRVcFJlamVjdGVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgc2Vzc2lvbi5hY2NlbGVyYXRlZCA9IGZhbHNlO1xuICAgICAgICAgICAgICBzZXNzaW9uLnNwZWVkUmVqZWN0ZWRBdCA9IERhdGUubm93KCk7XG4gICAgICAgICAgICAgIHNlc3Npb24uc3BlZWRSZWplY3Rpb25Sb3VuZHMgKz0gMTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKHRoaXMudmlkZW9FbCkge1xuICAgICAgICAgICAgdGhpcy5hcHBseUh5YnJpZFNlZWtCb29zdCh0aGlzLnZpZGVvRWwsIGFkU3RhdGUsIHNlc3Npb24pO1xuICAgICAgICAgIH1cbiAgICAgICAgICBydW5NdXRlU3RlcCgpO1xuICAgICAgICB9LFxuICAgICAgICBzZXNzaW9uLnRhcmdldFNwZWVkUmF0ZVxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKHRoaXMudmlkZW9FbCkge1xuICAgICAgICB0aGlzLmFwcGx5SHlicmlkU2Vla0Jvb3N0KHRoaXMudmlkZW9FbCwgYWRTdGF0ZSwgc2Vzc2lvbik7XG4gICAgICB9XG4gICAgICBydW5NdXRlU3RlcCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcHJvY2Vzc05vQWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZnNtLmlzQWRBY3RpdmUoKSkge1xuICAgICAgaWYgKHRoaXMucGVuZGluZ0VuZFRpbWVySWQgPT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5wZW5kaW5nRW5kVGltZXJJZCA9IHRoaXMudGltZXJzLnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgIHRoaXMucGVuZGluZ0VuZFRpbWVySWQgPSBudWxsO1xuICAgICAgICAgIGlmICh0aGlzLmRlc3Ryb3llZCB8fCAhdGhpcy5zdGFydGVkKSByZXR1cm47XG4gICAgICAgICAgdGhpcy5jb25maXJtQW5kRmluYWxpemVBZEVuZCgpO1xuICAgICAgICB9LCBBRF9FTkRfQ09ORklSTV9NUyk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3QgPSB0aGlzLmZzbS5nZXRTdGF0ZSgpO1xuICAgIGlmIChzdCA9PT0gU1RBVEVTLlBMQVlFUl9SRUFEWSB8fCBzdCA9PT0gU1RBVEVTLkNPTlRFTlRfUkVTVU1FRCB8fCBzdCA9PT0gU1RBVEVTLlBMQVlFUl9JTklUSUFMSVpJTkcpIHtcbiAgICAgIHRoaXMuZnNtLnRyYW5zaXRpb24oU1RBVEVTLkNPTlRFTlRfUExBWUlORyk7XG4gICAgfVxuICAgIHRoaXMubGFzdEFjdGlvbiA9IEFDVElPTlMuTk9ORTtcbiAgICB0aGlzLmVtaXRTdGF0dXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29uZmlybUFuZEZpbmFsaXplQWRFbmQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN5bmNQbGF5ZXIoKSkgcmV0dXJuO1xuXG4gICAgLy8gUmUtY2hlY2sgb25jZSBzbyByYXBpZCBwb2QgdHJhbnNpdGlvbnMgKEFkIDEgLT4gQWQgMikgZG9uJ3QgcHJlbWF0dXJlbHkgdW5tdXRlXG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlY2hlY2sgPSB0aGlzLmFkYXB0ZXIuZGV0ZWN0QWRTdGF0ZSh0aGlzLnZpZGVvRWwsIHRoaXMuY29udGFpbmVyRWwpO1xuICAgICAgaWYgKHJlY2hlY2suaXNBZCkge1xuICAgICAgICB0aGlzLnByb2Nlc3NBY3RpdmVBZChyZWNoZWNrLCAnZW5kLXJlY2hlY2snKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCB0byBjbGVhbnVwIG9uIGVycm9yXG4gICAgfVxuXG4gICAgdGhpcy5maW5hbGl6ZUN1cnJlbnRTZXNzaW9uKCdhZC1lbmRlZCcpO1xuICAgIHRoaXMuY2xlYXJBZFRpbWVycygpO1xuXG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuYWRhcHRlci5oYW5kbGVBZEVuZD8uKHRoaXMudmlkZW9FbCwgdGhpcy5jb250YWluZXJFbCk7XG4gICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICB0aGlzLmxvZy53YXJuKCdBZGFwdGVyIGhhbmRsZUFkRW5kIGZhaWxlZCcsIGVycik7XG4gICAgfVxuXG4gICAgY29uc3QgcHJlUmVzdG9yZSA9IHRoaXMucGxheWJhY2suZ2V0UmVzdG9yZUluZm8oKTtcbiAgICBjb25zdCByZXN0b3JlZCA9IHRoaXMucGxheWJhY2sucmVzdG9yZSh0aGlzLnZpZGVvRWwpO1xuICAgIGlmIChwcmVSZXN0b3JlICYmIHByZVJlc3RvcmUuYXBwbGllZE11dGUgJiYgIXByZVJlc3RvcmUudXNlck92ZXJyb2RlTXV0ZSAmJiAhcHJlUmVzdG9yZS5zbmFwc2hvdC5tdXRlZCkge1xuICAgICAgdGhpcy5hcm1Qb3N0QWRBdWRpb0d1YXJkKHByZVJlc3RvcmUuc25hcHNob3QpO1xuICAgIH1cbiAgICB0aGlzLm92ZXJsYXkuaGlkZSgpO1xuICAgIHRoaXMubGFzdEFkSW5mbyA9IG51bGw7XG4gICAgdGhpcy5sYXN0QWN0aW9uID0gcmVzdG9yZWQgPyBBQ1RJT05TLlJFU1RPUkVEIDogQUNUSU9OUy5OT05FO1xuXG4gICAgdGhpcy5mc20udHJhbnNpdGlvbihTVEFURVMuQURfQ09NUExFVEVELCB7IHJlYXNvbjogJ2FkLWVuZGVkJyB9KTtcbiAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5DT05URU5UX1JFU1VNRUQpO1xuICAgIHRoaXMuZnNtLnRyYW5zaXRpb24oU1RBVEVTLkNPTlRFTlRfUExBWUlORyk7XG4gICAgdGhpcy5lbWl0U3RhdHVzKHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5hbGl6ZUN1cnJlbnRTZXNzaW9uKHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2Vzc2lvbjtcbiAgICBpZiAoIXMgfHwgcy5maW5hbGl6ZWQpIHJldHVybjtcbiAgICBzLmZpbmFsaXplZCA9IHRydWU7XG5cbiAgICBpZiAocy5wZW5kaW5nU2tpcCkge1xuICAgICAgY29uc3QgZXN0U2F2ZWQgPSB0aGlzLnNhbml0aXplU2F2ZWRTZWNvbmRzKHMucGVuZGluZ1NraXAucmVtYWluaW5nQmVmb3JlU2tpcCk7XG4gICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5BRF9IQU5ETEVELCB7IG1lY2hhbmlzbTogJ3NraXAtY2xpY2snIH0pO1xuICAgICAgdGhpcy5sYXN0QWN0aW9uID0gQUNUSU9OUy5TS0lQX1ZFUklGSUVEO1xuICAgICAgdGhpcy5lbWl0QWRFdmVudCh7XG4gICAgICAgIGtpbmQ6ICdBRF9TS0lQUEVEJyxcbiAgICAgICAgcGxhdGZvcm1JZDogdGhpcy5hZGFwdGVyLnBsYXRmb3JtSWQsXG4gICAgICAgIHBsYXRmb3JtTmFtZTogdGhpcy5hZGFwdGVyLmRpc3BsYXlOYW1lLFxuICAgICAgICBtZWNoYW5pc206ICdza2lwLWNsaWNrJyxcbiAgICAgICAgZXN0aW1hdGVkU2F2ZWRTZWNvbmRzOiBlc3RTYXZlZCxcbiAgICAgICAgcmVhc29uLFxuICAgICAgICB0aW1lc3RhbXA6IERhdGUubm93KClcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzLmFjY2VsZXJhdGVkKSB7XG4gICAgICBjb25zdCBlbGFwc2VkU2VjID0gcy5zcGVlZFVwU3RhcnRlZEF0ID4gMCA/IChEYXRlLm5vdygpIC0gcy5zcGVlZFVwU3RhcnRlZEF0KSAvIDEwMDAgOiAwO1xuICAgICAgY29uc3Qgc2F2ZWQgPSB0aGlzLnNhbml0aXplU2F2ZWRTZWNvbmRzKGVsYXBzZWRTZWMgKiBNYXRoLm1heCgwLCBzLnNwZWVkVXBSYXRlIC0gMSkpO1xuICAgICAgdGhpcy5mc20udHJhbnNpdGlvbihTVEFURVMuQURfSEFORExFRCwgeyBtZWNoYW5pc206ICdzcGVlZC11cCcgfSk7XG4gICAgICB0aGlzLmVtaXRBZEV2ZW50KHtcbiAgICAgICAga2luZDogJ0FEX0hBTkRMRURfT1RIRVInLFxuICAgICAgICBwbGF0Zm9ybUlkOiB0aGlzLmFkYXB0ZXIucGxhdGZvcm1JZCxcbiAgICAgICAgcGxhdGZvcm1OYW1lOiB0aGlzLmFkYXB0ZXIuZGlzcGxheU5hbWUsXG4gICAgICAgIG1lY2hhbmlzbTogJ3NwZWVkLXVwJyxcbiAgICAgICAgZXN0aW1hdGVkU2F2ZWRTZWNvbmRzOiBzYXZlZCxcbiAgICAgICAgcmVhc29uLFxuICAgICAgICB0aW1lc3RhbXA6IERhdGUubm93KClcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzLm11dGVkKSB7XG4gICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5BRF9IQU5ETEVELCB7IG1lY2hhbmlzbTogJ211dGUnIH0pO1xuICAgICAgdGhpcy5lbWl0QWRFdmVudCh7XG4gICAgICAgIGtpbmQ6ICdBRF9IQU5ETEVEX09USEVSJyxcbiAgICAgICAgcGxhdGZvcm1JZDogdGhpcy5hZGFwdGVyLnBsYXRmb3JtSWQsXG4gICAgICAgIHBsYXRmb3JtTmFtZTogdGhpcy5hZGFwdGVyLmRpc3BsYXlOYW1lLFxuICAgICAgICBtZWNoYW5pc206ICdtdXRlJyxcbiAgICAgICAgZXN0aW1hdGVkU2F2ZWRTZWNvbmRzOiAwLFxuICAgICAgICByZWFzb24sXG4gICAgICAgIHRpbWVzdGFtcDogRGF0ZS5ub3coKVxuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gSG9uZXN0IGFjY291bnRpbmc6IGlmIG5laXRoZXIgc2tpcHBlZCBub3IgbXV0ZWQgbm9yIGFjY2VsZXJhdGVkLCBjb3VudCBhcyBOT1QgaGFuZGxlZCFcbiAgICB0aGlzLmVtaXRBZEV2ZW50KHtcbiAgICAgIGtpbmQ6ICdBRF9OT1RfSEFORExFRCcsXG4gICAgICBwbGF0Zm9ybUlkOiB0aGlzLmFkYXB0ZXIucGxhdGZvcm1JZCxcbiAgICAgIHBsYXRmb3JtTmFtZTogdGhpcy5hZGFwdGVyLmRpc3BsYXlOYW1lLFxuICAgICAgbWVjaGFuaXNtOiAnbm9uZScsXG4gICAgICBlc3RpbWF0ZWRTYXZlZFNlY29uZHM6IDAsXG4gICAgICByZWFzb24sXG4gICAgICB0aW1lc3RhbXA6IERhdGUubm93KClcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlIeWJyaWRTZWVrQm9vc3QodmlkZW86IEhUTUxNZWRpYUVsZW1lbnQsIGFkU3RhdGU6IEFkU3RhdGUsIHNlc3Npb246IEFkU2Vzc2lvbik6IHZvaWQge1xuICAgIC8vIE5hdGl2ZSBIVE1MTWVkaWFFbGVtZW50LnBsYXliYWNrUmF0ZSBjYXBzIGF0IDE2eCBpbiBDaHJvbWl1bTsgc3BlZWRzID4gMTZ4ICgyMHgvMjV4LzMweClcbiAgICAvLyBhcHBseSBndWFyZGVkIG1pY3JvLWZvcndhcmQgc3RlcHMgb24gc2Vla2FibGUgbm9uLURSTSBWT0QgYWQgc3RyZWFtcyBhbmQgZmFsbCBiYWNrIGNsZWFubHkgdG8gMTZ4IGlmIHJldmVydGVkLlxuICAgIGlmIChcbiAgICAgICF0aGlzLmNvbmZpZy5zcGVlZFVwRmFsbGJhY2sgfHxcbiAgICAgIHRoaXMuY29uZmlnLnNwZWVkVXBSYXRlIDw9IDE2IHx8XG4gICAgICAhc2Vzc2lvbi5hY2NlbGVyYXRlZCB8fFxuICAgICAgc2Vzc2lvbi5zcGVlZFVwUmF0ZSA8IDE1LjUgfHxcbiAgICAgIGFkU3RhdGUuaXNMaXZlU3RyZWFtIHx8XG4gICAgICBzZXNzaW9uLnNlZWtCb29zdFJlamVjdGVkIHx8XG4gICAgICBzZXNzaW9uLnBlbmRpbmdTa2lwIHx8XG4gICAgICAhdGhpcy5pc01lZGlhUGlwZWxpbmVQcmltZWQodmlkZW8pIHx8XG4gICAgICB2aWRlby5wYXVzZWQgfHxcbiAgICAgIHZpZGVvLmVuZGVkXG4gICAgKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgd2l0aEtleXMgPSB2aWRlbyBhcyBIVE1MTWVkaWFFbGVtZW50ICYgeyBtZWRpYUtleXM/OiB1bmtub3duIH07XG4gICAgaWYgKHdpdGhLZXlzLm1lZGlhS2V5cykge1xuICAgICAgc2Vzc2lvbi5zZWVrQm9vc3RSZWplY3RlZCA9IHRydWU7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgZHVyID0gdmlkZW8uZHVyYXRpb247XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUoZHVyKSB8fCBkdXIgPD0gMyB8fCBkdXIgPiA2MDApIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IERhdGUubm93KCk7XG4gICAgY29uc3QgY3VyID0gTnVtYmVyLmlzRmluaXRlKHZpZGVvLmN1cnJlbnRUaW1lKSA/IHZpZGVvLmN1cnJlbnRUaW1lIDogMDtcblxuICAgIC8vIERldGVjdCBpZiBwbGF5ZXIvY29udHJvbGxlciByZWplY3RlZCB0aGUgcHJldmlvdXMgZm9yd2FyZCBzZWVrIGFuZCBzbmFwcGVkIGN1cnJlbnRUaW1lIGJhY2tcbiAgICBpZiAoc2Vzc2lvbi5sYXN0Qm9vc3RUYXJnZXRUaW1lID4gMCAmJiBjdXIgPCBzZXNzaW9uLmxhc3RCb29zdFRhcmdldFRpbWUgLSAxLjIpIHtcbiAgICAgIHNlc3Npb24uc2Vla1JldmVydENvdW50ICs9IDE7XG4gICAgICBpZiAoc2Vzc2lvbi5zZWVrUmV2ZXJ0Q291bnQgPj0gMikge1xuICAgICAgICBzZXNzaW9uLnNlZWtCb29zdFJlamVjdGVkID0gdHJ1ZTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChzZXNzaW9uLmxhc3RCb29zdEF0ID09PSAwKSB7XG4gICAgICBzZXNzaW9uLmxhc3RCb29zdEF0ID0gbm93O1xuICAgICAgc2Vzc2lvbi5sYXN0Qm9vc3RUYXJnZXRUaW1lID0gY3VyO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGR0TXMgPSBub3cgLSBzZXNzaW9uLmxhc3RCb29zdEF0O1xuICAgIGlmIChkdE1zIDwgMTQwKSByZXR1cm47XG5cbiAgICBsZXQgc2Vla2FibGVFbmQgPSBkdXI7XG4gICAgdHJ5IHtcbiAgICAgIGlmICh2aWRlby5zZWVrYWJsZSAmJiB2aWRlby5zZWVrYWJsZS5sZW5ndGggPiAwKSB7XG4gICAgICAgIHNlZWthYmxlRW5kID0gdmlkZW8uc2Vla2FibGUuZW5kKHZpZGVvLnNlZWthYmxlLmxlbmd0aCAtIDEpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgc2Vla2FibGVFbmQgPSBkdXI7XG4gICAgfVxuXG4gICAgLy8gTGVhdmUgZmluYWwgMC4zNXMgc28gbmF0aXZlIG1lZGlhIHBsYXliYWNrIHJlYWNoZXMgJ2VuZGVkJyBuYXR1cmFsbHkgd2l0aG91dCBtaXNzaW5nIGFkLWVuZCBob29rc1xuICAgIGNvbnN0IHNhZmVDZWlsaW5nID0gTWF0aC5taW4oZHVyIC0gMC4zNSwgc2Vla2FibGVFbmQgLSAwLjE1KTtcbiAgICBpZiAoY3VyID49IHNhZmVDZWlsaW5nIC0gMC4xNSkgcmV0dXJuO1xuXG4gICAgY29uc3QgZWZmZWN0aXZlV2luZG93TXMgPSBNYXRoLm1pbig1MDAsIGR0TXMpO1xuICAgIGNvbnN0IGV4dHJhU2VjID0gKHRoaXMuY29uZmlnLnNwZWVkVXBSYXRlIC0gc2Vzc2lvbi5zcGVlZFVwUmF0ZSkgKiAoZWZmZWN0aXZlV2luZG93TXMgLyAxMDAwKTtcbiAgICBpZiAoZXh0cmFTZWMgPD0gMC4xKSByZXR1cm47XG5cbiAgICBjb25zdCB0YXJnZXRUaW1lID0gTWF0aC5taW4oc2FmZUNlaWxpbmcsIGN1ciArIGV4dHJhU2VjKTtcbiAgICBpZiAodGFyZ2V0VGltZSA8PSBjdXIgKyAwLjE1KSByZXR1cm47XG5cbiAgICB0cnkge1xuICAgICAgdmlkZW8uY3VycmVudFRpbWUgPSB0YXJnZXRUaW1lO1xuICAgICAgc2Vzc2lvbi5sYXN0Qm9vc3RBdCA9IG5vdztcbiAgICAgIHNlc3Npb24ubGFzdEJvb3N0VGFyZ2V0VGltZSA9IHRhcmdldFRpbWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICBzZXNzaW9uLnNlZWtCb29zdFJlamVjdGVkID0gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyUG9zdEFkQXVkaW9HdWFyZCgpOiB2b2lkIHtcbiAgICB0aGlzLnBvc3RBZEF1ZGlvR3VhcmQgPSBudWxsO1xuICAgIGZvciAoY29uc3QgdGlkIG9mIHRoaXMucG9zdEFkR3VhcmRUaW1lcklkcykge1xuICAgICAgdGhpcy50aW1lcnMuY2xlYXJUaW1lb3V0KHRpZCk7XG4gICAgfVxuICAgIHRoaXMucG9zdEFkR3VhcmRUaW1lcklkcyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseVBvc3RBZEF1ZGlvR3VhcmRJZk5lZWRlZCh2aWRlbzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwpOiB2b2lkIHtcbiAgICBjb25zdCBndWFyZCA9IHRoaXMucG9zdEFkQXVkaW9HdWFyZDtcbiAgICBpZiAoIWd1YXJkIHx8ICF2aWRlbyB8fCAhdmlkZW8uaXNDb25uZWN0ZWQpIHJldHVybjtcbiAgICBpZiAoRGF0ZS5ub3coKSA+IGd1YXJkLmV4cGlyZXNBdCkge1xuICAgICAgdGhpcy5jbGVhclBvc3RBZEF1ZGlvR3VhcmQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKCFndWFyZC5zbmFwc2hvdC5tdXRlZCAmJiB2aWRlby5tdXRlZCkge1xuICAgICAgdGhpcy5wbGF5YmFjay5hcHBseVNhdmVkQXVkaW8odmlkZW8sIGd1YXJkLnNuYXBzaG90KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFybVBvc3RBZEF1ZGlvR3VhcmQoc25hcHNob3Q6IFBsYXliYWNrU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyUG9zdEFkQXVkaW9HdWFyZCgpO1xuICAgIGlmIChzbmFwc2hvdC5tdXRlZCkgcmV0dXJuO1xuICAgIHRoaXMucG9zdEFkQXVkaW9HdWFyZCA9IHsgc25hcHNob3QsIGV4cGlyZXNBdDogRGF0ZS5ub3coKSArIDI1MDAgfTtcbiAgICBmb3IgKGNvbnN0IGRlbGF5TXMgb2YgWzE1MCwgNTAwLCAxMTAwXSkge1xuICAgICAgY29uc3QgdGlkID0gdGhpcy50aW1lcnMuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmRlc3Ryb3llZCB8fCAhdGhpcy5zdGFydGVkIHx8IHRoaXMuZnNtLmlzQWRBY3RpdmUoKSkgcmV0dXJuO1xuICAgICAgICB0aGlzLmFwcGx5UG9zdEFkQXVkaW9HdWFyZElmTmVlZGVkKHRoaXMudmlkZW9FbCk7XG4gICAgICB9LCBkZWxheU1zKTtcbiAgICAgIHRoaXMucG9zdEFkR3VhcmRUaW1lcklkcy5wdXNoKHRpZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpc01lZGlhUGlwZWxpbmVQcmltZWQodmlkZW86IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsKTogYm9vbGVhbiB7XG4gICAgaWYgKCF2aWRlbykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICghdmlkZW8uY3VycmVudFNyYykgcmV0dXJuIHRydWU7IC8vIERPTS90ZXN0IG1vY2sgd2l0aG91dCBsaXZlIE1TRSBwaXBlbGluZVxuICAgIGlmICh2aWRlby5yZWFkeVN0YXRlID49IDIgfHwgdmlkZW8uY3VycmVudFRpbWUgPiAwLjA1KSByZXR1cm4gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIEJvb2xlYW4odmlkZW8uYnVmZmVyZWQgJiYgdmlkZW8uYnVmZmVyZWQubGVuZ3RoID4gMCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGlzQWN0aXZlbHlCdWZmZXJpbmcodmlkZW86IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsKTogYm9vbGVhbiB7XG4gICAgaWYgKCF2aWRlbyB8fCAhdmlkZW8uY3VycmVudFNyYyB8fCB2aWRlby5wYXVzZWQgfHwgdmlkZW8uZW5kZWQpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodmlkZW8ucmVhZHlTdGF0ZSA8IDEgfHwgdmlkZW8ucmVhZHlTdGF0ZSA+PSAzKSByZXR1cm4gZmFsc2U7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGJ1ZiA9IHZpZGVvLmJ1ZmZlcmVkO1xuICAgICAgaWYgKCFidWYgfHwgYnVmLmxlbmd0aCA9PT0gMCkgcmV0dXJuIGZhbHNlO1xuICAgICAgY29uc3QgY3VyID0gTnVtYmVyLmlzRmluaXRlKHZpZGVvLmN1cnJlbnRUaW1lKSA/IHZpZGVvLmN1cnJlbnRUaW1lIDogMDtcbiAgICAgIGxldCBhaGVhZCA9IDA7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1Zi5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoY3VyID49IGJ1Zi5zdGFydChpKSAtIDAuMjUgJiYgY3VyIDw9IGJ1Zi5lbmQoaSkpIHtcbiAgICAgICAgICBhaGVhZCA9IE1hdGgubWF4KGFoZWFkLCBidWYuZW5kKGkpIC0gY3VyKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuIGFoZWFkIDwgMS4wO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaXNEZWRpY2F0ZWRZb3VUdWJlQWRTdHJlYW0odmlkZW86IEhUTUxNZWRpYUVsZW1lbnQsIGFkU3RhdGU6IEFkU3RhdGUpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5hZGFwdGVyLnBsYXRmb3JtSWQgIT09ICd5b3V0dWJlJyB8fCBhZFN0YXRlLmlzTGl2ZVN0cmVhbSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGR1ciA9IHZpZGVvLmR1cmF0aW9uO1xuICAgIGlmICghTnVtYmVyLmlzRmluaXRlKGR1cikgfHwgZHVyIDw9IDEuNSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmIChkdXIgPD0gMzAwKSByZXR1cm4gdHJ1ZTtcbiAgICBjb25zdCBjdXIgPSBOdW1iZXIuaXNGaW5pdGUodmlkZW8uY3VycmVudFRpbWUpID8gdmlkZW8uY3VycmVudFRpbWUgOiAwO1xuICAgIGlmIChhZFN0YXRlLmNvdW50ZG93blNlY29uZHMgIT09IG51bGwgJiYgTWF0aC5hYnMoZHVyIC0gY3VyIC0gYWRTdGF0ZS5jb3VudGRvd25TZWNvbmRzKSA8PSAxMikge1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHJldHVybiBkdXIgPD0gNjAwICYmIGN1ciA8IDYwICYmIEJvb2xlYW4odGhpcy5jb250YWluZXJFbD8uY2xhc3NMaXN0Py5jb250YWlucygnYWQtc2hvd2luZycpKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVlvdVR1YmVBZFRvRW5kKHZpZGVvOiBIVE1MTWVkaWFFbGVtZW50KTogdm9pZCB7XG4gICAgY29uc3QgZHVyID0gdmlkZW8uZHVyYXRpb247XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUoZHVyKSB8fCBkdXIgPD0gMS41KSByZXR1cm47XG4gICAgY29uc3QgY3VyID0gTnVtYmVyLmlzRmluaXRlKHZpZGVvLmN1cnJlbnRUaW1lKSA/IHZpZGVvLmN1cnJlbnRUaW1lIDogMDtcbiAgICBpZiAoY3VyID49IGR1ciAtIDAuMSkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB2aWRlby5jdXJyZW50VGltZSA9IGR1cjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBkaXJlY3QgZHVyYXRpb24gc2VlayByZWplY3Rpb25cbiAgICB9XG4gICAgLy8gSWYgTVNFIGNsYW1wZWQgb3IgaWdub3JlZCBzZWVraW5nIHBhc3Qgc2Vla2FibGUuZW5kLCBmYWxsIGJhY2sgdG8gc2Vla2FibGUgZW5kIC8gZHVyIC0gMC4xXG4gICAgaWYgKHZpZGVvLmN1cnJlbnRUaW1lIDwgZHVyIC0gMC41KSB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBzZWVrRW5kID1cbiAgICAgICAgICB2aWRlby5zZWVrYWJsZSAmJiB2aWRlby5zZWVrYWJsZS5sZW5ndGggPiAwXG4gICAgICAgICAgICA/IHZpZGVvLnNlZWthYmxlLmVuZCh2aWRlby5zZWVrYWJsZS5sZW5ndGggLSAxKVxuICAgICAgICAgICAgOiBNYXRoLm1heCgwLCBkdXIgLSAwLjEpO1xuICAgICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKHNlZWtFbmQpICYmIHNlZWtFbmQgPiB2aWRlby5jdXJyZW50VGltZSArIDAuMjUpIHtcbiAgICAgICAgICB2aWRlby5jdXJyZW50VGltZSA9IE1hdGgubWluKGR1ciwgc2Vla0VuZCk7XG4gICAgICAgIH1cbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgc2VlayByZWplY3Rpb25cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVSZW1haW5pbmdTZWNvbmRzKGFkU3RhdGU6IEFkU3RhdGUpOiBudW1iZXIgfCBudWxsIHtcbiAgICBpZiAoYWRTdGF0ZS5jb3VudGRvd25TZWNvbmRzICE9PSBudWxsICYmIE51bWJlci5pc0Zpbml0ZShhZFN0YXRlLmNvdW50ZG93blNlY29uZHMpICYmIGFkU3RhdGUuY291bnRkb3duU2Vjb25kcyA+PSAwKSB7XG4gICAgICByZXR1cm4gYWRTdGF0ZS5jb3VudGRvd25TZWNvbmRzO1xuICAgIH1cbiAgICBpZiAoXG4gICAgICB0aGlzLnZpZGVvRWwgJiZcbiAgICAgIE51bWJlci5pc0Zpbml0ZSh0aGlzLnZpZGVvRWwuZHVyYXRpb24pICYmXG4gICAgICB0aGlzLnZpZGVvRWwuZHVyYXRpb24gPiAwICYmXG4gICAgICB0aGlzLnZpZGVvRWwuZHVyYXRpb24gPCA2MDAgJiZcbiAgICAgIE51bWJlci5pc0Zpbml0ZSh0aGlzLnZpZGVvRWwuY3VycmVudFRpbWUpXG4gICAgKSB7XG4gICAgICByZXR1cm4gTWF0aC5tYXgoMCwgdGhpcy52aWRlb0VsLmR1cmF0aW9uIC0gdGhpcy52aWRlb0VsLmN1cnJlbnRUaW1lKTtcbiAgICB9XG4gICAgaWYgKGFkU3RhdGUuZHVyYXRpb25TZWNvbmRzICE9PSBudWxsICYmIE51bWJlci5pc0Zpbml0ZShhZFN0YXRlLmR1cmF0aW9uU2Vjb25kcykpIHtcbiAgICAgIHJldHVybiBhZFN0YXRlLmR1cmF0aW9uU2Vjb25kcztcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHNhbml0aXplU2F2ZWRTZWNvbmRzKHZhbDogbnVtYmVyIHwgbnVsbCB8IHVuZGVmaW5lZCk6IG51bWJlciB7XG4gICAgaWYgKHR5cGVvZiB2YWwgIT09ICdudW1iZXInIHx8ICFOdW1iZXIuaXNGaW5pdGUodmFsKSB8fCB2YWwgPD0gMCkgcmV0dXJuIDA7XG4gICAgcmV0dXJuIE1hdGgubWluKE1BWF9DUkVESUJMRV9TQVZFRF9TRUNPTkRTLCBNYXRoLnJvdW5kKHZhbCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVFcnJvcihsYWJlbDogc3RyaW5nLCBlcnI6IHVua25vd24pOiB2b2lkIHtcbiAgICB0aGlzLmNvbnNlY3V0aXZlRXJyb3JzICs9IDE7XG4gICAgdGhpcy5sb2cud2FybihsYWJlbCwgZXJyKTtcbiAgICBpZiAodGhpcy5jb25zZWN1dGl2ZUVycm9ycyA+PSAzKSB7XG4gICAgICB0aGlzLnBsYXliYWNrLnJlc3RvcmUodGhpcy52aWRlb0VsKTtcbiAgICAgIHRoaXMub3ZlcmxheS5oaWRlKCk7XG4gICAgICB0aGlzLmZzbS50cmFuc2l0aW9uKFNUQVRFUy5FUlJPUiwgeyBtZXNzYWdlOiBsYWJlbCB9KTtcbiAgICAgIHRoaXMuZW1pdFN0YXR1cyh0cnVlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVtaXRBZEV2ZW50KHJlY29yZDogQWRFdmVudFJlY29yZCk6IHZvaWQge1xuICAgIHRoaXMubGFzdEV2ZW50U3VtbWFyeSA9IHJlY29yZDtcbiAgICB0aGlzLmV2ZW50QnVzLmVtaXQoJ2VuZ2luZTphZC1ldmVudCcsIHJlY29yZCk7XG4gIH1cblxuICBnZXRTdGF0dXMoKTogVGFiU3RhdHVzU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBwbGF0Zm9ybUlkOiB0aGlzLmFkYXB0ZXIucGxhdGZvcm1JZCxcbiAgICAgIHBsYXRmb3JtTmFtZTogdGhpcy5hZGFwdGVyLmRpc3BsYXlOYW1lLFxuICAgICAgaG9zdG5hbWU6IHRoaXMuaG9zdG5hbWUsXG4gICAgICBmcmFtZVJvbGU6IHRoaXMuZnJhbWVSb2xlLFxuICAgICAgZW5hYmxlZDogQm9vbGVhbih0aGlzLmNvbmZpZy5lbmFibGVkKSxcbiAgICAgIHBsYXRmb3JtU3VwcG9ydGVkOiB0aGlzLmFkYXB0ZXIuaXNTdXBwb3J0ZWQoKSxcbiAgICAgIHN0YXRlOiB0aGlzLmZzbS5nZXRTdGF0ZSgpLFxuICAgICAgcGxheWVyRGV0ZWN0ZWQ6IEJvb2xlYW4odGhpcy52aWRlb0VsICYmIHRoaXMudmlkZW9FbC5pc0Nvbm5lY3RlZCksXG4gICAgICBhZEFjdGl2ZTogdGhpcy5mc20uaXNBZEFjdGl2ZSgpLFxuICAgICAgYWN0aW9uOiB0aGlzLmxhc3RBY3Rpb24sXG4gICAgICBhZEluZm86IHRoaXMubGFzdEFkSW5mbyA/IHsgLi4udGhpcy5sYXN0QWRJbmZvIH0gOiBudWxsLFxuICAgICAgY2FwYWJpbGl0aWVzOiB0aGlzLmFkYXB0ZXIuY2FwYWJpbGl0aWVzLFxuICAgICAgbGltaXRhdGlvbnM6IHRoaXMuYWRhcHRlci5saW1pdGF0aW9ucyxcbiAgICAgIHBsYXliYWNrUmVzdG9yYWJsZTogdGhpcy5wbGF5YmFjay5oYXNTbmFwc2hvdCgpLFxuICAgICAgbGFzdEV2ZW50OiB0aGlzLmxhc3RFdmVudFN1bW1hcnkgPyB7IC4uLnRoaXMubGFzdEV2ZW50U3VtbWFyeSB9IDogbnVsbCxcbiAgICAgIGRlYnVnVGFpbDogdGhpcy5jb25maWcuZGVidWdMb2dnaW5nID8gZ2V0RGVidWdMb2dzKCkuc2xpY2UoLTE1KSA6IHVuZGVmaW5lZCxcbiAgICAgIHVwZGF0ZWRBdDogRGF0ZS5ub3coKVxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRTdGF0dXMoZm9yY2UgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXR1cyA9IHRoaXMuZ2V0U3RhdHVzKCk7XG4gICAgY29uc3QgaGFzaCA9IEpTT04uc3RyaW5naWZ5KFtcbiAgICAgIHN0YXR1cy5lbmFibGVkLFxuICAgICAgc3RhdHVzLnN0YXRlLFxuICAgICAgc3RhdHVzLnBsYXllckRldGVjdGVkLFxuICAgICAgc3RhdHVzLmFkQWN0aXZlLFxuICAgICAgc3RhdHVzLmFjdGlvbixcbiAgICAgIHN0YXR1cy5hZEluZm8/LmNvdW50ZG93blNlY29uZHMsXG4gICAgICBzdGF0dXMuYWRJbmZvPy5za2lwQXZhaWxhYmxlLFxuICAgICAgc3RhdHVzLmFkSW5mbz8uc3VwcG9ydGVkXG4gICAgXSk7XG4gICAgaWYgKGZvcmNlIHx8IGhhc2ggIT09IHRoaXMubGFzdFN0YXR1c0hhc2gpIHtcbiAgICAgIHRoaXMubGFzdFN0YXR1c0hhc2ggPSBoYXNoO1xuICAgICAgdGhpcy5ldmVudEJ1cy5lbWl0KCdlbmdpbmU6c3RhdHVzJywgc3RhdHVzKTtcbiAgICB9XG4gIH1cblxuICBoYW5kbGVOYXZpZ2F0aW9uKCk6IHZvaWQge1xuICAgIHRoaXMubG9nLmluZm8oJ0hhbmRsaW5nIFNQQSBuYXZpZ2F0aW9uIFx1MjAxNCByZXNldHRpbmcgcGxheWVyIHJlZmVyZW5jZXMnKTtcbiAgICB0aGlzLmNsZWFyQWRUaW1lcnMoKTtcbiAgICB0aGlzLmNsZWFyUG9zdEFkQXVkaW9HdWFyZCgpO1xuICAgIHRoaXMudGhyb3R0bGVkRXZhbHVhdGUuY2FuY2VsKCk7XG4gICAgaWYgKHRoaXMuc2Vzc2lvbiAmJiAhdGhpcy5zZXNzaW9uLmZpbmFsaXplZCkge1xuICAgICAgdGhpcy5maW5hbGl6ZUN1cnJlbnRTZXNzaW9uKCdzcGEtbmF2aWdhdGlvbicpO1xuICAgIH1cbiAgICB0aGlzLmRldGFjaE9ic2VydmVycygpO1xuICAgIHRoaXMucGxheWJhY2sucmVzdG9yZSh0aGlzLnZpZGVvRWwpO1xuICAgIHRoaXMub3ZlcmxheS5oaWRlKCk7XG4gICAgdGhpcy52aWRlb0VsID0gbnVsbDtcbiAgICB0aGlzLmNvbnRhaW5lckVsID0gbnVsbDtcbiAgICB0aGlzLnNlc3Npb24gPSBudWxsO1xuICAgIHRoaXMubGFzdEFkSW5mbyA9IG51bGw7XG4gICAgdGhpcy5sYXN0QWN0aW9uID0gQUNUSU9OUy5OT05FO1xuICAgIHRoaXMuZnNtLnJlc2V0KCdzcGEtbmF2aWdhdGlvbicpO1xuICAgIHRoaXMuZnNtLnRyYW5zaXRpb24oU1RBVEVTLlBMQVRGT1JNX0RFVEVDVEVEKTtcblxuICAgIHRyeSB7XG4gICAgICB0aGlzLmFkYXB0ZXIub25OYXZpZ2F0ZT8uKCk7XG4gICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICB0aGlzLmxvZy53YXJuKCdBZGFwdGVyIG9uTmF2aWdhdGUgZmFpbGVkJywgZXJyKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNQbGF5ZXIoKTtcbiAgICB0aGlzLmVtaXRTdGF0dXModHJ1ZSk7XG4gIH1cblxuICBjbGVhbnVwKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmRlc3Ryb3llZCkgcmV0dXJuO1xuICAgIHRoaXMuZGVzdHJveWVkID0gdHJ1ZTtcbiAgICB0aGlzLnN0YXJ0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNsZWFyQWRUaW1lcnMoKTtcbiAgICB0aGlzLmNsZWFyUG9zdEFkQXVkaW9HdWFyZCgpO1xuICAgIHRoaXMudGltZXJzLmNsZWFyQWxsKCk7XG4gICAgdGhpcy50aHJvdHRsZWRFdmFsdWF0ZS5jYW5jZWwoKTtcbiAgICBpZiAodGhpcy5zZXNzaW9uICYmICF0aGlzLnNlc3Npb24uZmluYWxpemVkKSB7XG4gICAgICB0aGlzLmZpbmFsaXplQ3VycmVudFNlc3Npb24oJ2NsZWFudXAnKTtcbiAgICB9XG4gICAgdGhpcy5kZXRhY2hPYnNlcnZlcnMoKTtcbiAgICB0aGlzLnBsYXliYWNrLmRpc3Bvc2UodGhpcy52aWRlb0VsKTtcbiAgICB0aGlzLm92ZXJsYXkuZGVzdHJveSgpO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLmFkYXB0ZXIuY2xlYW51cCgpO1xuICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgdGhpcy5sb2cud2FybignQWRhcHRlciBjbGVhbnVwIGZhaWxlZCcsIGVycik7XG4gICAgfVxuICAgIHRoaXMudmlkZW9FbCA9IG51bGw7XG4gICAgdGhpcy5jb250YWluZXJFbCA9IG51bGw7XG4gICAgdGhpcy5zZXNzaW9uID0gbnVsbDtcbiAgICB0aGlzLmZzbS5yZXNldCgnY2xlYW51cCcpO1xuICB9XG5cbiAgZ2V0U3RhdGVNYWNoaW5lKCk6IEFkU3RhdGVNYWNoaW5lIHtcbiAgICByZXR1cm4gdGhpcy5mc207XG4gIH1cblxuICBnZXRQbGF5ZXJNYW5hZ2VyKCk6IFBsYXllck1hbmFnZXIge1xuICAgIHJldHVybiB0aGlzLnBsYXliYWNrO1xuICB9XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFR5cGVkIEV2ZW50IEJ1c1xuICovXG5cbmV4cG9ydCBjbGFzcyBFdmVudEJ1czxFdmVudHMgZXh0ZW5kcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPj4ge1xuICBwcml2YXRlIHJlYWRvbmx5IGhhbmRsZXJzID0gbmV3IE1hcDxrZXlvZiBFdmVudHMsIFNldDwocGF5bG9hZDogbmV2ZXIpID0+IHZvaWQ+PigpO1xuXG4gIG9uPEsgZXh0ZW5kcyBrZXlvZiBFdmVudHM+KGV2ZW50OiBLLCBoYW5kbGVyOiAocGF5bG9hZDogRXZlbnRzW0tdKSA9PiB2b2lkKTogKCkgPT4gdm9pZCB7XG4gICAgbGV0IHNldCA9IHRoaXMuaGFuZGxlcnMuZ2V0KGV2ZW50KTtcbiAgICBpZiAoIXNldCkge1xuICAgICAgc2V0ID0gbmV3IFNldCgpO1xuICAgICAgdGhpcy5oYW5kbGVycy5zZXQoZXZlbnQsIHNldCk7XG4gICAgfVxuICAgIHNldC5hZGQoaGFuZGxlciBhcyAocGF5bG9hZDogbmV2ZXIpID0+IHZvaWQpO1xuICAgIHJldHVybiAoKSA9PiB0aGlzLm9mZihldmVudCwgaGFuZGxlcik7XG4gIH1cblxuICBvbmNlPEsgZXh0ZW5kcyBrZXlvZiBFdmVudHM+KGV2ZW50OiBLLCBoYW5kbGVyOiAocGF5bG9hZDogRXZlbnRzW0tdKSA9PiB2b2lkKTogKCkgPT4gdm9pZCB7XG4gICAgY29uc3QgdW5zdWIgPSB0aGlzLm9uKGV2ZW50LCAocGF5bG9hZCkgPT4ge1xuICAgICAgdW5zdWIoKTtcbiAgICAgIGhhbmRsZXIocGF5bG9hZCk7XG4gICAgfSk7XG4gICAgcmV0dXJuIHVuc3ViO1xuICB9XG5cbiAgb2ZmPEsgZXh0ZW5kcyBrZXlvZiBFdmVudHM+KGV2ZW50OiBLLCBoYW5kbGVyOiAocGF5bG9hZDogRXZlbnRzW0tdKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgY29uc3Qgc2V0ID0gdGhpcy5oYW5kbGVycy5nZXQoZXZlbnQpO1xuICAgIGlmICghc2V0KSByZXR1cm47XG4gICAgc2V0LmRlbGV0ZShoYW5kbGVyIGFzIChwYXlsb2FkOiBuZXZlcikgPT4gdm9pZCk7XG4gICAgaWYgKHNldC5zaXplID09PSAwKSB7XG4gICAgICB0aGlzLmhhbmRsZXJzLmRlbGV0ZShldmVudCk7XG4gICAgfVxuICB9XG5cbiAgZW1pdDxLIGV4dGVuZHMga2V5b2YgRXZlbnRzPihldmVudDogSywgcGF5bG9hZDogRXZlbnRzW0tdKTogdm9pZCB7XG4gICAgY29uc3Qgc2V0ID0gdGhpcy5oYW5kbGVycy5nZXQoZXZlbnQpO1xuICAgIGlmICghc2V0IHx8IHNldC5zaXplID09PSAwKSByZXR1cm47XG4gICAgY29uc3Qgc25hcHNob3QgPSBBcnJheS5mcm9tKHNldCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzbmFwc2hvdC5sZW5ndGg7IGkrKykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgKHNuYXBzaG90W2ldIGFzIChwOiBFdmVudHNbS10pID0+IHZvaWQpKHBheWxvYWQpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElzb2xhdGUgc3Vic2NyaWJlciBmYWlsdXJlc1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNsZWFyKCk6IHZvaWQge1xuICAgIHRoaXMuaGFuZGxlcnMuY2xlYXIoKTtcbiAgfVxufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBQbGF0Zm9ybSBBZGFwdGVyIFJlZ2lzdHJ5XG4gKi9cbmltcG9ydCB0eXBlIHsgUGxhdGZvcm1JZCwgU3RyZWFtaW5nUGxhdGZvcm1BZGFwdGVyIH0gZnJvbSAnLi4vc2hhcmVkL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBMb2NhdGlvbkluZm8ge1xuICBob3N0bmFtZTogc3RyaW5nO1xuICBwYXRobmFtZTogc3RyaW5nO1xuICBocmVmOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGxhdGZvcm1BZGFwdGVyUmVnaXN0cmF0aW9uIHtcbiAgcmVhZG9ubHkgaWQ6IFBsYXRmb3JtSWQ7XG4gIHJlYWRvbmx5IG5hbWU6IHN0cmluZztcbiAgcmVhZG9ubHkgcHJpb3JpdHk6IG51bWJlcjtcbiAgbWF0Y2hlcyhsb2M6IExvY2F0aW9uSW5mbyk6IGJvb2xlYW47XG4gIGNyZWF0ZSgpOiBTdHJlYW1pbmdQbGF0Zm9ybUFkYXB0ZXI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBub3JtYWxpemVMb2NhdGlvbihsb2M/OiBMb2NhdGlvbiB8IExvY2F0aW9uSW5mbyB8IHN0cmluZyB8IG51bGwpOiBMb2NhdGlvbkluZm8ge1xuICBpZiAobG9jICYmIHR5cGVvZiBsb2MgPT09ICdvYmplY3QnICYmICdob3N0bmFtZScgaW4gbG9jKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGhvc3RuYW1lOiBTdHJpbmcobG9jLmhvc3RuYW1lIHx8ICcnKS50b0xvd2VyQ2FzZSgpLFxuICAgICAgcGF0aG5hbWU6IFN0cmluZyhsb2MucGF0aG5hbWUgfHwgJy8nKSxcbiAgICAgIGhyZWY6IFN0cmluZyhsb2MuaHJlZiB8fCAnJylcbiAgICB9O1xuICB9XG4gIGlmICh0eXBlb2YgbG9jID09PSAnc3RyaW5nJykge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBwYXJzZWQgPSBuZXcgVVJMKGxvYyk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBob3N0bmFtZTogcGFyc2VkLmhvc3RuYW1lLnRvTG93ZXJDYXNlKCksXG4gICAgICAgIHBhdGhuYW1lOiBwYXJzZWQucGF0aG5hbWUgfHwgJy8nLFxuICAgICAgICBocmVmOiBwYXJzZWQuaHJlZlxuICAgICAgfTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiB7IGhvc3RuYW1lOiAnJywgcGF0aG5hbWU6ICcvJywgaHJlZjogJycgfTtcbiAgICB9XG4gIH1cbiAgaWYgKHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHdpbmRvdy5sb2NhdGlvbikge1xuICAgIHJldHVybiB7XG4gICAgICBob3N0bmFtZTogKHdpbmRvdy5sb2NhdGlvbi5ob3N0bmFtZSB8fCAnJykudG9Mb3dlckNhc2UoKSxcbiAgICAgIHBhdGhuYW1lOiB3aW5kb3cubG9jYXRpb24ucGF0aG5hbWUgfHwgJy8nLFxuICAgICAgaHJlZjogd2luZG93LmxvY2F0aW9uLmhyZWYgfHwgJydcbiAgICB9O1xuICB9XG4gIHJldHVybiB7IGhvc3RuYW1lOiAnJywgcGF0aG5hbWU6ICcvJywgaHJlZjogJycgfTtcbn1cblxuZXhwb3J0IGNsYXNzIFBsYXRmb3JtUmVnaXN0cnkge1xuICBwcml2YXRlIHJlYWRvbmx5IGVudHJpZXM6IFBsYXRmb3JtQWRhcHRlclJlZ2lzdHJhdGlvbltdID0gW107XG5cbiAgcmVnaXN0ZXIocmVnaXN0cmF0aW9uOiBQbGF0Zm9ybUFkYXB0ZXJSZWdpc3RyYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSB0aGlzLmVudHJpZXMuZmluZEluZGV4KChlKSA9PiBlLmlkID09PSByZWdpc3RyYXRpb24uaWQpO1xuICAgIGlmIChpZHggPj0gMCkge1xuICAgICAgdGhpcy5lbnRyaWVzW2lkeF0gPSByZWdpc3RyYXRpb247XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW50cmllcy5wdXNoKHJlZ2lzdHJhdGlvbik7XG4gICAgfVxuICAgIHRoaXMuZW50cmllcy5zb3J0KChhLCBiKSA9PiBiLnByaW9yaXR5IC0gYS5wcmlvcml0eSk7XG4gIH1cblxuICByZXNvbHZlKGxvYz86IExvY2F0aW9uIHwgTG9jYXRpb25JbmZvIHwgc3RyaW5nIHwgbnVsbCk6IFBsYXRmb3JtQWRhcHRlclJlZ2lzdHJhdGlvbiB8IG51bGwge1xuICAgIGNvbnN0IG5vcm1hbGl6ZWQgPSBub3JtYWxpemVMb2NhdGlvbihsb2MpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5lbnRyaWVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICB0cnkge1xuICAgICAgICBpZiAodGhpcy5lbnRyaWVzW2ldLm1hdGNoZXMobm9ybWFsaXplZCkpIHtcbiAgICAgICAgICByZXR1cm4gdGhpcy5lbnRyaWVzW2ldO1xuICAgICAgICB9XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSXNvbGF0ZSBtYXRjaGVyIGVycm9yXG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgY3JlYXRlRm9yTG9jYXRpb24obG9jPzogTG9jYXRpb24gfCBMb2NhdGlvbkluZm8gfCBzdHJpbmcgfCBudWxsKTogU3RyZWFtaW5nUGxhdGZvcm1BZGFwdGVyIHwgbnVsbCB7XG4gICAgY29uc3QgbWF0Y2ggPSB0aGlzLnJlc29sdmUobG9jKTtcbiAgICByZXR1cm4gbWF0Y2ggPyBtYXRjaC5jcmVhdGUoKSA6IG51bGw7XG4gIH1cblxuICBsaXN0KCk6IEFycmF5PHsgaWQ6IFBsYXRmb3JtSWQ7IG5hbWU6IHN0cmluZzsgcHJpb3JpdHk6IG51bWJlciB9PiB7XG4gICAgcmV0dXJuIHRoaXMuZW50cmllcy5tYXAoKGUpID0+ICh7IGlkOiBlLmlkLCBuYW1lOiBlLm5hbWUsIHByaW9yaXR5OiBlLnByaW9yaXR5IH0pKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgZGVmYXVsdFBsYXRmb3JtUmVnaXN0cnkgPSBuZXcgUGxhdGZvcm1SZWdpc3RyeSgpO1xuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBDaHJvbWUgU3RvcmFnZSBXcmFwcGVyIHdpdGggSW4tTWVtb3J5IFRlc3QgRmFsbGJhY2tcbiAqL1xuXG5jb25zdCBtZW1vcnlGYWxsYmFjayA9IG5ldyBNYXA8c3RyaW5nLCB1bmtub3duPigpO1xuXG5mdW5jdGlvbiBjbG9uZVNhZmU8VD4odmFsdWU6IFQpOiBUIHtcbiAgaWYgKHZhbHVlID09PSBudWxsIHx8IHR5cGVvZiB2YWx1ZSAhPT0gJ29iamVjdCcpIHJldHVybiB2YWx1ZTtcbiAgdHJ5IHtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShKU09OLnN0cmluZ2lmeSh2YWx1ZSkpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiB2YWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiBoYXNDaHJvbWVMb2NhbFN0b3JhZ2UoKTogYm9vbGVhbiB7XG4gIHJldHVybiAoXG4gICAgdHlwZW9mIGNocm9tZSAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICBCb29sZWFuKGNocm9tZT8uc3RvcmFnZT8ubG9jYWwpICYmXG4gICAgdHlwZW9mIGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldCA9PT0gJ2Z1bmN0aW9uJ1xuICApO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc3RvcmFnZUdldDxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGlmICghaGFzQ2hyb21lTG9jYWxTdG9yYWdlKCkpIHtcbiAgICByZXR1cm4gbWVtb3J5RmFsbGJhY2suaGFzKGtleSkgPyBjbG9uZVNhZmUobWVtb3J5RmFsbGJhY2suZ2V0KGtleSkgYXMgVCkgOiBkZWZhdWx0VmFsdWU7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB7XG4gICAgdHJ5IHtcbiAgICAgIGNocm9tZS5zdG9yYWdlLmxvY2FsLmdldChba2V5XSwgKHJlc3VsdCkgPT4ge1xuICAgICAgICBpZiAoY2hyb21lLnJ1bnRpbWU/Lmxhc3RFcnJvcikge1xuICAgICAgICAgIHJlc29sdmUoZGVmYXVsdFZhbHVlKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHJlc3VsdCAmJiBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwocmVzdWx0LCBrZXkpICYmIHJlc3VsdFtrZXldICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICByZXNvbHZlKHJlc3VsdFtrZXldIGFzIFQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJlc29sdmUoZGVmYXVsdFZhbHVlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXNvbHZlKGRlZmF1bHRWYWx1ZSk7XG4gICAgfVxuICB9KTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHN0b3JhZ2VTZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxib29sZWFuPiB7XG4gIGlmICghaGFzQ2hyb21lTG9jYWxTdG9yYWdlKCkpIHtcbiAgICBtZW1vcnlGYWxsYmFjay5zZXQoa2V5LCBjbG9uZVNhZmUodmFsdWUpKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHtcbiAgICB0cnkge1xuICAgICAgY2hyb21lLnN0b3JhZ2UubG9jYWwuc2V0KHsgW2tleV06IHZhbHVlIH0sICgpID0+IHtcbiAgICAgICAgaWYgKGNocm9tZS5ydW50aW1lPy5sYXN0RXJyb3IpIHtcbiAgICAgICAgICByZXNvbHZlKGZhbHNlKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgcmVzb2x2ZSh0cnVlKTtcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmVzb2x2ZShmYWxzZSk7XG4gICAgfVxuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG9uU3RvcmFnZUNoYW5nZTxUPihcbiAga2V5OiBzdHJpbmcsXG4gIGNhbGxiYWNrOiAobmV3VmFsdWU6IFQgfCB1bmRlZmluZWQsIG9sZFZhbHVlOiBUIHwgdW5kZWZpbmVkKSA9PiB2b2lkXG4pOiAoKSA9PiB2b2lkIHtcbiAgaWYgKHR5cGVvZiBjaHJvbWUgPT09ICd1bmRlZmluZWQnIHx8ICFjaHJvbWU/LnN0b3JhZ2U/Lm9uQ2hhbmdlZCkge1xuICAgIHJldHVybiAoKSA9PiB7fTtcbiAgfVxuICBjb25zdCBsaXN0ZW5lciA9IChjaGFuZ2VzOiBSZWNvcmQ8c3RyaW5nLCBjaHJvbWUuc3RvcmFnZS5TdG9yYWdlQ2hhbmdlPiwgYXJlYU5hbWU6IHN0cmluZykgPT4ge1xuICAgIGlmIChhcmVhTmFtZSAhPT0gJ2xvY2FsJykgcmV0dXJuO1xuICAgIGlmIChjaGFuZ2VzICYmIE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHkuY2FsbChjaGFuZ2VzLCBrZXkpKSB7XG4gICAgICBjYWxsYmFjayhjaGFuZ2VzW2tleV0ubmV3VmFsdWUgYXMgVCB8IHVuZGVmaW5lZCwgY2hhbmdlc1trZXldLm9sZFZhbHVlIGFzIFQgfCB1bmRlZmluZWQpO1xuICAgIH1cbiAgfTtcbiAgY2hyb21lLnN0b3JhZ2Uub25DaGFuZ2VkLmFkZExpc3RlbmVyKGxpc3RlbmVyKTtcbiAgcmV0dXJuICgpID0+IHtcbiAgICB0cnkge1xuICAgICAgY2hyb21lLnN0b3JhZ2Uub25DaGFuZ2VkLnJlbW92ZUxpc3RlbmVyKGxpc3RlbmVyKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEV4dGVuc2lvbiBjb250ZXh0IG1heSBiZSBpbnZhbGlkYXRlZFxuICAgIH1cbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNsZWFyTWVtb3J5U3RvcmFnZSgpOiB2b2lkIHtcbiAgbWVtb3J5RmFsbGJhY2suY2xlYXIoKTtcbn1cbiIsICIvKipcbiAqIFN0cmVhbVNoaWVsZCBcdTIwMTQgU2V0dGluZ3MgTWFuYWdlciAmIENhcGFiaWxpdHkgR3VhcmRcbiAqL1xuaW1wb3J0IHsgUExBVEZPUk1TLCBTVE9SQUdFX0tFWVMsIGNyZWF0ZURlZmF1bHRTZXR0aW5ncyB9IGZyb20gJy4uL3NoYXJlZC9jb25zdGFudHMnO1xuaW1wb3J0IHsgb25TdG9yYWdlQ2hhbmdlLCBzdG9yYWdlR2V0LCBzdG9yYWdlU2V0IH0gZnJvbSAnLi4vc2hhcmVkL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUge1xuICBFZmZlY3RpdmVQbGF0Zm9ybUNvbmZpZyxcbiAgUGxhdGZvcm1JZCxcbiAgUGxhdGZvcm1Vc2VyQ29uZmlnLFxuICBTdHJlYW1TaGllbGRTZXR0aW5nc1xufSBmcm9tICcuLi9zaGFyZWQvdHlwZXMnO1xuaW1wb3J0IHsgc2V0RGVidWdFbmFibGVkIH0gZnJvbSAnLi4vdXRpbHMvbG9nZ2VyJztcblxuZnVuY3Rpb24gY2xhbXBOdW1iZXIodmFsOiB1bmtub3duLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIsIGZhbGxiYWNrOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBuID0gTnVtYmVyKHZhbCk7XG4gIGlmICghTnVtYmVyLmlzRmluaXRlKG4pKSByZXR1cm4gZmFsbGJhY2s7XG4gIHJldHVybiBNYXRoLm1pbihtYXgsIE1hdGgubWF4KG1pbiwgbikpO1xufVxuXG5leHBvcnQgdHlwZSBTZXR0aW5nc1BhdGNoID0gUGFydGlhbDxPbWl0PFN0cmVhbVNoaWVsZFNldHRpbmdzLCAncGxhdGZvcm1zJz4+ICYge1xuICBwbGF0Zm9ybXM/OiBQYXJ0aWFsPFJlY29yZDxQbGF0Zm9ybUlkLCBQYXJ0aWFsPFBsYXRmb3JtVXNlckNvbmZpZz4+Pjtcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBtZXJnZVNldHRpbmdzKHJhdzogdW5rbm93bik6IFN0cmVhbVNoaWVsZFNldHRpbmdzIHtcbiAgY29uc3QgZGVmYXVsdHMgPSBjcmVhdGVEZWZhdWx0U2V0dGluZ3MoKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4gZGVmYXVsdHM7XG4gIH1cblxuICBjb25zdCBvYmogPSByYXcgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gIGNvbnN0IG1lcmdlZDogU3RyZWFtU2hpZWxkU2V0dGluZ3MgPSB7XG4gICAgc2V0dGluZ3NWZXJzaW9uOiB0eXBlb2Ygb2JqLnNldHRpbmdzVmVyc2lvbiA9PT0gJ251bWJlcicgPyBvYmouc2V0dGluZ3NWZXJzaW9uIDogZGVmYXVsdHMuc2V0dGluZ3NWZXJzaW9uLFxuICAgIGVuYWJsZWQ6IHR5cGVvZiBvYmouZW5hYmxlZCA9PT0gJ2Jvb2xlYW4nID8gb2JqLmVuYWJsZWQgOiBkZWZhdWx0cy5lbmFibGVkLFxuICAgIGF1dG9IYW5kbGU6IHR5cGVvZiBvYmouYXV0b0hhbmRsZSA9PT0gJ2Jvb2xlYW4nID8gb2JqLmF1dG9IYW5kbGUgOiBkZWZhdWx0cy5hdXRvSGFuZGxlLFxuICAgIGF1dG9Ta2lwOiB0eXBlb2Ygb2JqLmF1dG9Ta2lwID09PSAnYm9vbGVhbicgPyBvYmouYXV0b1NraXAgOiBkZWZhdWx0cy5hdXRvU2tpcCxcbiAgICBtdXRlRmFsbGJhY2s6IHR5cGVvZiBvYmoubXV0ZUZhbGxiYWNrID09PSAnYm9vbGVhbicgPyBvYmoubXV0ZUZhbGxiYWNrIDogZGVmYXVsdHMubXV0ZUZhbGxiYWNrLFxuICAgIHNwZWVkVXBGYWxsYmFjazogdHlwZW9mIG9iai5zcGVlZFVwRmFsbGJhY2sgPT09ICdib29sZWFuJyA/IG9iai5zcGVlZFVwRmFsbGJhY2sgOiBkZWZhdWx0cy5zcGVlZFVwRmFsbGJhY2ssXG4gICAgc3BlZWRVcFJhdGU6IGNsYW1wTnVtYmVyKG9iai5zcGVlZFVwUmF0ZSwgMS4yNSwgMzAuMCwgZGVmYXVsdHMuc3BlZWRVcFJhdGUpLFxuICAgIHNob3dPdmVybGF5OiB0eXBlb2Ygb2JqLnNob3dPdmVybGF5ID09PSAnYm9vbGVhbicgPyBvYmouc2hvd092ZXJsYXkgOiBkZWZhdWx0cy5zaG93T3ZlcmxheSxcbiAgICBub3RpZmljYXRpb25zRW5hYmxlZDogdHlwZW9mIG9iai5ub3RpZmljYXRpb25zRW5hYmxlZCA9PT0gJ2Jvb2xlYW4nID8gb2JqLm5vdGlmaWNhdGlvbnNFbmFibGVkIDogZGVmYXVsdHMubm90aWZpY2F0aW9uc0VuYWJsZWQsXG4gICAgcmVzcGVjdExpdmVTdHJlYW1zOiB0eXBlb2Ygb2JqLnJlc3BlY3RMaXZlU3RyZWFtcyA9PT0gJ2Jvb2xlYW4nID8gb2JqLnJlc3BlY3RMaXZlU3RyZWFtcyA6IGRlZmF1bHRzLnJlc3BlY3RMaXZlU3RyZWFtcyxcbiAgICBza2lwRGVsYXlNczogY2xhbXBOdW1iZXIob2JqLnNraXBEZWxheU1zLCAwLCAxNTAwLCBkZWZhdWx0cy5za2lwRGVsYXlNcyksXG4gICAgZGVidWdMb2dnaW5nOiB0eXBlb2Ygb2JqLmRlYnVnTG9nZ2luZyA9PT0gJ2Jvb2xlYW4nID8gb2JqLmRlYnVnTG9nZ2luZyA6IGRlZmF1bHRzLmRlYnVnTG9nZ2luZyxcbiAgICBwbGF0Zm9ybXM6IHt9IGFzIFJlY29yZDxQbGF0Zm9ybUlkLCBQbGF0Zm9ybVVzZXJDb25maWc+XG4gIH07XG5cbiAgY29uc3QgcmF3UGxhdGZvcm1zID0gKG9iai5wbGF0Zm9ybXMgJiYgdHlwZW9mIG9iai5wbGF0Zm9ybXMgPT09ICdvYmplY3QnID8gb2JqLnBsYXRmb3JtcyA6IHt9KSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgKE9iamVjdC5rZXlzKFBMQVRGT1JNUykgYXMgUGxhdGZvcm1JZFtdKS5mb3JFYWNoKChpZCkgPT4ge1xuICAgIGNvbnN0IGRlZlAgPSBkZWZhdWx0cy5wbGF0Zm9ybXNbaWRdO1xuICAgIGNvbnN0IHVzZXJQID0gKHJhd1BsYXRmb3Jtc1tpZF0gJiYgdHlwZW9mIHJhd1BsYXRmb3Jtc1tpZF0gPT09ICdvYmplY3QnID8gcmF3UGxhdGZvcm1zW2lkXSA6IHt9KSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgICBjb25zdCBjYXBzID0gUExBVEZPUk1TW2lkXS5jYXBhYmlsaXRpZXM7XG4gICAgbWVyZ2VkLnBsYXRmb3Jtc1tpZF0gPSB7XG4gICAgICBlbmFibGVkOiB0eXBlb2YgdXNlclAuZW5hYmxlZCA9PT0gJ2Jvb2xlYW4nID8gdXNlclAuZW5hYmxlZCA6IGRlZlAuZW5hYmxlZCxcbiAgICAgIGF1dG9IYW5kbGU6IHR5cGVvZiB1c2VyUC5hdXRvSGFuZGxlID09PSAnYm9vbGVhbicgPyB1c2VyUC5hdXRvSGFuZGxlIDogZGVmUC5hdXRvSGFuZGxlLFxuICAgICAgYXV0b1NraXA6IHR5cGVvZiB1c2VyUC5hdXRvU2tpcCA9PT0gJ2Jvb2xlYW4nID8gdXNlclAuYXV0b1NraXAgOiBkZWZQLmF1dG9Ta2lwLFxuICAgICAgbXV0ZUZhbGxiYWNrOiB0eXBlb2YgdXNlclAubXV0ZUZhbGxiYWNrID09PSAnYm9vbGVhbicgPyB1c2VyUC5tdXRlRmFsbGJhY2sgOiBkZWZQLm11dGVGYWxsYmFjayxcbiAgICAgIC8vIFN0cmljdCBjYXBhYmlsaXR5IGVuZm9yY2VtZW50OiBEUk0gcGxhdGZvcm1zIG5ldmVyIGdldCBzcGVlZFVwRmFsbGJhY2tcbiAgICAgIHNwZWVkVXBGYWxsYmFjazogY2Fwcy5zdXBwb3J0c1NwZWVkVXBcbiAgICAgICAgPyAodHlwZW9mIHVzZXJQLnNwZWVkVXBGYWxsYmFjayA9PT0gJ2Jvb2xlYW4nID8gdXNlclAuc3BlZWRVcEZhbGxiYWNrIDogZGVmUC5zcGVlZFVwRmFsbGJhY2spXG4gICAgICAgIDogZmFsc2VcbiAgICB9O1xuICB9KTtcblxuICByZXR1cm4gbWVyZ2VkO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVzb2x2ZUVmZmVjdGl2ZUNvbmZpZyhzZXR0aW5nczogU3RyZWFtU2hpZWxkU2V0dGluZ3MgfCB1bmtub3duLCBwbGF0Zm9ybUlkOiBQbGF0Zm9ybUlkKTogRWZmZWN0aXZlUGxhdGZvcm1Db25maWcge1xuICBjb25zdCBzYWZlID0gbWVyZ2VTZXR0aW5ncyhzZXR0aW5ncyk7XG4gIGNvbnN0IG1ldGEgPSBQTEFURk9STVNbcGxhdGZvcm1JZF0gfHwgUExBVEZPUk1TLmdlbmVyaWM7XG4gIGNvbnN0IHBDZmcgPSBzYWZlLnBsYXRmb3Jtc1ttZXRhLmlkXSB8fCBzYWZlLnBsYXRmb3Jtcy5nZW5lcmljO1xuICBjb25zdCBjYXBzID0gbWV0YS5jYXBhYmlsaXRpZXM7XG5cbiAgY29uc3QgYXV0b0hhbmRsZSA9IEJvb2xlYW4oc2FmZS5hdXRvSGFuZGxlICYmIHBDZmcuYXV0b0hhbmRsZSk7XG5cbiAgcmV0dXJuIHtcbiAgICBwbGF0Zm9ybUlkOiBtZXRhLmlkLFxuICAgIHBsYXRmb3JtTmFtZTogbWV0YS5uYW1lLFxuICAgIGVuYWJsZWQ6IEJvb2xlYW4oc2FmZS5lbmFibGVkICYmIHBDZmcuZW5hYmxlZCksXG4gICAgYXV0b0hhbmRsZSxcbiAgICBhdXRvU2tpcDogQm9vbGVhbihhdXRvSGFuZGxlICYmIHNhZmUuYXV0b1NraXAgJiYgcENmZy5hdXRvU2tpcCAmJiBjYXBzLnN1cHBvcnRzU2tpcENsaWNrKSxcbiAgICBtdXRlRmFsbGJhY2s6IEJvb2xlYW4oYXV0b0hhbmRsZSAmJiBzYWZlLm11dGVGYWxsYmFjayAmJiBwQ2ZnLm11dGVGYWxsYmFjayAmJiBjYXBzLnN1cHBvcnRzTXV0ZUZhbGxiYWNrKSxcbiAgICBzcGVlZFVwRmFsbGJhY2s6IEJvb2xlYW4oYXV0b0hhbmRsZSAmJiBzYWZlLnNwZWVkVXBGYWxsYmFjayAmJiBwQ2ZnLnNwZWVkVXBGYWxsYmFjayAmJiBjYXBzLnN1cHBvcnRzU3BlZWRVcCksXG4gICAgc3BlZWRVcFJhdGU6IHNhZmUuc3BlZWRVcFJhdGUsXG4gICAgc2hvd092ZXJsYXk6IHNhZmUuc2hvd092ZXJsYXksXG4gICAgbm90aWZpY2F0aW9uc0VuYWJsZWQ6IHNhZmUubm90aWZpY2F0aW9uc0VuYWJsZWQsXG4gICAgcmVzcGVjdExpdmVTdHJlYW1zOiBzYWZlLnJlc3BlY3RMaXZlU3RyZWFtcyxcbiAgICBza2lwRGVsYXlNczogc2FmZS5za2lwRGVsYXlNcyxcbiAgICBkZWJ1Z0xvZ2dpbmc6IHNhZmUuZGVidWdMb2dnaW5nLFxuICAgIGNhcGFiaWxpdGllczogY2FwcyxcbiAgICBsaW1pdGF0aW9uczogbWV0YS5saW1pdGF0aW9uc1xuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gbWlncmF0ZVJhd1NldHRpbmdzKHJhdzogdW5rbm93bik6IHsgc2V0dGluZ3M6IFN0cmVhbVNoaWVsZFNldHRpbmdzOyB1cGdyYWRlZDogYm9vbGVhbiB9IHtcbiAgY29uc3QgZGVmYXVsdHMgPSBjcmVhdGVEZWZhdWx0U2V0dGluZ3MoKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4geyBzZXR0aW5nczogZGVmYXVsdHMsIHVwZ3JhZGVkOiBmYWxzZSB9O1xuICB9XG4gIGNvbnN0IG9iaiA9IHJhdyBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgY29uc3QgdmVyID0gdHlwZW9mIG9iai5zZXR0aW5nc1ZlcnNpb24gPT09ICdudW1iZXInID8gb2JqLnNldHRpbmdzVmVyc2lvbiA6IDA7XG4gIGlmICh2ZXIgPj0gNykge1xuICAgIHJldHVybiB7IHNldHRpbmdzOiBtZXJnZVNldHRpbmdzKG9iaiksIHVwZ3JhZGVkOiBmYWxzZSB9O1xuICB9XG4gIGNvbnN0IHJhd1BsYXRmb3JtcyA9IChvYmoucGxhdGZvcm1zICYmIHR5cGVvZiBvYmoucGxhdGZvcm1zID09PSAnb2JqZWN0JyA/IHsgLi4uKG9iai5wbGF0Zm9ybXMgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pIH0gOiB7fSkgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gIGNvbnN0IGVuYWJsZVNwZWVkRm9yID0gKGlkOiBQbGF0Zm9ybUlkKSA9PiB7XG4gICAgY29uc3QgY3VyID0gKHJhd1BsYXRmb3Jtc1tpZF0gJiYgdHlwZW9mIHJhd1BsYXRmb3Jtc1tpZF0gPT09ICdvYmplY3QnID8geyAuLi4ocmF3UGxhdGZvcm1zW2lkXSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikgfSA6IHt9KSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgICBjdXIuc3BlZWRVcEZhbGxiYWNrID0gdHJ1ZTtcbiAgICByYXdQbGF0Zm9ybXNbaWRdID0gY3VyO1xuICB9O1xuICBpZiAodmVyIDwgNSkge1xuICAgIGVuYWJsZVNwZWVkRm9yKCdqaW9ob3RzdGFyJyk7XG4gIH1cbiAgaWYgKHZlciA8IDYpIHtcbiAgICBlbmFibGVTcGVlZEZvcigncHJpbWV2aWRlbycpO1xuICB9XG4gIGlmICh2ZXIgPCA3KSB7XG4gICAgZW5hYmxlU3BlZWRGb3IoJ3NvbnlsaXYnKTtcbiAgICBlbmFibGVTcGVlZEZvcignemVlNScpO1xuICAgIGVuYWJsZVNwZWVkRm9yKCdodWx1Jyk7XG4gICAgZW5hYmxlU3BlZWRGb3IoJ2dlbmVyaWMnKTtcbiAgfVxuICBjb25zdCBwYXRjaDogUmVjb3JkPHN0cmluZywgdW5rbm93bj4gPSB7XG4gICAgLi4ub2JqLFxuICAgIHNldHRpbmdzVmVyc2lvbjogNyxcbiAgICBzcGVlZFVwRmFsbGJhY2s6IGRlZmF1bHRzLnNwZWVkVXBGYWxsYmFjayxcbiAgICBzcGVlZFVwUmF0ZTogdmVyIDwgMiA/IGRlZmF1bHRzLnNwZWVkVXBSYXRlIDogY2xhbXBOdW1iZXIob2JqLnNwZWVkVXBSYXRlLCAxLjI1LCAzMC4wLCBkZWZhdWx0cy5zcGVlZFVwUmF0ZSksXG4gICAgcGxhdGZvcm1zOiByYXdQbGF0Zm9ybXNcbiAgfTtcbiAgZGVsZXRlIHBhdGNoLmhpZGVBZFZpc3VhbHM7XG4gIHJldHVybiB7IHNldHRpbmdzOiBtZXJnZVNldHRpbmdzKHBhdGNoKSwgdXBncmFkZWQ6IHRydWUgfTtcbn1cblxuZXhwb3J0IGNsYXNzIFNldHRpbmdzTWFuYWdlciB7XG4gIHByaXZhdGUgY3VycmVudDogU3RyZWFtU2hpZWxkU2V0dGluZ3MgPSBjcmVhdGVEZWZhdWx0U2V0dGluZ3MoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBsaXN0ZW5lcnMgPSBuZXcgU2V0PChzZXR0aW5nczogU3RyZWFtU2hpZWxkU2V0dGluZ3MpID0+IHZvaWQ+KCk7XG4gIHByaXZhdGUgdW5zdWJTdG9yYWdlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBhc3luYyBsb2FkKCk6IFByb21pc2U8U3RyZWFtU2hpZWxkU2V0dGluZ3M+IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBzdG9yYWdlR2V0PFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgbnVsbD4oU1RPUkFHRV9LRVlTLlNFVFRJTkdTLCBudWxsKTtcbiAgICBjb25zdCB7IHNldHRpbmdzLCB1cGdyYWRlZCB9ID0gbWlncmF0ZVJhd1NldHRpbmdzKHJhdyk7XG4gICAgdGhpcy5jdXJyZW50ID0gc2V0dGluZ3M7XG4gICAgaWYgKHVwZ3JhZGVkKSB7XG4gICAgICBhd2FpdCBzdG9yYWdlU2V0KFNUT1JBR0VfS0VZUy5TRVRUSU5HUywgc2V0dGluZ3MpO1xuICAgIH1cbiAgICBzZXREZWJ1Z0VuYWJsZWQodGhpcy5jdXJyZW50LmRlYnVnTG9nZ2luZyk7XG4gICAgcmV0dXJuIHRoaXMuY3VycmVudDtcbiAgfVxuXG4gIGFzeW5jIHVwZGF0ZShwYXRjaDogU2V0dGluZ3NQYXRjaCk6IFByb21pc2U8U3RyZWFtU2hpZWxkU2V0dGluZ3M+IHtcbiAgICBjb25zdCBtZXJnZWRQbGF0Zm9ybXMgPSBwYXRjaC5wbGF0Zm9ybXNcbiAgICAgID8geyAuLi50aGlzLmN1cnJlbnQucGxhdGZvcm1zIH1cbiAgICAgIDogdGhpcy5jdXJyZW50LnBsYXRmb3JtcztcblxuICAgIGlmIChwYXRjaC5wbGF0Zm9ybXMpIHtcbiAgICAgIGZvciAoY29uc3QgaWQgb2YgT2JqZWN0LmtleXMocGF0Y2gucGxhdGZvcm1zKSBhcyBQbGF0Zm9ybUlkW10pIHtcbiAgICAgICAgbWVyZ2VkUGxhdGZvcm1zW2lkXSA9IHtcbiAgICAgICAgICAuLi4odGhpcy5jdXJyZW50LnBsYXRmb3Jtc1tpZF0gfHwge30pLFxuICAgICAgICAgIC4uLihwYXRjaC5wbGF0Zm9ybXNbaWRdIHx8IHt9KVxuICAgICAgICB9IGFzIFBsYXRmb3JtVXNlckNvbmZpZztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmN1cnJlbnQgPSBtZXJnZVNldHRpbmdzKHtcbiAgICAgIC4uLnRoaXMuY3VycmVudCxcbiAgICAgIC4uLnBhdGNoLFxuICAgICAgcGxhdGZvcm1zOiBtZXJnZWRQbGF0Zm9ybXNcbiAgICB9KTtcbiAgICBzZXREZWJ1Z0VuYWJsZWQodGhpcy5jdXJyZW50LmRlYnVnTG9nZ2luZyk7XG4gICAgYXdhaXQgc3RvcmFnZVNldChTVE9SQUdFX0tFWVMuU0VUVElOR1MsIHRoaXMuY3VycmVudCk7XG4gICAgdGhpcy5ub3RpZnkoKTtcbiAgICByZXR1cm4gdGhpcy5jdXJyZW50O1xuICB9XG5cbiAgZ2V0Q3VycmVudCgpOiBTdHJlYW1TaGllbGRTZXR0aW5ncyB7XG4gICAgcmV0dXJuIHRoaXMuY3VycmVudDtcbiAgfVxuXG4gIHJlc29sdmVGb3JQbGF0Zm9ybShwbGF0Zm9ybUlkOiBQbGF0Zm9ybUlkKTogRWZmZWN0aXZlUGxhdGZvcm1Db25maWcge1xuICAgIHJldHVybiByZXNvbHZlRWZmZWN0aXZlQ29uZmlnKHRoaXMuY3VycmVudCwgcGxhdGZvcm1JZCk7XG4gIH1cblxuICBzdWJzY3JpYmUoZm46IChzZXR0aW5nczogU3RyZWFtU2hpZWxkU2V0dGluZ3MpID0+IHZvaWQpOiAoKSA9PiB2b2lkIHtcbiAgICB0aGlzLmxpc3RlbmVycy5hZGQoZm4pO1xuICAgIHJldHVybiAoKSA9PiB0aGlzLmxpc3RlbmVycy5kZWxldGUoZm4pO1xuICB9XG5cbiAgd2F0Y2hTdG9yYWdlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVuc3ViU3RvcmFnZSkgcmV0dXJuO1xuICAgIHRoaXMudW5zdWJTdG9yYWdlID0gb25TdG9yYWdlQ2hhbmdlPHVua25vd24+KFNUT1JBR0VfS0VZUy5TRVRUSU5HUywgKG5leHRWYWwpID0+IHtcbiAgICAgIHRoaXMuY3VycmVudCA9IG1lcmdlU2V0dGluZ3MobmV4dFZhbCk7XG4gICAgICBzZXREZWJ1Z0VuYWJsZWQodGhpcy5jdXJyZW50LmRlYnVnTG9nZ2luZyk7XG4gICAgICB0aGlzLm5vdGlmeSgpO1xuICAgIH0pO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51bnN1YlN0b3JhZ2UpIHtcbiAgICAgIHRoaXMudW5zdWJTdG9yYWdlKCk7XG4gICAgICB0aGlzLnVuc3ViU3RvcmFnZSA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMubGlzdGVuZXJzLmNsZWFyKCk7XG4gIH1cblxuICBwcml2YXRlIG5vdGlmeSgpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGZuIG9mIHRoaXMubGlzdGVuZXJzKSB7XG4gICAgICB0cnkge1xuICAgICAgICBmbih0aGlzLmN1cnJlbnQpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElzb2xhdGVcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICIvKipcbiAqIFN0cmVhbVNoaWVsZCBcdTIwMTQgQmFzZSBTdHJlYW1pbmcgUGxhdGZvcm0gQWRhcHRlciAmIFNhZmV0eSBIZWxwZXJzXG4gKi9cbmltcG9ydCB7IEFEX1RZUEVTLCBQTEFURk9STVMgfSBmcm9tICcuLi9zaGFyZWQvY29uc3RhbnRzJztcbmltcG9ydCB0eXBlIHtcbiAgQWRIYW5kbGVJbnRlbnQsXG4gIEFkSGFuZGxpbmdSZXN1bHQsXG4gIEFkU3RhdGUsXG4gIFBsYXRmb3JtQ2FwYWJpbGl0aWVzLFxuICBQbGF0Zm9ybUlkLFxuICBTdHJlYW1pbmdQbGF0Zm9ybUFkYXB0ZXJcbn0gZnJvbSAnLi4vc2hhcmVkL3R5cGVzJztcbmltcG9ydCB7XG4gIGZpbmRQbGF5ZXJTdGFnZUNvbnRhaW5lcixcbiAgZmluZFByaW1hcnlWaWRlbyxcbiAgZ2V0T3BlblNoYWRvd1Jvb3RzLFxuICBnZXRUZXh0Q29udGVudCxcbiAgaXNCdXR0b25BY3Rpb25hYmxlLFxuICBpc0VsZW1lbnRWaXNpYmxlLFxuICBwYXJzZUNvdW50ZG93blNlY29uZHMsXG4gIHF1ZXJ5Rmlyc3RWaXNpYmxlLFxuICBzYWZlQ2xpY2tcbn0gZnJvbSAnLi4vdXRpbHMvZG9tJztcblxuLy8gRXhjbHVkZSBub24tYWQgcGxheWVyIGNvbnRyb2xzIChTa2lwIEludHJvL1JlY2FwL0NyZWRpdHMsIFNraXAgMTBzLzE1cy8zMHMsIE5leHQgRXBpc29kZSlcbi8vIHdpdGhvdXQgZmFsc2VseSBleGNsdWRpbmcgZ2VudWluZSBTa2lwIEFkIGJ1dHRvbnMgdGhhdCBjYXJyeSBwb2QgbnVtYmVycyBvciBpY29ucy5cbmV4cG9ydCBjb25zdCBOT05fQURfU0tJUF9FWENMVVNJT04gPVxuICAvXFxiKGludHJvfHJlY2FwfGNyZWRpdHN8b3BlbmluZ3xlbmRpbmd8cHJldmlld3xlcGlzb2RlfGNoYXB0ZXJ8YmFja3xmb3J3YXJkfHJld2luZHxhaGVhZHxuZXh0KVxcYnxcXGJza2lwXFxzKig/OmFoZWFkfGJhY2t8Zm9yd2FyZHxyZXdpbmQpP1xccypcXGQrXFxzKig/OnN8c2VjfHNlY3N8c2Vjb25kfHNlY29uZHMpXFxifFxcYig/OjEwfDE1fDMwKVxccyooPzpzfHNlY3xzZWNzfHNlY29uZHxzZWNvbmRzKVxcYi9pO1xuXG5leHBvcnQgY29uc3QgQURfU0tJUF9URVhUX1BBVFRFUk5TOiByZWFkb25seSBSZWdFeHBbXSA9IFtcbiAgL15za2lwXFxzKmFkcz8kL2ksXG4gIC9ec2tpcFxccyphZHZlcnRpc2VtZW50JC9pLFxuICAvXnNraXBcXHMqY29tbWVyY2lhbCQvaSxcbiAgL1xcYnNraXBcXHMrKD86dGhpc1xccyspPyg/OmFkfGFkc3xhZHZlcnRpc2VtZW50fGNvbW1lcmNpYWwpXFxiL2ksXG4gIC9ec2tpcCQvaVxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGlzU2FmZUFkU2tpcEJ1dHRvbihlbDogSFRNTEVsZW1lbnQgfCBudWxsIHwgdW5kZWZpbmVkLCBpbnNpZGVFeHBsaWNpdEFkQ29udGV4dDogYm9vbGVhbik6IGJvb2xlYW4ge1xuICBpZiAoIWlzQnV0dG9uQWN0aW9uYWJsZShlbCkpIHJldHVybiBmYWxzZTtcblxuICBjb25zdCB0ZXh0ID0gW1xuICAgIGdldFRleHRDb250ZW50KGVsKSxcbiAgICBlbC5nZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnKSB8fCAnJyxcbiAgICBlbC5nZXRBdHRyaWJ1dGUoJ3RpdGxlJykgfHwgJydcbiAgXVxuICAgIC5qb2luKCcgJylcbiAgICAudHJpbSgpO1xuXG4gIGlmICghdGV4dCkge1xuICAgIHJldHVybiBpbnNpZGVFeHBsaWNpdEFkQ29udGV4dDtcbiAgfVxuXG4gIGlmIChOT05fQURfU0tJUF9FWENMVVNJT04udGVzdCh0ZXh0KSkge1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIGlmICgvXFxic2tpcCg/OlxccythZCk/XFxzK2luXFxzK1xcZCsvaS50ZXN0KHRleHQpIHx8IC9cXGJ3aWxsXFxzK3BsYXlcXHMrYWZ0ZXJcXGIvaS50ZXN0KHRleHQpKSB7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgaWYgKGluc2lkZUV4cGxpY2l0QWRDb250ZXh0KSB7XG4gICAgcmV0dXJuIC9cXGJza2lwXFxiL2kudGVzdCh0ZXh0KTtcbiAgfVxuXG4gIHJldHVybiBBRF9TS0lQX1RFWFRfUEFUVEVSTlMuc29tZSgocmUpID0+IHJlLnRlc3QodGV4dCkpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGFyc2VBZFBvZEluZm8odGV4dDogc3RyaW5nIHwgbnVsbCB8IHVuZGVmaW5lZCk6IHsgYWRQb2RJbmRleDogbnVtYmVyIHwgbnVsbDsgYWRQb2RUb3RhbDogbnVtYmVyIHwgbnVsbCB9IHtcbiAgaWYgKCF0ZXh0IHx8IHR5cGVvZiB0ZXh0ICE9PSAnc3RyaW5nJykge1xuICAgIHJldHVybiB7IGFkUG9kSW5kZXg6IG51bGwsIGFkUG9kVG90YWw6IG51bGwgfTtcbiAgfVxuICBjb25zdCBtID0gdGV4dC5tYXRjaCgvXFxiKFxcZHsxLDJ9KVxccyooPzpvZnxcXC8pXFxzKihcXGR7MSwyfSlcXGIvaSk7XG4gIGlmIChtKSB7XG4gICAgY29uc3QgaWR4ID0gcGFyc2VJbnQobVsxXSwgMTApO1xuICAgIGNvbnN0IHRvdGFsID0gcGFyc2VJbnQobVsyXSwgMTApO1xuICAgIGlmIChpZHggPj0gMSAmJiB0b3RhbCA+PSBpZHggJiYgdG90YWwgPD0gMjApIHtcbiAgICAgIHJldHVybiB7IGFkUG9kSW5kZXg6IGlkeCwgYWRQb2RUb3RhbDogdG90YWwgfTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIHsgYWRQb2RJbmRleDogbnVsbCwgYWRQb2RUb3RhbDogbnVsbCB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaW5zcGVjdFRleHRUcmFja3NGb3JBZEN1ZSh2aWRlbzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwgfCB1bmRlZmluZWQpOiB7XG4gIGhhc0FkQ3VlOiBib29sZWFuO1xuICBjdWVUZXh0OiBzdHJpbmc7XG59IHtcbiAgaWYgKCF2aWRlbykgcmV0dXJuIHsgaGFzQWRDdWU6IGZhbHNlLCBjdWVUZXh0OiAnJyB9O1xuICB0cnkge1xuICAgIGNvbnN0IHRyYWNrcyA9IHZpZGVvLnRleHRUcmFja3M7XG4gICAgaWYgKCF0cmFja3MgfHwgdHJhY2tzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIHsgaGFzQWRDdWU6IGZhbHNlLCBjdWVUZXh0OiAnJyB9O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdHJhY2tzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCB0cmFjayA9IHRyYWNrc1tpXTtcbiAgICAgIGlmICh0cmFjay5raW5kICE9PSAnbWV0YWRhdGEnICYmIHRyYWNrLmtpbmQgIT09ICdjYXB0aW9ucycgJiYgdHJhY2sua2luZCAhPT0gJ3N1YnRpdGxlcycpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY3VlcyA9IHRyYWNrLmFjdGl2ZUN1ZXM7XG4gICAgICBpZiAoIWN1ZXMgfHwgY3Vlcy5sZW5ndGggPT09IDApIGNvbnRpbnVlO1xuICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCBjdWVzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgIGNvbnN0IGN1ZSA9IGN1ZXNbal0gYXMgVGV4dFRyYWNrQ3VlICYgeyB0ZXh0Pzogc3RyaW5nOyB2YWx1ZT86IHVua25vd24gfTtcbiAgICAgICAgY29uc3QgcmF3VGV4dCA9IHR5cGVvZiBjdWUudGV4dCA9PT0gJ3N0cmluZydcbiAgICAgICAgICA/IGN1ZS50ZXh0XG4gICAgICAgICAgOiAoY3VlLnZhbHVlID8gSlNPTi5zdHJpbmdpZnkoY3VlLnZhbHVlKSA6ICcnKTtcbiAgICAgICAgaWYgKC9cXGIoYWRfYnJlYWt8YWRicmVha3xzY3RlLT8zNXxjb21tZXJjaWFsfG1pZHJvbGx8cHJlcm9sbHxhZF9zdGFydHxzcGxpY2VfaW5zZXJ0KVxcYi9pLnRlc3QocmF3VGV4dCkpIHtcbiAgICAgICAgICByZXR1cm4geyBoYXNBZEN1ZTogdHJ1ZSwgY3VlVGV4dDogcmF3VGV4dC5zbGljZSgwLCAxMjApIH07XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIENyb3NzLW9yaWdpbiBvciBwcm90ZWN0ZWQgdGV4dCB0cmFja3MgbWF5IGJlIGluYWNjZXNzaWJsZVxuICB9XG4gIHJldHVybiB7IGhhc0FkQ3VlOiBmYWxzZSwgY3VlVGV4dDogJycgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBIdWRTY2FuUmVzdWx0IHtcbiAgbWF0Y2hlZDogYm9vbGVhbjtcbiAgdGV4dDogc3RyaW5nO1xuICBwb2RJbmRleDogbnVtYmVyIHwgbnVsbDtcbiAgcG9kVG90YWw6IG51bWJlciB8IG51bGw7XG4gIGNvdW50ZG93blNlY29uZHM6IG51bWJlciB8IG51bGw7XG4gIHJlYXNvbjogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZFNjYW5PcHRpb25zIHtcbiAgcGllcmNlU2hhZG93PzogYm9vbGVhbjtcbiAgZXh0cmFQaWxsUmVnZXg/OiBSZWdFeHA7XG4gIGV4dHJhQ3RhUmVnZXg/OiBSZWdFeHA7XG4gIGFsbG93U3RhbmRhbG9uZVBpbGw/OiBib29sZWFuO1xuICBhbGxvd1N0YW5kYWxvbmVQb2Q/OiBib29sZWFuO1xuICBtYXhQaWxsV2lkdGg/OiBudW1iZXI7XG4gIHJlYXNvblByZWZpeD86IHN0cmluZztcbn1cblxuY29uc3QgSFVEX05PTl9BRF9DT05UUk9MX1JFR0VYID1cbiAgL1xcYig/OnNraXBcXHMrKD86aW50cm98cmVjYXB8Y3JlZGl0c3xvcGVuaW5nKXxuZXh0XFxzK2VwaXNvZGV8dXBcXHMrbmV4dHx4LT9yYXl8d2F0Y2hcXHMrY3JlZGl0cylcXGIvaTtcbmNvbnN0IEhVRF9QT0RfVElNRVJfU0VQX1JFR0VYID0gL1xcYihcXGR7MSwyfSlcXHMqKD86b2Z8XFwvKVxccyooXFxkezEsMn0pXFxzKig/OltcdTAwQjdcdTIwMjJ8OlxcLV18XFxzKylcXHMqKFxcZHsxLDJ9OlxcZHsyfSlcXGIvaTtcbmNvbnN0IEhVRF9QT0RfVElNRVJfQ09OQ0FUX1JFR0VYID0gL1xcYihcXGR7MSwyfSlcXHMqKD86b2Z8XFwvKVxccyooXFxkezEsMn0/KShcXGR7Mn06XFxkezJ9KVxcYi9pO1xuY29uc3QgSFVEX0FEX1RJTUVSX1JFR0VYID1cbiAgL1xcYig/OmFkfGFkc3xhZHZlcnRpc2VtZW50fGNvbW1lcmNpYWx8c3BvbnNvcmVkfHByb21vKSg/OlxccyticmVhayk/KD89XFxzfFtcdTAwQjdcdTIwMjJ8OlxcLVxcZF0pXFxzKltcdTAwQjdcdTIwMjJ8OlxcLV0/XFxzKig/OihcXGR7MSwyfSlcXHMqKD86b2Z8XFwvKVxccyooXFxkezEsMn0pKT9cXHMqW1x1MDBCN1x1MjAyMnw6XFwtXT9cXHMqKFxcZHsxLDJ9OlxcZHsyfXxcXGR7MSwzfVxccypzKD86ZWMpPylcXGIvaTtcbmNvbnN0IEhVRF9BRF9QSUxMX1JFR0VYID0gL14oPzphZHxhZHN8c3BvbnNvcmVkfGFkdmVydGlzZW1lbnR8YWRcXHMrYnJlYWspJC9pO1xuY29uc3QgSFVEX0FEX0NUQV9SRUdFWCA9XG4gIC9eKD86bGVhcm4gbW9yZXxzaG9wIG5vd3x2aXNpdCBzaXRlfGluc3RhbGwgbm93fHNpZ24gdXB8dHJ5IG5vd3xidXkgbm93fG9yZGVyIG5vd3xib29rIG5vd3xrbm93IG1vcmV8ZXhwbG9yZSBub3d8ZG93bmxvYWQgbm93fGdldCBzdGFydGVkKSQvaTtcblxuLyoqXG4gKiBXYWxrcyB2aXNpYmxlIGNvbXBhY3QgdGV4dCBub2RlcyAob3B0aW9uYWxseSBwaWVyY2luZyBvcGVuIFNoYWRvdyBET00gcm9vdHMpIHRvIGRldGVjdFxuICogb2JmdXNjYXRlZC9zcGxpdC1zcGFuIHBsYXllciBhZCBIVURzIHN1Y2ggYXMgXCIxIG9mIDMgXHUwMEI3IDAwOjI3XCIsIFwiQWQgYnJlYWsgMjozMFwiLCBvciBcIkxlYXJuIE1vcmVcIiArIFwiMDA6MjVcIi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNjYW5QbGF5ZXJIdWQoY29udGFpbmVyOiBIVE1MRWxlbWVudCwgb3B0czogSHVkU2Nhbk9wdGlvbnMgPSB7fSk6IEh1ZFNjYW5SZXN1bHQgfCBudWxsIHtcbiAgaWYgKHR5cGVvZiBkb2N1bWVudCA9PT0gJ3VuZGVmaW5lZCcgfHwgdHlwZW9mIGRvY3VtZW50LmNyZWF0ZVRyZWVXYWxrZXIgIT09ICdmdW5jdGlvbicpIHtcbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIGNvbnN0IHByZWZpeCA9IG9wdHMucmVhc29uUHJlZml4IHx8ICdvdHQnO1xuICBjb25zdCBtYXhQaWxsV2lkdGggPSBvcHRzLm1heFBpbGxXaWR0aCA/PyAxODA7XG4gIGNvbnN0IGFsbG93U3RhbmRhbG9uZVBpbGwgPSBvcHRzLmFsbG93U3RhbmRhbG9uZVBpbGwgPz8gdHJ1ZTtcbiAgY29uc3QgYWxsb3dTdGFuZGFsb25lUG9kID0gb3B0cy5hbGxvd1N0YW5kYWxvbmVQb2QgPz8gZmFsc2U7XG5cbiAgY29uc3Qgc2NvcGVzOiBBcnJheTxIVE1MRWxlbWVudCB8IFNoYWRvd1Jvb3Q+ID0gW2NvbnRhaW5lcl07XG4gIGlmIChvcHRzLnBpZXJjZVNoYWRvdykge1xuICAgIGZvciAoY29uc3Qgc3Igb2YgZ2V0T3BlblNoYWRvd1Jvb3RzKGNvbnRhaW5lcikpIHtcbiAgICAgIHNjb3Blcy5wdXNoKHNyKTtcbiAgICB9XG4gIH1cblxuICBjb25zdCBzZWVuRWxlbWVudHMgPSBuZXcgU2V0PEhUTUxFbGVtZW50PigpO1xuICBsZXQgc2F3U3RhbmRhbG9uZUFkUGlsbCA9IGZhbHNlO1xuICBsZXQgc2F3QWRDdGEgPSBmYWxzZTtcbiAgbGV0IHNob3J0Q2xvY2tTZWNvbmRzOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgbGV0IHBvZENhbmRpZGF0ZTogeyBpbmRleDogbnVtYmVyOyB0b3RhbDogbnVtYmVyOyB0ZXh0OiBzdHJpbmcgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgdGV4dE5vZGVDb3VudCA9IDA7XG5cbiAgZm9yIChjb25zdCBzY29wZSBvZiBzY29wZXMpIHtcbiAgICBpZiAodGV4dE5vZGVDb3VudCA+PSA2MDApIGJyZWFrO1xuICAgIGNvbnN0IHdhbGtlciA9IGRvY3VtZW50LmNyZWF0ZVRyZWVXYWxrZXIoc2NvcGUsIE5vZGVGaWx0ZXIuU0hPV19URVhUKTtcbiAgICBsZXQgbm9kZSA9IHdhbGtlci5uZXh0Tm9kZSgpO1xuICAgIHdoaWxlIChub2RlICYmIHRleHROb2RlQ291bnQgPCA2MDApIHtcbiAgICAgIHRleHROb2RlQ291bnQgKz0gMTtcbiAgICAgIGNvbnN0IHJhdyA9IG5vZGUubm9kZVZhbHVlO1xuICAgICAgaWYgKHJhdyAmJiByYXcudHJpbSgpKSB7XG4gICAgICAgIGNvbnN0IGVsID0gbm9kZS5wYXJlbnRFbGVtZW50O1xuICAgICAgICBpZiAoZWwgJiYgIXNlZW5FbGVtZW50cy5oYXMoZWwpKSB7XG4gICAgICAgICAgc2VlbkVsZW1lbnRzLmFkZChlbCk7XG4gICAgICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IGVsLnBhcmVudEVsZW1lbnQgPyBbZWwsIGVsLnBhcmVudEVsZW1lbnRdIDogW2VsXTtcbiAgICAgICAgICBmb3IgKGNvbnN0IHRhcmdldCBvZiBjYW5kaWRhdGVzKSB7XG4gICAgICAgICAgICBpZiAoIWlzRWxlbWVudFZpc2libGUodGFyZ2V0KSkgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCB0ZXh0ID0gZ2V0VGV4dENvbnRlbnQodGFyZ2V0KTtcbiAgICAgICAgICAgIGlmICghdGV4dCB8fCB0ZXh0Lmxlbmd0aCA+IDcyKSBjb250aW51ZTtcbiAgICAgICAgICAgIGlmIChIVURfTk9OX0FEX0NPTlRST0xfUkVHRVgudGVzdCh0ZXh0KSkgY29udGludWU7XG5cbiAgICAgICAgICAgIGNvbnN0IHBvZFRpbWVyTWF0Y2ggPSB0ZXh0Lm1hdGNoKEhVRF9QT0RfVElNRVJfU0VQX1JFR0VYKSB8fCB0ZXh0Lm1hdGNoKEhVRF9QT0RfVElNRVJfQ09OQ0FUX1JFR0VYKTtcbiAgICAgICAgICAgIGlmIChwb2RUaW1lck1hdGNoKSB7XG4gICAgICAgICAgICAgIGNvbnN0IGluZGV4ID0gcGFyc2VJbnQocG9kVGltZXJNYXRjaFsxXSwgMTApO1xuICAgICAgICAgICAgICBjb25zdCB0b3RhbCA9IHBhcnNlSW50KHBvZFRpbWVyTWF0Y2hbMl0sIDEwKTtcbiAgICAgICAgICAgICAgaWYgKGluZGV4ID49IDEgJiYgdG90YWwgPj0gaW5kZXggJiYgdG90YWwgPD0gMjApIHtcbiAgICAgICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgICAgbWF0Y2hlZDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIHRleHQsXG4gICAgICAgICAgICAgICAgICBwb2RJbmRleDogaW5kZXgsXG4gICAgICAgICAgICAgICAgICBwb2RUb3RhbDogdG90YWwsXG4gICAgICAgICAgICAgICAgICBjb3VudGRvd25TZWNvbmRzOiBwYXJzZUNvdW50ZG93blNlY29uZHMocG9kVGltZXJNYXRjaFszXSksXG4gICAgICAgICAgICAgICAgICByZWFzb246IGAke3ByZWZpeH0tcG9kLXRpbWVyYFxuICAgICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgYWRUaW1lck1hdGNoID0gdGV4dC5tYXRjaChIVURfQURfVElNRVJfUkVHRVgpO1xuICAgICAgICAgICAgaWYgKGFkVGltZXJNYXRjaCkge1xuICAgICAgICAgICAgICBjb25zdCBpbmRleCA9IGFkVGltZXJNYXRjaFsxXSA/IHBhcnNlSW50KGFkVGltZXJNYXRjaFsxXSwgMTApIDogbnVsbDtcbiAgICAgICAgICAgICAgY29uc3QgdG90YWwgPSBhZFRpbWVyTWF0Y2hbMl0gPyBwYXJzZUludChhZFRpbWVyTWF0Y2hbMl0sIDEwKSA6IG51bGw7XG4gICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgbWF0Y2hlZDogdHJ1ZSxcbiAgICAgICAgICAgICAgICB0ZXh0LFxuICAgICAgICAgICAgICAgIHBvZEluZGV4OiBpbmRleCxcbiAgICAgICAgICAgICAgICBwb2RUb3RhbDogdG90YWwsXG4gICAgICAgICAgICAgICAgY291bnRkb3duU2Vjb25kczogcGFyc2VDb3VudGRvd25TZWNvbmRzKGFkVGltZXJNYXRjaFszXSksXG4gICAgICAgICAgICAgICAgcmVhc29uOiBgJHtwcmVmaXh9LWFkLXRpbWVyYFxuICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAodGFyZ2V0ID09PSBlbCAmJiAoSFVEX0FEX1BJTExfUkVHRVgudGVzdCh0ZXh0KSB8fCAob3B0cy5leHRyYVBpbGxSZWdleCAmJiBvcHRzLmV4dHJhUGlsbFJlZ2V4LnRlc3QodGV4dCkpKSkge1xuICAgICAgICAgICAgICBjb25zdCByZWN0ID0gdHlwZW9mIGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCA9PT0gJ2Z1bmN0aW9uJyA/IGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpIDogbnVsbDtcbiAgICAgICAgICAgICAgY29uc3QgaGFzTGF5b3V0ID0gdHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgIS9qc2RvbS9pLnRlc3QobmF2aWdhdG9yLnVzZXJBZ2VudCB8fCAnJyk7XG4gICAgICAgICAgICAgIGlmICghaGFzTGF5b3V0IHx8ICFyZWN0IHx8IChyZWN0LndpZHRoIDw9IG1heFBpbGxXaWR0aCAmJiByZWN0LmhlaWdodCA8PSA0OCkpIHtcbiAgICAgICAgICAgICAgICBzYXdTdGFuZGFsb25lQWRQaWxsID0gdHJ1ZTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgICAgICAgdGFyZ2V0ID09PSBlbCAmJlxuICAgICAgICAgICAgICAoSFVEX0FEX0NUQV9SRUdFWC50ZXN0KHRleHQpIHx8IChvcHRzLmV4dHJhQ3RhUmVnZXggJiYgb3B0cy5leHRyYUN0YVJlZ2V4LnRlc3QodGV4dCkpKVxuICAgICAgICAgICAgKSB7XG4gICAgICAgICAgICAgIHNhd0FkQ3RhID0gdHJ1ZTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAodGFyZ2V0ID09PSBlbCAmJiAvXjA/XFxkOlxcZHsyfSQvLnRlc3QodGV4dCkpIHtcbiAgICAgICAgICAgICAgY29uc3Qgc2VjcyA9IHBhcnNlQ291bnRkb3duU2Vjb25kcyh0ZXh0KTtcbiAgICAgICAgICAgICAgaWYgKHNlY3MgIT09IG51bGwgJiYgc2VjcyA8PSAzNjApIHtcbiAgICAgICAgICAgICAgICBzaG9ydENsb2NrU2Vjb25kcyA9IHNlY3M7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSBpZiAodGFyZ2V0ID09PSBlbCAmJiAvXlxcZHsxLDJ9XFxzKig/Om9mfFxcLylcXHMqXFxkezEsMn0kL2kudGVzdCh0ZXh0KSkge1xuICAgICAgICAgICAgICBjb25zdCBwYXJzZWQgPSBwYXJzZUFkUG9kSW5mbyh0ZXh0KTtcbiAgICAgICAgICAgICAgaWYgKHBhcnNlZC5hZFBvZEluZGV4ICYmIHBhcnNlZC5hZFBvZFRvdGFsKSB7XG4gICAgICAgICAgICAgICAgcG9kQ2FuZGlkYXRlID0geyBpbmRleDogcGFyc2VkLmFkUG9kSW5kZXgsIHRvdGFsOiBwYXJzZWQuYWRQb2RUb3RhbCwgdGV4dCB9O1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICBub2RlID0gd2Fsa2VyLm5leHROb2RlKCk7XG4gICAgfVxuICB9XG5cbiAgaWYgKHNhd0FkQ3RhICYmIHNob3J0Q2xvY2tTZWNvbmRzICE9PSBudWxsKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIG1hdGNoZWQ6IHRydWUsXG4gICAgICB0ZXh0OiBgQWQgXHUwMEI3ICR7c2hvcnRDbG9ja1NlY29uZHN9c2AsXG4gICAgICBwb2RJbmRleDogcG9kQ2FuZGlkYXRlPy5pbmRleCA/PyBudWxsLFxuICAgICAgcG9kVG90YWw6IHBvZENhbmRpZGF0ZT8udG90YWwgPz8gbnVsbCxcbiAgICAgIGNvdW50ZG93blNlY29uZHM6IHNob3J0Q2xvY2tTZWNvbmRzLFxuICAgICAgcmVhc29uOiBgJHtwcmVmaXh9LWN0YS10aW1lcmBcbiAgICB9O1xuICB9XG5cbiAgaWYgKHNhd1N0YW5kYWxvbmVBZFBpbGwgJiYgKHNhd0FkQ3RhIHx8IHBvZENhbmRpZGF0ZSB8fCBzaG9ydENsb2NrU2Vjb25kcyAhPT0gbnVsbCB8fCBhbGxvd1N0YW5kYWxvbmVQaWxsKSkge1xuICAgIHJldHVybiB7XG4gICAgICBtYXRjaGVkOiB0cnVlLFxuICAgICAgdGV4dDogcG9kQ2FuZGlkYXRlPy50ZXh0IHx8ICdBZCcsXG4gICAgICBwb2RJbmRleDogcG9kQ2FuZGlkYXRlPy5pbmRleCA/PyBudWxsLFxuICAgICAgcG9kVG90YWw6IHBvZENhbmRpZGF0ZT8udG90YWwgPz8gbnVsbCxcbiAgICAgIGNvdW50ZG93blNlY29uZHM6IHNob3J0Q2xvY2tTZWNvbmRzLFxuICAgICAgcmVhc29uOiBgJHtwcmVmaXh9LWFkLXBpbGxgXG4gICAgfTtcbiAgfVxuXG4gIGlmIChwb2RDYW5kaWRhdGUgJiYgKHNob3J0Q2xvY2tTZWNvbmRzICE9PSBudWxsIHx8IGFsbG93U3RhbmRhbG9uZVBvZCkpIHtcbiAgICByZXR1cm4ge1xuICAgICAgbWF0Y2hlZDogdHJ1ZSxcbiAgICAgIHRleHQ6IHNob3J0Q2xvY2tTZWNvbmRzICE9PSBudWxsID8gYCR7cG9kQ2FuZGlkYXRlLnRleHR9IFx1MDBCNyAke3Nob3J0Q2xvY2tTZWNvbmRzfXNgIDogcG9kQ2FuZGlkYXRlLnRleHQsXG4gICAgICBwb2RJbmRleDogcG9kQ2FuZGlkYXRlLmluZGV4LFxuICAgICAgcG9kVG90YWw6IHBvZENhbmRpZGF0ZS50b3RhbCxcbiAgICAgIGNvdW50ZG93blNlY29uZHM6IHNob3J0Q2xvY2tTZWNvbmRzLFxuICAgICAgcmVhc29uOiBzaG9ydENsb2NrU2Vjb25kcyAhPT0gbnVsbCA/IGAke3ByZWZpeH0tcG9kLWNsb2NrYCA6IGAke3ByZWZpeH0tcG9kLWJhZGdlYFxuICAgIH07XG4gIH1cblxuICByZXR1cm4gbnVsbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNjYW5PdXRlclN0YWdlSHVkKGFjdGl2ZUNvbnRhaW5lcjogSFRNTEVsZW1lbnQsIG9wdHM6IEh1ZFNjYW5PcHRpb25zID0ge30pOiBIdWRTY2FuUmVzdWx0IHwgbnVsbCB7XG4gIGlmIChcbiAgICB0eXBlb2YgZG9jdW1lbnQgPT09ICd1bmRlZmluZWQnIHx8XG4gICAgIWFjdGl2ZUNvbnRhaW5lci5wYXJlbnRFbGVtZW50IHx8XG4gICAgYWN0aXZlQ29udGFpbmVyLnBhcmVudEVsZW1lbnQgPT09IGRvY3VtZW50LmJvZHkgfHxcbiAgICBhY3RpdmVDb250YWluZXIucGFyZW50RWxlbWVudCA9PT0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50XG4gICkge1xuICAgIHJldHVybiBudWxsO1xuICB9XG4gIGNvbnN0IHBSZWN0ID1cbiAgICB0eXBlb2YgYWN0aXZlQ29udGFpbmVyLnBhcmVudEVsZW1lbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0ID09PSAnZnVuY3Rpb24nXG4gICAgICA/IGFjdGl2ZUNvbnRhaW5lci5wYXJlbnRFbGVtZW50LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpXG4gICAgICA6IG51bGw7XG4gIGNvbnN0IHZoID0gdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgPyB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgMTA4MCA6IDEwODA7XG4gIGlmIChwUmVjdCAmJiBwUmVjdC5oZWlnaHQgPiB2aCArIDEyMCkge1xuICAgIHJldHVybiBudWxsO1xuICB9XG4gIHJldHVybiBzY2FuUGxheWVySHVkKGFjdGl2ZUNvbnRhaW5lci5wYXJlbnRFbGVtZW50LCBvcHRzKTtcbn1cblxuLyoqXG4gKiBEZXRlY3RzIGR1YWwtdmlkZW8gVk9EIGFkIHN3YXBzOiBhIHNob3J0IGFjdGl2ZSBhZCA8dmlkZW8+ICg8PSAzMDBzKSBwbGF5aW5nXG4gKiBhbG9uZ3NpZGUgYSBwYXVzZWQgbWFpbiBmZWF0dXJlIDx2aWRlbz4gKGxvbmcgZHVyYXRpb24gPiAyNDBzIG9yIGhpZGRlbiAweDApLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZGV0ZWN0RHVhbFZpZGVvQWRTd2FwKFxuICBhY3RpdmVWaWRlbzogSFRNTE1lZGlhRWxlbWVudCxcbiAgaXNMaXZlU3RyZWFtOiBib29sZWFuLFxuICBtYXhBZER1cmF0aW9uU2VjID0gMzAwXG4pOiBib29sZWFuIHtcbiAgaWYgKHR5cGVvZiBkb2N1bWVudCA9PT0gJ3VuZGVmaW5lZCcgfHwgaXNMaXZlU3RyZWFtKSByZXR1cm4gZmFsc2U7XG4gIGlmICghTnVtYmVyLmlzRmluaXRlKGFjdGl2ZVZpZGVvLmR1cmF0aW9uKSB8fCBhY3RpdmVWaWRlby5kdXJhdGlvbiA8PSAwIHx8IGFjdGl2ZVZpZGVvLmR1cmF0aW9uID4gbWF4QWREdXJhdGlvblNlYykge1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuICBjb25zdCBhbGxWaWRlb3MgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCd2aWRlbycpO1xuICBpZiAoYWxsVmlkZW9zLmxlbmd0aCA8IDIpIHJldHVybiBmYWxzZTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBhbGxWaWRlb3MubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBvdGhlciA9IGFsbFZpZGVvc1tpXTtcbiAgICBpZiAob3RoZXIgPT09IGFjdGl2ZVZpZGVvIHx8ICFvdGhlci5wYXVzZWQpIGNvbnRpbnVlO1xuICAgIGlmICgoTnVtYmVyLmlzRmluaXRlKG90aGVyLmR1cmF0aW9uKSAmJiBvdGhlci5kdXJhdGlvbiA+IDI0MCkgfHwgIWlzRWxlbWVudFZpc2libGUob3RoZXIpKSB7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGZhbHNlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZGV0ZWN0U3RhbmRhcmRMaXZlU3RyZWFtKFxuICBjb250YWluZXI6IEhUTUxFbGVtZW50LFxuICBsaXZlU2VsZWN0b3JzOiByZWFkb25seSBzdHJpbmdbXSxcbiAgYWN0aXZlVmlkZW8/OiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCxcbiAgb3B0aW9uczogeyBwaWVyY2VTaGFkb3c/OiBib29sZWFuOyB2b2RSb3V0ZVJlZ2V4PzogUmVnRXhwOyBsaXZlUm91dGVSZWdleD86IFJlZ0V4cCB9ID0ge31cbik6IGJvb2xlYW4ge1xuICBpZiAoYWN0aXZlVmlkZW8gJiYgYWN0aXZlVmlkZW8uZHVyYXRpb24gPT09IEluZmluaXR5KSByZXR1cm4gdHJ1ZTtcblxuICBjb25zdCBwYXRobmFtZSA9IHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHdpbmRvdy5sb2NhdGlvbiA/IHdpbmRvdy5sb2NhdGlvbi5wYXRobmFtZSA6ICcnO1xuICBjb25zdCBpc1ZvZFJvdXRlID0gQm9vbGVhbihvcHRpb25zLnZvZFJvdXRlUmVnZXggJiYgb3B0aW9ucy52b2RSb3V0ZVJlZ2V4LnRlc3QocGF0aG5hbWUpKTtcbiAgY29uc3QgaXNMaXZlUm91dGUgPSBCb29sZWFuKG9wdGlvbnMubGl2ZVJvdXRlUmVnZXggJiYgb3B0aW9ucy5saXZlUm91dGVSZWdleC50ZXN0KHBhdGhuYW1lKSk7XG5cbiAgaWYgKGlzVm9kUm91dGUgJiYgIWlzTGl2ZVJvdXRlKSB7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgY29uc3QgbGl2ZUVsID0gcXVlcnlGaXJzdFZpc2libGUoY29udGFpbmVyLCBsaXZlU2VsZWN0b3JzLCBCb29sZWFuKG9wdGlvbnMucGllcmNlU2hhZG93KSk7XG4gIGlmIChsaXZlRWwgJiYgKHR5cGVvZiBsaXZlRWwuY2xvc2VzdCAhPT0gJ2Z1bmN0aW9uJyB8fCAhbGl2ZUVsLmNsb3Nlc3QoJ2EsIFtyb2xlPVwibGlua1wiXScpKSkge1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgaWYgKGlzTGl2ZVJvdXRlKSB7XG4gICAgY29uc3QgbGl2ZVRleHRFbCA9IHF1ZXJ5Rmlyc3RWaXNpYmxlKGNvbnRhaW5lciwgWydbY2xhc3MqPVwibGl2ZVwiIGldJywgJ1thcmlhLWxhYmVsKj1cIkxpdmVcIiBpXSddLCBCb29sZWFuKG9wdGlvbnMucGllcmNlU2hhZG93KSk7XG4gICAgaWYgKGxpdmVUZXh0RWwgJiYgL1xcYmxpdmVcXGIvaS50ZXN0KGdldFRleHRDb250ZW50KGxpdmVUZXh0RWwpKSkge1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIGZhbHNlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlSWRsZUFkU3RhdGUob3ZlcnJpZGVzPzogUGFydGlhbDxBZFN0YXRlPik6IEFkU3RhdGUge1xuICByZXR1cm4ge1xuICAgIGlzQWQ6IGZhbHNlLFxuICAgIGFkVHlwZTogQURfVFlQRVMuVU5LTk9XTixcbiAgICBza2lwcGFibGU6IGZhbHNlLFxuICAgIHNraXBBdmFpbGFibGU6IGZhbHNlLFxuICAgIHNraXBDb250cm9sOiBudWxsLFxuICAgIGNvdW50ZG93blNlY29uZHM6IG51bGwsXG4gICAgZHVyYXRpb25TZWNvbmRzOiBudWxsLFxuICAgIGFkUG9kSW5kZXg6IG51bGwsXG4gICAgYWRQb2RUb3RhbDogbnVsbCxcbiAgICBpc0xpdmVTdHJlYW06IGZhbHNlLFxuICAgIGFkTWFya2VySWQ6IG51bGwsXG4gICAgZGVsaXZlcnlNZWNoYW5pc206ICd1bmtub3duJyxcbiAgICBzdXBwb3J0ZWQ6IHRydWUsXG4gICAgdW5zdXBwb3J0ZWRSZWFzb246IG51bGwsXG4gICAgcmVhc29uOiBudWxsLFxuICAgIC4uLm92ZXJyaWRlc1xuICB9O1xufVxuXG5leHBvcnQgYWJzdHJhY3QgY2xhc3MgQmFzZVN0cmVhbWluZ0FkYXB0ZXIgaW1wbGVtZW50cyBTdHJlYW1pbmdQbGF0Zm9ybUFkYXB0ZXIge1xuICByZWFkb25seSBwbGF0Zm9ybUlkOiBQbGF0Zm9ybUlkO1xuICByZWFkb25seSBkaXNwbGF5TmFtZTogc3RyaW5nO1xuICByZWFkb25seSBjYXBhYmlsaXRpZXM6IFBsYXRmb3JtQ2FwYWJpbGl0aWVzO1xuICByZWFkb25seSBsaW1pdGF0aW9uczogcmVhZG9ubHkgc3RyaW5nW107XG5cbiAgcHJvdGVjdGVkIGxhc3RWaWRlbzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcm90ZWN0ZWQgbGFzdENvbnRhaW5lcjogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJvdGVjdGVkIHJlYWRvbmx5IGNvbnRhaW5lclNlbGVjdG9yczogcmVhZG9ubHkgc3RyaW5nW107XG4gIHByb3RlY3RlZCByZWFkb25seSBwaWVyY2VTaGFkb3dEb206IGJvb2xlYW47XG4gIHByb3RlY3RlZCByZWFkb25seSByZXNvbHZlT3V0ZXJTdGFnZTogYm9vbGVhbjtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBwbGF0Zm9ybUlkOiBQbGF0Zm9ybUlkLFxuICAgIGNvbnRhaW5lclNlbGVjdG9yczogcmVhZG9ubHkgc3RyaW5nW10gPSBbXSxcbiAgICBwaWVyY2VTaGFkb3dEb20gPSBmYWxzZSxcbiAgICByZXNvbHZlT3V0ZXJTdGFnZSA9IGZhbHNlXG4gICkge1xuICAgIGNvbnN0IGRlZiA9IFBMQVRGT1JNU1twbGF0Zm9ybUlkXSB8fCBQTEFURk9STVMuZ2VuZXJpYztcbiAgICB0aGlzLnBsYXRmb3JtSWQgPSBkZWYuaWQ7XG4gICAgdGhpcy5kaXNwbGF5TmFtZSA9IGRlZi5uYW1lO1xuICAgIHRoaXMuY2FwYWJpbGl0aWVzID0gZGVmLmNhcGFiaWxpdGllcztcbiAgICB0aGlzLmxpbWl0YXRpb25zID0gZGVmLmxpbWl0YXRpb25zO1xuICAgIHRoaXMuY29udGFpbmVyU2VsZWN0b3JzID0gY29udGFpbmVyU2VsZWN0b3JzO1xuICAgIHRoaXMucGllcmNlU2hhZG93RG9tID0gcGllcmNlU2hhZG93RG9tO1xuICAgIHRoaXMucmVzb2x2ZU91dGVyU3RhZ2UgPSByZXNvbHZlT3V0ZXJTdGFnZTtcbiAgfVxuXG4gIGlzU3VwcG9ydGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgaW5pdGlhbGl6ZSgpOiB2b2lkIHtcbiAgICAvLyBPcHRpb25hbCBvdmVycmlkZVxuICB9XG5cbiAgZGlzY292ZXJQbGF5ZXIoKTogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwge1xuICAgIGlmICh0eXBlb2YgZG9jdW1lbnQgPT09ICd1bmRlZmluZWQnKSByZXR1cm4gbnVsbDtcblxuICAgIGNvbnN0IGV4cGxpY2l0Q29udGFpbmVyID0gdGhpcy5jb250YWluZXJTZWxlY3RvcnMubGVuZ3RoID4gMFxuICAgICAgPyBxdWVyeUZpcnN0VmlzaWJsZShkb2N1bWVudCwgdGhpcy5jb250YWluZXJTZWxlY3RvcnMsIHRoaXMucGllcmNlU2hhZG93RG9tKVxuICAgICAgOiBudWxsO1xuXG4gICAgY29uc3QgdmlkZW8gPSBmaW5kUHJpbWFyeVZpZGVvKGV4cGxpY2l0Q29udGFpbmVyIHx8IGRvY3VtZW50LCB0aGlzLnBpZXJjZVNoYWRvd0RvbSk7XG4gICAgaWYgKCF2aWRlbyB8fCAhdmlkZW8uaXNDb25uZWN0ZWQpIHtcbiAgICAgIHRoaXMubGFzdFZpZGVvID0gbnVsbDtcbiAgICAgIHRoaXMubGFzdENvbnRhaW5lciA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5yZXNvbHZlT3V0ZXJTdGFnZSkge1xuICAgICAgY29uc3Qgc3RhZ2VDb250YWluZXIgPSBmaW5kUGxheWVyU3RhZ2VDb250YWluZXIodmlkZW8sIDE0KTtcbiAgICAgIGlmIChleHBsaWNpdENvbnRhaW5lciAmJiBleHBsaWNpdENvbnRhaW5lci5jb250YWlucyh2aWRlbykpIHtcbiAgICAgICAgdGhpcy5sYXN0Q29udGFpbmVyID1cbiAgICAgICAgICBzdGFnZUNvbnRhaW5lciAmJiBzdGFnZUNvbnRhaW5lci5jb250YWlucyhleHBsaWNpdENvbnRhaW5lcikgPyBzdGFnZUNvbnRhaW5lciA6IGV4cGxpY2l0Q29udGFpbmVyO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5sYXN0Q29udGFpbmVyID0gc3RhZ2VDb250YWluZXIgfHwgZXhwbGljaXRDb250YWluZXIgfHwgdmlkZW8ucGFyZW50RWxlbWVudDtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sYXN0Q29udGFpbmVyID0gKGV4cGxpY2l0Q29udGFpbmVyICYmIGV4cGxpY2l0Q29udGFpbmVyLnRhZ05hbWUgIT09ICdWSURFTycgPyBleHBsaWNpdENvbnRhaW5lciA6IG51bGwpIHx8IHZpZGVvLnBhcmVudEVsZW1lbnQ7XG4gICAgfVxuXG4gICAgdGhpcy5sYXN0VmlkZW8gPSB2aWRlbztcbiAgICByZXR1cm4gdmlkZW87XG4gIH1cblxuICBnZXRQbGF5ZXJDb250YWluZXIodmlkZW8/OiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCk6IEhUTUxFbGVtZW50IHwgbnVsbCB7XG4gICAgY29uc3QgdGFyZ2V0VmlkZW8gPSB2aWRlbyB8fCB0aGlzLmxhc3RWaWRlbztcbiAgICBpZiAodGhpcy5yZXNvbHZlT3V0ZXJTdGFnZSAmJiB0YXJnZXRWaWRlbyAmJiB0YXJnZXRWaWRlby5pc0Nvbm5lY3RlZCkge1xuICAgICAgaWYgKFxuICAgICAgICB0eXBlb2YgZG9jdW1lbnQgIT09ICd1bmRlZmluZWQnICYmXG4gICAgICAgIGRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50IGluc3RhbmNlb2YgSFRNTEVsZW1lbnQgJiZcbiAgICAgICAgZG9jdW1lbnQuZnVsbHNjcmVlbkVsZW1lbnQuY29udGFpbnModGFyZ2V0VmlkZW8pXG4gICAgICApIHtcbiAgICAgICAgdGhpcy5sYXN0Q29udGFpbmVyID0gZG9jdW1lbnQuZnVsbHNjcmVlbkVsZW1lbnQ7XG4gICAgICAgIHJldHVybiBkb2N1bWVudC5mdWxsc2NyZWVuRWxlbWVudDtcbiAgICAgIH1cblxuICAgICAgY29uc3QgZXhwbGljaXRDb250YWluZXIgPSB0aGlzLmNvbnRhaW5lclNlbGVjdG9ycy5sZW5ndGggPiAwICYmIHR5cGVvZiBkb2N1bWVudCAhPT0gJ3VuZGVmaW5lZCdcbiAgICAgICAgPyBxdWVyeUZpcnN0VmlzaWJsZShkb2N1bWVudCwgdGhpcy5jb250YWluZXJTZWxlY3RvcnMsIHRoaXMucGllcmNlU2hhZG93RG9tKVxuICAgICAgICA6IG51bGw7XG4gICAgICBjb25zdCBzdGFnZUNvbnRhaW5lciA9IGZpbmRQbGF5ZXJTdGFnZUNvbnRhaW5lcih0YXJnZXRWaWRlbywgMTQpO1xuICAgICAgbGV0IHJlc29sdmVkOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICAgICAgaWYgKGV4cGxpY2l0Q29udGFpbmVyICYmIGV4cGxpY2l0Q29udGFpbmVyLmNvbnRhaW5zKHRhcmdldFZpZGVvKSkge1xuICAgICAgICByZXNvbHZlZCA9IHN0YWdlQ29udGFpbmVyICYmIHN0YWdlQ29udGFpbmVyLmNvbnRhaW5zKGV4cGxpY2l0Q29udGFpbmVyKSA/IHN0YWdlQ29udGFpbmVyIDogZXhwbGljaXRDb250YWluZXI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXNvbHZlZCA9IHN0YWdlQ29udGFpbmVyIHx8IGV4cGxpY2l0Q29udGFpbmVyIHx8IHRhcmdldFZpZGVvLnBhcmVudEVsZW1lbnQ7XG4gICAgICB9XG4gICAgICB0aGlzLmxhc3RDb250YWluZXIgPSByZXNvbHZlZDtcbiAgICAgIHJldHVybiByZXNvbHZlZDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5sYXN0Q29udGFpbmVyICYmIHRoaXMubGFzdENvbnRhaW5lci5pc0Nvbm5lY3RlZCAmJiAoIXRhcmdldFZpZGVvIHx8IHRoaXMubGFzdENvbnRhaW5lci5jb250YWlucyh0YXJnZXRWaWRlbykgfHwgdGhpcy5waWVyY2VTaGFkb3dEb20pKSB7XG4gICAgICByZXR1cm4gdGhpcy5sYXN0Q29udGFpbmVyO1xuICAgIH1cbiAgICBpZiAodGhpcy5jb250YWluZXJTZWxlY3RvcnMubGVuZ3RoID4gMCAmJiB0eXBlb2YgZG9jdW1lbnQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICBjb25zdCBjb250YWluZXIgPSBxdWVyeUZpcnN0VmlzaWJsZShkb2N1bWVudCwgdGhpcy5jb250YWluZXJTZWxlY3RvcnMsIHRoaXMucGllcmNlU2hhZG93RG9tKTtcbiAgICAgIGlmIChjb250YWluZXIgJiYgY29udGFpbmVyLnRhZ05hbWUgIT09ICdWSURFTycpIHtcbiAgICAgICAgdGhpcy5sYXN0Q29udGFpbmVyID0gY29udGFpbmVyO1xuICAgICAgICByZXR1cm4gY29udGFpbmVyO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gdGFyZ2V0VmlkZW8/LnBhcmVudEVsZW1lbnQgfHwgbnVsbDtcbiAgfVxuXG4gIHByb3RlY3RlZCBnZXRFZmZlY3RpdmVTdGFnZUNvbnRhaW5lcihhY3RpdmVWaWRlbzogSFRNTE1lZGlhRWxlbWVudCwgcmF3Q29udGFpbmVyOiBIVE1MRWxlbWVudCk6IEhUTUxFbGVtZW50IHtcbiAgICByZXR1cm4gdHlwZW9mIGRvY3VtZW50ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgZG9jdW1lbnQuZnVsbHNjcmVlbkVsZW1lbnQgaW5zdGFuY2VvZiBIVE1MRWxlbWVudCAmJlxuICAgICAgZG9jdW1lbnQuZnVsbHNjcmVlbkVsZW1lbnQuY29udGFpbnMoYWN0aXZlVmlkZW8pXG4gICAgICA/IGRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50XG4gICAgICA6IHJhd0NvbnRhaW5lcjtcbiAgfVxuXG4gIGFic3RyYWN0IGRldGVjdEFkU3RhdGUodmlkZW8/OiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCwgY29udGFpbmVyPzogSFRNTEVsZW1lbnQgfCBudWxsKTogQWRTdGF0ZTtcblxuICBoYW5kbGVBZChhZFN0YXRlPzogQWRTdGF0ZSwgaW50ZW50PzogQWRIYW5kbGVJbnRlbnQpOiBBZEhhbmRsaW5nUmVzdWx0IHtcbiAgICBjb25zdCBzdGF0ZSA9IGFkU3RhdGUgfHwgdGhpcy5kZXRlY3RBZFN0YXRlKHRoaXMubGFzdFZpZGVvLCB0aGlzLmxhc3RDb250YWluZXIpO1xuICAgIGNvbnN0IHZpZGVvID0gdGhpcy5sYXN0VmlkZW87XG5cbiAgICBpZiAoIWludGVudCkge1xuICAgICAgaWYgKHN0YXRlLnNraXBBdmFpbGFibGUgJiYgc3RhdGUuc2tpcENvbnRyb2wgJiYgc2FmZUNsaWNrKHN0YXRlLnNraXBDb250cm9sKSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGhhbmRsZWQ6IHRydWUsXG4gICAgICAgICAgbWVjaGFuaXNtOiAnc2tpcC1jbGljaycsXG4gICAgICAgICAgYWN0aW9uVGFrZW46ICdDTElDS0lOR19TS0lQJyxcbiAgICAgICAgICBza2lwQ2xpY2tlZDogdHJ1ZSxcbiAgICAgICAgICBtdXRlZDogZmFsc2UsXG4gICAgICAgICAgYWNjZWxlcmF0ZWQ6IGZhbHNlXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICByZXR1cm4ge1xuICAgICAgICBoYW5kbGVkOiBmYWxzZSxcbiAgICAgICAgbWVjaGFuaXNtOiAnbm9uZScsXG4gICAgICAgIGFjdGlvblRha2VuOiAnVU5IQU5ETEVEJyxcbiAgICAgICAgc2tpcENsaWNrZWQ6IGZhbHNlLFxuICAgICAgICBtdXRlZDogZmFsc2UsXG4gICAgICAgIGFjY2VsZXJhdGVkOiBmYWxzZVxuICAgICAgfTtcbiAgICB9XG5cbiAgICBpZiAoaW50ZW50LmFjdGlvbiA9PT0gJ3NraXAnKSB7XG4gICAgICBjb25zdCBjbGlja2VkID0gQm9vbGVhbihzdGF0ZS5za2lwQ29udHJvbCAmJiBzYWZlQ2xpY2soc3RhdGUuc2tpcENvbnRyb2wsIDMwMCkpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaGFuZGxlZDogY2xpY2tlZCxcbiAgICAgICAgbWVjaGFuaXNtOiBjbGlja2VkID8gJ3NraXAtY2xpY2snIDogJ25vbmUnLFxuICAgICAgICBhY3Rpb25UYWtlbjogY2xpY2tlZCA/ICdDTElDS0lOR19TS0lQJyA6ICdVTkhBTkRMRUQnLFxuICAgICAgICBza2lwQ2xpY2tlZDogY2xpY2tlZCxcbiAgICAgICAgbXV0ZWQ6IGZhbHNlLFxuICAgICAgICBhY2NlbGVyYXRlZDogZmFsc2VcbiAgICAgIH07XG4gICAgfVxuXG4gICAgaWYgKGludGVudC5hY3Rpb24gPT09ICdzcGVlZHVwJykge1xuICAgICAgaWYgKCF0aGlzLmNhcGFiaWxpdGllcy5zdXBwb3J0c1NwZWVkVXAgfHwgc3RhdGUuaXNMaXZlU3RyZWFtIHx8ICF2aWRlbykge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGhhbmRsZWQ6IGZhbHNlLFxuICAgICAgICAgIG1lY2hhbmlzbTogJ25vbmUnLFxuICAgICAgICAgIGFjdGlvblRha2VuOiAnVU5TVVBQT1JURUQnLFxuICAgICAgICAgIHNraXBDbGlja2VkOiBmYWxzZSxcbiAgICAgICAgICBtdXRlZDogZmFsc2UsXG4gICAgICAgICAgYWNjZWxlcmF0ZWQ6IGZhbHNlLFxuICAgICAgICAgIHVuc3VwcG9ydGVkOiB0cnVlLFxuICAgICAgICAgIHJlYXNvbjogc3RhdGUuaXNMaXZlU3RyZWFtID8gJ0xpdmUgc3RyZWFtIGZvcmJpZHMgc3BlZWQtdXAnIDogJ1BsYXRmb3JtIERSTSBmb3JiaWRzIHNwZWVkLXVwJ1xuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgY29uc3QgcmF0ZSA9IGludGVudC5yYXRlID8/IDIuMDtcbiAgICAgIGNvbnN0IG9rID0gaW50ZW50LnBsYXllck1hbmFnZXIuYXBwbHlTcGVlZFVwKHZpZGVvLCByYXRlKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGhhbmRsZWQ6IG9rLFxuICAgICAgICBtZWNoYW5pc206IG9rID8gJ3NwZWVkLXVwJyA6ICdub25lJyxcbiAgICAgICAgYWN0aW9uVGFrZW46IG9rID8gJ0ZBU1RfRk9SV0FSREVEJyA6ICdVTkhBTkRMRUQnLFxuICAgICAgICBza2lwQ2xpY2tlZDogZmFsc2UsXG4gICAgICAgIG11dGVkOiBmYWxzZSxcbiAgICAgICAgYWNjZWxlcmF0ZWQ6IG9rLFxuICAgICAgICByYXRlQXBwbGllZDogb2sgPyB2aWRlby5wbGF5YmFja1JhdGUgOiB1bmRlZmluZWRcbiAgICAgIH07XG4gICAgfVxuXG4gICAgaWYgKGludGVudC5hY3Rpb24gPT09ICdtdXRlJykge1xuICAgICAgaWYgKCF2aWRlbykge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGhhbmRsZWQ6IGZhbHNlLFxuICAgICAgICAgIG1lY2hhbmlzbTogJ25vbmUnLFxuICAgICAgICAgIGFjdGlvblRha2VuOiAnVU5IQU5ETEVEJyxcbiAgICAgICAgICBza2lwQ2xpY2tlZDogZmFsc2UsXG4gICAgICAgICAgbXV0ZWQ6IGZhbHNlLFxuICAgICAgICAgIGFjY2VsZXJhdGVkOiBmYWxzZVxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgY29uc3Qgb2sgPSBpbnRlbnQucGxheWVyTWFuYWdlci5hcHBseU11dGUodmlkZW8pO1xuICAgICAgY29uc3QgaXNNdXRlZE5vdyA9IG9rIHx8IEJvb2xlYW4odmlkZW8ubXV0ZWQpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaGFuZGxlZDogaXNNdXRlZE5vdyxcbiAgICAgICAgbWVjaGFuaXNtOiBpc011dGVkTm93ID8gJ211dGUnIDogJ25vbmUnLFxuICAgICAgICBhY3Rpb25UYWtlbjogaXNNdXRlZE5vdyA/ICdNVVRFRCcgOiAnVU5IQU5ETEVEJyxcbiAgICAgICAgc2tpcENsaWNrZWQ6IGZhbHNlLFxuICAgICAgICBtdXRlZDogaXNNdXRlZE5vdyxcbiAgICAgICAgYWNjZWxlcmF0ZWQ6IGZhbHNlXG4gICAgICB9O1xuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICBoYW5kbGVkOiBmYWxzZSxcbiAgICAgIG1lY2hhbmlzbTogJ25vbmUnLFxuICAgICAgYWN0aW9uVGFrZW46ICdOT05FJyxcbiAgICAgIHNraXBDbGlja2VkOiBmYWxzZSxcbiAgICAgIG11dGVkOiBmYWxzZSxcbiAgICAgIGFjY2VsZXJhdGVkOiBmYWxzZVxuICAgIH07XG4gIH1cblxuICBoYW5kbGVBZEVuZCgpOiB2b2lkIHtcbiAgICAvLyBPcHRpb25hbCBvdmVycmlkZVxuICB9XG5cbiAgb25OYXZpZ2F0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RWaWRlbyA9IG51bGw7XG4gICAgdGhpcy5sYXN0Q29udGFpbmVyID0gbnVsbDtcbiAgfVxuXG4gIGdldE9ic2VydmVyQ29uZmlnKCk6IE11dGF0aW9uT2JzZXJ2ZXJJbml0IHtcbiAgICByZXR1cm4ge1xuICAgICAgY2hpbGRMaXN0OiB0cnVlLFxuICAgICAgc3VidHJlZTogdHJ1ZSxcbiAgICAgIGF0dHJpYnV0ZXM6IHRydWUsXG4gICAgICBhdHRyaWJ1dGVGaWx0ZXI6IFsnY2xhc3MnLCAnc3R5bGUnLCAnaGlkZGVuJywgJ2Rpc2FibGVkJywgJ2FyaWEtaGlkZGVuJywgJ2RhdGEtYWQtc3RhdGUnXVxuICAgIH07XG4gIH1cblxuICBjbGVhbnVwKCk6IHZvaWQge1xuICAgIHRoaXMubGFzdFZpZGVvID0gbnVsbDtcbiAgICB0aGlzLmxhc3RDb250YWluZXIgPSBudWxsO1xuICB9XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IERpc25leSsgUGxhdGZvcm0gQWRhcHRlclxuICogU3VwcG9ydHMgU2hhZG93LURPTSBwaWVyY2luZyBpbnNpZGUgZGlzbmV5LXdlYi1wbGF5ZXIgY3VzdG9tIGVsZW1lbnRzLCBkeW5hbWljIHN0YWdlICZcbiAqIGZ1bGxzY3JlZW4gcHJvbW90aW9uLCBTaGFkb3ctRE9NIFRyZWVXYWxrZXIgSFVEIHNjYW5uaW5nLCBUZXh0VHJhY2sgY3VlcywgYW5kIFNraXAgQWQgZmFsbGJhY2tzXG4gKiB3aGlsZSBwcmVzZXJ2aW5nIDEuMHggcGxheWJhY2tSYXRlIG9uIFdpZGV2aW5lIEVNRSBzdHJlYW1zLlxuICovXG5pbXBvcnQgeyBBRF9UWVBFUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuaW1wb3J0IHR5cGUgeyBBZFN0YXRlIH0gZnJvbSAnLi4vLi4vc2hhcmVkL3R5cGVzJztcbmltcG9ydCB7XG4gIGZpbmRCdXR0b25CeVRleHQsXG4gIGdldFRleHRDb250ZW50LFxuICBwYXJzZUNvdW50ZG93blNlY29uZHMsXG4gIHF1ZXJ5QWxsLFxuICBxdWVyeUZpcnN0VmlzaWJsZVxufSBmcm9tICcuLi8uLi91dGlscy9kb20nO1xuaW1wb3J0IHtcbiAgQmFzZVN0cmVhbWluZ0FkYXB0ZXIsXG4gIGNyZWF0ZUlkbGVBZFN0YXRlLFxuICBkZXRlY3RTdGFuZGFyZExpdmVTdHJlYW0sXG4gIGluc3BlY3RUZXh0VHJhY2tzRm9yQWRDdWUsXG4gIGlzU2FmZUFkU2tpcEJ1dHRvbixcbiAgcGFyc2VBZFBvZEluZm8sXG4gIHNjYW5PdXRlclN0YWdlSHVkLFxuICBzY2FuUGxheWVySHVkXG59IGZyb20gJy4uL2Jhc2UtYWRhcHRlcic7XG5cbmNvbnN0IFBMQVlFUl9DT05UQUlORVJTID0gW1xuICAnZGlzbmV5LXdlYi1wbGF5ZXInLFxuICAnI2h1ZHNvbi13cmFwcGVyJyxcbiAgJy5idG0tbWVkaWEtY2xpZW50LWVsZW1lbnQnLFxuICAnW2RhdGEtdGVzdGlkPVwid2ViLXBsYXllclwiXSdcbl07XG5cbmNvbnN0IEFEX0lORElDQVRPUl9TRUxFQ1RPUlMgPSBbXG4gICdbZGF0YS10ZXN0aWQ9XCJhZC1iYWRnZVwiXScsXG4gICdbZGF0YS10ZXN0aWQ9XCJhZC10aW1lclwiXScsXG4gICdbZGF0YS10ZXN0aWQ9XCJhZC1jb3VudGRvd25cIl0nLFxuICAnW2RhdGEtdGVzdGlkKj1cImFkLWluZm9cIiBpXScsXG4gICcuYWQtYmFkZ2UnLFxuICAnLmFkLWNvdW50ZG93bicsXG4gICcub3ZlcmxheV9fYWQtaW5mbycsXG4gICdbY2xhc3MqPVwiYWQtYmFkZ2VcIiBpXScsXG4gICdbY2xhc3MqPVwiYWQtY291bnRkb3duXCIgaV0nLFxuICAnW2FyaWEtbGFiZWwqPVwiQWR2ZXJ0aXNlbWVudFwiIGldJ1xuXTtcblxuY29uc3QgU0tJUF9CVVRUT05fU0VMRUNUT1JTID0gW1xuICAnW2RhdGEtdGVzdGlkPVwic2tpcC1hZC1idXR0b25cIl0nLFxuICAnW2RhdGEtdGVzdGlkPVwiYWQtc2tpcC1idXR0b25cIl0nLFxuICAnYnV0dG9uW2FyaWEtbGFiZWwqPVwiU2tpcCBBZFwiIGldJyxcbiAgJ2J1dHRvbltjbGFzcyo9XCJza2lwLWFkXCIgaV0nXG5dO1xuXG5jb25zdCBMSVZFX1NFTEVDVE9SUyA9IFsnW2RhdGEtdGVzdGlkPVwibGl2ZS1iYWRnZVwiXScsICcubGl2ZS1iYWRnZScsICdbYXJpYS1sYWJlbD1cIkxJVkVcIl0nXTtcblxuZXhwb3J0IGNsYXNzIERpc25leVBsdXNBZGFwdGVyIGV4dGVuZHMgQmFzZVN0cmVhbWluZ0FkYXB0ZXIge1xuICBjb25zdHJ1Y3RvcigpIHtcbiAgICAvLyBFbmFibGUgU2hhZG93IERPTSBwaWVyY2luZyArIG91dGVyIHN0YWdlIHByb21vdGlvbiBmb3IgZGlzbmV5LXdlYi1wbGF5ZXIgV2ViIENvbXBvbmVudHNcbiAgICBzdXBlcignZGlzbmV5cGx1cycsIFBMQVlFUl9DT05UQUlORVJTLCB0cnVlLCB0cnVlKTtcbiAgfVxuXG4gIG92ZXJyaWRlIGRldGVjdEFkU3RhdGUodmlkZW8/OiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCwgY29udGFpbmVyPzogSFRNTEVsZW1lbnQgfCBudWxsKTogQWRTdGF0ZSB7XG4gICAgY29uc3QgYWN0aXZlVmlkZW8gPSB2aWRlbyB8fCB0aGlzLmxhc3RWaWRlbztcbiAgICBjb25zdCByYXdDb250YWluZXIgPSBjb250YWluZXIgfHwgdGhpcy5sYXN0Q29udGFpbmVyO1xuXG4gICAgaWYgKCFhY3RpdmVWaWRlbyB8fCAhcmF3Q29udGFpbmVyIHx8ICFyYXdDb250YWluZXIuaXNDb25uZWN0ZWQpIHtcbiAgICAgIHJldHVybiBjcmVhdGVJZGxlQWRTdGF0ZSgpO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdGl2ZUNvbnRhaW5lciA9IHRoaXMuZ2V0RWZmZWN0aXZlU3RhZ2VDb250YWluZXIoYWN0aXZlVmlkZW8sIHJhd0NvbnRhaW5lcik7XG4gICAgY29uc3QgaXNMaXZlU3RyZWFtID0gZGV0ZWN0U3RhbmRhcmRMaXZlU3RyZWFtKGFjdGl2ZUNvbnRhaW5lciwgTElWRV9TRUxFQ1RPUlMsIGFjdGl2ZVZpZGVvLCB7XG4gICAgICBwaWVyY2VTaGFkb3c6IHRydWUsXG4gICAgICB2b2RSb3V0ZVJlZ2V4OiAvXFwvKHZpZGVvfG1vdmllc3xzZXJpZXN8ZXBpc29kZSlcXGIvaSxcbiAgICAgIGxpdmVSb3V0ZVJlZ2V4OiAvXFwvKGxpdmV8c3BvcnRzfGNoYW5uZWxzPylcXGIvaVxuICAgIH0pO1xuXG4gICAgY29uc3QgaW5kaWNhdG9yRWwgPSBxdWVyeUZpcnN0VmlzaWJsZShhY3RpdmVDb250YWluZXIsIEFEX0lORElDQVRPUl9TRUxFQ1RPUlMsIHRydWUpO1xuICAgIGNvbnN0IGluZGljYXRvclZpc2libGUgPSBCb29sZWFuKGluZGljYXRvckVsKTtcbiAgICBjb25zdCBpbmRpY2F0b3JUZXh0ID0gaW5kaWNhdG9yVmlzaWJsZSA/IGdldFRleHRDb250ZW50KGluZGljYXRvckVsKSA6ICcnO1xuICAgIGNvbnN0IGluZGljYXRvckhhc0RldGFpbHMgPVxuICAgICAgaW5kaWNhdG9yVmlzaWJsZSAmJiAocGFyc2VDb3VudGRvd25TZWNvbmRzKGluZGljYXRvclRleHQpICE9PSBudWxsIHx8IHBhcnNlQWRQb2RJbmZvKGluZGljYXRvclRleHQpLmFkUG9kSW5kZXggIT09IG51bGwpO1xuXG4gICAgY29uc3QgaHVkTWF0Y2ggPSAhaW5kaWNhdG9ySGFzRGV0YWlsc1xuICAgICAgPyBzY2FuUGxheWVySHVkKGFjdGl2ZUNvbnRhaW5lciwgeyBwaWVyY2VTaGFkb3c6IHRydWUsIHJlYXNvblByZWZpeDogJ2Rpc25leScgfSkgfHxcbiAgICAgICAgc2Nhbk91dGVyU3RhZ2VIdWQoYWN0aXZlQ29udGFpbmVyLCB7IHBpZXJjZVNoYWRvdzogdHJ1ZSwgcmVhc29uUHJlZml4OiAnZGlzbmV5JyB9KVxuICAgICAgOiBudWxsO1xuXG4gICAgY29uc3QgY3VlSW5mbyA9IGluc3BlY3RUZXh0VHJhY2tzRm9yQWRDdWUoYWN0aXZlVmlkZW8pO1xuICAgIGNvbnN0IGhhc0FkVWkgPSBpbmRpY2F0b3JWaXNpYmxlIHx8IEJvb2xlYW4oaHVkTWF0Y2g/Lm1hdGNoZWQpO1xuXG4gICAgbGV0IHNraXBCdG46IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IHF1ZXJ5QWxsKGFjdGl2ZUNvbnRhaW5lciwgU0tJUF9CVVRUT05fU0VMRUNUT1JTLCB0cnVlKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNhbmRpZGF0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChpc1NhZmVBZFNraXBCdXR0b24oY2FuZGlkYXRlc1tpXSwgaGFzQWRVaSkpIHtcbiAgICAgICAgc2tpcEJ0biA9IGNhbmRpZGF0ZXNbaV07XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoIXNraXBCdG4gJiYgaGFzQWRVaSkge1xuICAgICAgY29uc3QgZm91bmQgPSBmaW5kQnV0dG9uQnlUZXh0KFxuICAgICAgICBhY3RpdmVDb250YWluZXIsXG4gICAgICAgIFsvXnNraXBcXHMqYWRzPyQvaSwgL1xcYnNraXBcXHMrKD86dGhpc1xccyspP2FkXFxiL2ksIC9ec2tpcCQvaV0sXG4gICAgICAgIHVuZGVmaW5lZCxcbiAgICAgICAgdHJ1ZVxuICAgICAgKTtcbiAgICAgIGlmIChmb3VuZCAmJiBpc1NhZmVBZFNraXBCdXR0b24oZm91bmQsIHRydWUpKSB7XG4gICAgICAgIHNraXBCdG4gPSBmb3VuZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBpc0FkID0gaGFzQWRVaSB8fCBCb29sZWFuKHNraXBCdG4pIHx8IGN1ZUluZm8uaGFzQWRDdWU7XG4gICAgaWYgKCFpc0FkKSByZXR1cm4gY3JlYXRlSWRsZUFkU3RhdGUoeyBpc0xpdmVTdHJlYW0gfSk7XG5cbiAgICBjb25zdCBlZmZlY3RpdmVUZXh0ID0gaW5kaWNhdG9yVGV4dCB8fCBodWRNYXRjaD8udGV4dCB8fCAnJztcbiAgICBjb25zdCBjb3VudGRvd25TZWNvbmRzID0gaHVkTWF0Y2g/LmNvdW50ZG93blNlY29uZHMgPz8gcGFyc2VDb3VudGRvd25TZWNvbmRzKGVmZmVjdGl2ZVRleHQpO1xuICAgIGNvbnN0IHBhcnNlZFBvZCA9IHBhcnNlQWRQb2RJbmZvKGVmZmVjdGl2ZVRleHQpO1xuICAgIGNvbnN0IHBvZEluZGV4ID0gaHVkTWF0Y2g/LnBvZEluZGV4ID8/IHBhcnNlZFBvZC5hZFBvZEluZGV4O1xuICAgIGNvbnN0IHBvZFRvdGFsID0gaHVkTWF0Y2g/LnBvZFRvdGFsID8/IHBhcnNlZFBvZC5hZFBvZFRvdGFsO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGlzQWQ6IHRydWUsXG4gICAgICBhZFR5cGU6IGlzTGl2ZVN0cmVhbSA/IEFEX1RZUEVTLkxJVkVfQlJFQUsgOiAoc2tpcEJ0biA/IEFEX1RZUEVTLlNLSVBQQUJMRSA6IEFEX1RZUEVTLk5PTl9TS0lQUEFCTEUpLFxuICAgICAgc2tpcHBhYmxlOiBCb29sZWFuKHNraXBCdG4pLFxuICAgICAgc2tpcEF2YWlsYWJsZTogQm9vbGVhbihza2lwQnRuKSxcbiAgICAgIHNraXBDb250cm9sOiBza2lwQnRuLFxuICAgICAgY291bnRkb3duU2Vjb25kcyxcbiAgICAgIGR1cmF0aW9uU2Vjb25kczogbnVsbCxcbiAgICAgIGFkUG9kSW5kZXg6IHBvZEluZGV4LFxuICAgICAgYWRQb2RUb3RhbDogcG9kVG90YWwsXG4gICAgICBpc0xpdmVTdHJlYW0sXG4gICAgICBhZE1hcmtlcklkOiBwb2RJbmRleFxuICAgICAgICA/IGBkaXNuZXktcG9kLSR7cG9kSW5kZXh9LSR7cG9kVG90YWwgPz8gMH1gXG4gICAgICAgIDogY3VlSW5mby5oYXNBZEN1ZVxuICAgICAgICAgID8gY3VlSW5mby5jdWVUZXh0LnNsaWNlKDAsIDMyKVxuICAgICAgICAgIDogaHVkTWF0Y2g/Lm1hdGNoZWRcbiAgICAgICAgICAgID8gYGRpc25leS1odWQtJHtodWRNYXRjaC5yZWFzb259YFxuICAgICAgICAgICAgOiBudWxsLFxuICAgICAgZGVsaXZlcnlNZWNoYW5pc206IGN1ZUluZm8uaGFzQWRDdWUgJiYgIWhhc0FkVWkgJiYgIXNraXBCdG4gPyAndGV4dC10cmFjaycgOiAnc3NhaScsXG4gICAgICBzdXBwb3J0ZWQ6IEJvb2xlYW4oc2tpcEJ0bikgfHwgdGhpcy5jYXBhYmlsaXRpZXMuc3VwcG9ydHNNdXRlRmFsbGJhY2ssXG4gICAgICB1bnN1cHBvcnRlZFJlYXNvbjogIXNraXBCdG4gPyAnRGlzbmV5KyBhZCBicmVhayBoYXMgbm8gc2tpcCBidXR0b247IG11dGUgZmFsbGJhY2sgb25seScgOiBudWxsLFxuICAgICAgcmVhc29uOiBza2lwQnRuID8gJ2Rpc25leS1za2lwLWJ0bicgOiBodWRNYXRjaD8ubWF0Y2hlZCA/IGh1ZE1hdGNoLnJlYXNvbiA6IGN1ZUluZm8uaGFzQWRDdWUgPyAnZGlzbmV5LXRleHR0cmFjay1jdWUnIDogJ2Rpc25leS1hZC1iYWRnZSdcbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IEdlbmVyaWMgU3RyZWFtaW5nIFZpZGVvIEFkYXB0ZXIgKExvd2VzdC1Qcmlvcml0eSBGYWxsYmFjaylcbiAqIERldGVjdHMgc3RhbmRhcmQgSFRNTDUgYWQgU0RLcyAoR29vZ2xlIElNQSwgVmlkZW8uanMsIEpXIFBsYXllciwgVkFTVCBVSSwgU2hhZG93IERPTSAmIFNDVEUtMzUgY3VlcyksXG4gKiBzdXBwb3J0cyBzYWZlIG5vbi1EUk0gYWQgc3BlZWQtdXAgKHdpdGggYXV0b21hdGljIERSTSBzdGVwLWRvd24pLCBTa2lwIEFkIGNsaWNrcywgbGl2ZSBndWFyZHMsXG4gKiBhbmQgbXV0ZSBmYWxsYmFjayB3aXRob3V0IGludGVyZmVyaW5nIHdpdGggcmVndWxhciBIVE1MNSB2aWRlb3MuXG4gKi9cbmltcG9ydCB7IEFEX1RZUEVTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7IEFkU3RhdGUgfSBmcm9tICcuLi8uLi9zaGFyZWQvdHlwZXMnO1xuaW1wb3J0IHtcbiAgZmluZEJ1dHRvbkJ5VGV4dCxcbiAgZmluZFBsYXllclN0YWdlQ29udGFpbmVyLFxuICBmaW5kUHJpbWFyeVZpZGVvLFxuICBnZXRUZXh0Q29udGVudCxcbiAgcGFyc2VDb3VudGRvd25TZWNvbmRzLFxuICBxdWVyeUFsbCxcbiAgcXVlcnlGaXJzdFZpc2libGVcbn0gZnJvbSAnLi4vLi4vdXRpbHMvZG9tJztcbmltcG9ydCB7XG4gIEJhc2VTdHJlYW1pbmdBZGFwdGVyLFxuICBjcmVhdGVJZGxlQWRTdGF0ZSxcbiAgZGV0ZWN0U3RhbmRhcmRMaXZlU3RyZWFtLFxuICBpbnNwZWN0VGV4dFRyYWNrc0ZvckFkQ3VlLFxuICBpc1NhZmVBZFNraXBCdXR0b24sXG4gIHBhcnNlQWRQb2RJbmZvLFxuICBzY2FuT3V0ZXJTdGFnZUh1ZCxcbiAgc2NhblBsYXllckh1ZFxufSBmcm9tICcuLi9iYXNlLWFkYXB0ZXInO1xuXG5jb25zdCBGUkFNRVdPUktfQURfQ0xBU1NFUyA9IFtcbiAgJ3Zqcy1hZC1wbGF5aW5nJyxcbiAgJ3Zqcy1hZC1sb2FkaW5nJyxcbiAgJ2p3LWZsYWctYWRzJyxcbiAgJ2FkLXNob3dpbmcnLFxuICAnYWQtcGxheWluZycsXG4gICdpcy1hZC1wbGF5aW5nJ1xuXTtcblxuY29uc3QgQURfSU5ESUNBVE9SX1NFTEVDVE9SUyA9IFtcbiAgJy5pbWEtYWQtY29udGFpbmVyJyxcbiAgJy52aWRlb0FkVWknLFxuICAnLnZpZGVvQWRVaUF0dHJpYnV0aW9uJyxcbiAgJy52anMtYWQtcGxheWluZycsXG4gICcuanctZmxhZy1hZHMnLFxuICAnW2RhdGEtYWQtcGxheWluZz1cInRydWVcIl0nLFxuICAnW2RhdGEtYWQtc3RhdGU9XCJwbGF5aW5nXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZD1cImFkLWJhZGdlXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZD1cImFkLWNvdW50ZG93blwiXScsXG4gICdbZGF0YS10ZXN0aWQ9XCJhZC10aW1lclwiXScsXG4gICcuYWQtY291bnRkb3duJyxcbiAgJy5hZC10aW1lcicsXG4gICcuYWQtYmFkZ2UnLFxuICAnLmFkLWluZGljYXRvcicsXG4gICdbYXJpYS1sYWJlbCo9XCJBZHZlcnRpc2VtZW50XCIgaV0nXG5dO1xuXG5jb25zdCBTS0lQX0JVVFRPTl9TRUxFQ1RPUlMgPSBbXG4gICcudmlkZW9BZFVpU2tpcEJ1dHRvbicsXG4gICcuanctc2tpcCcsXG4gICcudmpzLXNraXAtYWQtYnV0dG9uJyxcbiAgJ1tkYXRhLXRlc3RpZD1cInNraXAtYWQtYnV0dG9uXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZD1cImFkLXNraXAtYnV0dG9uXCJdJyxcbiAgJ2J1dHRvblthcmlhLWxhYmVsKj1cIlNraXAgQWRcIiBpXScsXG4gICdidXR0b25bYXJpYS1sYWJlbCo9XCJTa2lwIEFkdmVydGlzZW1lbnRcIiBpXScsXG4gICdidXR0b25bY2xhc3MqPVwic2tpcC1hZFwiIGldJyxcbiAgJ2J1dHRvbltjbGFzcyo9XCJza2lwQWRcIiBpXSdcbl07XG5cbmNvbnN0IExJVkVfU0VMRUNUT1JTID0gWycudmpzLWxpdmUnLCAnLmxpdmUtYmFkZ2UnLCAnW2RhdGEtdGVzdGlkPVwibGl2ZS1iYWRnZVwiXScsICdbYXJpYS1sYWJlbD1cIkxJVkVcIl0nXTtcblxuZXhwb3J0IGNsYXNzIEdlbmVyaWNBZGFwdGVyIGV4dGVuZHMgQmFzZVN0cmVhbWluZ0FkYXB0ZXIge1xuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignZ2VuZXJpYycsIFtdLCB0cnVlLCBmYWxzZSk7XG4gIH1cblxuICBvdmVycmlkZSBkaXNjb3ZlclBsYXllcigpOiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCB7XG4gICAgaWYgKHR5cGVvZiBkb2N1bWVudCA9PT0gJ3VuZGVmaW5lZCcpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHZpZGVvID0gZmluZFByaW1hcnlWaWRlbyhkb2N1bWVudCwgdHJ1ZSk7XG4gICAgaWYgKCF2aWRlbyB8fCAhdmlkZW8uaXNDb25uZWN0ZWQpIHtcbiAgICAgIHRoaXMubGFzdFZpZGVvID0gbnVsbDtcbiAgICAgIHRoaXMubGFzdENvbnRhaW5lciA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICBsZXQgY29udGFpbmVyOiBIVE1MRWxlbWVudCB8IG51bGwgPSB2aWRlby5wYXJlbnRFbGVtZW50O1xuICAgIGxldCBkZXB0aCA9IDA7XG4gICAgd2hpbGUgKGNvbnRhaW5lciAmJiBjb250YWluZXIucGFyZW50RWxlbWVudCAmJiBjb250YWluZXIucGFyZW50RWxlbWVudCAhPT0gZG9jdW1lbnQuYm9keSAmJiBkZXB0aCA8IDQpIHtcbiAgICAgIGNvbnN0IGNscyA9IChjb250YWluZXIuY2xhc3NOYW1lIHx8ICcnKS50b1N0cmluZygpLnRvTG93ZXJDYXNlKCk7XG4gICAgICBpZiAoL3BsYXllcnx2aWRlb3xtZWRpYXxzdGFnZXx3cmFwcGVyfGltYXxzaGFrYS8udGVzdChjbHMpIHx8IChjb250YWluZXIuaWQgJiYgL3BsYXllcnx2aWRlby8udGVzdChjb250YWluZXIuaWQudG9Mb3dlckNhc2UoKSkpKSB7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY29udGFpbmVyID0gY29udGFpbmVyLnBhcmVudEVsZW1lbnQ7XG4gICAgICBkZXB0aCArPSAxO1xuICAgIH1cblxuICAgIGNvbnN0IHN0YWdlID0gZmluZFBsYXllclN0YWdlQ29udGFpbmVyKHZpZGVvLCA4KTtcbiAgICB0aGlzLmxhc3RWaWRlbyA9IHZpZGVvO1xuICAgIHRoaXMubGFzdENvbnRhaW5lciA9XG4gICAgICAoc3RhZ2UgJiYgY29udGFpbmVyICYmIHN0YWdlLmNvbnRhaW5zKGNvbnRhaW5lcikgPyBzdGFnZSA6IGNvbnRhaW5lcikgfHwgc3RhZ2UgfHwgdmlkZW8ucGFyZW50RWxlbWVudDtcbiAgICByZXR1cm4gdmlkZW87XG4gIH1cblxuICBvdmVycmlkZSBnZXRQbGF5ZXJDb250YWluZXIodmlkZW8/OiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCk6IEhUTUxFbGVtZW50IHwgbnVsbCB7XG4gICAgY29uc3QgdGFyZ2V0ID0gdmlkZW8gfHwgdGhpcy5sYXN0VmlkZW87XG4gICAgaWYgKFxuICAgICAgdGFyZ2V0ICYmXG4gICAgICB0YXJnZXQuaXNDb25uZWN0ZWQgJiZcbiAgICAgIHR5cGVvZiBkb2N1bWVudCAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICAgIGRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50IGluc3RhbmNlb2YgSFRNTEVsZW1lbnQgJiZcbiAgICAgIGRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50LmNvbnRhaW5zKHRhcmdldClcbiAgICApIHtcbiAgICAgIHRoaXMubGFzdENvbnRhaW5lciA9IGRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50O1xuICAgICAgcmV0dXJuIGRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50O1xuICAgIH1cbiAgICByZXR1cm4gc3VwZXIuZ2V0UGxheWVyQ29udGFpbmVyKHRhcmdldCk7XG4gIH1cblxuICBvdmVycmlkZSBkZXRlY3RBZFN0YXRlKHZpZGVvPzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwsIGNvbnRhaW5lcj86IEhUTUxFbGVtZW50IHwgbnVsbCk6IEFkU3RhdGUge1xuICAgIGNvbnN0IGFjdGl2ZVZpZGVvID0gdmlkZW8gfHwgdGhpcy5sYXN0VmlkZW87XG4gICAgY29uc3QgcmF3Q29udGFpbmVyID0gY29udGFpbmVyIHx8IHRoaXMubGFzdENvbnRhaW5lcjtcblxuICAgIGlmICghYWN0aXZlVmlkZW8gfHwgIXJhd0NvbnRhaW5lciB8fCAhcmF3Q29udGFpbmVyLmlzQ29ubmVjdGVkKSB7XG4gICAgICByZXR1cm4gY3JlYXRlSWRsZUFkU3RhdGUoKTtcbiAgICB9XG5cbiAgICBjb25zdCBhY3RpdmVDb250YWluZXIgPSB0aGlzLmdldEVmZmVjdGl2ZVN0YWdlQ29udGFpbmVyKGFjdGl2ZVZpZGVvLCByYXdDb250YWluZXIpO1xuICAgIGNvbnN0IGlzTGl2ZVN0cmVhbSA9IGRldGVjdFN0YW5kYXJkTGl2ZVN0cmVhbShhY3RpdmVDb250YWluZXIsIExJVkVfU0VMRUNUT1JTLCBhY3RpdmVWaWRlbywgeyBwaWVyY2VTaGFkb3c6IHRydWUgfSk7XG5cbiAgICBjb25zdCBoYXNGcmFtZXdvcmtDbGFzcyA9IEJvb2xlYW4oXG4gICAgICBhY3RpdmVDb250YWluZXIuY2xhc3NMaXN0ICYmIEZSQU1FV09SS19BRF9DTEFTU0VTLnNvbWUoKGMpID0+IGFjdGl2ZUNvbnRhaW5lci5jbGFzc0xpc3QuY29udGFpbnMoYykpXG4gICAgKTtcblxuICAgIGNvbnN0IGluZGljYXRvckVsID0gcXVlcnlGaXJzdFZpc2libGUoYWN0aXZlQ29udGFpbmVyLCBBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTLCB0cnVlKTtcbiAgICBjb25zdCBpbmRpY2F0b3JWaXNpYmxlID0gQm9vbGVhbihpbmRpY2F0b3JFbCk7XG4gICAgY29uc3QgaW5kaWNhdG9yVGV4dCA9IGluZGljYXRvclZpc2libGUgPyBnZXRUZXh0Q29udGVudChpbmRpY2F0b3JFbCkgOiAnJztcbiAgICBjb25zdCBpbmRpY2F0b3JIYXNEZXRhaWxzID1cbiAgICAgIGluZGljYXRvclZpc2libGUgJiYgKHBhcnNlQ291bnRkb3duU2Vjb25kcyhpbmRpY2F0b3JUZXh0KSAhPT0gbnVsbCB8fCBwYXJzZUFkUG9kSW5mbyhpbmRpY2F0b3JUZXh0KS5hZFBvZEluZGV4ICE9PSBudWxsKTtcblxuICAgIC8vIE9uIGdlbmVyaWMgd2Vic2l0ZXMsIHJlcXVpcmUgQ1RBK2Nsb2NrLCBwb2QrY2xvY2ssIG9yIFwiQWQgXHUwMEI3IFg6WFhcIiBcdTIwMTQgbmV2ZXIgbWF0Y2ggYSBiYXJlIFwiQWRcIiB0ZXh0IHdvcmQgYWxvbmVcbiAgICBjb25zdCBodWRNYXRjaCA9ICFpbmRpY2F0b3JIYXNEZXRhaWxzXG4gICAgICA/IHNjYW5QbGF5ZXJIdWQoYWN0aXZlQ29udGFpbmVyLCB7XG4gICAgICAgICAgcGllcmNlU2hhZG93OiB0cnVlLFxuICAgICAgICAgIGFsbG93U3RhbmRhbG9uZVBpbGw6IGZhbHNlLFxuICAgICAgICAgIHJlYXNvblByZWZpeDogJ2dlbmVyaWMnXG4gICAgICAgIH0pIHx8XG4gICAgICAgIHNjYW5PdXRlclN0YWdlSHVkKGFjdGl2ZUNvbnRhaW5lciwge1xuICAgICAgICAgIHBpZXJjZVNoYWRvdzogdHJ1ZSxcbiAgICAgICAgICBhbGxvd1N0YW5kYWxvbmVQaWxsOiBmYWxzZSxcbiAgICAgICAgICByZWFzb25QcmVmaXg6ICdnZW5lcmljJ1xuICAgICAgICB9KVxuICAgICAgOiBudWxsO1xuXG4gICAgY29uc3QgY3VlSW5mbyA9IGluc3BlY3RUZXh0VHJhY2tzRm9yQWRDdWUoYWN0aXZlVmlkZW8pO1xuICAgIGNvbnN0IGhhc0FkVWkgPSBoYXNGcmFtZXdvcmtDbGFzcyB8fCBpbmRpY2F0b3JWaXNpYmxlIHx8IEJvb2xlYW4oaHVkTWF0Y2g/Lm1hdGNoZWQpO1xuXG4gICAgbGV0IHNraXBCdG46IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IHF1ZXJ5QWxsKGFjdGl2ZUNvbnRhaW5lciwgU0tJUF9CVVRUT05fU0VMRUNUT1JTLCB0cnVlKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNhbmRpZGF0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChpc1NhZmVBZFNraXBCdXR0b24oY2FuZGlkYXRlc1tpXSwgaGFzQWRVaSkpIHtcbiAgICAgICAgc2tpcEJ0biA9IGNhbmRpZGF0ZXNbaV07XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghc2tpcEJ0biAmJiBoYXNBZFVpKSB7XG4gICAgICBjb25zdCBmb3VuZCA9IGZpbmRCdXR0b25CeVRleHQoXG4gICAgICAgIGFjdGl2ZUNvbnRhaW5lcixcbiAgICAgICAgWy9ec2tpcFxccyphZHM/JC9pLCAvXnNraXBcXHMqYWR2ZXJ0aXNlbWVudCQvaSwgL15za2lwXFxzKmNvbW1lcmNpYWwkL2ksIC9ec2tpcCQvaV0sXG4gICAgICAgIHVuZGVmaW5lZCxcbiAgICAgICAgdHJ1ZVxuICAgICAgKTtcbiAgICAgIGlmIChmb3VuZCAmJiBpc1NhZmVBZFNraXBCdXR0b24oZm91bmQsIHRydWUpKSB7XG4gICAgICAgIHNraXBCdG4gPSBmb3VuZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBpc0FkID0gaGFzQWRVaSB8fCBCb29sZWFuKHNraXBCdG4pIHx8IGN1ZUluZm8uaGFzQWRDdWU7XG4gICAgaWYgKCFpc0FkKSB7XG4gICAgICByZXR1cm4gY3JlYXRlSWRsZUFkU3RhdGUoeyBpc0xpdmVTdHJlYW0gfSk7XG4gICAgfVxuXG4gICAgY29uc3QgZWZmZWN0aXZlVGV4dCA9IGluZGljYXRvclRleHQgfHwgaHVkTWF0Y2g/LnRleHQgfHwgJyc7XG4gICAgY29uc3QgY291bnRkb3duU2Vjb25kcyA9IGh1ZE1hdGNoPy5jb3VudGRvd25TZWNvbmRzID8/IHBhcnNlQ291bnRkb3duU2Vjb25kcyhlZmZlY3RpdmVUZXh0KTtcbiAgICBjb25zdCBwYXJzZWRQb2QgPSBwYXJzZUFkUG9kSW5mbyhlZmZlY3RpdmVUZXh0KTtcbiAgICBjb25zdCBwb2RJbmRleCA9IGh1ZE1hdGNoPy5wb2RJbmRleCA/PyBwYXJzZWRQb2QuYWRQb2RJbmRleDtcbiAgICBjb25zdCBwb2RUb3RhbCA9IGh1ZE1hdGNoPy5wb2RUb3RhbCA/PyBwYXJzZWRQb2QuYWRQb2RUb3RhbDtcbiAgICBjb25zdCBza2lwcGFibGUgPSBCb29sZWFuKHNraXBCdG4pIHx8IC9cXGJza2lwXFxzKyg/OmFkXFxzKyk/aW5cXHMrXFxkKy9pLnRlc3QoZWZmZWN0aXZlVGV4dCk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgaXNBZDogdHJ1ZSxcbiAgICAgIGFkVHlwZTogaXNMaXZlU3RyZWFtID8gQURfVFlQRVMuTElWRV9CUkVBSyA6IChza2lwcGFibGUgPyBBRF9UWVBFUy5TS0lQUEFCTEUgOiBBRF9UWVBFUy5OT05fU0tJUFBBQkxFKSxcbiAgICAgIHNraXBwYWJsZSxcbiAgICAgIHNraXBBdmFpbGFibGU6IEJvb2xlYW4oc2tpcEJ0biksXG4gICAgICBza2lwQ29udHJvbDogc2tpcEJ0bixcbiAgICAgIGNvdW50ZG93blNlY29uZHMsXG4gICAgICBkdXJhdGlvblNlY29uZHM6IG51bGwsXG4gICAgICBhZFBvZEluZGV4OiBwb2RJbmRleCxcbiAgICAgIGFkUG9kVG90YWw6IHBvZFRvdGFsLFxuICAgICAgaXNMaXZlU3RyZWFtLFxuICAgICAgYWRNYXJrZXJJZDogcG9kSW5kZXhcbiAgICAgICAgPyBgZ2VuZXJpYy1wb2QtJHtwb2RJbmRleH0tJHtwb2RUb3RhbCA/PyAwfWBcbiAgICAgICAgOiBjdWVJbmZvLmhhc0FkQ3VlXG4gICAgICAgICAgPyBjdWVJbmZvLmN1ZVRleHQuc2xpY2UoMCwgMzIpXG4gICAgICAgICAgOiBodWRNYXRjaD8ubWF0Y2hlZFxuICAgICAgICAgICAgPyBgZ2VuZXJpYy1odWQtJHtodWRNYXRjaC5yZWFzb259YFxuICAgICAgICAgICAgOiBudWxsLFxuICAgICAgZGVsaXZlcnlNZWNoYW5pc206IGFjdGl2ZUNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcuaW1hLWFkLWNvbnRhaW5lciwgLnZpZGVvQWRVaVNraXBCdXR0b24nKVxuICAgICAgICA/ICdpbWEnXG4gICAgICAgIDogY3VlSW5mby5oYXNBZEN1ZSAmJiAhaGFzQWRVaSAmJiAhc2tpcEJ0blxuICAgICAgICAgID8gJ3RleHQtdHJhY2snXG4gICAgICAgICAgOiAnY2xpZW50LWRvbScsXG4gICAgICBzdXBwb3J0ZWQ6IEJvb2xlYW4oc2tpcEJ0bikgfHwgdGhpcy5jYXBhYmlsaXRpZXMuc3VwcG9ydHNNdXRlRmFsbGJhY2ssXG4gICAgICB1bnN1cHBvcnRlZFJlYXNvbjogaXNMaXZlU3RyZWFtID8gJ0xpdmUgc3RyZWFtIGJyZWFrOyBtdXRlIGZhbGxiYWNrIGFjdGl2ZSAoMS4weCBwcmVzZXJ2ZWQpJyA6IG51bGwsXG4gICAgICByZWFzb246IHNraXBCdG5cbiAgICAgICAgPyAnZ2VuZXJpYy1za2lwLWJ0bidcbiAgICAgICAgOiBoYXNGcmFtZXdvcmtDbGFzc1xuICAgICAgICAgID8gJ2dlbmVyaWMtZnJhbWV3b3JrLWNsYXNzJ1xuICAgICAgICAgIDogaHVkTWF0Y2g/Lm1hdGNoZWRcbiAgICAgICAgICAgID8gaHVkTWF0Y2gucmVhc29uXG4gICAgICAgICAgICA6IGN1ZUluZm8uaGFzQWRDdWVcbiAgICAgICAgICAgICAgPyAnZ2VuZXJpYy10ZXh0dHJhY2stY3VlJ1xuICAgICAgICAgICAgICA6ICdnZW5lcmljLWFkLW1hcmtlcidcbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IEh1bHUgUGxhdGZvcm0gQWRhcHRlclxuICogU3VwcG9ydHMgZHluYW1pYyBzdGFnZSAmIGZ1bGxzY3JlZW4gcHJvbW90aW9uLCBTaGFkb3ctRE9NL1RyZWVXYWxrZXIgc3BsaXQtSFVEIHNjYW5uaW5nLFxuICogZHVhbC12aWRlbyBWT0QgZGV0ZWN0aW9uLCBsaXZlIFRWIGd1YXJkICgxLjB4KSwgYW5kIHNhZmUgVk9EIHNwZWVkLXVwIHdpdGggRFJNIHN0ZXAtZG93bi5cbiAqL1xuaW1wb3J0IHsgQURfVFlQRVMgfSBmcm9tICcuLi8uLi9zaGFyZWQvY29uc3RhbnRzJztcbmltcG9ydCB0eXBlIHsgQWRTdGF0ZSB9IGZyb20gJy4uLy4uL3NoYXJlZC90eXBlcyc7XG5pbXBvcnQge1xuICBmaW5kQnV0dG9uQnlUZXh0LFxuICBnZXRUZXh0Q29udGVudCxcbiAgcGFyc2VDb3VudGRvd25TZWNvbmRzLFxuICBxdWVyeUFsbCxcbiAgcXVlcnlGaXJzdFZpc2libGVcbn0gZnJvbSAnLi4vLi4vdXRpbHMvZG9tJztcbmltcG9ydCB7XG4gIEJhc2VTdHJlYW1pbmdBZGFwdGVyLFxuICBjcmVhdGVJZGxlQWRTdGF0ZSxcbiAgZGV0ZWN0RHVhbFZpZGVvQWRTd2FwLFxuICBkZXRlY3RTdGFuZGFyZExpdmVTdHJlYW0sXG4gIGluc3BlY3RUZXh0VHJhY2tzRm9yQWRDdWUsXG4gIGlzU2FmZUFkU2tpcEJ1dHRvbixcbiAgcGFyc2VBZFBvZEluZm8sXG4gIHNjYW5PdXRlclN0YWdlSHVkLFxuICBzY2FuUGxheWVySHVkXG59IGZyb20gJy4uL2Jhc2UtYWRhcHRlcic7XG5cbmNvbnN0IFBMQVlFUl9DT05UQUlORVJTID0gW1xuICAnI2Rhc2gtcGxheWVyLWNvbnRhaW5lcicsXG4gICcuUGxheWVyQ29udGFpbmVyJyxcbiAgJ1tkYXRhLXRlc3RpZD1cInBsYXllci1jb250YWluZXJcIl0nLFxuICAnLkRhc2hQbGF5ZXInLFxuICAnW2NsYXNzKj1cIlBsYXllckNvbnRhaW5lclwiIGldJ1xuXTtcblxuY29uc3QgQURfSU5ESUNBVE9SX1NFTEVDVE9SUyA9IFtcbiAgJy5BZFVuaXRWaWV3JyxcbiAgJy5BZFVuaXRWaWV3X19jb3VudGRvd24nLFxuICAnLkFkVW5pdFZpZXdfX2FkLWJhZGdlJyxcbiAgJy5BZENob2ljZUJhZGdlJyxcbiAgJy5Db250cm9sc0NvbnRhaW5lci0tYWQnLFxuICAnW2RhdGEtdGVzdGlkPVwiYWQtY291bnRkb3duXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZD1cImFkLWJhZGdlXCJdJyxcbiAgJ1tkYXRhLWF1dG9tYXRpb25pZCo9XCJhZFwiIGldJyxcbiAgJ1tjbGFzcyo9XCJBZENvdW50ZG93blwiIGldJyxcbiAgJ1tjbGFzcyo9XCJBZFVuaXRcIiBpXScsXG4gICdbYXJpYS1sYWJlbCo9XCJBZHZlcnRpc2VtZW50XCIgaV0nXG5dO1xuXG5jb25zdCBTS0lQX0JVVFRPTl9TRUxFQ1RPUlMgPSBbXG4gICdbZGF0YS10ZXN0aWQ9XCJza2lwLWFkLWJ1dHRvblwiXScsXG4gICcuQWRVbml0Vmlld19fc2tpcC1idXR0b24nLFxuICAnYnV0dG9uW2NsYXNzKj1cIlNraXBBZFwiIGldJyxcbiAgJ2J1dHRvblthcmlhLWxhYmVsKj1cIlNraXAgQWRcIiBpXSdcbl07XG5cbmNvbnN0IExJVkVfU0VMRUNUT1JTID0gW1xuICAnW2RhdGEtdGVzdGlkPVwibGl2ZS1iYWRnZVwiXScsXG4gICcuTGl2ZUJhZGdlJyxcbiAgJy5Db250cm9sc0NvbnRhaW5lci0tbGl2ZScsXG4gICdbYXJpYS1sYWJlbD1cIkxJVkVcIl0nXG5dO1xuXG5leHBvcnQgY2xhc3MgSHVsdUFkYXB0ZXIgZXh0ZW5kcyBCYXNlU3RyZWFtaW5nQWRhcHRlciB7XG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdodWx1JywgUExBWUVSX0NPTlRBSU5FUlMsIHRydWUsIHRydWUpO1xuICB9XG5cbiAgb3ZlcnJpZGUgZGV0ZWN0QWRTdGF0ZSh2aWRlbz86IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsLCBjb250YWluZXI/OiBIVE1MRWxlbWVudCB8IG51bGwpOiBBZFN0YXRlIHtcbiAgICBjb25zdCBhY3RpdmVWaWRlbyA9IHZpZGVvIHx8IHRoaXMubGFzdFZpZGVvO1xuICAgIGNvbnN0IHJhd0NvbnRhaW5lciA9IGNvbnRhaW5lciB8fCB0aGlzLmxhc3RDb250YWluZXI7XG5cbiAgICBpZiAoIWFjdGl2ZVZpZGVvIHx8ICFyYXdDb250YWluZXIgfHwgIXJhd0NvbnRhaW5lci5pc0Nvbm5lY3RlZCkge1xuICAgICAgcmV0dXJuIGNyZWF0ZUlkbGVBZFN0YXRlKCk7XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZlQ29udGFpbmVyID0gdGhpcy5nZXRFZmZlY3RpdmVTdGFnZUNvbnRhaW5lcihhY3RpdmVWaWRlbywgcmF3Q29udGFpbmVyKTtcbiAgICBjb25zdCBpc0xpdmVTdHJlYW0gPSBkZXRlY3RTdGFuZGFyZExpdmVTdHJlYW0oYWN0aXZlQ29udGFpbmVyLCBMSVZFX1NFTEVDVE9SUywgYWN0aXZlVmlkZW8sIHtcbiAgICAgIHBpZXJjZVNoYWRvdzogdHJ1ZSxcbiAgICAgIHZvZFJvdXRlUmVnZXg6IC9cXC8od2F0Y2h8bW92aWV8c2VyaWVzfGVwaXNvZGUpXFxiL2ksXG4gICAgICBsaXZlUm91dGVSZWdleDogL1xcL2xpdmVcXGIvaVxuICAgIH0pO1xuXG4gICAgY29uc3QgaW5kaWNhdG9yRWwgPSBxdWVyeUZpcnN0VmlzaWJsZShhY3RpdmVDb250YWluZXIsIEFEX0lORElDQVRPUl9TRUxFQ1RPUlMsIHRydWUpO1xuICAgIGNvbnN0IGluZGljYXRvclZpc2libGUgPSBCb29sZWFuKGluZGljYXRvckVsKTtcbiAgICBjb25zdCBpbmRpY2F0b3JUZXh0ID0gaW5kaWNhdG9yVmlzaWJsZSA/IGdldFRleHRDb250ZW50KGluZGljYXRvckVsKSA6ICcnO1xuICAgIGNvbnN0IGluZGljYXRvckhhc0RldGFpbHMgPVxuICAgICAgaW5kaWNhdG9yVmlzaWJsZSAmJiAocGFyc2VDb3VudGRvd25TZWNvbmRzKGluZGljYXRvclRleHQpICE9PSBudWxsIHx8IHBhcnNlQWRQb2RJbmZvKGluZGljYXRvclRleHQpLmFkUG9kSW5kZXggIT09IG51bGwpO1xuXG4gICAgY29uc3QgaHVkTWF0Y2ggPSAhaW5kaWNhdG9ySGFzRGV0YWlsc1xuICAgICAgPyBzY2FuUGxheWVySHVkKGFjdGl2ZUNvbnRhaW5lciwge1xuICAgICAgICAgIHBpZXJjZVNoYWRvdzogdHJ1ZSxcbiAgICAgICAgICBleHRyYVBpbGxSZWdleDogL15hZFxccypjaG9pY2VzJC9pLFxuICAgICAgICAgIHJlYXNvblByZWZpeDogJ2h1bHUnXG4gICAgICAgIH0pIHx8XG4gICAgICAgIHNjYW5PdXRlclN0YWdlSHVkKGFjdGl2ZUNvbnRhaW5lciwge1xuICAgICAgICAgIHBpZXJjZVNoYWRvdzogdHJ1ZSxcbiAgICAgICAgICBleHRyYVBpbGxSZWdleDogL15hZFxccypjaG9pY2VzJC9pLFxuICAgICAgICAgIHJlYXNvblByZWZpeDogJ2h1bHUnXG4gICAgICAgIH0pXG4gICAgICA6IG51bGw7XG5cbiAgICBjb25zdCBjdWVJbmZvID0gaW5zcGVjdFRleHRUcmFja3NGb3JBZEN1ZShhY3RpdmVWaWRlbyk7XG4gICAgY29uc3QgZHVhbFZpZGVvQWQgPVxuICAgICAgIWluZGljYXRvclZpc2libGUgJiYgIWh1ZE1hdGNoPy5tYXRjaGVkID8gZGV0ZWN0RHVhbFZpZGVvQWRTd2FwKGFjdGl2ZVZpZGVvLCBpc0xpdmVTdHJlYW0sIDMwMCkgOiBmYWxzZTtcblxuICAgIGNvbnN0IGhhc0FkVWkgPSBpbmRpY2F0b3JWaXNpYmxlIHx8IEJvb2xlYW4oaHVkTWF0Y2g/Lm1hdGNoZWQpIHx8IGR1YWxWaWRlb0FkO1xuXG4gICAgbGV0IHNraXBCdG46IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IHF1ZXJ5QWxsKGFjdGl2ZUNvbnRhaW5lciwgU0tJUF9CVVRUT05fU0VMRUNUT1JTLCB0cnVlKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNhbmRpZGF0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChpc1NhZmVBZFNraXBCdXR0b24oY2FuZGlkYXRlc1tpXSwgaGFzQWRVaSkpIHtcbiAgICAgICAgc2tpcEJ0biA9IGNhbmRpZGF0ZXNbaV07XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoIXNraXBCdG4gJiYgaGFzQWRVaSkge1xuICAgICAgY29uc3QgZm91bmQgPSBmaW5kQnV0dG9uQnlUZXh0KFxuICAgICAgICBhY3RpdmVDb250YWluZXIsXG4gICAgICAgIFsvXnNraXBcXHMqYWRzPyQvaSwgL15za2lwXFxzKnByb21vJC9pLCAvXFxic2tpcFxccysoPzp0aGlzXFxzKyk/YWRcXGIvaSwgL15za2lwJC9pXSxcbiAgICAgICAgdW5kZWZpbmVkLFxuICAgICAgICB0cnVlXG4gICAgICApO1xuICAgICAgaWYgKGZvdW5kICYmIGlzU2FmZUFkU2tpcEJ1dHRvbihmb3VuZCwgdHJ1ZSkpIHtcbiAgICAgICAgc2tpcEJ0biA9IGZvdW5kO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGlzQWQgPSBoYXNBZFVpIHx8IEJvb2xlYW4oc2tpcEJ0bikgfHwgY3VlSW5mby5oYXNBZEN1ZTtcbiAgICBpZiAoIWlzQWQpIHJldHVybiBjcmVhdGVJZGxlQWRTdGF0ZSh7IGlzTGl2ZVN0cmVhbSB9KTtcblxuICAgIGNvbnN0IGVmZmVjdGl2ZVRleHQgPSBpbmRpY2F0b3JUZXh0IHx8IGh1ZE1hdGNoPy50ZXh0IHx8ICcnO1xuICAgIGNvbnN0IGNvdW50ZG93blNlY29uZHMgPSBodWRNYXRjaD8uY291bnRkb3duU2Vjb25kcyA/PyBwYXJzZUNvdW50ZG93blNlY29uZHMoZWZmZWN0aXZlVGV4dCk7XG4gICAgY29uc3QgcGFyc2VkUG9kID0gcGFyc2VBZFBvZEluZm8oZWZmZWN0aXZlVGV4dCk7XG4gICAgY29uc3QgcG9kSW5kZXggPSBodWRNYXRjaD8ucG9kSW5kZXggPz8gcGFyc2VkUG9kLmFkUG9kSW5kZXg7XG4gICAgY29uc3QgcG9kVG90YWwgPSBodWRNYXRjaD8ucG9kVG90YWwgPz8gcGFyc2VkUG9kLmFkUG9kVG90YWw7XG5cbiAgICByZXR1cm4ge1xuICAgICAgaXNBZDogdHJ1ZSxcbiAgICAgIGFkVHlwZTogaXNMaXZlU3RyZWFtID8gQURfVFlQRVMuTElWRV9CUkVBSyA6IChza2lwQnRuID8gQURfVFlQRVMuU0tJUFBBQkxFIDogQURfVFlQRVMuTk9OX1NLSVBQQUJMRSksXG4gICAgICBza2lwcGFibGU6IEJvb2xlYW4oc2tpcEJ0biksXG4gICAgICBza2lwQXZhaWxhYmxlOiBCb29sZWFuKHNraXBCdG4pLFxuICAgICAgc2tpcENvbnRyb2w6IHNraXBCdG4sXG4gICAgICBjb3VudGRvd25TZWNvbmRzLFxuICAgICAgZHVyYXRpb25TZWNvbmRzOiBudWxsLFxuICAgICAgYWRQb2RJbmRleDogcG9kSW5kZXgsXG4gICAgICBhZFBvZFRvdGFsOiBwb2RUb3RhbCxcbiAgICAgIGlzTGl2ZVN0cmVhbSxcbiAgICAgIGFkTWFya2VySWQ6IHBvZEluZGV4XG4gICAgICAgID8gYGh1bHUtcG9kLSR7cG9kSW5kZXh9LSR7cG9kVG90YWwgPz8gMH1gXG4gICAgICAgIDogY3VlSW5mby5oYXNBZEN1ZVxuICAgICAgICAgID8gY3VlSW5mby5jdWVUZXh0LnNsaWNlKDAsIDMyKVxuICAgICAgICAgIDogaHVkTWF0Y2g/Lm1hdGNoZWRcbiAgICAgICAgICAgID8gYGh1bHUtaHVkLSR7aHVkTWF0Y2gucmVhc29ufWBcbiAgICAgICAgICAgIDogbnVsbCxcbiAgICAgIGRlbGl2ZXJ5TWVjaGFuaXNtOiBjdWVJbmZvLmhhc0FkQ3VlICYmICFoYXNBZFVpICYmICFza2lwQnRuID8gJ3RleHQtdHJhY2snIDogJ3NzYWknLFxuICAgICAgc3VwcG9ydGVkOiBCb29sZWFuKHNraXBCdG4pIHx8IHRoaXMuY2FwYWJpbGl0aWVzLnN1cHBvcnRzTXV0ZUZhbGxiYWNrLFxuICAgICAgdW5zdXBwb3J0ZWRSZWFzb246XG4gICAgICAgICFza2lwQnRuXG4gICAgICAgICAgPyBpc0xpdmVTdHJlYW1cbiAgICAgICAgICAgID8gJ0h1bHUgbGl2ZSBicmVhayBoYXMgbm8gc2tpcCBidXR0b247IG11dGUgZmFsbGJhY2sgYWN0aXZlICgxLjB4IHByZXNlcnZlZCknXG4gICAgICAgICAgICA6ICdIdWx1IGNvbW1lcmNpYWwgcG9kIGhhcyBubyBza2lwIGNvbnRyb2w7IGFjY2VsZXJhdGluZyB3aGVuIHBlcm1pdHRlZCAmIG11dGluZydcbiAgICAgICAgICA6IG51bGwsXG4gICAgICByZWFzb246IHNraXBCdG4gPyAnaHVsdS1za2lwLWJ0bicgOiBodWRNYXRjaD8ubWF0Y2hlZCA/IGh1ZE1hdGNoLnJlYXNvbiA6IGN1ZUluZm8uaGFzQWRDdWUgPyAnaHVsdS10ZXh0dHJhY2stY3VlJyA6ICdodWx1LWFkLXVuaXQnXG4gICAgfTtcbiAgfVxufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBKaW9Ib3RzdGFyIERlZGljYXRlZCBQbGF0Zm9ybSBBZGFwdGVyIChQcmlvcml0eSBQbGF0Zm9ybSlcbiAqIEhhbmRsZXMgSG90c3RhciAvIEppb0hvdHN0YXIgLyBKaW9DaW5lbWEgVk9EIGFuZCBMaXZlIFNwb3J0cyBzdHJlYW1zLlxuICogLSBJbmhlcml0cyBkeW5hbWljIHN0YWdlL2Z1bGxzY3JlZW4gcmVzb2x1dGlvbiwgVHJlZVdhbGtlciBIVUQgc2Nhbm5pbmcgKHVwIHRvIDM2MHMpLFxuICogICBhbmQgZHVhbC12aWRlbyBWT0QgYWQtc3dhcCBkZXRlY3Rpb24gZnJvbSBCYXNlU3RyZWFtaW5nQWRhcHRlci5cbiAqIC0gQWNjdXJhdGVseSBkaXN0aW5ndWlzaGVzIFNTQUkgbGl2ZSBzcG9ydHMgbGltaXRhdGlvbnMgZnJvbSBWT0QgYWNjZWxlcmF0aW9uLlxuICovXG5pbXBvcnQgeyBBRF9UWVBFUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuaW1wb3J0IHR5cGUgeyBBZFN0YXRlLCBEZWxpdmVyeU1lY2hhbmlzbSB9IGZyb20gJy4uLy4uL3NoYXJlZC90eXBlcyc7XG5pbXBvcnQge1xuICBmaW5kQnV0dG9uQnlUZXh0LFxuICBnZXRUZXh0Q29udGVudCxcbiAgcGFyc2VDb3VudGRvd25TZWNvbmRzLFxuICBxdWVyeUFsbCxcbiAgcXVlcnlGaXJzdFZpc2libGVcbn0gZnJvbSAnLi4vLi4vdXRpbHMvZG9tJztcbmltcG9ydCB7XG4gIEJhc2VTdHJlYW1pbmdBZGFwdGVyLFxuICBjcmVhdGVJZGxlQWRTdGF0ZSxcbiAgZGV0ZWN0RHVhbFZpZGVvQWRTd2FwLFxuICBkZXRlY3RTdGFuZGFyZExpdmVTdHJlYW0sXG4gIGluc3BlY3RUZXh0VHJhY2tzRm9yQWRDdWUsXG4gIGlzU2FmZUFkU2tpcEJ1dHRvbixcbiAgcGFyc2VBZFBvZEluZm8sXG4gIHNjYW5PdXRlclN0YWdlSHVkLFxuICBzY2FuUGxheWVySHVkXG59IGZyb20gJy4uL2Jhc2UtYWRhcHRlcic7XG5cbmNvbnN0IFBMQVlFUl9DT05UQUlORVJTID0gW1xuICAnW2RhdGEtdGVzdGlkPVwicGxheWVyLWNvbnRhaW5lclwiXScsXG4gICcjdmlkZW8tcGxheWVyJyxcbiAgJy5wbGF5ZXItY29udGFpbmVyJyxcbiAgJ1tjbGFzcyo9XCJQbGF5ZXJDb250YWluZXJcIl0nLFxuICAnW2NsYXNzKj1cInBsYXllcldyYXBwZXJcIl0nXG5dO1xuXG5jb25zdCBBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTID0gW1xuICAnW2RhdGEtdGVzdGlkPVwiYWQtYmFkZ2VcIl0nLFxuICAnW2RhdGEtdGVzdGlkPVwiYWQtdGltZXJcIl0nLFxuICAnW2RhdGEtdGVzdGlkPVwiYWQtY291bnRkb3duXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZCo9XCJhZC1pbmZvXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZCo9XCJhZC1iYW5uZXJcIl0nLFxuICAnW2RhdGEtdGVzdGlkKj1cImFkLXBvZFwiXScsXG4gICcuYWQtYmFkZ2UnLFxuICAnLmFkLXRpbWVyJyxcbiAgJy5hZC1jb3VudGRvd24nLFxuICAnLmltYS1hZC1jb250YWluZXInLFxuICAnLnZqcy1hZC1wbGF5aW5nJyxcbiAgJ1tjbGFzcyo9XCJBZFRpbWVyXCJdJyxcbiAgJ1tjbGFzcyo9XCJBZEJhZGdlXCJdJyxcbiAgJ1tjbGFzcyo9XCJhZC1pbmRpY2F0b3JcIl0nLFxuICAnW2NsYXNzKj1cImFkT3ZlcmxheVwiXScsXG4gICdbYXJpYS1sYWJlbCo9XCJBZHZlcnRpc2VtZW50XCIgaV0nXG5dO1xuXG5jb25zdCBTS0lQX0JVVFRPTl9TRUxFQ1RPUlMgPSBbXG4gICdbZGF0YS10ZXN0aWQ9XCJza2lwLWFkLWJ1dHRvblwiXScsXG4gICdbZGF0YS10ZXN0aWQ9XCJhZC1za2lwLWJ1dHRvblwiXScsXG4gICcudmlkZW9BZFVpU2tpcEJ1dHRvbicsXG4gICdidXR0b25bY2xhc3MqPVwic2tpcC1hZFwiIGldJyxcbiAgJ2J1dHRvbltjbGFzcyo9XCJTa2lwQWRcIl0nLFxuICAnYnV0dG9uW2FyaWEtbGFiZWwqPVwiU2tpcCBBZFwiIGldJ1xuXTtcblxuY29uc3QgTElWRV9TRUxFQ1RPUlMgPSBbXG4gICdbZGF0YS10ZXN0aWQ9XCJsaXZlLWJhZGdlXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZD1cImxpdmUtaW5kaWNhdG9yXCJdJyxcbiAgJy5saXZlLWJhZGdlJyxcbiAgJy5saXZlLWluZGljYXRvcicsXG4gICdbY2xhc3MqPVwiTGl2ZUJhZGdlXCJdJyxcbiAgJ1thcmlhLWxhYmVsPVwiTElWRVwiXSdcbl07XG5cbmV4cG9ydCBjbGFzcyBKaW9Ib3RzdGFyQWRhcHRlciBleHRlbmRzIEJhc2VTdHJlYW1pbmdBZGFwdGVyIHtcbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ2ppb2hvdHN0YXInLCBQTEFZRVJfQ09OVEFJTkVSUywgdHJ1ZSwgdHJ1ZSk7XG4gIH1cblxuICBvdmVycmlkZSBkZXRlY3RBZFN0YXRlKHZpZGVvPzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwsIGNvbnRhaW5lcj86IEhUTUxFbGVtZW50IHwgbnVsbCk6IEFkU3RhdGUge1xuICAgIGNvbnN0IGFjdGl2ZVZpZGVvID0gdmlkZW8gfHwgdGhpcy5sYXN0VmlkZW87XG4gICAgY29uc3QgcmF3Q29udGFpbmVyID0gY29udGFpbmVyIHx8IHRoaXMubGFzdENvbnRhaW5lcjtcblxuICAgIGlmICghYWN0aXZlVmlkZW8gfHwgIXJhd0NvbnRhaW5lciB8fCAhcmF3Q29udGFpbmVyLmlzQ29ubmVjdGVkKSB7XG4gICAgICByZXR1cm4gY3JlYXRlSWRsZUFkU3RhdGUoKTtcbiAgICB9XG5cbiAgICBjb25zdCBhY3RpdmVDb250YWluZXIgPSB0aGlzLmdldEVmZmVjdGl2ZVN0YWdlQ29udGFpbmVyKGFjdGl2ZVZpZGVvLCByYXdDb250YWluZXIpO1xuICAgIGNvbnN0IGlzTGl2ZVN0cmVhbSA9IGRldGVjdFN0YW5kYXJkTGl2ZVN0cmVhbShhY3RpdmVDb250YWluZXIsIExJVkVfU0VMRUNUT1JTLCBhY3RpdmVWaWRlbywge1xuICAgICAgcGllcmNlU2hhZG93OiB0cnVlLFxuICAgICAgdm9kUm91dGVSZWdleDogL1xcLyhtb3ZpZXN8c2hvd3N8ZXBpc29kZXxzZXJpZXN8dHJhaWxlcilcXGIvaSxcbiAgICAgIGxpdmVSb3V0ZVJlZ2V4OiAvXFwvKGxpdmV8c3BvcnRzfGNyaWNrZXQpXFxiL2lcbiAgICB9KTtcblxuICAgIGNvbnN0IGluZGljYXRvckVsID0gcXVlcnlGaXJzdFZpc2libGUoYWN0aXZlQ29udGFpbmVyLCBBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTLCB0cnVlKTtcbiAgICBjb25zdCBpbmRpY2F0b3JWaXNpYmxlID0gQm9vbGVhbihpbmRpY2F0b3JFbCk7XG4gICAgY29uc3QgaW5kaWNhdG9yVGV4dCA9IGluZGljYXRvckVsID8gZ2V0VGV4dENvbnRlbnQoaW5kaWNhdG9yRWwpIDogJyc7XG5cbiAgICBjb25zdCBodWRPcHRzID0ge1xuICAgICAgcGllcmNlU2hhZG93OiB0cnVlLFxuICAgICAgYWxsb3dTdGFuZGFsb25lUGlsbDogdHJ1ZSxcbiAgICAgIGFsbG93U3RhbmRhbG9uZVBvZDogdHJ1ZSxcbiAgICAgIG1heFBpbGxXaWR0aDogMTEwLFxuICAgICAgcmVhc29uUHJlZml4OiAnamlvaG90c3RhcidcbiAgICB9O1xuICAgIGNvbnN0IGVmZmVjdGl2ZUh1ZCA9ICFpbmRpY2F0b3JWaXNpYmxlXG4gICAgICA/IHNjYW5QbGF5ZXJIdWQoYWN0aXZlQ29udGFpbmVyLCBodWRPcHRzKSB8fCBzY2FuT3V0ZXJTdGFnZUh1ZChhY3RpdmVDb250YWluZXIsIGh1ZE9wdHMpXG4gICAgICA6IG51bGw7XG5cbiAgICBjb25zdCBjdWVJbmZvID0gaW5zcGVjdFRleHRUcmFja3NGb3JBZEN1ZShhY3RpdmVWaWRlbyk7XG4gICAgY29uc3QgZHVhbFZpZGVvQWQgPVxuICAgICAgIWluZGljYXRvclZpc2libGUgJiYgIWVmZmVjdGl2ZUh1ZD8ubWF0Y2hlZCA/IGRldGVjdER1YWxWaWRlb0FkU3dhcChhY3RpdmVWaWRlbywgaXNMaXZlU3RyZWFtLCAzMDApIDogZmFsc2U7XG5cbiAgICBsZXQgc2tpcEJ0bjogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgICBjb25zdCBoYXNBZFVpID0gaW5kaWNhdG9yVmlzaWJsZSB8fCBCb29sZWFuKGVmZmVjdGl2ZUh1ZD8ubWF0Y2hlZCkgfHwgZHVhbFZpZGVvQWQ7XG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IHF1ZXJ5QWxsKGFjdGl2ZUNvbnRhaW5lciwgU0tJUF9CVVRUT05fU0VMRUNUT1JTLCB0cnVlKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNhbmRpZGF0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChpc1NhZmVBZFNraXBCdXR0b24oY2FuZGlkYXRlc1tpXSwgaGFzQWRVaSkpIHtcbiAgICAgICAgc2tpcEJ0biA9IGNhbmRpZGF0ZXNbaV07XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoIXNraXBCdG4gJiYgaGFzQWRVaSkge1xuICAgICAgY29uc3QgZm91bmQgPSBmaW5kQnV0dG9uQnlUZXh0KGFjdGl2ZUNvbnRhaW5lciwgWy9ec2tpcFxccyphZHM/JC9pLCAvXFxic2tpcFxccythZFxcYi9pXSwgdW5kZWZpbmVkLCB0cnVlKTtcbiAgICAgIGlmIChmb3VuZCAmJiBpc1NhZmVBZFNraXBCdXR0b24oZm91bmQsIHRydWUpKSB7XG4gICAgICAgIHNraXBCdG4gPSBmb3VuZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBpc0FkID0gaGFzQWRVaSB8fCBCb29sZWFuKHNraXBCdG4pIHx8IGN1ZUluZm8uaGFzQWRDdWU7XG4gICAgaWYgKCFpc0FkKSB7XG4gICAgICByZXR1cm4gY3JlYXRlSWRsZUFkU3RhdGUoeyBpc0xpdmVTdHJlYW0gfSk7XG4gICAgfVxuXG4gICAgY29uc3QgZWZmZWN0aXZlVGV4dCA9IGluZGljYXRvclRleHQgfHwgZWZmZWN0aXZlSHVkPy50ZXh0IHx8ICcnO1xuICAgIGNvbnN0IGNvdW50ZG93blNlY29uZHMgPSBlZmZlY3RpdmVIdWQ/LmNvdW50ZG93blNlY29uZHMgPz8gcGFyc2VDb3VudGRvd25TZWNvbmRzKGVmZmVjdGl2ZVRleHQpO1xuICAgIGNvbnN0IHBhcnNlZFBvZCA9IHBhcnNlQWRQb2RJbmZvKGVmZmVjdGl2ZVRleHQpO1xuICAgIGNvbnN0IHBvZEluZGV4ID0gZWZmZWN0aXZlSHVkPy5wb2RJbmRleCA/PyBwYXJzZWRQb2QuYWRQb2RJbmRleDtcbiAgICBjb25zdCBwb2RUb3RhbCA9IGVmZmVjdGl2ZUh1ZD8ucG9kVG90YWwgPz8gcGFyc2VkUG9kLmFkUG9kVG90YWw7XG4gICAgY29uc3Qgc2tpcHBhYmxlID0gQm9vbGVhbihza2lwQnRuKSB8fCAvXFxic2tpcFxccysoPzphZFxccyspP2luXFxzK1xcZCsvaS50ZXN0KGVmZmVjdGl2ZVRleHQpO1xuXG4gICAgbGV0IGRlbGl2ZXJ5TWVjaGFuaXNtOiBEZWxpdmVyeU1lY2hhbmlzbSA9ICdjbGllbnQtZG9tJztcbiAgICBpZiAoYWN0aXZlQ29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJy5pbWEtYWQtY29udGFpbmVyLCAudmlkZW9BZFVpU2tpcEJ1dHRvbicpKSB7XG4gICAgICBkZWxpdmVyeU1lY2hhbmlzbSA9ICdpbWEnO1xuICAgIH0gZWxzZSBpZiAoY3VlSW5mby5oYXNBZEN1ZSAmJiAhaGFzQWRVaSAmJiAhc2tpcEJ0bikge1xuICAgICAgZGVsaXZlcnlNZWNoYW5pc20gPSAndGV4dC10cmFjayc7XG4gICAgfSBlbHNlIGlmIChpc0xpdmVTdHJlYW0gfHwgKCFza2lwcGFibGUgJiYgIXNraXBCdG4pKSB7XG4gICAgICBkZWxpdmVyeU1lY2hhbmlzbSA9ICdzc2FpJztcbiAgICB9XG5cbiAgICBjb25zdCB1bnN1cHBvcnRlZFJlYXNvbiA9XG4gICAgICAhc2tpcHBhYmxlICYmICFza2lwQnRuICYmIGRlbGl2ZXJ5TWVjaGFuaXNtID09PSAnc3NhaSdcbiAgICAgICAgPyAoaXNMaXZlU3RyZWFtXG4gICAgICAgICAgICA/ICdKaW9Ib3RzdGFyIGxpdmUgU1NBSSBicmVhayBoYXMgbm8gc2tpcCBjb250cm9sOyBtdXRlIGZhbGxiYWNrIGFjdGl2ZSAoMS4weCBwcmVzZXJ2ZWQpJ1xuICAgICAgICAgICAgOiAnSmlvSG90c3RhciBWT0QgYnJlYWsgaGFzIG5vIHNraXAgY29udHJvbDsgYWNjZWxlcmF0aW5nICh1cCB0byAxNngpIGFuZCBtdXRpbmcnKVxuICAgICAgICA6IG51bGw7XG5cbiAgICByZXR1cm4ge1xuICAgICAgaXNBZDogdHJ1ZSxcbiAgICAgIGFkVHlwZTogaXNMaXZlU3RyZWFtXG4gICAgICAgID8gQURfVFlQRVMuTElWRV9CUkVBS1xuICAgICAgICA6IHNraXBwYWJsZVxuICAgICAgICAgID8gQURfVFlQRVMuU0tJUFBBQkxFXG4gICAgICAgICAgOiBkZWxpdmVyeU1lY2hhbmlzbSA9PT0gJ3NzYWknXG4gICAgICAgICAgICA/IEFEX1RZUEVTLlNTQUlcbiAgICAgICAgICAgIDogQURfVFlQRVMuTk9OX1NLSVBQQUJMRSxcbiAgICAgIHNraXBwYWJsZSxcbiAgICAgIHNraXBBdmFpbGFibGU6IEJvb2xlYW4oc2tpcEJ0biksXG4gICAgICBza2lwQ29udHJvbDogc2tpcEJ0bixcbiAgICAgIGNvdW50ZG93blNlY29uZHMsXG4gICAgICBkdXJhdGlvblNlY29uZHM6IG51bGwsXG4gICAgICBhZFBvZEluZGV4OiBwb2RJbmRleCxcbiAgICAgIGFkUG9kVG90YWw6IHBvZFRvdGFsLFxuICAgICAgaXNMaXZlU3RyZWFtLFxuICAgICAgYWRNYXJrZXJJZDogcG9kSW5kZXhcbiAgICAgICAgPyBgamlvaG90c3Rhci1wb2QtJHtwb2RJbmRleH0tJHtwb2RUb3RhbCA/PyAwfWBcbiAgICAgICAgOiBjdWVJbmZvLmhhc0FkQ3VlXG4gICAgICAgICAgPyBjdWVJbmZvLmN1ZVRleHQuc2xpY2UoMCwgMzIpXG4gICAgICAgICAgOiBlZmZlY3RpdmVIdWQ/Lm1hdGNoZWRcbiAgICAgICAgICAgID8gYGppb2hvdHN0YXItaHVkLSR7ZWZmZWN0aXZlSHVkLnJlYXNvbn1gXG4gICAgICAgICAgICA6IG51bGwsXG4gICAgICBkZWxpdmVyeU1lY2hhbmlzbSxcbiAgICAgIHN1cHBvcnRlZDogQm9vbGVhbihza2lwQnRuKSB8fCB0aGlzLmNhcGFiaWxpdGllcy5zdXBwb3J0c011dGVGYWxsYmFjayxcbiAgICAgIHVuc3VwcG9ydGVkUmVhc29uLFxuICAgICAgcmVhc29uOiBza2lwQnRuXG4gICAgICAgID8gJ2ppb2hvdHN0YXItc2tpcC1idG4nXG4gICAgICAgIDogZWZmZWN0aXZlSHVkPy5tYXRjaGVkXG4gICAgICAgICAgPyBlZmZlY3RpdmVIdWQucmVhc29uXG4gICAgICAgICAgOiBjdWVJbmZvLmhhc0FkQ3VlXG4gICAgICAgICAgICA/ICdqaW9ob3RzdGFyLXRleHR0cmFjay1jdWUnXG4gICAgICAgICAgICA6IGlzTGl2ZVN0cmVhbVxuICAgICAgICAgICAgICA/ICdqaW9ob3RzdGFyLWxpdmUtYWQnXG4gICAgICAgICAgICAgIDogJ2ppb2hvdHN0YXItYWQtbWFya2VyJ1xuICAgIH07XG4gIH1cbn1cbiIsICIvKipcbiAqIFN0cmVhbVNoaWVsZCBcdTIwMTQgTmV0ZmxpeCBQbGF0Zm9ybSBBZGFwdGVyXG4gKiBTdXBwb3J0cyBkeW5hbWljIHN0YWdlICYgZnVsbHNjcmVlbiBwcm9tb3Rpb24sIFRyZWVXYWxrZXIgSFVEIHNjYW5uaW5nIGZvciBzcGxpdCBhZCBiYWRnZXMsXG4gKiBUZXh0VHJhY2sgY3VlIGluc3BlY3Rpb24sIGFuZCBzYWZlIFNraXAgQWQgY2xpY2tzIChzdHJpY3RseSBleGNsdWRpbmcgU2tpcCBJbnRybyAvIFJlY2FwIC8gTmV4dCBFcGlzb2RlKSxcbiAqIHdoaWxlIHByZXNlcnZpbmcgMS4weCBwbGF5YmFja1JhdGUgb24gV2lkZXZpbmUgRU1FIHN0cmVhbXMuXG4gKi9cbmltcG9ydCB7IEFEX1RZUEVTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7IEFkU3RhdGUgfSBmcm9tICcuLi8uLi9zaGFyZWQvdHlwZXMnO1xuaW1wb3J0IHtcbiAgZmluZEJ1dHRvbkJ5VGV4dCxcbiAgZ2V0VGV4dENvbnRlbnQsXG4gIHBhcnNlQ291bnRkb3duU2Vjb25kcyxcbiAgcXVlcnlBbGwsXG4gIHF1ZXJ5Rmlyc3RWaXNpYmxlXG59IGZyb20gJy4uLy4uL3V0aWxzL2RvbSc7XG5pbXBvcnQge1xuICBCYXNlU3RyZWFtaW5nQWRhcHRlcixcbiAgY3JlYXRlSWRsZUFkU3RhdGUsXG4gIGluc3BlY3RUZXh0VHJhY2tzRm9yQWRDdWUsXG4gIGlzU2FmZUFkU2tpcEJ1dHRvbixcbiAgcGFyc2VBZFBvZEluZm8sXG4gIHNjYW5PdXRlclN0YWdlSHVkLFxuICBzY2FuUGxheWVySHVkXG59IGZyb20gJy4uL2Jhc2UtYWRhcHRlcic7XG5cbmNvbnN0IFBMQVlFUl9DT05UQUlORVJTID0gW1xuICAnLndhdGNoLXZpZGVvLS1wbGF5ZXItdmlldycsXG4gICcud2F0Y2gtdmlkZW8nLFxuICAnW2RhdGEtdWlhPVwidmlkZW8tY2FudmFzXCJdJyxcbiAgJy5ORlBsYXllcicsXG4gICdbZGF0YS11aWE9XCJwbGF5ZXJcIl0nXG5dO1xuXG5jb25zdCBBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTID0gW1xuICAnW2RhdGEtdWlhPVwiYWRzLWluZm8tY29udGFpbmVyXCJdJyxcbiAgJ1tkYXRhLXVpYT1cImFkLWJhZGdlXCJdJyxcbiAgJ1tkYXRhLXVpYT1cImFkLWNvdW50ZG93blwiXScsXG4gICdbZGF0YS11aWE9XCJhZHMtdGltZXJcIl0nLFxuICAnW2RhdGEtdWlhPVwiYWQtYnJlYWstaW5kaWNhdG9yXCJdJyxcbiAgJ1tkYXRhLXVpYSo9XCJhZHMtaW5mb1wiIGldJyxcbiAgJ1tkYXRhLXVpYSo9XCJhZC1jb3VudGRvd25cIiBpXScsXG4gICcud2F0Y2gtdmlkZW8tLWFkcy1wbGF5aW5nJyxcbiAgJy5hZHMtaW5mby10ZXh0JyxcbiAgJ1thcmlhLWxhYmVsKj1cIkFkdmVydGlzZW1lbnRcIiBpXSdcbl07XG5cbmNvbnN0IFNLSVBfQURfU0VMRUNUT1JTID0gW1xuICAnW2RhdGEtdWlhPVwiYWQtc2tpcC1idXR0b25cIl0nLFxuICAnW2RhdGEtdWlhPVwic2tpcC1hZC1idXR0b25cIl0nLFxuICAnYnV0dG9uW2FyaWEtbGFiZWwqPVwiU2tpcCBBZFwiIGldJ1xuXTtcblxuZXhwb3J0IGNsYXNzIE5ldGZsaXhBZGFwdGVyIGV4dGVuZHMgQmFzZVN0cmVhbWluZ0FkYXB0ZXIge1xuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignbmV0ZmxpeCcsIFBMQVlFUl9DT05UQUlORVJTLCBmYWxzZSwgdHJ1ZSk7XG4gIH1cblxuICBvdmVycmlkZSBkZXRlY3RBZFN0YXRlKHZpZGVvPzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwsIGNvbnRhaW5lcj86IEhUTUxFbGVtZW50IHwgbnVsbCk6IEFkU3RhdGUge1xuICAgIGNvbnN0IGFjdGl2ZVZpZGVvID0gdmlkZW8gfHwgdGhpcy5sYXN0VmlkZW87XG4gICAgY29uc3QgcmF3Q29udGFpbmVyID0gY29udGFpbmVyIHx8IHRoaXMubGFzdENvbnRhaW5lcjtcblxuICAgIGlmICghYWN0aXZlVmlkZW8gfHwgIXJhd0NvbnRhaW5lciB8fCAhcmF3Q29udGFpbmVyLmlzQ29ubmVjdGVkKSB7XG4gICAgICByZXR1cm4gY3JlYXRlSWRsZUFkU3RhdGUoKTtcbiAgICB9XG5cbiAgICBjb25zdCBhY3RpdmVDb250YWluZXIgPSB0aGlzLmdldEVmZmVjdGl2ZVN0YWdlQ29udGFpbmVyKGFjdGl2ZVZpZGVvLCByYXdDb250YWluZXIpO1xuICAgIGNvbnN0IGluZGljYXRvckVsID0gcXVlcnlGaXJzdFZpc2libGUoYWN0aXZlQ29udGFpbmVyLCBBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTKTtcbiAgICBjb25zdCBpbmRpY2F0b3JWaXNpYmxlID0gQm9vbGVhbihpbmRpY2F0b3JFbCk7XG4gICAgY29uc3QgaW5kaWNhdG9yVGV4dCA9IGluZGljYXRvclZpc2libGUgPyBnZXRUZXh0Q29udGVudChpbmRpY2F0b3JFbCkgOiAnJztcbiAgICBjb25zdCBpbmRpY2F0b3JIYXNEZXRhaWxzID1cbiAgICAgIGluZGljYXRvclZpc2libGUgJiYgKHBhcnNlQ291bnRkb3duU2Vjb25kcyhpbmRpY2F0b3JUZXh0KSAhPT0gbnVsbCB8fCBwYXJzZUFkUG9kSW5mbyhpbmRpY2F0b3JUZXh0KS5hZFBvZEluZGV4ICE9PSBudWxsKTtcblxuICAgIGNvbnN0IGh1ZE1hdGNoID0gIWluZGljYXRvckhhc0RldGFpbHNcbiAgICAgID8gc2NhblBsYXllckh1ZChhY3RpdmVDb250YWluZXIsIHsgcmVhc29uUHJlZml4OiAnbmV0ZmxpeCcgfSkgfHxcbiAgICAgICAgc2Nhbk91dGVyU3RhZ2VIdWQoYWN0aXZlQ29udGFpbmVyLCB7IHJlYXNvblByZWZpeDogJ25ldGZsaXgnIH0pXG4gICAgICA6IG51bGw7XG5cbiAgICBjb25zdCBjdWVJbmZvID0gaW5zcGVjdFRleHRUcmFja3NGb3JBZEN1ZShhY3RpdmVWaWRlbyk7XG4gICAgY29uc3QgaGFzQWRVaSA9IGluZGljYXRvclZpc2libGUgfHwgQm9vbGVhbihodWRNYXRjaD8ubWF0Y2hlZCk7XG5cbiAgICBsZXQgc2tpcEJ0bjogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgICBjb25zdCBjYW5kaWRhdGVzID0gcXVlcnlBbGwoYWN0aXZlQ29udGFpbmVyLCBTS0lQX0FEX1NFTEVDVE9SUyk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjYW5kaWRhdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoaXNTYWZlQWRTa2lwQnV0dG9uKGNhbmRpZGF0ZXNbaV0sIHRydWUpKSB7XG4gICAgICAgIHNraXBCdG4gPSBjYW5kaWRhdGVzW2ldO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKCFza2lwQnRuICYmIGhhc0FkVWkpIHtcbiAgICAgIGNvbnN0IGZvdW5kID0gZmluZEJ1dHRvbkJ5VGV4dChcbiAgICAgICAgYWN0aXZlQ29udGFpbmVyLFxuICAgICAgICBbL15za2lwXFxzKmFkcz8kL2ksIC9cXGJza2lwXFxzKyg/OnRoaXNcXHMrKT9hZFxcYi9pLCAvXnNraXAkL2ldLFxuICAgICAgICB1bmRlZmluZWQsXG4gICAgICAgIGZhbHNlXG4gICAgICApO1xuICAgICAgaWYgKGZvdW5kICYmIGlzU2FmZUFkU2tpcEJ1dHRvbihmb3VuZCwgdHJ1ZSkpIHtcbiAgICAgICAgc2tpcEJ0biA9IGZvdW5kO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGlzQWQgPSBoYXNBZFVpIHx8IEJvb2xlYW4oc2tpcEJ0bikgfHwgY3VlSW5mby5oYXNBZEN1ZTtcbiAgICBpZiAoIWlzQWQpIHtcbiAgICAgIHJldHVybiBjcmVhdGVJZGxlQWRTdGF0ZSgpO1xuICAgIH1cblxuICAgIGNvbnN0IGVmZmVjdGl2ZVRleHQgPSBpbmRpY2F0b3JUZXh0IHx8IGh1ZE1hdGNoPy50ZXh0IHx8ICcnO1xuICAgIGNvbnN0IGNvdW50ZG93blNlY29uZHMgPSBodWRNYXRjaD8uY291bnRkb3duU2Vjb25kcyA/PyBwYXJzZUNvdW50ZG93blNlY29uZHMoZWZmZWN0aXZlVGV4dCk7XG4gICAgY29uc3QgcGFyc2VkUG9kID0gcGFyc2VBZFBvZEluZm8oZWZmZWN0aXZlVGV4dCk7XG4gICAgY29uc3QgcG9kSW5kZXggPSBodWRNYXRjaD8ucG9kSW5kZXggPz8gcGFyc2VkUG9kLmFkUG9kSW5kZXg7XG4gICAgY29uc3QgcG9kVG90YWwgPSBodWRNYXRjaD8ucG9kVG90YWwgPz8gcGFyc2VkUG9kLmFkUG9kVG90YWw7XG5cbiAgICByZXR1cm4ge1xuICAgICAgaXNBZDogdHJ1ZSxcbiAgICAgIGFkVHlwZTogc2tpcEJ0biA/IEFEX1RZUEVTLlNLSVBQQUJMRSA6IEFEX1RZUEVTLk5PTl9TS0lQUEFCTEUsXG4gICAgICBza2lwcGFibGU6IEJvb2xlYW4oc2tpcEJ0biksXG4gICAgICBza2lwQXZhaWxhYmxlOiBCb29sZWFuKHNraXBCdG4pLFxuICAgICAgc2tpcENvbnRyb2w6IHNraXBCdG4sXG4gICAgICBjb3VudGRvd25TZWNvbmRzLFxuICAgICAgZHVyYXRpb25TZWNvbmRzOiBudWxsLFxuICAgICAgYWRQb2RJbmRleDogcG9kSW5kZXgsXG4gICAgICBhZFBvZFRvdGFsOiBwb2RUb3RhbCxcbiAgICAgIGlzTGl2ZVN0cmVhbTogZmFsc2UsXG4gICAgICBhZE1hcmtlcklkOiBwb2RJbmRleFxuICAgICAgICA/IGBuZXRmbGl4LXBvZC0ke3BvZEluZGV4fS0ke3BvZFRvdGFsID8/IDB9YFxuICAgICAgICA6IGN1ZUluZm8uaGFzQWRDdWVcbiAgICAgICAgICA/IGN1ZUluZm8uY3VlVGV4dC5zbGljZSgwLCAzMilcbiAgICAgICAgICA6IGh1ZE1hdGNoPy5tYXRjaGVkXG4gICAgICAgICAgICA/IGBuZXRmbGl4LWh1ZC0ke2h1ZE1hdGNoLnJlYXNvbn1gXG4gICAgICAgICAgICA6IG51bGwsXG4gICAgICBkZWxpdmVyeU1lY2hhbmlzbTogY3VlSW5mby5oYXNBZEN1ZSAmJiAhaGFzQWRVaSAmJiAhc2tpcEJ0biA/ICd0ZXh0LXRyYWNrJyA6ICdzc2FpJyxcbiAgICAgIHN1cHBvcnRlZDogQm9vbGVhbihza2lwQnRuKSB8fCB0aGlzLmNhcGFiaWxpdGllcy5zdXBwb3J0c011dGVGYWxsYmFjayxcbiAgICAgIHVuc3VwcG9ydGVkUmVhc29uOiAhc2tpcEJ0biA/ICdOZXRmbGl4IERSTSBhZCBicmVhayBoYXMgbm8gc2tpcCBidXR0b247IG11dGUgZmFsbGJhY2sgb25seScgOiBudWxsLFxuICAgICAgcmVhc29uOiBza2lwQnRuID8gJ25ldGZsaXgtc2tpcC1hZCcgOiBodWRNYXRjaD8ubWF0Y2hlZCA/IGh1ZE1hdGNoLnJlYXNvbiA6IGN1ZUluZm8uaGFzQWRDdWUgPyAnbmV0ZmxpeC10ZXh0dHJhY2stY3VlJyA6ICduZXRmbGl4LWFkLWJhZGdlJ1xuICAgIH07XG4gIH1cbn1cbiIsICIvKipcbiAqIFN0cmVhbVNoaWVsZCBcdTIwMTQgQW1hem9uIFByaW1lIFZpZGVvIFBsYXRmb3JtIEFkYXB0ZXJcbiAqIEhhbmRsZXMgcHJpbWV2aWRlby5jb20gJiBhbWF6b24uKiB2aWRlbyB3YXRjaCBwYWdlczpcbiAqIC0gSW5oZXJpdHMgZHluYW1pYyBwbGF5ZXIgc3RhZ2UgJiBmdWxsc2NyZWVuIHByb21vdGlvbiBmcm9tIEJhc2VTdHJlYW1pbmdBZGFwdGVyLlxuICogLSBEZXRlY3RzIG1vZGVybiBQcmltZSBhZCB0aW1lcnMsIFwiQWQgXHUwMEI3IDA6MjVcIiwgXCJBZCBicmVhayAyOjMwXCIsIFwiMSBvZiAyIFx1MDBCNyAwOjMwXCIsIFwiV2F0Y2ggQWQgRnJlZVwiLCBkdWFsLXZpZGVvIHN3YXBzLCBhbmQgU2tpcCBBZCBjb250cm9scy5cbiAqIC0gU3RyaWN0bHkgZXhjbHVkZXMgU2tpcCBJbnRybyAvIFNraXAgUmVjYXAgLyBOZXh0IFVwIGJ1dHRvbnMgc28gZXBpc29kZSBwbGF5YmFjayBpcyBuZXZlciBkaXNydXB0ZWQuXG4gKi9cbmltcG9ydCB7IEFEX1RZUEVTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7IEFkU3RhdGUgfSBmcm9tICcuLi8uLi9zaGFyZWQvdHlwZXMnO1xuaW1wb3J0IHtcbiAgZmluZEJ1dHRvbkJ5VGV4dCxcbiAgZ2V0VGV4dENvbnRlbnQsXG4gIHBhcnNlQ291bnRkb3duU2Vjb25kcyxcbiAgcXVlcnlBbGwsXG4gIHF1ZXJ5Rmlyc3RWaXNpYmxlXG59IGZyb20gJy4uLy4uL3V0aWxzL2RvbSc7XG5pbXBvcnQge1xuICBCYXNlU3RyZWFtaW5nQWRhcHRlcixcbiAgY3JlYXRlSWRsZUFkU3RhdGUsXG4gIGRldGVjdER1YWxWaWRlb0FkU3dhcCxcbiAgZGV0ZWN0U3RhbmRhcmRMaXZlU3RyZWFtLFxuICBpbnNwZWN0VGV4dFRyYWNrc0ZvckFkQ3VlLFxuICBpc1NhZmVBZFNraXBCdXR0b24sXG4gIHBhcnNlQWRQb2RJbmZvLFxuICBzY2FuT3V0ZXJTdGFnZUh1ZCxcbiAgc2NhblBsYXllckh1ZFxufSBmcm9tICcuLi9iYXNlLWFkYXB0ZXInO1xuXG5jb25zdCBQTEFZRVJfQ09OVEFJTkVSUyA9IFtcbiAgJy53ZWJQbGF5ZXJTREtDb250YWluZXInLFxuICAnI2R2LXdlYi1wbGF5ZXInLFxuICAnLmR2LXBsYXllci1mdWxsc2NyZWVuJyxcbiAgJ1tjbGFzcyo9XCJkdi13ZWItcGxheWVyXCJdJyxcbiAgJ1tjbGFzcyo9XCJhdHZ3ZWJwbGF5ZXJzZGtcIl0nLFxuICAnW2RhdGEtdGVzdGlkPVwid2ViLXBsYXllci1jb250YWluZXJcIl0nLFxuICAnLmF0dndlYnBsYXllcnNkay1vdmVybGF5cy1jb250YWluZXInXG5dO1xuXG5jb25zdCBBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTID0gW1xuICAnLmF0dndlYnBsYXllcnNkay1hZHRpbWVpbmRpY2F0b3ItdGV4dCcsXG4gICcuYXR2d2VicGxheWVyc2RrLWFkLXRpbWVyJyxcbiAgJy5hdHZ3ZWJwbGF5ZXJzZGstYWQtdGltZXItcmVtYWluaW5nLXRpbWUnLFxuICAnLmF0dndlYnBsYXllcnNkay10aW1lci10ZXh0JyxcbiAgJy5hdHZ3ZWJwbGF5ZXJzZGstYWRiYWRnZS10ZXh0JyxcbiAgJ1tkYXRhLXRlc3RpZD1cImFkLWJhZGdlXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZD1cImFkLXRpbWVyXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZCo9XCJhZC1jb3VudGRvd25cIl0nLFxuICAnW2NsYXNzKj1cImFkVGltZUluZGljYXRvclwiIGldJyxcbiAgJ1tjbGFzcyo9XCJhZC10aW1lLWluZGljYXRvclwiIGldJyxcbiAgJ1tjbGFzcyo9XCJhZEJhZGdlXCIgaV0nLFxuICAnW2NsYXNzKj1cImFkVGltZXJcIiBpXScsXG4gICdbY2xhc3MqPVwiYWQtdGltZXJcIiBpXScsXG4gICdbYXJpYS1sYWJlbCo9XCJBZHZlcnRpc2VtZW50XCIgaV0nXG5dO1xuXG5jb25zdCBTS0lQX0FEX1NFTEVDVE9SUyA9IFtcbiAgJy5hdHZ3ZWJwbGF5ZXJzZGstc2tpcGVsZW1lbnQtYnV0dG9uJyxcbiAgJ1tjbGFzcyo9XCJza2lwZWxlbWVudC1idXR0b25cIiBpXScsXG4gICcuYWRTa2lwQnV0dG9uLnNraXBwYWJsZScsXG4gICcuYWRTa2lwQnV0dG9uJyxcbiAgJ1tjbGFzcyo9XCJhZFNraXBCdXR0b25cIiBpXScsXG4gICdbY2xhc3MqPVwiYWRTa2lwXCIgaV0nLFxuICAnW2RhdGEtdGVzdGlkPVwic2tpcC1hZC1idXR0b25cIl0nLFxuICAnYnV0dG9uW2NsYXNzKj1cInNraXBBZFwiIGldJyxcbiAgJ2J1dHRvbltjbGFzcyo9XCJhZC1za2lwXCIgaV0nLFxuICAnYnV0dG9uW2FyaWEtbGFiZWwqPVwiU2tpcCBBZFwiIGldJ1xuXTtcblxuY29uc3QgTElWRV9TRUxFQ1RPUlMgPSBbXG4gICdbZGF0YS10ZXN0aWQ9XCJsaXZlLWJhZGdlXCJdJyxcbiAgJy5hdHZ3ZWJwbGF5ZXJzZGstbGl2ZS1iYWRnZScsXG4gICdbY2xhc3MqPVwibGl2ZUJhZGdlXCIgaV0nLFxuICAnW2FyaWEtbGFiZWw9XCJMSVZFXCJdJ1xuXTtcblxuY29uc3QgQURfVEVYVF9QQVRURVJOID0gL1xcYihhZHxhZHN8YWR2ZXJ0aXNlbWVudHxjb21tZXJjaWFsfHNwb25zb3JlZHxwcm9tb3xhZFxccytmcmVlfGdvXFxzK2FkW1xccy1dKmZyZWUpXFxiL2k7XG5jb25zdCBQUklNRV9QSUxMX1JFR0VYID0gL14oPzpnb1xccythZFtcXHMtXSpmcmVlfHdhdGNoXFxzK2FkW1xccy1dKmZyZWUpJC9pO1xuY29uc3QgUFJJTUVfQ1RBX1JFR0VYID0gL14oPzpnb1xccythZFtcXHMtXSpmcmVlfHdhdGNoXFxzK2FkW1xccy1dKmZyZWV8c3Vic2NyaWJlKSQvaTtcblxuZXhwb3J0IGNsYXNzIFByaW1lVmlkZW9BZGFwdGVyIGV4dGVuZHMgQmFzZVN0cmVhbWluZ0FkYXB0ZXIge1xuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcigncHJpbWV2aWRlbycsIFBMQVlFUl9DT05UQUlORVJTLCB0cnVlLCB0cnVlKTtcbiAgfVxuXG4gIG92ZXJyaWRlIGRldGVjdEFkU3RhdGUodmlkZW8/OiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCwgY29udGFpbmVyPzogSFRNTEVsZW1lbnQgfCBudWxsKTogQWRTdGF0ZSB7XG4gICAgY29uc3QgYWN0aXZlVmlkZW8gPSB2aWRlbyB8fCB0aGlzLmxhc3RWaWRlbztcbiAgICBjb25zdCByYXdDb250YWluZXIgPSBjb250YWluZXIgfHwgdGhpcy5sYXN0Q29udGFpbmVyO1xuXG4gICAgaWYgKCFhY3RpdmVWaWRlbyB8fCAhcmF3Q29udGFpbmVyIHx8ICFyYXdDb250YWluZXIuaXNDb25uZWN0ZWQpIHtcbiAgICAgIHJldHVybiBjcmVhdGVJZGxlQWRTdGF0ZSgpO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdGl2ZUNvbnRhaW5lciA9IHRoaXMuZ2V0RWZmZWN0aXZlU3RhZ2VDb250YWluZXIoYWN0aXZlVmlkZW8sIHJhd0NvbnRhaW5lcik7XG4gICAgY29uc3QgaXNMaXZlU3RyZWFtID0gZGV0ZWN0U3RhbmRhcmRMaXZlU3RyZWFtKGFjdGl2ZUNvbnRhaW5lciwgTElWRV9TRUxFQ1RPUlMsIGFjdGl2ZVZpZGVvLCB7XG4gICAgICBwaWVyY2VTaGFkb3c6IHRydWUsXG4gICAgICBsaXZlUm91dGVSZWdleDogL1xcL2xpdmVcXGIvaVxuICAgIH0pO1xuXG4gICAgY29uc3QgaW5kaWNhdG9yRWwgPSBxdWVyeUZpcnN0VmlzaWJsZShhY3RpdmVDb250YWluZXIsIEFEX0lORElDQVRPUl9TRUxFQ1RPUlMsIHRydWUpO1xuICAgIGNvbnN0IGluZGljYXRvclZpc2libGUgPSBCb29sZWFuKGluZGljYXRvckVsKTtcbiAgICBjb25zdCBpbmRpY2F0b3JUZXh0ID0gaW5kaWNhdG9yVmlzaWJsZSA/IGdldFRleHRDb250ZW50KGluZGljYXRvckVsKSA6ICcnO1xuICAgIGNvbnN0IGhhc0V4cGxpY2l0SW5kaWNhdG9yQWQgPVxuICAgICAgaW5kaWNhdG9yVmlzaWJsZSAmJiAoQURfVEVYVF9QQVRURVJOLnRlc3QoaW5kaWNhdG9yVGV4dCkgfHwgcGFyc2VDb3VudGRvd25TZWNvbmRzKGluZGljYXRvclRleHQpICE9PSBudWxsKTtcblxuICAgIGNvbnN0IGh1ZE9wdHMgPSB7XG4gICAgICBwaWVyY2VTaGFkb3c6IHRydWUsXG4gICAgICBleHRyYVBpbGxSZWdleDogUFJJTUVfUElMTF9SRUdFWCxcbiAgICAgIGV4dHJhQ3RhUmVnZXg6IFBSSU1FX0NUQV9SRUdFWCxcbiAgICAgIGFsbG93U3RhbmRhbG9uZVBpbGw6IHRydWUsXG4gICAgICByZWFzb25QcmVmaXg6ICdwcmltZSdcbiAgICB9O1xuICAgIGNvbnN0IGVmZmVjdGl2ZUh1ZCA9ICFoYXNFeHBsaWNpdEluZGljYXRvckFkXG4gICAgICA/IHNjYW5QbGF5ZXJIdWQoYWN0aXZlQ29udGFpbmVyLCBodWRPcHRzKSB8fCBzY2FuT3V0ZXJTdGFnZUh1ZChhY3RpdmVDb250YWluZXIsIGh1ZE9wdHMpXG4gICAgICA6IG51bGw7XG5cbiAgICBjb25zdCBjdWVJbmZvID0gaW5zcGVjdFRleHRUcmFja3NGb3JBZEN1ZShhY3RpdmVWaWRlbyk7XG4gICAgY29uc3QgZHVhbFZpZGVvQWQgPVxuICAgICAgIWhhc0V4cGxpY2l0SW5kaWNhdG9yQWQgJiYgIWVmZmVjdGl2ZUh1ZD8ubWF0Y2hlZCA/IGRldGVjdER1YWxWaWRlb0FkU3dhcChhY3RpdmVWaWRlbywgaXNMaXZlU3RyZWFtLCAzMDApIDogZmFsc2U7XG5cbiAgICBjb25zdCBoYXNBZFVpID0gaGFzRXhwbGljaXRJbmRpY2F0b3JBZCB8fCBCb29sZWFuKGVmZmVjdGl2ZUh1ZD8ubWF0Y2hlZCkgfHwgZHVhbFZpZGVvQWQ7XG5cbiAgICBsZXQgc2tpcEJ0bjogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgICBjb25zdCBjYW5kaWRhdGVzID0gcXVlcnlBbGwoYWN0aXZlQ29udGFpbmVyLCBTS0lQX0FEX1NFTEVDVE9SUywgdHJ1ZSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjYW5kaWRhdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoaXNTYWZlQWRTa2lwQnV0dG9uKGNhbmRpZGF0ZXNbaV0sIGhhc0FkVWkpKSB7XG4gICAgICAgIHNraXBCdG4gPSBjYW5kaWRhdGVzW2ldO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoIXNraXBCdG4gJiYgaGFzQWRVaSkge1xuICAgICAgY29uc3QgZm91bmQgPSBmaW5kQnV0dG9uQnlUZXh0KFxuICAgICAgICBhY3RpdmVDb250YWluZXIsXG4gICAgICAgIFsvXnNraXBcXHMqYWRzPyQvaSwgL15za2lwXFxzKnByb21vJC9pLCAvXFxic2tpcFxccysoPzp0aGlzXFxzKyk/YWRcXGIvaSwgL15za2lwJC9pXSxcbiAgICAgICAgdW5kZWZpbmVkLFxuICAgICAgICB0cnVlXG4gICAgICApO1xuICAgICAgaWYgKGZvdW5kICYmIGlzU2FmZUFkU2tpcEJ1dHRvbihmb3VuZCwgdHJ1ZSkpIHtcbiAgICAgICAgc2tpcEJ0biA9IGZvdW5kO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGlzQWQgPSBoYXNBZFVpIHx8IEJvb2xlYW4oc2tpcEJ0bikgfHwgY3VlSW5mby5oYXNBZEN1ZTtcbiAgICBpZiAoIWlzQWQpIHtcbiAgICAgIHJldHVybiBjcmVhdGVJZGxlQWRTdGF0ZSh7IGlzTGl2ZVN0cmVhbSB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBlZmZlY3RpdmVUZXh0ID0gaGFzRXhwbGljaXRJbmRpY2F0b3JBZCA/IGluZGljYXRvclRleHQgOiAoZWZmZWN0aXZlSHVkPy50ZXh0IHx8ICcnKTtcbiAgICBjb25zdCBjb3VudGRvd25TZWNvbmRzID0gZWZmZWN0aXZlSHVkPy5jb3VudGRvd25TZWNvbmRzID8/IHBhcnNlQ291bnRkb3duU2Vjb25kcyhlZmZlY3RpdmVUZXh0KTtcbiAgICBjb25zdCBwYXJzZWRQb2QgPSBwYXJzZUFkUG9kSW5mbyhlZmZlY3RpdmVUZXh0KTtcbiAgICBjb25zdCBwb2RJbmRleCA9IGVmZmVjdGl2ZUh1ZD8ucG9kSW5kZXggPz8gcGFyc2VkUG9kLmFkUG9kSW5kZXg7XG4gICAgY29uc3QgcG9kVG90YWwgPSBlZmZlY3RpdmVIdWQ/LnBvZFRvdGFsID8/IHBhcnNlZFBvZC5hZFBvZFRvdGFsO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGlzQWQ6IHRydWUsXG4gICAgICBhZFR5cGU6IGlzTGl2ZVN0cmVhbVxuICAgICAgICA/IEFEX1RZUEVTLkxJVkVfQlJFQUtcbiAgICAgICAgOiBza2lwQnRuXG4gICAgICAgICAgPyBBRF9UWVBFUy5TS0lQUEFCTEVcbiAgICAgICAgICA6IEFEX1RZUEVTLk5PTl9TS0lQUEFCTEUsXG4gICAgICBza2lwcGFibGU6IEJvb2xlYW4oc2tpcEJ0biksXG4gICAgICBza2lwQXZhaWxhYmxlOiBCb29sZWFuKHNraXBCdG4pLFxuICAgICAgc2tpcENvbnRyb2w6IHNraXBCdG4sXG4gICAgICBjb3VudGRvd25TZWNvbmRzLFxuICAgICAgZHVyYXRpb25TZWNvbmRzOiBudWxsLFxuICAgICAgYWRQb2RJbmRleDogcG9kSW5kZXgsXG4gICAgICBhZFBvZFRvdGFsOiBwb2RUb3RhbCxcbiAgICAgIGlzTGl2ZVN0cmVhbSxcbiAgICAgIGFkTWFya2VySWQ6IHBvZEluZGV4XG4gICAgICAgID8gYHByaW1lLXBvZC0ke3BvZEluZGV4fS0ke3BvZFRvdGFsID8/IDB9YFxuICAgICAgICA6IGVmZmVjdGl2ZUh1ZD8ubWF0Y2hlZFxuICAgICAgICAgID8gYHByaW1lLWh1ZC0ke2VmZmVjdGl2ZUh1ZC5yZWFzb259YFxuICAgICAgICAgIDogbnVsbCxcbiAgICAgIGRlbGl2ZXJ5TWVjaGFuaXNtOiBjdWVJbmZvLmhhc0FkQ3VlICYmICFoYXNBZFVpICYmICFza2lwQnRuID8gJ3RleHQtdHJhY2snIDogJ2NsaWVudC1kb20nLFxuICAgICAgc3VwcG9ydGVkOiBCb29sZWFuKHNraXBCdG4pIHx8IHRoaXMuY2FwYWJpbGl0aWVzLnN1cHBvcnRzTXV0ZUZhbGxiYWNrLFxuICAgICAgdW5zdXBwb3J0ZWRSZWFzb246ICFza2lwQnRuID8gJ1ByaW1lIFZpZGVvIGJyZWFrIGhhcyBubyBza2lwIGJ1dHRvbjsgYWNjZWxlcmF0aW5nIHdoZW4gYWxsb3dlZCAmIG11dGluZycgOiBudWxsLFxuICAgICAgcmVhc29uOiBza2lwQnRuID8gJ3ByaW1lLXNraXAtYWQnIDogKGVmZmVjdGl2ZUh1ZD8ubWF0Y2hlZCA/IGVmZmVjdGl2ZUh1ZC5yZWFzb24gOiAncHJpbWUtYWQtaW5kaWNhdG9yJylcbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFNvbnkgTElWIFBsYXRmb3JtIEFkYXB0ZXJcbiAqIFN1cHBvcnRzIGR5bmFtaWMgc3RhZ2UgJiBmdWxsc2NyZWVuIHByb21vdGlvbiwgU2hhZG93LURPTS9UcmVlV2Fsa2VyIHNwbGl0LUhVRCBzY2FubmluZyxcbiAqIElNQS9WQVNUIHNraXAgYnV0dG9ucywgZHVhbC12aWRlbyBWT0Qgc3dhcHMsIHJvdXRlLWF3YXJlIGxpdmUgc3BvcnRzIHByb3RlY3Rpb24gKDEuMHgpLFxuICogYW5kIHNhZmUgVk9EIGFkIHNwZWVkLXVwIHdpdGggRFJNIHN0ZXAtZG93biAmIGNvb2xkb3duIHJlY292ZXJ5LlxuICovXG5pbXBvcnQgeyBBRF9UWVBFUyB9IGZyb20gJy4uLy4uL3NoYXJlZC9jb25zdGFudHMnO1xuaW1wb3J0IHR5cGUgeyBBZFN0YXRlLCBEZWxpdmVyeU1lY2hhbmlzbSB9IGZyb20gJy4uLy4uL3NoYXJlZC90eXBlcyc7XG5pbXBvcnQge1xuICBmaW5kQnV0dG9uQnlUZXh0LFxuICBnZXRUZXh0Q29udGVudCxcbiAgcGFyc2VDb3VudGRvd25TZWNvbmRzLFxuICBxdWVyeUFsbCxcbiAgcXVlcnlGaXJzdFZpc2libGVcbn0gZnJvbSAnLi4vLi4vdXRpbHMvZG9tJztcbmltcG9ydCB7XG4gIEJhc2VTdHJlYW1pbmdBZGFwdGVyLFxuICBjcmVhdGVJZGxlQWRTdGF0ZSxcbiAgZGV0ZWN0RHVhbFZpZGVvQWRTd2FwLFxuICBkZXRlY3RTdGFuZGFyZExpdmVTdHJlYW0sXG4gIGluc3BlY3RUZXh0VHJhY2tzRm9yQWRDdWUsXG4gIGlzU2FmZUFkU2tpcEJ1dHRvbixcbiAgcGFyc2VBZFBvZEluZm8sXG4gIHNjYW5PdXRlclN0YWdlSHVkLFxuICBzY2FuUGxheWVySHVkXG59IGZyb20gJy4uL2Jhc2UtYWRhcHRlcic7XG5cbmNvbnN0IFBMQVlFUl9DT05UQUlORVJTID0gW1xuICAnLnZpZGVvLXBsYXllci1jb250YWluZXInLFxuICAnI3BsYXllci1jb250YWluZXInLFxuICAnLnNoYWthLXZpZGVvLWNvbnRhaW5lcicsXG4gICdbZGF0YS10ZXN0aWQ9XCJwbGF5ZXItY29udGFpbmVyXCJdJyxcbiAgJ1tjbGFzcyo9XCJQbGF5ZXJXcmFwcGVyXCIgaV0nXG5dO1xuXG5jb25zdCBBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTID0gW1xuICAnLmltYS1hZC1jb250YWluZXInLFxuICAnLnZqcy1hZC1wbGF5aW5nJyxcbiAgJy5hZC1jb3VudGRvd24nLFxuICAnLmFkLWJhZGdlJyxcbiAgJy5hZC10aW1lcicsXG4gICdbY2xhc3MqPVwiYWRUaW1lclwiIGldJyxcbiAgJ1tjbGFzcyo9XCJhZEJhZGdlXCIgaV0nLFxuICAnW2NsYXNzKj1cImFkLWluZm9cIiBpXScsXG4gICdbY2xhc3MqPVwiYWRPdmVybGF5XCIgaV0nLFxuICAnW2RhdGEtdGVzdGlkPVwiYWQtYmFkZ2VcIl0nLFxuICAnW2RhdGEtdGVzdGlkPVwiYWQtdGltZXJcIl0nLFxuICAnW2RhdGEtdGVzdGlkKj1cImFkLWNvdW50ZG93blwiIGldJyxcbiAgJ1thcmlhLWxhYmVsKj1cIkFkdmVydGlzZW1lbnRcIiBpXSdcbl07XG5cbmNvbnN0IFNLSVBfQlVUVE9OX1NFTEVDVE9SUyA9IFtcbiAgJy52aWRlb0FkVWlTa2lwQnV0dG9uJyxcbiAgJ1tkYXRhLXRlc3RpZD1cInNraXAtYWQtYnV0dG9uXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZD1cImFkLXNraXAtYnV0dG9uXCJdJyxcbiAgJ2J1dHRvbltjbGFzcyo9XCJza2lwQWRcIiBpXScsXG4gICdidXR0b25bY2xhc3MqPVwic2tpcC1hZFwiIGldJyxcbiAgJ2J1dHRvblthcmlhLWxhYmVsKj1cIlNraXAgQWRcIiBpXSdcbl07XG5cbmNvbnN0IExJVkVfU0VMRUNUT1JTID0gW1xuICAnLmxpdmUtYmFkZ2UnLFxuICAnW2NsYXNzKj1cImxpdmVUYWdcIiBpXScsXG4gICdbY2xhc3MqPVwiTGl2ZUJhZGdlXCIgaV0nLFxuICAnW2RhdGEtdGVzdGlkPVwibGl2ZS1iYWRnZVwiXScsXG4gICdbYXJpYS1sYWJlbD1cIkxJVkVcIl0nXG5dO1xuXG5leHBvcnQgY2xhc3MgU29ueUxpdkFkYXB0ZXIgZXh0ZW5kcyBCYXNlU3RyZWFtaW5nQWRhcHRlciB7XG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdzb255bGl2JywgUExBWUVSX0NPTlRBSU5FUlMsIHRydWUsIHRydWUpO1xuICB9XG5cbiAgb3ZlcnJpZGUgZGV0ZWN0QWRTdGF0ZSh2aWRlbz86IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsLCBjb250YWluZXI/OiBIVE1MRWxlbWVudCB8IG51bGwpOiBBZFN0YXRlIHtcbiAgICBjb25zdCBhY3RpdmVWaWRlbyA9IHZpZGVvIHx8IHRoaXMubGFzdFZpZGVvO1xuICAgIGNvbnN0IHJhd0NvbnRhaW5lciA9IGNvbnRhaW5lciB8fCB0aGlzLmxhc3RDb250YWluZXI7XG5cbiAgICBpZiAoIWFjdGl2ZVZpZGVvIHx8ICFyYXdDb250YWluZXIgfHwgIXJhd0NvbnRhaW5lci5pc0Nvbm5lY3RlZCkge1xuICAgICAgcmV0dXJuIGNyZWF0ZUlkbGVBZFN0YXRlKCk7XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZlQ29udGFpbmVyID0gdGhpcy5nZXRFZmZlY3RpdmVTdGFnZUNvbnRhaW5lcihhY3RpdmVWaWRlbywgcmF3Q29udGFpbmVyKTtcbiAgICBjb25zdCBpc0xpdmVTdHJlYW0gPSBkZXRlY3RTdGFuZGFyZExpdmVTdHJlYW0oYWN0aXZlQ29udGFpbmVyLCBMSVZFX1NFTEVDVE9SUywgYWN0aXZlVmlkZW8sIHtcbiAgICAgIHBpZXJjZVNoYWRvdzogdHJ1ZSxcbiAgICAgIHZvZFJvdXRlUmVnZXg6IC9cXC8obW92aWVzfHNob3dzfGVwaXNvZGV8c2VyaWVzfG9yaWdpbmFsc3x0cmFpbGVyKVxcYi9pLFxuICAgICAgbGl2ZVJvdXRlUmVnZXg6IC9cXC8obGl2ZXxzcG9ydHN8Y3JpY2tldHxtYXRjaHxjaGFubmVscz8pXFxiL2lcbiAgICB9KTtcblxuICAgIGNvbnN0IGluZGljYXRvckVsID0gcXVlcnlGaXJzdFZpc2libGUoYWN0aXZlQ29udGFpbmVyLCBBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTLCB0cnVlKTtcbiAgICBjb25zdCBpbmRpY2F0b3JWaXNpYmxlID0gQm9vbGVhbihpbmRpY2F0b3JFbCk7XG4gICAgY29uc3QgaW5kaWNhdG9yVGV4dCA9IGluZGljYXRvclZpc2libGUgPyBnZXRUZXh0Q29udGVudChpbmRpY2F0b3JFbCkgOiAnJztcbiAgICBjb25zdCBpbmRpY2F0b3JIYXNEZXRhaWxzID1cbiAgICAgIGluZGljYXRvclZpc2libGUgJiYgKHBhcnNlQ291bnRkb3duU2Vjb25kcyhpbmRpY2F0b3JUZXh0KSAhPT0gbnVsbCB8fCBwYXJzZUFkUG9kSW5mbyhpbmRpY2F0b3JUZXh0KS5hZFBvZEluZGV4ICE9PSBudWxsKTtcblxuICAgIGNvbnN0IGh1ZE1hdGNoID0gIWluZGljYXRvckhhc0RldGFpbHNcbiAgICAgID8gc2NhblBsYXllckh1ZChhY3RpdmVDb250YWluZXIsIHsgcGllcmNlU2hhZG93OiB0cnVlLCByZWFzb25QcmVmaXg6ICdzb255bGl2JyB9KSB8fFxuICAgICAgICBzY2FuT3V0ZXJTdGFnZUh1ZChhY3RpdmVDb250YWluZXIsIHsgcGllcmNlU2hhZG93OiB0cnVlLCByZWFzb25QcmVmaXg6ICdzb255bGl2JyB9KVxuICAgICAgOiBudWxsO1xuXG4gICAgY29uc3QgY3VlSW5mbyA9IGluc3BlY3RUZXh0VHJhY2tzRm9yQWRDdWUoYWN0aXZlVmlkZW8pO1xuICAgIGNvbnN0IGR1YWxWaWRlb0FkID1cbiAgICAgICFpbmRpY2F0b3JWaXNpYmxlICYmICFodWRNYXRjaD8ubWF0Y2hlZCA/IGRldGVjdER1YWxWaWRlb0FkU3dhcChhY3RpdmVWaWRlbywgaXNMaXZlU3RyZWFtLCAzMDApIDogZmFsc2U7XG5cbiAgICBjb25zdCBoYXNBZFVpID0gaW5kaWNhdG9yVmlzaWJsZSB8fCBCb29sZWFuKGh1ZE1hdGNoPy5tYXRjaGVkKSB8fCBkdWFsVmlkZW9BZDtcblxuICAgIGxldCBza2lwQnRuOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBxdWVyeUFsbChhY3RpdmVDb250YWluZXIsIFNLSVBfQlVUVE9OX1NFTEVDVE9SUywgdHJ1ZSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjYW5kaWRhdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoaXNTYWZlQWRTa2lwQnV0dG9uKGNhbmRpZGF0ZXNbaV0sIGhhc0FkVWkpKSB7XG4gICAgICAgIHNraXBCdG4gPSBjYW5kaWRhdGVzW2ldO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKCFza2lwQnRuICYmIGhhc0FkVWkpIHtcbiAgICAgIGNvbnN0IGZvdW5kID0gZmluZEJ1dHRvbkJ5VGV4dChcbiAgICAgICAgYWN0aXZlQ29udGFpbmVyLFxuICAgICAgICBbL15za2lwXFxzKmFkcz8kL2ksIC9ec2tpcFxccypwcm9tbyQvaSwgL1xcYnNraXBcXHMrKD86dGhpc1xccyspPyg/OmFkfGFkdmVydGlzZW1lbnQpXFxiL2ksIC9ec2tpcCQvaV0sXG4gICAgICAgIHVuZGVmaW5lZCxcbiAgICAgICAgdHJ1ZVxuICAgICAgKTtcbiAgICAgIGlmIChmb3VuZCAmJiBpc1NhZmVBZFNraXBCdXR0b24oZm91bmQsIHRydWUpKSB7XG4gICAgICAgIHNraXBCdG4gPSBmb3VuZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBpc0FkID0gaGFzQWRVaSB8fCBCb29sZWFuKHNraXBCdG4pIHx8IGN1ZUluZm8uaGFzQWRDdWU7XG4gICAgaWYgKCFpc0FkKSByZXR1cm4gY3JlYXRlSWRsZUFkU3RhdGUoeyBpc0xpdmVTdHJlYW0gfSk7XG5cbiAgICBjb25zdCBlZmZlY3RpdmVUZXh0ID0gaW5kaWNhdG9yVGV4dCB8fCBodWRNYXRjaD8udGV4dCB8fCAnJztcbiAgICBjb25zdCBjb3VudGRvd25TZWNvbmRzID0gaHVkTWF0Y2g/LmNvdW50ZG93blNlY29uZHMgPz8gcGFyc2VDb3VudGRvd25TZWNvbmRzKGVmZmVjdGl2ZVRleHQpO1xuICAgIGNvbnN0IHBhcnNlZFBvZCA9IHBhcnNlQWRQb2RJbmZvKGVmZmVjdGl2ZVRleHQpO1xuICAgIGNvbnN0IHBvZEluZGV4ID0gaHVkTWF0Y2g/LnBvZEluZGV4ID8/IHBhcnNlZFBvZC5hZFBvZEluZGV4O1xuICAgIGNvbnN0IHBvZFRvdGFsID0gaHVkTWF0Y2g/LnBvZFRvdGFsID8/IHBhcnNlZFBvZC5hZFBvZFRvdGFsO1xuICAgIGNvbnN0IHNraXBwYWJsZSA9IEJvb2xlYW4oc2tpcEJ0bikgfHwgL1xcYnNraXBcXHMrKD86YWRcXHMrKT9pblxccytcXGQrL2kudGVzdChlZmZlY3RpdmVUZXh0KTtcblxuICAgIGxldCBkZWxpdmVyeU1lY2hhbmlzbTogRGVsaXZlcnlNZWNoYW5pc20gPSAnY2xpZW50LWRvbSc7XG4gICAgaWYgKGFjdGl2ZUNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcuaW1hLWFkLWNvbnRhaW5lciwgLnZpZGVvQWRVaVNraXBCdXR0b24nKSkge1xuICAgICAgZGVsaXZlcnlNZWNoYW5pc20gPSAnaW1hJztcbiAgICB9IGVsc2UgaWYgKGN1ZUluZm8uaGFzQWRDdWUgJiYgIWhhc0FkVWkgJiYgIXNraXBCdG4pIHtcbiAgICAgIGRlbGl2ZXJ5TWVjaGFuaXNtID0gJ3RleHQtdHJhY2snO1xuICAgIH0gZWxzZSBpZiAoaXNMaXZlU3RyZWFtIHx8ICghc2tpcHBhYmxlICYmICFza2lwQnRuKSkge1xuICAgICAgZGVsaXZlcnlNZWNoYW5pc20gPSAnc3NhaSc7XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGlzQWQ6IHRydWUsXG4gICAgICBhZFR5cGU6IGlzTGl2ZVN0cmVhbSA/IEFEX1RZUEVTLkxJVkVfQlJFQUsgOiAoc2tpcHBhYmxlID8gQURfVFlQRVMuU0tJUFBBQkxFIDogQURfVFlQRVMuTk9OX1NLSVBQQUJMRSksXG4gICAgICBza2lwcGFibGUsXG4gICAgICBza2lwQXZhaWxhYmxlOiBCb29sZWFuKHNraXBCdG4pLFxuICAgICAgc2tpcENvbnRyb2w6IHNraXBCdG4sXG4gICAgICBjb3VudGRvd25TZWNvbmRzLFxuICAgICAgZHVyYXRpb25TZWNvbmRzOiBudWxsLFxuICAgICAgYWRQb2RJbmRleDogcG9kSW5kZXgsXG4gICAgICBhZFBvZFRvdGFsOiBwb2RUb3RhbCxcbiAgICAgIGlzTGl2ZVN0cmVhbSxcbiAgICAgIGFkTWFya2VySWQ6IHBvZEluZGV4XG4gICAgICAgID8gYHNvbnlsaXYtcG9kLSR7cG9kSW5kZXh9LSR7cG9kVG90YWwgPz8gMH1gXG4gICAgICAgIDogY3VlSW5mby5oYXNBZEN1ZVxuICAgICAgICAgID8gY3VlSW5mby5jdWVUZXh0LnNsaWNlKDAsIDMyKVxuICAgICAgICAgIDogaHVkTWF0Y2g/Lm1hdGNoZWRcbiAgICAgICAgICAgID8gYHNvbnlsaXYtaHVkLSR7aHVkTWF0Y2gucmVhc29ufWBcbiAgICAgICAgICAgIDogbnVsbCxcbiAgICAgIGRlbGl2ZXJ5TWVjaGFuaXNtLFxuICAgICAgc3VwcG9ydGVkOiBCb29sZWFuKHNraXBCdG4pIHx8IHRoaXMuY2FwYWJpbGl0aWVzLnN1cHBvcnRzTXV0ZUZhbGxiYWNrLFxuICAgICAgdW5zdXBwb3J0ZWRSZWFzb246XG4gICAgICAgICFza2lwcGFibGUgJiYgIXNraXBCdG5cbiAgICAgICAgICA/IGlzTGl2ZVN0cmVhbVxuICAgICAgICAgICAgPyAnU29ueSBMSVYgbGl2ZSBicmVhayBoYXMgbm8gc2tpcCBidXR0b247IG11dGUgZmFsbGJhY2sgYWN0aXZlICgxLjB4IHByZXNlcnZlZCknXG4gICAgICAgICAgICA6ICdTb255IExJViBWT0QgYnJlYWsgaGFzIG5vIHNraXAgYnV0dG9uOyBhY2NlbGVyYXRpbmcgd2hlbiBwZXJtaXR0ZWQgJiBtdXRpbmcnXG4gICAgICAgICAgOiBudWxsLFxuICAgICAgcmVhc29uOiBza2lwQnRuID8gJ3NvbnlsaXYtc2tpcC1idG4nIDogaHVkTWF0Y2g/Lm1hdGNoZWQgPyBodWRNYXRjaC5yZWFzb24gOiBjdWVJbmZvLmhhc0FkQ3VlID8gJ3NvbnlsaXYtdGV4dHRyYWNrLWN1ZScgOiAnc29ueWxpdi1hZC1tYXJrZXInXG4gICAgfTtcbiAgfVxufVxuIiwgIi8qKlxuICogU3RyZWFtU2hpZWxkIFx1MjAxNCBZb3VUdWJlIFBsYXRmb3JtIEFkYXB0ZXIgKFRvcCBQcmlvcml0eSlcbiAqIEhhbmRsZXMgV2F0Y2gsIFdhdGNoIEdyaWQsIFNob3J0cywgRW1iZWRkZWQsIFNlYXJjaC9Ib21lLT5XYXRjaCBTUEEgdHJhbnNpdGlvbnMsXG4gKiBwcmUtcm9sbC9taWQtcm9sbC9wb3N0LXJvbGwsIG1vZGVybiBza2lwIGJ1dHRvbnMsIGNvbnNlY3V0aXZlIHBvZHMsXG4gKiBhbmQgc3RyaWN0bHkgaWdub3JlcyBoaWRkZW4vaW5hY3RpdmUgcGxheWVycyBhbmQgaW5saW5lIGhvdmVyLXByZXZpZXcgcGxheWVycy5cbiAqL1xuaW1wb3J0IHsgQURfVFlQRVMgfSBmcm9tICcuLi8uLi9zaGFyZWQvY29uc3RhbnRzJztcbmltcG9ydCB0eXBlIHsgQWRTdGF0ZSwgQWRUeXBlIH0gZnJvbSAnLi4vLi4vc2hhcmVkL3R5cGVzJztcbmltcG9ydCB7XG4gIGZpbmRCdXR0b25CeVRleHQsXG4gIGZpbmRQcmltYXJ5VmlkZW8sXG4gIGdldFRleHRDb250ZW50LFxuICBpc0J1dHRvbkFjdGlvbmFibGUsXG4gIGlzRWxlbWVudFZpc2libGUsXG4gIHBhcnNlQ291bnRkb3duU2Vjb25kcyxcbiAgcXVlcnlBbGwsXG4gIHF1ZXJ5Rmlyc3RWaXNpYmxlLFxuICBzYWZlQ2xpY2tcbn0gZnJvbSAnLi4vLi4vdXRpbHMvZG9tJztcbmltcG9ydCB7IEJhc2VTdHJlYW1pbmdBZGFwdGVyLCBjcmVhdGVJZGxlQWRTdGF0ZSwgaXNTYWZlQWRTa2lwQnV0dG9uLCBwYXJzZUFkUG9kSW5mbyB9IGZyb20gJy4uL2Jhc2UtYWRhcHRlcic7XG5cbmNvbnN0IFdBVENIX1BMQVlFUl9TRUxFQ1RPUlMgPSBbXG4gICd5dGQtd2F0Y2gtZmxleHkgI21vdmllX3BsYXllcicsXG4gICd5dGQtd2F0Y2gtZ3JpZCAjbW92aWVfcGxheWVyJyxcbiAgJyNwbGF5ZXIgI21vdmllX3BsYXllcicsXG4gICcjbW92aWVfcGxheWVyJyxcbiAgJ3l0ZC1wbGF5ZXIgI21vdmllX3BsYXllcidcbl07XG5cbmNvbnN0IFNIT1JUU19QTEFZRVJfU0VMRUNUT1JTID0gW1xuICAneXRkLXJlZWwtdmlkZW8tcmVuZGVyZXJbaXMtYWN0aXZlXSAjc2hvcnRzLXBsYXllcicsXG4gICcjc2hvcnRzLXBsYXllcidcbl07XG5cbmNvbnN0IElOTElORV9QUkVWSUVXX0JMQUNLTElTVCA9IFtcbiAgJyNpbmxpbmUtcHJldmlldy1wbGF5ZXInLFxuICAneXRkLXZpZGVvLXByZXZpZXcnLFxuICAnLnl0cC1pbmxpbmUtcHJldmlldy11aSdcbl07XG5cbmNvbnN0IFNLSVBfQlVUVE9OX1NFTEVDVE9SUyA9IFtcbiAgJy55dHAtc2tpcC1hZC1idXR0b24nLFxuICAnYnV0dG9uW2NsYXNzKj1cInl0cC1za2lwLWFkXCIgaV0nLFxuICAnLnl0cC1hZC1za2lwLWJ1dHRvbi1tb2Rlcm4nLFxuICAnLnl0cC1hZC1za2lwLWJ1dHRvbicsXG4gICdbY2xhc3MqPVwieXRwLWFkLXNraXAtYnV0dG9uXCJdJyxcbiAgJy55dHAtc2tpcC1hZCBidXR0b24nLFxuICAnLnl0cC1hZC1za2lwLWJ1dHRvbi1jb250YWluZXIgYnV0dG9uJyxcbiAgJy55dHAtYWQtc2tpcC1idXR0b24tc2xvdCBidXR0b24nLFxuICAnLnl0cC1hZC1za2lwLWJ1dHRvbi1zbG90IFtyb2xlPVwiYnV0dG9uXCJdJyxcbiAgJ2J1dHRvbi55dHAtYWQtc2tpcC1idXR0b24tbW9kZXJuJyxcbiAgJ2J1dHRvblthcmlhLWxhYmVsPVwiU2tpcFwiXScsXG4gICdidXR0b25bYXJpYS1sYWJlbCo9XCJTa2lwIGFkXCIgaV0nLFxuICAnW2lkXj1cInNraXAtYnV0dG9uOlwiXSBidXR0b24nLFxuICAnW2lkXj1cInNraXAtYnV0dG9uOlwiXScsXG4gICcueXRwLWFkLXBsYXllci1vdmVybGF5LWxheW91dCBidXR0b25bY2xhc3MqPVwic2tpcFwiIGldJyxcbiAgJy52aWRlby1hZHMueXRwLWFkLW1vZHVsZSBidXR0b25bY2xhc3MqPVwic2tpcFwiIGldJyxcbiAgJy55dHAtYWQtcGxheWVyLW92ZXJsYXktbGF5b3V0IFtyb2xlPVwiYnV0dG9uXCJdW2FyaWEtbGFiZWwqPVwic2tpcFwiIGldJ1xuXTtcblxuY29uc3QgU0tJUF9QUkVWSUVXX1NFTEVDVE9SUyA9IFtcbiAgJy55dHAtcHJldmlldy1hZCcsXG4gICcueXRwLWFkLXByZXZpZXctY29udGFpbmVyJyxcbiAgJy55dHAtYWQtcHJldmlldy1zbG90JyxcbiAgJy55dHAtYWQtcHJldmlldy10ZXh0LW1vZGVybicsXG4gICcueXRwLWFkLXByZXZpZXctdGV4dCdcbl07XG5cbmNvbnN0IEFEX0JBREdFX1NFTEVDVE9SUyA9IFtcbiAgJy55dHAtYWQtc2ltcGxlLWFkLWJhZGdlJyxcbiAgJy55dHAtYWQtYmFkZ2UnLFxuICAnLnl0cC1hZC1kdXJhdGlvbi1yZW1haW5pbmcnLFxuICAnLnl0cC1hZC10ZXh0JyxcbiAgJy55dHAtYWQtdmlzaXQtYWR2ZXJ0aXNlci1idXR0b24nLFxuICAnW2lkXj1cImFkLXRleHQ6XCJdJyxcbiAgJy55dHAtYWQtcGxheWVyLW92ZXJsYXktbGF5b3V0JyxcbiAgJy52aWRlby1hZHMueXRwLWFkLW1vZHVsZSAueXRwLWFkLXBsYXllci1vdmVybGF5LWluc3RyZWFtLWluZm8nXG5dO1xuXG5jb25zdCBPVkVSTEFZX0JBTk5FUl9DTE9TRV9TRUxFQ1RPUlMgPSBbXG4gICcueXRwLWFkLW92ZXJsYXktY2xvc2UtYnV0dG9uJyxcbiAgJy55dHAtYWQtb3ZlcmxheS1jbG9zZS1jb250YWluZXIgYnV0dG9uJ1xuXTtcblxuY29uc3QgTElWRV9CQURHRV9TRUxFQ1RPUlMgPSBbXG4gICcueXRwLWxpdmUnLFxuICAnLnl0cC1saXZlLWJhZGdlW2Rpc2FibGVkXScsXG4gICcueXRwLWNocm9tZS1jb250cm9scyAueXRwLWxpdmUtYmFkZ2UnXG5dO1xuXG5leHBvcnQgY2xhc3MgWW91VHViZUFkYXB0ZXIgZXh0ZW5kcyBCYXNlU3RyZWFtaW5nQWRhcHRlciB7XG4gIHByaXZhdGUgc2VlbkNvbnRlbnRTdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgY29udGVudEVuZGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ3lvdXR1YmUnLCBXQVRDSF9QTEFZRVJfU0VMRUNUT1JTLCBmYWxzZSk7XG4gIH1cblxuICBvdmVycmlkZSBpbml0aWFsaXplKCk6IHZvaWQge1xuICAgIHRoaXMuc2VlbkNvbnRlbnRTdGFydGVkID0gZmFsc2U7XG4gICAgdGhpcy5jb250ZW50RW5kZWQgPSBmYWxzZTtcbiAgfVxuXG4gIG92ZXJyaWRlIG9uTmF2aWdhdGUoKTogdm9pZCB7XG4gICAgc3VwZXIub25OYXZpZ2F0ZSgpO1xuICAgIHRoaXMuc2VlbkNvbnRlbnRTdGFydGVkID0gZmFsc2U7XG4gICAgdGhpcy5jb250ZW50RW5kZWQgPSBmYWxzZTtcbiAgfVxuXG4gIG92ZXJyaWRlIGRpc2NvdmVyUGxheWVyKCk6IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsIHtcbiAgICBpZiAodHlwZW9mIGRvY3VtZW50ID09PSAndW5kZWZpbmVkJykgcmV0dXJuIG51bGw7XG5cbiAgICBjb25zdCBwYXRobmFtZSA9IHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHdpbmRvdy5sb2NhdGlvbiA/IHdpbmRvdy5sb2NhdGlvbi5wYXRobmFtZSA6ICcnO1xuICAgIGNvbnN0IGlzU2hvcnRzID0gL15cXC9zaG9ydHNcXC8vaS50ZXN0KHBhdGhuYW1lKTtcblxuICAgIGxldCBjb250YWluZXI6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gICAgaWYgKGlzU2hvcnRzKSB7XG4gICAgICBjb250YWluZXIgPSB0aGlzLmZpbmRWaXNpYmxlTm9uUHJldmlld0NvbnRhaW5lcihTSE9SVFNfUExBWUVSX1NFTEVDVE9SUyk7XG4gICAgfVxuICAgIGlmICghY29udGFpbmVyKSB7XG4gICAgICBjb250YWluZXIgPSB0aGlzLmZpbmRWaXNpYmxlTm9uUHJldmlld0NvbnRhaW5lcihXQVRDSF9QTEFZRVJfU0VMRUNUT1JTKTtcbiAgICB9XG4gICAgaWYgKCFjb250YWluZXIgJiYgIWlzU2hvcnRzKSB7XG4gICAgICBjb250YWluZXIgPSB0aGlzLmZpbmRWaXNpYmxlTm9uUHJldmlld0NvbnRhaW5lcihbJy5odG1sNS12aWRlby1wbGF5ZXInXSk7XG4gICAgfVxuXG4gICAgaWYgKCFjb250YWluZXIgfHwgIWNvbnRhaW5lci5pc0Nvbm5lY3RlZCkge1xuICAgICAgdGhpcy5sYXN0VmlkZW8gPSBudWxsO1xuICAgICAgdGhpcy5sYXN0Q29udGFpbmVyID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cblxuICAgIGNvbnN0IHZpZGVvID0gZmluZFByaW1hcnlWaWRlbyhjb250YWluZXIpO1xuICAgIGlmICghdmlkZW8gfHwgIXZpZGVvLmlzQ29ubmVjdGVkKSB7XG4gICAgICB0aGlzLmxhc3RWaWRlbyA9IG51bGw7XG4gICAgICB0aGlzLmxhc3RDb250YWluZXIgPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuXG4gICAgdGhpcy5sYXN0VmlkZW8gPSB2aWRlbztcbiAgICB0aGlzLmxhc3RDb250YWluZXIgPSBjb250YWluZXI7XG4gICAgcmV0dXJuIHZpZGVvO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kVmlzaWJsZU5vblByZXZpZXdDb250YWluZXIoc2VsZWN0b3JzOiByZWFkb25seSBzdHJpbmdbXSk6IEhUTUxFbGVtZW50IHwgbnVsbCB7XG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IHF1ZXJ5QWxsKGRvY3VtZW50LCBzZWxlY3RvcnMpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY2FuZGlkYXRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgZWwgPSBjYW5kaWRhdGVzW2ldO1xuICAgICAgaWYgKCFlbC5pc0Nvbm5lY3RlZCB8fCB0aGlzLmlzSW5saW5lUHJldmlldyhlbCkpIGNvbnRpbnVlO1xuICAgICAgaWYgKGlzRWxlbWVudFZpc2libGUoZWwpKSB7XG4gICAgICAgIHJldHVybiBlbDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGlzSW5saW5lUHJldmlldyhlbDogRWxlbWVudCB8IG51bGwpOiBib29sZWFuIHtcbiAgICBpZiAoIWVsKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKGVsLmlkID09PSAnaW5saW5lLXByZXZpZXctcGxheWVyJykgcmV0dXJuIHRydWU7XG4gICAgaWYgKHR5cGVvZiBlbC5jbG9zZXN0ID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICBmb3IgKGNvbnN0IHNlbCBvZiBJTkxJTkVfUFJFVklFV19CTEFDS0xJU1QpIHtcbiAgICAgICAgaWYgKGVsLmNsb3Nlc3Qoc2VsKSkgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIG92ZXJyaWRlIGRldGVjdEFkU3RhdGUodmlkZW8/OiBIVE1MTWVkaWFFbGVtZW50IHwgbnVsbCwgY29udGFpbmVyPzogSFRNTEVsZW1lbnQgfCBudWxsKTogQWRTdGF0ZSB7XG4gICAgY29uc3QgYWN0aXZlVmlkZW8gPSB2aWRlbyB8fCB0aGlzLmxhc3RWaWRlbztcbiAgICBjb25zdCBhY3RpdmVDb250YWluZXIgPSBjb250YWluZXIgfHwgdGhpcy5sYXN0Q29udGFpbmVyO1xuXG4gICAgaWYgKCFhY3RpdmVWaWRlbyB8fCAhYWN0aXZlQ29udGFpbmVyIHx8ICFhY3RpdmVDb250YWluZXIuaXNDb25uZWN0ZWQpIHtcbiAgICAgIHJldHVybiBjcmVhdGVJZGxlQWRTdGF0ZSgpO1xuICAgIH1cblxuICAgIGNvbnN0IGlzTGl2ZVN0cmVhbSA9IHRoaXMuZGV0ZWN0TGl2ZVN0cmVhbShhY3RpdmVDb250YWluZXIpO1xuXG4gICAgY29uc3QgYmFubmVyQ2xvc2UgPSBxdWVyeUZpcnN0VmlzaWJsZShhY3RpdmVDb250YWluZXIsIE9WRVJMQVlfQkFOTkVSX0NMT1NFX1NFTEVDVE9SUyk7XG4gICAgaWYgKGJhbm5lckNsb3NlICYmIGlzQnV0dG9uQWN0aW9uYWJsZShiYW5uZXJDbG9zZSkpIHtcbiAgICAgIHNhZmVDbGljayhiYW5uZXJDbG9zZSwgMjUwMCk7XG4gICAgfVxuXG4gICAgY29uc3QgaGFzQWRDbGFzcyA9IEJvb2xlYW4oXG4gICAgICBhY3RpdmVDb250YWluZXIuY2xhc3NMaXN0ICYmXG4gICAgICAoYWN0aXZlQ29udGFpbmVyLmNsYXNzTGlzdC5jb250YWlucygnYWQtc2hvd2luZycpIHx8IGFjdGl2ZUNvbnRhaW5lci5jbGFzc0xpc3QuY29udGFpbnMoJ2FkLWludGVycnVwdGluZycpKVxuICAgICk7XG5cbiAgICBjb25zdCBza2lwQnRuID0gdGhpcy5maW5kU2tpcEJ1dHRvbihhY3RpdmVDb250YWluZXIsIGhhc0FkQ2xhc3MpO1xuICAgIGNvbnN0IHByZXZpZXdFbCA9IHF1ZXJ5Rmlyc3RWaXNpYmxlKGFjdGl2ZUNvbnRhaW5lciwgU0tJUF9QUkVWSUVXX1NFTEVDVE9SUyk7XG4gICAgY29uc3QgcHJldmlld1Zpc2libGUgPSBCb29sZWFuKHByZXZpZXdFbCk7XG5cbiAgICBjb25zdCBiYWRnZUVsID0gcXVlcnlGaXJzdFZpc2libGUoYWN0aXZlQ29udGFpbmVyLCBBRF9CQURHRV9TRUxFQ1RPUlMpO1xuICAgIGNvbnN0IGJhZGdlVGV4dCA9IGJhZGdlRWwgPyBnZXRUZXh0Q29udGVudChiYWRnZUVsKSA6ICcnO1xuICAgIGNvbnN0IGJhZGdlQWN0aXZlID0gQm9vbGVhbihcbiAgICAgIGJhZGdlVGV4dC5sZW5ndGggPiAwICYmXG4gICAgICAoaGFzQWRDbGFzcyB8fCAvXFxiKGFkfHNwb25zb3JlZClcXGIvaS50ZXN0KGJhZGdlVGV4dCkgfHwgL1xcZCs6XFxkezJ9Ly50ZXN0KGJhZGdlVGV4dCkpXG4gICAgKTtcblxuICAgIGNvbnN0IGFkTW9kdWxlID0gYWN0aXZlQ29udGFpbmVyLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcudmlkZW8tYWRzLnl0cC1hZC1tb2R1bGUnKTtcbiAgICBjb25zdCBhZE1vZHVsZUFjdGl2ZSA9IEJvb2xlYW4oXG4gICAgICBhZE1vZHVsZSAmJlxuICAgICAgYWRNb2R1bGUuY2hpbGRyZW4ubGVuZ3RoID4gMCAmJlxuICAgICAgaXNFbGVtZW50VmlzaWJsZShhZE1vZHVsZSkgJiZcbiAgICAgIChoYXNBZENsYXNzIHx8IGdldFRleHRDb250ZW50KGFkTW9kdWxlKS5sZW5ndGggPiAwKVxuICAgICk7XG5cbiAgICBjb25zdCBpc0FkID0gaGFzQWRDbGFzcyB8fCBCb29sZWFuKHNraXBCdG4pIHx8IHByZXZpZXdWaXNpYmxlIHx8IGJhZGdlQWN0aXZlIHx8IGFkTW9kdWxlQWN0aXZlO1xuXG4gICAgaWYgKCFpc0FkKSB7XG4gICAgICBpZiAoYWN0aXZlVmlkZW8uZW5kZWQpIHtcbiAgICAgICAgdGhpcy5jb250ZW50RW5kZWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIGlmIChhY3RpdmVWaWRlby5jdXJyZW50VGltZSA+IDEuNSAmJiAhYWN0aXZlVmlkZW8ucGF1c2VkKSB7XG4gICAgICAgIHRoaXMuc2VlbkNvbnRlbnRTdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5jb250ZW50RW5kZWQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBjcmVhdGVJZGxlQWRTdGF0ZSh7IGlzTGl2ZVN0cmVhbSB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBwcmV2aWV3VGV4dCA9IHByZXZpZXdFbCA/IGdldFRleHRDb250ZW50KHByZXZpZXdFbCkgOiAnJztcbiAgICBjb25zdCBkdXJhdGlvbkVsID0gcXVlcnlGaXJzdFZpc2libGUoYWN0aXZlQ29udGFpbmVyLCBbJy55dHAtYWQtZHVyYXRpb24tcmVtYWluaW5nJ10pO1xuICAgIGNvbnN0IGR1cmF0aW9uVGV4dCA9IGR1cmF0aW9uRWwgPyBnZXRUZXh0Q29udGVudChkdXJhdGlvbkVsKSA6ICcnO1xuICAgIGNvbnN0IG1vZHVsZVRleHQgPSBhZE1vZHVsZUFjdGl2ZSA/IGdldFRleHRDb250ZW50KGFkTW9kdWxlKSA6ICcnO1xuICAgIGNvbnN0IGNvbWJpbmVkID0gYCR7YmFkZ2VUZXh0fSAke3ByZXZpZXdUZXh0fSAke2R1cmF0aW9uVGV4dH0gJHttb2R1bGVUZXh0fWAudHJpbSgpO1xuXG4gICAgY29uc3QgcG9kSW5mbyA9IHBhcnNlQWRQb2RJbmZvKGNvbWJpbmVkKTtcbiAgICBjb25zdCBjb3VudGRvd25TZWNvbmRzID1cbiAgICAgIHBhcnNlQ291bnRkb3duU2Vjb25kcyhwcmV2aWV3VGV4dCkgPz9cbiAgICAgIHBhcnNlQ291bnRkb3duU2Vjb25kcyhkdXJhdGlvblRleHQpID8/XG4gICAgICBwYXJzZUNvdW50ZG93blNlY29uZHMoYmFkZ2VUZXh0KTtcblxuICAgIGNvbnN0IHNraXBwYWJsZSA9IEJvb2xlYW4oc2tpcEJ0bikgfHwgcHJldmlld1Zpc2libGU7XG4gICAgY29uc3Qgc2tpcEF2YWlsYWJsZSA9IEJvb2xlYW4oc2tpcEJ0bik7XG5cbiAgICBsZXQgYWRUeXBlOiBBZFR5cGUgPSBBRF9UWVBFUy5OT05fU0tJUFBBQkxFO1xuICAgIGlmIChpc0xpdmVTdHJlYW0pIHtcbiAgICAgIGFkVHlwZSA9IEFEX1RZUEVTLkxJVkVfQlJFQUs7XG4gICAgfSBlbHNlIGlmIChza2lwcGFibGUpIHtcbiAgICAgIGFkVHlwZSA9IEFEX1RZUEVTLlNLSVBQQUJMRTtcbiAgICB9IGVsc2UgaWYgKE51bWJlci5pc0Zpbml0ZShhY3RpdmVWaWRlby5kdXJhdGlvbikgJiYgYWN0aXZlVmlkZW8uZHVyYXRpb24gPiAwICYmIGFjdGl2ZVZpZGVvLmR1cmF0aW9uIDw9IDcpIHtcbiAgICAgIGFkVHlwZSA9IEFEX1RZUEVTLkJVTVBFUjtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY29udGVudEVuZGVkKSB7XG4gICAgICBhZFR5cGUgPSBBRF9UWVBFUy5QT1NUX1JPTEw7XG4gICAgfSBlbHNlIGlmICghdGhpcy5zZWVuQ29udGVudFN0YXJ0ZWQpIHtcbiAgICAgIGFkVHlwZSA9IEFEX1RZUEVTLlBSRV9ST0xMO1xuICAgIH0gZWxzZSB7XG4gICAgICBhZFR5cGUgPSBBRF9UWVBFUy5NSURfUk9MTDtcbiAgICB9XG5cbiAgICBjb25zdCBkdXJhdGlvblNlY29uZHMgPVxuICAgICAgTnVtYmVyLmlzRmluaXRlKGFjdGl2ZVZpZGVvLmR1cmF0aW9uKSAmJiBhY3RpdmVWaWRlby5kdXJhdGlvbiA+IDAgJiYgYWN0aXZlVmlkZW8uZHVyYXRpb24gPCA2MDBcbiAgICAgICAgPyBhY3RpdmVWaWRlby5kdXJhdGlvblxuICAgICAgICA6IG51bGw7XG5cbiAgICByZXR1cm4ge1xuICAgICAgaXNBZDogdHJ1ZSxcbiAgICAgIGFkVHlwZSxcbiAgICAgIHNraXBwYWJsZSxcbiAgICAgIHNraXBBdmFpbGFibGUsXG4gICAgICBza2lwQ29udHJvbDogc2tpcEJ0bixcbiAgICAgIGNvdW50ZG93blNlY29uZHMsXG4gICAgICBkdXJhdGlvblNlY29uZHMsXG4gICAgICBhZFBvZEluZGV4OiBwb2RJbmZvLmFkUG9kSW5kZXgsXG4gICAgICBhZFBvZFRvdGFsOiBwb2RJbmZvLmFkUG9kVG90YWwsXG4gICAgICBpc0xpdmVTdHJlYW0sXG4gICAgICBhZE1hcmtlcklkOiBiYWRnZVRleHQgPyBiYWRnZVRleHQuc2xpY2UoMCwgNDgpIDogKGhhc0FkQ2xhc3MgPyAneXQtYWQtc2hvd2luZycgOiBudWxsKSxcbiAgICAgIGRlbGl2ZXJ5TWVjaGFuaXNtOiAnY2xpZW50LWRvbScsXG4gICAgICBzdXBwb3J0ZWQ6IHRydWUsXG4gICAgICByZWFzb246IGhhc0FkQ2xhc3MgPyAneXQtYWQtc2hvd2luZycgOiAoc2tpcEJ0biA/ICd5dC1za2lwLWJ0bicgOiAneXQtYWQtb3ZlcmxheScpXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZFNraXBCdXR0b24oY29udGFpbmVyOiBIVE1MRWxlbWVudCwgaGFzQWRDbGFzczogYm9vbGVhbik6IEhUTUxFbGVtZW50IHwgbnVsbCB7XG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IHF1ZXJ5QWxsKGNvbnRhaW5lciwgU0tJUF9CVVRUT05fU0VMRUNUT1JTKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNhbmRpZGF0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChpc1NhZmVBZFNraXBCdXR0b24oY2FuZGlkYXRlc1tpXSwgdHJ1ZSkpIHtcbiAgICAgICAgcmV0dXJuIGNhbmRpZGF0ZXNbaV07XG4gICAgICB9XG4gICAgfVxuICAgIC8vIFNjb3BlZCBmYWxsYmFjayBpbnNpZGUgLnZpZGVvLWFkcy55dHAtYWQtbW9kdWxlIGFuZCB3aWRlciBjb250YWluZXIgd2hlbiBhZC1zaG93aW5nIGlzIGFjdGl2ZVxuICAgIGNvbnN0IGFkTW9kdWxlID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcudmlkZW8tYWRzLnl0cC1hZC1tb2R1bGUnKTtcbiAgICBpZiAoYWRNb2R1bGUpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGZpbmRCdXR0b25CeVRleHQoYWRNb2R1bGUsIFsvXnNraXAoPzpcXHMqYWRzPyk/JC9pLCAvXFxic2tpcFxccythZHM/XFxiL2ldKTtcbiAgICAgIGlmIChidG4gJiYgaXNTYWZlQWRTa2lwQnV0dG9uKGJ0biwgdHJ1ZSkpIHtcbiAgICAgICAgcmV0dXJuIGJ0bjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGhhc0FkQ2xhc3MpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGZpbmRCdXR0b25CeVRleHQoY29udGFpbmVyLCBbL15za2lwKD86XFxzKmFkcz8pPyQvaSwgL1xcYnNraXBcXHMrYWRzP1xcYi9pXSk7XG4gICAgICBpZiAoYnRuICYmIGlzU2FmZUFkU2tpcEJ1dHRvbihidG4sIHRydWUpKSB7XG4gICAgICAgIHJldHVybiBidG47XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBkZXRlY3RMaXZlU3RyZWFtKGNvbnRhaW5lcjogSFRNTEVsZW1lbnQpOiBib29sZWFuIHtcbiAgICBpZiAoY29udGFpbmVyLmNsYXNzTGlzdD8uY29udGFpbnMoJ3l0cC1saXZlJykpIHJldHVybiB0cnVlO1xuICAgIHJldHVybiBCb29sZWFuKHF1ZXJ5Rmlyc3RWaXNpYmxlKGNvbnRhaW5lciwgTElWRV9CQURHRV9TRUxFQ1RPUlMpKTtcbiAgfVxuXG4gIG92ZXJyaWRlIGdldE9ic2VydmVyQ29uZmlnKCk6IE11dGF0aW9uT2JzZXJ2ZXJJbml0IHtcbiAgICByZXR1cm4ge1xuICAgICAgY2hpbGRMaXN0OiB0cnVlLFxuICAgICAgc3VidHJlZTogdHJ1ZSxcbiAgICAgIGF0dHJpYnV0ZXM6IHRydWUsXG4gICAgICBhdHRyaWJ1dGVGaWx0ZXI6IFsnY2xhc3MnLCAnc3R5bGUnLCAnaGlkZGVuJywgJ2Rpc2FibGVkJywgJ2FyaWEtaGlkZGVuJ11cbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFpFRTUgUGxhdGZvcm0gQWRhcHRlclxuICogU3VwcG9ydHMgZHluYW1pYyBzdGFnZSAmIGZ1bGxzY3JlZW4gcHJvbW90aW9uLCBTaGFkb3ctRE9NL1RyZWVXYWxrZXIgc3BsaXQtSFVEIHNjYW5uaW5nLFxuICogSU1BL1ZBU1Qgc2tpcCBidXR0b25zLCBkdWFsLXZpZGVvIFZPRCBzd2Fwcywgcm91dGUtYXdhcmUgbGl2ZSBUViBndWFyZCAoMS4weCksXG4gKiBhbmQgc2FmZSBWT0QgYWQgc3BlZWQtdXAgd2l0aCBEUk0gc3RlcC1kb3duICYgY29vbGRvd24gcmVjb3ZlcnkuXG4gKi9cbmltcG9ydCB7IEFEX1RZUEVTIH0gZnJvbSAnLi4vLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7IEFkU3RhdGUsIERlbGl2ZXJ5TWVjaGFuaXNtIH0gZnJvbSAnLi4vLi4vc2hhcmVkL3R5cGVzJztcbmltcG9ydCB7XG4gIGZpbmRCdXR0b25CeVRleHQsXG4gIGdldFRleHRDb250ZW50LFxuICBwYXJzZUNvdW50ZG93blNlY29uZHMsXG4gIHF1ZXJ5QWxsLFxuICBxdWVyeUZpcnN0VmlzaWJsZVxufSBmcm9tICcuLi8uLi91dGlscy9kb20nO1xuaW1wb3J0IHtcbiAgQmFzZVN0cmVhbWluZ0FkYXB0ZXIsXG4gIGNyZWF0ZUlkbGVBZFN0YXRlLFxuICBkZXRlY3REdWFsVmlkZW9BZFN3YXAsXG4gIGRldGVjdFN0YW5kYXJkTGl2ZVN0cmVhbSxcbiAgaW5zcGVjdFRleHRUcmFja3NGb3JBZEN1ZSxcbiAgaXNTYWZlQWRTa2lwQnV0dG9uLFxuICBwYXJzZUFkUG9kSW5mbyxcbiAgc2Nhbk91dGVyU3RhZ2VIdWQsXG4gIHNjYW5QbGF5ZXJIdWRcbn0gZnJvbSAnLi4vYmFzZS1hZGFwdGVyJztcblxuY29uc3QgUExBWUVSX0NPTlRBSU5FUlMgPSBbXG4gICcjcGxheWVyQ29udGFpbmVyJyxcbiAgJy5wbGF5ZXJXcmFwcGVyJyxcbiAgJy5zaGFrYS12aWRlby1jb250YWluZXInLFxuICAnW2RhdGEtdGVzdGlkPVwicGxheWVyLWNvbnRhaW5lclwiXScsXG4gICdbY2xhc3MqPVwicGxheWVyQ29udGFpbmVyXCIgaV0nXG5dO1xuXG5jb25zdCBBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTID0gW1xuICAnLmltYS1hZC1jb250YWluZXInLFxuICAnLnZpZGVvQWRVaScsXG4gICcuYWQtYmFkZ2UnLFxuICAnLmFkLWNvdW50ZG93bicsXG4gICdbY2xhc3MqPVwiYWRUaW1lclwiIGldJyxcbiAgJ1tjbGFzcyo9XCJhZEJhZGdlXCIgaV0nLFxuICAnW2NsYXNzKj1cImFkLWluZm9cIiBpXScsXG4gICdbY2xhc3MqPVwiYWRPdmVybGF5XCIgaV0nLFxuICAnW2RhdGEtdGVzdGlkPVwiYWQtYmFkZ2VcIl0nLFxuICAnW2RhdGEtdGVzdGlkPVwiYWQtY291bnRkb3duXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZCo9XCJhZC10aW1lclwiIGldJyxcbiAgJ1thcmlhLWxhYmVsKj1cIkFkdmVydGlzZW1lbnRcIiBpXSdcbl07XG5cbmNvbnN0IFNLSVBfQlVUVE9OX1NFTEVDVE9SUyA9IFtcbiAgJy52aWRlb0FkVWlTa2lwQnV0dG9uJyxcbiAgJ1tkYXRhLXRlc3RpZD1cInNraXAtYWQtYnV0dG9uXCJdJyxcbiAgJ1tkYXRhLXRlc3RpZD1cImFkLXNraXAtYnV0dG9uXCJdJyxcbiAgJ2J1dHRvbltjbGFzcyo9XCJza2lwQWRcIiBpXScsXG4gICdidXR0b25bY2xhc3MqPVwic2tpcC1hZFwiIGldJyxcbiAgJ2J1dHRvblthcmlhLWxhYmVsKj1cIlNraXAgQWRcIiBpXSdcbl07XG5cbmNvbnN0IExJVkVfU0VMRUNUT1JTID0gW1xuICAnLmxpdmVUYWcnLFxuICAnLmxpdmUtYmFkZ2UnLFxuICAnW2NsYXNzKj1cImxpdmVJbmRpY2F0b3JcIiBpXScsXG4gICdbZGF0YS10ZXN0aWQ9XCJsaXZlLWJhZGdlXCJdJyxcbiAgJ1thcmlhLWxhYmVsPVwiTElWRVwiXSdcbl07XG5cbmV4cG9ydCBjbGFzcyBaZWU1QWRhcHRlciBleHRlbmRzIEJhc2VTdHJlYW1pbmdBZGFwdGVyIHtcbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ3plZTUnLCBQTEFZRVJfQ09OVEFJTkVSUywgdHJ1ZSwgdHJ1ZSk7XG4gIH1cblxuICBvdmVycmlkZSBkZXRlY3RBZFN0YXRlKHZpZGVvPzogSFRNTE1lZGlhRWxlbWVudCB8IG51bGwsIGNvbnRhaW5lcj86IEhUTUxFbGVtZW50IHwgbnVsbCk6IEFkU3RhdGUge1xuICAgIGNvbnN0IGFjdGl2ZVZpZGVvID0gdmlkZW8gfHwgdGhpcy5sYXN0VmlkZW87XG4gICAgY29uc3QgcmF3Q29udGFpbmVyID0gY29udGFpbmVyIHx8IHRoaXMubGFzdENvbnRhaW5lcjtcblxuICAgIGlmICghYWN0aXZlVmlkZW8gfHwgIXJhd0NvbnRhaW5lciB8fCAhcmF3Q29udGFpbmVyLmlzQ29ubmVjdGVkKSB7XG4gICAgICByZXR1cm4gY3JlYXRlSWRsZUFkU3RhdGUoKTtcbiAgICB9XG5cbiAgICBjb25zdCBhY3RpdmVDb250YWluZXIgPSB0aGlzLmdldEVmZmVjdGl2ZVN0YWdlQ29udGFpbmVyKGFjdGl2ZVZpZGVvLCByYXdDb250YWluZXIpO1xuICAgIGNvbnN0IGlzTGl2ZVN0cmVhbSA9IGRldGVjdFN0YW5kYXJkTGl2ZVN0cmVhbShhY3RpdmVDb250YWluZXIsIExJVkVfU0VMRUNUT1JTLCBhY3RpdmVWaWRlbywge1xuICAgICAgcGllcmNlU2hhZG93OiB0cnVlLFxuICAgICAgdm9kUm91dGVSZWdleDogL1xcLyhtb3ZpZXN8dHYtc2hvd3N8d2ViLXNlcmllc3xvcmlnaW5hbHN8ZXBpc29kZXx0cmFpbGVyKVxcYi9pLFxuICAgICAgbGl2ZVJvdXRlUmVnZXg6IC9cXC8obGl2ZXxsaXZlLXR2fG5ld3N8Y2hhbm5lbHM/KVxcYi9pXG4gICAgfSk7XG5cbiAgICBjb25zdCBpbmRpY2F0b3JFbCA9IHF1ZXJ5Rmlyc3RWaXNpYmxlKGFjdGl2ZUNvbnRhaW5lciwgQURfSU5ESUNBVE9SX1NFTEVDVE9SUywgdHJ1ZSk7XG4gICAgY29uc3QgaW5kaWNhdG9yVmlzaWJsZSA9IEJvb2xlYW4oaW5kaWNhdG9yRWwpO1xuICAgIGNvbnN0IGluZGljYXRvclRleHQgPSBpbmRpY2F0b3JWaXNpYmxlID8gZ2V0VGV4dENvbnRlbnQoaW5kaWNhdG9yRWwpIDogJyc7XG4gICAgY29uc3QgaW5kaWNhdG9ySGFzRGV0YWlscyA9XG4gICAgICBpbmRpY2F0b3JWaXNpYmxlICYmIChwYXJzZUNvdW50ZG93blNlY29uZHMoaW5kaWNhdG9yVGV4dCkgIT09IG51bGwgfHwgcGFyc2VBZFBvZEluZm8oaW5kaWNhdG9yVGV4dCkuYWRQb2RJbmRleCAhPT0gbnVsbCk7XG5cbiAgICBjb25zdCBodWRNYXRjaCA9ICFpbmRpY2F0b3JIYXNEZXRhaWxzXG4gICAgICA/IHNjYW5QbGF5ZXJIdWQoYWN0aXZlQ29udGFpbmVyLCB7IHBpZXJjZVNoYWRvdzogdHJ1ZSwgcmVhc29uUHJlZml4OiAnemVlNScgfSkgfHxcbiAgICAgICAgc2Nhbk91dGVyU3RhZ2VIdWQoYWN0aXZlQ29udGFpbmVyLCB7IHBpZXJjZVNoYWRvdzogdHJ1ZSwgcmVhc29uUHJlZml4OiAnemVlNScgfSlcbiAgICAgIDogbnVsbDtcblxuICAgIGNvbnN0IGN1ZUluZm8gPSBpbnNwZWN0VGV4dFRyYWNrc0ZvckFkQ3VlKGFjdGl2ZVZpZGVvKTtcbiAgICBjb25zdCBkdWFsVmlkZW9BZCA9XG4gICAgICAhaW5kaWNhdG9yVmlzaWJsZSAmJiAhaHVkTWF0Y2g/Lm1hdGNoZWQgPyBkZXRlY3REdWFsVmlkZW9BZFN3YXAoYWN0aXZlVmlkZW8sIGlzTGl2ZVN0cmVhbSwgMzAwKSA6IGZhbHNlO1xuXG4gICAgY29uc3QgaGFzQWRVaSA9IGluZGljYXRvclZpc2libGUgfHwgQm9vbGVhbihodWRNYXRjaD8ubWF0Y2hlZCkgfHwgZHVhbFZpZGVvQWQ7XG5cbiAgICBsZXQgc2tpcEJ0bjogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgICBjb25zdCBjYW5kaWRhdGVzID0gcXVlcnlBbGwoYWN0aXZlQ29udGFpbmVyLCBTS0lQX0JVVFRPTl9TRUxFQ1RPUlMsIHRydWUpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY2FuZGlkYXRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGlzU2FmZUFkU2tpcEJ1dHRvbihjYW5kaWRhdGVzW2ldLCBoYXNBZFVpKSkge1xuICAgICAgICBza2lwQnRuID0gY2FuZGlkYXRlc1tpXTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICghc2tpcEJ0biAmJiBoYXNBZFVpKSB7XG4gICAgICBjb25zdCBmb3VuZCA9IGZpbmRCdXR0b25CeVRleHQoXG4gICAgICAgIGFjdGl2ZUNvbnRhaW5lcixcbiAgICAgICAgWy9ec2tpcFxccyphZHM/JC9pLCAvXnNraXBcXHMqcHJvbW8kL2ksIC9cXGJza2lwXFxzKyg/OnRoaXNcXHMrKT8oPzphZHxhZHZlcnRpc2VtZW50KVxcYi9pLCAvXnNraXAkL2ldLFxuICAgICAgICB1bmRlZmluZWQsXG4gICAgICAgIHRydWVcbiAgICAgICk7XG4gICAgICBpZiAoZm91bmQgJiYgaXNTYWZlQWRTa2lwQnV0dG9uKGZvdW5kLCB0cnVlKSkge1xuICAgICAgICBza2lwQnRuID0gZm91bmQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgaXNBZCA9IGhhc0FkVWkgfHwgQm9vbGVhbihza2lwQnRuKSB8fCBjdWVJbmZvLmhhc0FkQ3VlO1xuICAgIGlmICghaXNBZCkgcmV0dXJuIGNyZWF0ZUlkbGVBZFN0YXRlKHsgaXNMaXZlU3RyZWFtIH0pO1xuXG4gICAgY29uc3QgZWZmZWN0aXZlVGV4dCA9IGluZGljYXRvclRleHQgfHwgaHVkTWF0Y2g/LnRleHQgfHwgJyc7XG4gICAgY29uc3QgY291bnRkb3duU2Vjb25kcyA9IGh1ZE1hdGNoPy5jb3VudGRvd25TZWNvbmRzID8/IHBhcnNlQ291bnRkb3duU2Vjb25kcyhlZmZlY3RpdmVUZXh0KTtcbiAgICBjb25zdCBwYXJzZWRQb2QgPSBwYXJzZUFkUG9kSW5mbyhlZmZlY3RpdmVUZXh0KTtcbiAgICBjb25zdCBwb2RJbmRleCA9IGh1ZE1hdGNoPy5wb2RJbmRleCA/PyBwYXJzZWRQb2QuYWRQb2RJbmRleDtcbiAgICBjb25zdCBwb2RUb3RhbCA9IGh1ZE1hdGNoPy5wb2RUb3RhbCA/PyBwYXJzZWRQb2QuYWRQb2RUb3RhbDtcbiAgICBjb25zdCBza2lwcGFibGUgPSBCb29sZWFuKHNraXBCdG4pIHx8IC9cXGJza2lwXFxzKyg/OmFkXFxzKyk/aW5cXHMrXFxkKy9pLnRlc3QoZWZmZWN0aXZlVGV4dCk7XG5cbiAgICBsZXQgZGVsaXZlcnlNZWNoYW5pc206IERlbGl2ZXJ5TWVjaGFuaXNtID0gJ2NsaWVudC1kb20nO1xuICAgIGlmIChhY3RpdmVDb250YWluZXIucXVlcnlTZWxlY3RvcignLmltYS1hZC1jb250YWluZXIsIC52aWRlb0FkVWlTa2lwQnV0dG9uJykpIHtcbiAgICAgIGRlbGl2ZXJ5TWVjaGFuaXNtID0gJ2ltYSc7XG4gICAgfSBlbHNlIGlmIChjdWVJbmZvLmhhc0FkQ3VlICYmICFoYXNBZFVpICYmICFza2lwQnRuKSB7XG4gICAgICBkZWxpdmVyeU1lY2hhbmlzbSA9ICd0ZXh0LXRyYWNrJztcbiAgICB9IGVsc2UgaWYgKGlzTGl2ZVN0cmVhbSB8fCAoIXNraXBwYWJsZSAmJiAhc2tpcEJ0bikpIHtcbiAgICAgIGRlbGl2ZXJ5TWVjaGFuaXNtID0gJ3NzYWknO1xuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICBpc0FkOiB0cnVlLFxuICAgICAgYWRUeXBlOiBpc0xpdmVTdHJlYW0gPyBBRF9UWVBFUy5MSVZFX0JSRUFLIDogKHNraXBwYWJsZSA/IEFEX1RZUEVTLlNLSVBQQUJMRSA6IEFEX1RZUEVTLk5PTl9TS0lQUEFCTEUpLFxuICAgICAgc2tpcHBhYmxlLFxuICAgICAgc2tpcEF2YWlsYWJsZTogQm9vbGVhbihza2lwQnRuKSxcbiAgICAgIHNraXBDb250cm9sOiBza2lwQnRuLFxuICAgICAgY291bnRkb3duU2Vjb25kcyxcbiAgICAgIGR1cmF0aW9uU2Vjb25kczogbnVsbCxcbiAgICAgIGFkUG9kSW5kZXg6IHBvZEluZGV4LFxuICAgICAgYWRQb2RUb3RhbDogcG9kVG90YWwsXG4gICAgICBpc0xpdmVTdHJlYW0sXG4gICAgICBhZE1hcmtlcklkOiBwb2RJbmRleFxuICAgICAgICA/IGB6ZWU1LXBvZC0ke3BvZEluZGV4fS0ke3BvZFRvdGFsID8/IDB9YFxuICAgICAgICA6IGN1ZUluZm8uaGFzQWRDdWVcbiAgICAgICAgICA/IGN1ZUluZm8uY3VlVGV4dC5zbGljZSgwLCAzMilcbiAgICAgICAgICA6IGh1ZE1hdGNoPy5tYXRjaGVkXG4gICAgICAgICAgICA/IGB6ZWU1LWh1ZC0ke2h1ZE1hdGNoLnJlYXNvbn1gXG4gICAgICAgICAgICA6IG51bGwsXG4gICAgICBkZWxpdmVyeU1lY2hhbmlzbSxcbiAgICAgIHN1cHBvcnRlZDogQm9vbGVhbihza2lwQnRuKSB8fCB0aGlzLmNhcGFiaWxpdGllcy5zdXBwb3J0c011dGVGYWxsYmFjayxcbiAgICAgIHVuc3VwcG9ydGVkUmVhc29uOlxuICAgICAgICAhc2tpcHBhYmxlICYmICFza2lwQnRuXG4gICAgICAgICAgPyBpc0xpdmVTdHJlYW1cbiAgICAgICAgICAgID8gJ1pFRTUgbGl2ZSBicmVhayBoYXMgbm8gc2tpcCBidXR0b247IG11dGUgZmFsbGJhY2sgYWN0aXZlICgxLjB4IHByZXNlcnZlZCknXG4gICAgICAgICAgICA6ICdaRUU1IFZPRCBicmVhayBoYXMgbm8gc2tpcCBidXR0b247IGFjY2VsZXJhdGluZyB3aGVuIHBlcm1pdHRlZCAmIG11dGluZydcbiAgICAgICAgICA6IG51bGwsXG4gICAgICByZWFzb246IHNraXBCdG4gPyAnemVlNS1za2lwLWJ0bicgOiBodWRNYXRjaD8ubWF0Y2hlZCA/IGh1ZE1hdGNoLnJlYXNvbiA6IGN1ZUluZm8uaGFzQWRDdWUgPyAnemVlNS10ZXh0dHJhY2stY3VlJyA6ICd6ZWU1LWFkLW1hcmtlcidcbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFBsYXRmb3JtIFJlZ2lzdHJhdGlvbiBFbnRyeSBQb2ludFxuICogUmVnaXN0ZXJzIGFsbCBkZWRpY2F0ZWQgcGxhdGZvcm0gYWRhcHRlcnMgYXQgaGlnaGVyIHByaW9yaXR5IHRoYW4gZ2VuZXJpYyBmYWxsYmFjay5cbiAqL1xuaW1wb3J0IHsgUGxhdGZvcm1SZWdpc3RyeSB9IGZyb20gJy4uL2NvcmUvcGxhdGZvcm0tcmVnaXN0cnknO1xuaW1wb3J0IHsgRGlzbmV5UGx1c0FkYXB0ZXIgfSBmcm9tICcuL2Rpc25leS1wbHVzL2luZGV4JztcbmltcG9ydCB7IEdlbmVyaWNBZGFwdGVyIH0gZnJvbSAnLi9nZW5lcmljL2luZGV4JztcbmltcG9ydCB7IEh1bHVBZGFwdGVyIH0gZnJvbSAnLi9odWx1L2luZGV4JztcbmltcG9ydCB7IEppb0hvdHN0YXJBZGFwdGVyIH0gZnJvbSAnLi9qaW9ob3RzdGFyL2luZGV4JztcbmltcG9ydCB7IE5ldGZsaXhBZGFwdGVyIH0gZnJvbSAnLi9uZXRmbGl4L2luZGV4JztcbmltcG9ydCB7IFByaW1lVmlkZW9BZGFwdGVyIH0gZnJvbSAnLi9wcmltZS12aWRlby9pbmRleCc7XG5pbXBvcnQgeyBTb255TGl2QWRhcHRlciB9IGZyb20gJy4vc29ueS1saXYvaW5kZXgnO1xuaW1wb3J0IHsgWW91VHViZUFkYXB0ZXIgfSBmcm9tICcuL3lvdXR1YmUvaW5kZXgnO1xuaW1wb3J0IHsgWmVlNUFkYXB0ZXIgfSBmcm9tICcuL3plZTUvaW5kZXgnO1xuXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBbGxQbGF0Zm9ybXMocmVnaXN0cnk6IFBsYXRmb3JtUmVnaXN0cnkpOiBQbGF0Zm9ybVJlZ2lzdHJ5IHtcbiAgcmVnaXN0cnkucmVnaXN0ZXIoe1xuICAgIGlkOiAneW91dHViZScsXG4gICAgbmFtZTogJ1lvdVR1YmUnLFxuICAgIHByaW9yaXR5OiAxMDAsXG4gICAgbWF0Y2hlczogKGxvYykgPT4gLyhefFxcLil5b3V0dWJlXFwuY29tJC8udGVzdChsb2MuaG9zdG5hbWUpLFxuICAgIGNyZWF0ZTogKCkgPT4gbmV3IFlvdVR1YmVBZGFwdGVyKClcbiAgfSk7XG5cbiAgcmVnaXN0cnkucmVnaXN0ZXIoe1xuICAgIGlkOiAnamlvaG90c3RhcicsXG4gICAgbmFtZTogJ0ppb0hvdHN0YXInLFxuICAgIHByaW9yaXR5OiA5NSxcbiAgICBtYXRjaGVzOiAobG9jKSA9PiAvKF58XFwuKShob3RzdGFyfGppb2hvdHN0YXJ8amlvY2luZW1hKVxcLmNvbSQvLnRlc3QobG9jLmhvc3RuYW1lKSxcbiAgICBjcmVhdGU6ICgpID0+IG5ldyBKaW9Ib3RzdGFyQWRhcHRlcigpXG4gIH0pO1xuXG4gIHJlZ2lzdHJ5LnJlZ2lzdGVyKHtcbiAgICBpZDogJ3ByaW1ldmlkZW8nLFxuICAgIG5hbWU6ICdBbWF6b24gUHJpbWUgVmlkZW8nLFxuICAgIHByaW9yaXR5OiA5NSxcbiAgICBtYXRjaGVzOiAobG9jKSA9PiB7XG4gICAgICBpZiAoLyhefFxcLilwcmltZXZpZGVvXFwuY29tJC8udGVzdChsb2MuaG9zdG5hbWUpKSByZXR1cm4gdHJ1ZTtcbiAgICAgIGlmICgvKF58XFwuKWFtYXpvblxcLihjb218aW58Y29cXC51a3xkZXxjYXxjb1xcLmpwKSQvLnRlc3QobG9jLmhvc3RuYW1lKSkge1xuICAgICAgICByZXR1cm4gL15cXC8oPzotXFwvW14vXStcXC8pPyg/OmdwXFwvdmlkZW98QW1hem9uLVZpZGVvKS9pLnRlc3QobG9jLnBhdGhuYW1lKTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9LFxuICAgIGNyZWF0ZTogKCkgPT4gbmV3IFByaW1lVmlkZW9BZGFwdGVyKClcbiAgfSk7XG5cbiAgcmVnaXN0cnkucmVnaXN0ZXIoe1xuICAgIGlkOiAnbmV0ZmxpeCcsXG4gICAgbmFtZTogJ05ldGZsaXgnLFxuICAgIHByaW9yaXR5OiA5NSxcbiAgICBtYXRjaGVzOiAobG9jKSA9PiAvKF58XFwuKW5ldGZsaXhcXC5jb20kLy50ZXN0KGxvYy5ob3N0bmFtZSksXG4gICAgY3JlYXRlOiAoKSA9PiBuZXcgTmV0ZmxpeEFkYXB0ZXIoKVxuICB9KTtcblxuICByZWdpc3RyeS5yZWdpc3Rlcih7XG4gICAgaWQ6ICdzb255bGl2JyxcbiAgICBuYW1lOiAnU29ueSBMSVYnLFxuICAgIHByaW9yaXR5OiA5MCxcbiAgICBtYXRjaGVzOiAobG9jKSA9PiAvKF58XFwuKXNvbnlsaXZcXC5jb20kLy50ZXN0KGxvYy5ob3N0bmFtZSksXG4gICAgY3JlYXRlOiAoKSA9PiBuZXcgU29ueUxpdkFkYXB0ZXIoKVxuICB9KTtcblxuICByZWdpc3RyeS5yZWdpc3Rlcih7XG4gICAgaWQ6ICd6ZWU1JyxcbiAgICBuYW1lOiAnWkVFNScsXG4gICAgcHJpb3JpdHk6IDkwLFxuICAgIG1hdGNoZXM6IChsb2MpID0+IC8oXnxcXC4pemVlNVxcLmNvbSQvLnRlc3QobG9jLmhvc3RuYW1lKSxcbiAgICBjcmVhdGU6ICgpID0+IG5ldyBaZWU1QWRhcHRlcigpXG4gIH0pO1xuXG4gIHJlZ2lzdHJ5LnJlZ2lzdGVyKHtcbiAgICBpZDogJ2h1bHUnLFxuICAgIG5hbWU6ICdIdWx1JyxcbiAgICBwcmlvcml0eTogOTAsXG4gICAgbWF0Y2hlczogKGxvYykgPT4gLyhefFxcLilodWx1XFwuY29tJC8udGVzdChsb2MuaG9zdG5hbWUpLFxuICAgIGNyZWF0ZTogKCkgPT4gbmV3IEh1bHVBZGFwdGVyKClcbiAgfSk7XG5cbiAgcmVnaXN0cnkucmVnaXN0ZXIoe1xuICAgIGlkOiAnZGlzbmV5cGx1cycsXG4gICAgbmFtZTogJ0Rpc25leSsnLFxuICAgIHByaW9yaXR5OiA5MCxcbiAgICBtYXRjaGVzOiAobG9jKSA9PiAvKF58XFwuKWRpc25leXBsdXNcXC5jb20kLy50ZXN0KGxvYy5ob3N0bmFtZSksXG4gICAgY3JlYXRlOiAoKSA9PiBuZXcgRGlzbmV5UGx1c0FkYXB0ZXIoKVxuICB9KTtcblxuICByZWdpc3RyeS5yZWdpc3Rlcih7XG4gICAgaWQ6ICdnZW5lcmljJyxcbiAgICBuYW1lOiAnR2VuZXJpYyBWaWRlbyBQbGF5ZXInLFxuICAgIHByaW9yaXR5OiAxLFxuICAgIG1hdGNoZXM6ICgpID0+IHRydWUsXG4gICAgY3JlYXRlOiAoKSA9PiBuZXcgR2VuZXJpY0FkYXB0ZXIoKVxuICB9KTtcblxuICByZXR1cm4gcmVnaXN0cnk7XG59XG5cbmV4cG9ydCB7XG4gIFlvdVR1YmVBZGFwdGVyLFxuICBKaW9Ib3RzdGFyQWRhcHRlcixcbiAgUHJpbWVWaWRlb0FkYXB0ZXIsXG4gIE5ldGZsaXhBZGFwdGVyLFxuICBTb255TGl2QWRhcHRlcixcbiAgWmVlNUFkYXB0ZXIsXG4gIEh1bHVBZGFwdGVyLFxuICBEaXNuZXlQbHVzQWRhcHRlcixcbiAgR2VuZXJpY0FkYXB0ZXJcbn07XG4iLCAiLyoqXG4gKiBTdHJlYW1TaGllbGQgXHUyMDE0IFNQQSBSb3V0ZSAmIFBsYXllciBOYXZpZ2F0aW9uIE9ic2VydmVyIChNVjMgSXNvbGF0ZWQtV29ybGQgU2FmZSlcbiAqL1xuaW1wb3J0IHsgY3JlYXRlVGltZXJSZWdpc3RyeSwgZGVib3VuY2UsIHR5cGUgQ2FuY2VsbGFibGVGbiwgdHlwZSBUaW1lclJlZ2lzdHJ5IH0gZnJvbSAnLi4vdXRpbHMvdGltaW5nJztcblxuZXhwb3J0IGludGVyZmFjZSBOYXZpZ2F0aW9uRXZlbnQge1xuICBmcm9tOiBzdHJpbmc7XG4gIHRvOiBzdHJpbmc7XG4gIHNvdXJjZTogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgTmF2aWdhdGlvbk9ic2VydmVyIHtcbiAgcHJpdmF0ZSBsYXN0SHJlZjogc3RyaW5nO1xuICBwcml2YXRlIGFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHJlYWRvbmx5IGNsZWFudXBzOiBBcnJheTwoKSA9PiB2b2lkPiA9IFtdO1xuICBwcml2YXRlIHJlYWRvbmx5IHRpbWVyczogVGltZXJSZWdpc3RyeSA9IGNyZWF0ZVRpbWVyUmVnaXN0cnkoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBjaGVja1VybENoYW5nZTogQ2FuY2VsbGFibGVGbjwoc291cmNlOiBzdHJpbmcpID0+IHZvaWQ+O1xuXG4gIGNvbnN0cnVjdG9yKHByaXZhdGUgcmVhZG9ubHkgb25OYXZpZ2F0ZTogKGV2dDogTmF2aWdhdGlvbkV2ZW50KSA9PiB2b2lkKSB7XG4gICAgdGhpcy5sYXN0SHJlZiA9IHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHdpbmRvdy5sb2NhdGlvbiA/IHdpbmRvdy5sb2NhdGlvbi5ocmVmIDogJyc7XG4gICAgdGhpcy5jaGVja1VybENoYW5nZSA9IGRlYm91bmNlKChzb3VyY2U6IHN0cmluZykgPT4ge1xuICAgICAgaWYgKCF0aGlzLmFjdGl2ZSB8fCB0eXBlb2Ygd2luZG93ID09PSAndW5kZWZpbmVkJyB8fCAhd2luZG93LmxvY2F0aW9uKSByZXR1cm47XG4gICAgICBjb25zdCBjdXJyZW50ID0gd2luZG93LmxvY2F0aW9uLmhyZWY7XG4gICAgICBpZiAoY3VycmVudCAhPT0gdGhpcy5sYXN0SHJlZikge1xuICAgICAgICBjb25zdCBmcm9tID0gdGhpcy5sYXN0SHJlZjtcbiAgICAgICAgdGhpcy5sYXN0SHJlZiA9IGN1cnJlbnQ7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgdGhpcy5vbk5hdmlnYXRlKHsgZnJvbSwgdG86IGN1cnJlbnQsIHNvdXJjZSB9KTtcbiAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgLy8gSXNvbGF0ZSBjYWxsYmFja1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSwgMTIwKTtcbiAgfVxuXG4gIHN0YXJ0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZSB8fCB0eXBlb2Ygd2luZG93ID09PSAndW5kZWZpbmVkJykgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLmxhc3RIcmVmID0gd2luZG93LmxvY2F0aW9uID8gd2luZG93LmxvY2F0aW9uLmhyZWYgOiAnJztcblxuICAgIGNvbnN0IGJpbmQgPSAoZXZlbnROYW1lOiBzdHJpbmcpID0+IHtcbiAgICAgIGNvbnN0IGZuID0gKCkgPT4gdGhpcy5jaGVja1VybENoYW5nZShldmVudE5hbWUpO1xuICAgICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoZXZlbnROYW1lLCBmbiwgeyBwYXNzaXZlOiB0cnVlIH0pO1xuICAgICAgdGhpcy5jbGVhbnVwcy5wdXNoKCgpID0+IHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKGV2ZW50TmFtZSwgZm4pKTtcbiAgICB9O1xuXG4gICAgYmluZCgncG9wc3RhdGUnKTtcbiAgICBiaW5kKCdoYXNoY2hhbmdlJyk7XG4gICAgYmluZCgneXQtbmF2aWdhdGUtZmluaXNoJyk7XG4gICAgYmluZCgneXQtcGFnZS1kYXRhLXVwZGF0ZWQnKTtcblxuICAgIGNvbnN0IHdpbldpdGhOYXYgPSB3aW5kb3cgYXMgV2luZG93ICYge1xuICAgICAgbmF2aWdhdGlvbj86IHtcbiAgICAgICAgYWRkRXZlbnRMaXN0ZW5lcih0eXBlOiBzdHJpbmcsIGxpc3RlbmVyOiAoKSA9PiB2b2lkKTogdm9pZDtcbiAgICAgICAgcmVtb3ZlRXZlbnRMaXN0ZW5lcih0eXBlOiBzdHJpbmcsIGxpc3RlbmVyOiAoKSA9PiB2b2lkKTogdm9pZDtcbiAgICAgIH07XG4gICAgfTtcblxuICAgIGlmICh3aW5XaXRoTmF2Lm5hdmlnYXRpb24gJiYgdHlwZW9mIHdpbldpdGhOYXYubmF2aWdhdGlvbi5hZGRFdmVudExpc3RlbmVyID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICBjb25zdCBuYXZGbiA9ICgpID0+IHRoaXMuY2hlY2tVcmxDaGFuZ2UoJ25hdmlnYXRpb24tYXBpJyk7XG4gICAgICB3aW5XaXRoTmF2Lm5hdmlnYXRpb24uYWRkRXZlbnRMaXN0ZW5lcignbmF2aWdhdGVzdWNjZXNzJywgbmF2Rm4pO1xuICAgICAgdGhpcy5jbGVhbnVwcy5wdXNoKCgpID0+IHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICB3aW5XaXRoTmF2Lm5hdmlnYXRpb24/LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ25hdmlnYXRlc3VjY2VzcycsIG5hdkZuKTtcbiAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgLy8gSWdub3JlXG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEtlZXAgbGlnaHR3ZWlnaHQgaHJlZiB3YXRjaGVyIGFjdGl2ZSBldmVuIHdoZW4gTmF2aWdhdGlvbiBBUEkgaXMgcHJlc2VudCBzb1xuICAgIC8vIFJlYWN0L1NoYWthIGNyb3NzLXdvcmxkIHB1c2hTdGF0ZSB0cmFuc2l0aW9ucyBvbiBPVFQgYXBwcyBhcmUgbmV2ZXIgbWlzc2VkXG4gICAgdGhpcy50aW1lcnMuc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgICAgaWYgKHR5cGVvZiBkb2N1bWVudCAhPT0gJ3VuZGVmaW5lZCcgJiYgZG9jdW1lbnQuaGlkZGVuKSByZXR1cm47XG4gICAgICBpZiAod2luZG93LmxvY2F0aW9uICYmIHdpbmRvdy5sb2NhdGlvbi5ocmVmICE9PSB0aGlzLmxhc3RIcmVmKSB7XG4gICAgICAgIHRoaXMuY2hlY2tVcmxDaGFuZ2UoJ2hyZWYtcG9sbCcpO1xuICAgICAgfVxuICAgIH0sIDgwMCk7XG4gIH1cblxuICBzdG9wKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5jaGVja1VybENoYW5nZS5jYW5jZWwoKTtcbiAgICB0aGlzLnRpbWVycy5jbGVhckFsbCgpO1xuICAgIGZvciAoY29uc3QgZm4gb2YgdGhpcy5jbGVhbnVwcykgZm4oKTtcbiAgICB0aGlzLmNsZWFudXBzLmxlbmd0aCA9IDA7XG4gIH1cbn1cbiIsICIvKipcbiAqIFN0cmVhbVNoaWVsZCBcdTIwMTQgU2VsZi1EaXNjb25uZWN0aW5nIER5bmFtaWMgUGxheWVyIERpc2NvdmVyeVxuICogT2JzZXJ2ZXMgRE9NIG1vdW50aW5nICYgYXR0cmlidXRlIHVuLWhpZGluZyBPTkxZIHdoaWxlIHdhaXRpbmcgZm9yIGEgcGxheWVyXG4gKiB0byBhcHBlYXIsIGFuZCBkaXNjb25uZWN0cyBpbW1lZGlhdGVseSBvbmNlIGZvdW5kLlxuICovXG5pbXBvcnQgeyBjcmVhdGVUaW1lclJlZ2lzdHJ5LCB0aHJvdHRsZSwgdHlwZSBDYW5jZWxsYWJsZUZuLCB0eXBlIFRpbWVyUmVnaXN0cnkgfSBmcm9tICcuLi91dGlscy90aW1pbmcnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFBsYXllckRpc2NvdmVyeU9wdGlvbnMge1xuICBkZXRlY3RGbjogKCkgPT4gSFRNTE1lZGlhRWxlbWVudCB8IG51bGw7XG4gIG9uUGxheWVyRm91bmQ6ICh2aWRlbzogSFRNTE1lZGlhRWxlbWVudCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFBsYXllckRpc2NvdmVyeSB7XG4gIHByaXZhdGUgcmVhZG9ubHkgZGV0ZWN0Rm46ICgpID0+IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsO1xuICBwcml2YXRlIHJlYWRvbmx5IG9uUGxheWVyRm91bmQ6ICh2aWRlbzogSFRNTE1lZGlhRWxlbWVudCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSByZWFkb25seSB0aHJvdHRsZWRTY2FuOiBDYW5jZWxsYWJsZUZuPCgpID0+IHZvaWQ+O1xuICBwcml2YXRlIHJlYWRvbmx5IHRpbWVyczogVGltZXJSZWdpc3RyeSA9IGNyZWF0ZVRpbWVyUmVnaXN0cnkoKTtcbiAgcHJpdmF0ZSBvYnNlcnZlcjogTXV0YXRpb25PYnNlcnZlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFybWVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3Iob3B0aW9uczogUGxheWVyRGlzY292ZXJ5T3B0aW9ucykge1xuICAgIHRoaXMuZGV0ZWN0Rm4gPSBvcHRpb25zLmRldGVjdEZuO1xuICAgIHRoaXMub25QbGF5ZXJGb3VuZCA9IG9wdGlvbnMub25QbGF5ZXJGb3VuZDtcbiAgICB0aGlzLnRocm90dGxlZFNjYW4gPSB0aHJvdHRsZSgoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYXJtZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGZvdW5kID0gdGhpcy5zYWZlRGV0ZWN0KCk7XG4gICAgICBpZiAoZm91bmQpIHtcbiAgICAgICAgdGhpcy5kaXNhcm0oKTtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICB0aGlzLm9uUGxheWVyRm91bmQoZm91bmQpO1xuICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAvLyBJc29sYXRlIGNhbGxiYWNrXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9LCAyNDApO1xuICB9XG5cbiAgcHJpdmF0ZSBzYWZlRGV0ZWN0KCk6IEhUTUxNZWRpYUVsZW1lbnQgfCBudWxsIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIHRoaXMuZGV0ZWN0Rm4oKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFybSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hcm1lZCkgcmV0dXJuO1xuICAgIGNvbnN0IGltbWVkaWF0ZSA9IHRoaXMuc2FmZURldGVjdCgpO1xuICAgIGlmIChpbW1lZGlhdGUpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMub25QbGF5ZXJGb3VuZChpbW1lZGlhdGUpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElzb2xhdGVcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmFybWVkID0gdHJ1ZTtcbiAgICBpZiAodHlwZW9mIE11dGF0aW9uT2JzZXJ2ZXIgIT09ICdmdW5jdGlvbicgfHwgdHlwZW9mIGRvY3VtZW50ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGF0dGFjaE9ic2VydmVyID0gKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmFybWVkIHx8ICFkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQpIHJldHVybjtcbiAgICAgIGNvbnN0IHRhcmdldCA9IGRvY3VtZW50LmJvZHkgfHwgZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50O1xuICAgICAgdGhpcy5vYnNlcnZlciA9IG5ldyBNdXRhdGlvbk9ic2VydmVyKChtdXRhdGlvbnMpID0+IHtcbiAgICAgICAgaWYgKGRvY3VtZW50LmhpZGRlbikgcmV0dXJuO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG11dGF0aW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGNvbnN0IG0gPSBtdXRhdGlvbnNbaV07XG4gICAgICAgICAgaWYgKChtLmFkZGVkTm9kZXMgJiYgbS5hZGRlZE5vZGVzLmxlbmd0aCA+IDApIHx8IG0udHlwZSA9PT0gJ2F0dHJpYnV0ZXMnKSB7XG4gICAgICAgICAgICB0aGlzLnRocm90dGxlZFNjYW4oKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICB0cnkge1xuICAgICAgICB0aGlzLm9ic2VydmVyLm9ic2VydmUodGFyZ2V0LCB7XG4gICAgICAgICAgY2hpbGRMaXN0OiB0cnVlLFxuICAgICAgICAgIHN1YnRyZWU6IHRydWUsXG4gICAgICAgICAgYXR0cmlidXRlczogdHJ1ZSxcbiAgICAgICAgICBhdHRyaWJ1dGVGaWx0ZXI6IFsnaGlkZGVuJywgJ3N0eWxlJywgJ2NsYXNzJ11cbiAgICAgICAgfSk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgdGhpcy5kaXNhcm0oKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgaWYgKGRvY3VtZW50LmJvZHkgfHwgZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50KSB7XG4gICAgICBhdHRhY2hPYnNlcnZlcigpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB3YWl0Qm9keSA9IHRoaXMudGltZXJzLnNldEludGVydmFsKCgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmFybWVkKSB7XG4gICAgICAgICAgdGhpcy50aW1lcnMuY2xlYXJJbnRlcnZhbCh3YWl0Qm9keSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChkb2N1bWVudC5ib2R5IHx8IGRvY3VtZW50LmRvY3VtZW50RWxlbWVudCkge1xuICAgICAgICAgIHRoaXMudGltZXJzLmNsZWFySW50ZXJ2YWwod2FpdEJvZHkpO1xuICAgICAgICAgIGNvbnN0IGZvdW5kTm93ID0gdGhpcy5zYWZlRGV0ZWN0KCk7XG4gICAgICAgICAgaWYgKGZvdW5kTm93KSB7XG4gICAgICAgICAgICB0aGlzLmRpc2FybSgpO1xuICAgICAgICAgICAgdGhpcy5vblBsYXllckZvdW5kKGZvdW5kTm93KTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgYXR0YWNoT2JzZXJ2ZXIoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0sIDUwKTtcbiAgICB9XG4gIH1cblxuICBkaXNhcm0oKTogdm9pZCB7XG4gICAgdGhpcy5hcm1lZCA9IGZhbHNlO1xuICAgIHRoaXMudGhyb3R0bGVkU2Nhbi5jYW5jZWwoKTtcbiAgICB0aGlzLnRpbWVycy5jbGVhckFsbCgpO1xuICAgIGlmICh0aGlzLm9ic2VydmVyKSB7XG4gICAgICB0cnkge1xuICAgICAgICB0aGlzLm9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmVcbiAgICAgIH1cbiAgICAgIHRoaXMub2JzZXJ2ZXIgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGlzQXJtZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXJtZWQ7XG4gIH1cbn1cbiIsICIvKipcbiAqIFN0cmVhbVNoaWVsZCBcdTIwMTQgQ29udGVudCBTY3JpcHQgRW50cnkgJiBMaWZlY3ljbGUgQ29vcmRpbmF0b3JcbiAqIEluaXRpYWxpemVzIGVhcmx5IChkb2N1bWVudF9zdGFydCBzYWZlKSwgc3VwcG9ydHMgdG9wIHdpbmRvdyArIHBsYXllciBpZnJhbWVzLFxuICogc2tpcHMgcHJlcmVuZGVyaW5nL3VubG9hZGluZyBtZXNzYWdlIHJhY2VzLCBhbmQgaGFuZGxlcyBTUEEgbmF2aWdhdGlvbnMgY2xlYW5seS5cbiAqL1xuaW1wb3J0IHsgQWRFbmdpbmUgfSBmcm9tICcuLi9jb3JlL2FkLWVuZ2luZSc7XG5pbXBvcnQgdHlwZSB7IEVuZ2luZUV2ZW50TWFwIH0gZnJvbSAnLi4vY29yZS9hZC1zdGF0ZS1tYWNoaW5lJztcbmltcG9ydCB7IEV2ZW50QnVzIH0gZnJvbSAnLi4vY29yZS9ldmVudC1idXMnO1xuaW1wb3J0IHsgZGVmYXVsdFBsYXRmb3JtUmVnaXN0cnkgfSBmcm9tICcuLi9jb3JlL3BsYXRmb3JtLXJlZ2lzdHJ5JztcbmltcG9ydCB7IFNldHRpbmdzTWFuYWdlciB9IGZyb20gJy4uL2NvcmUvc2V0dGluZ3MtbWFuYWdlcic7XG5pbXBvcnQgeyByZWdpc3RlckFsbFBsYXRmb3JtcyB9IGZyb20gJy4uL3BsYXRmb3Jtcy9yZWdpc3Rlci1wbGF0Zm9ybXMnO1xuaW1wb3J0IHsgTUVTU0FHRV9UWVBFUywgU1RBVEVTIH0gZnJvbSAnLi4vc2hhcmVkL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7IFN0cmVhbWluZ1BsYXRmb3JtQWRhcHRlciB9IGZyb20gJy4uL3NoYXJlZC90eXBlcyc7XG5pbXBvcnQgeyBjcmVhdGVMb2dnZXIgfSBmcm9tICcuLi91dGlscy9sb2dnZXInO1xuaW1wb3J0IHsgTmF2aWdhdGlvbk9ic2VydmVyIH0gZnJvbSAnLi9uYXZpZ2F0aW9uLW9ic2VydmVyJztcbmltcG9ydCB7IFBsYXllckRpc2NvdmVyeSB9IGZyb20gJy4vcGxheWVyLWRpc2NvdmVyeSc7XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgdmFyIF9fU1RSRUFNU0hJRUxEX0NPTlRFTlRfQUNUSVZFX186IGJvb2xlYW4gfCB1bmRlZmluZWQ7XG4gIHZhciBfX1NUUkVBTVNISUVMRF9URVNUX01PREVfXzogYm9vbGVhbiB8IHVuZGVmaW5lZDtcbn1cblxucmVnaXN0ZXJBbGxQbGF0Zm9ybXMoZGVmYXVsdFBsYXRmb3JtUmVnaXN0cnkpO1xuXG5mdW5jdGlvbiBzZW5kUnVudGltZU1lc3NhZ2UocGF5bG9hZDogdW5rbm93bik6IHZvaWQge1xuICBpZiAodHlwZW9mIGNocm9tZSA9PT0gJ3VuZGVmaW5lZCcgfHwgIWNocm9tZT8ucnVudGltZT8uaWQgfHwgdHlwZW9mIGNocm9tZS5ydW50aW1lLnNlbmRNZXNzYWdlICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgcmV0dXJuO1xuICB9XG4gIHRyeSB7XG4gICAgY29uc3QgcmVzID0gY2hyb21lLnJ1bnRpbWUuc2VuZE1lc3NhZ2UocGF5bG9hZCkgYXMgdW5rbm93bjtcbiAgICBpZiAocmVzICYmIHR5cGVvZiAocmVzIGFzIFByb21pc2U8dW5rbm93bj4pLmNhdGNoID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAocmVzIGFzIFByb21pc2U8dW5rbm93bj4pLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbnZhbGlkYXRlZCBleHRlbnNpb24gY29udGV4dCBkdXJpbmcgZXh0ZW5zaW9uIHJlbG9hZFxuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc0VsaWdpYmxlRnJhbWUoKTogeyBlbGlnaWJsZTogYm9vbGVhbjsgZnJhbWVSb2xlOiAndG9wJyB8ICdpZnJhbWUnIH0ge1xuICBpZiAodHlwZW9mIHdpbmRvdyA9PT0gJ3VuZGVmaW5lZCcpIHJldHVybiB7IGVsaWdpYmxlOiBmYWxzZSwgZnJhbWVSb2xlOiAndG9wJyB9O1xuICBjb25zdCBpc1RvcCA9IHdpbmRvdy50b3AgPT09IHdpbmRvdy5zZWxmO1xuICBpZiAoaXNUb3ApIHJldHVybiB7IGVsaWdpYmxlOiB0cnVlLCBmcmFtZVJvbGU6ICd0b3AnIH07XG5cbiAgY29uc3QgdyA9IHdpbmRvdy5pbm5lcldpZHRoIHx8IDA7XG4gIGNvbnN0IGggPSB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgMDtcbiAgaWYgKCh3ID4gMCAmJiB3IDwgMTQwKSB8fCAoaCA+IDAgJiYgaCA8IDkwKSkge1xuICAgIHJldHVybiB7IGVsaWdpYmxlOiBmYWxzZSwgZnJhbWVSb2xlOiAnaWZyYW1lJyB9O1xuICB9XG4gIHJldHVybiB7IGVsaWdpYmxlOiB0cnVlLCBmcmFtZVJvbGU6ICdpZnJhbWUnIH07XG59XG5cbmV4cG9ydCBjbGFzcyBDb250ZW50Q29udHJvbGxlciB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbG9nID0gY3JlYXRlTG9nZ2VyKCdDb250ZW50Jyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgZXZlbnRCdXMgPSBuZXcgRXZlbnRCdXM8RW5naW5lRXZlbnRNYXA+KCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2V0dGluZ3NNYW5hZ2VyID0gbmV3IFNldHRpbmdzTWFuYWdlcigpO1xuICBwcml2YXRlIGFkYXB0ZXI6IFN0cmVhbWluZ1BsYXRmb3JtQWRhcHRlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGVuZ2luZTogQWRFbmdpbmUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkaXNjb3Zlcnk6IFBsYXllckRpc2NvdmVyeSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG5hdk9ic2VydmVyOiBOYXZpZ2F0aW9uT2JzZXJ2ZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtZXNzYWdlTGlzdGVuZXI6XG4gICAgfCAoKG1zZzogeyB0eXBlPzogc3RyaW5nIH0sIHNlbmRlcjogY2hyb21lLnJ1bnRpbWUuTWVzc2FnZVNlbmRlciwgc2VuZFJlc3BvbnNlOiAocmVzOiB1bmtub3duKSA9PiB2b2lkKSA9PiBib29sZWFuIHwgdm9pZClcbiAgICB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRvbVJlYWR5TGlzdGVuZXI6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBhZ2VIaWRlTGlzdGVuZXI6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHByZXJlbmRlckxpc3RlbmVyOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBpbml0aWFsaXplZCA9IGZhbHNlO1xuICBwcml2YXRlIHVubG9hZGluZyA9IGZhbHNlO1xuICBwcml2YXRlIGVuZ2luZVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3Rvcihwcml2YXRlIHJlYWRvbmx5IGZyYW1lUm9sZTogJ3RvcCcgfCAnaWZyYW1lJyA9ICd0b3AnKSB7fVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMuaW5pdGlhbGl6ZWQpIHJldHVybjtcbiAgICB0aGlzLmluaXRpYWxpemVkID0gdHJ1ZTtcbiAgICB0aGlzLnVubG9hZGluZyA9IGZhbHNlO1xuXG4gICAgYXdhaXQgdGhpcy5zZXR0aW5nc01hbmFnZXIubG9hZCgpO1xuICAgIGlmICghdGhpcy5pbml0aWFsaXplZCB8fCB0aGlzLnVubG9hZGluZykgcmV0dXJuO1xuICAgIHRoaXMuc2V0dGluZ3NNYW5hZ2VyLndhdGNoU3RvcmFnZSgpO1xuXG4gICAgdGhpcy5hZGFwdGVyID0gZGVmYXVsdFBsYXRmb3JtUmVnaXN0cnkuY3JlYXRlRm9yTG9jYXRpb24od2luZG93LmxvY2F0aW9uKTtcbiAgICBpZiAoIXRoaXMuYWRhcHRlcikge1xuICAgICAgdGhpcy5sb2cud2FybignTm8gbWF0Y2hpbmcgcGxhdGZvcm0gYWRhcHRlciByZXNvbHZlZCcpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGhvc3RuYW1lID0gdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiYgd2luZG93LmxvY2F0aW9uXG4gICAgICA/IHdpbmRvdy5sb2NhdGlvbi5ob3N0bmFtZS5yZXBsYWNlKC9ed3d3XFwuL2ksICcnKVxuICAgICAgOiAnJztcblxuICAgIGNvbnN0IGVmZmVjdGl2ZSA9IHRoaXMuc2V0dGluZ3NNYW5hZ2VyLnJlc29sdmVGb3JQbGF0Zm9ybSh0aGlzLmFkYXB0ZXIucGxhdGZvcm1JZCk7XG4gICAgdGhpcy5lbmdpbmUgPSBuZXcgQWRFbmdpbmUoe1xuICAgICAgYWRhcHRlcjogdGhpcy5hZGFwdGVyLFxuICAgICAgZXZlbnRCdXM6IHRoaXMuZXZlbnRCdXMsXG4gICAgICBjb25maWc6IGVmZmVjdGl2ZSxcbiAgICAgIGZyYW1lUm9sZTogdGhpcy5mcmFtZVJvbGUsXG4gICAgICBob3N0bmFtZVxuICAgIH0pO1xuXG4gICAgdGhpcy5ldmVudEJ1cy5vbignZW5naW5lOnN0YXR1cycsIChzdGF0dXMpID0+IHtcbiAgICAgIGlmICh0aGlzLnVubG9hZGluZykgcmV0dXJuO1xuICAgICAgaWYgKCFzdGF0dXMucGxheWVyRGV0ZWN0ZWQgJiYgdGhpcy5kaXNjb3ZlcnkgJiYgIXRoaXMuZGlzY292ZXJ5LmlzQXJtZWQoKSkge1xuICAgICAgICB0aGlzLmRpc2NvdmVyeS5hcm0oKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmZyYW1lUm9sZSA9PT0gJ2lmcmFtZScgJiYgIXN0YXR1cy5wbGF5ZXJEZXRlY3RlZCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICAvLyBOZXZlciBzZW5kIHRhYiBzdGF0dXMgd2hpbGUgQ2hyb21lIGlzIHByZXJlbmRlcmluZyBhIGJhY2tncm91bmQgc3BlY3VsYXRpb24gdGFiXG4gICAgICBpZiAodHlwZW9mIGRvY3VtZW50ICE9PSAndW5kZWZpbmVkJyAmJiAoZG9jdW1lbnQgYXMgRG9jdW1lbnQgJiB7IHByZXJlbmRlcmluZz86IGJvb2xlYW4gfSkucHJlcmVuZGVyaW5nKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHNlbmRSdW50aW1lTWVzc2FnZSh7XG4gICAgICAgIHR5cGU6IE1FU1NBR0VfVFlQRVMuUkVQT1JUX1NUQVRVUyxcbiAgICAgICAgc3RhdHVzXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuZXZlbnRCdXMub24oJ2VuZ2luZTphZC1ldmVudCcsIChldmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMudW5sb2FkaW5nKSByZXR1cm47XG4gICAgICBzZW5kUnVudGltZU1lc3NhZ2Uoe1xuICAgICAgICB0eXBlOiBNRVNTQUdFX1RZUEVTLlJFUE9SVF9BRF9FVkVOVCxcbiAgICAgICAgZXZlbnRcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zZXR0aW5nc01hbmFnZXIuc3Vic2NyaWJlKCgpID0+IHtcbiAgICAgIGlmICghdGhpcy5lbmdpbmUgfHwgIXRoaXMuYWRhcHRlcikgcmV0dXJuO1xuICAgICAgdGhpcy5lbmdpbmUudXBkYXRlQ29uZmlnKHRoaXMuc2V0dGluZ3NNYW5hZ2VyLnJlc29sdmVGb3JQbGF0Zm9ybSh0aGlzLmFkYXB0ZXIucGxhdGZvcm1JZCkpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc3RhcnRFbmdpbmVPbmNlID0gKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmluaXRpYWxpemVkIHx8IHRoaXMudW5sb2FkaW5nIHx8ICF0aGlzLmVuZ2luZSB8fCB0aGlzLmVuZ2luZVN0YXJ0ZWQpIHJldHVybjtcbiAgICAgIHRoaXMuZW5naW5lU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmVuZ2luZS5zdGFydCgpO1xuICAgICAgaWYgKCF0aGlzLmVuZ2luZS5nZXRTdGF0dXMoKS5wbGF5ZXJEZXRlY3RlZCkge1xuICAgICAgICB0aGlzLmRpc2NvdmVyeT8uYXJtKCk7XG4gICAgICB9XG4gICAgICB0aGlzLm5hdk9ic2VydmVyPy5zdGFydCgpO1xuICAgIH07XG5cbiAgICB0aGlzLmRpc2NvdmVyeSA9IG5ldyBQbGF5ZXJEaXNjb3Zlcnkoe1xuICAgICAgZGV0ZWN0Rm46ICgpID0+IHRoaXMuYWRhcHRlcj8uZGlzY292ZXJQbGF5ZXIoKSA/PyBudWxsLFxuICAgICAgb25QbGF5ZXJGb3VuZDogKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuZW5naW5lU3RhcnRlZCkge1xuICAgICAgICAgIHN0YXJ0RW5naW5lT25jZSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuZW5naW5lPy5ldmFsdWF0ZU5vdygncGxheWVyLWRpc2NvdmVyZWQnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5uYXZPYnNlcnZlciA9IG5ldyBOYXZpZ2F0aW9uT2JzZXJ2ZXIoKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmVuZ2luZSB8fCB0aGlzLnVubG9hZGluZykgcmV0dXJuO1xuICAgICAgaWYgKCF0aGlzLmVuZ2luZVN0YXJ0ZWQpIHtcbiAgICAgICAgc3RhcnRFbmdpbmVPbmNlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmVuZ2luZS5oYW5kbGVOYXZpZ2F0aW9uKCk7XG4gICAgICAgIHRoaXMuZGlzY292ZXJ5Py5hcm0oKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGlmICh0eXBlb2YgY2hyb21lICE9PSAndW5kZWZpbmVkJyAmJiBjaHJvbWUucnVudGltZT8ub25NZXNzYWdlKSB7XG4gICAgICB0aGlzLm1lc3NhZ2VMaXN0ZW5lciA9IChtc2csIF9zZW5kZXIsIHNlbmRSZXNwb25zZSkgPT4ge1xuICAgICAgICBpZiAoIW1zZyB8fCB0eXBlb2YgbXNnICE9PSAnb2JqZWN0JykgcmV0dXJuIGZhbHNlO1xuICAgICAgICBpZiAobXNnLnR5cGUgPT09IE1FU1NBR0VfVFlQRVMuUElOR19DT05URU5UKSB7XG4gICAgICAgICAgc2VuZFJlc3BvbnNlKHsgb2s6IHRydWUsIHBsYXRmb3JtSWQ6IHRoaXMuYWRhcHRlcj8ucGxhdGZvcm1JZCwgZnJhbWVSb2xlOiB0aGlzLmZyYW1lUm9sZSB9KTtcbiAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKG1zZy50eXBlID09PSBNRVNTQUdFX1RZUEVTLkdFVF9UQUJfU1RBVFVTKSB7XG4gICAgICAgICAgY29uc3Qgc3RhdHVzID0gdGhpcy5lbmdpbmU/LmdldFN0YXR1cygpID8/IHsgc3RhdGU6IFNUQVRFUy5JRExFLCBwbGF5ZXJEZXRlY3RlZDogZmFsc2UgfTtcbiAgICAgICAgICBpZiAodGhpcy5mcmFtZVJvbGUgPT09ICdpZnJhbWUnICYmICFzdGF0dXMucGxheWVyRGV0ZWN0ZWQpIHtcbiAgICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgICB9XG4gICAgICAgICAgc2VuZFJlc3BvbnNlKHsgb2s6IHRydWUsIHN0YXR1cyB9KTtcbiAgICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKG1zZy50eXBlID09PSBNRVNTQUdFX1RZUEVTLkZPUkNFX1JFU0NBTikge1xuICAgICAgICAgIHRoaXMuZW5naW5lPy5ldmFsdWF0ZU5vdygnbWFudWFsLXJlc2NhbicpO1xuICAgICAgICAgIHNlbmRSZXNwb25zZSh7IG9rOiB0cnVlLCBzdGF0dXM6IHRoaXMuZW5naW5lPy5nZXRTdGF0dXMoKSA/PyBudWxsIH0pO1xuICAgICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9O1xuICAgICAgY2hyb21lLnJ1bnRpbWUub25NZXNzYWdlLmFkZExpc3RlbmVyKHRoaXMubWVzc2FnZUxpc3RlbmVyKTtcbiAgICB9XG5cbiAgICBpZiAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIHRoaXMucGFnZUhpZGVMaXN0ZW5lciA9ICgpID0+IHRoaXMuZGVzdHJveSgpO1xuICAgICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgdGhpcy5wYWdlSGlkZUxpc3RlbmVyLCB7IG9uY2U6IHRydWUgfSk7XG4gICAgfVxuXG4gICAgLy8gV2FpdCBmb3IgcHJlcmVuZGVyIGFjdGl2YXRpb24gYmVmb3JlIHJlcG9ydGluZyBzdGF0dXMgb3IgYWN0aW5nXG4gICAgY29uc3QgZG9jQW55ID0gdHlwZW9mIGRvY3VtZW50ICE9PSAndW5kZWZpbmVkJyA/IChkb2N1bWVudCBhcyBEb2N1bWVudCAmIHsgcHJlcmVuZGVyaW5nPzogYm9vbGVhbiB9KSA6IG51bGw7XG4gICAgaWYgKGRvY0FueT8ucHJlcmVuZGVyaW5nKSB7XG4gICAgICB0aGlzLnByZXJlbmRlckxpc3RlbmVyID0gKCkgPT4ge1xuICAgICAgICBpZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gICAgICAgICAgdGhpcy5kaXNjb3Zlcnk/LmFybSgpO1xuICAgICAgICAgIHRoaXMubmF2T2JzZXJ2ZXI/LnN0YXJ0KCk7XG4gICAgICAgICAgdGhpcy5kb21SZWFkeUxpc3RlbmVyID0gKCkgPT4gc3RhcnRFbmdpbmVPbmNlKCk7XG4gICAgICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsIHRoaXMuZG9tUmVhZHlMaXN0ZW5lciwgeyBvbmNlOiB0cnVlIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN0YXJ0RW5naW5lT25jZSgpO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigncHJlcmVuZGVyaW5nY2hhbmdlJywgdGhpcy5wcmVyZW5kZXJMaXN0ZW5lciwgeyBvbmNlOiB0cnVlIH0pO1xuICAgIH0gZWxzZSBpZiAodHlwZW9mIGRvY3VtZW50ICE9PSAndW5kZWZpbmVkJyAmJiBkb2N1bWVudC5yZWFkeVN0YXRlID09PSAnbG9hZGluZycpIHtcbiAgICAgIHRoaXMuZGlzY292ZXJ5LmFybSgpO1xuICAgICAgdGhpcy5uYXZPYnNlcnZlci5zdGFydCgpO1xuICAgICAgdGhpcy5kb21SZWFkeUxpc3RlbmVyID0gKCkgPT4gc3RhcnRFbmdpbmVPbmNlKCk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgdGhpcy5kb21SZWFkeUxpc3RlbmVyLCB7IG9uY2U6IHRydWUgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHN0YXJ0RW5naW5lT25jZSgpO1xuICAgIH1cblxuICAgIHRoaXMubG9nLmluZm8oYEluaXRpYWxpemVkIFN0cmVhbVNoaWVsZCBmb3IgJHt0aGlzLmFkYXB0ZXIuZGlzcGxheU5hbWV9ICgke3RoaXMuZnJhbWVSb2xlfSlgKTtcbiAgfVxuXG4gIGRlc3Ryb3koKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmluaXRpYWxpemVkKSByZXR1cm47XG4gICAgdGhpcy51bmxvYWRpbmcgPSB0cnVlO1xuICAgIHRoaXMuaW5pdGlhbGl6ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVuZ2luZVN0YXJ0ZWQgPSBmYWxzZTtcbiAgICBnbG9iYWxUaGlzLl9fU1RSRUFNU0hJRUxEX0NPTlRFTlRfQUNUSVZFX18gPSBmYWxzZTtcblxuICAgIHRoaXMubmF2T2JzZXJ2ZXI/LnN0b3AoKTtcbiAgICB0aGlzLm5hdk9ic2VydmVyID0gbnVsbDtcbiAgICB0aGlzLmRpc2NvdmVyeT8uZGlzYXJtKCk7XG4gICAgdGhpcy5kaXNjb3ZlcnkgPSBudWxsO1xuICAgIHRoaXMuZW5naW5lPy5jbGVhbnVwKCk7XG4gICAgdGhpcy5lbmdpbmUgPSBudWxsO1xuICAgIHRoaXMuc2V0dGluZ3NNYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgICB0aGlzLmV2ZW50QnVzLmNsZWFyKCk7XG5cbiAgICBpZiAodGhpcy5tZXNzYWdlTGlzdGVuZXIgJiYgdHlwZW9mIGNocm9tZSAhPT0gJ3VuZGVmaW5lZCcgJiYgY2hyb21lLnJ1bnRpbWU/Lm9uTWVzc2FnZSkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY2hyb21lLnJ1bnRpbWUub25NZXNzYWdlLnJlbW92ZUxpc3RlbmVyKHRoaXMubWVzc2FnZUxpc3RlbmVyKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmVcbiAgICAgIH1cbiAgICAgIHRoaXMubWVzc2FnZUxpc3RlbmVyID0gbnVsbDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5kb21SZWFkeUxpc3RlbmVyICYmIHR5cGVvZiBkb2N1bWVudCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCB0aGlzLmRvbVJlYWR5TGlzdGVuZXIpO1xuICAgICAgdGhpcy5kb21SZWFkeUxpc3RlbmVyID0gbnVsbDtcbiAgICB9XG4gICAgaWYgKHRoaXMucHJlcmVuZGVyTGlzdGVuZXIgJiYgdHlwZW9mIGRvY3VtZW50ICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigncHJlcmVuZGVyaW5nY2hhbmdlJywgdGhpcy5wcmVyZW5kZXJMaXN0ZW5lcik7XG4gICAgICB0aGlzLnByZXJlbmRlckxpc3RlbmVyID0gbnVsbDtcbiAgICB9XG4gICAgaWYgKHRoaXMucGFnZUhpZGVMaXN0ZW5lciAmJiB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgdGhpcy5wYWdlSGlkZUxpc3RlbmVyKTtcbiAgICAgIHRoaXMucGFnZUhpZGVMaXN0ZW5lciA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgZ2V0RW5naW5lKCk6IEFkRW5naW5lIHwgbnVsbCB7XG4gICAgcmV0dXJuIHRoaXMuZW5naW5lO1xuICB9XG5cbiAgZ2V0QWRhcHRlcigpOiBTdHJlYW1pbmdQbGF0Zm9ybUFkYXB0ZXIgfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5hZGFwdGVyO1xuICB9XG59XG5cbmlmICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB0eXBlb2YgZG9jdW1lbnQgIT09ICd1bmRlZmluZWQnICYmICFnbG9iYWxUaGlzLl9fU1RSRUFNU0hJRUxEX1RFU1RfTU9ERV9fKSB7XG4gIGNvbnN0IHsgZWxpZ2libGUsIGZyYW1lUm9sZSB9ID0gaXNFbGlnaWJsZUZyYW1lKCk7XG4gIGlmIChlbGlnaWJsZSAmJiAhZ2xvYmFsVGhpcy5fX1NUUkVBTVNISUVMRF9DT05URU5UX0FDVElWRV9fKSB7XG4gICAgZ2xvYmFsVGhpcy5fX1NUUkVBTVNISUVMRF9DT05URU5UX0FDVElWRV9fID0gdHJ1ZTtcbiAgICBjb25zdCBjb250cm9sbGVyID0gbmV3IENvbnRlbnRDb250cm9sbGVyKGZyYW1lUm9sZSk7XG4gICAgY29udHJvbGxlci5pbml0KCkuY2F0Y2goKCkgPT4ge30pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7QUFnQk8sTUFBTSxTQUFTO0FBQUEsSUFDcEIsTUFBTTtBQUFBLElBQ04sbUJBQW1CO0FBQUEsSUFDbkIscUJBQXFCO0FBQUEsSUFDckIsY0FBYztBQUFBLElBQ2QsaUJBQWlCO0FBQUEsSUFDakIsYUFBYTtBQUFBLElBQ2IscUJBQXFCO0FBQUEsSUFDckIsbUJBQW1CO0FBQUEsSUFDbkIsYUFBYTtBQUFBLElBQ2IsWUFBWTtBQUFBLElBQ1osY0FBYztBQUFBLElBQ2QsaUJBQWlCO0FBQUEsSUFDakIsYUFBYTtBQUFBLElBQ2IsT0FBTztBQUFBLEVBQ1Q7QUFFTyxNQUFNLG1CQUE2QyxvQkFBSSxJQUFpQjtBQUFBLElBQzdFLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxJQUNQLE9BQU87QUFBQSxFQUNULENBQUM7QUFFTSxNQUFNLFVBQVU7QUFBQSxJQUNyQixNQUFNO0FBQUEsSUFDTixrQkFBa0I7QUFBQSxJQUNsQixlQUFlO0FBQUEsSUFDZixlQUFlO0FBQUEsSUFDZixnQkFBZ0I7QUFBQSxJQUNoQixPQUFPO0FBQUEsSUFDUCxlQUFlO0FBQUEsSUFDZixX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QUFLLGdCQUFnQjtBQUM1RCxhQUFLLG1CQUFtQjtBQUFBLE1BQzFCO0FBQUEsSUFDRjtBQUFBLElBRUEsWUFBNkI7QUFDM0IsYUFBTyxLQUFLO0FBQUEsSUFDZDtBQUFBLElBRUEsYUFBOEM7QUFDNUMsYUFBTyxLQUFLO0FBQUEsSUFDZDtBQUFBLEVBQ0Y7QUFFQSxNQUFJLE9BQU8sV0FBVyxlQUFlLE9BQU8sYUFBYSxlQUFlLENBQUMsV0FBVyw0QkFBNEI7QUFDOUcsVUFBTSxFQUFFLFVBQVUsVUFBVSxJQUFJLGdCQUFnQjtBQUNoRCxRQUFJLFlBQVksQ0FBQyxXQUFXLGlDQUFpQztBQUMzRCxpQkFBVyxrQ0FBa0M7QUFDN0MsWUFBTSxhQUFhLElBQUksa0JBQWtCLFNBQVM7QUFDbEQsaUJBQVcsS0FBSyxFQUFFLE1BQU0sTUFBTTtBQUFBLE1BQUMsQ0FBQztBQUFBLElBQ2xDO0FBQUEsRUFDRjsiLAogICJuYW1lcyI6IFsiQURfSU5ESUNBVE9SX1NFTEVDVE9SUyIsICJTS0lQX0JVVFRPTl9TRUxFQ1RPUlMiLCAiTElWRV9TRUxFQ1RPUlMiLCAiUExBWUVSX0NPTlRBSU5FUlMiLCAiQURfSU5ESUNBVE9SX1NFTEVDVE9SUyIsICJTS0lQX0JVVFRPTl9TRUxFQ1RPUlMiLCAiTElWRV9TRUxFQ1RPUlMiLCAiUExBWUVSX0NPTlRBSU5FUlMiLCAiQURfSU5ESUNBVE9SX1NFTEVDVE9SUyIsICJTS0lQX0JVVFRPTl9TRUxFQ1RPUlMiLCAiTElWRV9TRUxFQ1RPUlMiLCAiUExBWUVSX0NPTlRBSU5FUlMiLCAiQURfSU5ESUNBVE9SX1NFTEVDVE9SUyIsICJQTEFZRVJfQ09OVEFJTkVSUyIsICJBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTIiwgIlNLSVBfQURfU0VMRUNUT1JTIiwgIkxJVkVfU0VMRUNUT1JTIiwgIlBMQVlFUl9DT05UQUlORVJTIiwgIkFEX0lORElDQVRPUl9TRUxFQ1RPUlMiLCAiU0tJUF9CVVRUT05fU0VMRUNUT1JTIiwgIkxJVkVfU0VMRUNUT1JTIiwgIlNLSVBfQlVUVE9OX1NFTEVDVE9SUyIsICJQTEFZRVJfQ09OVEFJTkVSUyIsICJBRF9JTkRJQ0FUT1JfU0VMRUNUT1JTIiwgIlNLSVBfQlVUVE9OX1NFTEVDVE9SUyIsICJMSVZFX1NFTEVDVE9SUyJdCn0K
