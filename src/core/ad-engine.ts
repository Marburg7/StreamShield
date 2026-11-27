/**
 * StreamShield — Centralized Ad Detection & Handling Engine
 */
import { ACTIONS, AD_TYPES, STATES } from '../shared/constants';
import type {
  AdAction,
  AdEventRecord,
  AdHandlingResult,
  AdState,
  EffectivePlatformConfig,
  PlaybackSnapshot,
  StreamingPlatformAdapter,
  TabStatusSnapshot
} from '../shared/types';
import { getDebugLogs, createLogger, type ScopedLogger } from '../utils/logger';
import { isButtonActionable } from '../utils/dom';
import { createTimerRegistry, throttle, type CancellableFn, type TimerRegistry } from '../utils/timing';
import { AdStateMachine, type EngineEventMap } from './ad-state-machine';
import type { EventBus } from './event-bus';
import { OverlayController } from './overlay';
import { PlayerManager } from './player-manager';

const ACTIVE_AD_POLL_MS = 250;
const IDLE_WATCHDOG_MS = 1500;
const MUTATION_THROTTLE_MS = 100;
const AD_END_CONFIRM_MS = 280;
const SKIP_VERIFY_TIMEOUT_MS = 2200;
const MAX_CREDIBLE_SAVED_SECONDS = 240;
const SPEED_STABLE_HEAL_MS = 3000;
const SPEED_REPROBE_COOLDOWN_MS = 10000;
const MAX_SPEED_REJECTION_ROUNDS = 4;

interface PendingSkipInfo {
  clickedAt: number;
  buttonRef: HTMLElement | null;
  remainingBeforeSkip: number | null;
  retries: number;
  disappeared: boolean;
}

interface AdSession {
  id: string;
  adPodIndex: number | null;
  adPodTotal: number | null;
  adMarkerId: string | null;
  startedAt: number;
  lastCountdownSeconds: number | null;
  maxVideoTimeSeen: number;
  videoSrc: string;
  detectedReported: boolean;
  finalized: boolean;
  pendingSkip: PendingSkipInfo | null;
  skipAttemptCount: number;
  lastSkipAttemptAt: number;
  skipFailed: boolean;
  muted: boolean;
  accelerated: boolean;
  speedUpStartedAt: number;
  speedUpRate: number;
  targetSpeedRate: number;
  stableWorkingRate: number | null;
  speedStableSince: number;
  lastConfigSpeedRate: number;
  rateResetCount: number;
  speedFailCount: number;
  speedUpRejected: boolean;
  speedRejectedAt: number;
  speedRejectionRounds: number;
  lastBoostAt: number;
  lastBoostTargetTime: number;
  seekRevertCount: number;
  seekBoostRejected: boolean;
}

export interface AdEngineOptions {
  adapter: StreamingPlatformAdapter;
  eventBus: EventBus<EngineEventMap>;
  config: EffectivePlatformConfig;
  frameRole?: 'top' | 'iframe';
  hostname?: string;
}

export class AdEngine {
  private readonly adapter: StreamingPlatformAdapter;
  private readonly eventBus: EventBus<EngineEventMap>;
  private readonly log: ScopedLogger;
  private readonly timers: TimerRegistry;
  private readonly fsm: AdStateMachine;
  private readonly playback: PlayerManager;
  private readonly overlay: OverlayController;
  private readonly throttledEvaluate: CancellableFn<() => void>;
  private readonly frameRole: 'top' | 'iframe';
  private readonly hostname: string;

  private config: EffectivePlatformConfig;
  private started = false;
  private destroyed = false;
  private videoEl: HTMLMediaElement | null = null;
  private containerEl: HTMLElement | null = null;
  private playerObserver: MutationObserver | null = null;
  private videoCleanups: Array<() => void> = [];
  private adWatchdogId: ReturnType<typeof setInterval> | null = null;
  private pendingSkipTimerId: ReturnType<typeof setTimeout> | null = null;
  private skipVerifyTimerId: ReturnType<typeof setTimeout> | null = null;
  private pendingEndTimerId: ReturnType<typeof setTimeout> | null = null;
  private consecutiveErrors = 0;

  private session: AdSession | null = null;
  private lastAction: AdAction = ACTIONS.NONE;
  private lastAdInfo: TabStatusSnapshot['adInfo'] = null;
  private lastStatusHash = '';
  private lastEventSummary: AdEventRecord | null = null;
  private postAdAudioGuard: { snapshot: PlaybackSnapshot; expiresAt: number } | null = null;
  private postAdGuardTimerIds: Array<ReturnType<typeof setTimeout>> = [];

  constructor(options: AdEngineOptions) {
    this.adapter = options.adapter;
    this.eventBus = options.eventBus;
    this.config = options.config;
    this.frameRole = options.frameRole || 'top';
    this.hostname = options.hostname || '';
    this.log = createLogger(`Engine:${this.adapter.platformId}`);
    this.timers = createTimerRegistry();
    this.fsm = new AdStateMachine(this.eventBus, this.log);
    this.playback = new PlayerManager(this.log);
    this.overlay = new OverlayController();

    this.throttledEvaluate = throttle(() => {
      if (!this.started || this.destroyed) return;
      this.evaluateNow('observer');
    }, MUTATION_THROTTLE_MS);
  }

  start(): void {
    if (this.started || this.destroyed) return;
    this.started = true;
    this.log.info('Starting AdEngine');
    this.fsm.transition(STATES.PLATFORM_DETECTED, { platformId: this.adapter.platformId });

    try {
      const maybePromise = this.adapter.initialize();
      if (maybePromise && typeof (maybePromise as Promise<void>).catch === 'function') {
        (maybePromise as Promise<void>).catch((err) => this.handleError('Async adapter init failed', err));
      }
    } catch (err) {
      this.handleError('Adapter initialization failed', err);
      return;
    }

    this.syncPlayer();
    this.evaluateNow('start');
    this.timers.setInterval(() => {
      if (!this.started || this.destroyed) return;
      if (typeof document !== 'undefined' && document.hidden && !this.fsm.isAdActive()) return;
      this.evaluateNow('watchdog');
    }, IDLE_WATCHDOG_MS);

    this.emitStatus(true);
  }

  updateConfig(nextConfig: EffectivePlatformConfig): void {
    const wasEnabled = this.config.enabled;
    this.config = nextConfig;
    this.log.debug('Engine config updated', { enabled: nextConfig.enabled, autoHandle: nextConfig.autoHandle });

    if (wasEnabled && !nextConfig.enabled) {
      this.playback.restore(this.videoEl);
      this.overlay.hide();
      this.clearAdTimers();
      if (this.session && !this.session.finalized) {
        this.finalizeCurrentSession('disabled-by-user');
      }
      if (this.fsm.isAdActive()) {
        this.fsm.transition(STATES.AD_COMPLETED, { reason: 'disabled' });
        this.fsm.transition(STATES.CONTENT_RESUMED, { reason: 'disabled' });
        this.fsm.transition(STATES.CONTENT_PLAYING, { reason: 'disabled' });
      }
      this.lastAction = ACTIONS.NONE;
      this.emitStatus(true);
    } else if (!wasEnabled && nextConfig.enabled && this.started) {
      this.evaluateNow('config-reenabled');
    } else if (!nextConfig.showOverlay) {
      this.overlay.hide();
    }
  }

  evaluateNow(trigger = 'manual'): void {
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

    let adState: AdState;
    try {
      adState = this.adapter.detectAdState(this.videoEl, this.containerEl);
      this.consecutiveErrors = 0;
    } catch (err) {
      this.handleError('detectAdState failed', err);
      return;
    }

    if (this.fsm.getState() === STATES.PLAYER_INITIALIZING) {
      if (this.isMediaReady(this.videoEl)) {
        this.fsm.transition(STATES.PLAYER_READY);
      } else if (!adState.isAd) {
        this.fsm.transition(STATES.PLAYER_READY);
      }
    } else if (this.fsm.getState() === STATES.ERROR) {
      // Automatic recovery from transient adapter errors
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

  private syncPlayer(): boolean {
    if (this.destroyed) return false;

    let video: HTMLMediaElement | null = null;
    try {
      video = this.adapter.discoverPlayer();
    } catch (err) {
      this.handleError('discoverPlayer failed', err);
      return false;
    }

    if (!video || !video.isConnected) {
      if (this.videoEl) {
        this.detachObservers();
        if (this.session && !this.session.finalized) {
          this.finalizeCurrentSession('player-disconnected');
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
        this.fsm.reset('player-lost');
        this.fsm.transition(STATES.PLATFORM_DETECTED);
        this.emitStatus(true);
      }
      return false;
    }

    const container = this.adapter.getPlayerContainer(video) || video.parentElement;
    const changed = this.videoEl !== video || this.containerEl !== container;

    if (changed) {
      this.log.info('Attached to active player instance');
      // Restore old <video> media properties WITHOUT wiping the snapshot so the incoming feature <video>
      // also receives audio/speed restoration once the ad finishes or switches players (e.g. Hotstar dual-video)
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

  private isMediaReady(video: HTMLMediaElement | null): boolean {
    if (!video) return false;
    return video.readyState >= 1 || Boolean(video.currentSrc || video.src);
  }

  private attachObservers(video: HTMLMediaElement, container: HTMLElement | null): void {
    if (typeof MutationObserver === 'function' && container && container.isConnected) {
      const obsConfig: MutationObserverInit = this.adapter.getObserverConfig
        ? this.adapter.getObserverConfig()
        : {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'hidden', 'disabled', 'aria-hidden', 'data-ad-state']
          };

      this.playerObserver = new MutationObserver(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        this.throttledEvaluate();
      });

      try {
        this.playerObserver.observe(container, obsConfig);
      } catch (err) {
        this.log.warn('Failed attaching MutationObserver', err);
      }
    }

    if (typeof video.addEventListener === 'function') {
      const events = ['play', 'playing', 'loadedmetadata', 'loadeddata', 'canplay', 'durationchange', 'emptied', 'ended'];
      const handler = () => this.throttledEvaluate();
      for (const evt of events) {
        video.addEventListener(evt, handler, { passive: true });
        this.videoCleanups.push(() => {
          try {
            video.removeEventListener(evt, handler);
          } catch {
            // Detached
          }
        });
      }

      // Listen to TextTrack cues when available (useful for SCTE-35/VTTCue SSAI ad metadata)
      try {
        if (video.textTracks && typeof video.textTracks.addEventListener === 'function') {
          video.textTracks.addEventListener('change', handler);
          this.videoCleanups.push(() => {
            try {
              video.textTracks.removeEventListener('change', handler);
            } catch {
              // Ignore
            }
          });
        }
      } catch {
        // Ignore inaccessible cross-origin TextTrackList
      }
    }
  }

  private detachObservers(): void {
    if (this.playerObserver) {
      try {
        this.playerObserver.disconnect();
      } catch {
        // Ignore
      }
      this.playerObserver = null;
    }
    for (const fn of this.videoCleanups) fn();
    this.videoCleanups = [];
  }

  private startAdWatchdog(): void {
    if (this.adWatchdogId !== null) return;
    this.adWatchdogId = this.timers.setInterval(() => {
      if (!this.started || this.destroyed) return;
      this.evaluateNow('ad-watchdog');
    }, ACTIVE_AD_POLL_MS);
  }

  private clearAdTimers(): void {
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

  private isNewAdSegmentInPod(current: AdSession, adState: AdState): boolean {
    if (current.finalized) return true;

    // 1. Explicit pod index advance (e.g., 1 of 2 -> 2 of 2)
    if (adState.adPodIndex !== null && current.adPodIndex !== null && adState.adPodIndex !== current.adPodIndex) {
      return true;
    }

    // 2. Explicit ad marker change
    if (adState.adMarkerId && current.adMarkerId && adState.adMarkerId !== current.adMarkerId) {
      return true;
    }

    // 3. Pending skip verification followed by brand new skip button or countdown jump-back
    if (current.pendingSkip) {
      const btnChanged = adState.skipControl && current.pendingSkip.buttonRef && adState.skipControl !== current.pendingSkip.buttonRef;
      const countdownReset =
        adState.countdownSeconds !== null &&
        current.lastCountdownSeconds !== null &&
        adState.countdownSeconds > current.lastCountdownSeconds + 3;
      const buttonReappearedAfterDisappearing = current.pendingSkip.disappeared && adState.skipAvailable;
      if (btnChanged || countdownReset || buttonReappearedAfterDisappearing) {
        return true;
      }
    }

    // 4. Countdown jumped significantly upward (second unskippable ad in a pod)
    if (
      adState.countdownSeconds !== null &&
      current.lastCountdownSeconds !== null &&
      adState.countdownSeconds > current.lastCountdownSeconds + 4
    ) {
      return true;
    }

    // 5. Video source changed mid-pod or video time reset back to start after playing > 3s
    const srcNow = this.videoEl?.currentSrc || this.videoEl?.src || '';
    if (srcNow && current.videoSrc && srcNow !== current.videoSrc) {
      return true;
    }
    const timeNow = this.videoEl?.currentTime ?? 0;
    if (timeNow < 1.2 && current.maxVideoTimeSeen > 3.5) {
      return true;
    }

    return false;
  }

  private processActiveAd(adState: AdState, _trigger: string): void {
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

    // Verify existing pending skip if one is in flight (don't mark disappeared while skip UI remains unlocked)
    if (this.session && !this.session.finalized && this.session.pendingSkip) {
      const pSkip = this.session.pendingSkip;
      if (
        !adState.skipAvailable &&
        (!pSkip.buttonRef || !pSkip.buttonRef.isConnected || !isButtonActionable(pSkip.buttonRef))
      ) {
        pSkip.disappeared = true;
      }
    }

    const startFresh = !this.session || this.isNewAdSegmentInPod(this.session, adState);
    if (startFresh) {
      if (this.session && !this.session.finalized) {
        // Previous ad in pod finished -> record accurate outcome before starting next ad
        this.finalizeCurrentSession('pod-transition');
        this.fsm.transition(STATES.AD_COMPLETED, { reason: 'pod-transition' });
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
        videoSrc: this.videoEl?.currentSrc || this.videoEl?.src || '',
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
        targetSpeedRate: Math.min(16.0, this.config.speedUpRate),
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

    const session = this.session!;
    if (adState.countdownSeconds !== null) {
      session.lastCountdownSeconds = adState.countdownSeconds;
    }
    if (this.videoEl && Number.isFinite(this.videoEl.currentTime)) {
      session.maxVideoTimeSeen = Math.max(session.maxVideoTimeSeen, this.videoEl.currentTime);
    }

    if (!session.detectedReported) {
      session.detectedReported = true;
      this.emitAdEvent({
        kind: 'AD_DETECTED',
        platformId: this.adapter.platformId,
        platformName: this.adapter.displayName,
        adType: adState.adType,
        timestamp: Date.now()
      });
    }

    // Handle pending skip verification & fast fallback when YouTube ignores synthetic isTrusted=false clicks
    if (session.pendingSkip && !session.pendingSkip.disappeared) {
      const elapsed = Date.now() - session.pendingSkip.clickedAt;
      const isDedicatedAd = Boolean(this.videoEl && this.isDedicatedYouTubeAdStream(this.videoEl, adState));
      const maxRetries = isDedicatedAd ? 6 : 2;
      if (adState.skipAvailable && elapsed >= 140) {
        if (session.pendingSkip.retries < maxRetries && this.config.autoSkip) {
          session.pendingSkip.retries += 1;
          session.pendingSkip.clickedAt = Date.now();
          this.log.debug('Skip button still present; retrying click and advancing dedicated ad stream if eligible');
          this.runAdapterSyncOrAsync(adState, 'skip', () => {});
          if (this.videoEl && isDedicatedAd && this.isMediaPipelinePrimed(this.videoEl)) {
            this.advanceYouTubeAdToEnd(this.videoEl);
          }
        } else if (elapsed >= SKIP_VERIFY_TIMEOUT_MS) {
          this.log.warn('Skip button did not dismiss ad; clearing pending skip and falling back');
          session.pendingSkip = null;
          session.skipFailed = true;
        }
      }
    }

    // Update FSM state accurately
    if (!adState.supported && !adState.skipAvailable && !this.config.muteFallback) {
      this.fsm.transition(STATES.UNSUPPORTED, { reason: adState.unsupportedReason || 'unsupported-delivery' });
      this.lastAction = ACTIONS.UNSUPPORTED;
      if (this.config.showOverlay) {
        this.overlay.show(this.containerEl, {
          message: adState.unsupportedReason || 'Ad cannot be skipped',
          countdownSeconds: adState.countdownSeconds,
          variant: 'unsupported'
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

  private isPromiseLike<T>(val: T | Promise<T>): val is Promise<T> {
    return Boolean(val && typeof (val as Promise<T>).then === 'function');
  }

  private runAdapterSyncOrAsync(
    adState: AdState,
    action: 'skip' | 'speedup' | 'mute',
    onResult: (res: AdHandlingResult | null) => void,
    rateOverride?: number
  ): void {
    let raw: AdHandlingResult | Promise<AdHandlingResult>;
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
      raw
        .then((resolved) => onResult(resolved))
        .catch((err) => {
          this.log.warn(`Async adapter handleAd(${action}) failed`, err);
          onResult(null);
        });
    } else {
      onResult(raw);
    }
  }

  private executeAdHandling(adState: AdState, session: AdSession): void {
    if (this.destroyed || !this.started || !this.config.enabled || session.finalized) return;

    // Re-sync targetSpeedRate ONLY when the user actively changes Ad Speed-Up in Popup/Settings,
    // never overwriting adaptive DRM step-down (16 -> 8 -> 4 -> 2 -> 1.5) on periodic ticks
    if (session.lastConfigSpeedRate !== this.config.speedUpRate) {
      session.lastConfigSpeedRate = this.config.speedUpRate;
      session.targetSpeedRate = Math.min(16.0, this.config.speedUpRate);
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

    // 1. Native Skip Control (highest priority, allows rapid bounded retries if button was animating)
    const canRetrySkip =
      !session.skipFailed &&
      (session.skipAttemptCount === 0 || (session.skipAttemptCount < 4 && Date.now() - session.lastSkipAttemptAt >= 300));

    if (this.config.autoSkip && adState.skipAvailable && !session.pendingSkip && canRetrySkip) {
      if (this.pendingSkipTimerId === null) {
        this.fsm.transition(STATES.AD_HANDLING, { mechanism: 'skip-click' });
        const delay = Math.max(0, Number(this.config.skipDelayMs) || 0);

        const runSkip = () => {
          this.pendingSkipTimerId = null;
          if (this.destroyed || !this.started || !this.config.enabled || session.finalized) return;
          const remaining = this.computeRemainingSeconds(adState);
          this.lastAction = ACTIONS.CLICKING_SKIP;
          session.skipAttemptCount += 1;
          session.lastSkipAttemptAt = Date.now();
          this.runAdapterSyncOrAsync(adState, 'skip', (res) => {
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
                  message: 'Skipping ad…',
                  variant: 'skipped'
                });
              }
              if (this.skipVerifyTimerId !== null) {
                this.timers.clearTimeout(this.skipVerifyTimerId);
              }
              this.skipVerifyTimerId = this.timers.setTimeout(() => {
                this.skipVerifyTimerId = null;
                if (!this.destroyed && this.started) {
                  this.evaluateNow('skip-verify');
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
        this.fsm.transition(STATES.UNSUPPORTED, { reason: adState.unsupportedReason || 'no-fallback' });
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
        const pod = adState.adPodIndex && adState.adPodTotal ? ` (${adState.adPodIndex}/${adState.adPodTotal})` : '';
        let msg = `Ad detected${pod}`;
        let variant: 'default' | 'skipped' | 'muted' | 'unsupported' = 'default';

        if (session.pendingSkip) {
          msg = 'Skipping ad…';
          variant = 'skipped';
        } else if (adState.skippable && !adState.skipAvailable) {
          msg = session.muted ? `Waiting for skip · Muted${pod}` : `Waiting for skip${pod}`;
          variant = 'muted';
        } else if (session.accelerated && !session.speedUpRejected) {
          const boostActive =
            this.config.speedUpRate > 16 &&
            session.speedUpRate >= 15.5 &&
            !session.seekBoostRejected &&
            session.lastBoostAt > 0;
          const displayRate = boostActive ? this.config.speedUpRate : session.speedUpRate;
          msg = session.muted
            ? `Fast-forwarding ${displayRate}x · Muted${pod}`
            : `Fast-forwarding ${displayRate}x${pod}`;
          variant = 'skipped';
        } else if (session.muted) {
          msg = adState.isLiveStream
            ? 'Live ad break · Muted'
            : session.speedUpRejected
              ? `Ad muted (DRM 1x)${pod}`
              : `Ad muted${pod}`;
          variant = 'muted';
        } else if (!adState.supported) {
          msg = adState.unsupportedReason || 'Unskippable ad';
          variant = 'unsupported';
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
        this.runAdapterSyncOrAsync(adState, 'mute', (res) => {
          if (res?.muted) {
            session.muted = true;
          }
          finalizeFallbackStep();
        });
      } else {
        finalizeFallbackStep();
      }
    };

    // 2. Safe Speed-Up (non-live streams on platforms allowing rate control, never on live SSAI breaks)
    // Adaptively steps down (16 -> 8 -> 4 -> 2 -> 1.5), heals resets once speed stabilizes,
    // ignores MSE rebuffering waits, and re-probes long 120s-200s+ ad breaks after cooldown.
    const now = Date.now();
    const currentRate = this.videoEl?.playbackRate ?? 1;
    const buffering = this.isActivelyBuffering(this.videoEl);
    const remainingSecs = this.computeRemainingSeconds(adState);

    if (
      session.speedUpRejected &&
      !adState.isLiveStream &&
      this.config.speedUpFallback &&
      this.adapter.capabilities.supportsSpeedUp &&
      !buffering &&
      session.speedRejectionRounds < MAX_SPEED_REJECTION_ROUNDS &&
      session.speedRejectedAt > 0 &&
      now - session.speedRejectedAt >= SPEED_REPROBE_COOLDOWN_MS &&
      (remainingSecs === null || remainingSecs >= 8)
    ) {
      session.speedUpRejected = false;
      session.rateResetCount = 0;
      session.speedFailCount = 0;
      session.speedStableSince = 0;
      session.targetSpeedRate = Math.min(
        this.config.speedUpRate,
        session.stableWorkingRate || Math.min(4.0, this.config.speedUpRate)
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
      // If player capped to a slower permitted rate (e.g. 4x or 1.5x) rather than 1.0x, adopt that ceiling
      if (session.rateResetCount >= stepThreshold && currentRate >= 1.4 && currentRate < session.targetSpeedRate - 0.25) {
        session.targetSpeedRate = Math.max(1.5, Math.floor(currentRate * 2) / 2);
      } else if (session.rateResetCount >= stepThreshold && Math.abs(currentRate - 1.0) < 0.1) {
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

    const needsSpeedUp =
      this.config.speedUpFallback &&
      !adState.isLiveStream &&
      !session.speedUpRejected &&
      !buffering &&
      this.adapter.capabilities.supportsSpeedUp &&
      this.isMediaPipelinePrimed(this.videoEl) &&
      (!session.accelerated || rateWasResetByPlayer);

    if (needsSpeedUp) {
      this.runAdapterSyncOrAsync(
        adState,
        'speedup',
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

  private processNoAd(): void {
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

  private confirmAndFinalizeAdEnd(): void {
    if (!this.syncPlayer()) return;

    // Re-check once so rapid pod transitions (Ad 1 -> Ad 2) don't prematurely unmute
    try {
      const recheck = this.adapter.detectAdState(this.videoEl, this.containerEl);
      if (recheck.isAd) {
        this.processActiveAd(recheck, 'end-recheck');
        return;
      }
    } catch {
      // Proceed to cleanup on error
    }

    this.finalizeCurrentSession('ad-ended');
    this.clearAdTimers();

    try {
      this.adapter.handleAdEnd?.(this.videoEl, this.containerEl);
    } catch (err) {
      this.log.warn('Adapter handleAdEnd failed', err);
    }

    const preRestore = this.playback.getRestoreInfo();
    const restored = this.playback.restore(this.videoEl);
    if (preRestore && preRestore.appliedMute && !preRestore.userOverrodeMute && !preRestore.snapshot.muted) {
      this.armPostAdAudioGuard(preRestore.snapshot);
    }
    this.overlay.hide();
    this.lastAdInfo = null;
    this.lastAction = restored ? ACTIONS.RESTORED : ACTIONS.NONE;

    this.fsm.transition(STATES.AD_COMPLETED, { reason: 'ad-ended' });
    this.fsm.transition(STATES.CONTENT_RESUMED);
    this.fsm.transition(STATES.CONTENT_PLAYING);
    this.emitStatus(true);
  }

  private finalizeCurrentSession(reason: string): void {
    const s = this.session;
    if (!s || s.finalized) return;
    s.finalized = true;

    if (s.pendingSkip) {
      const estSaved = this.sanitizeSavedSeconds(s.pendingSkip.remainingBeforeSkip);
      this.fsm.transition(STATES.AD_HANDLED, { mechanism: 'skip-click' });
      this.lastAction = ACTIONS.SKIP_VERIFIED;
      this.emitAdEvent({
        kind: 'AD_SKIPPED',
        platformId: this.adapter.platformId,
        platformName: this.adapter.displayName,
        mechanism: 'skip-click',
        estimatedSavedSeconds: estSaved,
        reason,
        timestamp: Date.now()
      });
      return;
    }

    if (s.accelerated) {
      const elapsedSec = s.speedUpStartedAt > 0 ? (Date.now() - s.speedUpStartedAt) / 1000 : 0;
      const saved = this.sanitizeSavedSeconds(elapsedSec * Math.max(0, s.speedUpRate - 1));
      this.fsm.transition(STATES.AD_HANDLED, { mechanism: 'speed-up' });
      this.emitAdEvent({
        kind: 'AD_HANDLED_OTHER',
        platformId: this.adapter.platformId,
        platformName: this.adapter.displayName,
        mechanism: 'speed-up',
        estimatedSavedSeconds: saved,
        reason,
        timestamp: Date.now()
      });
      return;
    }

    if (s.muted) {
      this.fsm.transition(STATES.AD_HANDLED, { mechanism: 'mute' });
      this.emitAdEvent({
        kind: 'AD_HANDLED_OTHER',
        platformId: this.adapter.platformId,
        platformName: this.adapter.displayName,
        mechanism: 'mute',
        estimatedSavedSeconds: 0,
        reason,
        timestamp: Date.now()
      });
      return;
    }

    // Honest accounting: if neither skipped nor muted nor accelerated, count as NOT handled!
    this.emitAdEvent({
      kind: 'AD_NOT_HANDLED',
      platformId: this.adapter.platformId,
      platformName: this.adapter.displayName,
      mechanism: 'none',
      estimatedSavedSeconds: 0,
      reason,
      timestamp: Date.now()
    });
  }

  private applyHybridSeekBoost(video: HTMLMediaElement, adState: AdState, session: AdSession): void {
    // Native HTMLMediaElement.playbackRate caps at 16x in Chromium; speeds > 16x (20x/25x/30x)
    // apply guarded micro-forward steps on seekable non-DRM VOD ad streams and fall back cleanly to 16x if reverted.
    if (
      !this.config.speedUpFallback ||
      this.config.speedUpRate <= 16 ||
      !session.accelerated ||
      session.speedUpRate < 15.5 ||
      adState.isLiveStream ||
      session.seekBoostRejected ||
      session.pendingSkip ||
      !this.isMediaPipelinePrimed(video) ||
      video.paused ||
      video.ended
    ) {
      return;
    }

    const withKeys = video as HTMLMediaElement & { mediaKeys?: unknown };
    if (withKeys.mediaKeys) {
      session.seekBoostRejected = true;
      return;
    }

    const dur = video.duration;
    if (!Number.isFinite(dur) || dur <= 3 || dur > 600) return;

    const now = Date.now();
    const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;

    // Detect if player/controller rejected the previous forward seek and snapped currentTime back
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

    // Leave final 0.35s so native media playback reaches 'ended' naturally without missing ad-end hooks
    const safeCeiling = Math.min(dur - 0.35, seekableEnd - 0.15);
    if (cur >= safeCeiling - 0.15) return;

    const effectiveWindowMs = Math.min(500, dtMs);
    const extraSec = (this.config.speedUpRate - session.speedUpRate) * (effectiveWindowMs / 1000);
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

  private clearPostAdAudioGuard(): void {
    this.postAdAudioGuard = null;
    for (const tid of this.postAdGuardTimerIds) {
      this.timers.clearTimeout(tid);
    }
    this.postAdGuardTimerIds = [];
  }

  private applyPostAdAudioGuardIfNeeded(video: HTMLMediaElement | null): void {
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

  private armPostAdAudioGuard(snapshot: PlaybackSnapshot): void {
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

  private isMediaPipelinePrimed(video: HTMLMediaElement | null): boolean {
    if (!video) return false;
    if (!video.currentSrc) return true; // DOM/test mock without live MSE pipeline
    if (video.readyState >= 2 || video.currentTime > 0.05) return true;
    try {
      return Boolean(video.buffered && video.buffered.length > 0);
    } catch {
      return true;
    }
  }

  private isActivelyBuffering(video: HTMLMediaElement | null): boolean {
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
      return ahead < 1.0;
    } catch {
      return false;
    }
  }

  private isDedicatedYouTubeAdStream(video: HTMLMediaElement, adState: AdState): boolean {
    if (this.adapter.platformId !== 'youtube' || adState.isLiveStream) return false;
    const dur = video.duration;
    if (!Number.isFinite(dur) || dur <= 1.5) return false;
    if (dur <= 300) return true;
    const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    if (adState.countdownSeconds !== null && Math.abs(dur - cur - adState.countdownSeconds) <= 12) {
      return true;
    }
    return dur <= 600 && cur < 60 && Boolean(this.containerEl?.classList?.contains('ad-showing'));
  }

  private advanceYouTubeAdToEnd(video: HTMLMediaElement): void {
    const dur = video.duration;
    if (!Number.isFinite(dur) || dur <= 1.5) return;
    const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    if (cur >= dur - 0.1) return;
    try {
      video.currentTime = dur;
    } catch {
      // Ignore direct duration seek rejection
    }
    // If MSE clamped or ignored seeking past seekable.end, fall back to seekable end / dur - 0.1
    if (video.currentTime < dur - 0.5) {
      try {
        const seekEnd =
          video.seekable && video.seekable.length > 0
            ? video.seekable.end(video.seekable.length - 1)
            : Math.max(0, dur - 0.1);
        if (Number.isFinite(seekEnd) && seekEnd > video.currentTime + 0.25) {
          video.currentTime = Math.min(dur, seekEnd);
        }
      } catch {
        // Ignore seek rejection
      }
    }
  }

  private computeRemainingSeconds(adState: AdState): number | null {
    if (adState.countdownSeconds !== null && Number.isFinite(adState.countdownSeconds) && adState.countdownSeconds >= 0) {
      return adState.countdownSeconds;
    }
    if (
      this.videoEl &&
      Number.isFinite(this.videoEl.duration) &&
      this.videoEl.duration > 0 &&
      this.videoEl.duration < 600 &&
      Number.isFinite(this.videoEl.currentTime)
    ) {
      return Math.max(0, this.videoEl.duration - this.videoEl.currentTime);
    }
    if (adState.durationSeconds !== null && Number.isFinite(adState.durationSeconds)) {
      return adState.durationSeconds;
    }
    return null;
  }

  private sanitizeSavedSeconds(val: number | null | undefined): number {
    if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) return 0;
    return Math.min(MAX_CREDIBLE_SAVED_SECONDS, Math.round(val));
  }

  private handleError(label: string, err: unknown): void {
    this.consecutiveErrors += 1;
    this.log.warn(label, err);
    if (this.consecutiveErrors >= 3) {
      this.playback.restore(this.videoEl);
      this.overlay.hide();
      this.fsm.transition(STATES.ERROR, { message: label });
      this.emitStatus(true);
    }
  }

  private emitAdEvent(record: AdEventRecord): void {
    this.lastEventSummary = record;
    this.eventBus.emit('engine:ad-event', record);
  }

  getStatus(): TabStatusSnapshot {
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
      debugTail: this.config.debugLogging ? getDebugLogs().slice(-15) : undefined,
      updatedAt: Date.now()
    };
  }

  private emitStatus(force = false): void {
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
      this.eventBus.emit('engine:status', status);
    }
  }

  handleNavigation(): void {
    this.log.info('Handling SPA navigation — resetting player references');
    this.clearAdTimers();
    this.clearPostAdAudioGuard();
    this.throttledEvaluate.cancel();
    if (this.session && !this.session.finalized) {
      this.finalizeCurrentSession('spa-navigation');
    }
    this.detachObservers();
    this.playback.restore(this.videoEl);
    this.overlay.hide();
    this.videoEl = null;
    this.containerEl = null;
    this.session = null;
    this.lastAdInfo = null;
    this.lastAction = ACTIONS.NONE;
    this.fsm.reset('spa-navigation');
    this.fsm.transition(STATES.PLATFORM_DETECTED);

    try {
      this.adapter.onNavigate?.();
    } catch (err) {
      this.log.warn('Adapter onNavigate failed', err);
    }

    this.syncPlayer();
    this.emitStatus(true);
  }

  cleanup(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.started = false;
    this.clearAdTimers();
    this.clearPostAdAudioGuard();
    this.timers.clearAll();
    this.throttledEvaluate.cancel();
    if (this.session && !this.session.finalized) {
      this.finalizeCurrentSession('cleanup');
    }
    this.detachObservers();
    this.playback.dispose(this.videoEl);
    this.overlay.destroy();
    try {
      this.adapter.cleanup();
    } catch (err) {
      this.log.warn('Adapter cleanup failed', err);
    }
    this.videoEl = null;
    this.containerEl = null;
    this.session = null;
    this.fsm.reset('cleanup');
  }

  getStateMachine(): AdStateMachine {
    return this.fsm;
  }

  getPlayerManager(): PlayerManager {
    return this.playback;
  }
}
