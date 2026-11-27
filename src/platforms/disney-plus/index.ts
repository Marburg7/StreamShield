/**
 * StreamShield — Disney+ Platform Adapter
 * Supports Shadow-DOM piercing inside disney-web-player custom elements, dynamic stage &
 * fullscreen promotion, Shadow-DOM TreeWalker HUD scanning, TextTrack cues, and Skip Ad fallbacks
 * while preserving 1.0x playbackRate on Widevine EME streams.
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
  detectStandardLiveStream,
  inspectTextTracksForAdCue,
  isSafeAdSkipButton,
  parseAdPodInfo,
  scanOuterStageHud,
  scanPlayerHud
} from '../base-adapter';

const PLAYER_CONTAINERS = [
  'disney-web-player',
  '#hudson-wrapper',
  '.btm-media-client-element',
  '[data-testid="web-player"]'
];

const AD_INDICATOR_SELECTORS = [
  '[data-testid="ad-badge"]',
  '[data-testid="ad-timer"]',
  '[data-testid="ad-countdown"]',
  '[data-testid*="ad-info" i]',
  '.ad-badge',
  '.ad-countdown',
  '.overlay__ad-info',
  '[class*="ad-badge" i]',
  '[class*="ad-countdown" i]',
  '[aria-label*="Advertisement" i]'
];

const SKIP_BUTTON_SELECTORS = [
  '[data-testid="skip-ad-button"]',
  '[data-testid="ad-skip-button"]',
  'button[aria-label*="Skip Ad" i]',
  'button[class*="skip-ad" i]'
];

const LIVE_SELECTORS = ['[data-testid="live-badge"]', '.live-badge', '[aria-label="LIVE"]'];

export class DisneyPlusAdapter extends BaseStreamingAdapter {
  constructor() {
    // Enable Shadow DOM piercing + outer stage promotion for disney-web-player Web Components
    super('disneyplus', PLAYER_CONTAINERS, true, true);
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
      vodRouteRegex: /\/(video|movies|series|episode)\b/i,
      liveRouteRegex: /\/(live|sports|channels?)\b/i
    });

    const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS, true);
    const indicatorVisible = Boolean(indicatorEl);
    const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : '';
    const indicatorHasDetails =
      indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);

    const hudMatch = !indicatorHasDetails
      ? scanPlayerHud(activeContainer, { pierceShadow: true, reasonPrefix: 'disney' }) ||
        scanOuterStageHud(activeContainer, { pierceShadow: true, reasonPrefix: 'disney' })
      : null;

    const cueInfo = inspectTextTracksForAdCue(activeVideo);
    const hasAdUi = indicatorVisible || Boolean(hudMatch?.matched);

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
        [/^skip\s*ads?$/i, /\bskip\s+(?:this\s+)?ad\b/i, /^skip$/i],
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
        ? `disney-pod-${podIndex}-${podTotal ?? 0}`
        : cueInfo.hasAdCue
          ? cueInfo.cueText.slice(0, 32)
          : hudMatch?.matched
            ? `disney-hud-${hudMatch.reason}`
            : null,
      deliveryMechanism: cueInfo.hasAdCue && !hasAdUi && !skipBtn ? 'text-track' : 'ssai',
      supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
      unsupportedReason: !skipBtn ? 'Disney+ ad break has no skip button; mute fallback only' : null,
      reason: skipBtn ? 'disney-skip-btn' : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? 'disney-texttrack-cue' : 'disney-ad-badge'
    };
  }
}
