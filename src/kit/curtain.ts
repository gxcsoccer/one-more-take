import { setLang, t } from '../i18n';
import { $, card, showScenes } from './hud';
import { settings } from './save';

// A scene import includes the first set build. Optional dressing with
// procedural stand-ins can still finish independently.
export async function openSet(load: () => Promise<unknown>) {
  try {
    await load();
  } catch (error) {
    console.error(error);
    setLang(settings().lang);
    // Some sets replace the entire shell before the first asset arrives.
    const modal = document.createElement('div');
    modal.id = 'modal';
    modal.className = 'load-error';
    modal.setAttribute('role', 'alertdialog');
    modal.setAttribute('aria-labelledby', 'load-title');
    document.body.className = '';
    document.body.removeAttribute('aria-busy');
    document.body.replaceChildren(modal);
    card(`<h1 id="load-title">${t('load.error')}</h1>
      <button id="load-retry" class="big">${t('load.retry')}</button>
      <button id="load-scenes" class="big ghost">${t('scenes')}</button>`);
    // Start a fresh module graph. Keep the full deep link and the book.
    $('load-retry').onclick = () => location.reload();
    $('load-scenes').onclick = showScenes;
    $('load-retry').focus();
  } finally {
    document.documentElement.classList.remove('curtain');
  }
}
