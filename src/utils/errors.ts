/**
 * StreamShield — Typed Error Classes & Safe Execution Wrappers
 */
import type { ScopedLogger } from './logger';

export const ERROR_CODES = {
  PLAYER_NOT_FOUND: 'PLAYER_NOT_FOUND',
  ADAPTER_ERROR: 'ADAPTER_ERROR',
  STORAGE_ERROR: 'STORAGE_ERROR',
  MESSAGING_ERROR: 'MESSAGING_ERROR',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  INVALID_STATE_TRANSITION: 'INVALID_STATE_TRANSITION'
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class StreamShieldError extends Error {
  readonly code: ErrorCode;
  readonly cause?: unknown;

  constructor(code: ErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'StreamShieldError';
    this.code = code;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

export function safeExecute<T>(fn: () => T, fallback: T, logger?: ScopedLogger, label?: string): T {
  try {
    return fn();
  } catch (err) {
    logger?.warn(label || 'Operation failed', err);
    return fallback;
  }
}
