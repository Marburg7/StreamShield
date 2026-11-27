/**
 * StreamShield — Base Streaming Platform Adapter & Safety Helpers
 */
import { AD_TYPES, PLATFORMS } from '../shared/constants';
import type {
  AdHandleIntent,
  AdHandlingResult,
  AdState,
  PlatformCapabilities,
  PlatformId,
  StreamingPlatformAdapter
} from '../shared/types';
import {
  findPlayerStageContainer,
  findPrimaryVideo,
  getOpenShadowRoots,
  getTextContent,
  isButtonActionable,
  isElementVisible,
  parseCountdownSeconds,
  queryFirstVisible,
  safeClick
} from '../utils/dom';

// Exclude non-ad player controls (Skip Intro/Recap/Credits, Skip 10s/15s/30s, Next Episode)
// without falsely excluding genuine Skip Ad buttons that carry pod numbers or icons.
export const NON_AD_SKIP_EXCLUSION =
  /\b(intro|recap|credits|opening|ending|preview|episode|chapter|back|forward|rewind|ahead|next)\b|\bskip\s*(?:ahead|back|forward|rewind)?\s*\d+\s*(?:s|sec|secs|second|seconds)\b|\b(?:10|15|30)\s*(?:s|sec|secs|second|seconds)\b/i;

export const AD_SKIP_TEXT_PATTERNS: readonly RegExp[] = [
  /^skip\s*ads?$/i,
  /^skip\s*advertisement$/i,
  /^skip\s*commercial$/i,
  /\bskip\s+(?:this\s+)?(?:ad|ads|advertisement|commercial)\b/i,
  /^skip$/i
];

export function isSafeAdSkipButton(el: HTMLElement | null | undefined, insideExplicitAdContext: boolean): boolean {
  if (!isButtonActionable(el)) return false;

  const text = [
    getTextContent(el),
    el.getAttribute('aria-label') || '',
    el.getAttribute('title') || ''
  ]
    .join(' ')
    .trim();

  if (!text) {
    return insideExplicitAdContext;
  }

  if (NON_AD_SKIP_EXCLUSION.test(text)) {
    return false;
  }

  if (/\bskip(?:\s+ad)?\s+in\s+\d+/i.test(text) || /\bwill\s+play\s+after\b/i.test(text)) {
    return false;
  }

  if (insideExplicitAdContext) {
    return /\bskip\b/i.test(text);
  }

  return AD_SKIP_TEXT_PATTERNS.some((re) => re.test(text));
}

export function parseAdPodInfo(text: string | null | undefined): { adPodIndex: number | null; adPodTotal: number | null } {
  if (!text || typeof text !== 'string') {
    return { adPodIndex: null, adPodTotal: null };
  }
  const m = text.match(/\b(\d{1,2})\s*(?:of|\/)\s*(\d{1,2})\b/i);
  if (m) {
    const idx = parseInt(m[1], 10);
    const total = parseInt(m[2], 10);
    if (idx >= 1 && total >= idx && total <= 20) {
      return { adPodIndex: idx, adPodTotal: total };
    }
  }
  return { adPodIndex: null, adPodTotal: null };
}

export function inspectTextTracksForAdCue(video: HTMLMediaElement | null | undefined): {
  hasAdCue: boolean;
  cueText: string;
} {
  if (!video) return { hasAdCue: false, cueText: '' };
  try {
    const tracks = video.textTracks;
    if (!tracks || tracks.length === 0) return { hasAdCue: false, cueText: '' };
    for (let i = 0; i < tracks.length; i++) {
      const track = tracks[i];
      if (track.kind !== 'metadata' && track.kind !== 'captions' && track.kind !== 'subtitles') continue;
      const cues = track.activeCues;
      if (!cues || cues.length === 0) continue;
      for (let j = 0; j < cues.length; j++) {
        const cue = cues[j] as TextTrackCue & { text?: string; value?: unknown };
        const rawText = typeof cue.text === 'string'
          ? cue.text
          : (cue.value ? JSON.stringify(cue.value) : '');
        if (/\b(ad_break|adbreak|scte-?35|commercial|midroll|preroll|ad_start|splice_insert)\b/i.test(rawText)) {
          return { hasAdCue: true, cueText: rawText.slice(0, 120) };
        }
      }
    }
  } catch {
    // Cross-origin or protected text tracks may be inaccessible
  }
  return { hasAdCue: false, cueText: '' };
}

export interface HudScanResult {
  matched: boolean;
  text: string;
  podIndex: number | null;
  podTotal: number | null;
  countdownSeconds: number | null;
  reason: string;
}

export interface HudScanOptions {
  pierceShadow?: boolean;
  extraPillRegex?: RegExp;
  extraCtaRegex?: RegExp;
  allowStandalonePill?: boolean;
  allowStandalonePod?: boolean;
  maxPillWidth?: number;
  reasonPrefix?: string;
}

const HUD_NON_AD_CONTROL_REGEX =
  /\b(?:skip\s+(?:intro|recap|credits|opening)|next\s+episode|up\s+next|x-?ray|watch\s+credits)\b/i;
const HUD_POD_TIMER_SEP_REGEX = /\b(\d{1,2})\s*(?:of|\/)\s*(\d{1,2})\s*(?:[·•|:\-]|\s+)\s*(\d{1,2}:\d{2})\b/i;
const HUD_POD_TIMER_CONCAT_REGEX = /\b(\d{1,2})\s*(?:of|\/)\s*(\d{1,2}?)(\d{2}:\d{2})\b/i;
const HUD_AD_TIMER_REGEX =
  /\b(?:ad|ads|advertisement|commercial|sponsored|promo)(?:\s+break)?(?=\s|[·•|:\-\d])\s*[·•|:\-]?\s*(?:(\d{1,2})\s*(?:of|\/)\s*(\d{1,2}))?\s*[·•|:\-]?\s*(\d{1,2}:\d{2}|\d{1,3}\s*s(?:ec)?)\b/i;
const HUD_AD_PILL_REGEX = /^(?:ad|ads|sponsored|advertisement|ad\s+break)$/i;
const HUD_AD_CTA_REGEX =
  /^(?:learn more|shop now|visit site|install now|sign up|try now|buy now|order now|book now|know more|explore now|download now|get started)$/i;

/**
 * Walks visible compact text nodes (optionally piercing open Shadow DOM roots) to detect
 * obfuscated/split-span player ad HUDs such as "1 of 3 · 00:27", "Ad break 2:30", or "Learn More" + "00:25".
 */
export function scanPlayerHud(container: HTMLElement, opts: HudScanOptions = {}): HudScanResult | null {
  if (typeof document === 'undefined' || typeof document.createTreeWalker !== 'function') {
    return null;
  }

  const prefix = opts.reasonPrefix || 'ott';
  const maxPillWidth = opts.maxPillWidth ?? 180;
  const allowStandalonePill = opts.allowStandalonePill ?? true;
  const allowStandalonePod = opts.allowStandalonePod ?? false;

  const scopes: Array<HTMLElement | ShadowRoot> = [container];
  if (opts.pierceShadow) {
    for (const sr of getOpenShadowRoots(container)) {
      scopes.push(sr);
    }
  }

  const seenElements = new Set<HTMLElement>();
  let sawStandaloneAdPill = false;
  let sawAdCta = false;
  let shortClockSeconds: number | null = null;
  let podCandidate: { index: number; total: number; text: string } | null = null;
  let textNodeCount = 0;

  for (const scope of scopes) {
    if (textNodeCount >= 600) break;
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node && textNodeCount < 600) {
      textNodeCount += 1;
      const raw = node.nodeValue;
      if (raw && raw.trim()) {
        const el = node.parentElement;
        if (el && !seenElements.has(el)) {
          seenElements.add(el);
          const candidates = el.parentElement ? [el, el.parentElement] : [el];
          for (const target of candidates) {
            if (!isElementVisible(target)) continue;
            const text = getTextContent(target);
            if (!text || text.length > 72) continue;
            if (HUD_NON_AD_CONTROL_REGEX.test(text)) continue;

            const podTimerMatch = text.match(HUD_POD_TIMER_SEP_REGEX) || text.match(HUD_POD_TIMER_CONCAT_REGEX);
            if (podTimerMatch) {
              const index = parseInt(podTimerMatch[1], 10);
              const total = parseInt(podTimerMatch[2], 10);
              if (index >= 1 && total >= index && total <= 20) {
                return {
                  matched: true,
                  text,
                  podIndex: index,
                  podTotal: total,
                  countdownSeconds: parseCountdownSeconds(podTimerMatch[3]),
                  reason: `${prefix}-pod-timer`
                };
              }
            }

            const adTimerMatch = text.match(HUD_AD_TIMER_REGEX);
            if (adTimerMatch) {
              const index = adTimerMatch[1] ? parseInt(adTimerMatch[1], 10) : null;
              const total = adTimerMatch[2] ? parseInt(adTimerMatch[2], 10) : null;
              return {
                matched: true,
                text,
                podIndex: index,
                podTotal: total,
                countdownSeconds: parseCountdownSeconds(adTimerMatch[3]),
                reason: `${prefix}-ad-timer`
              };
            }

            if (target === el && (HUD_AD_PILL_REGEX.test(text) || (opts.extraPillRegex && opts.extraPillRegex.test(text)))) {
              const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
              const hasLayout = typeof navigator !== 'undefined' && !/jsdom/i.test(navigator.userAgent || '');
              if (!hasLayout || !rect || (rect.width <= maxPillWidth && rect.height <= 48)) {
                sawStandaloneAdPill = true;
              }
            } else if (
              target === el &&
              (HUD_AD_CTA_REGEX.test(text) || (opts.extraCtaRegex && opts.extraCtaRegex.test(text)))
            ) {
              sawAdCta = true;
            } else if (target === el && /^0?\d:\d{2}$/.test(text)) {
              const secs = parseCountdownSeconds(text);
              if (secs !== null && secs <= 360) {
                shortClockSeconds = secs;
              }
            } else if (target === el && /^\d{1,2}\s*(?:of|\/)\s*\d{1,2}$/i.test(text)) {
              const parsed = parseAdPodInfo(text);
              if (parsed.adPodIndex && parsed.adPodTotal) {
                podCandidate = { index: parsed.adPodIndex, total: parsed.adPodTotal, text };
              }
            }
          }
        }
      }
      node = walker.nextNode();
    }
  }

  if (sawAdCta && shortClockSeconds !== null) {
    return {
      matched: true,
      text: `Ad · ${shortClockSeconds}s`,
      podIndex: podCandidate?.index ?? null,
      podTotal: podCandidate?.total ?? null,
      countdownSeconds: shortClockSeconds,
      reason: `${prefix}-cta-timer`
    };
  }

  if (sawStandaloneAdPill && (sawAdCta || podCandidate || shortClockSeconds !== null || allowStandalonePill)) {
    return {
      matched: true,
      text: podCandidate?.text || 'Ad',
      podIndex: podCandidate?.index ?? null,
      podTotal: podCandidate?.total ?? null,
      countdownSeconds: shortClockSeconds,
      reason: `${prefix}-ad-pill`
    };
  }

  if (podCandidate && (shortClockSeconds !== null || allowStandalonePod)) {
    return {
      matched: true,
      text: shortClockSeconds !== null ? `${podCandidate.text} · ${shortClockSeconds}s` : podCandidate.text,
      podIndex: podCandidate.index,
      podTotal: podCandidate.total,
      countdownSeconds: shortClockSeconds,
      reason: shortClockSeconds !== null ? `${prefix}-pod-clock` : `${prefix}-pod-badge`
    };
  }

  return null;
}

export function scanOuterStageHud(activeContainer: HTMLElement, opts: HudScanOptions = {}): HudScanResult | null {
  if (
    typeof document === 'undefined' ||
    !activeContainer.parentElement ||
    activeContainer.parentElement === document.body ||
    activeContainer.parentElement === document.documentElement
  ) {
    return null;
  }
  const pRect =
    typeof activeContainer.parentElement.getBoundingClientRect === 'function'
      ? activeContainer.parentElement.getBoundingClientRect()
      : null;
  const vh = typeof window !== 'undefined' ? window.innerHeight || 1080 : 1080;
  if (pRect && pRect.height > vh + 120) {
    return null;
  }
  return scanPlayerHud(activeContainer.parentElement, opts);
}

/**
 * Detects dual-video VOD ad swaps: a short active ad <video> (<= 300s) playing
 * alongside a paused main feature <video> (long duration > 240s or hidden 0x0).
 */
export function detectDualVideoAdSwap(
  activeVideo: HTMLMediaElement,
  isLiveStream: boolean,
  maxAdDurationSec = 300
): boolean {
  if (typeof document === 'undefined' || isLiveStream) return false;
  if (!Number.isFinite(activeVideo.duration) || activeVideo.duration <= 0 || activeVideo.duration > maxAdDurationSec) {
    return false;
  }
  const allVideos = document.querySelectorAll('video');
  if (allVideos.length < 2) return false;
  for (let i = 0; i < allVideos.length; i++) {
    const other = allVideos[i];
    if (other === activeVideo || !other.paused) continue;
    if ((Number.isFinite(other.duration) && other.duration > 240) || !isElementVisible(other)) {
      return true;
    }
  }
  return false;
}

export function detectStandardLiveStream(
  container: HTMLElement,
  liveSelectors: readonly string[],
  activeVideo?: HTMLMediaElement | null,
  options: { pierceShadow?: boolean; vodRouteRegex?: RegExp; liveRouteRegex?: RegExp } = {}
): boolean {
  if (activeVideo && activeVideo.duration === Infinity) return true;

  const pathname = typeof window !== 'undefined' && window.location ? window.location.pathname : '';
  const isVodRoute = Boolean(options.vodRouteRegex && options.vodRouteRegex.test(pathname));
  const isLiveRoute = Boolean(options.liveRouteRegex && options.liveRouteRegex.test(pathname));

  if (isVodRoute && !isLiveRoute) {
    return false;
  }

  const liveEl = queryFirstVisible(container, liveSelectors, Boolean(options.pierceShadow));
  if (liveEl && (typeof liveEl.closest !== 'function' || !liveEl.closest('a, [role="link"]'))) {
    return true;
  }

  if (isLiveRoute) {
    const liveTextEl = queryFirstVisible(container, ['[class*="live" i]', '[aria-label*="Live" i]'], Boolean(options.pierceShadow));
    if (liveTextEl && /\blive\b/i.test(getTextContent(liveTextEl))) {
      return true;
    }
  }

  return false;
}

export function createIdleAdState(overrides?: Partial<AdState>): AdState {
  return {
    isAd: false,
    adType: AD_TYPES.UNKNOWN,
    skippable: false,
    skipAvailable: false,
    skipControl: null,
    countdownSeconds: null,
    durationSeconds: null,
    adPodIndex: null,
    adPodTotal: null,
    isLiveStream: false,
    adMarkerId: null,
    deliveryMechanism: 'unknown',
    supported: true,
    unsupportedReason: null,
    reason: null,
    ...overrides
  };
}

export abstract class BaseStreamingAdapter implements StreamingPlatformAdapter {
  readonly platformId: PlatformId;
  readonly displayName: string;
  readonly capabilities: PlatformCapabilities;
  readonly limitations: readonly string[];

  protected lastVideo: HTMLMediaElement | null = null;
  protected lastContainer: HTMLElement | null = null;
  protected readonly containerSelectors: readonly string[];
  protected readonly pierceShadowDom: boolean;
  protected readonly resolveOuterStage: boolean;

  constructor(
    platformId: PlatformId,
    containerSelectors: readonly string[] = [],
    pierceShadowDom = false,
    resolveOuterStage = false
  ) {
    const def = PLATFORMS[platformId] || PLATFORMS.generic;
    this.platformId = def.id;
    this.displayName = def.name;
    this.capabilities = def.capabilities;
    this.limitations = def.limitations;
    this.containerSelectors = containerSelectors;
    this.pierceShadowDom = pierceShadowDom;
    this.resolveOuterStage = resolveOuterStage;
  }

  isSupported(): boolean {
    return true;
  }

  initialize(): void {
    // Optional override
  }

  discoverPlayer(): HTMLMediaElement | null {
    if (typeof document === 'undefined') return null;

    const explicitContainer = this.containerSelectors.length > 0
      ? queryFirstVisible(document, this.containerSelectors, this.pierceShadowDom)
      : null;

    const video = findPrimaryVideo(explicitContainer || document, this.pierceShadowDom);
    if (!video || !video.isConnected) {
      this.lastVideo = null;
      this.lastContainer = null;
      return null;
    }

    if (this.resolveOuterStage) {
      const stageContainer = findPlayerStageContainer(video, 14);
      if (explicitContainer && explicitContainer.contains(video)) {
        this.lastContainer =
          stageContainer && stageContainer.contains(explicitContainer) ? stageContainer : explicitContainer;
      } else {
        this.lastContainer = stageContainer || explicitContainer || video.parentElement;
      }
    } else {
      this.lastContainer = (explicitContainer && explicitContainer.tagName !== 'VIDEO' ? explicitContainer : null) || video.parentElement;
    }

    this.lastVideo = video;
    return video;
  }

  getPlayerContainer(video?: HTMLMediaElement | null): HTMLElement | null {
    const targetVideo = video || this.lastVideo;
    if (this.resolveOuterStage && targetVideo && targetVideo.isConnected) {
      if (
        typeof document !== 'undefined' &&
        document.fullscreenElement instanceof HTMLElement &&
        document.fullscreenElement.contains(targetVideo)
      ) {
        this.lastContainer = document.fullscreenElement;
        return document.fullscreenElement;
      }

      const explicitContainer = this.containerSelectors.length > 0 && typeof document !== 'undefined'
        ? queryFirstVisible(document, this.containerSelectors, this.pierceShadowDom)
        : null;
      const stageContainer = findPlayerStageContainer(targetVideo, 14);
      let resolved: HTMLElement | null = null;
      if (explicitContainer && explicitContainer.contains(targetVideo)) {
        resolved = stageContainer && stageContainer.contains(explicitContainer) ? stageContainer : explicitContainer;
      } else {
        resolved = stageContainer || explicitContainer || targetVideo.parentElement;
      }
      this.lastContainer = resolved;
      return resolved;
    }

    if (this.lastContainer && this.lastContainer.isConnected && (!targetVideo || this.lastContainer.contains(targetVideo) || this.pierceShadowDom)) {
      return this.lastContainer;
    }
    if (this.containerSelectors.length > 0 && typeof document !== 'undefined') {
      const container = queryFirstVisible(document, this.containerSelectors, this.pierceShadowDom);
      if (container && container.tagName !== 'VIDEO') {
        this.lastContainer = container;
        return container;
      }
    }
    return targetVideo?.parentElement || null;
  }

  protected getEffectiveStageContainer(activeVideo: HTMLMediaElement, rawContainer: HTMLElement): HTMLElement {
    return typeof document !== 'undefined' &&
      document.fullscreenElement instanceof HTMLElement &&
      document.fullscreenElement.contains(activeVideo)
      ? document.fullscreenElement
      : rawContainer;
  }

  abstract detectAdState(video?: HTMLMediaElement | null, container?: HTMLElement | null): AdState;

  handleAd(adState?: AdState, intent?: AdHandleIntent): AdHandlingResult {
    const state = adState || this.detectAdState(this.lastVideo, this.lastContainer);
    const video = this.lastVideo;

    if (!intent) {
      if (state.skipAvailable && state.skipControl && safeClick(state.skipControl)) {
        return {
          handled: true,
          mechanism: 'skip-click',
          actionTaken: 'CLICKING_SKIP',
          skipClicked: true,
          muted: false,
          accelerated: false
        };
      }
      return {
        handled: false,
        mechanism: 'none',
        actionTaken: 'UNHANDLED',
        skipClicked: false,
        muted: false,
        accelerated: false
      };
    }

    if (intent.action === 'skip') {
      const clicked = Boolean(state.skipControl && safeClick(state.skipControl, 300));
      return {
        handled: clicked,
        mechanism: clicked ? 'skip-click' : 'none',
        actionTaken: clicked ? 'CLICKING_SKIP' : 'UNHANDLED',
        skipClicked: clicked,
        muted: false,
        accelerated: false
      };
    }

    if (intent.action === 'speedup') {
      if (!this.capabilities.supportsSpeedUp || state.isLiveStream || !video) {
        return {
          handled: false,
          mechanism: 'none',
          actionTaken: 'UNSUPPORTED',
          skipClicked: false,
          muted: false,
          accelerated: false,
          unsupported: true,
          reason: state.isLiveStream ? 'Live stream forbids speed-up' : 'Platform DRM forbids speed-up'
        };
      }
      const rate = intent.rate ?? 2.0;
      const ok = intent.playerManager.applySpeedUp(video, rate);
      return {
        handled: ok,
        mechanism: ok ? 'speed-up' : 'none',
        actionTaken: ok ? 'FAST_FORWARDED' : 'UNHANDLED',
        skipClicked: false,
        muted: false,
        accelerated: ok,
        rateApplied: ok ? video.playbackRate : undefined
      };
    }

    if (intent.action === 'mute') {
      if (!video) {
        return {
          handled: false,
          mechanism: 'none',
          actionTaken: 'UNHANDLED',
          skipClicked: false,
          muted: false,
          accelerated: false
        };
      }
      const ok = intent.playerManager.applyMute(video);
      const isMutedNow = ok || Boolean(video.muted);
      return {
        handled: isMutedNow,
        mechanism: isMutedNow ? 'mute' : 'none',
        actionTaken: isMutedNow ? 'MUTED' : 'UNHANDLED',
        skipClicked: false,
        muted: isMutedNow,
        accelerated: false
      };
    }

    return {
      handled: false,
      mechanism: 'none',
      actionTaken: 'NONE',
      skipClicked: false,
      muted: false,
      accelerated: false
    };
  }

  handleAdEnd(): void {
    // Optional override
  }

  onNavigate(): void {
    this.lastVideo = null;
    this.lastContainer = null;
  }

  getObserverConfig(): MutationObserverInit {
    return {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'disabled', 'aria-hidden', 'data-ad-state']
    };
  }

  cleanup(): void {
    this.lastVideo = null;
    this.lastContainer = null;
  }
}
