/**
 * StreamShield — Privacy-Safe Structured Logger & Diagnostic Ring Buffer
 * Never logs video titles, full URLs, or personal identifiers.
 */
import type { DebugLogEntry } from '../shared/types';

const PREFIX = '[StreamShield]';
const MAX_RING_ENTRIES = 80;
const ringBuffer: DebugLogEntry[] = [];
let debugEnabled = false;

export function setDebugEnabled(enabled: boolean): void {
  debugEnabled = Boolean(enabled);
}

export function isDebugEnabled(): boolean {
  return debugEnabled;
}

export function getDebugLogs(): DebugLogEntry[] {
  return ringBuffer.map((item) => ({ ...item }));
}

export function clearDebugLogs(): void {
  ringBuffer.length = 0;
}

function recordEntry(level: DebugLogEntry['level'], scope: string, message: string): void {
  if (ringBuffer.length >= MAX_RING_ENTRIES) {
    ringBuffer.shift();
  }
  ringBuffer.push({
    ts: Date.now(),
    level,
    scope,
    message: message.slice(0, 260)
  });
}

function formatArgs(args: unknown[]): string {
  return args
    .map((arg) => {
      if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
      if (typeof arg === 'string') return arg;
      try {
        return JSON.stringify(arg);
      } catch {
        return String(arg);
      }
    })
    .join(' ');
}

export interface ScopedLogger {
  debug(...args: unknown[]): void;
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
}

export function createLogger(scope: string): ScopedLogger {
  const tag = `${PREFIX}[${scope}]`;
  return {
    debug(...args: unknown[]) {
      if (!debugEnabled) return;
      const msg = formatArgs(args);
      recordEntry('debug', scope, msg);
      if (typeof console !== 'undefined' && console.debug) {
        console.debug(tag, msg);
      }
    },
    info(...args: unknown[]) {
      if (!debugEnabled) return;
      const msg = formatArgs(args);
      recordEntry('info', scope, msg);
      if (typeof console !== 'undefined' && console.info) {
        console.info(tag, msg);
      }
    },
    warn(...args: unknown[]) {
      const msg = formatArgs(args);
      recordEntry('warn', scope, msg);
      if (debugEnabled && typeof console !== 'undefined' && console.warn) {
        console.warn(tag, msg);
      }
    },
    error(...args: unknown[]) {
      const msg = formatArgs(args);
      recordEntry('error', scope, msg);
      if (typeof console !== 'undefined' && console.error) {
        console.error(tag, msg);
      }
    }
  };
}
