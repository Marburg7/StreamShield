/**
 * StreamShield — SPA Route & Player Navigation Observer (MV3 Isolated-World Safe)
 */
import { createTimerRegistry, debounce, type CancellableFn, type TimerRegistry } from '../utils/timing';

export interface NavigationEvent {
  from: string;
  to: string;
  source: string;
}

export class NavigationObserver {
  private lastHref: string;
  private active = false;
  private readonly cleanups: Array<() => void> = [];
  private readonly timers: TimerRegistry = createTimerRegistry();
  private readonly checkUrlChange: CancellableFn<(source: string) => void>;

  constructor(private readonly onNavigate: (evt: NavigationEvent) => void) {
    this.lastHref = typeof window !== 'undefined' && window.location ? window.location.href : '';
    this.checkUrlChange = debounce((source: string) => {
      if (!this.active || typeof window === 'undefined' || !window.location) return;
      const current = window.location.href;
      if (current !== this.lastHref) {
        const from = this.lastHref;
        this.lastHref = current;
        try {
          this.onNavigate({ from, to: current, source });
        } catch {
          // Isolate callback
        }
      }
    }, 120);
  }

  start(): void {
    if (this.active || typeof window === 'undefined') return;
    this.active = true;
    this.lastHref = window.location ? window.location.href : '';

    const bind = (eventName: string) => {
      const fn = () => this.checkUrlChange(eventName);
      window.addEventListener(eventName, fn, { passive: true });
      this.cleanups.push(() => window.removeEventListener(eventName, fn));
    };

    bind('popstate');
    bind('hashchange');
    bind('yt-navigate-finish');
    bind('yt-page-data-updated');

    const winWithNav = window as Window & {
      navigation?: {
        addEventListener(type: string, listener: () => void): void;
        removeEventListener(type: string, listener: () => void): void;
      };
    };

    if (winWithNav.navigation && typeof winWithNav.navigation.addEventListener === 'function') {
      const navFn = () => this.checkUrlChange('navigation-api');
      winWithNav.navigation.addEventListener('navigatesuccess', navFn);
      this.cleanups.push(() => {
        try {
          winWithNav.navigation?.removeEventListener('navigatesuccess', navFn);
        } catch {
          // Ignore
        }
      });
    }

    // Keep lightweight href watcher active even when Navigation API is present so
    // React/Shaka cross-world pushState transitions on OTT apps are never missed
    this.timers.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (window.location && window.location.href !== this.lastHref) {
        this.checkUrlChange('href-poll');
      }
    }, 800);
  }

  stop(): void {
    this.active = false;
    this.checkUrlChange.cancel();
    this.timers.clearAll();
    for (const fn of this.cleanups) fn();
    this.cleanups.length = 0;
  }
}
