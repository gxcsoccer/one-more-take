import { progress } from '../kit/world';
import { worlds, type World } from './worlds';

const old: Record<World['id'], string[]> = {
  light: ['01', '02', '03', 'monster', 'blackout', 'wardrobe'],
  heat: ['04', '05', '06', 'bath', 'ice'],
  matter: ['07', '08', 'mail'],
  grow: ['09', 'plant'],
  body: ['10', '11', 'stunt'],
};

export function route(url: URL) {
  if (url.searchParams.has('parent')) return 'parent';
  const scene = url.searchParams.get('scene');
  const world = worlds.find((w) => scene === w.id || old[w.id].includes(scene ?? ''));
  if (!world) return 'hub';
  if (scene !== world.id) url.searchParams.set('scene', world.id);
  // Diagrams can rely on the finale's sprites, even when a saved
  // shortcut omits the level or carries an older one.
  if (url.searchParams.has('cards') && progress(world).unlocked) url.searchParams.set('level', String(world.count));
  return world.id;
}
