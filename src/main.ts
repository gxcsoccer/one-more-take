import './style.css';
import { lang, setLang, t } from './i18n';
import { settings, storeSettings } from './kit/save';
import { $, card } from './kit/hud';
import { book, total } from './scenes/01/progress';

// A scene's durable key stays independent of its number on the slate.
const want = new URLSearchParams(location.search).get('scene');
if (want === 'monster') void import('./scenes/01/scene');
else lot();

function lot() {
  const save = settings();
  setLang(save.lang);
  document.body.classList.add('lot');
  const draw = () => {
    $('slate-title').textContent = t('title');
    $('slate-scene').textContent = t('lot');
    $('btn-lang').textContent = lang === 'en' ? '中文' : 'English';
    $('btn-sound').hidden = true;
    const progress = book.checkpoint;
    const state = !progress ? t('monster.state') : progress.stats.scared === total ? t('lot.done')
      : t('monster.continue', { n: progress.stats.scared + 1, total });
    const rows = `<button class="slate-card monster" data-scene="monster"><i>01</i><b>${t('monster.name')}</b><span>${state}</span></button>`;
    const el = card(`<h1>${t('lot.h')}</h1><div class="lot">${rows}</div>`);
    el.querySelectorAll<HTMLButtonElement>('.slate-card').forEach(b => (b.onclick = () => { location.search = `?scene=${b.dataset.scene}`; }));
  };
  $('btn-lang').onclick = () => { setLang(lang === 'en' ? 'zh' : 'en'); save.lang = lang; storeSettings(save); draw(); };
  draw();
}
