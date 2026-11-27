/**
 * StreamShield — Statistics Manager
 * Accurately separates Detected, Verified Skipped, Handled (Other), and Not Handled ads.
 */
import { STORAGE_KEYS, createDefaultStats } from '../shared/constants';
import { storageGet, storageSet } from '../shared/storage';
import type { AdEventRecord, PlatformId, PlatformStats, StreamShieldStats } from '../shared/types';

function emptyPlatformStats(): PlatformStats {
  return {
    detected: 0,
    skipped: 0,
    handledOther: 0,
    notHandled: 0,
    muted: 0,
    fastForwarded: 0,
    estimatedTimeSavedSeconds: 0
  };
}

export class StatisticsManager {
  private writeQueue: Promise<StreamShieldStats> = Promise.resolve(createDefaultStats());

  async getStats(): Promise<StreamShieldStats> {
    const stored = await storageGet<Partial<StreamShieldStats> | null>(STORAGE_KEYS.STATS, null);
    if (!stored || typeof stored !== 'object') {
      return createDefaultStats();
    }
    const base = createDefaultStats();
    return {
      ...base,
      ...stored,
      byPlatform: stored.byPlatform && typeof stored.byPlatform === 'object' ? stored.byPlatform : {}
    };
  }

  recordEvent(event: AdEventRecord): Promise<StreamShieldStats> {
    this.writeQueue = this.writeQueue.then(async () => {
      const stats = await this.getStats();
      const pid: PlatformId = event.platformId || 'generic';
      if (!stats.byPlatform[pid]) {
        stats.byPlatform[pid] = emptyPlatformStats();
      }
      const pStats = stats.byPlatform[pid]!;

      const saved = Math.max(0, Math.round(Number(event.estimatedSavedSeconds) || 0));

      switch (event.kind) {
        case 'AD_DETECTED':
          stats.adsDetected += 1;
          pStats.detected += 1;
          break;
        case 'AD_SKIPPED':
          stats.adsSkipped += 1;
          pStats.skipped += 1;
          stats.estimatedTimeSavedSeconds += saved;
          pStats.estimatedTimeSavedSeconds += saved;
          break;
        case 'AD_HANDLED_OTHER':
          stats.adsHandledOther += 1;
          pStats.handledOther += 1;
          if (event.mechanism === 'mute') {
            stats.adsMuted += 1;
            pStats.muted += 1;
          } else if (event.mechanism === 'speed-up') {
            stats.adsFastForwarded += 1;
            pStats.fastForwarded += 1;
            stats.estimatedTimeSavedSeconds += saved;
            pStats.estimatedTimeSavedSeconds += saved;
          }
          break;
        case 'AD_NOT_HANDLED':
          stats.adsNotHandled += 1;
          pStats.notHandled += 1;
          break;
        case 'TIME_SAVED_ADJUST':
          stats.estimatedTimeSavedSeconds += saved;
          pStats.estimatedTimeSavedSeconds += saved;
          break;
      }

      stats.lastEvent = {
        ...event,
        platformId: pid,
        timestamp: event.timestamp || Date.now()
      };
      stats.updatedAt = Date.now();

      await storageSet(STORAGE_KEYS.STATS, stats);
      return stats;
    });

    return this.writeQueue;
  }

  async reset(): Promise<StreamShieldStats> {
    const fresh = createDefaultStats();
    await storageSet(STORAGE_KEYS.STATS, fresh);
    return fresh;
  }
}
