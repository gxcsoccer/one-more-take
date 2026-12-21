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
        <thead><tr><th></th><th colspan="2">${t('cookie.bookShots')}</th><th>${t('cookie.bookFirst')}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${pins}${answerMarks(answers)}
      <p>${t('cookie.bookDetail')}</p>
    </details>`,
    again,
    back,
    !!document.querySelector<HTMLDetailsElement>('#notebook')?.open
  );
  const lead = document.querySelector('#modal .wrap-lead > div');
  if (s.pair && lead) {
    const strip = document.createElement('div');
    strip.className = 'cookie-contact';
    for (const [i, src] of s.pair.entries()) {
      const image = new Image();
      image.alt = t('cookie.plate', { n: i + 1 }) + ' · ' + t(i ? 'cookie.large' : 'cookie.small');
      image.src = src;
      strip.append(image);
    }
    lead.insertBefore(strip, lead.querySelector('p'));
  }
  // The newspaper and notebook share a spread on a landscape screen.
  // Keep both in place when the notebook opens.
  const details = document.querySelector<HTMLDetailsElement>('#notebook');
  if (details && details.closest('.front-page')) {
    // A mouse drag on paper also scrolls it on desktop. Touch, pen and
    // trackpad keep their native scrolling and momentum.
    let drag: { id: number; y: number; top: number } | undefined;
    details.addEventListener('pointerdown', (e) => {
      if (
        e.pointerType !== 'mouse' ||
        !details.open ||
        e.button !== 0 ||
        (e.target as Element).closest('summary,button')
      )
        return;
      drag = { id: e.pointerId, y: e.clientY, top: details.scrollTop };
      details.setPointerCapture(e.pointerId);
    });
    details.addEventListener('pointermove', (e) => {
      if (drag?.id === e.pointerId) details.scrollTop = drag.top + drag.y - e.clientY;
    });
    details.addEventListener('lostpointercapture', () => {
      drag = undefined;
    });
    details.ontoggle = () => {
      if (!details.open) details.scrollTop = 0;
      else if (!matchMedia('(min-aspect-ratio:6/5)').matches) details.scrollIntoView({ block: 'nearest' });
    };
  }
}
