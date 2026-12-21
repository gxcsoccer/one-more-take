import { t } from '../../i18n';
import { answerMarks, firstAnswers, wrap } from '../../kit/cards';
import type { Album } from '../../kit/album';
import { book, id, type Save } from './progress';
import { bank, rounds } from './questions';

export function frontPage(s: Save, album: Album, again: () => void, ask: () => void) {
  const answers = firstAnswers(book.forRun(s.run), rounds, bank);
  const time = Math.floor(s.stats.time);
  const stats = [
    ['length', Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0')],
    ['takeCount', s.takes],
  ];
  const bulbs = Array.from({ length: 12 }, (_, i) => '<i class="' + (i < s.score ? 'lit' : '') + '"></i>').join('');
  wrap(
    id,
    s.stats.asked === rounds.length,
    album,
    answers,
    `<div class="wrap-lead"><div><h1>${t('hat.summary')}</h1><p>${t('hat.story')}</p>
      <div class="hat-bulbs" role="img" aria-label="${s.score} / 12">${bulbs}</div></div></div>
      <details id="notebook"><summary>${t('hat.book')}</summary>
        <div class="take-score">${stats.map(([k, n]) => '<span>' + t('hat.' + k) + '<b>' + n + '</b></span>').join('')}</div>
        ${answerMarks(answers)}
        <p>${t('hat.evidence')}</p></details>`,
    again,
    ask,
    !!document.querySelector<HTMLDetailsElement>('#notebook')?.open
  );
}
