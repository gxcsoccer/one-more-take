import './restart.css';
import { lang, setLang, t, terms } from '../i18n';
import { storeSettings, type Settings } from './save';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function setHTML(el: HTMLElement, html: string) {
  if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
}

export function card(html: string) {
  const m = $('modal');
  m.innerHTML = `<div class="sheet">${html}</div>`;
  m.hidden = false;
  return m.firstElementChild as HTMLElement;
}
export const closeCard = () => { $('modal').hidden = true; };

export function burst(big: string, sub: string) {
  const el = $('burst');
  el.hidden = true;
  void el.offsetWidth;
  $('burst-big').textContent = big;
  $('burst-sub').textContent = sub;
  el.hidden = false;
}
export const showScenes = () => {
  const scene = new URLSearchParams(location.search).get('scene');
  location.search = scene ? '?from=' + encodeURIComponent(scene) : '';
};

export function chrome(prefs: Settings, sceneKey: string, redraw: () => void) {
  const render = () => {
    $('slate-title').textContent = t('title');
    $('slate-scene').textContent = t(sceneKey);
    $('btn-lang').textContent = lang === 'en' ? '中文' : 'English';
    $('btn-sound').setAttribute('aria-pressed', String(prefs.sound));
    $('btn-sound').textContent = `${t('sound')} ${prefs.sound ? '🔊' : '🔇'}`;
  };
  $('btn-lang').onclick = () => { setLang(lang === 'en' ? 'zh' : 'en'); prefs.lang = lang; storeSettings(prefs); render(); redraw(); };
  $('btn-sound').onclick = () => {
    prefs.sound = !prefs.sound;
    storeSettings(prefs);
    render();
  };
  $('slate').onclick = showScenes;
  document.addEventListener('click', e => {
    const pop = $('pop'), el = (e.target as HTMLElement).closest<HTMLElement>('.term');
    if (!el) { if (!(e.target as HTMLElement).closest('#pop')) pop.hidden = true; return; }
    const term = terms[el.dataset.term!];
    pop.innerHTML = `<b>${term.en}</b> · ${term.zh}<button class="say">🔊</button><br>${lang === 'en' ? term.defEn : term.defZh}`;
    pop.hidden = false;
    const r = el.getBoundingClientRect();
    pop.style.left = `${clamp(r.left - 30, 12, window.innerWidth - 380)}px`;
    // Above the word when there is room, so the box never covers the button under the text.
    const ph = pop.offsetHeight || 120;
    pop.style.top = r.top > ph + 20 ? `${r.top - ph - 10}px` : `${r.bottom + 10}px`;
    pop.querySelector<HTMLElement>('.say')!.onclick = () => {
      if (!prefs.sound) return;
      try { const u = new SpeechSynthesisUtterance(term.en); u.lang = 'en-GB'; speechSynthesis.speak(u); } catch { /* no speech here */ }
    };
  });
  setLang(prefs.lang);
  render();
}

// Opening and pause use the same in-page confirmation. A cancelled
// restart leaves the previous card or the pause menu in place.
export function confirmRestart(accept: () => void) {
  if (document.querySelector('.restart-confirm')) return;
  const opener = document.activeElement;
  const panel = document.createElement('dialog');
  panel.className = 'restart-confirm';
  panel.setAttribute('aria-labelledby', 'restart-question');
  panel.innerHTML = `<button class="chip restart-lang"></button>
    <h2 id="restart-question"></h2><section><button id="restart-back" class="big ghost" autofocus></button>
    <button id="restart-accept" class="big"></button></section>`;
  document.body.append(panel);
  const language = panel.querySelector<HTMLButtonElement>('.restart-lang')!;
  const back = $('restart-back'), yes = $('restart-accept');
  // A modal makes the HUD inert. Keep its working switch in the same spot.
  const source = $('btn-lang');
  const place = () => {
    const { left, top, width, height } = source.getBoundingClientRect();
    Object.assign(language.style, {
      left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px',
    });
  };
  const label = () => {
    language.textContent = source.textContent;
    $('restart-question').textContent = t('restart.confirm');
    back.textContent = t('restart.back');
    yes.textContent = t('restart');
    place();
  };
  language.onclick = () => { source.click(); label(); };
  window.addEventListener('resize', place);
  const finish = () => { window.removeEventListener('resize', place); panel.close(); panel.remove(); };
  const cancel = () => {
    finish();
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    else document.getElementById('restart')?.focus();
  };
  back.onclick = cancel;
  yes.onclick = () => { finish(); accept(); };
  panel.oncancel = e => { e.preventDefault(); cancel(); };
  panel.onkeydown = e => e.stopPropagation();
  label();
  panel.showModal();
}

export function playHud(waves: readonly unknown[], total: number, pause: (on: boolean) => void, restart: () => void) {
  document.body.classList.add('shoot');
  const hud = $('hud');
  const make = (cls: string, parent: HTMLElement = hud) => { const d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; };
  const pips = make('shoot-pips'), count = make('shoot-count');
  const pauseBtn = document.createElement('button');
  pauseBtn.className = 'shoot-pause';
  hud.appendChild(pauseBtn);
  const menu = make('shoot-menu');
  menu.hidden = true;
  const button = (cls: string, click: () => void) => {
    const el = document.createElement('button');
    el.className = cls;
    el.onclick = click;
    menu.appendChild(el);
    return el;
  };
  const resumeBtn = button('shoot-resume', () => pause(false));
  const scenesBtn = button('shoot-scenes', showScenes);
  const restartBtn = button('shoot-restart', () => {
    confirmRestart(() => { pause(false); restart(); });
  });
  pauseBtn.textContent = 'Ⅱ';
  pauseBtn.onclick = () => pause(true);
  return {
    label() {
      pauseBtn.setAttribute('aria-label', t('pause'));
      resumeBtn.textContent = '▶  ' + t('resume');
      resumeBtn.setAttribute('aria-label', t('resume'));
      scenesBtn.textContent = t('scenes');
      restartBtn.textContent = t('restart');
    },
    paused(on: boolean) {
      menu.hidden = !on;
      document.body.classList.toggle('shoot-paused', on);
    },
    update(playing: boolean, paused: boolean, waveIx: number, done: number, caption: string) {
      document.body.classList.toggle('shoot-live', playing && !paused);
      pips.hidden = count.hidden = pauseBtn.hidden = !playing;
      if (playing) {
        setHTML(pips, waves.map((_, i) => `<i class="${i <= waveIx ? 'on' : ''}"></i>`).join(''));
        setHTML(count, `${done}/${total}`);
      }
      setHTML($('caption'), caption);
    },
  };
}
