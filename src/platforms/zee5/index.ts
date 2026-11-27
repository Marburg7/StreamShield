/**
 * StreamShield — ZEE5 Platform Adapter
 * Supports dynamic stage & fullscreen promotion, Shadow-DOM/TreeWalker split-HUD scanning,
 * IMA/VAST skip buttons, dual-video VOD swaps, route-aware live TV guard (1.0x),
 * and safe VOD ad speed-up with DRM step-down & cooldown recovery.
 */
import { AD_TYPES } from '../../shared/constants';
import type { AdState, DeliveryMechanism } from '../../shared/types';
import {
  findButtonByText,
  getTextContent,
  parseCountdownSeconds,
  queryAll,
  queryFirstVisible
} from '../../utils/dom';
import {
  BaseStreamingAdapter,
  createIdleAdState,
  detectDualVideoAdSwap,
  detectStandardLiveStream,
  inspectTextTracksForAdCue,
  isSafeAdSkipButton,
  parseAdPodInfo,
  scanOuterStageHud,
  scanPlayerHud
} from '../base-adapter';

const PLAYER_CONTAINERS = [
  '#playerContainer',
  '.playerWrapper',
  '.shaka-video-container',
  '[data-testid="player-container"]',
  '[class*="playerContainer" i]'
];

const AD_INDICATOR_SELECTORS = [
  '.ima-ad-container',
  '.videoAdUi',
  '.ad-badge',
  '.ad-countdown',
  '[class*="adTimer" i]',
  '[class*="adBadge" i]',
  '[class*="ad-info" i]',
  '[class*="adOverlay" i]',
  '[data-testid="ad-badge"]',
  '[data-testid="ad-countdown"]',
  '[data-testid*="ad-timer" i]',
  '[aria-label*="Advertisement" i]'
];

const SKIP_BUTTON_SELECTORS = [
  '.videoAdUiSkipButton',
  '[data-testid="skip-ad-button"]',
  '[data-testid="ad-skip-button"]',
  'button[class*="skipAd" i]',
  'button[class*="skip-ad" i]',
  'button[aria-label*="Skip Ad" i]'
];

const LIVE_SELECTORS = [
  '.liveTag',
  '.live-badge',
  '[class*="liveIndicator" i]',
  '[data-testid="live-badge"]',
  '[aria-label="LIVE"]'
];

export class Zee5Adapter extends BaseStreamingAdapter {
  constructor() {
    super('zee5', PLAYER_CONTAINERS, true, true);
  }

  override detectAdState(video?: HTMLMediaElement | null, container?: HTMLElement | null): AdState {
    const activeVideo = video || this.lastVideo;
    const rawContainer = container || this.lastContainer;

    if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
      return createIdleAdState();
    }

    const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
    const isLiveStream = detectStandardLiveStream(activeContainer, LIVE_SELECTORS, activeVideo, {
      pierceShadow: true,
      vodRouteRegex: /\/(movies|tv-shows|web-series|originals|episode|trailer)\b/i,
      liveRouteRegex: /\/(live|live-tv|news|channels?)\b/i
    });

    const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS, true);
    const indicatorVisible = Boolean(indicatorEl);
    const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : '';
    const indicatorHasDetails =
      indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);

    const hudMatch = !indicatorHasDetails
      ? scanPlayerHud(activeContainer, { pierceShadow: true, reasonPrefix: 'zee5' }) ||
        scanOuterStageHud(activeContainer, { pierceShadow: true, reasonPrefix: 'zee5' })
      : null;

    const cueInfo = inspectTextTracksForAdCue(activeVideo);
    const dualVideoAd =
      !indicatorVisible && !hudMatch?.matched ? detectDualVideoAdSwap(activeVideo, isLiveStream, 300) : false;

    const hasAdUi = indicatorVisible || Boolean(hudMatch?.matched) || dualVideoAd;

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
        [/^skip\s*ads?$/i, /^skip\s*promo$/i, /\bskip\s+(?:this\s+)?(?:ad|advertisement)\b/i, /^skip$/i],
        undefined,
        true
      );
      if (found && isSafeAdSkipButton(found, true)) {
        skipBtn = found;
      }
    }

    const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
    if (!isAd) return createIdleAdState({ isLiveStream });

    const effectiveText = indicatorText || hudMatch?.text || '';
    const countdownSeconds = hudMatch?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
    const parsedPod = parseAdPodInfo(effectiveText);
    const podIndex = hudMatch?.podIndex ?? parsedPod.adPodIndex;
    const podTotal = hudMatch?.podTotal ?? parsedPod.adPodTotal;
    const skippable = Boolean(skipBtn) || /\bskip\s+(?:ad\s+)?in\s+\d+/i.test(effectiveText);

    let deliveryMechanism: DeliveryMechanism = 'client-dom';
    if (activeContainer.querySelector('.ima-ad-container, .videoAdUiSkipButton')) {
      deliveryMechanism = 'ima';
    } else if (cueInfo.hasAdCue && !hasAdUi && !skipBtn) {
      deliveryMechanism = 'text-track';
    } else if (isLiveStream || (!skippable && !skipBtn)) {
      deliveryMechanism = 'ssai';
    }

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
        ? `zee5-pod-${podIndex}-${podTotal ?? 0}`
        : cueInfo.hasAdCue
          ? cueInfo.cueText.slice(0, 32)
          : hudMatch?.matched
            ? `zee5-hud-${hudMatch.reason}`
            : null,
      deliveryMechanism,
      supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
      unsupportedReason:
        !skippable && !skipBtn
          ? isLiveStream
            ? 'ZEE5 live break has no skip button; mute fallback active (1.0x preserved)'
            : 'ZEE5 VOD break has no skip button; accelerating when permitted & muting'
          : null,
      reason: skipBtn ? 'zee5-skip-btn' : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? 'zee5-texttrack-cue' : 'zee5-ad-marker'
    };
  }
}
