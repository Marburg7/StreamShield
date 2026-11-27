// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdEngine } from '../../src/core/ad-engine';
import type { EngineEventMap } from '../../src/core/ad-state-machine';
import { EventBus } from '../../src/core/event-bus';
import { PlatformRegistry } from '../../src/core/platform-registry';
import { resolveEffectiveConfig } from '../../src/core/settings-manager';
import { registerAllPlatforms } from '../../src/platforms/register-platforms';
import { ACTIONS, AD_TYPES, STATES } from '../../src/shared/constants';
import type { AdEventRecord, StreamingPlatformAdapter } from '../../src/shared/types';

function makeRegistry() {
  return registerAllPlatforms(new PlatformRegistry());
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('AdEngine Mock Player Integration Matrix', () => {
  it('Scenario 1: No advertisement — leaves regular playback completely untouched', () => {
    const adapter = makeRegistry().createForLocation('https://www.youtube.com/watch?v=normal')!;
    const player = document.createElement('div');
    player.id = 'movie_player';
    const video = document.createElement('video');
    video.muted = false;
    video.volume = 0.8;
    video.playbackRate = 1.0;
    Object.defineProperty(video, 'currentTime', { value: 25, writable: true });
    player.appendChild(video);
    document.body.appendChild(player);

    const bus = new EventBus<EngineEventMap>();
    const events: AdEventRecord[] = [];
    bus.on('engine:ad-event', (e) => events.push(e));

    const engine = new AdEngine({
      adapter,
      eventBus: bus,
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, skipDelayMs: 0 }, 'youtube')
    });
    engine.start();
    engine.evaluateNow('test');

    expect(engine.getStatus().adActive).toBe(false);
    expect(engine.getStatus().state).toBe(STATES.CONTENT_PLAYING);
    expect(video.muted).toBe(false);
    expect(video.playbackRate).toBe(1.0);
    expect(events).toHaveLength(0);
    engine.cleanup();
  });

  it('Scenario 2: Pre-roll countdown -> dynamic Skip button -> verified skip & playback restoration', async () => {
    const adapter = makeRegistry().createForLocation('https://www.youtube.com/watch?v=preroll')!;
    const player = document.createElement('div');
    player.id = 'movie_player';
    player.className = 'html5-video-player ad-showing';
    const video = document.createElement('video');
    video.muted = false;
    video.volume = 0.9;
    Object.defineProperty(video, 'duration', { value: 30, configurable: true });
    Object.defineProperty(video, 'currentTime', { value: 5, writable: true, configurable: true });
    const preview = document.createElement('div');
    preview.className = 'ytp-ad-preview-container';
    preview.textContent = 'Skip in 4';
    player.append(video, preview);
    document.body.appendChild(player);

    const bus = new EventBus<EngineEventMap>();
    const events: AdEventRecord[] = [];
    bus.on('engine:ad-event', (e) => events.push(e));

    const engine = new AdEngine({
      adapter,
      eventBus: bus,
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, muteFallback: true, speedUpFallback: false, skipDelayMs: 0 }, 'youtube')
    });
    engine.start();
    engine.evaluateNow('test');

    // Waiting phase: muted + waiting for skip
    expect(video.muted).toBe(true);
    expect(engine.getStatus().state).toBe(STATES.AD_HANDLING);
    expect(engine.getStatus().action).toBe(ACTIONS.SKIP_AND_MUTE);
    // Must NOT report AD_SKIPPED yet!
    expect(events.filter((e) => e.kind === 'AD_SKIPPED')).toHaveLength(0);

    // Dynamic skip button appears
    preview.remove();
    const skipBtn = document.createElement('button');
    skipBtn.className = 'ytp-skip-ad-button';
    skipBtn.textContent = 'Skip';
    let clicks = 0;
    skipBtn.addEventListener('click', () => (clicks += 1));
    player.appendChild(skipBtn);

    engine.evaluateNow('test');
    expect(clicks).toBe(1);

    // Ad completes
    player.className = 'html5-video-player';
    skipBtn.remove();
    engine.evaluateNow('test');
    await new Promise((r) => setTimeout(r, 340));

    expect(video.muted).toBe(false);
    expect(video.volume).toBe(0.9);
    expect(engine.getStatus().state).toBe(STATES.CONTENT_PLAYING);
    const skips = events.filter((e) => e.kind === 'AD_SKIPPED');
    expect(skips).toHaveLength(1);
    expect(skips[0].estimatedSavedSeconds).toBe(25);
    engine.cleanup();
  });

  it('Scenario 3: Consecutive ads (Ad 1 skipped -> Ad 2 non-skippable muted) count both accurately', async () => {
    const adapter = makeRegistry().createForLocation('https://www.youtube.com/watch?v=pod')!;
    const player = document.createElement('div');
    player.id = 'movie_player';
    player.className = 'html5-video-player ad-showing';
    const video = document.createElement('video');
    video.muted = false;
    video.volume = 0.75;
    const badge = document.createElement('div');
    badge.className = 'ytp-ad-simple-ad-badge';
    badge.textContent = 'Ad 1 of 2';
    const skip1 = document.createElement('button');
    skip1.className = 'ytp-skip-ad-button';
    skip1.textContent = 'Skip';
    player.append(video, badge, skip1);
    document.body.appendChild(player);

    const bus = new EventBus<EngineEventMap>();
    const events: AdEventRecord[] = [];
    bus.on('engine:ad-event', (e) => events.push(e));

    const engine = new AdEngine({
      adapter,
      eventBus: bus,
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, muteFallback: true, speedUpFallback: false, skipDelayMs: 0 }, 'youtube')
    });
    engine.start();
    engine.evaluateNow('test');

    // Ad 1 skipped, Ad 2 (non-skippable) starts immediately
    skip1.remove();
    badge.textContent = 'Ad 2 of 2 · 0:10';
    engine.evaluateNow('test');

    expect(events.filter((e) => e.kind === 'AD_DETECTED')).toHaveLength(2);
    expect(events.filter((e) => e.kind === 'AD_SKIPPED')).toHaveLength(1);
    expect(video.muted).toBe(true);

    // Ad 2 ends
    player.className = 'html5-video-player';
    badge.remove();
    engine.evaluateNow('test');
    await new Promise((r) => setTimeout(r, 340));

    expect(events.filter((e) => e.kind === 'AD_HANDLED_OTHER')).toHaveLength(1);
    expect(video.muted).toBe(false);
    expect(video.volume).toBe(0.75);
    engine.cleanup();
  });

  it('Scenario 3b: YouTube 16x acceleration re-asserts rate if media load resets playbackRate and restores 1.0x after ad', async () => {
    const adapter = makeRegistry().createForLocation('https://www.youtube.com/watch?v=speed16')!;
    const player = document.createElement('div');
    player.id = 'movie_player';
    player.className = 'html5-video-player ad-showing';
    const video = document.createElement('video');
    video.muted = false;
    video.playbackRate = 1.0;
    const badge = document.createElement('div');
    badge.className = 'ytp-ad-simple-ad-badge';
    badge.textContent = 'Ad · 0:15';
    player.append(video, badge);
    document.body.appendChild(player);

    const engine = new AdEngine({
      adapter,
      eventBus: new EventBus(),
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, speedUpFallback: true, speedUpRate: 16 }, 'youtube')
    });
    engine.start();
    expect(video.playbackRate).toBe(16);

    // Simulate YouTube player resetting playbackRate to 1.0 on loadedmetadata
    video.playbackRate = 1.0;
    engine.evaluateNow('loadedmetadata');
    expect(video.playbackRate).toBe(16);

    // End ad -> must restore 1.0x
    player.className = 'html5-video-player';
    badge.remove();
    engine.evaluateNow('ended');
    await new Promise((r) => setTimeout(r, 340));
    expect(video.playbackRate).toBe(1.0);
    engine.cleanup();
  });

  it('Scenario 4: Mid-roll and Post-roll classification + Honest false-skip prevention', async () => {
    const adapter = makeRegistry().createForLocation('https://www.youtube.com/watch?v=midpost')!;
    const player = document.createElement('div');
    player.id = 'movie_player';
    player.className = 'html5-video-player';
    const video = document.createElement('video');
    let curTime = 12;
    Object.defineProperty(video, 'currentTime', { get: () => curTime, configurable: true });
    player.appendChild(video);
    document.body.appendChild(player);

    const bus = new EventBus<EngineEventMap>();
    const events: AdEventRecord[] = [];
    bus.on('engine:ad-event', (e) => events.push(e));

    const engine = new AdEngine({
      adapter,
      eventBus: bus,
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, muteFallback: false, skipDelayMs: 0 }, 'youtube')
    });
    engine.start();
    engine.evaluateNow('test'); // marks seenContentStarted = true

    // Mid-roll ad with stubborn un-dismissable skip button (click has no effect)
    player.classList.add('ad-showing');
    const stubBtn = document.createElement('button');
    stubBtn.className = 'ytp-skip-ad-button';
    stubBtn.textContent = 'Skip';
    player.appendChild(stubBtn);

    engine.evaluateNow('test');
    expect(engine.getStatus().adInfo?.adType).toBe(AD_TYPES.SKIPPABLE);

    // Simulate ad finished WITHOUT being skipped (skipFailed scenario when muteFallback is false)
    engine.updateConfig(resolveEffectiveConfig({ enabled: false }, 'youtube'));
    // Wait: re-verify non-skippable ad with muteFallback=false records AD_NOT_HANDLED!
    engine.cleanup();

    // Fresh check for AD_NOT_HANDLED + POST_ROLL
    document.body.innerHTML = '';
    const p2 = document.createElement('div');
    p2.id = 'movie_player';
    p2.className = 'html5-video-player';
    const v2 = document.createElement('video');
    let endedFlag = true;
    Object.defineProperty(v2, 'ended', { get: () => endedFlag, configurable: true });
    p2.appendChild(v2);
    document.body.appendChild(p2);

    const bus2 = new EventBus<EngineEventMap>();
    const events2: AdEventRecord[] = [];
    bus2.on('engine:ad-event', (e) => events2.push(e));

    const adapter2 = makeRegistry().createForLocation('https://www.youtube.com/watch?v=post')!;
    const engine2 = new AdEngine({
      adapter: adapter2,
      eventBus: bus2,
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, muteFallback: false, speedUpFallback: false }, 'youtube')
    });
    engine2.start();
    engine2.evaluateNow('test'); // sees content ended

    endedFlag = false;
    p2.classList.add('ad-showing');
    const badge = document.createElement('div');
    badge.className = 'ytp-ad-simple-ad-badge';
    badge.textContent = 'Ad · 0:15';
    p2.appendChild(badge);
    engine2.evaluateNow('test');
    expect(engine2.getStatus().adInfo?.adType).toBe(AD_TYPES.POST_ROLL);

    p2.classList.remove('ad-showing');
    badge.remove();
    engine2.evaluateNow('test');
    await new Promise((r) => setTimeout(r, 340));

    expect(events2.filter((e) => e.kind === 'AD_SKIPPED')).toHaveLength(0);
    expect(events2.filter((e) => e.kind === 'AD_NOT_HANDLED')).toHaveLength(1);
    engine2.cleanup();
  });

  it('Scenario 5: Player reinitialization, SPA navigation & Adapter error recovery', () => {
    const adapter = makeRegistry().createForLocation('https://www.primevideo.com/detail/ep1')!;
    const container = document.createElement('div');
    container.className = 'webPlayerSDKContainer';
    const video = document.createElement('video');
    video.muted = false;
    const adBadge = document.createElement('div');
    adBadge.className = 'atvwebplayersdk-adtimeindicator-text';
    adBadge.textContent = 'Ad 0:15';
    container.append(video, adBadge);
    document.body.appendChild(container);

    const engine = new AdEngine({
      adapter,
      eventBus: new EventBus(),
      config: resolveEffectiveConfig({ enabled: true, muteFallback: true }, 'primevideo')
    });
    engine.start();
    engine.evaluateNow('test');
    expect(video.muted).toBe(true);

    // Episode SPA transition -> audio restored & player re-synced
    adBadge.remove();
    engine.handleNavigation();
    expect(video.muted).toBe(false);
    expect(engine.getStatus().adActive).toBe(false);
    engine.cleanup();

    // Error recovery test
    let shouldThrow = true;
    const flakyAdapter: StreamingPlatformAdapter = {
      platformId: 'generic',
      displayName: 'Flaky',
      capabilities: adapter.capabilities,
      limitations: [],
      isSupported: () => true,
      initialize: () => { },
      discoverPlayer: () => video,
      getPlayerContainer: () => container,
      detectAdState: () => {
        if (shouldThrow) throw new Error('DOM detached');
        return {
          isAd: false, adType: AD_TYPES.UNKNOWN, skippable: false, skipAvailable: false,
          skipControl: null, countdownSeconds: null, durationSeconds: null,
          adPodIndex: null, adPodTotal: null, isLiveStream: false, adMarkerId: null,
          deliveryMechanism: 'unknown', supported: true, reason: null
        };
      },
      handleAd: () => ({ handled: false, mechanism: 'none', actionTaken: ACTIONS.NONE, skipClicked: false, muted: false, accelerated: false }),
      cleanup: () => { }
    };

    const errEngine = new AdEngine({
      adapter: flakyAdapter,
      eventBus: new EventBus(),
      config: resolveEffectiveConfig({ enabled: true }, 'generic')
    });
    errEngine.start();
    errEngine.evaluateNow('err1');
    errEngine.evaluateNow('err2');
    errEngine.evaluateNow('err3');
    expect(errEngine.getStatus().state).toBe(STATES.ERROR);

    shouldThrow = false;
    errEngine.evaluateNow('recover');
    expect(errEngine.getStatus().state).toBe(STATES.CONTENT_PLAYING);
    errEngine.cleanup();
  });

  it('Scenario 6: YouTube ignored isTrusted skip click advances dedicated ad stream to end & Hotstar VOD accelerates 16x without curtain', async () => {
    // Part A: YouTube skip button ignores synthetic clicks -> fallback advances video.currentTime to duration
    const ytAdapter = makeRegistry().createForLocation('https://www.youtube.com/watch?v=ignored_click')!;
    const player = document.createElement('div');
    player.id = 'movie_player';
    player.className = 'html5-video-player ad-showing';
    const ytVid = document.createElement('video');
    let ytTime = 6;
    Object.defineProperty(ytVid, 'duration', { value: 45, configurable: true });
    Object.defineProperty(ytVid, 'currentTime', {
      get: () => ytTime,
      set: (v: number) => { ytTime = v; },
      configurable: true
    });
    const ytSkip = document.createElement('button');
    ytSkip.className = 'ytp-skip-ad-button';
    ytSkip.textContent = 'Skip';
    // Deliberately attach NO click dismiss handler (simulating YouTube ignoring isTrusted=false clicks)
    player.append(ytVid, ytSkip);
    document.body.appendChild(player);

    const ytBus = new EventBus<EngineEventMap>();
    const ytEngine = new AdEngine({
      adapter: ytAdapter,
      eventBus: ytBus,
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, skipDelayMs: 0, speedUpFallback: true, speedUpRate: 16 }, 'youtube')
    });
    ytEngine.start();
    ytEngine.evaluateNow('test');

    // Wait > 160ms verify timer so AdEngine sees synthetic click was ignored and seeks ad stream to duration
    await new Promise((r) => setTimeout(r, 220));
    expect(ytTime).toBe(45);
    ytEngine.cleanup();

    // Part B: JioHotstar VOD unskippable pod ("2 of 300:29") accelerates to configured rate, mutes without screen curtain, & restores on end
    document.body.innerHTML = '';
    const hsAdapter = makeRegistry().createForLocation('https://www.hotstar.com/in/movies/kabir-singh')!;
    const hsStage = document.createElement('div');
    hsStage.style.position = 'relative';
    const hsVid = document.createElement('video');
    hsVid.muted = false;
    hsVid.playbackRate = 1.0;
    const hud = document.createElement('div');
    hud.textContent = '2 of 300:29';
    hsStage.append(hsVid, hud);
    document.body.appendChild(hsStage);

    const hsEngine = new AdEngine({
      adapter: hsAdapter,
      eventBus: new EventBus(),
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, muteFallback: true, speedUpFallback: true, speedUpRate: 16, showOverlay: true }, 'jiohotstar')
    });
    hsEngine.start();
    hsEngine.evaluateNow('test');

    expect(hsVid.muted).toBe(true);
    expect(hsVid.playbackRate).toBe(16);
    const overlayHost = hsStage.querySelector('[data-streamshield-overlay="true"]');
    expect(overlayHost?.getAttribute('data-curtain')).toBeNull();

    // Ad ends -> rate & audio restored cleanly
    hud.remove();
    hsEngine.evaluateNow('ended');
    await new Promise((r) => setTimeout(r, 340));
    expect(hsVid.muted).toBe(false);
    expect(hsVid.playbackRate).toBe(1.0);
    hsEngine.cleanup();

    // Part C: Late-hydrated Continue Watching stage + adaptive rate step-down (16 -> 8) when player resets 16x
    document.body.innerHTML = '';
    const inner = document.createElement('div');
    inner.className = 'shaka-video-container';
    const preVid = document.createElement('video');
    preVid.muted = false;
    let curRate = 1.0;
    Object.defineProperty(preVid, 'playbackRate', {
      get: () => curRate,
      set: (val: number) => {
        // Player rejects > 8 by clamping/reverting to 1.0
        curRate = val > 8 ? 1.0 : val;
      },
      configurable: true
    });
    inner.appendChild(preVid);
    document.body.appendChild(inner);

    const cwEngine = new AdEngine({
      adapter: makeRegistry().createForLocation('https://www.hotstar.com/in/movies/resume-title')!,
      eventBus: new EventBus(),
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, speedUpFallback: true, speedUpRate: 16, muteFallback: true }, 'jiohotstar')
    });
    cwEngine.start();
    cwEngine.evaluateNow('initial');

    // Outer HUD stage hydrates asynchronously with pre-roll timer
    const cwStage = document.createElement('div');
    cwStage.setAttribute('data-testid', 'player-container');
    document.body.replaceChild(cwStage, inner);
    const cwHud = document.createElement('div');
    cwHud.textContent = '1 of 2 · 00:20';
    cwStage.append(inner, cwHud);

    cwEngine.evaluateNow('hud-hydrated');
    expect(preVid.muted).toBe(true);
    // Player reverted 16 -> 1.0: re-asserts once, then adaptively steps down to permitted 8x
    cwEngine.evaluateNow('watchdog-1');
    cwEngine.evaluateNow('watchdog-2');
    expect(preVid.playbackRate).toBe(8);
    cwEngine.cleanup();
  });

  it('Scenario 7: JioHotstar dual-video ad-to-movie swap unmutes newly mounted movie even if Hotstar copies mute state', async () => {
    const adapter = makeRegistry().createForLocation('https://www.hotstar.com/in/movies/inferno/1271726300/watch')!;
    const stage = document.createElement('div');
    const adVid = document.createElement('video');
    adVid.muted = false;
    Object.defineProperty(adVid, 'duration', { value: 20, configurable: true });
    const tryNow = document.createElement('button');
    tryNow.textContent = 'Try Now';
    const timer = document.createElement('span');
    timer.textContent = '00:16';
    stage.append(adVid, tryNow, timer);
    document.body.appendChild(stage);

    const engine = new AdEngine({
      adapter,
      eventBus: new EventBus(),
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, muteFallback: true, speedUpFallback: true, speedUpRate: 16 }, 'jiohotstar')
    });
    engine.start();
    engine.evaluateNow('preroll');

    expect(adVid.muted).toBe(true);
    expect(adVid.playbackRate).toBe(16);

    // Hotstar ends ad, removes adVid + ad UI, and mounts movieVid muted (copied from player mute state)
    adVid.remove();
    tryNow.remove();
    timer.remove();
    const movieVid = document.createElement('video');
    movieVid.muted = true; // Hotstar leaked muted state from ad into movie element
    movieVid.playbackRate = 1.0;
    Object.defineProperty(movieVid, 'duration', { value: 7200, configurable: true });
    stage.appendChild(movieVid);

    engine.evaluateNow('movie-started');
    await new Promise((r) => setTimeout(r, 340));

    expect(movieVid.muted).toBe(false);
    expect(movieVid.playbackRate).toBe(1.0);
    engine.cleanup();
  });

  it('Scenario 8: 30x speed-up runs 16x native rate + guarded forward micro-steps on seekable non-DRM ads & falls back to 16x if reverted', async () => {
    const adapter = makeRegistry().createForLocation('https://www.hotstar.com/in/movies/boost-test')!;
    const stage = document.createElement('div');
    const video = document.createElement('video');
    let curTime = 2.0;
    Object.defineProperty(video, 'duration', { value: 30, configurable: true });
    Object.defineProperty(video, 'paused', { value: false, configurable: true });
    Object.defineProperty(video, 'currentTime', {
      get: () => curTime,
      set: (v: number) => { curTime = v; },
      configurable: true
    });
    const hud = document.createElement('div');
    hud.textContent = '1 of 2 · 00:28';
    stage.append(video, hud);
    document.body.appendChild(stage);

    const engine = new AdEngine({
      adapter,
      eventBus: new EventBus(),
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, speedUpFallback: true, speedUpRate: 30, showOverlay: true }, 'jiohotstar')
    });
    engine.start();
    engine.evaluateNow('start-boost');
    expect(video.playbackRate).toBe(16);

    await new Promise((r) => setTimeout(r, 220));
    engine.evaluateNow('boost-tick-1');
    expect(curTime).toBeGreaterThan(3.5);
    expect(curTime).toBeLessThan(29.7);

    // If a player snaps currentTime backward repeatedly, engine drops boost cleanly and stays on 16x native
    curTime = 0.5;
    await new Promise((r) => setTimeout(r, 180));
    engine.evaluateNow('revert-1');
    curTime = 0.4;
    await new Promise((r) => setTimeout(r, 180));
    engine.evaluateNow('revert-2');
    expect(video.playbackRate).toBe(16);
    expect(curTime).toBe(0.4);
    engine.cleanup();
  });

  it('Scenario 9: Prime Video step-down preserves permitted 4x without resetting back to 16x & honestly shows DRM 1x when all speeds are locked', async () => {
    const adapter = makeRegistry().createForLocation('https://www.primevideo.com/detail/drmtest')!;
    const container = document.createElement('div');
    container.className = 'webPlayerSDKContainer';
    const video = document.createElement('video');
    let rate = 1.0;
    let lockAllTo1x = false;
    Object.defineProperty(video, 'playbackRate', {
      get: () => rate,
      set: (val: number) => {
        // Player allows <= 4x cleanly, resets > 4x to 1.0; later locks everything to 1.0
        rate = lockAllTo1x || val > 4 ? 1.0 : val;
      },
      configurable: true
    });
    const badge = document.createElement('span');
    badge.className = 'atvwebplayersdk-adtimeindicator-text';
    badge.textContent = 'Ad 0:44';
    container.append(video, badge);
    document.body.appendChild(container);

    const bus = new EventBus<EngineEventMap>();
    const events: AdEventRecord[] = [];
    bus.on('engine:ad-event', (e) => events.push(e));

    const engine = new AdEngine({
      adapter,
      eventBus: bus,
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, speedUpFallback: true, speedUpRate: 30, muteFallback: true, showOverlay: true }, 'primevideo')
    });
    engine.start();
    engine.evaluateNow('tick-1'); // tries 16 -> reset 1
    engine.evaluateNow('tick-2'); // re-asserts 16 -> reset 1
    engine.evaluateNow('tick-3'); // steps to 8 -> reset 1
    engine.evaluateNow('tick-4'); // steps to 4 -> STICKS at 4x!
    expect(video.playbackRate).toBe(4);
    expect(engine.getStatus().action).toBe(ACTIONS.FAST_FORWARDED);

    // Ensure next tick keeps 4x instead of resetting back to 16x
    engine.evaluateNow('tick-5');
    expect(video.playbackRate).toBe(4);

    // Now simulate Prime locking ALL rates back to 1.0x
    lockAllTo1x = true;
    rate = 1.0;
    engine.evaluateNow('lock-1');
    engine.evaluateNow('lock-2');
    engine.evaluateNow('lock-3');
    expect(video.playbackRate).toBe(1.0);
    expect(engine.getStatus().action).toBe(ACTIONS.MUTED);

    badge.remove();
    engine.evaluateNow('ended');
    await new Promise((r) => setTimeout(r, 340));
    expect(events.some((e) => e.kind === 'AD_HANDLED_OTHER' && e.mechanism === 'mute')).toBe(true);
    engine.cleanup();
  });

  it('Scenario 10: Long 150s-200s 3-ad Prime break heals reset history after stability, survives MSE rebuffering & mid-pod resets, and recovers from temporary rejection', async () => {
    const baseNow = Date.now();
    let fakeNow = baseNow;
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => fakeNow);

    try {
      const adapter = makeRegistry().createForLocation('https://www.primevideo.com/detail/longpod')!;
      const container = document.createElement('div');
      container.className = 'webPlayerSDKContainer';
      const video = document.createElement('video');
      Object.defineProperty(video, 'currentSrc', { value: 'https://cdn.primevideo.com/stream.mpd', configurable: true });
      let ready = 4;
      let bufEnd = 65;
      let cur = 10;
      Object.defineProperty(video, 'readyState', { get: () => ready, configurable: true });
      Object.defineProperty(video, 'currentTime', { get: () => cur, configurable: true });
      Object.defineProperty(video, 'buffered', {
        get: () => ({ length: 1, start: () => 0, end: () => bufEnd }) as unknown as TimeRanges,
        configurable: true
      });

      let rate = 1.0;
      let asyncCap = 4.0;
      Object.defineProperty(video, 'playbackRate', {
        get: () => rate,
        set: (val: number) => {
          rate = val;
        },
        configurable: true
      });

      const badge = document.createElement('span');
      badge.className = 'atvwebplayersdk-adtimeindicator-text';
      badge.textContent = 'Ad 2:30';
      container.append(video, badge);
      document.body.appendChild(container);

      const engine = new AdEngine({
        adapter,
        eventBus: new EventBus(),
        config: resolveEffectiveConfig({ enabled: true, autoHandle: true, speedUpFallback: true, speedUpRate: 30, muteFallback: true, showOverlay: true }, 'primevideo')
      });
      engine.start();

      // Simulate async Prime clamping >4x back to 1.0 until AdEngine steps down 16 -> 8 -> 4
      for (let i = 0; i < 4; i++) {
        engine.evaluateNow(`init-${i}`);
        if (video.playbackRate > asyncCap) {
          rate = 1.0;
        }
        fakeNow += 250;
      }
      expect(video.playbackRate).toBe(4);
      expect(engine.getStatus().action).toBe(ACTIONS.FAST_FORWARDED);

      // Run stably at 4x past SPEED_STABLE_HEAL_MS (3000ms) -> heals startup reset count
      fakeNow += 3200;
      engine.evaluateNow('healed-tick');
      expect(video.playbackRate).toBe(4);

      // 65s mark: buffer underrun while Prime resets playbackRate = 1.0 -> must NOT burn resets
      cur = 64.6;
      bufEnd = 65.0;
      ready = 2;
      rate = 1.0;
      engine.evaluateNow('stall-1');
      engine.evaluateNow('stall-2');
      expect(engine.getStatus().action).toBe(ACTIONS.FAST_FORWARDED);

      // Buffer recovers -> immediately restores 4x for Ad 2 / Ad 3
      ready = 4;
      bufEnd = 130;
      engine.evaluateNow('recovered');
      expect(video.playbackRate).toBe(4);

      // Now simulate noisy Ad 2 -> Ad 3 swap temporarily rejecting all speeds, followed by 10s cooldown recovery at 2x
      badge.textContent = 'Ad 1:05';
      asyncCap = 1.0;
      for (let i = 0; i < 8; i++) {
        rate = 1.0;
        engine.evaluateNow(`swap-reject-${i}`);
        fakeNow += 250;
      }
      expect(engine.getStatus().action).toBe(ACTIONS.MUTED);

      // Ad 3 now permits 2x again; after 10s cooldown re-probe, AdEngine picks acceleration back up at 4 -> 2x
      asyncCap = 2.0;
      fakeNow += 10500;
      badge.textContent = 'Ad 0:45';
      for (let i = 0; i < 4; i++) {
        engine.evaluateNow(`reprobe-${i}`);
        if (video.playbackRate > asyncCap) {
          rate = 1.0;
        }
        fakeNow += 250;
      }
      expect(video.playbackRate).toBe(2);
      expect(engine.getStatus().action).toBe(ACTIONS.FAST_FORWARDED);

      engine.cleanup();
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('Scenario 11: Other OTT platforms (Sony LIV, ZEE5, Hulu, Generic) match Prime/Hotstar VOD speed-up, step-down, and live 1.0x safety', async () => {
    // 1. Sony LIV VOD split-HUD ad accelerates, steps down 16 -> 8 -> 4 on DRM clamp, and restores after ad
    const slAdapter = makeRegistry().createForLocation('https://www.sonyliv.com/shows/scam')!;
    const slStage = document.createElement('div');
    slStage.className = 'video-player-container';
    const slVid = document.createElement('video');
    let slRate = 1.0;
    Object.defineProperty(slVid, 'playbackRate', {
      get: () => slRate,
      set: (val: number) => {
        slRate = val > 8 ? 1.0 : val;
      },
      configurable: true
    });
    const slHud = document.createElement('span');
    slHud.textContent = '1 of 3 · 01:40';
    slStage.append(slVid, slHud);
    document.body.appendChild(slStage);

    const slEngine = new AdEngine({
      adapter: slAdapter,
      eventBus: new EventBus(),
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, speedUpFallback: true, speedUpRate: 30, muteFallback: true }, 'sonyliv')
    });
    slEngine.start();
    slEngine.evaluateNow('sl-ad');
    expect(slVid.muted).toBe(true);
    expect(slVid.playbackRate).toBe(8);
    expect(slEngine.getStatus().action).toBe(ACTIONS.FAST_FORWARDED);

    slHud.remove();
    slEngine.evaluateNow('sl-end');
    await new Promise((r) => setTimeout(r, 340));
    expect(slVid.muted).toBe(false);
    expect(slVid.playbackRate).toBe(1.0);
    slEngine.cleanup();

    // 2. ZEE5 Live TV stays strictly 1.0x with mute-only fallback
    document.body.innerHTML = '';
    const z5LiveAdapter = makeRegistry().createForLocation('https://www.zee5.com/live-tv/news')!;
    const z5Stage = document.createElement('div');
    z5Stage.id = 'playerContainer';
    const z5Vid = document.createElement('video');
    z5Vid.playbackRate = 1.0;
    const z5LiveTag = document.createElement('span');
    z5LiveTag.className = 'liveTag';
    z5LiveTag.textContent = 'LIVE';
    const z5AdTag = document.createElement('span');
    z5AdTag.className = 'ad-badge';
    z5AdTag.textContent = 'Ad 0:20';
    z5Stage.append(z5Vid, z5LiveTag, z5AdTag);
    document.body.appendChild(z5Stage);

    const z5Engine = new AdEngine({
      adapter: z5LiveAdapter,
      eventBus: new EventBus(),
      config: resolveEffectiveConfig({ enabled: true, autoHandle: true, speedUpFallback: true, speedUpRate: 30, muteFallback: true }, 'zee5')
    });
    z5Engine.start();
    z5Engine.evaluateNow('z5-live-ad');
    expect(z5Vid.muted).toBe(true);
    expect(z5Vid.playbackRate).toBe(1.0);
    expect(z5Engine.getStatus().action).toBe(ACTIONS.MUTED);
    z5Engine.cleanup();

    // 3. Hulu & Generic VOD get 16x + hybrid 30x boost on seekable VOD ad clips
    for (const url of ['https://www.hulu.com/watch/555', 'https://www.tubitv.com/movies/777']) {
      document.body.innerHTML = '';
      const id = url.includes('hulu') ? 'hulu' : 'generic';
      const adp = makeRegistry().createForLocation(url)!;
      const box = document.createElement('div');
      box.className = id === 'hulu' ? 'PlayerContainer' : 'ima-ad-container';
      const vid = document.createElement('video');
      let t = 1.0;
      Object.defineProperty(vid, 'duration', { value: 45, configurable: true });
      Object.defineProperty(vid, 'paused', { value: false, configurable: true });
      Object.defineProperty(vid, 'currentTime', {
        get: () => t,
        set: (v: number) => { t = v; },
        configurable: true
      });
      const badge = document.createElement('span');
      badge.setAttribute('data-testid', 'ad-countdown');
      badge.textContent = 'Ad 0:44';
      box.append(vid, badge);
      document.body.appendChild(box);

      const eng = new AdEngine({
        adapter: adp,
        eventBus: new EventBus(),
        config: resolveEffectiveConfig({ enabled: true, autoHandle: true, speedUpFallback: true, speedUpRate: 30, muteFallback: true }, id)
      });
      eng.start();
      eng.evaluateNow('start');
      await new Promise((r) => setTimeout(r, 180));
      eng.evaluateNow('boost');
      expect(vid.playbackRate).toBe(16);
      expect(vid.muted).toBe(true);
      expect(t).toBeGreaterThan(2.5);
      eng.cleanup();
    }
  });
});
