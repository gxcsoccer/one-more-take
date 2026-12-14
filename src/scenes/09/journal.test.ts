import { describe, it, expect } from 'vitest';
import { nextQuestion } from '../../kit/quiz';
import { evidenceFrame, observe, planDays, type Aim } from './care';
import { bloopers, diary, line } from './copy';
import { journalFor, questionLimit } from './journal';
import { fit, setup, take } from './model';
import { opening, curtainUp } from './opening';
import { bank, drinks, observation, orderings, pairs, rounds, spotlights, treatment } from './questions';
import { outtake } from './roll';
import { silhouette } from './silhouettes';
import { comparison } from './comparison';

function schedule(...plan: Aim[]) {
  const c = planDays();
  c.scheduled.fill(true);
  c.plan = plan;
  return { c, shot: observe(c)! };
}
describe('rehearsal, retakes and the contact sheet', () => {
  it('calls each trial on a rehearsal-only part and holds a line until the trial changes', () => {
    const play = opening();
    const t = [3.49, 6.44, 8.48];
    expect(t.map(n => play(n).step)).toEqual([0, 1, 2]);
    expect(play(6.44).frame?.entry).toMatchObject({ foot: 'bolt', held: true, absorbed: false, madeFood: false });
    expect(setup(1).tray).not.toContain('bolt');
    expect(play(curtainUp).frame).toBeUndefined();
    const b = setup(1);
    fit(b, 'roots', 'foot');
    const shot = take(b)!;
    expect(line(b, shot.frame(4.31), undefined, true)).toMatch(/minerals/);
    expect(line(b, shot.frame(4.31))).not.toMatch(/minerals/);
    expect(new Set([7.8, 9.4, 11.42, 13.86].map(t => line(b, shot.frame(t)))).size).toBe(1);
    const pole = setup(2);
    fit(pole, 'steel', 'trunk');
    expect(line(pole, take(pole)!.frame(5.61), undefined, true)).not.toMatch(/minerals/);
  });
  it('records each care day separately and accepts only an explicit question', () => {
    const j = journalFor();
    j.draft = 'Where did the water go?';
    const { shot } = schedule({ can: 'soil' }, { lamp: 'face' }, { screen: 'left' });
    j.film(shot, 1);
    expect(j.history().map(e => e.shot)).toEqual(['plant-7', 'plant-day-1', 'plant-day-2', 'plant-day-3']);
    expect(j.history().every(e => e.objectives.join() === 'P02')).toBe(true);
    expect(j.history()[2].data).toMatchObject({ water: 'none', light: 'face', wet: true });
    expect(diary(shot.entry.notes[1])).toMatch(/Soil still damp.*Face lit, leaves in shade/);
    expect(j.question).toBe('');
    expect(j.save('123 ?')).toBe(false);
    expect(j.save(j.draft)).toBe(true);
    expect(j.save(' ' + j.draft + ' ')).toBe(false);
    expect(j.history().at(-1)).toMatchObject({ shot: 'plant-question', data: { text: j.question } });
    expect(j.save('光'.repeat(200))).toBe(true);
    expect(j.question.length).toBe(questionLimit);
    const next = j.nextRun();
    expect(next.history()).toEqual([]);
    expect([next.question, next.draft]).toEqual(['', '']);
  });
  it('preserves the actual pose and failed plan after the props change', () => {
    const b = setup(6);
    const film = take(b)!;
    const first = outtake(film, b)!;
    fit(b, 'short', 'trunk');
    fit(b, 'small', 'crown');
    expect(first.board.fit).toMatchObject({ trunk: 'stem' });
    expect(first.shot.frame(first.at).entry.verdict).toBe('buckled');
    expect(outtake(take(b)!, b)).toBeUndefined();
    const { c, shot } = schedule({}, { can: 'leaf', lamp: 'leaf' }, { screen: 'left' });
    const slip = outtake(shot, c)!;
    c.plan[1].can = 'soil';
    expect(slip.key).toBe('slip');
    if (slip.board.level !== 7 || slip.shot.kind !== 'care') throw Error('missing care clip');
    expect(slip.board.plan[1].can).toBe('leaf');
    expect(slip.shot.frame(slip.at).slip).toBeGreaterThan(0.9);
    expect(evidenceFrame(shot)).toMatchObject({ day: 2, aim: { can: 'leaf' } });
    expect(evidenceFrame(shot)!.slip).toBeGreaterThan(0.9);
    expect(evidenceFrame(schedule({ can: 'soil' }, { lamp: 'leaf' }, { screen: 'right' }).shot)!.wind).toBeGreaterThan(0.9);
    const dry = schedule({}, {}, { can: 'soil' });
    expect(outtake(dry.shot, dry.c)?.key).toBe('parched');
    expect(bloopers).toHaveLength(15);
    expect(new Set(bloopers.map(key => silhouette(key).art)).size).toBe(15);
  });
});
describe('the press shoot', () => {
  it('keeps four bilingual actions for every question, with the first action correct', () => {
    for (const q of bank) {
      expect(q.options).toHaveLength(4);
      for (const language of ['zh', 'en'] as const) {
        expect(new Set(q.options.map(o => o[language])).size).toBe(4);
        for (const i of [1, 2, 3]) expect(observation(q.id, i)?.[language]).toBeTruthy();
      }
    }
    expect([orderings[0], pairs[0]]).toEqual(['RQP', 'RQ']);
    expect(spotlights[0]).toEqual({ lamp: 'leaf' });
    expect(drinks[0]).toEqual({ can: 'soil' });
    expect(rounds.map(r => nextQuestion(bank, r, []).objectives)).toEqual([['P01'], ['P01', 'P02'], ['I01']]);
  });
  it('stores a confounded first choice even after the child retries, then rotates only attempted questions', () => {
    const j = journalFor();
    const choice = (id: string, i: number, attempt = 1) => {
      const q = bank.find(q => q.id === id)!;
      j.book.record({
        kind: 'quiz',
        shot: 'plant-press',
        run: j.run,
        objectives: q.objectives,
        data: { round: q.round, question: q.id, chose: q.options[i].en, right: i === 0, attempt },
      });
    };
    choice('plant-route', 0);
    choice('plant-compare', 2);
    choice('plant-compare', 0, 2);
    expect(j.answers().map(r => [r.marks, r.count, r.solved])).toEqual([
      [2, 1, true],
      [0, 0, false],
      [0, 2, true],
    ]);
    expect(j.answers()[2].option?.en).toBe('No water, in the dark');
    const next = j.nextRun();
    expect(next.history()).toHaveLength(0);
    expect(rounds.map(r => nextQuestion(bank, r, next.book.asked()).id)).toEqual([
      'plant-support',
      'plant-spotlight',
      'plant-compare',
    ]);
  });
  it('rewinds two identical models and shows droop for both dry choices without confusing that with a fair test', () => {
    expect(comparison(-1, 0.31)).toMatchObject({ rewind: true, dry: 1 });
    expect(comparison(-1, 2)).toMatchObject({ rewind: false, dry: 0, pale: 0, wet: 1 });
    expect(treatment.map((_, i) => comparison(i, 4.11)).map(f => [f.day, f.wet, f.dry, f.pale])).toEqual([
      [3, 0, 1, 0],
      [3, 1, 0, 1],
      [3, 0, 1, 1],
      [3, 1, 0, 0],
    ]);
    expect(observation('plant-compare', 2)?.zh).toBe('两样都变了，就说不清是哪一样让它垂头的。');
  });
});
