// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { handleMessage, isExpectedTabLifecycleError, normalizeOriginPatterns } from '../../src/background/service-worker';
import { migrateRawSettings, resolveEffectiveConfig } from '../../src/core/settings-manager';
import { StatisticsManager } from '../../src/core/statistics-manager';
import { isSafeAdSkipButton, parseAdPodInfo } from '../../src/platforms/base-adapter';
import { MESSAGE_TYPES } from '../../src/shared/constants';
import { clearMemoryStorage } from '../../src/shared/storage';
import { findPrimaryVideo, parseCountdownSeconds, queryFirst, safeClick } from '../../src/utils/dom';

beforeEach(() => {
  document.body.innerHTML = '';
  clearMemoryStorage();
  globalThis.__STREAMSHIELD_TEST_MODE__ = true;
});

describe('DOM Utilities & Safety Guards', () => {
  it('parses countdown formats accurately', () => {
    expect(parseCountdownSeconds('0:15')).toBe(15);
    expect(parseCountdownSeconds('1:05')).toBe(65);
    expect(parseCountdownSeconds('00:01:30')).toBe(90);
    expect(parseCountdownSeconds('Skip in 5')).toBe(5);
    expect(parseCountdownSeconds('Ad ends in 12s')).toBe(12);
    expect(parseCountdownSeconds('7')).toBe(7);
    expect(parseCountdownSeconds('Resume movie')).toBeNull();
  });

  it('parses ad pod numbers', () => {
    expect(parseAdPodInfo('Ad 1 of 2 · 0:25')).toEqual({ adPodIndex: 1, adPodTotal: 2 });
    expect(parseAdPodInfo('2/3')).toEqual({ adPodIndex: 2, adPodTotal: 3 });
    expect(parseAdPodInfo('Single ad')).toEqual({ adPodIndex: null, adPodTotal: null });
  });

  it('rejects Skip Intro/Recap/Credits/10s and allows Skip Ad', () => {
    const mk = (text: string) => {
      const b = document.createElement('button');
      b.textContent = text;
      document.body.appendChild(b);
      return b;
    };

    expect(isSafeAdSkipButton(mk('Skip Intro'), true)).toBe(false);
    expect(isSafeAdSkipButton(mk('Skip Recap'), true)).toBe(false);
    expect(isSafeAdSkipButton(mk('Skip Credits'), true)).toBe(false);
    expect(isSafeAdSkipButton(mk('Skip 10s'), true)).toBe(false);
    expect(isSafeAdSkipButton(mk('Next Episode'), true)).toBe(false);
    expect(isSafeAdSkipButton(mk('Skip in 5'), true)).toBe(false);

    expect(isSafeAdSkipButton(mk('Skip Ad'), false)).toBe(true);
    expect(isSafeAdSkipButton(mk('Skip Advertisement'), false)).toBe(true);
    expect(isSafeAdSkipButton(mk('Skip'), true)).toBe(true);
  });

  it('pierces open Shadow DOM when enabled', () => {
    const host = document.createElement('div');
    const sr = host.attachShadow({ mode: 'open' });
    const inner = document.createElement('button');
    inner.setAttribute('data-testid', 'skip-ad-button');
    inner.textContent = 'Skip Ad';
    sr.appendChild(inner);
    document.body.appendChild(host);

    expect(queryFirst(document, ['[data-testid="skip-ad-button"]'], false)).toBeNull();
    expect(queryFirst(document, ['[data-testid="skip-ad-button"]'], true)).toBe(inner);
  });

  it('enforces safeClick cooldown and picks primary active video', () => {
    const btn = document.createElement('button');
    let clicks = 0;
    btn.addEventListener('click', () => (clicks += 1));
    document.body.appendChild(btn);

    expect(safeClick(btn, 5000)).toBe(true);
    expect(safeClick(btn, 5000)).toBe(false);
    expect(clicks).toBe(1);

    const hiddenVid = document.createElement('video');
    hiddenVid.style.display = 'none';
    Object.defineProperty(hiddenVid, 'paused', { value: true });

    const activeVid = document.createElement('video');
    Object.defineProperty(activeVid, 'paused', { value: false });
    Object.defineProperty(activeVid, 'readyState', { value: 4 });
    activeVid.src = 'blob:main';

    document.body.append(hiddenVid, activeVid);
    expect(findPrimaryVideo(document)).toBe(activeVid);
  });
});

describe('Settings, Statistics & Service Worker', () => {
  it('enforces DRM capability limits so speedUpFallback is blocked on strict DRM platforms', () => {
    const dirty = {
      enabled: true,
      autoHandle: true,
      speedUpFallback: true,
      platforms: {
        netflix: { enabled: true, speedUpFallback: true },
        disneyplus: { enabled: true, speedUpFallback: true },
        jiohotstar: { enabled: true, speedUpFallback: true },
        sonyliv: { enabled: true, speedUpFallback: true },
        zee5: { enabled: true, speedUpFallback: true },
        hulu: { enabled: true, speedUpFallback: true },
        generic: { enabled: true, speedUpFallback: true },
        youtube: { enabled: true, speedUpFallback: true }
      }
    };
    expect(resolveEffectiveConfig(dirty, 'netflix').speedUpFallback).toBe(false);
    expect(resolveEffectiveConfig(dirty, 'disneyplus').speedUpFallback).toBe(false);
    expect(resolveEffectiveConfig(dirty, 'primevideo').speedUpFallback).toBe(true);
    expect(resolveEffectiveConfig(dirty, 'jiohotstar').speedUpFallback).toBe(true);
    expect(resolveEffectiveConfig(dirty, 'sonyliv').speedUpFallback).toBe(true);
    expect(resolveEffectiveConfig(dirty, 'zee5').speedUpFallback).toBe(true);
    expect(resolveEffectiveConfig(dirty, 'hulu').speedUpFallback).toBe(true);
    expect(resolveEffectiveConfig(dirty, 'generic').speedUpFallback).toBe(true);
    expect(resolveEffectiveConfig(dirty, 'youtube').speedUpFallback).toBe(true);

    const migrated = migrateRawSettings({
      settingsVersion: 1,
      enabled: true,
      speedUpFallback: false,
      speedUpRate: 2,
      hideAdVisuals: true
    });
    expect(resolveEffectiveConfig({ enabled: true, speedUpRate: 30 }, 'youtube').speedUpRate).toBe(30);
    expect(resolveEffectiveConfig({ enabled: true, speedUpRate: 45 }, 'youtube').speedUpRate).toBe(30);
    expect(migrated.upgraded).toBe(true);
    expect(migrated.settings.settingsVersion).toBe(7);
    expect(migrated.settings.speedUpFallback).toBe(true);
    expect(migrated.settings.speedUpRate).toBe(16);
    expect(migrated.settings.platforms.jiohotstar.speedUpFallback).toBe(true);
    expect(migrated.settings.platforms.primevideo.speedUpFallback).toBe(true);
    expect(migrated.settings.platforms.sonyliv.speedUpFallback).toBe(true);
    expect(migrated.settings.platforms.zee5.speedUpFallback).toBe(true);
    expect(migrated.settings.platforms.hulu.speedUpFallback).toBe(true);
    expect(migrated.settings.platforms.generic.speedUpFallback).toBe(true);
    expect('hideAdVisuals' in (migrated.settings as unknown as Record<string, unknown>)).toBe(false);
  });

  it('tracks detected, verified skipped, handledOther, and notHandled accurately', async () => {
    const statsMgr = new StatisticsManager();
    await statsMgr.recordEvent({ kind: 'AD_DETECTED', platformId: 'youtube', platformName: 'YouTube', timestamp: 1 });
    await statsMgr.recordEvent({ kind: 'AD_SKIPPED', platformId: 'youtube', platformName: 'YouTube', mechanism: 'skip-click', estimatedSavedSeconds: 18, timestamp: 2 });
    await statsMgr.recordEvent({ kind: 'AD_DETECTED', platformId: 'jiohotstar', platformName: 'JioHotstar', timestamp: 3 });
    await statsMgr.recordEvent({ kind: 'AD_HANDLED_OTHER', platformId: 'jiohotstar', platformName: 'JioHotstar', mechanism: 'mute', timestamp: 4 });
    await statsMgr.recordEvent({ kind: 'AD_DETECTED', platformId: 'netflix', platformName: 'Netflix', timestamp: 5 });
    await statsMgr.recordEvent({ kind: 'AD_NOT_HANDLED', platformId: 'netflix', platformName: 'Netflix', mechanism: 'none', timestamp: 6 });

    const stats = await statsMgr.getStats();
    expect(stats.adsDetected).toBe(3);
    expect(stats.adsSkipped).toBe(1);
    expect(stats.adsHandledOther).toBe(1);
    expect(stats.adsNotHandled).toBe(1);
    expect(stats.adsMuted).toBe(1);
    expect(stats.estimatedTimeSavedSeconds).toBe(18);
  });

  it('ServiceWorker normalizes custom origins and resets stats', async () => {
    expect(normalizeOriginPatterns('tubitv.com')).toEqual(['https://tubitv.com/*', 'https://www.tubitv.com/*']);
    expect(normalizeOriginPatterns('https://watch.crunchyroll.com/123')).toEqual(['https://watch.crunchyroll.com/*']);
    expect(normalizeOriginPatterns('chrome://settings')).toEqual([]);

    await handleMessage({
      type: MESSAGE_TYPES.REPORT_AD_EVENT,
      event: { kind: 'AD_SKIPPED', platformId: 'youtube', platformName: 'YouTube', estimatedSavedSeconds: 12, timestamp: Date.now() }
    });
    const res1 = await handleMessage({ type: MESSAGE_TYPES.GET_STATS });
    expect((res1.stats as { adsSkipped: number }).adsSkipped).toBe(1);

    const res2 = await handleMessage({ type: MESSAGE_TYPES.RESET_STATS });
    expect((res2.stats as { adsSkipped: number }).adsSkipped).toBe(0);
  });

  it('ServiceWorker safely handles missing/closed tab IDs without unhandled promise rejections', async () => {
    expect(isExpectedTabLifecycleError(new Error('No tab with id: 1737025387.'))).toBe(true);
    expect(isExpectedTabLifecycleError(new Error('Invalid tab ID'))).toBe(true);
    expect(isExpectedTabLifecycleError(new Error('Database corrupted'))).toBe(false);

    const badgeCalls: number[] = [];
    const originalChrome = (globalThis as { chrome?: unknown }).chrome;
    (globalThis as { chrome: unknown }).chrome = {
      tabs: {
        get: async (id: number) => {
          if (id === 1737025387) throw new Error('No tab with id: 1737025387.');
          return { id, url: 'https://www.youtube.com/watch?v=1' };
        }
      },
      action: {
        setBadgeText: async ({ tabId }: { tabId: number }) => {
          badgeCalls.push(tabId);
          throw new Error(`No tab with id: ${tabId}.`);
        },
        setBadgeBackgroundColor: async () => {}
      }
    };

    try {
      const res = await handleMessage({
        type: MESSAGE_TYPES.REPORT_STATUS,
        tabId: 1737025387,
        status: {
          platformId: 'youtube',
          platformName: 'YouTube',
          hostname: 'youtube.com',
          frameRole: 'top',
          enabled: true,
          platformSupported: true,
          state: 'CONTENT_PLAYING',
          playerDetected: true,
          adActive: false,
          action: 'NONE',
          adInfo: null,
          capabilities: {
            supportsSkipClick: true,
            supportsMuteFallback: true,
            supportsSpeedUp: true,
            supportsLiveDetection: true,
            drmProtected: false,
            ssaiPossible: true,
            supportedMechanisms: []
          },
          limitations: [],
          playbackRestorable: false,
          lastEvent: null,
          updatedAt: Date.now()
        }
      });
      expect(res.ok).toBe(true);
      expect(badgeCalls).toHaveLength(0);
    } finally {
      (globalThis as { chrome?: unknown }).chrome = originalChrome;
    }
  });
});
