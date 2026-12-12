import type { Album } from '../../kit/album';
import { stars } from '../../kit/stars';
import { answerMarks, clock, firstAnswers, wrap } from '../../kit/cards';
import { rich, t } from '../../i18n';
import { QUESTIONS, rounds } from './questions';
import { monster } from './rules';
import { blindCount, book, type Stats } from './progress';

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
    ${answerMarks(answers)}
    <table>${headings(['wave', 'time', 'woke'])}${waves}</table>
    <table><caption>${t('monster.review.compare')}</caption>
    ${headings(['tries', 'lamp', 'duck', 'aim', 'eye', 'glass'])}${takes}</table></details>`;
}

export function wrapCard(run: number, stats: Stats, album: Album, again: () => void, press: () => void, expanded = false) {
  const answers = firstAnswers(book.forRun(run), rounds, QUESTIONS);
  const score = stars(monster.stars, stats.woke, stats.first);
  const tip = score === 1 ? t('monster.wrap.quiet', { n: monster.stars.slips })
    : score === 2 ? t('monster.wrap.aim', { n: monster.stars.first, total: blindCount }) : '';
  wrap(monster.id, stats.asked === rounds.length, album, answers, `<div class="wrap-lead"><div><h1>${t('wrap.h')} ${'★'.repeat(score)}${'☆'.repeat(3 - score)}</h1>
    <p>${rich('monster.wrap.p')}</p><div class="take-score">
    <span><b>${stats.scared}</b>${t('monster.wrap.scared')}</span>
    <span><b>${stats.woke}</b>${t('monster.wrap.woke')}</span>
    <span><b>${blindCount} / ${stats.shots}</b>${t('monster.wrap.blind')}</span>
    <span><b>${stats.first} / ${blindCount}</b>${t('monster.wrap.first')}</span>
    <span><b>${clock(stats.time)}</b>${t('monster.wrap.time')}</span>
    </div>${tip ? `<p class="next-star">${tip}</p>` : ''}</div></div>${notebook(run, answers)}`, again, press, expanded);
}
