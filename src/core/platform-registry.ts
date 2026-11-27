/**
 * StreamShield — Platform Adapter Registry
 */
import type { PlatformId, StreamingPlatformAdapter } from '../shared/types';

export interface LocationInfo {
  hostname: string;
  pathname: string;
  href: string;
}

export interface PlatformAdapterRegistration {
  readonly id: PlatformId;
  readonly name: string;
  readonly priority: number;
  matches(loc: LocationInfo): boolean;
  create(): StreamingPlatformAdapter;
}

export function normalizeLocation(loc?: Location | LocationInfo | string | null): LocationInfo {
  if (loc && typeof loc === 'object' && 'hostname' in loc) {
    return {
      hostname: String(loc.hostname || '').toLowerCase(),
      pathname: String(loc.pathname || '/'),
      href: String(loc.href || '')
    };
  }
  if (typeof loc === 'string') {
    try {
      const parsed = new URL(loc);
      return {
        hostname: parsed.hostname.toLowerCase(),
        pathname: parsed.pathname || '/',
        href: parsed.href
      };
    } catch {
      return { hostname: '', pathname: '/', href: '' };
    }
  }
  if (typeof window !== 'undefined' && window.location) {
    return {
      hostname: (window.location.hostname || '').toLowerCase(),
      pathname: window.location.pathname || '/',
      href: window.location.href || ''
    };
  }
  return { hostname: '', pathname: '/', href: '' };
}

export class PlatformRegistry {
  private readonly entries: PlatformAdapterRegistration[] = [];

  register(registration: PlatformAdapterRegistration): void {
    const idx = this.entries.findIndex((e) => e.id === registration.id);
    if (idx >= 0) {
      this.entries[idx] = registration;
    } else {
      this.entries.push(registration);
    }
    this.entries.sort((a, b) => b.priority - a.priority);
  }

  resolve(loc?: Location | LocationInfo | string | null): PlatformAdapterRegistration | null {
    const normalized = normalizeLocation(loc);
    for (let i = 0; i < this.entries.length; i++) {
      try {
        if (this.entries[i].matches(normalized)) {
          return this.entries[i];
        }
      } catch {
        // Isolate matcher error
      }
    }
    return null;
  }

  createForLocation(loc?: Location | LocationInfo | string | null): StreamingPlatformAdapter | null {
    const match = this.resolve(loc);
    return match ? match.create() : null;
  }

  list(): Array<{ id: PlatformId; name: string; priority: number }> {
    return this.entries.map((e) => ({ id: e.id, name: e.name, priority: e.priority }));
  }
}

export const defaultPlatformRegistry = new PlatformRegistry();
