/**
 * StreamShield — 14-State Deterministic Ad State Machine
 */
import { AD_ACTIVE_STATES, STATES } from '../shared/constants';
import type { EngineState } from '../shared/types';
import type { ScopedLogger } from '../utils/logger';
import type { EventBus } from './event-bus';

export interface StateChangeEvent {
  from: EngineState;
  to: EngineState;
  enteredAt: number;
  transitionCount: number;
  context: Record<string, unknown>;
}

export type EngineEventMap = {
  'state:change': StateChangeEvent;
  'engine:status': import('../shared/types').TabStatusSnapshot;
  'engine:ad-event': import('../shared/types').AdEventRecord;
};

export const ALLOWED_TRANSITIONS: Readonly<Record<EngineState, ReadonlySet<EngineState>>> = {
  [STATES.IDLE]: new Set<EngineState>([
    STATES.PLATFORM_DETECTED,
    STATES.PLAYER_INITIALIZING,
    STATES.PLAYER_READY,
    STATES.ERROR
  ]),
  [STATES.PLATFORM_DETECTED]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.PLAYER_READY,
    STATES.AD_DETECTED,
    STATES.ERROR
  ]),
  [STATES.PLAYER_INITIALIZING]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_READY,
    STATES.CONTENT_PLAYING,
    STATES.AD_DETECTED,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_SKIP_AVAILABLE,
    STATES.UNSUPPORTED,
    STATES.ERROR
  ]),
  [STATES.PLAYER_READY]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.CONTENT_PLAYING,
    STATES.AD_DETECTED,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_SKIP_AVAILABLE,
    STATES.UNSUPPORTED,
    STATES.ERROR
  ]),
  [STATES.CONTENT_PLAYING]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.PLAYER_READY,
    STATES.AD_DETECTED,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_SKIP_AVAILABLE,
    STATES.UNSUPPORTED,
    STATES.ERROR
  ]),
  [STATES.AD_DETECTED]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_SKIP_AVAILABLE,
    STATES.AD_HANDLING,
    STATES.AD_COMPLETED,
    STATES.UNSUPPORTED,
    STATES.ERROR
  ]),
  [STATES.AD_WAITING_FOR_SKIP]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.AD_SKIP_AVAILABLE,
    STATES.AD_HANDLING,
    STATES.AD_COMPLETED,
    STATES.UNSUPPORTED,
    STATES.ERROR
  ]),
  [STATES.AD_SKIP_AVAILABLE]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_HANDLING,
    STATES.AD_COMPLETED,
    STATES.ERROR
  ]),
  [STATES.AD_HANDLING]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_SKIP_AVAILABLE,
    STATES.AD_HANDLED,
    STATES.AD_COMPLETED,
    STATES.UNSUPPORTED,
    STATES.ERROR
  ]),
  [STATES.AD_HANDLED]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.AD_DETECTED,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_SKIP_AVAILABLE,
    STATES.AD_COMPLETED,
    STATES.CONTENT_RESUMED,
    STATES.ERROR
  ]),
  [STATES.AD_COMPLETED]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.AD_DETECTED,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_SKIP_AVAILABLE,
    STATES.CONTENT_RESUMED,
    STATES.CONTENT_PLAYING,
    STATES.ERROR
  ]),
  [STATES.CONTENT_RESUMED]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.PLAYER_READY,
    STATES.CONTENT_PLAYING,
    STATES.AD_DETECTED,
    STATES.AD_WAITING_FOR_SKIP,
    STATES.AD_SKIP_AVAILABLE,
    STATES.ERROR
  ]),
  [STATES.UNSUPPORTED]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLAYER_INITIALIZING,
    STATES.AD_SKIP_AVAILABLE,
    STATES.AD_HANDLING,
    STATES.AD_COMPLETED,
    STATES.CONTENT_RESUMED,
    STATES.CONTENT_PLAYING,
    STATES.ERROR
  ]),
  [STATES.ERROR]: new Set<EngineState>([
    STATES.IDLE,
    STATES.PLATFORM_DETECTED,
    STATES.PLAYER_INITIALIZING,
    STATES.PLAYER_READY,
    STATES.CONTENT_PLAYING
  ])
};

export class AdStateMachine {
  private state: EngineState = STATES.IDLE;
  private previousState: EngineState | null = null;
  private enteredAt = Date.now();
  private transitionCount = 0;
  private context: Record<string, unknown> = {};

  constructor(
    private readonly eventBus?: EventBus<EngineEventMap>,
    private readonly logger?: ScopedLogger
  ) {}

  getState(): EngineState {
    return this.state;
  }

  getPreviousState(): EngineState | null {
    return this.previousState;
  }

  getEnteredAt(): number {
    return this.enteredAt;
  }

  getContext(): Record<string, unknown> {
    return { ...this.context };
  }

  getTransitionCount(): number {
    return this.transitionCount;
  }

  isAdActive(): boolean {
    return AD_ACTIVE_STATES.has(this.state);
  }

  canTransition(nextState: EngineState): boolean {
    if (nextState === this.state) return false;
    return ALLOWED_TRANSITIONS[this.state]?.has(nextState) ?? false;
  }

  transition(nextState: EngineState, nextContext?: Record<string, unknown>): boolean {
    if (nextState === this.state) {
      if (nextContext) {
        this.context = { ...this.context, ...nextContext };
      }
      return false;
    }

    if (!this.canTransition(nextState)) {
      this.logger?.debug(`Blocked invalid transition: ${this.state} -> ${nextState}`);
      return false;
    }

    const from = this.state;
    this.previousState = from;
    this.state = nextState;
    this.enteredAt = Date.now();
    this.transitionCount += 1;
    this.context = nextContext ? { ...nextContext } : {};

    this.logger?.debug(`State transition: ${from} -> ${nextState}`);

    this.eventBus?.emit('state:change', {
      from,
      to: nextState,
      enteredAt: this.enteredAt,
      transitionCount: this.transitionCount,
      context: { ...this.context }
    });

    return true;
  }

  reset(reason?: string): boolean {
    if (this.state === STATES.IDLE) return false;
    const from = this.state;
    this.previousState = from;
    this.state = STATES.IDLE;
    this.enteredAt = Date.now();
    this.transitionCount += 1;
    this.context = reason ? { reason } : {};
    this.eventBus?.emit('state:change', {
      from,
      to: STATES.IDLE,
      enteredAt: this.enteredAt,
      transitionCount: this.transitionCount,
      context: { ...this.context }
    });
    return true;
  }
}
