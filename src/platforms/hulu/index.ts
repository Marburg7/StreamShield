/**
 * StreamShield — Hulu Platform Adapter
 * Supports dynamic stage & fullscreen promotion, Shadow-DOM/TreeWalker split-HUD scanning,
 * dual-video VOD detection, live TV guard (1.0x), and safe VOD speed-up with DRM step-down.
 */
import { AD_TYPES } from '../../shared/constants';
import type { AdState } from '../../shared/types';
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
  '#dash-player-container',
  '.PlayerContainer',
  '[data-testid="player-container"]',
  '.DashPlayer',
  '[class*="PlayerContainer" i]'
];

const AD_INDICATOR_SELECTORS = [
  '.AdUnitView',
  '.AdUnitView__countdown',
  '.AdUnitView__ad-badge',
  '.AdChoiceBadge',
  '.ControlsContainer--ad',
  '[data-testid="ad-countdown"]',
  '[data-testid="ad-badge"]',
  '[data-automationid*="ad" i]',
  '[class*="AdCountdown" i]',
  '[class*="AdUnit" i]',
  '[aria-label*="Advertisement" i]'
];

const SKIP_BUTTON_SELECTORS = [
  '[data-testid="skip-ad-button"]',
  '.AdUnitView__skip-button',
  'button[class*="SkipAd" i]',
  'button[aria-label*="Skip Ad" i]'
];

const LIVE_SELECTORS = [
  '[data-testid="live-badge"]',
  '.LiveBadge',
  '.ControlsContainer--live',
  '[aria-label="LIVE"]'
];

export class HuluAdapter extends BaseStreamingAdapter {
  constructor() {
    super('hulu', PLAYER_CONTAINERS, true, true);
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
      vodRouteRegex: /\/(watch|movie|series|episode)\b/i,
      liveRouteRegex: /\/live\b/i
    });

    const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS, true);
    const indicatorVisible = Boolean(indicatorEl);
    const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : '';
    const indicatorHasDetails =
      indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);

    const hudMatch = !indicatorHasDetails
      ? scanPlayerHud(activeContainer, {
          pierceShadow: true,
          extraPillRegex: /^ad\s*choices$/i,
          reasonPrefix: 'hulu'
        }) ||
        scanOuterStageHud(activeContainer, {
          pierceShadow: true,
          extraPillRegex: /^ad\s*choices$/i,
          reasonPrefix: 'hulu'
        })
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
        [/^skip\s*ads?$/i, /^skip\s*promo$/i, /\bskip\s+(?:this\s+)?ad\b/i, /^skip$/i],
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

    return {
      isAd: true,
      adType: isLiveStream ? AD_TYPES.LIVE_BREAK : (skipBtn ? AD_TYPES.SKIPPABLE : AD_TYPES.NON_SKIPPABLE),
      skippable: Boolean(skipBtn),
      skipAvailable: Boolean(skipBtn),
      skipControl: skipBtn,
      countdownSeconds,
      durationSeconds: null,
      adPodIndex: podIndex,
      adPodTotal: podTotal,
      isLiveStream,
      adMarkerId: podIndex
        ? `hulu-pod-${podIndex}-${podTotal ?? 0}`
        : cueInfo.hasAdCue
          ? cueInfo.cueText.slice(0, 32)
          : hudMatch?.matched
            ? `hulu-hud-${hudMatch.reason}`
            : null,
      deliveryMechanism: cueInfo.hasAdCue && !hasAdUi && !skipBtn ? 'text-track' : 'ssai',
      supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
      unsupportedReason:
        !skipBtn
          ? isLiveStream
            ? 'Hulu live break has no skip button; mute fallback active (1.0x preserved)'
            : 'Hulu commercial pod has no skip control; accelerating when permitted & muting'
          : null,
      reason: skipBtn ? 'hulu-skip-btn' : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? 'hulu-texttrack-cue' : 'hulu-ad-unit'
    };
  }
}
