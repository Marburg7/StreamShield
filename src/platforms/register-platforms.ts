/**
 * StreamShield — Platform Registration Entry Point
 * Registers all dedicated platform adapters at higher priority than generic fallback.
 */
import { PlatformRegistry } from '../core/platform-registry';
import { DisneyPlusAdapter } from './disney-plus/index';
import { GenericAdapter } from './generic/index';
import { HuluAdapter } from './hulu/index';
import { JioHotstarAdapter } from './jiohotstar/index';
import { NetflixAdapter } from './netflix/index';
import { PrimeVideoAdapter } from './prime-video/index';
import { SonyLivAdapter } from './sony-liv/index';
import { YouTubeAdapter } from './youtube/index';
import { Zee5Adapter } from './zee5/index';

export function registerAllPlatforms(registry: PlatformRegistry): PlatformRegistry {
  registry.register({
    id: 'youtube',
    name: 'YouTube',
    priority: 100,
    matches: (loc) => /(^|\.)youtube\.com$/.test(loc.hostname),
    create: () => new YouTubeAdapter()
  });

  registry.register({
    id: 'jiohotstar',
    name: 'JioHotstar',
    priority: 95,
    matches: (loc) => /(^|\.)(hotstar|jiohotstar|jiocinema)\.com$/.test(loc.hostname),
    create: () => new JioHotstarAdapter()
  });

  registry.register({
    id: 'primevideo',
    name: 'Amazon Prime Video',
    priority: 95,
    matches: (loc) => {
      if (/(^|\.)primevideo\.com$/.test(loc.hostname)) return true;
      if (/(^|\.)amazon\.(com|in|co\.uk|de|ca|co\.jp)$/.test(loc.hostname)) {
        return /^\/(?:-\/[^/]+\/)?(?:gp\/video|Amazon-Video)/i.test(loc.pathname);
      }
      return false;
    },
    create: () => new PrimeVideoAdapter()
  });

  registry.register({
    id: 'netflix',
    name: 'Netflix',
    priority: 95,
    matches: (loc) => /(^|\.)netflix\.com$/.test(loc.hostname),
    create: () => new NetflixAdapter()
  });

  registry.register({
    id: 'sonyliv',
    name: 'Sony LIV',
    priority: 90,
    matches: (loc) => /(^|\.)sonyliv\.com$/.test(loc.hostname),
    create: () => new SonyLivAdapter()
  });

  registry.register({
    id: 'zee5',
    name: 'ZEE5',
    priority: 90,
    matches: (loc) => /(^|\.)zee5\.com$/.test(loc.hostname),
    create: () => new Zee5Adapter()
  });

  registry.register({
    id: 'hulu',
    name: 'Hulu',
    priority: 90,
    matches: (loc) => /(^|\.)hulu\.com$/.test(loc.hostname),
    create: () => new HuluAdapter()
  });

  registry.register({
    id: 'disneyplus',
    name: 'Disney+',
    priority: 90,
    matches: (loc) => /(^|\.)disneyplus\.com$/.test(loc.hostname),
    create: () => new DisneyPlusAdapter()
  });

  registry.register({
    id: 'generic',
    name: 'Generic Video Player',
    priority: 1,
    matches: () => true,
    create: () => new GenericAdapter()
  });

  return registry;
}

export {
  YouTubeAdapter,
  JioHotstarAdapter,
  PrimeVideoAdapter,
  NetflixAdapter,
  SonyLivAdapter,
  Zee5Adapter,
  HuluAdapter,
  DisneyPlusAdapter,
  GenericAdapter
};
