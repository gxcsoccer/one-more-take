import { settings } from '../kit/save';
import { manifest, sprites, type Sheet } from '../kit/sprites';
import { worlds, progress, type World } from './worlds';
import './home.css';

function node<K extends keyof HTMLElementTagNameMap>(tag: K, name: string) {
  const el = document.createElement(tag);
  el.className = name;
  return el;
}
function link(world: World, n: number, style: string, label: string) {
  const a = node('a', style);
  a.href = '?scene=' + world.id + '&level=' + n;
  a.setAttribute('aria-label', label);
  return a;
}

export async function home() {
  document.title = 'One More Take!';
  document.body.className = 'hub';
  const main = node('main', 'lakeside');
  document.body.replaceChildren(main);
  const base = new URL('assets/hub/kit.json', document.baseURI);
  const bank = sprites();
  const ids = [
    'twilight',
    'shoreline',
    'ripples',
    'reeds-left',
    'reeds-right',
    'title-mark',
    'arch-shade',
    'arch-halo',
    'arch',
    'arch-active',
    'earned',
    ...worlds.flatMap((w) => [w.id + '-land', w.id + '-hero']),
  ];
  try {
    const sheet = await manifest<Sheet>(base);
    await bank.load([{ base, sheet, ids }]);
  } catch {
    const retry = node('button', 'reload');
    retry.textContent = '↻';
    retry.setAttribute('aria-label', 'Retry');
    retry.onclick = () => location.reload();
    main.append(retry);
    return;
  }

  function art(id: string, style = id) {
    const img = bank.images[id].cloneNode() as HTMLImageElement;
    img.className = style;
    img.draggable = false;
    img.alt = '';
    return img;
  }
  const view = node('div', 'lake');
  view.append(...['twilight', 'shoreline', 'ripples', 'reeds-left', 'reeds-right'].map((id) => art(id)));
  const trail = node('div', 'trail');
  main.append(view, art('title-mark'), trail);
  const url = new URL(location.href);
  let last = url.searchParams.get('from');
  if (last) {
    url.searchParams.delete('from');
    history.replaceState(null, '', url);
  }
  function render() {
    const { lang } = settings();
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    const records = worlds.map((w) => progress(w));
    const fresh = records.every((p) => p.stars.every((n) => !n));
    const active = last ?? (fresh ? worlds[0].id : null);
    trail.replaceChildren();
    worlds.forEach((world, i) => {
      const { id, count } = world;
      const { stars, next } = records[i];
      const group = node('section', 'world-stop');
      group.dataset.world = id;
      group.setAttribute('aria-label', world[lang]);
      const go = link(world, next, 'portal', world[lang]);
      go.addEventListener('click', () => (last = id));
      if (id === active) go.classList.add('pulse');
      go.append(
        art('arch-shade'),
        art('arch-halo'),
        art(id + '-land', 'land'),
        art(id + '-hero', 'hero'),
        art('arch'),
        art('arch-active')
      );
      const levels = node('div', 'levels');
      levels.style.setProperty('--count', String(count));
      stars.forEach((value, j) => {
        const n = j + 1;
        const description =
          lang === 'zh'
            ? world.zh + '第' + n + '关，' + value + '颗星'
            : world.en + ' level ' + n + ', ' + value + ' stars';
        const level = link(world, n, 'level', description);
        level.addEventListener('click', () => (last = id));
        level.dataset.level = String(n);
        if (n === Math.ceil(count / 2)) level.classList.add('bend');
        if (n === next) level.setAttribute('aria-current', 'step');
        const dot = node('span', 'stone');
        dot.textContent = String(n);
        const awards = node('span', 'awards');
        for (let k = 0; k < value; k++) awards.append(art('earned'));
        level.append(awards, dot);
        levels.append(level);
      });
      group.append(go, levels);
      trail.append(group);
    });
  }
  render();
  // A browser Back can restore this page, including its old star counts.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) render();
  });
}
