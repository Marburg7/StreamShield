/**
 * StreamShield — Amazon Prime Video Platform Adapter
 * Handles primevideo.com & amazon.* video watch pages:
 * - Inherits dynamic player stage & fullscreen promotion from BaseStreamingAdapter.
 * - Detects modern Prime ad timers, "Ad · 0:25", "Ad break 2:30", "1 of 2 · 0:30", "Watch Ad Free", dual-video swaps, and Skip Ad controls.
 * - Strictly excludes Skip Intro / Skip Recap / Next Up buttons so episode playback is never disrupted.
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
  '.webPlayerSDKContainer',
  '#dv-web-player',
  '.dv-player-fullscreen',
  '[class*="dv-web-player"]',
  '[class*="atvwebplayersdk"]',
  '[data-testid="web-player-container"]',
  '.atvwebplayersdk-overlays-container'
];

const AD_INDICATOR_SELECTORS = [
  '.atvwebplayersdk-adtimeindicator-text',
  '.atvwebplayersdk-ad-timer',
  '.atvwebplayersdk-ad-timer-remaining-time',
  '.atvwebplayersdk-timer-text',
  '.atvwebplayersdk-adbadge-text',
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

const SKIP_AD_SELECTORS = [
  '.atvwebplayersdk-skipelement-button',
  '[class*="skipelement-button" i]',
  '.adSkipButton.skippable',
  '.adSkipButton',
  '[class*="adSkipButton" i]',
  '[class*="adSkip" i]',
  '[data-testid="skip-ad-button"]',
  'button[class*="skipAd" i]',
  'button[class*="ad-skip" i]',
  'button[aria-label*="Skip Ad" i]'
];

const LIVE_SELECTORS = [
  '[data-testid="live-badge"]',
  '.atvwebplayersdk-live-badge',
  '[class*="liveBadge" i]',
  '[aria-label="LIVE"]'
];

const AD_TEXT_PATTERN = /\b(ad|ads|advertisement|commercial|sponsored|promo|ad\s+free|go\s+ad[\s-]*free)\b/i;
const PRIME_PILL_REGEX = /^(?:go\s+ad[\s-]*free|watch\s+ad[\s-]*free)$/i;
const PRIME_CTA_REGEX = /^(?:go\s+ad[\s-]*free|watch\s+ad[\s-]*free|subscribe)$/i;

export class PrimeVideoAdapter extends BaseStreamingAdapter {
  constructor() {
    super('primevideo', PLAYER_CONTAINERS, true, true);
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
      liveRouteRegex: /\/live\b/i
    });

    const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS, true);
    const indicatorVisible = Boolean(indicatorEl);
    const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : '';
    const hasExplicitIndicatorAd =
      indicatorVisible && (AD_TEXT_PATTERN.test(indicatorText) || parseCountdownSeconds(indicatorText) !== null);

    const hudOpts = {
      pierceShadow: true,
      extraPillRegex: PRIME_PILL_REGEX,
      extraCtaRegex: PRIME_CTA_REGEX,
      allowStandalonePill: true,
      reasonPrefix: 'prime'
    };
    const effectiveHud = !hasExplicitIndicatorAd
      ? scanPlayerHud(activeContainer, hudOpts) || scanOuterStageHud(activeContainer, hudOpts)
      : null;

    const cueInfo = inspectTextTracksForAdCue(activeVideo);
    const dualVideoAd =
      !hasExplicitIndicatorAd && !effectiveHud?.matched ? detectDualVideoAdSwap(activeVideo, isLiveStream, 300) : false;

    const hasAdUi = hasExplicitIndicatorAd || Boolean(effectiveHud?.matched) || dualVideoAd;

    let skipBtn: HTMLElement | null = null;
    const candidates = queryAll(activeContainer, SKIP_AD_SELECTORS, true);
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
    if (!isAd) {
      return createIdleAdState({ isLiveStream });
    }

    const effectiveText = hasExplicitIndicatorAd ? indicatorText : (effectiveHud?.text || '');
    const countdownSeconds = effectiveHud?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
    const parsedPod = parseAdPodInfo(effectiveText);
    const podIndex = effectiveHud?.podIndex ?? parsedPod.adPodIndex;
    const podTotal = effectiveHud?.podTotal ?? parsedPod.adPodTotal;

    return {
      isAd: true,
      adType: isLiveStream
        ? AD_TYPES.LIVE_BREAK
        : skipBtn
          ? AD_TYPES.SKIPPABLE
          : AD_TYPES.NON_SKIPPABLE,
      skippable: Boolean(skipBtn),
      skipAvailable: Boolean(skipBtn),
      skipControl: skipBtn,
      countdownSeconds,
      durationSeconds: null,
      adPodIndex: podIndex,
      adPodTotal: podTotal,
      isLiveStream,
      adMarkerId: podIndex
        ? `prime-pod-${podIndex}-${podTotal ?? 0}`
        : effectiveHud?.matched
          ? `prime-hud-${effectiveHud.reason}`
          : null,
      deliveryMechanism: cueInfo.hasAdCue && !hasAdUi && !skipBtn ? 'text-track' : 'client-dom',
      supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
      unsupportedReason: !skipBtn ? 'Prime Video break has no skip button; accelerating when allowed & muting' : null,
      reason: skipBtn ? 'prime-skip-ad' : (effectiveHud?.matched ? effectiveHud.reason : 'prime-ad-indicator')
    };
  }
}
