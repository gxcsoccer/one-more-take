import { counts, openBook } from '../../kit/save';
import type { Evidence } from '../../kit/evidence';
import { bank, rounds } from './questions';
import type { Take } from './model';
import type { CareTake } from './care';

export const questionLimit = 96;
export const ownQuestion = (value: string) => value.trim().slice(0, questionLimit).trim();
export const canAsk = (value: string, saved: string) => {
  const next = ownQuestion(value);
  return next !== saved && /\p{L}/u.test(next);
};

// Grey box: one tab, no checkpoint writes. Keep only the last question
// order between shoots, never an earlier child's text or photographs.
export function journalFor(run = 1, previous: string[] = []) {
  const data = openBook('plant', () => null, { getItem: () => null, setItem: () => {} });
  const book = { ...data, asked: () => [...previous, ...data.asked()] };
  const stats = counts();
  const history = () => book.forRun(run);
  const record = (entry: Omit<Evidence, 'run' | 'at' | 'level'>) => book.record({ ...entry, run });
  let question = '',
    draft = '';
  function save(value: string) {
    if (!canAsk(value, question)) return false;
    draft = question = ownQuestion(value);
    record({ kind: 'got-shot', shot: 'plant-question', objectives: ['P02'], data: { text: question } });
    return true;
  }
  function film(movie: Take | CareTake, attempt: number) {
    const e = movie.entry;
    const take = stats.shots + 1;
    const shot = 'plant-' + e.level;
    stats.shots++;
    if (attempt === 1 && e.passed) stats.first++;
    if (e.level === 7) {
      record({
        shot,
        kind: 'take',
        objectives: ['P02'],
        data: { take, level: 7, attempt, result: e.verdict, plan: JSON.stringify(e.plan) },
      });
      // The observations and a question are separate pieces of P02 evidence.
      for (const note of e.notes)
        record({ shot: 'plant-day-' + note.day, kind: 'got-shot', objectives: ['P02'], data: { take, attempt, ...note } });
    } else
      record({
        shot,
        kind: 'take',
        objectives: ['P01'],
        data: {
          take,
          level: e.level,
          attempt,
          result: e.verdict,
          foot: e.foot,
          trunk: e.trunk,
          crown: e.crown,
          held: e.held,
          absorbed: e.absorbed,
          carried: e.carried,
          supported: e.supported,
          lit: e.lit,
          madeFood: e.madeFood,
        },
      });
  }
  function answers() {
    const entries = history().filter(e => e.kind === 'quiz');
    return rounds.map(round => {
      const tries = entries.filter(e => e.data?.round === round);
      const first = tries[0]?.data;
      const q = bank.find(q => q.id === first?.question);
      const option = q?.options.find(o => o.en === first?.chose);
      return {
        round,
        q,
        option,
        count: tries.length,
        marks: first?.right === true ? 2 : 0,
        solved: tries.some(e => e.data?.right === true),
      };
    });
  }
  function nextRun(): Return {
    return journalFor(run + 1, [...new Set(book.asked().reverse())].reverse());
  }
  const session = {
    book,
    run,
    stats,
    answers,
    history,
    film,
    nextRun,
    save,
    get question() {
      return question;
    },
    get draft() {
      return draft;
    },
    set draft(s: string) {
      draft = s;
    },
  };
  type Return = typeof session;
  return session;
}
export type Journal = ReturnType<typeof journalFor>;
