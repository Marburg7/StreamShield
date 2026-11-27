/**
 * StreamShield — YouTube Platform Adapter (Top Priority)
 * Handles Watch, Watch Grid, Shorts, Embedded, Search/Home->Watch SPA transitions,
 * pre-roll/mid-roll/post-roll, modern skip buttons, consecutive pods,
 * and strictly ignores hidden/inactive players and inline hover-preview players.
 */
import { AD_TYPES } from '../../shared/constants';
import type { AdState, AdType } from '../../shared/types';
import {
  findButtonByText,
  findPrimaryVideo,
  getTextContent,
  isButtonActionable,
  isElementVisible,
  parseCountdownSeconds,
  queryAll,
  queryFirstVisible,
  safeClick
} from '../../utils/dom';
import { BaseStreamingAdapter, createIdleAdState, isSafeAdSkipButton, parseAdPodInfo } from '../base-adapter';

const WATCH_PLAYER_SELECTORS = [
  'ytd-watch-flexy #movie_player',
  'ytd-watch-grid #movie_player',
  '#player #movie_player',
  '#movie_player',
  'ytd-player #movie_player'
];

const SHORTS_PLAYER_SELECTORS = [
  'ytd-reel-video-renderer[is-active] #shorts-player',
  '#shorts-player'
];

const INLINE_PREVIEW_BLACKLIST = [
  '#inline-preview-player',
  'ytd-video-preview',
  '.ytp-inline-preview-ui'
];

const SKIP_BUTTON_SELECTORS = [
  '.ytp-skip-ad-button',
  'button[class*="ytp-skip-ad" i]',
  '.ytp-ad-skip-button-modern',
  '.ytp-ad-skip-button',
  '[class*="ytp-ad-skip-button"]',
  '.ytp-skip-ad button',
  '.ytp-ad-skip-button-container button',
  '.ytp-ad-skip-button-slot button',
  '.ytp-ad-skip-button-slot [role="button"]',
  'button.ytp-ad-skip-button-modern',
  'button[aria-label="Skip"]',
  'button[aria-label*="Skip ad" i]',
  '[id^="skip-button:"] button',
  '[id^="skip-button:"]',
  '.ytp-ad-player-overlay-layout button[class*="skip" i]',
  '.video-ads.ytp-ad-module button[class*="skip" i]',
  '.ytp-ad-player-overlay-layout [role="button"][aria-label*="skip" i]'
];

const SKIP_PREVIEW_SELECTORS = [
  '.ytp-preview-ad',
  '.ytp-ad-preview-container',
  '.ytp-ad-preview-slot',
  '.ytp-ad-preview-text-modern',
  '.ytp-ad-preview-text'
];

const AD_BADGE_SELECTORS = [
  '.ytp-ad-simple-ad-badge',
  '.ytp-ad-badge',
  '.ytp-ad-duration-remaining',
  '.ytp-ad-text',
  '.ytp-ad-visit-advertiser-button',
  '[id^="ad-text:"]',
  '.ytp-ad-player-overlay-layout',
  '.video-ads.ytp-ad-module .ytp-ad-player-overlay-instream-info'
];

const OVERLAY_BANNER_CLOSE_SELECTORS = [
  '.ytp-ad-overlay-close-button',
  '.ytp-ad-overlay-close-container button'
];

const LIVE_BADGE_SELECTORS = [
  '.ytp-live',
  '.ytp-live-badge[disabled]',
  '.ytp-chrome-controls .ytp-live-badge'
];

export class YouTubeAdapter extends BaseStreamingAdapter {
  private seenContentStarted = false;
  private contentEnded = false;

  constructor() {
    super('youtube', WATCH_PLAYER_SELECTORS, false);
  }

  override initialize(): void {
    this.seenContentStarted = false;
    this.contentEnded = false;
  }

  override onNavigate(): void {
    super.onNavigate();
    this.seenContentStarted = false;
    this.contentEnded = false;
  }

  override discoverPlayer(): HTMLMediaElement | null {
    if (typeof document === 'undefined') return null;

    const pathname = typeof window !== 'undefined' && window.location ? window.location.pathname : '';
    const isShorts = /^\/shorts\//i.test(pathname);

    let container: HTMLElement | null = null;
    if (isShorts) {
      container = this.findVisibleNonPreviewContainer(SHORTS_PLAYER_SELECTORS);
    }
    if (!container) {
      container = this.findVisibleNonPreviewContainer(WATCH_PLAYER_SELECTORS);
    }
    if (!container && !isShorts) {
      container = this.findVisibleNonPreviewContainer(['.html5-video-player']);
    }

    if (!container || !container.isConnected) {
      this.lastVideo = null;
      this.lastContainer = null;
      return null;
    }

    const video = findPrimaryVideo(container);
    if (!video || !video.isConnected) {
      this.lastVideo = null;
      this.lastContainer = null;
      return null;
    }

    this.lastVideo = video;
    this.lastContainer = container;
    return video;
  }

  private findVisibleNonPreviewContainer(selectors: readonly string[]): HTMLElement | null {
    const candidates = queryAll(document, selectors);
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!el.isConnected || this.isInlinePreview(el)) continue;
      if (isElementVisible(el)) {
        return el;
      }
    }
    return null;
  }

  private isInlinePreview(el: Element | null): boolean {
    if (!el) return false;
    if (el.id === 'inline-preview-player') return true;
    if (typeof el.closest === 'function') {
      for (const sel of INLINE_PREVIEW_BLACKLIST) {
        if (el.closest(sel)) return true;
      }
    }
    return false;
  }

  override detectAdState(video?: HTMLMediaElement | null, container?: HTMLElement | null): AdState {
    const activeVideo = video || this.lastVideo;
    const activeContainer = container || this.lastContainer;

    if (!activeVideo || !activeContainer || !activeContainer.isConnected) {
      return createIdleAdState();
    }

    const isLiveStream = this.detectLiveStream(activeContainer);

    const bannerClose = queryFirstVisible(activeContainer, OVERLAY_BANNER_CLOSE_SELECTORS);
    if (bannerClose && isButtonActionable(bannerClose)) {
      safeClick(bannerClose, 2500);
    }

    const hasAdClass = Boolean(
      activeContainer.classList &&
      (activeContainer.classList.contains('ad-showing') || activeContainer.classList.contains('ad-interrupting'))
    );

    const skipBtn = this.findSkipButton(activeContainer, hasAdClass);
    const previewEl = queryFirstVisible(activeContainer, SKIP_PREVIEW_SELECTORS);
    const previewVisible = Boolean(previewEl);

    const badgeEl = queryFirstVisible(activeContainer, AD_BADGE_SELECTORS);
    const badgeText = badgeEl ? getTextContent(badgeEl) : '';
    const badgeActive = Boolean(
      badgeText.length > 0 &&
      (hasAdClass || /\b(ad|sponsored)\b/i.test(badgeText) || /\d+:\d{2}/.test(badgeText))
    );

    const adModule = activeContainer.querySelector<HTMLElement>('.video-ads.ytp-ad-module');
    const adModuleActive = Boolean(
      adModule &&
      adModule.children.length > 0 &&
      isElementVisible(adModule) &&
      (hasAdClass || getTextContent(adModule).length > 0)
    );

    const isAd = hasAdClass || Boolean(skipBtn) || previewVisible || badgeActive || adModuleActive;

    if (!isAd) {
      if (activeVideo.ended) {
        this.contentEnded = true;
      } else if (activeVideo.currentTime > 1.5 && !activeVideo.paused) {
        this.seenContentStarted = true;
        this.contentEnded = false;
      }
      return createIdleAdState({ isLiveStream });
    }

    const previewText = previewEl ? getTextContent(previewEl) : '';
    const durationEl = queryFirstVisible(activeContainer, ['.ytp-ad-duration-remaining']);
    const durationText = durationEl ? getTextContent(durationEl) : '';
    const moduleText = adModuleActive ? getTextContent(adModule) : '';
    const combined = `${badgeText} ${previewText} ${durationText} ${moduleText}`.trim();

    const podInfo = parseAdPodInfo(combined);
    const countdownSeconds =
      parseCountdownSeconds(previewText) ??
      parseCountdownSeconds(durationText) ??
      parseCountdownSeconds(badgeText);

    const skippable = Boolean(skipBtn) || previewVisible;
    const skipAvailable = Boolean(skipBtn);

    let adType: AdType = AD_TYPES.NON_SKIPPABLE;
    if (isLiveStream) {
      adType = AD_TYPES.LIVE_BREAK;
    } else if (skippable) {
      adType = AD_TYPES.SKIPPABLE;
    } else if (Number.isFinite(activeVideo.duration) && activeVideo.duration > 0 && activeVideo.duration <= 7) {
      adType = AD_TYPES.BUMPER;
    } else if (this.contentEnded) {
      adType = AD_TYPES.POST_ROLL;
    } else if (!this.seenContentStarted) {
      adType = AD_TYPES.PRE_ROLL;
    } else {
      adType = AD_TYPES.MID_ROLL;
    }

    const durationSeconds =
      Number.isFinite(activeVideo.duration) && activeVideo.duration > 0 && activeVideo.duration < 600
        ? activeVideo.duration
        : null;

    return {
      isAd: true,
      adType,
      skippable,
      skipAvailable,
      skipControl: skipBtn,
      countdownSeconds,
      durationSeconds,
      adPodIndex: podInfo.adPodIndex,
      adPodTotal: podInfo.adPodTotal,
      isLiveStream,
      adMarkerId: badgeText ? badgeText.slice(0, 48) : (hasAdClass ? 'yt-ad-showing' : null),
      deliveryMechanism: 'client-dom',
      supported: true,
      reason: hasAdClass ? 'yt-ad-showing' : (skipBtn ? 'yt-skip-btn' : 'yt-ad-overlay')
    };
  }

  private findSkipButton(container: HTMLElement, hasAdClass: boolean): HTMLElement | null {
    const candidates = queryAll(container, SKIP_BUTTON_SELECTORS);
    for (let i = 0; i < candidates.length; i++) {
      if (isSafeAdSkipButton(candidates[i], true)) {
        return candidates[i];
      }
    }
    // Scoped fallback inside .video-ads.ytp-ad-module and wider container when ad-showing is active
    const adModule = container.querySelector<HTMLElement>('.video-ads.ytp-ad-module');
    if (adModule) {
      const btn = findButtonByText(adModule, [/^skip(?:\s*ads?)?$/i, /\bskip\s+ads?\b/i]);
      if (btn && isSafeAdSkipButton(btn, true)) {
        return btn;
      }
    }
    if (hasAdClass) {
      const btn = findButtonByText(container, [/^skip(?:\s*ads?)?$/i, /\bskip\s+ads?\b/i]);
      if (btn && isSafeAdSkipButton(btn, true)) {
        return btn;
      }
    }
    return null;
  }

  private detectLiveStream(container: HTMLElement): boolean {
    if (container.classList?.contains('ytp-live')) return true;
    return Boolean(queryFirstVisible(container, LIVE_BADGE_SELECTORS));
  }

  override getObserverConfig(): MutationObserverInit {
    return {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'disabled', 'aria-hidden']
    };
  }
}
