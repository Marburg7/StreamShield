/**
 * StreamShield — Self-Disconnecting Dynamic Player Discovery
 * Observes DOM mounting & attribute un-hiding ONLY while waiting for a player
 * to appear, and disconnects immediately once found.
 */
import { createTimerRegistry, throttle, type CancellableFn, type TimerRegistry } from '../utils/timing';

export interface PlayerDiscoveryOptions {
  detectFn: () => HTMLMediaElement | null;
  onPlayerFound: (video: HTMLMediaElement) => void;
}

export class PlayerDiscovery {
  private readonly detectFn: () => HTMLMediaElement | null;
  private readonly onPlayerFound: (video: HTMLMediaElement) => void;
  private readonly throttledScan: CancellableFn<() => void>;
  private readonly timers: TimerRegistry = createTimerRegistry();
  private observer: MutationObserver | null = null;
  private armed = false;

  constructor(options: PlayerDiscoveryOptions) {
    this.detectFn = options.detectFn;
    this.onPlayerFound = options.onPlayerFound;
    this.throttledScan = throttle(() => {
      if (!this.armed) return;
      const found = this.safeDetect();
      if (found) {
        this.disarm();
        try {
          this.onPlayerFound(found);
        } catch {
          // Isolate callback
        }
      }
    }, 240);
  }

  private safeDetect(): HTMLMediaElement | null {
    try {
      return this.detectFn();
    } catch {
      return null;
    }
  }

  arm(): void {
    if (this.armed) return;
    const immediate = this.safeDetect();
    if (immediate) {
      try {
        this.onPlayerFound(immediate);
      } catch {
        // Isolate
      }
      return;
    }

    this.armed = true;
    if (typeof MutationObserver !== 'function' || typeof document === 'undefined') {
      return;
    }

    const attachObserver = () => {
      if (!this.armed || !document.documentElement) return;
      const target = document.body || document.documentElement;
      this.observer = new MutationObserver((mutations) => {
        if (document.hidden) return;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if ((m.addedNodes && m.addedNodes.length > 0) || m.type === 'attributes') {
            this.throttledScan();
            return;
          }
        }
      });

      try {
        this.observer.observe(target, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['hidden', 'style', 'class']
        });
      } catch {
        this.disarm();
      }
    };

    if (document.body || document.documentElement) {
      attachObserver();
    } else {
      const waitBody = this.timers.setInterval(() => {
        if (!this.armed) {
          this.timers.clearInterval(waitBody);
          return;
        }
        if (document.body || document.documentElement) {
          this.timers.clearInterval(waitBody);
          const foundNow = this.safeDetect();
          if (foundNow) {
            this.disarm();
            this.onPlayerFound(foundNow);
          } else {
            attachObserver();
          }
        }
      }, 50);
    }
  }

  disarm(): void {
    this.armed = false;
    this.throttledScan.cancel();
    this.timers.clearAll();
    if (this.observer) {
      try {
        this.observer.disconnect();
      } catch {
        // Ignore
      }
      this.observer = null;
    }
  }

  isArmed(): boolean {
    return this.armed;
  }
}
