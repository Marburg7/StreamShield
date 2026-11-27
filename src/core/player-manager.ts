/**
 * StreamShield — Playback State & Audio Restoration Manager
 */
import type { PlaybackSnapshot, PlayerManagerApi } from '../shared/types';
import type { ScopedLogger } from '../utils/logger';

export class PlayerManager implements PlayerManagerApi {
  private snapshot: PlaybackSnapshot | null = null;
  private appliedMute = false;
  private appliedMuteAt = 0;
  private suppressingWatcher = false;
  private appliedSpeedUp = false;
  private appliedRate: number | null = null;
  private userOverrodeMute = false;
  private trackedVideo: HTMLMediaElement | null = null;
  private volumeListener: (() => void) | null = null;

  constructor(private readonly logger?: ScopedLogger) {}

  private attachOverrideWatcher(video: HTMLMediaElement | null): void {
    this.detachOverrideWatcher();
    if (!video || typeof video.addEventListener !== 'function') return;
    this.trackedVideo = video;
    this.volumeListener = () => {
      if (this.suppressingWatcher) return;
      if (this.appliedMute && this.trackedVideo && this.trackedVideo.muted === false) {
        const navAny = typeof navigator !== 'undefined'
          ? (navigator as Navigator & { userActivation?: { isActive: boolean } })
          : null;
        const userTriggered =
          navAny && typeof navAny.userActivation?.isActive === 'boolean'
            ? navAny.userActivation.isActive && Date.now() - this.appliedMuteAt > 500
            : true;
        if (!userTriggered) {
          // Player scripts (e.g. YouTube ad init) unmuted programmatically; re-mute without locking override
          try {
            this.trackedVideo.muted = true;
            this.logger?.debug('Preserved ad mute against non-user player volumechange');
          } catch {
            // Ignore
          }
          return;
        }
        this.userOverrodeMute = true;
        this.appliedMute = false;
        this.logger?.debug('User unmuted during ad; preserving user choice');
      }
    };
    video.addEventListener('volumechange', this.volumeListener, { passive: true });
  }

  private detachOverrideWatcher(): void {
    if (this.trackedVideo && this.volumeListener && typeof this.trackedVideo.removeEventListener === 'function') {
      try {
        this.trackedVideo.removeEventListener('volumechange', this.volumeListener);
      } catch {
        // Element may already be detached
      }
    }
    this.trackedVideo = null;
    this.volumeListener = null;
  }

  capture(video: HTMLMediaElement | null): PlaybackSnapshot | null {
    if (this.snapshot || !video) return this.snapshot;
    this.snapshot = {
      muted: Boolean(video.muted),
      volume: typeof video.volume === 'number' && Number.isFinite(video.volume) ? video.volume : 1,
      playbackRate:
        typeof video.playbackRate === 'number' && Number.isFinite(video.playbackRate) && video.playbackRate > 0
          ? video.playbackRate
          : 1,
      capturedAt: Date.now()
    };
    this.appliedMute = false;
    this.appliedSpeedUp = false;
    this.appliedRate = null;
    this.userOverrodeMute = false;
    this.logger?.debug('Captured pre-ad playback snapshot', this.snapshot);
    return this.snapshot;
  }

  applyMute(video: HTMLMediaElement | null): boolean {
    if (!video || this.userOverrodeMute) return false;
    if (!this.snapshot) this.capture(video);

    if (this.trackedVideo !== video) {
      this.attachOverrideWatcher(video);
    }

    if (video.muted) {
      return this.appliedMute;
    }

    try {
      video.muted = true;
      this.appliedMute = true;
      this.appliedMuteAt = Date.now();
      this.logger?.debug('Applied mute fallback during ad');
      return true;
    } catch (err) {
      this.logger?.warn('Failed applying mute fallback', err);
      return false;
    }
  }

  applySpeedUp(video: HTMLMediaElement | null, targetRate: number): boolean {
    if (!video) return false;
    if (!this.snapshot) this.capture(video);

    const requested = Math.min(16.0, Math.max(1.25, Number(targetRate) || 16.0));
    if (Math.abs((video.playbackRate || 1) - requested) < 0.05) {
      this.appliedSpeedUp = true;
      this.appliedRate = video.playbackRate;
      return true;
    }

    // Step down gracefully if DRM or media pipeline rejects higher playbackRate
    const candidates = [requested, 16, 12, 8, 4, 2, 1.5].filter(
      (r, idx, arr) => r <= requested + 0.01 && arr.indexOf(r) === idx
    );

    for (const candidate of candidates) {
      try {
        video.playbackRate = candidate;
        if (Math.abs(video.playbackRate - candidate) < 0.25 && video.playbackRate > 1.15) {
          this.appliedSpeedUp = true;
          this.appliedRate = video.playbackRate;
          this.logger?.debug(`Accelerated ad playback to ${video.playbackRate}x`);
          return true;
        }
      } catch {
        // Try next lower supported rate
      }
    }

    this.logger?.warn('Playback rate adjustment rejected by media pipeline');
    return false;
  }

  private applySnapshotValues(target: HTMLMediaElement | null, saved: PlaybackSnapshot, applyMute: boolean, applySpeed: boolean): boolean {
    if (!target) return false;
    let restored = false;
    this.suppressingWatcher = true;
    try {
      if (applyMute) {
        target.muted = saved.muted;
        if (!saved.muted && target.volume === 0 && saved.volume > 0) {
          target.volume = saved.volume;
        }
        restored = true;
      }
      if (applySpeed) {
        target.playbackRate = saved.playbackRate;
        restored = true;
      }
    } catch (err) {
      this.logger?.warn('Partial failure restoring playback state', err);
    } finally {
      this.suppressingWatcher = false;
    }
    return restored;
  }

  getRestoreInfo(): { snapshot: PlaybackSnapshot; appliedMute: boolean; appliedSpeedUp: boolean; userOverrodeMute: boolean } | null {
    if (!this.snapshot) return null;
    return {
      snapshot: { ...this.snapshot },
      appliedMute: this.appliedMute,
      appliedSpeedUp: this.appliedSpeedUp,
      userOverrodeMute: this.userOverrodeMute
    };
  }

  applySavedAudio(target: HTMLMediaElement | null, saved: PlaybackSnapshot): boolean {
    return this.applySnapshotValues(target, saved, true, true);
  }

  restoreMediaOnly(video: HTMLMediaElement | null): boolean {
    if (this.trackedVideo && this.trackedVideo === video) {
      this.detachOverrideWatcher();
    }
    if (!this.snapshot) return false;
    return this.applySnapshotValues(
      video,
      this.snapshot,
      this.appliedMute && !this.userOverrodeMute,
      this.appliedSpeedUp
    );
  }

  restore(video: HTMLMediaElement | null): boolean {
    this.detachOverrideWatcher();
    if (!this.snapshot) {
      this.appliedMute = false;
      this.appliedSpeedUp = false;
      this.appliedRate = null;
      this.userOverrodeMute = false;
      return false;
    }

    const target = video || this.trackedVideo;
    const saved = this.snapshot;
    const restored = this.applySnapshotValues(
      target,
      saved,
      this.appliedMute && !this.userOverrodeMute,
      this.appliedSpeedUp
    );

    if (restored) {
      this.logger?.debug('Restored playback state after ad break', saved);
    }

    this.snapshot = null;
    this.appliedMute = false;
    this.appliedSpeedUp = false;
    this.appliedRate = null;
    this.userOverrodeMute = false;
    return restored;
  }

  hasSnapshot(): boolean {
    return this.snapshot !== null;
  }

  isUserMuteOverridden(): boolean {
    return this.userOverrodeMute;
  }

  getState() {
    return {
      hasSnapshot: this.snapshot !== null,
      appliedMute: this.appliedMute,
      appliedSpeedUp: this.appliedSpeedUp,
      appliedRate: this.appliedRate,
      userOverrodeMute: this.userOverrodeMute,
      snapshot: this.snapshot ? { ...this.snapshot } : null
    };
  }

  dispose(video: HTMLMediaElement | null): void {
    this.restore(video);
    this.detachOverrideWatcher();
  }
}
