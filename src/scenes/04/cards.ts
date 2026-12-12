import { rich, t } from '../../i18n';
import type { Album } from '../../kit/album';
import { answerMarks, clock, firstAnswers, wrap } from '../../kit/cards';
import type { Question } from '../../kit/quiz';
import { book, type Save } from './progress';
import { rounds } from './questions';
import { graph, portion, word } from './recorder';
import { id, sources, vessels } from './rules';

const label = (key: unknown) => [...vessels, ...sources].some(k => k === key) ? word(String(key)) : '–';
const c = (n: unknown) => Number.isFinite(n) ? Number(n) + '°C' : '–';

export function wrapCard(s: Save, album: Album, bank: Question[], again: () => void, press: () => void, expanded: boolean) {
  const log = book.forRun(s.run), answers = firstAnswers(log, rounds, bank), v = s.stats;
  const score = 1 + Number(!v.walkouts) + v.first;
  const instruments: string[] = [], takes: string[] = [], rows: string[] = [];
  for (const { shot, data: d } of log) {
    if (!d || !Number.isSafeInteger(d.order) || !Number.isSafeInteger(d.attempt)) continue;
    const index = d.mode === 'trial' ? word('trial') : (d.mode === 'blind' ? word('blindTake') : String(Number(d.order))) + ' · ' + Number(d.attempt);
    const supply = label(d.station || d.vessel);
    const observed = Math.abs(Number(d.after) - Number(d.before)) > 0;
    if (shot === 'bath-probe') instruments.push(`<tr><td>${supply}</td><td>${word(d.manual ? 'signed' : 'auto')}</td>
      <td>${Number(d.seconds).toFixed(1)} s</td><td>${c(d.column)}</td><td class="${d.correct ? 'hit' : 'miss'}">${c(d.read)}</td><td>${c(d.actual)}</td></tr>`);
    if (shot === 'bath-pour') rows.push(`<tr><td>${index}</td><td>${supply}<br>${portion(Number(d.amount))}</td>
      <td>${d.measured ? c(d.read) : '–'}</td><td>${c(d.supply)}</td>
      <td>${c(d.before)} ${observed ? '→' : '='} ${c(d.after)}</td><td>${graph(d.trace)}</td></tr>`);
    if (shot !== 'bath-take' || !['right', 'late', 'cold', 'hot'].includes(String(d.reason))) continue;
    const dose = typeof d.pours === 'string' && d.pours ? d.pours.split(',').map(pair => {
      const [kind, n] = pair.split('/');
      return label(kind) + ' · ' + portion(Number(n));
    }).join('<br>') : word('emptyPour');
    takes.push(`<tr><td>${index}</td><td>${c(d.goal)}</td><td>${dose}</td><td>${c(d.before)} → ${c(d.after)}</td>
      <td class="${d.done ? 'hit' : 'miss'}">${word(String(d.reason))}</td></tr>`);
  }
  function table(title: string, columns: string[], body: string[]) {
    return `<table><caption>${word(title)}</caption><tr>${columns.map(k => '<th>' + word(k) + '</th>').join('')}</tr>${body.join('')}</table>`;
  }
  const html = `<div class="wrap-lead"><div><h1>${t('wrap.h')} ${'★'.repeat(score)}${'☆'.repeat(3 - score)}</h1>
    <p>${rich('bath.summary')}</p><div class="take-score">
    <span><b>${s.done}</b>${word('done')}</span><span><b>${v.misses}</b>${word('miss')}</span>
    <span><b>${v.walkouts}</b>${word('rests')}</span><span><b>${clock(v.time)}</b>${word('time')}</span></div>
    ${score < 3 ? '<p class="next-star">' + word('ideal') + '</p>' : ''}</div></div>
    <details id="notebook"><summary>${word('book')}</summary>${answerMarks(answers)}
    ${table('pourRows', ['take', 'choice', 'tag', 'real', 'compare', 'sensor'], rows)}
    ${table('readBack', ['batch', 'sensor', 'clock', 'shown', 'tag', 'real'], instruments)}
    ${table('orders', ['take', 'aim', 'choice', 'compare', 'end'], takes)}
    </details>`;
  wrap(id, v.asked === rounds.length, album, answers, html, again, press, expanded);
}
