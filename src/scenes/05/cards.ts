import { t } from '../../i18n';
import type { Album } from '../../kit/album';
import { answerMarks, clock, firstAnswers, wrap } from '../../kit/cards';
import type { Question } from '../../kit/quiz';
import { materials } from '../../sim/ice';
import { word } from './hud';
import { book, type Save } from './progress';
import { rounds } from './questions';
import { id } from './rules';

const name = (v: unknown) => materials.some(m => m === v) ? word('material.' + v) : '–';
const temp = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? Math.round(v) + '°C' : '–';
const mark = (v: unknown) => v === 'up' ? ' ↑' : v === 'down' ? ' ↓' : v === 'same' ? ' =' : '';
function table(title: string, columns: string[], rows: string[]) {
  return '<table><caption>' + word(title) + '</caption><tr>' + columns.map(c => '<th>' + word(c) + '</th>').join('') +
    '</tr>' + rows.join('') + '</table>';
}
export function wrapCard(s: Save, album: Album, bank: Question[], again: () => void, press: () => void, expanded: boolean) {
  const v = s.stats, score = 1 + v.first + Number(v.misses === v.shots - 1 + Number(v.free));
  const entries = book.forRun(s.run), answers = firstAnswers(entries, rounds, bank);
  const trips: string[] = [], races: string[] = [], links: string[] = [];
  for (const { shot, data: d } of entries) {
    if (!d || !Number.isSafeInteger(d.take) || !Number.isSafeInteger(d.attempt)) continue;
    if (!['right', 'order', 'arrows', 'late', 'stamp', 'slip'].includes(String(d.result))) continue;
    const label = d.prediction ? word('covered') : d.take;
    const order = '<tr><td>' + label + ' · ' + d.attempt + '</td>';
    const key = d.free ? 'free' : d.right && shot !== 'ice-route' ? 'match' : d.result;
    const status = '<td class="' + (d.right ? 'hit' : 'miss') + '">' + word('result.' + key) + '</td></tr>';
    if (shot === 'ice-route') {
      const a = temp(d.first) + ' ' + name(d.linerA) + (d.stopA ? ' ' + word('stamp') : d.automaticFirst ? ' ' + word('auto') : '');
      const b = temp(d.second) + ' ' + name(d.linerB) + (d.stopB ? ' ' + word('stamp') : '');
      const readings = [d.start, d.trayA, d.trayB, d.tray].map(temp).join(' → ');
      trips.push(order + `<td>${a}</td><td>${b}</td><td>${readings}</td>` + status);
    }
    if (shot === 'ice-race') {
      const finish = name(d.actualFirst) + ' → ' + name(d.actualLast);
      races.push(order + `<td>${name(d.first)}</td><td>${name(d.last)}</td><td>${finish}</td>` + status);
    }
    if (shot === 'ice-relay') {
      const a = temp(d.left) + mark(d.leftTip), b = temp(d.rightStart) + mark(d.rightTip);
      links.push(order + `<td>${a}</td><td>${b}</td><td>${temp(d.equilibrium)}</td>` + status);
    }
  }
  const html = `<div class="wrap-lead"><div><h1>${t('wrap.h')} ${'★'.repeat(score)}${'☆'.repeat(3 - score)}</h1>
    <p>${word('summary')}</p><div class="take-score">
    <span><b>${s.done}</b>${word('counts')}</span><span><b>${v.misses}</b>${word('misses')}</span>
    <span><b>${v.first}/1</b>${word('blindScore')}</span><span><b>${clock(v.time)}</b>${word('time')}</span></div>
    ${score < 3 ? '<p class="next-star">' + word('ideal') + '</p>' : ''}</div></div>
    <details id="notebook"><summary>${word('book')}</summary>${answerMarks(answers)}
    ${v.free ? '<p>' + word('oops') + '</p>' : ''}
    ${table('trip', ['take', 'stationA', 'stationB', 'temperature', 'result'], trips)}
    ${table('guesses', ['take', 'first', 'last', 'actual', 'result'], races)}
    <p>${word('raceFact')}</p>
    ${table('links', ['take', 'left', 'right', 'endpoint', 'result'], links)}</details>`;
  wrap(id, v.asked === rounds.length, album, answers, html, again, press, expanded);
}
