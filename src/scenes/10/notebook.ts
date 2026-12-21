import { t } from '../../i18n';
import { answerMarks, firstAnswers, wrap } from '../../kit/cards';
import type { Album } from '../../kit/album';
import { bank, rounds } from './questions';
import { book, id, type Save } from './progress';
import { organs, type Part } from './meal';

export function frontPage(s: Save, album: Album, notes: Part[], again: () => void, back: () => void) {
  const entries = book.forRun(s.run);
  const answers = firstAnswers(entries, rounds, bank);
  const caption = (part: Part) => t('cookie.' + part);
  const rows = (['gold', 'water'] as const)
    .map((item) => {
      const first = entries.find((e) => e.shot === item && e.kind === 'take')?.data;
      const part = first?.part;
      if (!first || !organs.some((p) => p === part)) return '';
      const name = t(item === 'gold' ? 'cookie.bookGold' : 'cookie.bookWater');
      const result = t(first.hit === true ? 'cookie.bookOn' : 'cookie.bookOff');
      return (
        '<tr><th>' +
        name +
        '</th><td>' +
        caption(part as Part) +
        '</td><td>' +
        result +
        '</td><td>' +
        (s.first?.[item] ? caption(s.first[item]) : '') +
        '</td></tr>'
      );
    })
    .join('');
  const pins = notes.length
    ? '<p><b>' + t('cookie.bookNote') + '</b> · ' + notes.map(caption).join(' · ') + '</p>'
    : '';
  // Keep the two live negatives in the scene checkpoint. Use the
  // shared viewer without writing another copy to the optional album.
  if (s.pair) album.takes.splice(0, 2, ...s.pair);
  wrap(
    id,
    s.stats.asked === 3,
    album,
    answers,
    `<div class="wrap-lead"><div><h1>${t('cookie.summary')}</h1><p>${t('cookie.story')}</p></div></div>
    <details id="notebook">
      <summary>${t('cookie.book')}</summary>
      <div class="take-score"><span>${t('cookie.bookBites')}<b>${s.bites}</b></span>
        <span>${t('cookie.bookPlans')}<b>${s.takes}</b></span></div>
      <table class="cookie-log">
        <thead><tr><th></th><th>${t('cookie.bookShots')}</th><th>${t('cookie.bookResult')}</th><th>${t('cookie.bookFirst')}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${pins}${answerMarks(answers)}
      <p>${t('cookie.bookDetail')}</p>
    </details>`,
    again,
    back,
    !!document.querySelector<HTMLDetailsElement>('#notebook')?.open,
    [caption('small'), caption('large')]
  );
}
