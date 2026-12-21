import { rich, t } from '../../i18n';
import type { Album } from '../../kit/album';
import { answerMarks, clock, firstAnswers, wrap } from '../../kit/cards';
import type { Question } from '../../kit/quiz';
import { stars } from '../../kit/stars';
import { word } from './hud';
import { book, type Save } from './progress';
import { rounds } from './questions';
import { id, looks, materials, type Look, type Material } from './rules';

const range = (a: number, b: number) => a.toFixed(1) + ' → ' + b.toFixed(1);
const result = (hit: boolean, text = '') =>
  `<td class="${hit ? 'hit' : 'miss'}">${hit ? '✓' : '×'} ${text}</td>`;

export function wrapCard(s: Save, album: Album, questions: Question[], again: () => void, press: () => void, expanded: boolean) {
  const { stats: v } = s;
  const entries = book.forRun(s.run);
  const answers = firstAnswers(entries, rounds, questions);
  const score = stars({ slips: 0, first: 1 }, v.misses, v.first);
  const tip = score === 1 ? word('wrap.shoot') : score === 2 ? word('wrap.try') : '';
  const masks = entries.filter(e => e.shot === id + '-mask');
  const first = masks.filter(e => e.data?.attempt === 1 && e.data.correct).length;
  const sequence = masks.map(({ data: d }) => {
    if (!d || !looks.includes(d.requested as Look) || !looks.includes(d.observed as Look) ||
      !materials.includes(d.material as Material) || !Number.isSafeInteger(d.attempt) || !Number.isSafeInteger(d.frame)) return '';
    return `<tr><td>${Number(d.attempt)}.${Number(d.frame)}</td><td>${word(String(d.requested))}</td>
      <td>${word(String(d.material))}</td>${result(d.correct === true, word(String(d.observed)))}</tr>`;
  }).join('');
  const comparisons = entries.filter(e => e.shot !== id + '-mask' && e.kind !== 'quiz').map(({ data: d }) => {
    if (!d || !['lamp', 'screen', 'trolley'].includes(String(d.part)) ||
        ![d.fromLamp, d.toProp, d.fromScreen, d.toScreen, d.was, d.width].every(Number.isFinite)) return '';
    const why = ['small', 'large', 'turn', 'pose'].includes(String(d.reason)) ? word(String(d.reason)) : '';
    return `<tr><td>${word(String(d.part))}</td>
      <td>${range(+d.fromLamp, +d.toProp)}</td><td>${range(+d.fromScreen, +d.toScreen)}</td>
      <td>${range(+d.was, +d.width)}</td>${result(d.hit === true, why)}</tr>`;
  }).join('');
  const summary = `<div class="wrap-lead"><div><h1>${t('wrap.h')} ${'★'.repeat(score)}${'☆'.repeat(3 - score)}</h1>
    <p>${rich('wardrobe.wrap.p')}</p><div class="take-score">
    <span><b>${v.done}</b>${word('wrap.done')}</span>
    <span><b>${v.misses}</b>${word('wrap.misses')}</span>
    <span><b>${first} / 3</b>${word('wrap.first')}</span>
    <span><b>${clock(v.time)}</b>${word('wrap.time')}</span></div>
    ${tip ? `<p class="next-star">${tip}</p>` : ''}</div></div>
    <details id="notebook"><summary>${word('book')}</summary>${answerMarks(answers)}
      <table><tr><th>${word('moved')}</th><th>${word('toProp')}</th><th>${word('toScreen')}</th>
        <th>${word('width')}</th><th>${word('result')}</th></tr>${comparisons}</table>
      <table><tr><th>#</th><th>${word('wanted')}</th><th>${word('material')}</th><th>${word('seen')}</th></tr>${sequence}</table>
    </details>`;
  wrap(id, v.asked === rounds.length, album, answers, summary, again, press, expanded);
}
