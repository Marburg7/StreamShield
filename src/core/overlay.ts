/**
 * StreamShield — Minimal Shadow-DOM Player Status Pill
 */

export interface OverlayOptions {
  message: string;
  countdownSeconds?: number | null;
  variant?: 'default' | 'skipped' | 'muted' | 'unsupported';
}

export class OverlayController {
  private hostEl: HTMLDivElement | null = null;
  private pillEl: HTMLDivElement | null = null;
  private labelEl: HTMLSpanElement | null = null;
  private timerEl: HTMLSpanElement | null = null;
  private dotEl: HTMLSpanElement | null = null;
  private currentContainer: HTMLElement | null = null;
  private visible = false;

  private buildStyles(): string {
    return `
      :host {
        all: initial;
        position: absolute;
        top: 16px;
        right: 16px;
        z-index: 2147483640;
        pointer-events: none;
        font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
      }
      :host([data-fixed="true"]) {
        position: fixed;
        bottom: 24px;
        right: 24px;
        top: auto;
      }
      .pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 12px;
        border-radius: 999px;
        background: rgba(11, 15, 26, 0.88);
        border: 1px solid rgba(148, 163, 184, 0.24);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #f1f5f9;
        font-size: 12px;
        font-weight: 500;
        line-height: 1;
        opacity: 0;
        transform: translateY(-4px) scale(0.98);
        transition: opacity 160ms ease, transform 160ms ease;
        user-select: none;
      }
      .pill.visible {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #38bdf8;
        box-shadow: 0 0 8px rgba(56, 189, 248, 0.8);
        flex-shrink: 0;
      }
      .dot.skipped {
        background: #34d399;
        box-shadow: 0 0 8px rgba(52, 211, 153, 0.85);
      }
      .dot.muted {
        background: #a78bfa;
        box-shadow: 0 0 8px rgba(167, 139, 250, 0.85);
      }
      .dot.unsupported {
        background: #fbbf24;
        box-shadow: 0 0 8px rgba(251, 191, 36, 0.85);
      }
      .label {
        white-space: nowrap;
      }
      .timer {
        color: #94a3b8;
        font-variant-numeric: tabular-nums;
        padding-left: 6px;
        border-left: 1px solid rgba(148, 163, 184, 0.22);
      }
      .timer:empty {
        display: none;
      }
    `;
  }

  private resolveMountTarget(container: HTMLElement | null | undefined): { mountTarget: HTMLElement; useFixed: boolean } {
    if (container && container.isConnected && container.tagName !== 'VIDEO' && container !== document.body) {
      if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        const pos = window.getComputedStyle(container).position;
        if (pos === 'relative' || pos === 'absolute' || pos === 'fixed' || pos === 'sticky') {
          return { mountTarget: container, useFixed: false };
        }
        let parent = container.parentElement;
        for (let i = 0; i < 2 && parent && parent !== document.body; i++) {
          const pPos = window.getComputedStyle(parent).position;
          if (pPos === 'relative' || pPos === 'absolute' || pPos === 'fixed' || pPos === 'sticky') {
            return { mountTarget: parent, useFixed: false };
          }
          parent = parent.parentElement;
        }
      } else {
        return { mountTarget: container, useFixed: false };
      }
    }
    return { mountTarget: document.body, useFixed: true };
  }

  private ensureMounted(container: HTMLElement | null | undefined): boolean {
    if (typeof document === 'undefined' || !document.body) return false;
    const { mountTarget, useFixed } = this.resolveMountTarget(container);

    if (this.hostEl && this.hostEl.isConnected && this.currentContainer === mountTarget) {
      return true;
    }

    this.destroy();

    const host = document.createElement('div');
    host.setAttribute('data-streamshield-overlay', 'true');
    host.className = 'streamshield-overlay-host';
    if (useFixed) host.setAttribute('data-fixed', 'true');

    const pill = document.createElement('div');
    pill.className = 'pill';
    const dot = document.createElement('span');
    dot.className = 'dot';
    const label = document.createElement('span');
    label.className = 'label';
    const timer = document.createElement('span');
    timer.className = 'timer';
    pill.append(dot, label, timer);

    if (typeof host.attachShadow === 'function') {
      const shadow = host.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = this.buildStyles();
      shadow.append(style, pill);
    } else {
      host.appendChild(pill);
    }

    mountTarget.appendChild(host);
    this.hostEl = host;
    this.pillEl = pill;
    this.dotEl = dot;
    this.labelEl = label;
    this.timerEl = timer;
    this.currentContainer = mountTarget;
    return true;
  }

  private formatCountdown(seconds: number | null | undefined): string {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '';
    const rounded = Math.ceil(seconds);
    if (rounded >= 60) {
      const m = Math.floor(rounded / 60);
      const s = String(rounded % 60).padStart(2, '0');
      return `${m}:${s}`;
    }
    return `${rounded}s`;
  }

  show(container: HTMLElement | null | undefined, options: OverlayOptions): void {
    if (!this.ensureMounted(container)) return;
    if (!this.pillEl || !this.labelEl || !this.timerEl || !this.dotEl) return;

    this.labelEl.textContent = options.message;
    this.timerEl.textContent = this.formatCountdown(options.countdownSeconds);
    this.dotEl.className = 'dot';
    if (options.variant && options.variant !== 'default') {
      this.dotEl.classList.add(options.variant);
    }
    this.pillEl.classList.add('visible');
    this.visible = true;
  }

  hide(): void {
    if (!this.visible && !this.hostEl) return;
    this.pillEl?.classList.remove('visible');
    this.visible = false;
  }

  destroy(): void {
    if (this.hostEl?.parentNode) {
      this.hostEl.parentNode.removeChild(this.hostEl);
    }
    this.hostEl = null;
    this.pillEl = null;
    this.dotEl = null;
    this.labelEl = null;
    this.timerEl = null;
    this.currentContainer = null;
    this.visible = false;
  }

  isVisible(): boolean {
    return this.visible;
  }
}
