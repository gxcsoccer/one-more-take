import { describe, expect, it } from 'vitest';
import { dt } from '../../sim/body';
import { Film } from './film';
import { closeUp } from './insert';
import { organs } from './meal';
import { Trial } from './trial';
import { bank, choices } from './questions';
import { beginPlan, book, decode, done, fresh, restore, save, status, type Save } from './progress';
import type { Print } from './photo';

const image = 'data:image/jpeg;base64,/9j/2Q==';
function resume(s: Save, f: Film, roll: Print[] = []) {
  save(s, f, roll);
  const data = decode(JSON.parse(JSON.stringify(book.checkpoint)));
  expect(data).toEqual(s);
  const next = new Film();
  restore(data!, next);
  return next;
}
function firstGrains(chews: number, amount: number) {
  const m = closeUp('small', undefined, chews);
  m.brush(amount);
  for (let i = 0; i < 8 / dt; i++) m.step();
  return m;
}
function expose(f: Film) {
  const shot = f.expose()!;
  const item = { ...shot, image };
  f.develop();
  return item;
}

describe('The working inserts and the two negatives', () => {
  it('reaches each part by feeding the same kind of biscuit, silently and without answering', () => {
    for (const part of organs) {
      const events: string[] = [];
      const m = closeUp(part, (v) => events.push(v));
      expect(m.part).toBe(part);
      expect(m.inTransit).toBe(false);
      expect(events).toHaveLength(0);
      expect(m.proof || m.waterProof).toBe(false);
      if (part === 'large') expect(m.left).toBe(5);
    }
  });
  it('performs all twelve choices and holds a real final pose for the press', () => {
    const answers = ['gullet', 'small', 'large'];
    expect(bank).toHaveLength(3);
    expect(choices[2]).not.toContain('small');
    expect(bank[2].ask.zh).toContain('未消化的食物');
    expect(bank[2].ask.en).toContain('undigested food');
    expect(bank[2].why.en).toContain('small intestine');
    for (const [n, row] of choices.entries()) {
      expect(row[0]).toBe(answers[n]);
      expect(new Set(row).size).toBe(4);
      const question = bank[n];
      for (const words of [question.ask, question.why, question.caption, question.nudge, ...question.options]) {
        expect(words?.zh).toBeTruthy();
        expect(words?.en).toBeTruthy();
      }
      for (const part of row) {
        const t = new Trial(part);
        t.start();
        for (let i = 0; i < 6 / dt; i++) t.step();
        const m = t.film.food;
        expect(t.finished, part).toBe(true);
        expect(m.part).toBe(part);
        expect(t.film.lens).toBe(part);
        expect(t.age).toBeGreaterThan(2);
        if (part === 'gullet') expect(m.down).toBeCloseTo(0.79, 2);
        if (part === 'mouth') expect(m.ready).toBe(true);
        if (part === 'stomach') expect(m.stomach.smooth).toBe(true);
        if (part === 'small') expect(m.small.count).toBeGreaterThanOrEqual(2);
        if (part === 'large') expect(m.waterProof).toBe(true);
        const time = m.time;
        t.step();
        expect(m.time).toBe(time);
      }
    }
  });
  it('a single gold bead stays in the first picture across reload for coarse and fine bites', () => {
    for (const chews of [4, 5, 6]) {
      const s = fresh(chews);
      s.bites = 1;
      let f = new Film();
      f.food = firstGrains(chews, 1);
      f.enter('rolling');
      f.choose('small');
      const first = expose(f);
      expect(first.hit).toBe(true);
      f = resume(s, f, [first]);
      expect(f.mode).toBe('page');
      expect(f.firstPhoto).toBe(true);
      expect(done(s)).toBe(1);
      f.dismiss();
      f = resume(s, f, [first]);
      expect(f.mode).toBe('second');
      expect(f.food.small.total).toBe(chews + 1);
      expect(f.food.small.count).toBe(chews + 1);
      expect(f.food.loose).toBe(0);
      expect(f.food.cores).toBe(6 - chews);
      expect(f.need).toBe('large');
      expect(s.prints[0].grains).toBe(1);
      expect(s.prints[0].image).toBe(image);
      expect(f.action()).toBe(true);
      for (let i = 0; i < 12 / dt; i++) f.step(dt);
      expect(f.food.part).toBe('large');
      expect(f.food.left).toBe(5);
      const early = expose(f);
      expect(early.hit).toBe(false);
      f = resume(s, f, [first, early]);
      expect(f.exposures).toBe(2);
      expect(f.expose()).toBeUndefined();
      f.dismiss();
      expect([f.mode, f.wave, f.need, f.exposures]).toEqual(['rolling', 2, 'large', 1]);
      f = resume(s, f, [first]);
      expect(f.food.loose).toBe(0);
      expect(f.food.cores).toBe(6 - chews);
      expect(f.food.small.count).toBe(chews + 1);
      expect([s.bites, s.wave, done(s), f.food.left, f.food.eaten]).toEqual([1, 2, 1, 5, chews]);
      expect(f.action()).toBe(true);
      expect(f.food.part).toBe('large');
      expect(f.roll[0]).toMatchObject({ grains: 1, hit: true });
    }
  });
  it.each([4, 5, 6])(
    'keeps a one-grain exposure and absorbs the whole supply at any frame rate after %i chews',
    (chews) => {
      for (const ticks of [[1 / 30], [1 / 60], [1 / 240], [1 / 120, 1 / 40, 1 / 60, 1 / 24, 1 / 120]]) {
        const f = new Film();
        f.food = closeUp('small', undefined, chews);
        f.enter('rolling');
        f.choose('small');
        const advance = (seconds: number) => {
          let i = 0;
          while (seconds > 1e-8) {
            const step = Math.min(seconds, ticks[i++ % ticks.length]);
            f.step(step);
            seconds -= step;
          }
        };
        f.food.brush(1);
        advance(3.6);
        const first = expose(f);
        expect([first.hit, first.grains]).toEqual([true, 1]);
        f.openPrint();
        advance(1.2);
        expect(f.need).toBe('small');
        expect(f.food.loose).toBeGreaterThan(0);
        expect(f.food.flush).toBe(0);
        advance(4.1);
        expect(f.need).toBe('small');
        expect(f.food.small.count).toBe(chews + 1);
        advance(3);
        expect(f.mode).toBe('page');
        expect([f.need, f.food.loose, f.food.cores, f.lastPrint?.grains]).toEqual(['large', 0, 6 - chews, 1]);
      }
    }
  );

  it('keeps the spare gold photo on reload during the flash, then reuses the empty slot for water', () => {
    const s = fresh(28);
    s.bites = 1;
    let f = new Film();
    f.enter('rolling');
    f.rewindGold(6);
    const waste = expose(f);
    f.openPrint();
    for (let i = 0; i < 6 / dt; i++) f.step(dt);
    f.keepShooting();
    f.food = firstGrains(6, 2);
    f.choose('small');
    const gold = { ...expose(f), image: 'data:image/jpeg;base64,/9j/Af/Z' };
    expect([gold.number, gold.hit, f.waste]).toEqual([2, true, false]);
    f = resume(s, f, [waste, gold]);
    expect([f.firstPhoto, done(s), s.chews]).toEqual([true, 1, 6]);
    f.dismiss();
    const kept = { ...gold, number: 1 };
    f = resume(s, f, [kept]);
    expect(f.mode).toBe('second');
    f.action();
    f.food.brush(5);
    for (let i = 0; i < 8 / dt; i++) f.step(dt);
    const water = expose(f);
    f = resume(s, f, [kept, water]);
    expect(f.won).toBe(true);
    f.dismiss();
    resume(s, f);
    expect(s.pair).toEqual([gold.image, water.image]);
  });
  it('keeps the two hand-shot photographs through a new strip and a reload during the final flash', () => {
    const s = fresh(27);
    const gold = { part: 'small', brief: 'gold', number: 1, grains: 3, hit: true, image } as const;
    const water = {
      part: 'large',
      brief: 'water',
      number: 2,
      grains: 5,
      hit: true,
      image: 'data:image/jpeg;base64,/9j/Af/Z',
    } as const;
    s.bites = 1;
    let f = new Film();
    f.wave = 2;
    f.enter('page');
    f = resume(s, f, [gold, water]);
    expect(f.won).toBe(true);
    f.dismiss();
    f = resume(s, f);
    expect(s.pair).toEqual([gold.image, water.image]);
    expect(s.prints).toEqual([]);
    f.place('gold', 'small');
    f.place('water', 'large');
    expect(f.action()).toBe(true);
    expect(beginPlan(s, f.pins)).toBe(true);
    const strip: Print[] = [];
    for (let i = 0; i < 70 * 30 && f.mode === 'auto'; i++) {
      f.step(1 / 30);
      if (f.pending) strip.push(expose(f));
    }
    expect(f.mode).toBe('flash');
    f = resume(s, f, strip);
    expect(f.mode).toBe('page');
    expect(done(s)).toBe(3);
    f.dismiss();
    f = resume(s, f);
    expect(f.mode).toBe('press');
    expect(s.pair).toEqual([gold.image, water.image]);
    expect(s.first).toEqual({ gold: 'small', water: 'large' });
  });
  it('keeps the two first pins even if a later performance was interrupted', () => {
    const s = fresh(12);
    s.bites = 1;
    let f = new Film();
    f.wave = 3;
    f.enter('plan');
    f.place('water', 'gullet');
    f = resume(s, f);
    expect(f.selected).toBe('gold');
    f.place('gold', 'small');
    expect(f.action()).toBe(true);
    expect(beginPlan(s, f.pins)).toBe(true);
    f = resume(s, f);
    expect(f.mode).toBe('plan');
    f.place('water', 'large');
    f = resume(s, f);
    expect(f.pins).toEqual({ gold: 'small', water: 'large' });
    expect(f.first).toEqual({ gold: 'small', water: 'gullet' });
    expect(done(s)).toBe(2);
  });
  it('resumes a started take from the clap and retakes there even after an outtake and reload', () => {
    for (const part of ['mouth', 'gullet', 'stomach', 'small'] as const) {
      const s = fresh(58);
      let f = new Film();
      f.enter('ready');
      const m = closeUp(part, undefined, 5);
      f.food = m;
      if (part === 'mouth') m.chew();
      if (part === 'gullet') m.squeeze(false, 0.35);
      if (part === 'stomach') m.slosh();
      for (let i = 0; i < 1 / dt; i++) m.step();
      const before = [m.part, m.eaten, m.stomach.progress, m.small?.count];
      const check = () => {
        expect([f.need, f.food.eaten, f.food.stomach.progress, f.food.small?.count]).toEqual(before);
        expect(f.food.down).toBeCloseTo(m.down);
        expect([f.mode, f.lens, f.exposures]).toEqual(['rolling', part, 0]);
      };
      f.action();
      s.bites++;
      check();
      f = resume(s, f);
      check();
      f.rewindGold(5);
      const miss = expose(f);
      f = resume(s, f, [miss]);
      f.dismiss();
      check();
      f = resume(s, f);
      check();
    }
  });
  it('keeps the proof that was visible at the clap without printing it or spending a frame', () => {
    const s = fresh(59);
    let f = new Film();
    f.enter('ready');
    f.food = firstGrains(5, 2);
    f.action();
    s.bites++;
    f = resume(s, f);
    expect([f.need, f.food.small.count, f.shutterLit, f.exposures, done(s)]).toEqual(['small', 2, true, 0, 0]);
    expect(expose(f)).toMatchObject({ hit: true, number: 1, grains: 2 });
    for (const start of [
      { part: 'large', chews: 4 },
      { part: 'gullet', chews: 3, down: 0.4 },
      { part: 'gullet', chews: 5, down: -1 },
      { part: 'stomach', chews: 5, flow: Infinity },
      { part: 'small', chews: 5, grains: 7 },
      { part: 'mouth', chews: 7 },
    ])
      expect(decode({ ...s, start })).toBeNull();
  });
  it('restores exploration, a raised slate, a first clap and a spent frame without extra shots', () => {
    const s = fresh(35);
    let f = resume(s, new Film());
    expect(f.mode).toBe('toy');
    expect(status()).toEqual({ done: 0, total: 3 });
    f.enter('ready');
    f = resume(s, f);
    expect(f.slate).toBe(true);
    expect(f.action()).toBe(true);
    s.bites++;
    f = resume(s, f);
    expect(f.mode).toBe('rolling');
    expect(f.exposures).toBe(0);
    expect(f.expose()).toBeUndefined();
    f.rewindGold(5);
    f.slot = 1;
    const miss = expose(f);
    f = resume(s, f, [miss]);
    expect([f.mode, f.burped, f.waste]).toEqual(['page', true, false]);
    f.keepShooting();
    expect([f.mode, f.slot, f.need, f.food.eaten]).toEqual(['rolling', 0, 'small', 5]);
    f = resume(s, f, [miss]);
    expect([f.mode, f.exposures]).toEqual(['page', 1]);
    f.keepShooting();
    const next = expose(f);
    f = resume(s, f, [miss, next]);
    expect([f.mode, f.exposures]).toEqual(['page', 2]);
    f.keepShooting();
    expect(f.mode).toBe('page');
    f.dismiss();
    expect(resume(s, f).mode).toBe('rolling');
    expect(status()?.done).toBe(0);
  });

  it.each([0, 1, 2])('keeps a correct first plan after an interruption with %i exposures', (cut) => {
    const s = fresh(41 + cut);
    s.bites = 1;
    let f = new Film();
    f.wave = 3;
    f.enter('plan');
    f.place('gold', 'small');
    f.place('water', 'large');
    expect(f.action()).toBe(true);
    expect(beginPlan(s, f.pins)).toBe(true);
    const interrupted: Print[] = [];
    for (let i = 0; i < 16 * 30 && interrupted.length < cut; i++) {
      f.step(1 / 30);
      if (f.pending) interrupted.push(expose(f));
    }
    expect(interrupted).toHaveLength(cut);
    f = resume(s, f, interrupted);
    expect([f.mode, f.exposures, done(s)]).toEqual(['plan', 0, 2]);
    expect(f.action()).toBe(true);
    expect(beginPlan(s, f.pins)).toBe(false);
    const strip: Print[] = [];
    for (let i = 0; i < 16 * 30 && f.mode === 'auto'; i++) {
      f.step(1 / 30);
      if (f.pending) strip.push(expose(f));
    }
    f = resume(s, f, strip);
    expect([f.mode, s.takes, s.stats.shots, s.stats.first]).toEqual(['page', 1, 1, 1]);
    expect(s.pendingPlan).toBeUndefined();
    expect(status()).toEqual({ done: 3, total: 3 });
    f.dismiss();
    f = resume(s, f);
    expect(f.mode).toBe('press');
    s.stats.asked = 3;
    s.stats.right = 2;
    f.enter('wrap');
    f = resume(s, f);
    expect([f.mode, done(s), s.stats.right]).toEqual(['wrap', 3, 2]);
    const again = fresh(s.run + 1);
    f = resume(again, new Film());
    expect([f.mode, f.first, f.exposures, again.stats.asked]).toEqual(['toy', undefined, 0, 0]);
    expect(status()).toEqual({ done: 0, total: 3 });
  });

  it('counts a changed plan and a resubmission after a developed miss', () => {
    const s = fresh(74);
    s.bites = 1;
    let f = new Film();
    f.wave = 3;
    f.enter('plan');
    f.place('gold', 'stomach');
    f.place('water', 'small');
    f.action();
    expect(beginPlan(s, f.pins)).toBe(true);
    f = resume(s, f);
    f.place('water', 'large');
    f = resume(s, f);
    f.action();
    expect(beginPlan(s, f.pins)).toBe(true);
    const strip: Print[] = [];
    for (let i = 0; i < 16 * 30 && f.mode === 'auto'; i++) {
      f.step(1 / 30);
      if (f.pending) strip.push(expose(f));
    }
    f = resume(s, f, strip);
    expect([f.mode, s.takes, s.stats.first]).toEqual(['page', 2, 0]);
    f.dismiss();
    f = resume(s, f);
    expect(f.tilted).toEqual({ gold: 'stomach' });
    f.action();
    expect(beginPlan(s, f.pins)).toBe(true);
    expect(s.takes).toBe(3);
    expect(s.first).toEqual({ gold: 'stomach', water: 'small' });
  });

  it('uses the full supply even when a legacy checkpoint recorded one stroke', () => {
    const s = fresh(82);
    const saved = decode({
      ...s,
      bites: 1,
      reel: 'second',
      wave: 2,
      crossed: 1,
      chews: 6,
      prints: [{ part: 'small', brief: 'gold', hit: true, number: 1, image, grains: 1 }],
    });
    expect(saved).toBeTruthy();
    const f = new Film();
    restore(saved!, f);
    expect([f.need, f.food.small.count, f.food.loose, f.roll[0].grains]).toEqual(['large', 7, 0, 1]);
  });

  it('rejects impossible shots, foreign image sources and unearned press pages', () => {
    const base = fresh(5);
    const one = {
      ...base,
      bites: 1,
      reel: 'page',
      prints: [{ part: 'small', brief: 'gold', grains: 1, number: 1, hit: true, image }],
    };
    expect(decode(one)).toEqual(one);
    for (const change of [
      { grains: 0 },
      { slot: 2 },
      { part: 'mouth' },
      { part: 'end' },
      { hit: false },
      { number: 2 },
      { image: 'https://example.com/other.jpg' },
    ]) {
      expect(decode({ ...one, prints: [{ ...one.prints[0], ...change }] })).toBeNull();
    }
    for (const change of [
      { reel: 'page' },
      { wave: 3, reel: 'press' },
      { wave: 2, reel: 'second' },
      { pins: { gold: 'fake' } },
      { pins: [] },
      { stats: { ...base.stats, right: 1 } },
      { first: { gold: 'mouth' } },
      { reel: 'wrap' },
      { prints: [null] },
      { chews: 1e9 },
      { tilted: { gold: 'small' } },
      { crossed: 12 },
      { pendingPlan: { gold: 'small', water: 'large' } },
    ]) {
      expect(decode({ ...base, ...change })).toBeNull();
    }
  });
});
