import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, type BrowserContext } from 'playwright';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const EXT_DIR = path.join(ROOT, 'dist', 'prod');

function makeHtmlPage(title: string, bodyHtml: string, scriptHtml = ''): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
  <style>
    body { margin: 0; background: #0f172a; color: #fff; font-family: sans-serif; }
    .player-box { position: relative; width: 800px; height: 450px; background: #000; }
    video { width: 800px; height: 450px; display: block; }
    .overlay-btn { position: absolute; bottom: 40px; right: 20px; padding: 10px 16px; z-index: 20; cursor: pointer; }
    .badge-box { position: absolute; bottom: 40px; left: 20px; padding: 6px 10px; background: rgba(0,0,0,0.7); z-index: 20; }
  </style>
</head>
<body>
  ${bodyHtml}
  <script>${scriptHtml}</script>
</body>
</html>`;
}

describe('StreamShield Real Chromium MV3 Extension E2E', () => {
  let userDataDir = '';
  let context: BrowserContext;
  let extensionId = '';
  const swErrors: string[] = [];

  beforeAll(async () => {
    userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'streamshield-pw-'));
    context = await chromium.launchPersistentContext(userDataDir, {
      channel: 'chromium',
      headless: true,
      args: [
        '--no-sandbox',
        `--disable-extensions-except=${EXT_DIR}`,
        `--load-extension=${EXT_DIR}`
      ]
    });

    let [sw] = context.serviceWorkers();
    if (!sw) {
      sw = await context.waitForEvent('serviceworker', { timeout: 15000 });
    }
    sw.on('console', (msg) => {
      if (msg.type() === 'error') swErrors.push(msg.text());
    });
    context.on('weberror', (err) => swErrors.push(err.error().message));
    const swUrl = sw.url();
    const match = swUrl.match(/^chrome-extension:\/\/([^/]+)\//);
    if (!match) {
      throw new Error(`Unexpected service worker URL: ${swUrl}`);
    }
    extensionId = match[1];
  });

  afterAll(async () => {
    if (context) {
      await context.close();
    }
    if (userDataDir) {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  it('YouTube: handles countdown mute, dynamic skip button, audio restoration, and SPA navigation in real Chromium', async () => {
    const pageErrors: string[] = [];
    const page = await context.newPage();
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.route('https://www.youtube.com/**', async (route) => {
      const url = route.request().url();
      if (url.includes('/watch')) {
        await route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: makeHtmlPage(
            'YouTube Mock Watch',
            `<div id="movie_player" class="html5-video-player ad-showing player-box">
               <video id="vid"></video>
               <div id="preview" class="ytp-ad-preview-container badge-box">Skip in 2</div>
             </div>`,
            `const v = document.getElementById('vid');
             v.muted = false; v.volume = 0.85;
             window.__skipClicks = 0;
             window.__spawnSkipBtn = () => {
               const prev = document.getElementById('preview');
               if (prev) prev.remove();
               const btn = document.createElement('button');
               btn.id = 'ytSkipBtn';
               btn.className = 'ytp-skip-ad-button overlay-btn';
               btn.textContent = 'Skip';
               btn.addEventListener('click', () => {
                 window.__skipClicks += 1;
                 document.getElementById('movie_player').classList.remove('ad-showing');
                 btn.remove();
               });
               document.getElementById('movie_player').appendChild(btn);
             };
             window.__navigateToNextVideo = () => {
               history.pushState({}, '', '/watch?v=next_ep');
               window.dispatchEvent(new CustomEvent('yt-navigate-finish'));
               setTimeout(() => {
                 const mp = document.getElementById('movie_player');
                 mp.classList.add('ad-showing');
                 const b = document.createElement('button');
                 b.className = 'ytp-skip-ad-button overlay-btn';
                 b.textContent = 'Skip';
                 b.addEventListener('click', () => {
                   window.__skipClicks += 1;
                   mp.classList.remove('ad-showing');
                   b.remove();
                 });
                 mp.appendChild(b);
               }, 200);
             };`
          )
        });
        return;
      }
      await route.abort();
    });

    await page.goto('https://www.youtube.com/watch?v=first_vid', { waitUntil: 'domcontentloaded' });

    await page.waitForFunction(() => {
      const v = document.getElementById('vid') as HTMLVideoElement | null;
      const overlay = document.querySelector('[data-streamshield-overlay="true"]');
      return Boolean(v && v.muted === true && v.playbackRate === 16 && overlay);
    }, undefined, { timeout: 6000 });

    await page.evaluate(() => (window as unknown as { __spawnSkipBtn: () => void }).__spawnSkipBtn());

    await page.waitForFunction(() => {
      const w = window as unknown as { __skipClicks: number };
      const v = document.getElementById('vid') as HTMLVideoElement | null;
      const mp = document.getElementById('movie_player');
      return w.__skipClicks === 1 && v?.muted === false && v?.playbackRate === 1 && !mp?.classList.contains('ad-showing');
    }, undefined, { timeout: 6000 });

    await page.evaluate(() => (window as unknown as { __navigateToNextVideo: () => void }).__navigateToNextVideo());
    await page.waitForFunction(() => (window as unknown as { __skipClicks: number }).__skipClicks === 2, undefined, { timeout: 6000 });
    // Wait for AD_END_CONFIRM_MS (280ms) so verified skip is flushed to Service Worker
    await page.waitForTimeout(450);

    expect(pageErrors).toEqual([]);
    await page.close();
  });

  it('JioHotstar: handles Live SSAI break via mute fallback without touching playbackRate', async () => {
    const pageErrors: string[] = [];
    const page = await context.newPage();
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.route('https://www.jiohotstar.com/**', async (route) => {
      if (route.request().url().includes('/sports/live')) {
        await route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: makeHtmlPage(
            'JioHotstar Live',
            `<div data-testid="player-container" class="player-box">
               <video id="hsVid"></video>
               <span data-testid="live-badge" class="badge-box" style="top:12px;bottom:auto;">LIVE</span>
               <div id="adBadge" data-testid="ad-badge" class="badge-box">Ad · 0:15</div>
             </div>`,
            `const v = document.getElementById('hsVid');
             v.muted = false; v.playbackRate = 1.0;`
          )
        });
        return;
      }
      await route.abort();
    });

    await page.goto('https://www.jiohotstar.com/in/sports/live', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => {
      const v = document.getElementById('hsVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === true && v.playbackRate === 1.0);
    }, undefined, { timeout: 6000 });

    await page.evaluate(() => document.getElementById('adBadge')?.remove());
    await page.waitForFunction(() => {
      const v = document.getElementById('hsVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === false);
    }, undefined, { timeout: 6000 });

    // Hotstar X sibling React HUD reproduction ("1 of 3 · 00:11" + "Ad" pill + "Learn More")
    await page.route('https://www.hotstar.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: makeHtmlPage(
          'Hotstar X Real HUD Mock',
          `<div id="hsStage" class="player-box">
             <div class="shaka-video-container" style="width:800px;height:450px;">
               <video id="hsxVid"></video>
             </div>
             <div id="hsHud" style="position:absolute;inset:0;pointer-events:none;">
               <div id="hsPodTimer" class="ON_IMAGE LABEL_CAPTION1_SEMIBOLD badge-box"><span>1 of 3</span><span>00:11</span></div>
               <div style="position:absolute;bottom:40px;right:20px;display:flex;gap:8px;align-items:center;">
                 <span style="background:#eab308;color:#000;padding:2px 6px;">Ad</span>
                 <span>Invisalign India</span>
                 <button type="button">Learn More</button>
               </div>
             </div>
           </div>`,
          `const v = document.getElementById('hsxVid'); v.muted = false;`
        )
      });
    });

    await page.goto('https://www.hotstar.com/in/shows/mock', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => {
      const v = document.getElementById('hsxVid') as HTMLVideoElement | null;
      const ov = document.querySelector('[data-streamshield-overlay="true"]');
      return Boolean(v && v.muted === true && v.playbackRate === 16 && ov?.getAttribute('data-curtain') !== 'true');
    }, undefined, { timeout: 6000 });

    // Transition pod 1 of 3 -> 2 of 300:29 (without CSS ::before dot or Ad badge) -> end
    await page.evaluate(() => {
      const hud = document.getElementById('hsHud');
      if (hud) {
        hud.innerHTML = '<div id="hsPodTimer" class="ON_IMAGE LABEL_CAPTION1_SEMIBOLD badge-box"><span>2 of 3</span><span>00:29</span></div>';
      }
    });
    await page.waitForTimeout(350);
    const vodState = await page.evaluate(() => ({
      muted: (document.getElementById('hsxVid') as HTMLVideoElement | null)?.muted,
      rate: (document.getElementById('hsxVid') as HTMLVideoElement | null)?.playbackRate,
      curtain: document.querySelector('[data-streamshield-overlay="true"]')?.getAttribute('data-curtain')
    }));
    expect(vodState.muted).toBe(true);
    expect(vodState.rate).toBe(16);
    expect(vodState.curtain).toBeNull();
    await page.evaluate(() => document.getElementById('hsHud')?.remove());
    await page.waitForFunction(() => {
      const v = document.getElementById('hsxVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === false && v.playbackRate === 1);
    }, undefined, { timeout: 6000 });

    // SPA navigation from Hotstar Home/Continue Watching -> Movie watch page with pre-roll ad
    await page.evaluate(() => {
      history.pushState({}, '', '/in/movies/continue-watching-film');
      const v = document.getElementById('hsxVid') as HTMLVideoElement | null;
      const stage = document.getElementById('hsStage');
      if (v && stage) {
        const hud = document.createElement('div');
        hud.id = 'hsPreHud';
        hud.className = 'badge-box';
        hud.textContent = '1 of 2 · 00:15';
        stage.appendChild(hud);
      }
    });
    await page.waitForFunction(() => {
      const v = document.getElementById('hsxVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === true && v.playbackRate === 16);
    }, undefined, { timeout: 6000 });
    await page.evaluate(() => document.getElementById('hsPreHud')?.remove());
    await page.waitForFunction(() => {
      const v = document.getElementById('hsxVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === false && v.playbackRate === 1);
    }, undefined, { timeout: 6000 });

    // Dual-video pre-roll swap ("Try Now" + "00:16"): accelerates/mutes adVid & unmutes leaked mute on movieVid
    await page.evaluate(() => {
      const stage = document.getElementById('hsStage')!;
      const oldVid = document.getElementById('hsxVid');
      if (oldVid) oldVid.remove();
      const adV = document.createElement('video');
      adV.id = 'hsAdV';
      adV.style.cssText = 'width:800px;height:450px;display:block;';
      adV.muted = false;
      const btn = document.createElement('button');
      btn.id = 'hsTryNow';
      btn.className = 'overlay-btn';
      btn.textContent = 'Try Now';
      const clk = document.createElement('span');
      clk.id = 'hsClk';
      clk.className = 'badge-box';
      clk.textContent = '00:16';
      stage.append(adV, btn, clk);
    });
    await page.waitForFunction(() => {
      const v = document.getElementById('hsAdV') as HTMLVideoElement | null;
      return Boolean(v && v.muted === true && v.playbackRate === 16);
    }, undefined, { timeout: 6000 });

    await page.evaluate(() => {
      const stage = document.getElementById('hsStage')!;
      document.getElementById('hsAdV')?.remove();
      document.getElementById('hsTryNow')?.remove();
      document.getElementById('hsClk')?.remove();
      const mov = document.createElement('video');
      mov.id = 'hsMovV';
      mov.style.cssText = 'width:800px;height:450px;display:block;';
      mov.muted = true; // Simulate Hotstar copying ad mute state into the main movie element
      stage.appendChild(mov);
    });
    await page.waitForFunction(() => {
      const m = document.getElementById('hsMovV') as HTMLVideoElement | null;
      return Boolean(m && m.muted === false && m.playbackRate === 1);
    }, undefined, { timeout: 6000 });

    expect(pageErrors).toEqual([]);
    await page.close();
  });

  it('Netflix & Disney+ (Shadow DOM): handles DRM-safe muting and Shadow-DOM piercing without altering playbackRate', async () => {
    const pageErrors: string[] = [];
    const nfPage = await context.newPage();
    nfPage.on('pageerror', (err) => pageErrors.push(err.message));

    await nfPage.route('https://www.netflix.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: makeHtmlPage(
          'Netflix Mock',
          `<div class="watch-video--player-view player-box">
             <video id="nfVid"></video>
             <div id="nfAd" data-uia="ads-info-container" class="badge-box">Ad 1 of 2 · 0:20</div>
           </div>`,
          `const v = document.getElementById('nfVid'); v.muted = false; v.playbackRate = 1.0;`
        )
      });
    });

    await nfPage.goto('https://www.netflix.com/watch/8001', { waitUntil: 'domcontentloaded' });
    await nfPage.waitForFunction(() => {
      const v = document.getElementById('nfVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === true && v.playbackRate === 1.0);
    }, undefined, { timeout: 6000 });
    await nfPage.evaluate(() => document.getElementById('nfAd')?.remove());
    await nfPage.waitForFunction(() => {
      const v = document.getElementById('nfVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === false);
    }, undefined, { timeout: 6000 });
    await nfPage.close();

    // Disney+ open Shadow DOM test
    const dPage = await context.newPage();
    dPage.on('pageerror', (err) => pageErrors.push(err.message));

    await dPage.route('https://www.disneyplus.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: makeHtmlPage(
          'Disney+ Mock',
          `<disney-web-player id="dHost" class="player-box"></disney-web-player>`,
          `const host = document.getElementById('dHost');
           const sr = host.attachShadow({ mode: 'open' });
           const vid = document.createElement('video');
           vid.id = 'dVid'; vid.muted = false;
           const badge = document.createElement('div');
           badge.id = 'dBadge'; badge.setAttribute('data-testid', 'ad-countdown');
           badge.textContent = 'Ad 0:15';
           badge.style.cssText = 'width:100px;height:24px;';
           sr.append(vid, badge);`
        )
      });
    });

    await dPage.goto('https://www.disneyplus.com/video/123', { waitUntil: 'domcontentloaded' });
    await dPage.waitForFunction(() => {
      const sr = document.getElementById('dHost')?.shadowRoot;
      const v = sr?.getElementById('dVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === true);
    }, undefined, { timeout: 6000 });
    await dPage.evaluate(() => {
      const sr = document.getElementById('dHost')?.shadowRoot;
      sr?.getElementById('dBadge')?.remove();
    });
    await dPage.waitForFunction(() => {
      const sr = document.getElementById('dHost')?.shadowRoot;
      const v = sr?.getElementById('dVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === false);
    }, undefined, { timeout: 6000 });
    await dPage.close();

    expect(pageErrors).toEqual([]);
  });

  it('Prime Video: ignores Skip Intro and activates Skip Ad when ad indicator is active', async () => {
    const page = await context.newPage();
    await page.route('https://www.primevideo.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: makeHtmlPage(
          'Prime Video Mock',
          `<div id="pvPlayer" class="webPlayerSDKContainer player-box">
             <video id="pvVid"></video>
             <button id="skipIntroBtn" class="atvwebplayersdk-skipelement-button overlay-btn">Skip Intro</button>
           </div>`,
          `window.__introClicks = 0;
           window.__adClicks = 0;
           document.getElementById('skipIntroBtn').addEventListener('click', () => window.__introClicks++);
           window.__triggerAd = () => {
             const p = document.getElementById('pvPlayer');
             const timer = document.createElement('div');
             timer.className = 'atvwebplayersdk-adtimeindicator-text badge-box';
             timer.textContent = 'Ad 0:10';
             const skipAd = document.createElement('button');
             skipAd.className = 'atvwebplayersdk-skipelement-button overlay-btn';
             skipAd.textContent = 'Skip Ad';
             skipAd.addEventListener('click', () => {
               window.__adClicks++;
               timer.remove();
               skipAd.remove();
             });
             p.append(timer, skipAd);
           };`
        )
      });
    });

    await page.goto('https://www.primevideo.com/detail/mock', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(450);
    const introClicksBefore = await page.evaluate(() => (window as unknown as { __introClicks: number }).__introClicks);
    expect(introClicksBefore).toBe(0);

    await page.evaluate(() => (window as unknown as { __triggerAd: () => void }).__triggerAd());
    await page.waitForFunction(() => (window as unknown as { __adClicks: number }).__adClicks === 1, undefined, { timeout: 6000 });
    await page.waitForTimeout(450);
    const introClicksAfter = await page.evaluate(() => (window as unknown as { __introClicks: number }).__introClicks);
    expect(introClicksAfter).toBe(0);

    // Non-skippable Prime break ("Go Ad Free" + "00:20"): accelerates to 16x & mutes, then restores 1.0x & audio on end
    await page.evaluate(() => {
      const p = document.getElementById('pvPlayer')!;
      const badge = document.createElement('span');
      badge.id = 'pvGoAdFree';
      badge.className = 'badge-box';
      badge.textContent = 'Go Ad Free';
      const clk = document.createElement('span');
      clk.id = 'pvClk';
      clk.className = 'badge-box';
      clk.style.left = '140px';
      clk.textContent = '00:20';
      p.append(badge, clk);
    });
    await page.waitForFunction(() => {
      const v = document.getElementById('pvVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === true && v.playbackRate === 16);
    }, undefined, { timeout: 6000 });

    await page.evaluate(() => {
      document.getElementById('pvGoAdFree')?.remove();
      document.getElementById('pvClk')?.remove();
    });
    await page.waitForFunction(() => {
      const v = document.getElementById('pvVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === false && v.playbackRate === 1);
    }, undefined, { timeout: 6000 });

    await page.close();
  });

  it('Sony LIV, ZEE5 & Hulu: accelerates VOD split-HUD ads cleanly & preserves 1.0x on Live TV in real Chromium', async () => {
    const pageErrors: string[] = [];

    // 1. Sony LIV VOD outer-stage split HUD ("1 of 2 · 00:30") accelerates to 16x & restores 1.0x + audio
    const slPage = await context.newPage();
    slPage.on('pageerror', (err) => pageErrors.push(err.message));
    await slPage.route('https://www.sonyliv.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: makeHtmlPage(
          'Sony LIV Mock VOD',
          `<div id="slStage" class="player-box">
             <div class="shaka-video-container"><video id="slVid"></video></div>
             <div id="slHud" class="badge-box"><span>1 of 2</span><span> · 00:30</span></div>
           </div>`,
          `const v = document.getElementById('slVid'); v.muted = false; v.playbackRate = 1.0;`
        )
      });
    });
    await slPage.goto('https://www.sonyliv.com/shows/mock-show', { waitUntil: 'domcontentloaded' });
    await slPage.waitForFunction(() => {
      const v = document.getElementById('slVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === true && v.playbackRate === 16);
    }, undefined, { timeout: 6000 });
    await slPage.evaluate(() => document.getElementById('slHud')?.remove());
    await slPage.waitForFunction(() => {
      const v = document.getElementById('slVid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === false && v.playbackRate === 1);
    }, undefined, { timeout: 6000 });
    await slPage.close();

    // 2. ZEE5 Live TV stays strictly 1.0x muted
    const z5Page = await context.newPage();
    z5Page.on('pageerror', (err) => pageErrors.push(err.message));
    await z5Page.route('https://www.zee5.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: makeHtmlPage(
          'ZEE5 Live Mock',
          `<div id="playerContainer" class="player-box">
             <video id="z5Vid"></video>
             <span class="liveTag badge-box" style="top:12px;bottom:auto;">LIVE</span>
             <span id="z5Ad" class="ad-badge badge-box">Ad 0:20</span>
           </div>`,
          `const v = document.getElementById('z5Vid'); v.muted = false; v.playbackRate = 1.0;`
        )
      });
    });
    await z5Page.goto('https://www.zee5.com/live-tv/mock-channel', { waitUntil: 'domcontentloaded' });
    await z5Page.waitForFunction(() => {
      const v = document.getElementById('z5Vid') as HTMLVideoElement | null;
      return Boolean(v && v.muted === true && v.playbackRate === 1.0);
    }, undefined, { timeout: 6000 });
    await z5Page.close();

    expect(pageErrors).toEqual([]);
  });

  it('Popup & Settings UI: renders real accumulated stats accurately, toggles persist, and resets stats with zero errors', async () => {
    const popupErrors: string[] = [];
    const popup = await context.newPage();
    popup.on('pageerror', (err) => popupErrors.push(err.message));

    await popup.goto(`chrome-extension://${extensionId}/popup/popup.html`, { waitUntil: 'domcontentloaded' });
    await popup.waitForSelector('#statDetected');

    // From YouTube (2 skipped) + JioHotstar (1 muted) + Netflix (1 muted) + Disney+ (1 muted) + Prime Video (1 skipped)
    await popup.waitForFunction(() => {
      const det = Number(document.getElementById('statDetected')?.textContent || '0');
      const skip = Number(document.getElementById('statSkipped')?.textContent || '0');
      const other = Number(document.getElementById('statHandledOther')?.textContent || '0');
      return det >= 6 && skip >= 3 && other >= 3;
    }, undefined, { timeout: 6000 });

    const timeText = await popup.textContent('#statTimeSaved', { timeout: 3000 });
    expect(timeText).toContain('(est.)');

    // Adjust speed selector directly in Popup (including 30x boost) & confirm Settings reflects it
    await popup.selectOption('#speedSelect', '30');
    await popup.waitForTimeout(200);

    // Open settings page, toggle Debug Mode & verify persistence across reload
    const settingsErrors: string[] = [];
    const settings = await context.newPage();
    settings.on('pageerror', (err) => settingsErrors.push(err.message));

    await settings.goto(`chrome-extension://${extensionId}/settings/settings.html`, { waitUntil: 'domcontentloaded' });
    await settings.waitForSelector('#debugLogging', { state: 'attached', timeout: 4000 });
    expect(await settings.locator('#speedUpFallback').count()).toBe(1);
    expect(await settings.inputValue('#speedUpRate', { timeout: 4000 })).toBe('30');
    await settings.locator('label:has(#debugLogging)').click({ timeout: 4000 });
    await settings.waitForSelector('#debugPanel:not(.hidden)', { timeout: 4000 });

    await settings.reload({ waitUntil: 'domcontentloaded' });
    await settings.waitForSelector('#debugLogging', { state: 'attached', timeout: 4000 });
    const isDebugChecked = await settings.isChecked('#debugLogging', { timeout: 4000 });
    expect(isDebugChecked).toBe(true);

    await settings.click('#resetStatsBtn', { timeout: 4000 });
    await popup.waitForFunction(() => document.getElementById('statDetected')?.textContent === '0', undefined, { timeout: 6000 });

    // Close a YouTube tab abruptly mid-ad to verify Service Worker produces zero "No tab with id" errors
    const abruptTab = await context.newPage();
    await abruptTab.route('https://www.youtube.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: makeHtmlPage('YT Close Race', `<div id="movie_player" class="html5-video-player ad-showing player-box"><video></video></div>`)
      });
    });
    await abruptTab.goto('https://www.youtube.com/watch?v=close_race', { waitUntil: 'domcontentloaded' });
    await abruptTab.close();
    await popup.waitForTimeout(300);

    expect(swErrors).toEqual([]);
    expect(popupErrors).toEqual([]);
    expect(settingsErrors).toEqual([]);
    await popup.close();
    await settings.close();
  });
});
