import { settings, storeSettings } from '../kit/save';
import { manifest, sprites, type Sheet } from '../kit/sprites';
import { progress } from '../kit/world';
import { worlds, type World } from './worlds';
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
    'language',
    'sound-on',
    'sound-off',
    'challenge',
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
  const title = node('button', 'title-mark');
  title.append(art('title-mark', 'mark'));
  holdForParent(title);
  const controls = node('div', 'preferences');
  const globe = node('button', 'globe');
  globe.append(art('language'));
  const sound = node('button', 'sound');
  controls.append(globe, sound);
  sound.onclick = () => {
    const prefs = settings();
    storeSettings({ ...prefs, sound: !prefs.sound });
    render(false);
  };
  const languages = node('div', 'languages');
  toggle(false);
  function toggle(open: boolean) {
    globe.setAttribute('aria-expanded', String(open));
    languages.hidden = !open;
  }
  globe.onclick = () => toggle(Boolean(languages.hidden));
  for (const value of ['zh', 'en'] as const) {
    const choice = node('button', 'choice');
    choice.lang = value;
    choice.textContent = value === 'zh' ? '中文' : 'English';
    choice.onclick = () => {
      storeSettings({ ...settings(), lang: value });
      toggle(false);
      render(false);
      globe.focus();
    };
    languages.append(choice);
  }
  document.addEventListener('pointerdown', (e) => {
    if (!languages.contains(e.target as Node) && !globe.contains(e.target as Node)) toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !languages.hidden) {
      toggle(false);
      globe.focus();
    }
  });
  main.append(view, title, controls, languages, trail);
  const url = new URL(location.href);
  let last = url.searchParams.get('from');
  if (last) {
    url.searchParams.delete('from');
    history.replaceState(null, '', url);
  }
  function render(pulse = true) {
    const { lang, sound: enabled } = settings();
    sound.setAttribute('aria-label', lang === 'zh' ? '声音' : 'Sound');
    sound.setAttribute('aria-pressed', String(enabled));
    sound.replaceChildren(art(enabled ? 'sound-on' : 'sound-off'));
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    globe.setAttribute('aria-label', lang === 'zh' ? '题卡语言' : 'Card language');
    title.setAttribute(
      'aria-label',
      lang === 'zh' ? '按住三秒查看家长页' : 'Hold for three seconds for the parent page'
    );
    for (const choice of languages.querySelectorAll('button'))
      choice.setAttribute('aria-pressed', String(choice.lang === lang));
    const records = worlds.map((w) => progress(w));
    const fresh = records.every((p) => p.stars.every((n) => !n));
    const active = last ?? (fresh ? worlds[0].id : null);
    trail.replaceChildren();
    worlds.forEach((world, i) => {
      const { id, count } = world;
      const { stars, next, unlocked } = records[i];
      const group = node('section', 'world-stop');
      group.dataset.world = id;
      group.style.setProperty('--curve', String((i - (worlds.length - 1) / 2) ** 2));
      group.setAttribute('aria-label', world[lang]);
      const go = link(world, next, 'portal', world[lang]);
      go.addEventListener('click', () => (last = id));
      if (pulse && id === active) go.classList.add('pulse');
      go.append(
        art('arch-shade'),
        art('arch-halo'),
        art(id + '-land', 'land'),
        art(id + '-hero', 'hero'),
        art('arch'),
        art('arch-active')
      );
      const levels = node('div', 'levels');
      levels.style.setProperty('--columns', String(Math.ceil(count / 2)));
      levels.dataset.columns = String(Math.ceil(count / 2));
      stars.forEach((value, j) => {
        const n = j + 1;
        const description =
          lang === 'zh'
            ? world.zh + '第' + n + '关，' + value + '颗星'
            : world.en + ' level ' + n + ', ' + value + ' stars';
        const level = link(world, n, 'level', description);
        level.addEventListener('click', () => (last = id));
        level.dataset.level = String(n);
        if (n === next) level.setAttribute('aria-current', 'step');
        const dot = node('span', 'stone');
        dot.textContent = String(n);
        const awards = node('span', 'awards');
        for (let k = 0; k < value; k++) awards.append(art('earned'));
        level.append(awards, dot);
        levels.append(level);
      });
      const entrance = node('div', 'entrance');
      entrance.append(go);
      if (unlocked && id !== 'body') {
        const cards = link(world, count, 'cards', world[lang] + (lang === 'zh' ? '挑战题' : ' challenge'));
        cards.href += '&cards';
        cards.append(art('challenge'));
        cards.onclick = () => {
          last = id;
        };
        entrance.append(cards);
      }
      group.append(entrance, levels);
      trail.append(group);
    });
  }
  render();
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key.startsWith('omt.world.') || e.key.startsWith('omt.settings.')) render(false);
  });
  // A browser Back can restore this page, including its old star counts.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) render();
  });
}

function holdForParent(title: HTMLButtonElement) {
  let timer = 0,
    start: PointerEvent | undefined;
  function cancel() {
    window.clearTimeout(timer);
    timer = 0;
    start = undefined;
    title.classList.remove('holding');
  }
  function begin() {
    if (timer) return;
    title.classList.add('holding');
    timer = window.setTimeout(() => {
      cancel();
      location.assign('?parent');
    }, 3000);
  }
  title.oncontextmenu = (e) => e.preventDefault();
  title.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return cancel();
    start = e;
    title.setPointerCapture(e.pointerId);
    begin();
  };
  title.onpointermove = (e) => {
    if (start && Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) > 14) cancel();
  };
  title.onkeydown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      e.preventDefault();
      begin();
    }
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'keyup', 'blur'])
    title.addEventListener(type, cancel);
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', cancel);
}
