import { t } from '../../i18n';
import { answerMarks, firstAnswers, wrap } from '../../kit/cards';
import type { Album } from '../../kit/album';
import { book, id, type Save } from './progress';
import { bank, rounds } from './questions';
import { isPlan } from './storyboard';

// The notebook only renders validated part numbers and translated
// strings. Evidence comes from the device and can outlive the drawing.
function firstPlan(value: unknown) {
  if (typeof value !== 'string') return '';
  try {
    const marks: unknown = JSON.parse(value);
    if (!isPlan(marks) || !marks.length) return '';
    const list = marks
      .map(
        (m) =>
          '<li class="' +
          (m.dir > 0 ? 'warm' : 'cool') +
          '">' +
          t(m.dir > 0 ? 'hat.hot' : 'hat.cold') +
          ' ' +
          t('hat.part' + m.part) +
          '</li>'
      )
      .join('');
    return '<b>' + t('hat.first') + '</b><ol class="hat-marks">' + list + '</ol>';
  } catch {
    return '';
  }
}
function bulbs(leg: string, n: number) {
  if (!n) return '';
  const lights = Array.from({ length: 12 }, (_, i) => '<i class="' + (i < n ? 'lit' : '') + '"></i>').join('');
  return (
    '<div class="hat-bulbs" role="img" aria-label="' +
    t(leg) +
    ' ' +
    n +
    ' / 12"><b>' +
    t(leg) +
    '</b>' +
    lights +
    '</div>'
  );
}

export function frontPage(s: Save, album: Album, again: () => void, ask: () => void) {
  const entries = book.forRun(s.run);
  const answers = firstAnswers(entries, rounds, bank);
  const marks = entries.find((e) => e.shot === 'plan' && e.kind === 'take')?.data?.marks;
  const rows = ['cross', 'return']
    .map((shot, i) => {
      const tries = entries.filter((e) => e.shot === shot && e.kind === 'take');
      const win = entries.find((e) => e.shot === shot && e.kind === 'got-shot')?.data;
      const score = i ? s.homeScore : s.score;
      if (!tries.length || !score) return '';
      const time =
        typeof win?.seconds === 'number' && Number.isFinite(win.seconds) ? Math.ceil(win.seconds) + ' s · ' : '';
      const record = tries
        .map(
          (_, j) =>
            '<i>' +
            (tries.length > 1 ? '#' + (j + 1) + ' · ' : '') +
            (j === tries.length - 1 ? time + score + ' / 12' : t('hat.missed')) +
            '</i>'
        )
        .join('');
      return (
        '<span><strong>' + t(i ? 'hat.back' : 'hat.out') + ' × ' + tries.length + '</strong>' + record + '</span>'
      );
    })
    .join('');
  const time = Math.floor(s.stats.time);
  const stats = [
    ['length', Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0')],
    ['takeCount', s.takes],
  ];

  wrap(
    id,
    s.stats.asked === rounds.length,
    album,
    answers,
    `<div class="wrap-lead"><div><h1>${t('hat.summary')}</h1><p>${t('hat.story')}</p>
      ${bulbs('hat.out', s.score)}${bulbs('hat.back', s.homeScore ?? 0)}</div></div>
      <details id="notebook"><summary>${t('hat.book')}</summary>
        <div class="take-score">${stats.map(([k, n]) => '<span>' + t('hat.' + k) + '<b>' + n + '</b></span>').join('')}</div>
        <b>${t('hat.shots')} · ${t('hat.kept')}</b>
        <div class="hat-ledger">${rows}</div>
        ${firstPlan(marks)}
        ${answerMarks(answers)}
        <p>${t('hat.evidence')}</p></details>`,
    again,
    ask,
    !!document.querySelector<HTMLDetailsElement>('#notebook')?.open
  );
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
