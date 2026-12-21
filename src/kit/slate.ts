import { t } from '../i18n';

/** Only a short label is needed on the lot. Never load a scene's 3D set there. */
export interface Scene {
  id: string;
  number: string;
  progress(): Promise<() => { done: number; total: number } | null>;
  open(): Promise<unknown>;
}

export async function slate(scenes: Scene[]) {
  let last: string | null = null;
  try { last = sessionStorage.getItem('omt.lot.lastScene'); } catch { /* No previous scene. */ }
  const rows = await Promise.all(scenes.map(async scene => ({ ...scene, status: await scene.progress() })));
  return () => rows.map(({ id, number, status }) => {
    const save = status();
    const label = !save ? t('lot.try') : save.done === save.total ? t('lot.done')
      : t(id + '.continue', { n: save.done + 1, total: save.total });
    const current = last === id || last === number ? ' aria-current="true"' : '';
    return `<button class="slate-card ${id}" data-scene="${id}"${current}><i>${number}</i><b>${t(id + '.name')}</b><span>${label}</span></button>`;
  }).join('');
}
