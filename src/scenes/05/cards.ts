import { t } from '../../i18n';
import type { Album } from '../../kit/album';
import { answerMarks, clock, firstAnswers, wrap } from '../../kit/cards';
import type { Question } from '../../kit/quiz';
import { book, type Save } from './progress';
import { rounds } from './questions';
import { id, explanation } from './rules';
import { layout } from './layout';

export function wrapCard(
  s: Save,
  album: Album,
  bank: Question[],
  again: () => void,
  press: () => void,
  photos: () => void,
  expanded: boolean
) {
  const entries = book.forRun(s.run);
  const answers = firstAnswers(entries, rounds, bank);
  const records: string[] = [];
  const reasons = ['melt', 'warm', 'cold', 'both', 'blocked', 'detour', 'gift'];
  for (const { kind, data } of entries) {
    if (
      kind === 'quiz' ||
      !data ||
      !Number.isSafeInteger(data.level) ||
      !Number.isSafeInteger(data.attempt) ||
      !reasons.includes(String(data.reason)) ||
      typeof data.setup !== 'string'
    )
      continue;
    const level = Number(data.level);
    if (level < 1 || level > s.wins.length) continue;
    const gift = layout(level - 1, s.original).gift !== undefined;
    const row = level + (gift ? (data.step === 1 ? 'a' : 'b') : '');
    const line = data.setup
      .split(',')
      .map((m) => t(m === 'steel' ? 'ice.metal' : 'ice.wood'))
      .join(' · ');
    records.push(`<tr><td>${row}</td><td>${data.attempt}</td><td>${line}${gift && data.step === 1 ? '*' : ''}</td>
      <td class="${data.right ? 'hit' : 'miss'}">${t(explanation(level - 1, String(data.reason), s.original))}</td></tr>`);
  }
  const complete = s.stats.asked === rounds.length;
  const score = [
    ['tries', s.stats.shots],
    ['lost', s.stats.misses],
    ['time', clock(s.stats.time)],
  ];
  const head = ['take', 'attempt', 'piece', 'reason'].map((key) => '<th>' + t('ice.' + key) + '</th>').join('');
  wrap(
    id,
    complete,
    album,
    answers,
    `<div class="wrap-lead"><div><h1>${t('ice.summary')}</h1>
    <p>${t('ice.end')}${complete ? '' : ' ' + t('ice.invite')}</p>
    <button class="ice-album" id="ice-view">${t('ice.album')}</button></div></div>
    <details id="notebook"><summary>${t('ice.book')}</summary>
      <div class="take-score">${score.map(([label, n]) => '<span>' + t('ice.' + label) + '<b>' + n + '</b></span>').join('')}</div>
      ${answerMarks(answers)}
      <p>${t('ice.roles')} ${t('ice.bookInfo')}</p>
      <table><thead><tr>${head}</tr></thead><tbody>${records.join('')}</tbody></table>
    </details>`,
    again,
    press,
    expanded
  );
  const paper = document.querySelector('#modal .newspaper');
  if (paper) {
    const fair = entries.some((e) => e.kind === 'quiz' && e.data?.question === 'ice-spoons-test');
    const columns = document.createElement('div');
    columns.className = 'ice-findings';
    for (const fact of ['flow', fair ? 'test' : 'fast', 'path']) {
      const text = document.createElement('span');
      text.textContent = t('ice.paper.' + fact);
      columns.append(text);
    }
    paper.insertBefore(columns, paper.querySelector('.read-paper'));
  }
  document.getElementById('ice-view')!.onclick = photos;
}
