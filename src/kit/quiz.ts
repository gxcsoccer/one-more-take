import { lang, t, type Lang } from '../i18n';
import { $, closeCard } from './hud';
import type { Album } from './album';
import type { Mood } from './props/reporters';

type Text = Record<Lang, string>;
export interface Question {
  id: string;
  round: string;
  objectives: string[];
  ask: Text;
  caption: Text;
  /** The first entry is the key. Shuffle just the display order. */
  options: (Text & { act?: () => Promise<void> | void })[];
  why: Text;
}

/** Prefer the least recently answered question. Merely opening a card
 * cannot consume a question or skip it on the next visit. */
export function nextQuestion(questions: Question[], round: string, asked: string[]) {
  const pool = questions.filter(q => q.round === round);
  return pool.reduce((a, b) => asked.lastIndexOf(b.id) < asked.lastIndexOf(a.id) ? b : a);
}

type Result = 'asking' | 'acting' | 'retry' | 'photo';

/** Keep the shuffled order and the first-try history independent of the language.
 * Never reveal the answer until the chosen action has actually finished. */
export function interview(q: Question, index: number, attempts: number, album: Album, on: {
  pose: (mood: Mood) => void;
  observe?: () => Text | undefined;
  lastChoice?: number;
  record: (right: boolean, choice: string, attempt: number) => void;
  reveal: (right: boolean) => void;
  photo: () => Promise<string>;
  next: () => void;
  leave: () => void;
}) {
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const answer = order.indexOf(0);
  let state: Result = attempts ? 'retry' : 'asking', chosen = order.indexOf(on.lastChoice ?? -1);
  closeCard();
  $('modal').replaceChildren();
  const el = document.createElement('section');
  el.id = 'interview';
  el.innerHTML = `<div class="film"></div>
    <div class="speech" aria-live="polite"><b></b><h2></h2><p class="observation" hidden></p></div>
    <div class="opts">${order.map((_, i) =>
      `<button data-i="${i}"><i>${'ABCD'[i]}</i><span></span></button>`).join('')}</div>
    <div class="press-result" hidden><p id="why"></p><button class="big" id="go"></button></div>`;
  $('hud').append(el);
  const buttons = [...el.querySelectorAll<HTMLButtonElement>('.opts button')];
  const next = el.querySelector<HTMLButtonElement>('#go')!;
  const film = el.querySelector<HTMLElement>('.film')!;
  const back = document.createElement('button');
  back.className = 'press-back';
  el.appendChild(back);
  function redraw() {
    const photo = state === 'photo', busy = state === 'acting';
    el.dataset.state = state;
    el.querySelector('.speech b')!.textContent = t(({ asking: 'press', acting: 'press.rolling', retry: 'press.retry', photo: 'press.photo' })[state], { n: index + 1 });
    const observed = el.querySelector<HTMLElement>('.observation')!;
    const note = state === 'retry' ? on.observe?.() : undefined;
    observed.textContent = note?.[lang] ?? '';
    observed.hidden = !note;
    const question = el.querySelector('h2')!;
    question.textContent = photo ? t('right') : q.ask[lang];
    question.classList.toggle('multiline', !photo && q.ask[lang].includes('\n'));
    buttons.forEach((b, i) => {
      b.querySelector('span')!.textContent = q.options[order[i]][lang];
      b.disabled = busy || photo;
      b.classList.toggle('selected', i === chosen && busy);
      b.classList.toggle('wrong', i === chosen && state === 'retry');
      b.querySelector('i')!.textContent = i === chosen && state === 'retry' ? '×' : 'ABCD'[i];
    });
    el.querySelector<HTMLElement>('.opts')!.hidden = photo;
    el.querySelector<HTMLElement>('.press-result')!.hidden = !photo;
    el.querySelector('#why')!.textContent = photo ? q.why[lang] : '';
    next.textContent = t(index === 2 ? 'press.paper' : 'next');
    back.textContent = t('press.back');
    back.hidden = busy || photo;
    film.hidden = !album.prints.some(Boolean);
    album.prints.forEach((src, i) => {
      const slot = film.children[i];
      if (!slot) film.appendChild(document.createElement('span'));
      if (!src) return;
      const img = slot instanceof HTMLImageElement ? slot : new Image();
      img.alt = t('press.photo', { n: i + 1 });
      if (img !== slot) { img.src = src; film.children[i].replaceWith(img); }
    });
    on.pose(photo ? 'pleased' : state === 'retry' ? 'puzzled' : busy ? 'idle' : 'asking');
  }
  buttons.forEach((button, i) => { button.onclick = async () => {
    if (state === 'acting' || state === 'photo') return;
    const option = q.options[order[i]];
    chosen = i;
    state = 'acting';
    redraw();
    // Reloading mid-demonstration must not erase a first miss. Keep both
    // the audible and visible verdicts until after the demonstration.
    const right = i === answer;
    if (!right) on.record(false, option.en, ++attempts);
    try { await option.act?.(); }
    catch (error) { console.error(error); state = attempts ? 'retry' : 'asking'; redraw(); return; }
    let print = '';
    if (right) {
      try { print = await on.photo(); }
      catch { /* The answer still stands if the browser disallows canvas reads. */ }
      on.record(true, option.en, ++attempts);
      if (print) album.add(index, print);
    }
    on.reveal(right);
    state = right ? 'photo' : 'retry';
    redraw();
  }; });
  next.onclick = () => { if (state === 'photo') { el.remove(); on.next(); } };
  back.onclick = () => { if (state !== 'acting') { el.remove(); on.leave(); } };
  redraw();
  return { answer, redraw, get status() { return { id: q.id, state, attempts }; } };
}
