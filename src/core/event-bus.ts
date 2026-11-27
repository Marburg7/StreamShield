/**
 * StreamShield — Typed Event Bus
 */

export class EventBus<Events extends Record<string, unknown>> {
  private readonly handlers = new Map<keyof Events, Set<(payload: never) => void>>();

  on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as (payload: never) => void);
    return () => this.off(event, handler);
  }

  once<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): () => void {
    const unsub = this.on(event, (payload) => {
      unsub();
      handler(payload);
    });
    return unsub;
  }

  off<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): void {
    const set = this.handlers.get(event);
    if (!set) return;
    set.delete(handler as (payload: never) => void);
    if (set.size === 0) {
      this.handlers.delete(event);
    }
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.handlers.get(event);
    if (!set || set.size === 0) return;
    const snapshot = Array.from(set);
    for (let i = 0; i < snapshot.length; i++) {
      try {
        (snapshot[i] as (p: Events[K]) => void)(payload);
      } catch {
        // Isolate subscriber failures
      }
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}
