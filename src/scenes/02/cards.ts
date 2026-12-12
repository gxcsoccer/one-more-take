import { rich, t } from '../../i18n';
import type { Album } from '../../kit/album';
import { answerMarks, clock, firstAnswers, wrap } from '../../kit/cards';
import { stars } from '../../kit/stars';
import { ways } from './evidence';
import { answer, word } from './hud';
import { book, type Save } from './progress';
import { QUESTIONS, rounds } from './questions';
import { id, pool, type Prop } from './rules';

export function wrapCard(s: Save, album: Album, again: () => void, press: () => void, expanded: boolean) {
  const { stats: v } = s;
  const entries = book.forRun(s.run);
  const answers = firstAnswers(entries, rounds, QUESTIONS);
  const score = stars({ slips: 0, first: 1 }, v.woke + v.flat, v.first);
  const tip = score === 1 ? word('wrap.slip') : score === 2 ? word('wrap.try') : '';
  const takes = entries.filter(e => e.shot === id + '-prediction');
  const first = takes.filter(e => e.data?.tray === 1 && e.data.correct).length;
  const rows = takes.map(({ data }) => {
    if (!data || !pool.includes(data.item as Prop) || !Number.isSafeInteger(data.tray)) return '';
    return `<tr><td>${Number(data.tray)}</td><td>${word(String(data.item))}</td>
      <td>${answer(data.prediction === true)}</td><td class="${data.correct ? 'hit' : 'miss'}">
      ${data.correct ? '✓' : '×'} ${answer(data.observed === true)}</td></tr>`;
  }).join('');
  const ducks = ways.map((method, i) => {
    const shot = entries.find(e => e.kind === 'got-shot' && e.data?.duck === i + 1);
    if (!shot || typeof shot.data?.attempt !== 'number') return '';
    return `<tr><td>${i + 1}</td><td>${word(method)}</td><td>${shot.data.attempt - 1}</td></tr>`;
  }).join('');
  const summary = `<div class="wrap-lead"><div><h1>${t('wrap.h')} ${'★'.repeat(score)}${'☆'.repeat(3 - score)}</h1>
    <p>${rich('blackout.wrap.p')}</p><div class="take-score">
    <span><b>${v.found}</b>${word('wrap.found')}</span>
    <span><b>${v.woke}</b>${word('wrap.woke')}</span>
    <span><b>${v.flat}</b>${word('wrap.flat')}</span>
    <span><b>${first} / 5</b>${word('wrap.guess')}</span>
    <span><b>${clock(v.time)}</b>${word('wrap.time')}</span></div>
    ${tip ? `<p class="next-star">${tip}</p>` : ''}</div></div>
    <details id="notebook"><summary>${word('review')}</summary>${answerMarks(answers)}
      <table><tr><th>#</th><th>${word('method')}</th><th>${word('tries')}</th></tr>${ducks}</table>
      <table><tr><th>#</th><th>${word('item')}</th><th>${word('pred')}</th><th>${word('actual')}</th></tr>${rows}</table>
    </details>`;
  wrap(id, v.asked === rounds.length, album, answers, summary, again, press, expanded);
}
