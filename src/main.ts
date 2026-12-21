import './style.css';
import { lang, setLang, t } from './i18n';
import { settings, storeSettings } from './kit/save';
import { $, card } from './kit/hud';
import { slate } from './kit/slate';
import { scenes } from './scenes';

const want = new URLSearchParams(location.search).get('scene');
const active = scenes.find(scene => scene.id === want);
if (want === 'grow') void import('./games/grow/scene');
else if (want === 'heat' || want === 'matter') void import('./games/elements/scene');
else if (want === 'light' || (want && ['01', '02', '03', 'monster', 'blackout', 'wardrobe'].includes(want))) {
  if (want !== 'light') {
    const url = new URL(location.href);
    url.searchParams.set('scene', 'light');
    history.replaceState(history.state, '', url);
  }
  void import('./games/light/scene');
} else if (active) void active.open();
else if (new URLSearchParams(location.search).has('lot')) void lot();
else void import('./hub/home').then(({ home }) => home());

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
