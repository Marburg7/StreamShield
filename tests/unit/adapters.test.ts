// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { PlatformRegistry } from '../../src/core/platform-registry';
import { registerAllPlatforms } from '../../src/platforms/register-platforms';
import { AD_TYPES } from '../../src/shared/constants';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('PlatformRegistry & All 9 Adapters', () => {
  it('resolves dedicated platforms before generic fallback and ignores Amazon shopping pages', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    expect(registry.resolve('https://www.youtube.com/watch?v=123')?.id).toBe('youtube');
    expect(registry.resolve('https://www.youtube.com/shorts/abc')?.id).toBe('youtube');
    expect(registry.resolve('https://www.jiohotstar.com/in/sports/live')?.id).toBe('jiohotstar');
    expect(registry.resolve('https://www.hotstar.com/in/shows/1')?.id).toBe('jiohotstar');
    expect(registry.resolve('https://www.jiocinema.com/movies/1')?.id).toBe('jiohotstar');
    expect(registry.resolve('https://www.primevideo.com/detail/1')?.id).toBe('primevideo');
    expect(registry.resolve('https://www.amazon.in/gp/video/detail/1')?.id).toBe('primevideo');
    expect(registry.resolve('https://www.amazon.in/-/en/gp/video/detail/1')?.id).toBe('primevideo');
    expect(registry.resolve('https://www.amazon.in/Amazon-Video/b/1')?.id).toBe('primevideo');
    expect(registry.resolve('https://www.amazon.in/dp/B09ABC')?.id).toBe('generic');
    expect(registry.resolve('https://www.netflix.com/watch/123')?.id).toBe('netflix');
    expect(registry.resolve('https://www.sonyliv.com/shows/1')?.id).toBe('sonyliv');
    expect(registry.resolve('https://www.zee5.com/movies/1')?.id).toBe('zee5');
    expect(registry.resolve('https://www.hulu.com/watch/1')?.id).toBe('hulu');
    expect(registry.resolve('https://www.disneyplus.com/video/1')?.id).toBe('disneyplus');
    expect(registry.resolve('https://www.tubitv.com/movies/1')?.id).toBe('generic');
  });

  it('YouTube adapter ignores inline hover-preview player and detects watch/modern skip UI', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const yt = registry.createForLocation('https://www.youtube.com/watch?v=test')!;

    // Inline preview player must be ignored
    const previewWrap = document.createElement('ytd-video-preview');
    const inlinePlayer = document.createElement('div');
    inlinePlayer.id = 'inline-preview-player';
    inlinePlayer.className = 'html5-video-player';
    inlinePlayer.appendChild(document.createElement('video'));
    previewWrap.appendChild(inlinePlayer);
    document.body.appendChild(previewWrap);
    expect(yt.discoverPlayer()).toBeNull();

    // Main movie_player discovered properly
    const player = document.createElement('div');
    player.id = 'movie_player';
    player.className = 'html5-video-player ad-showing';
    const video = document.createElement('video');
    const skipBtn = document.createElement('button');
    skipBtn.className = 'ytp-skip-ad-button';
    skipBtn.textContent = 'Skip';
    player.append(video, skipBtn);
    document.body.appendChild(player);

    expect(yt.discoverPlayer()).toBe(video);
    const adState = yt.detectAdState(video, player);
    expect(adState.isAd).toBe(true);
    expect(adState.skipAvailable).toBe(true);
    expect(adState.skipControl).toBe(skipBtn);
  });

  it('YouTube adapter skips hidden ytd-watch-flexy player and picks the visible watch player', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const yt = registry.createForLocation('https://www.youtube.com/watch?v=test2')!;

    const hiddenFlexy = document.createElement('ytd-watch-flexy');
    hiddenFlexy.hidden = true;
    const stalePlayer = document.createElement('div');
    stalePlayer.id = 'movie_player';
    stalePlayer.appendChild(document.createElement('video'));
    hiddenFlexy.appendChild(stalePlayer);

    const activeFlexy = document.createElement('ytd-watch-flexy');
    const activePlayer = document.createElement('div');
    activePlayer.id = 'movie_player';
    activePlayer.className = 'html5-video-player ad-showing';
    const activeVideo = document.createElement('video');
    activePlayer.appendChild(activeVideo);
    activeFlexy.appendChild(activePlayer);

    document.body.append(hiddenFlexy, activeFlexy);
    expect(yt.discoverPlayer()).toBe(activeVideo);
    expect(yt.getPlayerContainer(activeVideo)).toBe(activePlayer);
  });

  it('JioHotstar adapter detects Hotstar X obfuscated sibling HUD ("1 of 3 · 00:11" + "Ad" + "Learn More")', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const hs = registry.createForLocation('https://www.hotstar.com/in/shows/123')!;

    // Mimic real Hotstar X DOM: outer stage holds inner video wrapper + sibling obfuscated HUD
    const stage = document.createElement('div');
    stage.className = '_1stage_obfuscated';
    const videoWrap = document.createElement('div');
    videoWrap.className = 'shaka-video-container';
    const video = document.createElement('video');
    videoWrap.appendChild(video);

    const siblingHud = document.createElement('div');
    siblingHud.className = '_overlay_obfuscated';
    const podTimer = document.createElement('span');
    podTimer.textContent = '1 of 3 · 00:11';
    const adPill = document.createElement('span');
    adPill.textContent = 'Ad';
    const cta = document.createElement('button');
    cta.textContent = 'Learn More';
    siblingHud.append(podTimer, adPill, cta);

    stage.append(videoWrap, siblingHud);
    document.body.appendChild(stage);

    expect(hs.discoverPlayer()).toBe(video);
    const state = hs.detectAdState(video, hs.getPlayerContainer(video));
    expect(state.isAd).toBe(true);
    expect(state.adPodIndex).toBe(1);
    expect(state.adPodTotal).toBe(3);
    expect(state.countdownSeconds).toBe(11);
  });

  it('JioHotstar adapter detects split-span pod timer ("1 of 3" + "·" + "00:27") even after 350+ player control nodes', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const hs = registry.createForLocation('https://www.hotstar.com/in/movies/kabir-singh')!;

    const stage = document.createElement('div');
    const inner = document.createElement('div');
    const video = document.createElement('video');
    inner.appendChild(video);

    const controls = document.createElement('div');
    for (let i = 0; i < 350; i++) {
      const dummy = document.createElement('div');
      controls.appendChild(dummy);
    }
    const podWrap = document.createElement('div');
    const s1 = document.createElement('span');
    s1.textContent = '1 of 3';
    const s2 = document.createElement('span');
    s2.textContent = ' · ';
    const s3 = document.createElement('span');
    s3.textContent = '00:27';
    podWrap.append(s1, s2, s3);
    controls.appendChild(podWrap);

    stage.append(inner, controls);
    document.body.appendChild(stage);

    expect(hs.discoverPlayer()).toBe(video);
    const state = hs.detectAdState(video, hs.getPlayerContainer(video));
    expect(state.isAd).toBe(true);
    expect(state.adPodIndex).toBe(1);
    expect(state.adPodTotal).toBe(3);
    expect(state.countdownSeconds).toBe(27);
  });

  it('JioHotstar adapter detects concatenated CSS-pseudo HUD text ("2 of 300:29") and dual-video ad state', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const hs = registry.createForLocation('https://www.hotstar.com/in/movies/kabir-singh')!;

    const stage = document.createElement('div');
    const adVid = document.createElement('video');
    Object.defineProperty(adVid, 'duration', { value: 30, configurable: true });
    Object.defineProperty(adVid, 'paused', { value: false, configurable: true });

    const featureVid = document.createElement('video');
    featureVid.style.display = 'none';
    Object.defineProperty(featureVid, 'duration', { value: 7296, configurable: true });
    Object.defineProperty(featureVid, 'paused', { value: true, configurable: true });

    const hud = document.createElement('div');
    hud.className = ' ON_IMAGE LABEL_CAPTION1_SEMIBOLD ';
    const pod = document.createElement('span');
    pod.textContent = '2 of 3';
    const timer = document.createElement('span');
    timer.textContent = '00:29';
    hud.append(pod, timer);

    stage.append(adVid, featureVid, hud);
    document.body.appendChild(stage);

    expect(hs.discoverPlayer()).toBe(adVid);
    const state = hs.detectAdState(adVid, hs.getPlayerContainer(adVid));
    expect(state.isAd).toBe(true);
    expect(state.adPodIndex).toBe(2);
    expect(state.adPodTotal).toBe(3);
    expect(state.countdownSeconds).toBe(29);
  });

  it('JioHotstar adapter re-resolves late-hydrated outer stage & ignores non-player LIVE badges on /movies/ VOD URLs', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const hs = registry.createForLocation('https://www.hotstar.com/in/movies/kabir-singh')!;

    // First video attaches inside inner wrapper before outer stage mounts
    const inner = document.createElement('div');
    inner.className = 'shaka-video-container';
    const video = document.createElement('video');
    inner.appendChild(video);
    document.body.appendChild(inner);
    expect(hs.discoverPlayer()).toBe(video);

    // Outer player stage + sibling pre-roll HUD ("1/2 · 00:15") hydrates dynamically
    const outerStage = document.createElement('div');
    outerStage.setAttribute('data-testid', 'player-container');
    document.body.replaceChild(outerStage, inner);
    const hud = document.createElement('div');
    hud.textContent = '1/2 · 00:15';
    outerStage.append(inner, hud);

    const updatedContainer = hs.getPlayerContainer(video);
    expect(updatedContainer).toBe(outerStage);
    const adState = hs.detectAdState(video, updatedContainer);
    expect(adState.isAd).toBe(true);
    expect(adState.adPodIndex).toBe(1);
    expect(adState.adPodTotal).toBe(2);
    expect(adState.countdownSeconds).toBe(15);
    expect(adState.isLiveStream).toBe(false);
  });

  it('JioHotstar adapter detects CTA+clock pre-rolls ("Try Now" + "00:16") and dual-video pre-rolls when movie duration is null', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const hs = registry.createForLocation('https://www.hotstar.com/in/movies/inferno/1271726300/watch')!;

    const stage = document.createElement('div');
    const adVid = document.createElement('video');
    Object.defineProperty(adVid, 'duration', { value: 20, configurable: true });
    const ctaBtn = document.createElement('button');
    ctaBtn.textContent = 'Try Now';
    const clock = document.createElement('span');
    clock.textContent = '00:16';
    stage.append(adVid, ctaBtn, clock);
    document.body.appendChild(stage);

    expect(hs.discoverPlayer()).toBe(adVid);
    const ctaState = hs.detectAdState(adVid, hs.getPlayerContainer(adVid));
    expect(ctaState.isAd).toBe(true);
    expect(ctaState.countdownSeconds).toBe(16);
    expect(ctaState.isLiveStream).toBe(false);

    // Even before HUD mounts, dual-video swap with hidden paused movie <video> is caught on /movies/ route
    ctaBtn.remove();
    clock.remove();
    const movieVid = document.createElement('video');
    movieVid.style.display = 'none';
    Object.defineProperty(movieVid, 'paused', { value: true, configurable: true });
    stage.appendChild(movieVid);

    const dualState = hs.detectAdState(adVid, hs.getPlayerContainer(adVid));
    expect(dualState.isAd).toBe(true);
    expect(dualState.isLiveStream).toBe(false);
  });

  it('JioHotstar adapter distinguishes live SSAI breaks vs client-side skippable IMA ads', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const hs = registry.createForLocation('https://www.jiohotstar.com/in/sports/live')!;

    const container = document.createElement('div');
    container.setAttribute('data-testid', 'player-container');
    const video = document.createElement('video');
    const liveBadge = document.createElement('span');
    liveBadge.setAttribute('data-testid', 'live-badge');
    liveBadge.textContent = 'LIVE';
    const adBadge = document.createElement('div');
    adBadge.setAttribute('data-testid', 'ad-badge');
    adBadge.textContent = 'Ad · 0:25';
    container.append(video, liveBadge, adBadge);
    document.body.appendChild(container);

    expect(hs.discoverPlayer()).toBe(video);
    const liveAd = hs.detectAdState(video, container);
    expect(liveAd.isAd).toBe(true);
    expect(liveAd.isLiveStream).toBe(true);
    expect(liveAd.adType).toBe(AD_TYPES.LIVE_BREAK);
    expect(liveAd.deliveryMechanism).toBe('ssai');
    expect(liveAd.unsupportedReason).toMatch(/SSAI/i);

    // Client-side IMA skippable VOD ad
    liveBadge.remove();
    adBadge.className = 'ima-ad-container';
    adBadge.textContent = 'Ad 1 of 2 · 0:15';
    const skipBtn = document.createElement('button');
    skipBtn.className = 'videoAdUiSkipButton';
    skipBtn.textContent = 'Skip Ad';
    container.appendChild(skipBtn);

    const vodAd = hs.detectAdState(video, container);
    expect(vodAd.isAd).toBe(true);
    expect(vodAd.isLiveStream).toBe(false);
    expect(vodAd.skipAvailable).toBe(true);
    expect(vodAd.adPodIndex).toBe(1);
    expect(vodAd.adPodTotal).toBe(2);
    expect(vodAd.deliveryMechanism).toBe('ima');
  });

  it('Disney+ adapter pierces open Shadow DOM inside disney-web-player', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const disney = registry.createForLocation('https://www.disneyplus.com/video/1')!;

    const host = document.createElement('disney-web-player');
    const sr = host.attachShadow({ mode: 'open' });
    const video = document.createElement('video');
    const badge = document.createElement('div');
    badge.setAttribute('data-testid', 'ad-countdown');
    badge.textContent = 'Ad 0:30';
    sr.append(video, badge);
    document.body.appendChild(host);

    expect(disney.discoverPlayer()).toBe(video);
    const state = disney.detectAdState(video, host);
    expect(state.isAd).toBe(true);
    expect(state.countdownSeconds).toBe(30);
  });

  it('Sony LIV, ZEE5, Hulu, Netflix, Prime Video, and Generic detect their respective ad markers cleanly', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const cases = [
      { url: 'https://www.primevideo.com/detail/1', cCls: 'webPlayerSDKContainer', adSel: 'class', adVal: 'atvwebplayersdk-adtimeindicator-text', btnCls: 'atvwebplayersdk-skipelement-button', btnText: 'Skip Ad' },
      { url: 'https://www.netflix.com/watch/1', cCls: 'watch-video--player-view', adSel: 'data-uia', adVal: 'ads-info-container', btnCls: '', btnText: '' },
      { url: 'https://www.sonyliv.com/shows/1', cCls: 'video-player-container', adSel: 'class', adVal: 'ima-ad-container', btnCls: 'videoAdUiSkipButton', btnText: 'Skip Ad' },
      { url: 'https://www.zee5.com/movies/1', cCls: 'playerWrapper', adSel: 'class', adVal: 'videoAdUi', btnCls: 'videoAdUiSkipButton', btnText: 'Skip Ad' },
      { url: 'https://www.hulu.com/watch/1', cCls: 'PlayerContainer', adSel: 'class', adVal: 'AdUnitView__countdown', btnCls: '', btnText: '' },
      { url: 'https://www.tubitv.com/movies/1', cCls: 'video-player', adSel: 'class', adVal: 'ima-ad-container', btnCls: 'videoAdUiSkipButton', btnText: 'Skip Ad' }
    ];

    for (const tc of cases) {
      document.body.innerHTML = '';
      const adapter = registry.createForLocation(tc.url)!;
      const container = document.createElement('div');
      container.className = tc.cCls;
      const video = document.createElement('video');
      const indicator = document.createElement('div');
      indicator.setAttribute(tc.adSel, tc.adVal);
      indicator.textContent = 'Ad 0:15';
      container.append(video, indicator);
      if (tc.btnCls) {
        const btn = document.createElement('button');
        btn.className = tc.btnCls;
        btn.textContent = tc.btnText;
        container.appendChild(btn);
      }
      document.body.appendChild(container);

      expect(adapter.discoverPlayer()).toBe(video);
      const st = adapter.detectAdState(video, container);
      expect(st.isAd).toBe(true);
      expect(st.skipAvailable).toBe(Boolean(tc.btnCls));
    }
  });

  it('Prime Video adapter detects rotated/TreeWalker HUD ("Go Ad Free" + "00:25", ".adSkipButton.skippable") while ignoring Skip Intro', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());
    const pv = registry.createForLocation('https://www.primevideo.com/detail/test')!;

    const stage = document.createElement('div');
    stage.className = 'dv-player-fullscreen';
    const inner = document.createElement('div');
    const video = document.createElement('video');
    inner.appendChild(video);
    const introBtn = document.createElement('button');
    introBtn.className = 'atvwebplayersdk-skipelement-button';
    introBtn.textContent = 'Skip Intro';
    stage.append(inner, introBtn);
    document.body.appendChild(stage);

    expect(pv.discoverPlayer()).toBe(video);
    expect(pv.detectAdState(video, pv.getPlayerContainer(video)).isAd).toBe(false);

    // Rotated Prime HUD ("Go Ad Free" + "00:25") and .adSkipButton.skippable
    introBtn.remove();
    const adBadge = document.createElement('span');
    adBadge.textContent = 'Go Ad Free';
    const adClk = document.createElement('span');
    adClk.textContent = '00:25';
    const skipBtn = document.createElement('div');
    skipBtn.className = 'adSkipButton skippable';
    skipBtn.setAttribute('role', 'button');
    skipBtn.textContent = 'Skip';
    stage.append(adBadge, adClk, skipBtn);

    const st = pv.detectAdState(video, pv.getPlayerContainer(video));
    expect(st.isAd).toBe(true);
    expect(st.countdownSeconds).toBe(25);
    expect(st.skipAvailable).toBe(true);
    expect(st.skipControl).toBe(skipBtn);

    // Long 3-ad Prime Video break timers (e.g. "03:20" / 200s or "Ad break 2:30" / 150s)
    skipBtn.remove();
    adClk.textContent = '03:20';
    const stLongSplit = pv.detectAdState(video, pv.getPlayerContainer(video));
    expect(stLongSplit.isAd).toBe(true);
    expect(stLongSplit.countdownSeconds).toBe(200);

    adClk.remove();
    adBadge.textContent = 'Ad break 2:30';
    const stLongCombined = pv.detectAdState(video, pv.getPlayerContainer(video));
    expect(stLongCombined.isAd).toBe(true);
    expect(stLongCombined.countdownSeconds).toBe(150);
  });

  it('Sony LIV, ZEE5, Hulu, Netflix, Disney+ and Generic support outer-stage HUD scanning, hidden-badge skipping, dual-video swaps, and live safety', () => {
    const registry = registerAllPlatforms(new PlatformRegistry());

    // Sony LIV: stale hidden .ad-badge + late sibling split HUD ("1 of 3 · 02:15")
    const sl = registry.createForLocation('https://www.sonyliv.com/shows/scam-1992')!;
    const slStage = document.createElement('div');
    const slInner = document.createElement('div');
    slInner.className = 'shaka-video-container';
    const slVid = document.createElement('video');
    const slHiddenBadge = document.createElement('div');
    slHiddenBadge.className = 'ad-badge';
    slHiddenBadge.hidden = true;
    slHiddenBadge.textContent = 'Stale Hidden Ad';
    slInner.append(slVid, slHiddenBadge);

    const slHud = document.createElement('div');
    const slSpan1 = document.createElement('span');
    slSpan1.textContent = '1 of 3';
    const slSpan2 = document.createElement('span');
    slSpan2.textContent = ' · 02:15';
    slHud.append(slSpan1, slSpan2);
    slStage.append(slInner, slHud);
    document.body.appendChild(slStage);

    expect(sl.discoverPlayer()).toBe(slVid);
    const slState = sl.detectAdState(slVid, sl.getPlayerContainer(slVid));
    expect(slState.isAd).toBe(true);
    expect(slState.adPodIndex).toBe(1);
    expect(slState.adPodTotal).toBe(3);
    expect(slState.countdownSeconds).toBe(135);
    expect(slState.isLiveStream).toBe(false);

    // ZEE5: dual-video swap pre-roll with infinite live check
    document.body.innerHTML = '';
    const z5 = registry.createForLocation('https://www.zee5.com/movies/sample')!;
    const z5Stage = document.createElement('div');
    const z5AdVid = document.createElement('video');
    Object.defineProperty(z5AdVid, 'duration', { value: 45, configurable: true });
    const z5MovieVid = document.createElement('video');
    z5MovieVid.style.display = 'none';
    Object.defineProperty(z5MovieVid, 'paused', { value: true, configurable: true });
    Object.defineProperty(z5MovieVid, 'duration', { value: 6500, configurable: true });
    z5Stage.append(z5AdVid, z5MovieVid);
    document.body.appendChild(z5Stage);

    expect(z5.discoverPlayer()).toBe(z5AdVid);
    expect(z5.detectAdState(z5AdVid, z5.getPlayerContainer(z5AdVid)).isAd).toBe(true);

    // Hulu: CTA + 03:20 long pod timer while excluding Skip Intro
    document.body.innerHTML = '';
    const hulu = registry.createForLocation('https://www.hulu.com/watch/123')!;
    const hStage = document.createElement('div');
    const hVid = document.createElement('video');
    const hIntro = document.createElement('button');
    hIntro.textContent = 'Skip Intro';
    const hBadge = document.createElement('span');
    hBadge.textContent = 'Ad Choices';
    const hClk = document.createElement('span');
    hClk.textContent = '03:20';
    hStage.append(hVid, hIntro, hBadge, hClk);
    document.body.appendChild(hStage);

    expect(hulu.discoverPlayer()).toBe(hVid);
    const hState = hulu.detectAdState(hVid, hulu.getPlayerContainer(hVid));
    expect(hState.isAd).toBe(true);
    expect(hState.countdownSeconds).toBe(200);
    expect(hState.skipAvailable).toBe(false);

    // Generic: ignores bare "Ad" text alone to avoid false positives, but detects "Learn More" + "00:25"
    document.body.innerHTML = '';
    const gen = registry.createForLocation('https://www.tubitv.com/movies/99')!;
    const gWrap = document.createElement('div');
    gWrap.className = 'player-box';
    const gVid = document.createElement('video');
    const bareAd = document.createElement('span');
    bareAd.textContent = 'Ad';
    gWrap.append(gVid, bareAd);
    document.body.appendChild(gWrap);

    expect(gen.discoverPlayer()).toBe(gVid);
    expect(gen.detectAdState(gVid, gen.getPlayerContainer(gVid)).isAd).toBe(false);

    const genCta = document.createElement('button');
    genCta.textContent = 'Learn More';
    const genClk = document.createElement('span');
    genClk.textContent = '00:25';
    gWrap.append(genCta, genClk);
    const genState = gen.detectAdState(gVid, gen.getPlayerContainer(gVid));
    expect(genState.isAd).toBe(true);
    expect(genState.countdownSeconds).toBe(25);
  });
});
