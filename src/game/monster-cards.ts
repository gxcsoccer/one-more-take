import { stars } from '../kit/stars';
import { rich, t } from '../i18n';
import { $, card, closeCard, setHTML } from '../ui';
import { monster } from './monster';
import { blindCount, book, total, type Checkpoint, type Stats } from './monster-progress';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function opening(saved: Checkpoint | null, start: (saved?: Checkpoint) => void) {
  const label = !saved ? t('go') : saved.stats.scared === total ? t('monster.review.last')
    : t('monster.continue', { n: saved.stats.scared + 1, total });
  const el = card(`<h1>${t('monster.name')}</h1><p>${rich('monster.p')}</p>
    <p class="monster-controls">${t('monster.controls')}</p><button class="big" id="go">${label}</button>
    ${saved ? `<button class="big ghost" id="restart">${t('restart')}</button>` : ''}`);
  el.querySelector<HTMLElement>('#go')!.onclick = () => { closeCard(); start(saved ?? undefined); };
  if (saved) el.querySelector<HTMLElement>('#restart')!.onclick = () => { closeCard(); start(); };
}

/** Only show numbers from the device log. Never use a saved string as markup. */
function notebook(run: number) {
  const entries = book.forRun(run);
  const waves = monster.waves.map(w => {
    const data = entries.find(e => e.kind === 'got-shot' && e.shot === `monster-${w.id}`)?.data;
    if (typeof data?.seconds !== 'number' || typeof data.woke !== 'number') return '';
    return `<tr><td>${t(`monster.${w.id}`)}</td><td>${clock(data.seconds)}</td><td>${data.woke}</td></tr>`;
  }).join('');
  const takes = entries.map(e => {
    const d = e.data;
    if (e.kind !== 'take' || !d?.blind) return '';
    const [target, attempt, distance, x, lo, hi, eye, coverage] = [d.target, d.attempt, d.lampToDuck, d.duckX,
      d.bandMin, d.bandMax, d.actualEyeHeight, d.coverage].map(Number);
    if (![target, attempt, distance, x, lo, hi, eye, coverage].every(Number.isFinite)) return '';
    const heightMiss = d.reason === 'height' || d.reason === 'window+height';
    const sideMiss = d.reason === 'window' || d.reason === 'window+height';
    return `<tr><td><b class="${d.hit ? 'hit' : 'miss'}">${d.hit ? '✓' : '×'}</b>
      ${t('monster.review.take', { n: target - 1, a: attempt })}</td><td>${distance.toFixed(1)}</td>
      <td>${Math.abs(x) < .05 ? '0' : (x < 0 ? '← ' : '→ ') + Math.abs(x).toFixed(1)}</td>
      <td>${lo}–${hi}</td><td class="${heightMiss ? 'miss' : 'hit'}">${eye.toFixed(1)}${heightMiss ? (eye < lo ? ' ↓' : ' ↑') : ''}</td>
      <td class="${sideMiss ? 'miss' : 'hit'}">${Math.round(coverage * 100)}%</td></tr>`;
  }).join('');
  if (!waves && !takes) return '';
  const headings = (keys: string[]) => `<tr>${keys.map(k => `<th>${t('monster.review.' + k)}</th>`).join('')}</tr>`;
  return `<details id="notebook"><summary>${t('monster.review')}</summary>
    <table>${headings(['wave', 'time', 'woke'])}${waves}</table>
    <table><caption>${t('monster.review.compare')}</caption>
    ${headings(['tries', 'lamp', 'duck', 'aim', 'eye', 'glass'])}${takes}</table></details>`;
}

export function wrapCard(run: number, stats: Stats, again: () => void, press: () => void) {
  const score = stars(monster.stars, stats.woke, stats.first);
  const tip = score === 1 ? t('monster.wrap.quiet', { n: monster.stars.slips })
    : score === 2 ? t('monster.wrap.aim', { n: monster.stars.first, total: blindCount }) : '';
  const el = card(`<h1>${t('wrap.h')} ${'★'.repeat(score)}${'☆'.repeat(3 - score)}</h1>
    <p>${rich('monster.wrap.p')}</p><div class="monster-score">
    <span><b>${stats.scared}</b>${t('monster.wrap.scared')}</span>
    <span><b>${stats.woke}</b>${t('monster.wrap.woke')}</span>
    <span><b>${blindCount} / ${stats.shots}</b>${t('monster.wrap.blind')}</span>
    <span><b>${stats.first} / ${blindCount}</b>${t('monster.wrap.first')}</span>
    <span><b>${clock(stats.time)}</b>${t('monster.wrap.time')}</span>
    ${stats.asked ? `<span><b>${stats.right} / ${stats.asked}</b>${t('monster.wrap.press')}</span>` : ''}
    </div>${tip ? `<p class="next-star">${tip}</p>` : ''}${notebook(run)}
    ${stats.asked < 3 ? `<button class="big" id="press">${t('monster.wrap.ask')}</button>` : ''}
    <button class="big ghost" id="again">${t('monster.again')}</button>`);
  el.querySelector<HTMLElement>('#again')!.onclick = () => { closeCard(); again(); };
  const details = el.querySelector<HTMLDetailsElement>('#notebook');
  if (details) details.ontoggle = () => { if (details.open) details.scrollIntoView({ block: 'start' }); };
  const button = el.querySelector<HTMLElement>('#press');
  if (button) button.onclick = press;
}

export function playHud(pause: (on: boolean) => void) {
  document.body.classList.add('monster');
  const hud = $('hud');
  const make = (cls: string, parent: HTMLElement = hud) => { const d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; };
  const pips = make('monster-pips'), count = make('monster-count');
  const pauseBtn = document.createElement('button');
  pauseBtn.className = 'monster-pause';
  hud.appendChild(pauseBtn);
  const resumeBtn = document.createElement('button');
  resumeBtn.className = 'monster-resume';
  resumeBtn.textContent = '▶';
  resumeBtn.hidden = true;
  hud.appendChild(resumeBtn);
  pauseBtn.textContent = 'Ⅱ';
  pauseBtn.onclick = () => pause(true);
  resumeBtn.onclick = () => pause(false);
  return {
    label() {
      pauseBtn.setAttribute('aria-label', t('monster.pause'));
      resumeBtn.setAttribute('aria-label', t('monster.resume'));
    },
    paused(on: boolean) {
      resumeBtn.hidden = !on;
      document.body.classList.toggle('monster-paused', on);
    },
    update(playing: boolean, paused: boolean, waveIx: number, scared: number, caption: string) {
      document.body.classList.toggle('monster-live', playing && !paused);
      pips.hidden = count.hidden = pauseBtn.hidden = !playing;
      if (playing) {
        setHTML(pips, monster.waves.map((_, i) => `<i class="${i <= waveIx ? 'on' : ''}"></i>`).join(''));
        setHTML(count, `${scared}/${total}`);
      }
      setHTML($('caption'), caption);
    },
  };
}
