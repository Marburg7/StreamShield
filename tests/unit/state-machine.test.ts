import { describe, expect, it } from 'vitest';
import { AdStateMachine } from '../../src/core/ad-state-machine';
import { EventBus } from '../../src/core/event-bus';
import { STATES } from '../../src/shared/constants';
import type { EngineEventMap } from '../../src/core/ad-state-machine';

describe('AdStateMachine', () => {
  it('enforces deterministic transitions across all 14 states and blocks invalid jumps', () => {
    const bus = new EventBus<EngineEventMap>();
    const log: string[] = [];
    bus.on('state:change', (e) => log.push(`${e.from}->${e.to}`));

    const fsm = new AdStateMachine(bus);
    expect(fsm.getState()).toBe(STATES.IDLE);

    // Invalid jump blocked
    expect(fsm.transition(STATES.AD_HANDLED)).toBe(false);
    expect(fsm.getState()).toBe(STATES.IDLE);

    expect(fsm.transition(STATES.PLATFORM_DETECTED)).toBe(true);
    expect(fsm.transition(STATES.PLAYER_INITIALIZING)).toBe(true);
    expect(fsm.transition(STATES.PLAYER_READY)).toBe(true);
    expect(fsm.transition(STATES.CONTENT_PLAYING)).toBe(true);
    expect(fsm.isAdActive()).toBe(false);

    expect(fsm.transition(STATES.AD_DETECTED)).toBe(true);
    expect(fsm.isAdActive()).toBe(true);
    expect(fsm.transition(STATES.AD_WAITING_FOR_SKIP)).toBe(true);
    expect(fsm.transition(STATES.AD_SKIP_AVAILABLE)).toBe(true);
    expect(fsm.transition(STATES.AD_HANDLING)).toBe(true);
    // Duplicate same-state transition returns false
    expect(fsm.transition(STATES.AD_HANDLING)).toBe(false);

    expect(fsm.transition(STATES.AD_HANDLED)).toBe(true);
    expect(fsm.transition(STATES.AD_COMPLETED)).toBe(true);
    expect(fsm.transition(STATES.CONTENT_RESUMED)).toBe(true);
    expect(fsm.transition(STATES.CONTENT_PLAYING)).toBe(true);
    expect(fsm.isAdActive()).toBe(false);

    expect(log).toEqual([
      'IDLE->PLATFORM_DETECTED',
      'PLATFORM_DETECTED->PLAYER_INITIALIZING',
      'PLAYER_INITIALIZING->PLAYER_READY',
      'PLAYER_READY->CONTENT_PLAYING',
      'CONTENT_PLAYING->AD_DETECTED',
      'AD_DETECTED->AD_WAITING_FOR_SKIP',
      'AD_WAITING_FOR_SKIP->AD_SKIP_AVAILABLE',
      'AD_SKIP_AVAILABLE->AD_HANDLING',
      'AD_HANDLING->AD_HANDLED',
      'AD_HANDLED->AD_COMPLETED',
      'AD_COMPLETED->CONTENT_RESUMED',
      'CONTENT_RESUMED->CONTENT_PLAYING'
    ]);
  });

  it('supports UNSUPPORTED and ERROR recovery transitions', () => {
    const fsm = new AdStateMachine();
    fsm.transition(STATES.PLATFORM_DETECTED);
    fsm.transition(STATES.PLAYER_READY);
    fsm.transition(STATES.AD_DETECTED);
    expect(fsm.transition(STATES.UNSUPPORTED)).toBe(true);
    expect(fsm.transition(STATES.AD_COMPLETED)).toBe(true);
    expect(fsm.transition(STATES.CONTENT_RESUMED)).toBe(true);
    expect(fsm.transition(STATES.ERROR)).toBe(true);
    expect(fsm.transition(STATES.PLAYER_READY)).toBe(true);
    expect(fsm.reset('test')).toBe(true);
    expect(fsm.getState()).toBe(STATES.IDLE);
  });
});
