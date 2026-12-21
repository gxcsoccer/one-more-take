import { expect, it, vi } from 'vitest';
import { guidanceClock } from '../../kit/guidance';
import { cutting } from './continuity';
import { book, checkpoint, fresh } from './progress';
import { interviewSet, ShootDays } from './shoot';
import { CloseUp } from './take';
import { previousDay } from './test-plant';

function night(run: number) {
  const film = { ...fresh(run), done: 1, plant: previousDay() };
  const add = vi.fn();
  const shoot = new ShootDays(film, { add });
  const c = new CloseUp(2, film.plant);
  return { shoot, c, film, add };
}

it('holds on the empty flower after the fade, then gives the full minute and skips the insert on a retake', () => {
  const { shoot } = night(201);
  const c = shoot.actor(2);
  let active = 0;
  c.guide = {
    get time() {
      return active;
    },
    get idle() {
      return active;
    },
    progress() {},
  };
  const pass = (delta: number) => {
    active += delta;
    shoot.update('live', c, Math.min(0.12, delta), false);
  };
  shoot.change = { from: 1, age: 1.14 };
  while (shoot.change) pass(0.25);
  active += 0.85;
  shoot.update('live', c, 0.12, false, true);
  pass(1.99);
  expect(shoot.ringCloseUp).toBe(1);
  expect(c.flowerGoal?.filled).toBe(0);
  expect(c.night!.clock).toBe(0);
  pass(0.43);
  expect(shoot.ringCloseUp).toBeCloseTo(0.5, 1);
  pass(0);
  expect(shoot.ringCloseUp).toBeCloseTo(0.5, 1);
  pass(0.44);
  expect(shoot.ringCloseUp).toBe(0);
  expect(c.night!.clock).toBe(0);
  pass(2.94);
  expect(c.night!.attached).toBe(false);
  pass(0.04);
  expect(c.night!.clock).toBeCloseTo(2.98);
  expect(c.night!.attached).toBe(true);
  expect(shoot.clap(c, true)).toBeInstanceOf(CloseUp);
  expect(shoot.ringCloseUp).toBe(0);
});

it.each([1 / 30, 0.25, 0.73])('uses one minute of running time with %s s paints and a held hand', (step) => {
  const { c, shoot } = night(200);
  let active = 0;
  c.guide = {
    get time() {
      return active;
    },
    get idle() {
      return active;
    },
    progress() {},
  };
  function pass(n: number, held = false) {
    const until = active + n;
    while (active < until) {
      const delta = Math.min(step, until - active);
      active += delta;
      shoot.update('live', c, Math.min(delta, 0.12), held);
    }
  }
  pass(19.5);
  pass(8.7, true);
  expect(c.night!.clock).toBeCloseTo(19.5);
  expect(c.night!.braked).toBe(true);
  pass(40.42);
  expect(c.night!.braked).toBe(false);
  expect(c.tally).toBeUndefined();
  pass(0.11);
  expect(c.night!.clock).toBeCloseTo(60.03);
  expect(c.tally?.slot).toBe(0);
  expect(c.night!.afterDark).toBe(true);
});
it.each([0.04, 0.31, 0.83])('keeps a night exposure at twelve active seconds with %ss renders', (step) => {
  const { c, shoot, film } = night(294);
  const move = (role: 'stem' | 'kink', dx: number, dy: number) => {
    c.down(role, { x: 0, y: 0 });
    const q = c.grip!.anchor;
    c.drag({ x: dx, y: dy }, { x: q.x + dx, y: q.y + dy });
    c.up();
  };
  for (let i = 0; i < 240; i++) c.update(1 / 60, false);
  move('kink', -64, 0);
  for (let i = 0; i < 3600; i++) c.update(1 / 60, false);
  move('stem', 0, -234);
  expect(c.shootable).toBe(true);
  c.down('camera', { x: 0, y: 0 });
  c.up();
  let active = 0;
  c.guide = {
    get time() {
      return active;
    },
    idle: 0,
    progress() {},
  };
  const before = c.plant.store;
  const pass = (until: number) => {
    while (active < until) {
      const delta = Math.min(until - active, step);
      active += delta;
      shoot.update('live', c, Math.min(delta, 0.12), false);
    }
  };
  pass(11.92);
  expect(c.photo).toBeUndefined();
  expect(c.night!.paper).toBeGreaterThan(0.9);
  expect(c.plant.store).toBeCloseTo(before - 4);
  pass(12.04);
  expect(c.photo).toBeDefined();
  expect(film.done).toBe(2);
});
it('saves the shutter result synchronously and records the real print once', () => {
  const { shoot, c, film, add } = night(204);
  shoot.expose(c, 'failed print');
  expect(film.done).toBe(1);
  c.photo = 72;
  c.time = 72;
  shoot.update('live', c, 0.08, true);
  expect(film.done).toBe(2);
  expect(book.checkpoint?.done).toBe(2);
  expect(add).not.toHaveBeenCalled();
  shoot.expose(c, '');
  expect(film.done).toBe(2);
  c.time += 0.2;
  shoot.expose(c, 'moon');
  shoot.expose(c, 'moon');
  expect(add).toHaveBeenCalledExactlyOnceWith(1, 'moon', 'takes');
  expect(book.forRun(204)).toHaveLength(1);
  const saved = checkpoint(JSON.parse(JSON.stringify(book.checkpoint)))!;
  expect(saved.done).toBe(2);
  expect(cutting(new CloseUp(3, saved.plant).plant)).toEqual(cutting(c.plant));
  expect(shoot.change).toBeUndefined();
  shoot.clap(c);
  shoot.hang(c);
  expect(shoot.update('live', c, 1.4, true)).toBeUndefined();
  expect(shoot.update('live', c, 1.4, false)).toBe(3);
  expect(shoot.update('live', new CloseUp(3, saved.plant), 1.1, false)).toBeUndefined();
  expect(shoot.change).toBeUndefined();
  expect(film.retakes).toBe(0);
});

it('remembers an early arrow tap but never mistakes two taps for a retake', () => {
  const { shoot, c, film, add } = night(205);
  c.time = c.photo = 74;
  expect(shoot.commit(c)).toBe(true);
  expect(shoot.commit(c)).toBe(false);
  shoot.clap(c);
  shoot.clap(c);
  shoot.expose(c, '');
  c.time += 4;
  shoot.expose(c, 'moon');
  expect(add).toHaveBeenCalledTimes(1);
  expect(shoot.change).toBeUndefined();
  shoot.hang(c);
  expect(shoot.change?.from).toBe(2);
  expect(film.retakes).toBe(0);
});

it('asks before discarding an unfinished day and never counts a cancelled request', () => {
  const { shoot, film, c } = night(210);
  c.time = 26;
  expect(shoot.clap(c)).toBe('confirm');
  expect(shoot.clap(c)).toBe('confirm');
  expect(film.retakes).toBe(0);
  expect(c.time).toBe(26);
  expect(shoot.clap(c, true)).toMatchObject({ day: 2, time: 0 });
  expect(film.retakes).toBe(1);
  expect(film.done).toBe(1);
});
it('retakes a failed or unreachable night in one tap, keeping the previous print', () => {
  for (const missed of [true, false]) {
    const { shoot, c, film, add } = night(206 + Number(missed));
    c.night!.sky = 62;
    c.night!.missed = missed;
    c.time = 66;
    const retake = shoot.clap(c)!;
    if (retake === 'confirm') throw Error('A failed take should retry in one tap');
    expect(retake.day).toBe(2);
    expect(retake.time).toBe(0);
    expect(retake.flowerGoal).toMatchObject({ filled: 0, balance: 0, ready: false });
    expect(retake.receipt).toBeUndefined();
    expect(film.done).toBe(1);
    expect(film.retakes).toBe(1);
    expect(add).not.toHaveBeenCalled();
  }
});

it('does not advance the plant or trigger an unsolicited photo in the opening or interview', () => {
  const { shoot, c } = night(209);
  shoot.update('intro', c, 60, false);
  expect(c.night!.clock).toBe(0);
  const set = interviewSet(previousDay());
  const before = cutting(set.plant);
  const age = set.plant.age;
  for (let i = 0; i < 900; i++) shoot.update('quiz', set, 1 / 60, false);
  expect(set.plant.age).toBe(age);
  expect(set.time).toBe(0);
  expect(cutting(set.plant)).toEqual(before);
  expect(set.photo).toBeUndefined();
  expect(set.grip).toBeUndefined();
});

it('counts active time from the start through prints, retakes, a resume and the interview once', () => {
  const { shoot, c, film, add } = night(208);
  let now = 111000;
  const page = Object.assign(new EventTarget(), { hidden: false });
  const clock = () => guidanceClock(() => now, page);
  film.stats.time = 32;
  shoot.startClock(clock);
  now += 3140;
  expect(shoot.duration).toBeCloseTo(35.14);
  shoot.pauseClock(true);
  now += 12500;
  page.hidden = true;
  page.dispatchEvent(new Event('visibilitychange'));
  shoot.pauseClock(false);
  now += 8000;
  shoot.saveTime();
  expect(book.checkpoint!.stats.time).toBeCloseTo(35.14);
  page.hidden = false;
  page.dispatchEvent(new Event('visibilitychange'));
  now += 4000;
  const next = shoot.clap(c, true);
  if (!next || next === 'confirm') throw Error('Missing retake');
  expect(film.stats.time).toBeCloseTo(39.14);
  now += 72000;
  next.photo = 72;
  expect(shoot.commit(next)).toBe(true);
  expect(film.stats.time).toBeCloseTo(111.14);
  now += 6500;
  shoot.expose(next, 'moon');
  shoot.clap(next);
  shoot.hang(next);
  shoot.saveTime(true);
  expect(shoot.duration).toBeUndefined();
  expect(film.stats.time).toBeCloseTo(117.64);
  now += 8000;
  const resume = new ShootDays(film, { add });
  resume.startClock(clock);
  now += 53000;
  const last = resume.actor(3);
  last.photo = 50;
  film.stats.shots = 1;
  expect(resume.commit(last)).toBe(true);
  resume.startClock(clock);
  now += 9200;
  film.stats.asked = 3;
  resume.saveTime(true);
  expect(book.checkpoint!.stats.time).toBeCloseTo(179.84);
  resume.startClock(clock);
  expect(resume.duration).toBeUndefined();
});
