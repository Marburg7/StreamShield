/**
 * StreamShield — JioHotstar Dedicated Platform Adapter (Priority Platform)
 * Handles Hotstar / JioHotstar / JioCinema VOD and Live Sports streams.
 * - Inherits dynamic stage/fullscreen resolution, TreeWalker HUD scanning (up to 360s),
 *   and dual-video VOD ad-swap detection from BaseStreamingAdapter.
 * - Accurately distinguishes SSAI live sports limitations from VOD acceleration.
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
  '[data-testid="player-container"]',
  '#video-player',
  '.player-container',
  '[class*="PlayerContainer"]',
  '[class*="playerWrapper"]'
];

const AD_INDICATOR_SELECTORS = [
  '[data-testid="ad-badge"]',
  '[data-testid="ad-timer"]',
  '[data-testid="ad-countdown"]',
  '[data-testid*="ad-info"]',
  '[data-testid*="ad-banner"]',
  '[data-testid*="ad-pod"]',
  '.ad-badge',
  '.ad-timer',
  '.ad-countdown',
  '.ima-ad-container',
  '.vjs-ad-playing',
  '[class*="AdTimer"]',
  '[class*="AdBadge"]',
  '[class*="ad-indicator"]',
  '[class*="adOverlay"]',
  '[aria-label*="Advertisement" i]'
];

const SKIP_BUTTON_SELECTORS = [
  '[data-testid="skip-ad-button"]',
  '[data-testid="ad-skip-button"]',
  '.videoAdUiSkipButton',
  'button[class*="skip-ad" i]',
  'button[class*="SkipAd"]',
  'button[aria-label*="Skip Ad" i]'
];

const LIVE_SELECTORS = [
  '[data-testid="live-badge"]',
  '[data-testid="live-indicator"]',
  '.live-badge',
  '.live-indicator',
  '[class*="LiveBadge"]',
  '[aria-label="LIVE"]'
];

export class JioHotstarAdapter extends BaseStreamingAdapter {
  constructor() {
    super('jiohotstar', PLAYER_CONTAINERS, true, true);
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
      vodRouteRegex: /\/(movies|shows|episode|series|trailer)\b/i,
      liveRouteRegex: /\/(live|sports|cricket)\b/i
    });

    const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS, true);
    const indicatorVisible = Boolean(indicatorEl);
    const indicatorText = indicatorEl ? getTextContent(indicatorEl) : '';

    const hudOpts = {
      pierceShadow: true,
      allowStandalonePill: true,
      allowStandalonePod: true,
      maxPillWidth: 110,
      reasonPrefix: 'jiohotstar'
    };
    const effectiveHud = !indicatorVisible
      ? scanPlayerHud(activeContainer, hudOpts) || scanOuterStageHud(activeContainer, hudOpts)
      : null;

    const cueInfo = inspectTextTracksForAdCue(activeVideo);
    const dualVideoAd =
      !indicatorVisible && !effectiveHud?.matched ? detectDualVideoAdSwap(activeVideo, isLiveStream, 300) : false;

    let skipBtn: HTMLElement | null = null;
    const hasAdUi = indicatorVisible || Boolean(effectiveHud?.matched) || dualVideoAd;
    const candidates = queryAll(activeContainer, SKIP_BUTTON_SELECTORS, true);
    for (let i = 0; i < candidates.length; i++) {
      if (isSafeAdSkipButton(candidates[i], hasAdUi)) {
        skipBtn = candidates[i];
        break;
      }
    }
    if (!skipBtn && hasAdUi) {
      const found = findButtonByText(activeContainer, [/^skip\s*ads?$/i, /\bskip\s+ad\b/i], undefined, true);
      if (found && isSafeAdSkipButton(found, true)) {
        skipBtn = found;
      }
    }

    const isAd = hasAdUi || Boolean(skipBtn) || cueInfo.hasAdCue;
    if (!isAd) {
      return createIdleAdState({ isLiveStream });
    }

    const effectiveText = indicatorText || effectiveHud?.text || '';
    const countdownSeconds = effectiveHud?.countdownSeconds ?? parseCountdownSeconds(effectiveText);
    const parsedPod = parseAdPodInfo(effectiveText);
    const podIndex = effectiveHud?.podIndex ?? parsedPod.adPodIndex;
    const podTotal = effectiveHud?.podTotal ?? parsedPod.adPodTotal;
    const skippable = Boolean(skipBtn) || /\bskip\s+(?:ad\s+)?in\s+\d+/i.test(effectiveText);

    let deliveryMechanism: DeliveryMechanism = 'client-dom';
    if (activeContainer.querySelector('.ima-ad-container, .videoAdUiSkipButton')) {
      deliveryMechanism = 'ima';
    } else if (cueInfo.hasAdCue && !hasAdUi && !skipBtn) {
      deliveryMechanism = 'text-track';
    } else if (isLiveStream || (!skippable && !skipBtn)) {
      deliveryMechanism = 'ssai';
    }

    const unsupportedReason =
      !skippable && !skipBtn && deliveryMechanism === 'ssai'
        ? (isLiveStream
            ? 'JioHotstar live SSAI break has no skip control; mute fallback active (1.0x preserved)'
            : 'JioHotstar VOD break has no skip control; accelerating (up to 16x) and muting')
        : null;

    return {
      isAd: true,
      adType: isLiveStream
        ? AD_TYPES.LIVE_BREAK
        : skippable
          ? AD_TYPES.SKIPPABLE
          : deliveryMechanism === 'ssai'
            ? AD_TYPES.SSAI
            : AD_TYPES.NON_SKIPPABLE,
      skippable,
      skipAvailable: Boolean(skipBtn),
      skipControl: skipBtn,
      countdownSeconds,
      durationSeconds: null,
      adPodIndex: podIndex,
      adPodTotal: podTotal,
      isLiveStream,
      adMarkerId: podIndex
        ? `jiohotstar-pod-${podIndex}-${podTotal ?? 0}`
        : cueInfo.hasAdCue
          ? cueInfo.cueText.slice(0, 32)
          : effectiveHud?.matched
            ? `jiohotstar-hud-${effectiveHud.reason}`
            : null,
      deliveryMechanism,
      supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
      unsupportedReason,
      reason: skipBtn
        ? 'jiohotstar-skip-btn'
        : effectiveHud?.matched
          ? effectiveHud.reason
          : cueInfo.hasAdCue
            ? 'jiohotstar-texttrack-cue'
            : isLiveStream
              ? 'jiohotstar-live-ad'
              : 'jiohotstar-ad-marker'
    };
  }
}
