import './style.css';
import { lang, setLang, t } from './i18n';
import { settings, storeSettings } from './kit/save';
import { $, card } from './kit/hud';
import { slate } from './kit/slate';
import { scenes } from './scenes';
import { openSet } from './kit/curtain';

const want = new URLSearchParams(location.search).get('scene');
const active = scenes.find(scene => scene.id === want || scene.number === want);
void openSet(() => {
  if (want === 'grow') return import('./games/grow/scene');
  if (want === 'light') return import('./games/light/scene');
  return active ? active.open() : lot();
});

async function lot() {
  const rows = await slate(scenes);
  const save = settings();
  setLang(save.lang);
  document.body.classList.add('lot');
  const draw = () => {
    $('slate-title').textContent = t('title');
    $('slate-scene').textContent = t('lot');
    $('btn-lang').textContent = lang === 'en' ? '中文' : 'English';
    $('btn-sound').hidden = true;
    const el = card(`<h1>${t('lot.h')}</h1><div class="lot">${rows()}</div>`);
    el.querySelectorAll<HTMLButtonElement>('.slate-card').forEach(b => (b.onclick = () => { location.search = `?scene=${b.dataset.scene}`; }));
  };
  $('btn-lang').onclick = () => { setLang(lang === 'en' ? 'zh' : 'en'); save.lang = lang; storeSettings(save); draw(); };
  draw();
}
