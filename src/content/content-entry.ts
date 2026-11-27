/**
 * StreamShield — Content Script Entry & Lifecycle Coordinator
 * Initializes early (document_start safe), supports top window + player iframes,
 * skips prerendering/unloading message races, and handles SPA navigations cleanly.
 */
import { AdEngine } from '../core/ad-engine';
import type { EngineEventMap } from '../core/ad-state-machine';
import { EventBus } from '../core/event-bus';
import { defaultPlatformRegistry } from '../core/platform-registry';
import { SettingsManager } from '../core/settings-manager';
import { registerAllPlatforms } from '../platforms/register-platforms';
import { MESSAGE_TYPES, STATES } from '../shared/constants';
import type { StreamingPlatformAdapter } from '../shared/types';
import { createLogger } from '../utils/logger';
import { NavigationObserver } from './navigation-observer';
import { PlayerDiscovery } from './player-discovery';

declare global {
  var __STREAMSHIELD_CONTENT_ACTIVE__: boolean | undefined;
  var __STREAMSHIELD_TEST_MODE__: boolean | undefined;
}

registerAllPlatforms(defaultPlatformRegistry);

function sendRuntimeMessage(payload: unknown): void {
  if (typeof chrome === 'undefined' || !chrome?.runtime?.id || typeof chrome.runtime.sendMessage !== 'function') {
    return;
  }
  try {
    const res = chrome.runtime.sendMessage(payload) as unknown;
    if (res && typeof (res as Promise<unknown>).catch === 'function') {
      (res as Promise<unknown>).catch(() => {});
    }
  } catch {
    // Ignore invalidated extension context during extension reload
  }
}

export function isEligibleFrame(): { eligible: boolean; frameRole: 'top' | 'iframe' } {
  if (typeof window === 'undefined') return { eligible: false, frameRole: 'top' };
  const isTop = window.top === window.self;
  if (isTop) return { eligible: true, frameRole: 'top' };

  const w = window.innerWidth || 0;
  const h = window.innerHeight || 0;
  if ((w > 0 && w < 140) || (h > 0 && h < 90)) {
    return { eligible: false, frameRole: 'iframe' };
  }
  return { eligible: true, frameRole: 'iframe' };
}

export class ContentController {
  private readonly log = createLogger('Content');
  private readonly eventBus = new EventBus<EngineEventMap>();
  private readonly settingsManager = new SettingsManager();
  private adapter: StreamingPlatformAdapter | null = null;
  private engine: AdEngine | null = null;
  private discovery: PlayerDiscovery | null = null;
  private navObserver: NavigationObserver | null = null;
  private messageListener:
    | ((msg: { type?: string }, sender: chrome.runtime.MessageSender, sendResponse: (res: unknown) => void) => boolean | void)
    | null = null;
  private domReadyListener: (() => void) | null = null;
  private pageHideListener: (() => void) | null = null;
  private prerenderListener: (() => void) | null = null;
  private initialized = false;
  private unloading = false;
  private engineStarted = false;

  constructor(private readonly frameRole: 'top' | 'iframe' = 'top') {}

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    this.unloading = false;

    await this.settingsManager.load();
    if (!this.initialized || this.unloading) return;
    this.settingsManager.watchStorage();

    this.adapter = defaultPlatformRegistry.createForLocation(window.location);
    if (!this.adapter) {
      this.log.warn('No matching platform adapter resolved');
      return;
    }

    const hostname = typeof window !== 'undefined' && window.location
      ? window.location.hostname.replace(/^www\./i, '')
      : '';

    const effective = this.settingsManager.resolveForPlatform(this.adapter.platformId);
    this.engine = new AdEngine({
      adapter: this.adapter,
      eventBus: this.eventBus,
      config: effective,
      frameRole: this.frameRole,
      hostname
    });

    this.eventBus.on('engine:status', (status) => {
      if (this.unloading) return;
      if (!status.playerDetected && this.discovery && !this.discovery.isArmed()) {
        this.discovery.arm();
      }
      if (this.frameRole === 'iframe' && !status.playerDetected) {
        return;
      }
      // Never send tab status while Chrome is prerendering a background speculation tab
      if (typeof document !== 'undefined' && (document as Document & { prerendering?: boolean }).prerendering) {
        return;
      }
      sendRuntimeMessage({
        type: MESSAGE_TYPES.REPORT_STATUS,
        status
      });
    });

    this.eventBus.on('engine:ad-event', (event) => {
      if (this.unloading) return;
      sendRuntimeMessage({
        type: MESSAGE_TYPES.REPORT_AD_EVENT,
        event
      });
    });

    this.settingsManager.subscribe(() => {
      if (!this.engine || !this.adapter) return;
      this.engine.updateConfig(this.settingsManager.resolveForPlatform(this.adapter.platformId));
    });

    const startEngineOnce = () => {
      if (!this.initialized || this.unloading || !this.engine || this.engineStarted) return;
      this.engineStarted = true;
      this.engine.start();
      if (!this.engine.getStatus().playerDetected) {
        this.discovery?.arm();
      }
      this.navObserver?.start();
    };

    this.discovery = new PlayerDiscovery({
      detectFn: () => this.adapter?.discoverPlayer() ?? null,
      onPlayerFound: () => {
        if (!this.engineStarted) {
          startEngineOnce();
        } else {
          this.engine?.evaluateNow('player-discovered');
        }
      }
    });

    this.navObserver = new NavigationObserver(() => {
      if (!this.engine || this.unloading) return;
      if (!this.engineStarted) {
        startEngineOnce();
      } else {
        this.engine.handleNavigation();
        this.discovery?.arm();
      }
    });

    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      this.messageListener = (msg, _sender, sendResponse) => {
        if (!msg || typeof msg !== 'object') return false;
        if (msg.type === MESSAGE_TYPES.PING_CONTENT) {
          sendResponse({ ok: true, platformId: this.adapter?.platformId, frameRole: this.frameRole });
          return false;
        }
        if (msg.type === MESSAGE_TYPES.GET_TAB_STATUS) {
          const status = this.engine?.getStatus() ?? { state: STATES.IDLE, playerDetected: false };
          if (this.frameRole === 'iframe' && !status.playerDetected) {
            return false;
          }
          sendResponse({ ok: true, status });
          return false;
        }
        if (msg.type === MESSAGE_TYPES.FORCE_RESCAN) {
          this.engine?.evaluateNow('manual-rescan');
          sendResponse({ ok: true, status: this.engine?.getStatus() ?? null });
          return false;
        }
        return false;
      };
      chrome.runtime.onMessage.addListener(this.messageListener);
    }

    if (typeof window !== 'undefined') {
      this.pageHideListener = () => this.destroy();
      window.addEventListener('pagehide', this.pageHideListener, { once: true });
    }

    // Wait for prerender activation before reporting status or acting
    const docAny = typeof document !== 'undefined' ? (document as Document & { prerendering?: boolean }) : null;
    if (docAny?.prerendering) {
      this.prerenderListener = () => {
        if (document.readyState === 'loading') {
          this.discovery?.arm();
          this.navObserver?.start();
          this.domReadyListener = () => startEngineOnce();
          document.addEventListener('DOMContentLoaded', this.domReadyListener, { once: true });
        } else {
          startEngineOnce();
        }
      };
      document.addEventListener('prerenderingchange', this.prerenderListener, { once: true });
    } else if (typeof document !== 'undefined' && document.readyState === 'loading') {
      this.discovery.arm();
      this.navObserver.start();
      this.domReadyListener = () => startEngineOnce();
      document.addEventListener('DOMContentLoaded', this.domReadyListener, { once: true });
    } else {
      startEngineOnce();
    }

    this.log.info(`Initialized StreamShield for ${this.adapter.displayName} (${this.frameRole})`);
  }

  destroy(): void {
    if (!this.initialized) return;
    this.unloading = true;
    this.initialized = false;
    this.engineStarted = false;
    globalThis.__STREAMSHIELD_CONTENT_ACTIVE__ = false;

    this.navObserver?.stop();
    this.navObserver = null;
    this.discovery?.disarm();
    this.discovery = null;
    this.engine?.cleanup();
    this.engine = null;
    this.settingsManager.dispose();
    this.eventBus.clear();

    if (this.messageListener && typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      try {
        chrome.runtime.onMessage.removeListener(this.messageListener);
      } catch {
        // Ignore
      }
      this.messageListener = null;
    }

    if (this.domReadyListener && typeof document !== 'undefined') {
      document.removeEventListener('DOMContentLoaded', this.domReadyListener);
      this.domReadyListener = null;
    }
    if (this.prerenderListener && typeof document !== 'undefined') {
      document.removeEventListener('prerenderingchange', this.prerenderListener);
      this.prerenderListener = null;
    }
    if (this.pageHideListener && typeof window !== 'undefined') {
      window.removeEventListener('pagehide', this.pageHideListener);
      this.pageHideListener = null;
    }
  }

  getEngine(): AdEngine | null {
    return this.engine;
  }

  getAdapter(): StreamingPlatformAdapter | null {
    return this.adapter;
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && !globalThis.__STREAMSHIELD_TEST_MODE__) {
  const { eligible, frameRole } = isEligibleFrame();
  if (eligible && !globalThis.__STREAMSHIELD_CONTENT_ACTIVE__) {
    globalThis.__STREAMSHIELD_CONTENT_ACTIVE__ = true;
    const controller = new ContentController(frameRole);
    controller.init().catch(() => {});
  }
}
