import { t } from '../../i18n';
import { $, setHTML, showScenes } from '../../kit/hud';
import { opening } from '../../kit/cards';
import { gold } from './cards';
import { id, total, type Save } from './progress';
import { pose, type Script } from './performance';
import { levels } from './model';

export type Phase = 'title' | 'demo' | 'edit' | 'roll' | 'result' | 'album' | 'wrap' | 'quiz';
export const words = (key: string) => t('stunt.' + key);

export function mount() {
  document.body.classList.add('stunt');
  $('stage').innerHTML = `
  <div id="backdrop" aria-hidden="true"><i></i><i></i></div>
  <main id="board">
    <div class="shadow"></div>
    <canvas id="toy"></canvas>
    <div id="story"></div>
    <div class="legend" id="oxygen"><i></i><span></span></div>
    <div class="legend" id="blood"><i></i><span></span></div>
    <div class="legend" id="food"><i></i><span></span></div>
  </main>`;
  $('hud').insertAdjacentHTML('beforeend', `
    <button id="stunt-exit" class="chip"></button>
    <button id="show"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 4v32l28-16Z"/></svg><span></span></button>
    <div id="progress">
      <b></b>
      <div class="stunt-strip"></div>
      <span></span>
    </div>
    <div id="rewind" hidden><svg viewBox="0 0 60 36"><path d="M30 2v32L4 18ZM56 2v32L30 18Z"/></svg></div>
    <div id="footer">
      <div id="goal" aria-live="polite"></div>
      <button id="replay" hidden>
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <path fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" d="M3 22Q22-6 41 22 22 50 3 22Z"/>
          <circle cx="22" cy="22" r="10"/><path d="M19 16v12l9-6Z" fill="#113245"/>
        </svg>
        <span></span>
      </button>
      <button id="action">
        <svg class="slate" viewBox="0 0 60 56" aria-hidden="true">
          <rect x="3" y="19" width="54" height="34" rx="5" fill="#163644"/>
          <g class="top"><rect x="2" y="9" width="55" height="10" rx="2" fill="#163644"/>
          <path d="M11 9h9l-6 10H5ZM28 9h9l-6 10h-9ZM45 9h9l-6 10h-9Z" fill="#fff9e1"/></g>
          <path d="M13 19h9l5 8h-9ZM30 19h9l5 8h-9ZM47 19h9l1 8h-5Z" fill="#fff9e1"/>
          <path d="M25 31v17l14-8Z" fill="#ffd134"/>
        </svg>
        <svg class="again" viewBox="0 0 56 56" aria-hidden="true">
          <path d="M12 19a20 20 0 1 1-3 15M12 5v15h15" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <svg class="arrow" viewBox="0 0 56 56" aria-hidden="true">
          <path d="M7 28h40M28 10l19 18-19 18" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span></span>
      </button>
    </div>`);
  $('stunt-exit').onclick = showScenes;
  return {
    canvas: $<HTMLCanvasElement>('toy'), action: $<HTMLButtonElement>('action'),
    show: $<HTMLButtonElement>('show'), replay: $<HTMLButtonElement>('replay'),
  };
}

export function poster(saved: Save | null, start: (saved?: Save) => void, sample: HTMLElement) {
  const over = saved && ['album', 'wrap'].includes(saved.phase);
  const at = !saved ? 0 : over ? total : saved.level - 1;
  opening(id, saved, at, total, start, words('touch'));
  const sheet = $('modal').querySelector('.sheet')!;
  sheet.id = 'poster';
  const tag = document.createElement('div');
  tag.className = 'marquee';
  tag.textContent = words('brand');
  sheet.prepend(tag);
  const controls = sheet.querySelector('p.controls')!;
  controls.prepend(sample);
  if (!saved) $('go').textContent = words('start');
  if (!navigator.maxTouchPoints) {
    const hint = document.createElement('small');
    hint.textContent = words('controls');
    sheet.append(hint);
  }
}

export function prompt(s: Save, phase: Phase, run: Script, changed: boolean) {
  if (phase === 'edit') return 'stunt.' + (changed ? 'try' : s.level);
  if (phase === 'result') return 'stunt.' + (run.miss?.reason ?? 'win' + s.level);
  return '';
}

export function label(s: Save, phase: Phase, run: Script, skipping: boolean, ui: ReturnType<typeof mount>) {
  const { action, replay, show } = ui;
  const demo = phase === 'demo', rolling = phase === 'roll', result = phase === 'result';
  const won = result && !run.miss, last = s.level === total || s.wins.length === total;
  document.documentElement.dataset.double = phase;
  $('stunt-exit').textContent = '‹  ' + t('scenes');
  document.title = words('name') + ' · One More Take!';
  show.hidden = s.level !== 1 || (phase !== 'edit' && !demo);
  show.querySelector('span')!.textContent = words(demo ? 'skip' : 'reel');
  for (const key of ['oxygen', 'blood', 'food']) {
    $(key).hidden = s.level < 4 || phase === 'quiz';
    $(key).querySelector('span')!.textContent = words(key);
  }
  const progress = $('progress');
  progress.querySelector('b')!.textContent = t('stunt.film', { n: s.level });
  const fresh = !s.misses;
  const clean = won && fresh;
  progress.querySelector('span')!.textContent = words(clean ? 'clean' : fresh ? 'frame' : 'spent');
  progress.classList.toggle('stamped', clean);
  setHTML(progress.querySelector('.stunt-strip')!, levels.map(n => {
    const kept = n <= s.wins.length, exposed = n === s.level && rolling;
    const status = exposed ? 'rolling' : kept ? 'kept' : n === s.level ? 'current' : '';
    return '<i class="' + status + '">' + (kept ? s.stamped[n - 1] ? gold() : '✓' : '') + '</i>';
  }).join(''));
  const hit = result && run.miss && pose(run, run.duration).hit;
  const goal = demo ? 'demo' : !result ? 'goal' + s.level : won ?
    last ? 'complete' : 'caught' : hit ? 'splat' : 'miss';
  $('goal').textContent = words(goal);
  const command = rolling ? skipping ? 'shorten' : 'rolling' :
    !result ? 'action' : !won ? 'retry' : last ? 'album' : 'next';
  action.querySelector('span')!.textContent = words(command);
  action.dataset.icon = !result ? 'slate' : won ? 'arrow' : 'again';
  action.disabled = demo || (rolling && !skipping);
  action.classList.toggle('busy', rolling);
  replay.hidden = !result;
  replay.querySelector('span')!.textContent = words('replay');
}
