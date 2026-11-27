/**
 * StreamShield — Generic Streaming Video Adapter (Lowest-Priority Fallback)
 * Detects standard HTML5 ad SDKs (Google IMA, Video.js, JW Player, VAST UI, Shadow DOM & SCTE-35 cues),
 * supports safe non-DRM ad speed-up (with automatic DRM step-down), Skip Ad clicks, live guards,
 * and mute fallback without interfering with regular HTML5 videos.
 */
import { AD_TYPES } from '../../shared/constants';
import type { AdState } from '../../shared/types';
import {
  findButtonByText,
  findPlayerStageContainer,
  findPrimaryVideo,
  getTextContent,
  parseCountdownSeconds,
  queryAll,
  queryFirstVisible
} from '../../utils/dom';
import {
  BaseStreamingAdapter,
  createIdleAdState,
  detectStandardLiveStream,
  inspectTextTracksForAdCue,
  isSafeAdSkipButton,
  parseAdPodInfo,
  scanOuterStageHud,
  scanPlayerHud
} from '../base-adapter';

const FRAMEWORK_AD_CLASSES = [
  'vjs-ad-playing',
  'vjs-ad-loading',
  'jw-flag-ads',
  'ad-showing',
  'ad-playing',
  'is-ad-playing'
];

const AD_INDICATOR_SELECTORS = [
  '.ima-ad-container',
  '.videoAdUi',
  '.videoAdUiAttribution',
  '.vjs-ad-playing',
  '.jw-flag-ads',
  '[data-ad-playing="true"]',
  '[data-ad-state="playing"]',
  '[data-testid="ad-badge"]',
  '[data-testid="ad-countdown"]',
  '[data-testid="ad-timer"]',
  '.ad-countdown',
  '.ad-timer',
  '.ad-badge',
  '.ad-indicator',
  '[aria-label*="Advertisement" i]'
];

const SKIP_BUTTON_SELECTORS = [
  '.videoAdUiSkipButton',
  '.jw-skip',
  '.vjs-skip-ad-button',
  '[data-testid="skip-ad-button"]',
  '[data-testid="ad-skip-button"]',
  'button[aria-label*="Skip Ad" i]',
  'button[aria-label*="Skip Advertisement" i]',
  'button[class*="skip-ad" i]',
  'button[class*="skipAd" i]'
];

const LIVE_SELECTORS = ['.vjs-live', '.live-badge', '[data-testid="live-badge"]', '[aria-label="LIVE"]'];

export class GenericAdapter extends BaseStreamingAdapter {
  constructor() {
    super('generic', [], true, false);
  }

  override discoverPlayer(): HTMLMediaElement | null {
    if (typeof document === 'undefined') return null;
    const video = findPrimaryVideo(document, true);
    if (!video || !video.isConnected) {
      this.lastVideo = null;
      this.lastContainer = null;
      return null;
    }

    let container: HTMLElement | null = video.parentElement;
    let depth = 0;
    while (container && container.parentElement && container.parentElement !== document.body && depth < 4) {
      const cls = (container.className || '').toString().toLowerCase();
      if (/player|video|media|stage|wrapper|ima|shaka/.test(cls) || (container.id && /player|video/.test(container.id.toLowerCase()))) {
        break;
      }
      container = container.parentElement;
      depth += 1;
    }

    const stage = findPlayerStageContainer(video, 8);
    this.lastVideo = video;
    this.lastContainer =
      (stage && container && stage.contains(container) ? stage : container) || stage || video.parentElement;
    return video;
  }

  override getPlayerContainer(video?: HTMLMediaElement | null): HTMLElement | null {
    const target = video || this.lastVideo;
    if (
      target &&
      target.isConnected &&
      typeof document !== 'undefined' &&
      document.fullscreenElement instanceof HTMLElement &&
      document.fullscreenElement.contains(target)
    ) {
      this.lastContainer = document.fullscreenElement;
      return document.fullscreenElement;
    }
    return super.getPlayerContainer(target);
  }

  override detectAdState(video?: HTMLMediaElement | null, container?: HTMLElement | null): AdState {
    const activeVideo = video || this.lastVideo;
    const rawContainer = container || this.lastContainer;

    if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
      return createIdleAdState();
    }

    const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
    const isLiveStream = detectStandardLiveStream(activeContainer, LIVE_SELECTORS, activeVideo, { pierceShadow: true });

    const hasFrameworkClass = Boolean(
      activeContainer.classList && FRAMEWORK_AD_CLASSES.some((c) => activeContainer.classList.contains(c))
    );

    const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS, true);
    const indicatorVisible = Boolean(indicatorEl);
    const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : '';
    const indicatorHasDetails =
      indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);

    // On generic websites, require CTA+clock, pod+clock, or "Ad · X:XX" — never match a bare "Ad" text word alone
    const hudMatch = !indicatorHasDetails
      ? scanPlayerHud(activeContainer, {
          pierceShadow: true,
          allowStandalonePill: false,
          reasonPrefix: 'generic'
        }) ||
        scanOuterStageHud(activeContainer, {
          pierceShadow: true,
          allowStandalonePill: false,
          reasonPrefix: 'generic'
        })
      : null;

    const cueInfo = inspectTextTracksForAdCue(activeVideo);
    const hasAdUi = hasFrameworkClass || indicatorVisible || Boolean(hudMatch?.matched);

    let skipBtn: HTMLElement | null = null;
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
        [/^skip\s*ads?$/i, /^skip\s*advertisement$/i, /^skip\s*commercial$/i, /^skip$/i],
        undefined,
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

    const effectiveText = indicatorText || hudMatch?.text || '';
    const countdownSeconds = hudMatch?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
    const parsedPod = parseAdPodInfo(effectiveText);
    const podIndex = hudMatch?.podIndex ?? parsedPod.adPodIndex;
    const podTotal = hudMatch?.podTotal ?? parsedPod.adPodTotal;
    const skippable = Boolean(skipBtn) || /\bskip\s+(?:ad\s+)?in\s+\d+/i.test(effectiveText);

    return {
      isAd: true,
      adType: isLiveStream ? AD_TYPES.LIVE_BREAK : (skippable ? AD_TYPES.SKIPPABLE : AD_TYPES.NON_SKIPPABLE),
      skippable,
      skipAvailable: Boolean(skipBtn),
      skipControl: skipBtn,
      countdownSeconds,
      durationSeconds: null,
      adPodIndex: podIndex,
      adPodTotal: podTotal,
      isLiveStream,
      adMarkerId: podIndex
        ? `generic-pod-${podIndex}-${podTotal ?? 0}`
        : cueInfo.hasAdCue
          ? cueInfo.cueText.slice(0, 32)
          : hudMatch?.matched
            ? `generic-hud-${hudMatch.reason}`
            : null,
      deliveryMechanism: activeContainer.querySelector('.ima-ad-container, .videoAdUiSkipButton')
        ? 'ima'
        : cueInfo.hasAdCue && !hasAdUi && !skipBtn
          ? 'text-track'
          : 'client-dom',
      supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
      unsupportedReason: isLiveStream ? 'Live stream break; mute fallback active (1.0x preserved)' : null,
      reason: skipBtn
        ? 'generic-skip-btn'
        : hasFrameworkClass
          ? 'generic-framework-class'
          : hudMatch?.matched
            ? hudMatch.reason
            : cueInfo.hasAdCue
              ? 'generic-texttrack-cue'
              : 'generic-ad-marker'
    };
  }
}
