// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { PlayerManager } from '../../src/core/player-manager';

describe('PlayerManager', () => {
  it('captures pre-ad snapshot once across consecutive ads and restores exact playback state', () => {
    const pm = new PlayerManager();
    const video = document.createElement('video');
    video.muted = false;
    video.volume = 0.65;
    video.playbackRate = 1.5;

    pm.capture(video);
    expect(pm.applyMute(video)).toBe(true);
    expect(pm.applySpeedUp(video, 2.5)).toBe(true);
    expect(video.muted).toBe(true);
    expect(video.playbackRate).toBe(2.5);

    // Consecutive ad capture must preserve original snapshot
    pm.capture(video);
    expect(pm.getState().snapshot?.muted).toBe(false);
    expect(pm.getState().snapshot?.playbackRate).toBe(1.5);

    expect(pm.restore(video)).toBe(true);
    expect(video.muted).toBe(false);
    expect(video.volume).toBe(0.65);
    expect(video.playbackRate).toBe(1.5);
    expect(pm.hasSnapshot()).toBe(false);
  });

  it('respects manual user unmute during an active ad', () => {
    const pm = new PlayerManager();
    const video = document.createElement('video');
    video.muted = false;
    video.volume = 0.9;

    pm.capture(video);
    expect(pm.applyMute(video)).toBe(true);
    expect(video.muted).toBe(true);

    // User manually unmutes
    video.muted = false;
    video.dispatchEvent(new Event('volumechange'));

    expect(pm.isUserMuteOverridden()).toBe(true);
    expect(pm.applyMute(video)).toBe(false);
    expect(video.muted).toBe(false);
  });

  it('steps playbackRate down cleanly when browser/DRM rejects higher speeds', () => {
    const pm = new PlayerManager();
    const video = document.createElement('video');
    let rate = 1.0;
    Object.defineProperty(video, 'playbackRate', {
      get: () => rate,
      set: (val: number) => {
        if (val > 8) throw new Error('DRM clamps playbackRate <= 8');
        rate = val;
      },
      configurable: true
    });

    pm.capture(video);
    expect(pm.applySpeedUp(video, 16)).toBe(true);
    expect(video.playbackRate).toBe(8);
    expect(pm.restore(video)).toBe(true);
    expect(video.playbackRate).toBe(1.0);
  });

  it('ignores non-user programmatic unmutes when navigator.userActivation is inactive', () => {
    vi.useFakeTimers();
    const origNavDesc = Object.getOwnPropertyDescriptor(globalThis.navigator, 'userActivation');
    Object.defineProperty(globalThis.navigator, 'userActivation', {
      value: { isActive: false },
      configurable: true
    });
    try {
      const pm = new PlayerManager();
      const video = document.createElement('video');
      video.muted = false;
      pm.capture(video);
      expect(pm.applyMute(video)).toBe(true);

      // Programmatic player unmute without user interaction
      video.muted = false;
      video.dispatchEvent(new Event('volumechange'));
      expect(pm.isUserMuteOverridden()).toBe(false);
      expect(video.muted).toBe(true);

      // Real user unmute after ad initialization window with active userActivation
      vi.advanceTimersByTime(600);
      Object.defineProperty(globalThis.navigator, 'userActivation', {
        value: { isActive: true },
        configurable: true
      });
      video.muted = false;
      video.dispatchEvent(new Event('volumechange'));
      expect(pm.isUserMuteOverridden()).toBe(true);
      expect(video.muted).toBe(false);
    } finally {
      vi.useRealTimers();
      if (origNavDesc) {
        Object.defineProperty(globalThis.navigator, 'userActivation', origNavDesc);
      } else {
        delete (globalThis.navigator as unknown as { userActivation?: unknown }).userActivation;
      }
    }
  });
});
