/**
 * StreamShield — Timing, Debounce, Throttle & Leak-Free Timer Registry
 */

export interface CancellableFn<T extends (...args: never[]) => void> {
  (...args: Parameters<T>): void;
  cancel(): void;
}

export function debounce<T extends (...args: never[]) => void>(fn: T, waitMs: number): CancellableFn<T> {
  let timerId: ReturnType<typeof setTimeout> | null = null;
  const debounced = function (this: unknown, ...args: Parameters<T>) {
    if (timerId !== null) clearTimeout(timerId);
    timerId = setTimeout(() => {
      timerId = null;
      fn.apply(this, args);
    }, waitMs);
  } as CancellableFn<T>;

  debounced.cancel = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };
  return debounced;
}

export function throttle<T extends (...args: never[]) => void>(fn: T, limitMs: number): CancellableFn<T> {
  let lastRun = 0;
  let trailingTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingArgs: Parameters<T> | null = null;
  let pendingThis: unknown = null;

  const throttled = function (this: unknown, ...args: Parameters<T>) {
    const now = Date.now();
    const remaining = limitMs - (now - lastRun);
    if (remaining <= 0) {
      if (trailingTimer !== null) {
        clearTimeout(trailingTimer);
        trailingTimer = null;
      }
      lastRun = now;
      fn.apply(this, args);
    } else {
      pendingArgs = args;
      pendingThis = this;
      if (trailingTimer === null) {
        trailingTimer = setTimeout(() => {
          trailingTimer = null;
          lastRun = Date.now();
          const a = pendingArgs;
          const t = pendingThis;
          pendingArgs = null;
          pendingThis = null;
          if (a) fn.apply(t, a);
        }, remaining);
      }
    }
  } as CancellableFn<T>;

  throttled.cancel = () => {
    if (trailingTimer !== null) {
      clearTimeout(trailingTimer);
      trailingTimer = null;
    }
    pendingArgs = null;
    pendingThis = null;
  };
  return throttled;
}

export interface TimerRegistry {
  setTimeout(fn: () => void, delayMs: number): ReturnType<typeof setTimeout>;
  clearTimeout(id: ReturnType<typeof setTimeout> | null | undefined): void;
  setInterval(fn: () => void, intervalMs: number): ReturnType<typeof setInterval>;
  clearInterval(id: ReturnType<typeof setInterval> | null | undefined): void;
  clearAll(): void;
  readonly activeCount: number;
}

export function createTimerRegistry(): TimerRegistry {
  const timeouts = new Set<ReturnType<typeof setTimeout>>();
  const intervals = new Set<ReturnType<typeof setInterval>>();

  return {
    setTimeout(fn, delayMs) {
      const id = setTimeout(() => {
        timeouts.delete(id);
        fn();
      }, delayMs);
      timeouts.add(id);
      return id;
    },
    clearTimeout(id) {
      if (id != null) {
        clearTimeout(id);
        timeouts.delete(id);
      }
    },
    setInterval(fn, intervalMs) {
      const id = setInterval(fn, intervalMs);
      intervals.add(id);
      return id;
    },
    clearInterval(id) {
      if (id != null) {
        clearInterval(id);
        intervals.delete(id);
      }
    },
    clearAll() {
      for (const id of timeouts) clearTimeout(id);
      for (const id of intervals) clearInterval(id);
      timeouts.clear();
      intervals.clear();
    },
    get activeCount() {
      return timeouts.size + intervals.size;
    }
  };
}
