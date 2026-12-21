import { lang, rich, t } from '../i18n';
import type { Album } from './album';
import type { Evidence } from './evidence';
import { card, closeCard, confirmRestart, showScenes } from './hud';
import type { Question } from './quiz';

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// A desktop browser can be a tablet in disguise. Wait for an actual key.
// Keep the same buttons (and focus) while swapping the line underneath.
let titleInput: AbortController | undefined;
let keyboard = false;
export function opening<T>(id: string, saved: T | null, done: number, total: number, start: (saved?: T) => void) {
  titleInput?.abort();
  const input = titleInput = new AbortController();
  const label = !saved ? t('go') : done === total ? t('review.last')
    : t(id + '.continue', { n: done + 1, total });
  const el = card(`<h1>${t(id + '.name')}</h1><p>${rich(id + '.p')}</p>
    <p class="controls"><span></span></p><button class="big" id="go">${label}</button>
    ${saved ? `<button class="big ghost" id="restart">${t('restart')}</button>` : ''}`);
  const line = el.querySelector<HTMLElement>('.controls span')!;
  function hint(keys: boolean) {
    keyboard = keys;
    line.textContent = t(id + (keys ? '.controls' : '.touch'));
  }
  hint(keyboard);
  const { signal } = input;
  window.addEventListener('keydown', e => {
    if (!keyboard && !e.isComposing && !e.metaKey && !e.altKey && !e.ctrlKey && e.code && e.code !== 'Unidentified')
      hint(true);
  }, { signal });
  window.addEventListener('pointerdown', e => {
    // Do not move the button out from under a finger before pointerup.
    if (keyboard && !(e.target instanceof Element && e.target.closest('#go,#restart'))) hint(false);
  }, { signal });
  function play(resume?: T) {
    // Changing language in the confirmation remounts the title card.
    titleInput?.abort();
    keyboard = false;
    closeCard();
    start(resume);
  }
  el.querySelector<HTMLElement>('#go')!.onclick = () => play(saved ?? undefined);
  if (saved) el.querySelector<HTMLElement>('#restart')!.onclick = () => {
    confirmRestart(() => play());
  };
}

/** Only show numbers from the device log. Never use a saved string as markup. */
export function firstAnswers(log: Evidence[], rounds: readonly string[], questions: Question[]) {
  const entries = log.filter(e => e.kind === 'quiz');
  return rounds.map(round => {
    const pool = questions.filter(q => q.round === round);
    const first = entries.find(e => typeof e.data?.right === 'boolean' && pool.some(q => q.id === e.data?.question));
    const question = pool.find(q => q.id === first?.data?.question);
    return { caption: question?.caption[lang] ?? '', marks: first?.data?.right === true ? 2 : 0 };
  });
}

export function answerMarks(answers: ReturnType<typeof firstAnswers>) {
  const asked = answers.filter(a => a.caption);
  if (!asked.length) return '';
  return `<p class="marks">${t('press.marks')} <b>${asked.reduce((sum, a) => sum + a.marks, 0)} / ${asked.length * 2}</b></p>
      <ol class="answers">${asked.map(a => `<li>${a.caption}<b>${a.marks} / 2</b></li>`).join('')}</ol>`;
}

// In a two-page spread, leave the newspaper and actions in place.
function scrollNotebook(details: HTMLDetailsElement) {
  let drag: { id: number; y: number; top: number } | undefined;
  details.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || !details.open || e.button !== 0 || (e.target as Element).closest('summary,button')) return;
    drag = { id: e.pointerId, y: e.clientY, top: details.scrollTop };
    details.setPointerCapture(e.pointerId);
  });
  details.addEventListener('pointermove', e => {
    if (drag?.id === e.pointerId) details.scrollTop = drag.top + drag.y - e.clientY;
  });
  details.addEventListener('lostpointercapture', () => { drag = undefined; });
  details.ontoggle = () => {
    if (!details.open) details.scrollTop = 0;
    else if (!matchMedia('(min-aspect-ratio:6/5)').matches) details.scrollIntoView({ block: 'nearest' });
  };
}

export function wrap(id: string, complete: boolean, album: Album, answers: ReturnType<typeof firstAnswers>,
  html: string, again: () => void, press: () => void, expanded: boolean, takeCaptions: readonly string[] = []) {
  const reading = !!document.querySelector('#modal:not([hidden]) .newspaper.reading');
  const el = card(`${html}
    ${!complete ? `<button class="big" id="press">${t('wrap.ask')}</button>` : ''}
    <div class="wrap-actions"><button class="big ghost" id="again">${t('again')}</button>
      <button class="big ghost" id="scenes">${t('scenes')}</button></div>`);
  if (complete && album.prints.some(Boolean)) {
    el.classList.add('front-page');
    el.querySelector('.wrap-lead')!.prepend(album.paper(t(id + '.headline'), answers.map(a => a.caption), reading));
  }
  album.mount(el, takeCaptions);
  el.querySelector<HTMLElement>('#scenes')!.onclick = showScenes;
  el.querySelector<HTMLElement>('#again')!.onclick = () => { closeCard(); again(); };
  const details = el.querySelector<HTMLDetailsElement>('#notebook');
  if (details) {
    if (el.closest('.tabletop') && el.classList.contains('front-page')) scrollNotebook(details);
    else details.ontoggle = () => { if (details.open) details.scrollIntoView({ block: 'start' }); };
    details.open = expanded;
  }
  const button = el.querySelector<HTMLElement>('#press');
  if (button) button.onclick = press;
}
