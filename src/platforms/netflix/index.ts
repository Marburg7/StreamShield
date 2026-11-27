/**
 * StreamShield — Netflix Platform Adapter
 * Supports dynamic stage & fullscreen promotion, TreeWalker HUD scanning for split ad badges,
 * TextTrack cue inspection, and safe Skip Ad clicks (strictly excluding Skip Intro / Recap / Next Episode),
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
  inspectTextTracksForAdCue,
  isSafeAdSkipButton,
  parseAdPodInfo,
  scanOuterStageHud,
  scanPlayerHud
} from '../base-adapter';

const PLAYER_CONTAINERS = [
  '.watch-video--player-view',
  '.watch-video',
  '[data-uia="video-canvas"]',
  '.NFPlayer',
  '[data-uia="player"]'
];

const AD_INDICATOR_SELECTORS = [
  '[data-uia="ads-info-container"]',
  '[data-uia="ad-badge"]',
  '[data-uia="ad-countdown"]',
  '[data-uia="ads-timer"]',
  '[data-uia="ad-break-indicator"]',
  '[data-uia*="ads-info" i]',
  '[data-uia*="ad-countdown" i]',
  '.watch-video--ads-playing',
  '.ads-info-text',
  '[aria-label*="Advertisement" i]'
];

const SKIP_AD_SELECTORS = [
  '[data-uia="ad-skip-button"]',
  '[data-uia="skip-ad-button"]',
  'button[aria-label*="Skip Ad" i]'
];

export class NetflixAdapter extends BaseStreamingAdapter {
  constructor() {
    super('netflix', PLAYER_CONTAINERS, false, true);
  }

  override detectAdState(video?: HTMLMediaElement | null, container?: HTMLElement | null): AdState {
    const activeVideo = video || this.lastVideo;
    const rawContainer = container || this.lastContainer;

    if (!activeVideo || !rawContainer || !rawContainer.isConnected) {
      return createIdleAdState();
    }

    const activeContainer = this.getEffectiveStageContainer(activeVideo, rawContainer);
    const indicatorEl = queryFirstVisible(activeContainer, AD_INDICATOR_SELECTORS);
    const indicatorVisible = Boolean(indicatorEl);
    const indicatorText = indicatorVisible ? getTextContent(indicatorEl) : '';
    const indicatorHasDetails =
      indicatorVisible && (parseCountdownSeconds(indicatorText) !== null || parseAdPodInfo(indicatorText).adPodIndex !== null);

    const hudMatch = !indicatorHasDetails
      ? scanPlayerHud(activeContainer, { reasonPrefix: 'netflix' }) ||
        scanOuterStageHud(activeContainer, { reasonPrefix: 'netflix' })
      : null;

    const cueInfo = inspectTextTracksForAdCue(activeVideo);
    const hasAdUi = indicatorVisible || Boolean(hudMatch?.matched);

    let skipBtn: HTMLElement | null = null;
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
        undefined,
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

    const effectiveText = indicatorText || hudMatch?.text || '';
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
      adMarkerId: podIndex
        ? `netflix-pod-${podIndex}-${podTotal ?? 0}`
        : cueInfo.hasAdCue
          ? cueInfo.cueText.slice(0, 32)
          : hudMatch?.matched
            ? `netflix-hud-${hudMatch.reason}`
            : null,
      deliveryMechanism: cueInfo.hasAdCue && !hasAdUi && !skipBtn ? 'text-track' : 'ssai',
      supported: Boolean(skipBtn) || this.capabilities.supportsMuteFallback,
      unsupportedReason: !skipBtn ? 'Netflix DRM ad break has no skip button; mute fallback only' : null,
      reason: skipBtn ? 'netflix-skip-ad' : hudMatch?.matched ? hudMatch.reason : cueInfo.hasAdCue ? 'netflix-texttrack-cue' : 'netflix-ad-badge'
    };
  }
}
