/**
 * StreamShield — Shared Constants, Enums, Platform Capabilities & Documented Limitations
 */
import type {
  AdAction,
  AdType,
  EngineState,
  PlatformDefinition,
  PlatformId,
  PlatformUserConfig,
  StreamShieldSettings,
  StreamShieldStats
} from './types';

export const EXTENSION_VERSION = '1.0.0';

export const STATES = {
  IDLE: 'IDLE',
  PLATFORM_DETECTED: 'PLATFORM_DETECTED',
  PLAYER_INITIALIZING: 'PLAYER_INITIALIZING',
  PLAYER_READY: 'PLAYER_READY',
  CONTENT_PLAYING: 'CONTENT_PLAYING',
  AD_DETECTED: 'AD_DETECTED',
  AD_WAITING_FOR_SKIP: 'AD_WAITING_FOR_SKIP',
  AD_SKIP_AVAILABLE: 'AD_SKIP_AVAILABLE',
  AD_HANDLING: 'AD_HANDLING',
  AD_HANDLED: 'AD_HANDLED',
  AD_COMPLETED: 'AD_COMPLETED',
  CONTENT_RESUMED: 'CONTENT_RESUMED',
  UNSUPPORTED: 'UNSUPPORTED',
  ERROR: 'ERROR'
} as const satisfies Record<EngineState, EngineState>;

export const AD_ACTIVE_STATES: ReadonlySet<EngineState> = new Set<EngineState>([
  STATES.AD_DETECTED,
  STATES.AD_WAITING_FOR_SKIP,
  STATES.AD_SKIP_AVAILABLE,
  STATES.AD_HANDLING,
  STATES.AD_HANDLED,
  STATES.AD_COMPLETED,
  STATES.UNSUPPORTED
]);

export const ACTIONS = {
  NONE: 'NONE',
  WAITING_FOR_SKIP: 'WAITING_FOR_SKIP',
  CLICKING_SKIP: 'CLICKING_SKIP',
  SKIP_VERIFIED: 'SKIP_VERIFIED',
  FAST_FORWARDED: 'FAST_FORWARDED',
  MUTED: 'MUTED',
  SKIP_AND_MUTE: 'SKIP_AND_MUTE',
  UNHANDLED: 'UNHANDLED',
  UNSUPPORTED: 'UNSUPPORTED',
  RESTORED: 'RESTORED'
} as const satisfies Record<AdAction, AdAction>;

export const AD_TYPES = {
  UNKNOWN: 'UNKNOWN',
  PRE_ROLL: 'PRE_ROLL',
  MID_ROLL: 'MID_ROLL',
  POST_ROLL: 'POST_ROLL',
  SKIPPABLE: 'SKIPPABLE',
  NON_SKIPPABLE: 'NON_SKIPPABLE',
  LIVE_BREAK: 'LIVE_BREAK',
  BUMPER: 'BUMPER',
  SSAI: 'SSAI'
} as const satisfies Record<AdType, AdType>;

export const PLATFORMS: Readonly<Record<PlatformId, PlatformDefinition>> = {
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    shortName: 'YouTube',
    hostPatterns: ['youtube.com'],
    capabilities: {
      supportsSkipClick: true,
      supportsMuteFallback: true,
      supportsSpeedUp: true,
      supportsLiveDetection: true,
      drmProtected: false,
      ssaiPossible: true,
      supportedMechanisms: ['Native Skip button click', 'Permitted playback speed-up', 'Audio mute fallback', 'Overlay banner dismissal']
    },
    limitations: [
      'Server-side stitched (SSAI) ads without player skip controls or DOM ad markers cannot be skipped client-side.',
      'Non-skippable bumper/mid-roll ads without skip controls rely on speed-up (if enabled) or mute fallback.'
    ]
  },
  primevideo: {
    id: 'primevideo',
    name: 'Amazon Prime Video',
    shortName: 'Prime Video',
    hostPatterns: ['primevideo.com', 'amazon.com', 'amazon.in', 'amazon.co.uk', 'amazon.de', 'amazon.ca', 'amazon.co.jp'],
    capabilities: {
      supportsSkipClick: true,
      supportsMuteFallback: true,
      supportsSpeedUp: true,
      supportsLiveDetection: true,
      drmProtected: true,
      ssaiPossible: true,
      supportedMechanisms: [
        'Native Skip Ad / Skip Promo click',
        'VOD ad speed-up (with DRM step-down fallback)',
        'Countdown & HUD marker detection',
        'Audio mute fallback'
      ]
    },
    limitations: [
      'Live Prime channels / sports remain strictly at 1.0x with mute fallback only.',
      'DRM-protected mandatory ad breaks attempt permitted speed-up and automatically step down or mute if Widevine clamps playbackRate.',
      'Skip Intro / Skip Recap / Next Up buttons are strictly excluded so main episode navigation is never altered.'
    ]
  },
  jiohotstar: {
    id: 'jiohotstar',
    name: 'JioHotstar',
    shortName: 'JioHotstar',
    hostPatterns: ['hotstar.com', 'jiohotstar.com', 'jiocinema.com'],
    capabilities: {
      supportsSkipClick: true,
      supportsMuteFallback: true,
      supportsSpeedUp: true,
      supportsLiveDetection: true,
      drmProtected: true,
      ssaiPossible: true,
      supportedMechanisms: [
        'Client-side Skip Ad button click',
        'VOD ad speed-up (up to Chrome 16x limit, auto-steps down if DRM clamps)',
        'Live vs VOD differentiation',
        'Audio mute fallback'
      ]
    },
    limitations: [
      'Live sports (e.g., cricket) use Server-Side Ad Insertion (SSAI) and remain strictly at 1.0x with mute fallback only.',
      'VOD ads attempt playbackRate acceleration up to Chrome max (16x) and automatically step down or fall back to mute if Widevine DRM restricts speed changes.',
      'When Hotstar VOD breaks expose no Skip Ad button, StreamShield speeds up (when permitted) and mutes rather than blocking DRM streams.'
    ]
  },
  netflix: {
    id: 'netflix',
    name: 'Netflix',
    shortName: 'Netflix',
    hostPatterns: ['netflix.com'],
    capabilities: {
      supportsSkipClick: true,
      supportsMuteFallback: true,
      supportsSpeedUp: false,
      supportsLiveDetection: false,
      drmProtected: true,
      ssaiPossible: true,
      supportedMechanisms: ['Accessible ad-tier badge detection', 'Native Skip Ad click if exposed', 'Audio mute fallback']
    },
    limitations: [
      'Netflix ad-supported tier uses DRM-enforced commercial breaks that generally do not expose a Skip Ad button.',
      'DRM prevents seeking or playback-rate changes; non-skippable breaks can only be muted and tracked.'
    ]
  },
  sonyliv: {
    id: 'sonyliv',
    name: 'Sony LIV',
    shortName: 'Sony LIV',
    hostPatterns: ['sonyliv.com'],
    capabilities: {
      supportsSkipClick: true,
      supportsMuteFallback: true,
      supportsSpeedUp: true,
      supportsLiveDetection: true,
      drmProtected: true,
      ssaiPossible: true,
      supportedMechanisms: [
        'IMA/VAST Skip Ad click',
        'VOD ad speed-up (with DRM step-down & cooldown recovery)',
        'Countdown & split-HUD detection',
        'Live sports guard (1.0x)',
        'Audio mute fallback'
      ]
    },
    limitations: [
      'Live sports SSAI streams (e.g. cricket/live channels) stay strictly at 1.0x with mute fallback.',
      'VOD ads attempt playbackRate acceleration (up to 16x/30x) and step down or fall back to mute if DRM restricts speed.'
    ]
  },
  zee5: {
    id: 'zee5',
    name: 'ZEE5',
    shortName: 'ZEE5',
    hostPatterns: ['zee5.com'],
    capabilities: {
      supportsSkipClick: true,
      supportsMuteFallback: true,
      supportsSpeedUp: true,
      supportsLiveDetection: true,
      drmProtected: true,
      ssaiPossible: true,
      supportedMechanisms: [
        'IMA/VAST Skip Ad click',
        'VOD ad speed-up (with DRM step-down & cooldown recovery)',
        'Countdown & split-HUD detection',
        'Live TV guard (1.0x)',
        'Audio mute fallback'
      ]
    },
    limitations: [
      'Live TV / channel streams stay strictly at 1.0x with mute fallback.',
      'VOD ads attempt playbackRate acceleration (up to 16x/30x) and step down or fall back to mute if DRM restricts speed.'
    ]
  },
  hulu: {
    id: 'hulu',
    name: 'Hulu',
    shortName: 'Hulu',
    hostPatterns: ['hulu.com'],
    capabilities: {
      supportsSkipClick: true,
      supportsMuteFallback: true,
      supportsSpeedUp: true,
      supportsLiveDetection: true,
      drmProtected: true,
      ssaiPossible: true,
      supportedMechanisms: [
        'AdUnit countdown & pod detection',
        'VOD ad speed-up (with DRM step-down & cooldown recovery)',
        'Native Skip click when exposed',
        'Live TV guard (1.0x)',
        'Audio mute fallback'
      ]
    },
    limitations: [
      'Live TV streams stay strictly at 1.0x with mute fallback.',
      'VOD commercial pods attempt permitted playbackRate acceleration and step down or mute if Widevine enforces 1.0x.'
    ]
  },
  disneyplus: {
    id: 'disneyplus',
    name: 'Disney+',
    shortName: 'Disney+',
    hostPatterns: ['disneyplus.com'],
    capabilities: {
      supportsSkipClick: true,
      supportsMuteFallback: true,
      supportsSpeedUp: false,
      supportsLiveDetection: true,
      drmProtected: true,
      ssaiPossible: true,
      supportedMechanisms: ['Shadow-DOM player UI detection', 'Native Skip Ad click if exposed', 'Audio mute fallback']
    },
    limitations: [
      'Disney+ ad-tier breaks are DRM-protected and rarely expose skip buttons; mute fallback is applied during active ad indicators.'
    ]
  },
  generic: {
    id: 'generic',
    name: 'Generic Video Player',
    shortName: 'Generic',
    hostPatterns: [],
    capabilities: {
      supportsSkipClick: true,
      supportsMuteFallback: true,
      supportsSpeedUp: true,
      supportsLiveDetection: true,
      drmProtected: false,
      ssaiPossible: true,
      supportedMechanisms: [
        'Google IMA / Video.js / JW Player / VAST UI detection',
        'Native Skip Ad click',
        'Non-DRM ad speed-up (up to 16x/30x)',
        'Audio mute fallback'
      ]
    },
    limitations: [
      'Only acts on websites using recognizable ad framework UI or explicit Skip Ad controls.',
      'Custom obfuscated players without standard ad markers are left untouched to avoid false positives.'
    ]
  }
};

export const MESSAGE_TYPES = {
  GET_TAB_STATUS: 'STREAMSHIELD_GET_TAB_STATUS',
  REPORT_STATUS: 'STREAMSHIELD_REPORT_STATUS',
  REPORT_AD_EVENT: 'STREAMSHIELD_REPORT_AD_EVENT',
  GET_SETTINGS: 'STREAMSHIELD_GET_SETTINGS',
  UPDATE_SETTINGS: 'STREAMSHIELD_UPDATE_SETTINGS',
  GET_STATS: 'STREAMSHIELD_GET_STATS',
  RESET_STATS: 'STREAMSHIELD_RESET_STATS',
  REGISTER_CUSTOM_ORIGIN: 'STREAMSHIELD_REGISTER_CUSTOM_ORIGIN',
  UNREGISTER_CUSTOM_ORIGIN: 'STREAMSHIELD_UNREGISTER_CUSTOM_ORIGIN',
  GET_CUSTOM_ORIGINS: 'STREAMSHIELD_GET_CUSTOM_ORIGINS',
  GET_DEBUG_LOGS: 'STREAMSHIELD_GET_DEBUG_LOGS',
  CLEAR_DEBUG_LOGS: 'STREAMSHIELD_CLEAR_DEBUG_LOGS',
  PING_CONTENT: 'STREAMSHIELD_PING_CONTENT',
  FORCE_RESCAN: 'STREAMSHIELD_FORCE_RESCAN'
} as const;

export const STORAGE_KEYS = {
  SETTINGS: 'streamshield_settings_v1',
  STATS: 'streamshield_stats_v1',
  CUSTOM_ORIGINS: 'streamshield_custom_origins_v1'
} as const;

export const CONTENT_SCRIPT_REL_PATH = 'content/content-entry.js';
export const CONTENT_CSS_REL_PATH = 'styles/overlay.css';

export function createDefaultPlatformConfig(): Record<PlatformId, PlatformUserConfig> {
  const out = {} as Record<PlatformId, PlatformUserConfig>;
  (Object.keys(PLATFORMS) as PlatformId[]).forEach((id) => {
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

export function createDefaultSettings(): StreamShieldSettings {
  return {
    settingsVersion: 7,
    enabled: true,
    autoHandle: true,
    autoSkip: true,
    muteFallback: true,
    speedUpFallback: true, // Accelerates non-live ad segments up to Chromium's 16x maximum playbackRate
    speedUpRate: 16.0,
    showOverlay: true,
    notificationsEnabled: false,
    respectLiveStreams: true,
    skipDelayMs: 50,
    debugLogging: false,
    platforms: createDefaultPlatformConfig()
  };
}

export function createDefaultStats(): StreamShieldStats {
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
