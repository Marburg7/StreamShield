/**
 * StreamShield — Core Shared Types & Interfaces
 */

export type PlatformId =
  | 'youtube'
  | 'primevideo'
  | 'jiohotstar'
  | 'netflix'
  | 'sonyliv'
  | 'zee5'
  | 'hulu'
  | 'disneyplus'
  | 'generic';

export type EngineState =
  | 'IDLE'
  | 'PLATFORM_DETECTED'
  | 'PLAYER_INITIALIZING'
  | 'PLAYER_READY'
  | 'CONTENT_PLAYING'
  | 'AD_DETECTED'
  | 'AD_WAITING_FOR_SKIP'
  | 'AD_SKIP_AVAILABLE'
  | 'AD_HANDLING'
  | 'AD_HANDLED'
  | 'AD_COMPLETED'
  | 'CONTENT_RESUMED'
  | 'UNSUPPORTED'
  | 'ERROR';

export type AdAction =
  | 'NONE'
  | 'WAITING_FOR_SKIP'
  | 'CLICKING_SKIP'
  | 'SKIP_VERIFIED'
  | 'FAST_FORWARDED'
  | 'MUTED'
  | 'SKIP_AND_MUTE'
  | 'UNHANDLED'
  | 'UNSUPPORTED'
  | 'RESTORED';

export type AdType =
  | 'UNKNOWN'
  | 'PRE_ROLL'
  | 'MID_ROLL'
  | 'POST_ROLL'
  | 'SKIPPABLE'
  | 'NON_SKIPPABLE'
  | 'LIVE_BREAK'
  | 'BUMPER'
  | 'SSAI';

export type DeliveryMechanism = 'client-dom' | 'ima' | 'ssai' | 'text-track' | 'unknown';

export interface PlatformCapabilities {
  readonly supportsSkipClick: boolean;
  readonly supportsMuteFallback: boolean;
  readonly supportsSpeedUp: boolean;
  readonly supportsLiveDetection: boolean;
  readonly drmProtected: boolean;
  readonly ssaiPossible: boolean;
  readonly supportedMechanisms: readonly string[];
}

export interface PlatformDefinition {
  readonly id: PlatformId;
  readonly name: string;
  readonly shortName: string;
  readonly hostPatterns: readonly string[];
  readonly capabilities: PlatformCapabilities;
  readonly limitations: readonly string[];
}

export interface AdState {
  isAd: boolean;
  adType: AdType;
  skippable: boolean;
  skipAvailable: boolean;
  skipControl: HTMLElement | null;
  countdownSeconds: number | null;
  durationSeconds: number | null;
  adPodIndex: number | null;
  adPodTotal: number | null;
  isLiveStream: boolean;
  adMarkerId: string | null;
  deliveryMechanism: DeliveryMechanism;
  supported: boolean;
  unsupportedReason?: string | null;
  reason: string | null;
}

export interface AdHandleIntent {
  action: 'skip' | 'speedup' | 'mute';
  rate?: number;
  playerManager: PlayerManagerApi;
  config: EffectivePlatformConfig;
}

export interface AdHandlingResult {
  handled: boolean;
  mechanism: 'skip-click' | 'speed-up' | 'mute' | 'none';
  actionTaken: AdAction;
  skipClicked: boolean;
  muted: boolean;
  accelerated: boolean;
  rateApplied?: number;
  unsupported?: boolean;
  reason?: string;
}

export interface StreamingPlatformAdapter {
  readonly platformId: PlatformId;
  readonly displayName: string;
  readonly capabilities: PlatformCapabilities;
  readonly limitations: readonly string[];
  isSupported(): boolean;
  initialize(): Promise<void> | void;
  discoverPlayer(): HTMLMediaElement | null;
  getPlayerContainer(video?: HTMLMediaElement | null): HTMLElement | null;
  detectAdState(video?: HTMLMediaElement | null, container?: HTMLElement | null): AdState;
  handleAd(adState?: AdState, intent?: AdHandleIntent): Promise<AdHandlingResult> | AdHandlingResult;
  handleAdEnd?(video?: HTMLMediaElement | null, container?: HTMLElement | null): void;
  onNavigate?(): void;
  getObserverConfig?(): MutationObserverInit;
  cleanup(): void;
}

export interface PlatformUserConfig {
  enabled: boolean;
  autoHandle: boolean;
  autoSkip: boolean;
  muteFallback: boolean;
  speedUpFallback: boolean;
}

export interface StreamShieldSettings {
  settingsVersion?: number;
  enabled: boolean;
  autoHandle: boolean;
  autoSkip: boolean;
  muteFallback: boolean;
  speedUpFallback: boolean;
  speedUpRate: number;
  showOverlay: boolean;
  notificationsEnabled: boolean;
  respectLiveStreams: boolean;
  skipDelayMs: number;
  debugLogging: boolean;
  platforms: Record<PlatformId, PlatformUserConfig>;
}

export interface EffectivePlatformConfig {
  platformId: PlatformId;
  platformName: string;
  enabled: boolean;
  autoHandle: boolean;
  autoSkip: boolean;
  muteFallback: boolean;
  speedUpFallback: boolean;
  speedUpRate: number;
  showOverlay: boolean;
  notificationsEnabled: boolean;
  respectLiveStreams: boolean;
  skipDelayMs: number;
  debugLogging: boolean;
  capabilities: PlatformCapabilities;
  limitations: readonly string[];
}

export type AdEventKind =
  | 'AD_DETECTED'
  | 'AD_SKIPPED'
  | 'AD_HANDLED_OTHER'
  | 'AD_NOT_HANDLED'
  | 'TIME_SAVED_ADJUST';

export interface AdEventRecord {
  kind: AdEventKind;
  platformId: PlatformId;
  platformName: string;
  adType?: AdType;
  mechanism?: 'skip-click' | 'speed-up' | 'mute' | 'none';
  estimatedSavedSeconds?: number;
  reason?: string;
  timestamp: number;
}

export interface PlatformStats {
  detected: number;
  skipped: number;
  handledOther: number;
  notHandled: number;
  muted: number;
  fastForwarded: number;
  estimatedTimeSavedSeconds: number;
}

export interface StreamShieldStats {
  adsDetected: number;
  adsSkipped: number;
  adsHandledOther: number;
  adsNotHandled: number;
  adsMuted: number;
  adsFastForwarded: number;
  estimatedTimeSavedSeconds: number;
  byPlatform: Partial<Record<PlatformId, PlatformStats>>;
  lastEvent: AdEventRecord | null;
  updatedAt: number;
}

export interface TabStatusSnapshot {
  platformId: PlatformId;
  platformName: string;
  hostname: string;
  frameRole: 'top' | 'iframe';
  enabled: boolean;
  platformSupported: boolean;
  state: EngineState;
  playerDetected: boolean;
  adActive: boolean;
  action: AdAction;
  adInfo: {
    adType: AdType;
    skippable: boolean;
    skipAvailable: boolean;
    countdownSeconds: number | null;
    durationSeconds: number | null;
    adPodIndex: number | null;
    adPodTotal: number | null;
    isLiveStream: boolean;
    deliveryMechanism: DeliveryMechanism;
    supported: boolean;
    unsupportedReason?: string | null;
    reason: string | null;
  } | null;
  capabilities: PlatformCapabilities;
  limitations: readonly string[];
  playbackRestorable: boolean;
  lastEvent: AdEventRecord | null;
  debugTail?: DebugLogEntry[];
  updatedAt: number;
}

export interface PlaybackSnapshot {
  muted: boolean;
  volume: number;
  playbackRate: number;
  capturedAt: number;
}

export interface PlayerManagerApi {
  capture(video: HTMLMediaElement | null): PlaybackSnapshot | null;
  applyMute(video: HTMLMediaElement | null): boolean;
  applySpeedUp(video: HTMLMediaElement | null, targetRate: number): boolean;
  restore(video: HTMLMediaElement | null): boolean;
  hasSnapshot(): boolean;
  isUserMuteOverridden(): boolean;
  getState(): {
    hasSnapshot: boolean;
    appliedMute: boolean;
    appliedSpeedUp: boolean;
    appliedRate: number | null;
    userOverrodeMute: boolean;
    snapshot: PlaybackSnapshot | null;
  };
  dispose(video: HTMLMediaElement | null): void;
}

export interface DebugLogEntry {
  ts: number;
  level: 'debug' | 'info' | 'warn' | 'error';
  scope: string;
  message: string;
}
