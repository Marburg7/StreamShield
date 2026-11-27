/**
 * StreamShield — Targeted, Shadow-DOM-Aware DOM Utilities
 * Optimized for low CPU overhead, accurate ancestor visibility checks, and deduplicated clicks.
 */

const clickCooldownMap = new WeakMap<HTMLElement, number>();
const DEFAULT_CLICK_COOLDOWN_MS = 1000;

export type QueryRoot = Document | Element | ShadowRoot;

export function getOpenShadowRoots(root: QueryRoot, maxDepth = 4): ShadowRoot[] {
  const roots: ShadowRoot[] = [];
  const queue: Array<{ node: QueryRoot; depth: number }> = [{ node: root, depth: 0 }];
  const visited = new Set<QueryRoot>();

  while (queue.length > 0) {
    const item = queue.shift()!;
    if (visited.has(item.node) || item.depth > maxDepth) continue;
    visited.add(item.node);

    if (item.node instanceof Element && item.node.shadowRoot) {
      roots.push(item.node.shadowRoot);
      queue.push({ node: item.node.shadowRoot, depth: item.depth + 1 });
    }

    if ('querySelectorAll' in item.node) {
      try {
        const children = item.node.querySelectorAll('*');
        for (let i = 0; i < children.length && i < 250; i++) {
          const child = children[i];
          if (child.shadowRoot) {
            roots.push(child.shadowRoot);
            queue.push({ node: child.shadowRoot, depth: item.depth + 1 });
          }
        }
      } catch {
        // Ignore inaccessible shadow roots
      }
    }
  }
  return roots;
}

export function queryFirst(root: QueryRoot | null | undefined, selectors: readonly string[], pierceShadow = false): HTMLElement | null {
  if (!root || typeof root.querySelector !== 'function') return null;

  for (let i = 0; i < selectors.length; i++) {
    try {
      const el = root.querySelector<HTMLElement>(selectors[i]);
      if (el) return el;
    } catch {
      // Ignore unsupported pseudo-selectors
    }
  }

  if (pierceShadow) {
    const shadows = getOpenShadowRoots(root);
    for (const sr of shadows) {
      for (let i = 0; i < selectors.length; i++) {
        try {
          const el = sr.querySelector<HTMLElement>(selectors[i]);
          if (el) return el;
        } catch {
          // Ignore
        }
      }
    }
  }

  return null;
}

export function queryAll(root: QueryRoot | null | undefined, selectors: readonly string[], pierceShadow = false): HTMLElement[] {
  if (!root || typeof root.querySelectorAll !== 'function') return [];
  const results: HTMLElement[] = [];
  const seen = new Set<HTMLElement>();

  const scanRoot = (scope: QueryRoot) => {
    for (let i = 0; i < selectors.length; i++) {
      try {
        const list = scope.querySelectorAll<HTMLElement>(selectors[i]);
        for (let j = 0; j < list.length; j++) {
          if (!seen.has(list[j])) {
            seen.add(list[j]);
            results.push(list[j]);
          }
        }
      } catch {
        // Ignore invalid selectors
      }
    }
  };

  scanRoot(root);
  if (pierceShadow) {
    for (const sr of getOpenShadowRoots(root)) {
      scanRoot(sr);
    }
  }
  return results;
}

/**
 * Returns the FIRST matching element that is actually visible (never stops on a hidden stale DOM node).
 */
export function queryFirstVisible(
  root: QueryRoot | null | undefined,
  selectors: readonly string[],
  pierceShadow = false
): HTMLElement | null {
  const all = queryAll(root, selectors, pierceShadow);
  for (let i = 0; i < all.length; i++) {
    if (isElementVisible(all[i])) return all[i];
  }
  return null;
}

export function isElementVisible(el: Element | null | undefined): boolean {
  if (!el || !el.isConnected) return false;

  let cur: Element | null = el;
  let hops = 0;
  const hasComputedStyle = typeof window !== 'undefined' && typeof window.getComputedStyle === 'function';

  // Walk ancestors up to 6 levels to catch hidden wrappers (e.g., ytd-watch-flexy[hidden] or hidden slots)
  while (cur && hops < 6) {
    if (cur instanceof HTMLElement && cur.hidden) return false;
    if (cur.getAttribute('aria-hidden') === 'true') return false;

    if (hasComputedStyle) {
      const style = window.getComputedStyle(cur);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse' ||
        parseFloat(style.opacity) === 0
      ) {
        return false;
      }
    }

    cur = cur.parentElement;
    hops += 1;
  }

  if (typeof el.getBoundingClientRect === 'function') {
    const rect = el.getBoundingClientRect();
    const hasLayoutEngine =
      typeof navigator !== 'undefined' &&
      !/jsdom/i.test(navigator.userAgent || '');
    if (hasLayoutEngine && (rect.width <= 0 || rect.height <= 0)) {
      return false;
    }
  }

  return true;
}

export function isButtonActionable(el: HTMLElement | null | undefined): el is HTMLElement {
  if (!el || !isElementVisible(el)) return false;
  if ((el as HTMLButtonElement).disabled === true) return false;
  if (el.getAttribute('disabled') !== null) return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;

  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const style = window.getComputedStyle(el);
    if (style.pointerEvents === 'none') return false;
  }
  return true;
}

export function safeClick(el: HTMLElement | null | undefined, cooldownMs = DEFAULT_CLICK_COOLDOWN_MS): boolean {
  if (!isButtonActionable(el)) return false;

  const now = Date.now();
  const lastClick = clickCooldownMap.get(el) || 0;
  if (now - lastClick < cooldownMs) {
    return false;
  }
  clickCooldownMap.set(el, now);

  try {
    if (typeof el.focus === 'function') {
      try {
        el.focus({ preventScroll: true });
      } catch {
        // Non-focusable node
      }
    }
    const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
    const cx = rect && rect.width > 0 ? Math.round(rect.left + rect.width / 2) : 0;
    const cy = rect && rect.height > 0 ? Math.round(rect.top + rect.height / 2) : 0;
    const mouseOpts: MouseEventInit = {
      bubbles: true,
      cancelable: true,
      button: 0,
      buttons: 1,
      detail: 1,
      clientX: cx,
      clientY: cy
    };
    if (typeof PointerEvent === 'function') {
      el.dispatchEvent(new PointerEvent('pointerdown', { ...mouseOpts, isPrimary: true, pointerType: 'mouse' }));
    }
    if (typeof MouseEvent === 'function') {
      el.dispatchEvent(new MouseEvent('mousedown', mouseOpts));
    }
    if (typeof PointerEvent === 'function') {
      el.dispatchEvent(new PointerEvent('pointerup', { ...mouseOpts, isPrimary: true, pointerType: 'mouse' }));
    }
    if (typeof MouseEvent === 'function') {
      el.dispatchEvent(new MouseEvent('mouseup', mouseOpts));
    }
    if (typeof el.click === 'function') {
      el.click();
    } else if (typeof MouseEvent === 'function') {
      el.dispatchEvent(new MouseEvent('click', mouseOpts));
    }
    return true;
  } catch {
    return false;
  }
}

export function getTextContent(el: Element | null | undefined): string {
  if (!el) return '';
  const htmlEl = el as HTMLElement;
  const raw = typeof htmlEl.innerText === 'string' && htmlEl.innerText.trim()
    ? htmlEl.innerText
    : (el.textContent || '');
  return raw.replace(/\s+/g, ' ').trim().slice(0, 240);
}

export function parseCountdownSeconds(text: string | null | undefined): number | null {
  if (!text || typeof text !== 'string') return null;
  const clean = text.trim();
  if (!clean) return null;

  const clockMatch = clean.match(/\b(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\b/);
  if (clockMatch) {
    const hours = clockMatch[1] ? parseInt(clockMatch[1], 10) : 0;
    const mins = parseInt(clockMatch[2], 10);
    const secs = parseInt(clockMatch[3], 10);
    if (Number.isFinite(hours) && Number.isFinite(mins) && Number.isFinite(secs)) {
      return hours * 3600 + mins * 60 + secs;
    }
  }

  const secMatch = clean.match(/\b(?:in\s+)?(\d{1,3})\s*(?:s|sec|secs|second|seconds)\b/i);
  if (secMatch) {
    const val = parseInt(secMatch[1], 10);
    if (Number.isFinite(val)) return val;
  }

  const skipInMatch = clean.match(/\bskip(?:\s+ad)?\s+in\s+(\d{1,3})\b/i);
  if (skipInMatch) {
    const val = parseInt(skipInMatch[1], 10);
    if (Number.isFinite(val)) return val;
  }

  const pureNum = clean.match(/^(\d{1,3})$/);
  if (pureNum) {
    const val = parseInt(pureNum[1], 10);
    if (Number.isFinite(val) && val <= 600) return val;
  }

  return null;
}

/**
 * Walks up from <video> to find the player stage root that covers both the video
 * and its sibling overlay HUD controls (including fullscreen wrappers up to 12 hops).
 */
export function findPlayerStageContainer(video: HTMLMediaElement, maxSteps = 12): HTMLElement | null {
  if (!video || !video.parentElement) return null;
  if (typeof document !== 'undefined' && document.fullscreenElement instanceof HTMLElement && document.fullscreenElement.contains(video)) {
    return document.fullscreenElement;
  }

  let best: HTMLElement = video.parentElement;
  let cur: HTMLElement | null = video.parentElement;
  const vRect = typeof video.getBoundingClientRect === 'function' ? video.getBoundingClientRect() : null;
  const vh = typeof window !== 'undefined' ? window.innerHeight || 1080 : 1080;

  for (let i = 0; i < maxSteps && cur && cur !== document.body && cur !== document.documentElement; i++) {
    const tag = cur.tagName;
    if (tag === 'MAIN' || tag === 'BODY' || tag === 'HTML') break;

    if (vRect && vRect.width > 100 && typeof cur.getBoundingClientRect === 'function') {
      const cRect = cur.getBoundingClientRect();
      // Stop climbing only if container balloons past viewport/scrollable page wrapper
      if (cRect.height > Math.max(vRect.height * 1.6, vh + 80)) {
        break;
      }
      if (cRect.width >= vRect.width * 0.85 && cRect.height >= vRect.height * 0.85) {
        best = cur;
      }
    } else {
      if (typeof cur.getBoundingClientRect === 'function') {
        const cRect = cur.getBoundingClientRect();
        if (cRect.height > vh + 120) {
          break;
        }
      }
      const cls = `${cur.className || ''} ${cur.id || ''}`.toLowerCase();
      if (/player|video|shaka|stage|watch|container|wrapper|overlay/.test(cls) || i < 4) {
        best = cur;
      }
    }
    cur = cur.parentElement;
  }

  return best;
}

export function findPrimaryVideo(root?: QueryRoot | null, pierceShadow = false): HTMLVideoElement | null {
  const scope: QueryRoot | null = root && typeof root.querySelectorAll === 'function'
    ? root
    : (typeof document !== 'undefined' ? document : null);
  if (!scope) return null;

  const videos = queryAll(scope, ['video'], pierceShadow) as HTMLVideoElement[];
  if (videos.length === 0) return null;
  if (videos.length === 1) {
    return videos[0].isConnected ? videos[0] : null;
  }

  let bestVideo: HTMLVideoElement | null = null;
  let bestScore = -1;

  for (let i = 0; i < videos.length; i++) {
    const v = videos[i];
    if (!v.isConnected) continue;

    let score = 0;
    if (isElementVisible(v)) score += 1000;

    if (typeof v.getBoundingClientRect === 'function') {
      const rect = v.getBoundingClientRect();
      const area = rect.width * rect.height;
      if (area >= 40000) score += 500;
      score += Math.min(400, Math.floor(area / 2000));
    }

    if (v.readyState >= 2) score += 300;
    if (!v.paused && !v.ended) score += 450;
    if (v.currentSrc || v.src) score += 150;
    if (Number.isFinite(v.duration) && v.duration > 0) score += 100;

    if (score > bestScore) {
      bestScore = score;
      bestVideo = v;
    }
  }

  return bestVideo;
}

export function findButtonByText(
  root: QueryRoot | null | undefined,
  patterns: readonly RegExp[],
  selector = 'button, [role="button"], a[role="button"]',
  pierceShadow = false
): HTMLElement | null {
  if (!root) return null;
  const candidates = queryAll(root, [selector], pierceShadow);
  for (let i = 0; i < candidates.length; i++) {
    const el = candidates[i];
    if (!isButtonActionable(el)) continue;
    const label = [
      getTextContent(el),
      el.getAttribute('aria-label') || '',
      el.getAttribute('title') || ''
    ].join(' ').trim();
    if (!label) continue;
    for (let p = 0; p < patterns.length; p++) {
      if (patterns[p].test(label)) {
        return el;
      }
    }
  }
  return null;
}
