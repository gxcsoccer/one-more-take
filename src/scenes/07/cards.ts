import { t } from '../../i18n';
import type { Album } from '../../kit/album';
import { answerMarks, clock, firstAnswers, wrap } from '../../kit/cards';
import type { Question } from '../../kit/quiz';
import { word } from './hud';
import { book, type Save } from './progress';
import { rounds } from './questions';
import { id } from './rules';

const lane = (v: unknown) => word(v === 1 ? 'high' : v === -1 ? 'low' : 'middle');
const keys = (v: unknown) => typeof v === 'string' && v ?
  v.split(',').map(k => k === 'in' || k === 'out' ? word(k) : '–').join(' ') : word('untouched');
const mass = (v: unknown) => typeof v === 'number' ? v.toFixed(1) + ' ' + word('grams') : '–';
const volume = (v: unknown) => typeof v === 'number' ? v + ' ' + word('ml') : '–';
const result = (v: unknown) => ['right', 'wet', 'flat', 'blank'].includes(String(v)) ? word('log.' + v) : '–';
const row = (...cells: string[]) => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
const table = (titles: string[], rows: string[]) => '<table><tr>' +
  titles.map(c => '<th>' + word(c) + '</th>').join('') + '</tr>' + rows.join('') + '</table>';

export function wrapCard(s: Save, album: Album, bank: Question[], again: () => void, press: () => void, expanded: boolean) {
  const v = s.stats, score = 1 + v.first + Number(v.misses === v.shots - 1 + Number(v.free));
  const entries = book.forRun(s.run), answers = firstAnswers(entries, rounds, bank);
  const tests: string[] = [], trips: string[] = [];
  for (const { shot, data: d } of entries) {
    if (!d) continue;
    if (shot === 'mail-can' || shot === 'mail-bell') {
      const kind = shot === 'mail-bell' ? 'bell' : 'can';
      tests.push(row(word('test.' + kind), word(d.guess === 'up' ? 'up' : 'same'), word('detail.' + kind)));
    }
    if (!['mail-first-print', 'mail-belt', 'mail-seal'].includes(shot)) continue;
    const name = word(shot === 'mail-seal' ? 'log.seal' : shot === 'mail-belt' ? 'log.belt' : 'log.first');
    const n = typeof d.attempt === 'number' ? ' ' + d.attempt : '';
    const pair = shot === 'mail-seal';
    const label = (index: number) => pair && d.firstFault === index ? '<br>' + word('lost') : '';
    trips.push(row(name + n + (pair ? ' A' : ''), lane(d.lane) + ' · ' + keys(d.keys),
      mass(d.grams) + ' → ' + mass(d.after), volume(d.ml), result(d.result) + label(0)));
    if (pair) trips.push(row(name + n + ' B', lane(d.laneB) + ' · ' + keys(d.keysB),
      mass(d.after) + ' → ' + mass(d.afterB), volume(d.mlB), result(d.resultB) + label(1)));
  }
  const html = `<div class="wrap-lead"><div><h1>${t('wrap.h')} ${'★'.repeat(score)}${'☆'.repeat(3 - score)}</h1>
    <p>${word('summary')}</p><div class="take-score">
    <span><b>${s.done}</b>${word('counts')}</span><span><b>${v.misses - Number(v.free)}</b>${word('misses')}</span>
    <span><b>${v.first}/1</b>${word('blindScore')}</span><span><b>${clock(v.time)}</b>${word('time')}</span></div>
    ${score < 3 ? '<p class="next-star">' + word('ideal') + '</p>' : ''}</div></div>
    <details id="notebook"><summary>${word('book')}</summary>${answerMarks(answers)}
    <p>${word('first')} · ${word('test.' + s.first)}</p>
    ${table(['take', 'guess', 'observed'], tests)}
    <p>${word('calibration')}</p>${v.free ? '<p>' + word('freeLog') + '</p>' : ''}
    ${table(['take', 'path', 'log.can', 'water', 'outcome'], trips)}</details>`;
  wrap(id, v.asked === rounds.length, album, answers, html, again, press, expanded);
}
