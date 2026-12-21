import { t } from '../i18n';

/** Only a short label is needed on the lot. Never load a scene's 3D set there. */
export interface Scene {
  id: string;
  number: string;
  progress(): Promise<() => { done: number; total: number } | null>;
  open(): Promise<unknown>;
}

export async function slate(scenes: Scene[]) {
  // Mark the film just left, including numeric bookmarks. A fresh lot
  // carries no selection and never singles out the first film.
  const from = new URLSearchParams(location.search).get('from');
  const rows = await Promise.all(scenes.map(async scene => ({ ...scene, status: await scene.progress() })));
  return () => rows.map(({ id, number, status }) => {
    const save = status();
    const label = !save ? t('lot.try') : save.done === save.total ? t('lot.done')
      : t(id + '.continue', { n: save.done + 1, total: save.total });
    return `<button class="slate-card ${id}" data-scene="${id}"${from === id || from === number ? ' aria-current="location"' : ''}><i>${number}</i><b>${t(id + '.name')}</b><span>${label}</span></button>`;
  }).join('');
}
