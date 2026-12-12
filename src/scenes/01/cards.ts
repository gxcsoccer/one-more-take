import type { Album } from '../../kit/album';
import { stars } from '../../kit/stars';
import { lang, rich, t } from '../../i18n';
import { card, closeCard, showScenes } from '../../kit/hud';
import { QUESTIONS, rounds } from './questions';
import { monster } from './rules';
import { blindCount, book, total, type Checkpoint, type Stats } from './progress';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function opening(saved: Checkpoint | null, start: (saved?: Checkpoint) => void) {
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches;
  const label = !saved ? t('go') : saved.stats.scared === total ? t('monster.review.last')
    : t('monster.continue', { n: saved.stats.scared + 1, total });
  const el = card(`<h1>${t('monster.name')}</h1><p>${rich('monster.p')}</p>
    ${touch ? '' : `<p class="controls">${t('monster.controls')}</p>`}<button class="big" id="go">${label}</button>
    ${saved ? `<button class="big ghost" id="restart">${t('restart')}</button>` : ''}`);
  el.querySelector<HTMLElement>('#go')!.onclick = () => { closeCard(); start(saved ?? undefined); };
  if (saved) el.querySelector<HTMLElement>('#restart')!.onclick = () => { closeCard(); start(); };
}

/** Only show numbers from the device log. Never use a saved string as markup. */
function firstAnswers(run: number) {
  const entries = book.forRun(run).filter(e => e.kind === 'quiz');
  return rounds.map(round => {
    const pool = QUESTIONS.filter(q => q.round === round);
    const first = entries.find(e => typeof e.data?.right === 'boolean' && pool.some(q => q.id === e.data?.question));
    const question = pool.find(q => q.id === first?.data?.question);
    return { caption: question?.caption[lang] ?? '', marks: first?.data?.right === true ? 2 : 0 };
  });
}

function notebook(run: number, answers: ReturnType<typeof firstAnswers>) {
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
  const asked = answers.filter(a => a.caption);
  if (!waves && !takes && !asked.length) return '';
  const headings = (keys: string[]) => `<tr>${keys.map(k => `<th>${t('monster.review.' + k)}</th>`).join('')}</tr>`;
  return `<details id="notebook"><summary>${t('monster.review')}</summary>
    ${asked.length ? `<p class="marks">${t('press.marks')} <b>${asked.reduce((sum, a) => sum + a.marks, 0)} / ${asked.length * 2}</b></p>
      <ol class="answers">${asked.map(a => `<li>${a.caption}<b>${a.marks} / 2</b></li>`).join('')}</ol>` : ''}
    <table>${headings(['wave', 'time', 'woke'])}${waves}</table>
    <table><caption>${t('monster.review.compare')}</caption>
    ${headings(['tries', 'lamp', 'duck', 'aim', 'eye', 'glass'])}${takes}</table></details>`;
}

export function wrapCard(run: number, stats: Stats, album: Album, again: () => void, press: () => void, expanded = false) {
  const reading = !!document.querySelector('#modal:not([hidden]) .newspaper.reading');
  const answers = firstAnswers(run);
  const score = stars(monster.stars, stats.woke, stats.first);
  const tip = score === 1 ? t('monster.wrap.quiet', { n: monster.stars.slips })
    : score === 2 ? t('monster.wrap.aim', { n: monster.stars.first, total: blindCount }) : '';
  const el = card(`<div class="wrap-lead"><div><h1>${t('wrap.h')} ${'★'.repeat(score)}${'☆'.repeat(3 - score)}</h1>
    <p>${rich('monster.wrap.p')}</p><div class="take-score">
    <span><b>${stats.scared}</b>${t('monster.wrap.scared')}</span>
    <span><b>${stats.woke}</b>${t('monster.wrap.woke')}</span>
    <span><b>${blindCount} / ${stats.shots}</b>${t('monster.wrap.blind')}</span>
    <span><b>${stats.first} / ${blindCount}</b>${t('monster.wrap.first')}</span>
    <span><b>${clock(stats.time)}</b>${t('monster.wrap.time')}</span>
    </div>${tip ? `<p class="next-star">${tip}</p>` : ''}</div></div>${notebook(run, answers)}
    ${stats.asked < rounds.length ? `<button class="big" id="press">${t('monster.wrap.ask')}</button>` : ''}
    <div class="wrap-actions"><button class="big ghost" id="again">${t('monster.again')}</button>
      <button class="big ghost" id="scenes">${t('scenes')}</button></div>`);
  if (stats.asked === rounds.length && album.prints.some(Boolean)) {
    el.classList.add('front-page');
    el.querySelector('.wrap-lead')!.prepend(album.paper(t('monster.headline'), answers.map(a => a.caption), reading));
  }
  el.querySelector<HTMLElement>('#scenes')!.onclick = showScenes;
  el.querySelector<HTMLElement>('#again')!.onclick = () => { closeCard(); again(); };
  const details = el.querySelector<HTMLDetailsElement>('#notebook');
  if (details) {
    details.ontoggle = () => { if (details.open) details.scrollIntoView({ block: 'start' }); };
    details.open = expanded;
  }
  const button = el.querySelector<HTMLElement>('#press');
  if (button) button.onclick = press;
}
