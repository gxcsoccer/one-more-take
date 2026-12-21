import { expect, it, vi } from 'vitest';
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

it('commits a developed moon print exactly once, before the child taps or closes the tab', () => {
  const { shoot, c, film, add } = night(204);
  shoot.develop(c, 'failed print', false);
  expect(film.done).toBe(1);
  c.photo = 72;
  c.time = 74.8;
  shoot.develop(c, '', false);
  expect(film.done).toBe(1);
  c.time += 0.2;
  shoot.develop(c, 'moon', false);
  shoot.develop(c, 'moon', false);
  expect(add).toHaveBeenCalledExactlyOnceWith(1, 'moon', 'takes');
  expect(book.forRun(204)).toHaveLength(1);
  const saved = checkpoint(JSON.parse(JSON.stringify(book.checkpoint)))!;
  expect(saved.done).toBe(2);
  expect(cutting(new CloseUp(3, saved.plant).plant)).toEqual(cutting(c.plant));
  expect(shoot.change).toBeUndefined();
  shoot.clap(c);
  shoot.develop(c, 'moon', false);
  expect(shoot.update('live', c, 1.4, true)).toBeUndefined();
  expect(shoot.update('live', c, 1.4, false)).toBe(3);
  expect(shoot.update('live', new CloseUp(3, saved.plant), 1.1, false)).toBeUndefined();
  expect(shoot.change).toBeUndefined();
  expect(film.retakes).toBe(0);
});

it('remembers an early arrow tap but never mistakes two taps for a retake', () => {
  const { shoot, c, film, add } = night(205);
  c.time = c.photo = 74;
  shoot.clap(c);
  shoot.clap(c);
  shoot.develop(c, '', false);
  c.time += 4;
  shoot.develop(c, 'moon', true);
  expect(add).not.toHaveBeenCalled();
  shoot.develop(c, 'moon', false);
  expect(shoot.change?.from).toBe(2);
  expect(film.retakes).toBe(0);
});

it('retakes a failed or unreachable night in one tap, keeping the previous print', () => {
  for (const missed of [true, false]) {
    const { shoot, c, film, add } = night(206 + Number(missed));
    c.night!.sky = 62;
    c.night!.missed = missed;
    c.time = 66;
    const retake = shoot.clap(c)!;
    expect(retake.day).toBe(2);
    expect(retake.time).toBe(0);
    expect(film.done).toBe(1);
    expect(film.retakes).toBe(1);
    expect(add).not.toHaveBeenCalled();
  }
});

it('does not advance the plant, quack or cast a parasol shadow in the opening or interview', () => {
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
  for (let i = 0; i < 600; i++) set.update(1 / 60, false);
  expect(set.flight).toBe(-1);
  expect(set.cover).toBe(0);
  expect(set.parasol).toBeUndefined();
});
