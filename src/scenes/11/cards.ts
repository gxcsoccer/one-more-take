import { t } from '../../i18n';
import type { Album } from '../../kit/album';
import { answerMarks, clock, firstAnswers, wrap } from '../../kit/cards';
import type { Question } from '../../kit/quiz';
import { parts, pictures } from '../../sim/stunt';
import { word } from './hud';
import { book, type Save } from './progress';
import { rounds } from './questions';
import { id, rolling } from './rules';

const name = (part: unknown) => pictures.some(p => p === part) ? word('part.' + part) : '–';
function table(title: string, columns: string[], rows: string[]) {
  return '<table><caption>' + word(title) + '</caption><tr>' + columns.map(c => '<th>' + word(c) + '</th>').join('') +
    '</tr>' + rows.join('') + '</table>';
}
export function wrapCard(s: Save, album: Album, bank: Question[], again: () => void, press: () => void, expanded: boolean) {
  const v = s.stats, score = 1 + Number(!v.cuts) + v.first;
  const entries = book.forRun(s.run), answers = firstAnswers(entries, rounds, bank);
  const takes: string[] = [], guesses: string[] = [];
  for (const { shot, data: d } of entries) {
    if (shot !== 'stunt-take' || !d || !Number.isSafeInteger(d.take) || !Number.isSafeInteger(d.attempt)) continue;
    const order = Number(d.take) + ' · ' + Number(d.attempt);
    const pick = String(d.result);
    if (!['right', 'loose', 'wrong', 'early', 'late', 'fault', 'effect'].includes(pick)) continue;
    const result = '<td class="' + (d.right ? 'hit' : 'miss') + '">' + word('result.' + pick) + '</td>';
    if (d.prediction) {
      guesses.push(`<tr><td>${order}</td><td>${name(d.suspect)}</td><td>${name(d.choice)}</td>
        <td>${name(d.fault)}</td><td>${name(d.missing)}</td><td>${word(d.slow ? 'slow' : 'normal')}</td>${result}</tr>`);
    } else {
      const run = rolling(Number(d.take) - 1);
      const parts = run ? String(d.actions).split(',').map(name).join(' → ') : d.connected ? name(d.plug) : '–';
      takes.push(`<tr><td>${order}</td><td>${parts}</td><td>${run ? Number(d.at).toFixed(2) + ' s' : '–'}</td>${result}</tr>`);
    }
  }
  const roles = parts.map(part => `<tr><td>${word('name.' + part)}</td><td>${name(part)}</td><td>${word('role.' + part)}</td></tr>`);
  const html = `<div class="wrap-lead"><div><h1>${t('wrap.h')} ${'★'.repeat(score)}${'☆'.repeat(3 - score)}</h1>
    <p>${word('summary')}</p><div class="take-score">
    <span><b>${s.done}</b>${word('counts')}</span><span><b>${v.misses}</b>${word('misses')}</span>
    <span><b>${v.first}/1</b>${word('blindScore')}</span><span><b>${clock(v.time)}</b>${word('time')}</span></div>
    ${score < 3 ? '<p class="next-star">' + word('ideal') + '</p>' : ''}</div></div>
    <details id="notebook"><summary>${word('book')}</summary>${answerMarks(answers)}
    ${table('guess', ['take', 'suspected', 'pictured', 'real', 'lost', 'speed', 'result'], guesses)}
    ${table('takes', ['take', 'trial', 'at', 'result'], takes)}
    ${table('roles', ['body', 'model', 'role'], roles)}</details>`;
  wrap(id, v.asked === rounds.length, album, answers, html, again, press, expanded);
}
