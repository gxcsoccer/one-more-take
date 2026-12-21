import { lang, t, type Lang } from '../i18n';
import { $, closeCard } from './hud';
import type { counts, openBook } from './save';
import type { Evidence } from './evidence';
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
  nudge?: Text;
  why: Text;
}

/** Prefer the least recently answered question. Merely opening a card
 * cannot consume a question or skip it on the next visit. */
export function nextQuestion(questions: Question[], round: string, asked: string[]) {
  const pool = questions.filter(q => q.round === round);
  return pool.reduce((a, b) => asked.lastIndexOf(b.id) < asked.lastIndexOf(a.id) ? b : a);
}

/** Replay this question's misses by the stable English choice saved before
 * the demonstration. A revised key or a removed choice must stay out. */
export function missedOptions(q: Question, tries: readonly Pick<Evidence, 'data'>[] = []) {
  const missed = new Set<number>();
  for (const { data } of tries) {
    if (data?.question !== q.id || data.right !== false) continue;
    const i = q.options.findIndex(o => o.en === data.chose);
    if (i > 0) missed.add(i);
  }
  return missed;
}

type Result = 'asking' | 'acting' | 'retry' | 'photo';

/** Deal once per shoot, even if a reload recreates the card before the
 * first answer. Only the saved run and the bank IDs seed the shuffle. */
export function optionOrder(q: Question, run: number) {
  // Mix the full timestamp (including its high bits) and both IDs.
  let seed = 2166136261;
  const key = JSON.stringify([run, q.round, q.id]);
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = Math.floor((seed / 2 ** 32) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Keep the shuffled order and the first-try history independent of the language.
 * Never reveal the answer until the chosen action has actually finished. */
export function interview(q: Question, index: number, attempts: number, album: Album, on: {
  run: number;
  pose: (mood: Mood) => void;
  observe?: () => Text | undefined;
  lastChoice?: number;
  tries?: readonly Pick<Evidence, 'data'>[];
  record: (right: boolean, choice: string, attempt: number) => void;
  reveal: (right: boolean) => void;
  photo: () => Promise<string>;
  next: () => void;
  leave: () => void;
}) {
  const order = optionOrder(q, on.run);
  const answer = order.indexOf(0);
  const missed = missedOptions(q, on.tries);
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
      const crossed = missed.has(order[i]);
      b.disabled = busy || photo || crossed;
      b.classList.toggle('selected', i === chosen && busy);
      b.classList.toggle('wrong', crossed);
      b.querySelector('i')!.textContent = crossed ? '×' : busy && i !== chosen ? '…' : 'ABCD'[i];
    });
    el.querySelector<HTMLElement>('.opts')!.hidden = photo;
    el.querySelector<HTMLElement>('.press-result')!.hidden = !photo;
    el.querySelector('#why')!.textContent = photo ? q.why[lang] : '';
    next.textContent = t(index === 2 ? 'press.paper' : 'next');
    back.textContent = t(album.backLabel);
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
    if (state === 'acting' || state === 'photo' || missed.has(order[i])) return;
    const option = q.options[order[i]];
    chosen = i;
    state = 'acting';
    redraw();
    // Reloading mid-demonstration must not erase a first miss. Keep both
    // the audible and visible verdicts until after the demonstration.
    const right = i === answer;
    if (!right) on.record(false, option.en, ++attempts);
    try { await option.act?.(); }
    catch (error) {
      console.error(error);
      // A miss was saved before the act. Keep its cross even if the
      // demonstration failed. A failed correct act stays available.
      if (!right) missed.add(order[i]);
      state = attempts ? 'retry' : 'asking';
      redraw();
      return;
    }
    let print = '';
    if (right) {
      try { print = await on.photo(); }
      catch { /* The answer still stands if the browser disallows canvas reads. */ }
      on.record(true, option.en, ++attempts);
      if (print) album.add(index, print);
    }
    if (!right) missed.add(order[i]);
    on.reveal(right);
    state = right ? 'photo' : 'retry';
    redraw();
  }; });
  next.onclick = () => { if (state === 'photo') { el.remove(); on.next(); } };
  back.onclick = () => { if (state !== 'acting') { el.remove(); on.leave(); } };
  redraw();
  return { answer, redraw, get status() { return { id: q.id, state, attempts }; } };
}

/** Resume the same experiment after a wrong choice, including its last pose.
 * Only the first choice in each round counts towards the parent's marks. */
export function pressRound(id: string, n: number, rounds: readonly string[], bank: Question[], album: Album,
  run: number, stats: ReturnType<typeof counts>, book: Pick<ReturnType<typeof openBook>, 'forRun' | 'asked' | 'record'>,
  on: Pick<Parameters<typeof interview>[4], 'pose' | 'observe' | 'reveal' | 'next' | 'leave'> & {
    begin(id: string, lastChoice: number): void;
    play(choice: number): Promise<void> | void;
    checkpoint(): void;
    photo(id: string): Promise<string>;
  }) {
  const round = rounds[n];
  const tries = book.forRun(run).filter(e => e.kind === 'quiz' && e.data?.round === round);
  const q = bank.find(x => x.round === round && x.id === tries.at(-1)?.data?.question)
    ?? nextQuestion(bank, round, book.asked());
  const lastChoice = q.options.findIndex(o => o.en === tries.at(-1)?.data?.chose);
  on.begin(q.id, lastChoice);
  const options = q.options.map((o, i) => ({ ...o, act: () => on.play(i) }));
  return interview({ ...q, options }, n, tries.length, album, {
    ...on, run, lastChoice, tries,
    record(right, chose, attempt) {
      if (right) { stats.asked++; if (attempt === 1) stats.right++; }
      book.record({ run, shot: id + '-press', kind: 'quiz', objectives: q.objectives,
        data: { round, question: q.id, right, chose, attempt } });
      on.checkpoint();
    },
    photo: () => on.photo(q.id),
  });
}
