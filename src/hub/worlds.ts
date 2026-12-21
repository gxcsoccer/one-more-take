import { worldBook } from '../kit/world';

// Only worlds with a playable route belong on the trail.
export const worlds = [
  { id: 'grow', zh: '植物', en: 'Grow', count: 6, version: 1 },
  { id: 'light', zh: '光', en: 'Light', count: 8, version: 2 },
] as const;
export type World = (typeof worlds)[number];

export function progress(world: World, store?: Pick<Storage, 'getItem' | 'setItem'>) {
  const book = worldBook(world.id, world.count, undefined, store, world.version);
  const stars = Array.from({ length: world.count }, (_, i) => book.get(i + 1)?.best ?? 0);
  return { stars, next: stars.findIndex((n) => n < 3) + 1 || 1 };
}
