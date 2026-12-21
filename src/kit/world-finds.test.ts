import { describe, expect, it, vi } from 'vitest';
import { worldFinds, type WorldFind } from './world-finds';
import type { Brush } from './sprites';
import type { View } from './world-scene';

function setup() {
  const strip = worldFinds();
  const game = { pressed: vi.fn(), down: vi.fn(() => true), move: vi.fn(), up: vi.fn() };
  const input = strip.input(game);
  const ghost = vi.fn(),
    snapshot = vi.fn(),
    drawIcon = vi.fn();
  const items: WorldFind[] = [
    { id: 'one', found: false, drawIcon, ghost },
    { id: 'two', found: false, drawIcon, onPreview: vi.fn(() => snapshot) },
    { id: 3, found: false, drawIcon, ghost },
  ];
  const c = new Proxy(
    { translate: vi.fn(), arc: vi.fn() },
    { get: (obj, key) => Reflect.get(obj, key) ?? (() => {}) }
  ) as unknown as Brush;
  const at = (x = 100) => ({ x, y: 40 });
  const down = (x?: number) => input.down(at(x), {} as View);
  const tap = (x?: number) => {
    down(x);
    input.up(false);
  };
  strip.update(items, false, 100, 40, 48);
  return { strip, items, input, game, ghost, snapshot, drawIcon, c, down, tap, at };
}

describe('World finds', () => {
  it('consumes the whole contact and suspends the live lab for just two seconds after the tap', () => {
    const { strip, game, input, down, ghost, at, c } = setup();
    input.pressed?.(true);
    expect(down()).toBe(true);
    expect(strip.step(1)).toBe(true);
    input.move(at(119));
    input.pressed?.(false);
    input.up(false);
    expect(game.pressed.mock.calls.flat()).toEqual([true, false]);
    for (const fn of [game.down, game.move, game.up]) expect(fn).not.toHaveBeenCalled();
    for (let i = 0; i < 120; i++) {
      strip.effects(c);
      expect(strip.step(1 / 60)).toBe(true);
    }
    strip.effects(c);
    expect(ghost).toHaveBeenCalledTimes(120);
    expect(strip.step(1 / 60)).toBe(false);
  });
  it('locks previews while asking without passing the tap to the game or pausing setup', () => {
    const { strip, down, tap, input, items, game, snapshot, ghost, c } = setup();
    tap(148);
    strip.update(items, false, 100, 40, 48, true);
    expect(down()).toBe(false);
    expect(down(148)).toBe(false);
    expect(strip.step(0.04)).toBe(false);
    strip.effects(c);
    expect(game.down).not.toHaveBeenCalled();
    expect(snapshot).not.toHaveBeenCalled();
    expect(items[1].onPreview).toHaveBeenCalledTimes(1);
    strip.update(items, false, 100, 40, 48);
    down();
    strip.update(items, false, 100, 40, 48, true);
    input.up(false);
    strip.effects(c);
    expect(ghost).not.toHaveBeenCalled();
    strip.update(items, false, 100, 40, 48);
    tap();
    strip.effects(c);
    expect(ghost).toHaveBeenCalledOnce();
  });
  it('discards cancelled taps and drags between icons', () => {
    const { strip, input, down, ghost, at, c } = setup();
    down();
    input.up(true);
    down();
    input.move(at(148));
    input.move(at());
    input.up(false);
    strip.effects(c);
    expect(ghost).not.toHaveBeenCalled();
    expect(strip.step(0.01)).toBe(false);
  });
  it('builds one isolated picture per tap and cancels it on the first real contact', () => {
    const { strip, game, input, down, tap, ghost, snapshot, items, c } = setup();
    tap();
    tap(148);
    strip.effects(c);
    strip.effects(c);
    expect(ghost).not.toHaveBeenCalled();
    expect(items[1].onPreview).toHaveBeenCalledTimes(1);
    expect(snapshot).toHaveBeenCalledTimes(2);
    down(320);
    input.move({ x: 310, y: 90 });
    input.up(false);
    expect(strip.step(0.01)).toBe(false);
    strip.effects(c);
    expect(snapshot).toHaveBeenCalledTimes(2);
    for (const fn of [game.down, game.move, game.up]) expect(fn).toHaveBeenCalledTimes(1);
  });
  it('uses plain pictures on the result, retaining earned ticks without button faces or progress rings', () => {
    const { strip, items, c, drawIcon } = setup();
    items[0].found = true;
    items[1].progress = 0.5;
    strip.update(items, true, 100, 40, 48);
    strip.draw(c, items, 100, 40, 48, 'result');
    expect(drawIcon.mock.calls.map((a) => a[1])).toEqual([true, false, false]);
    expect(c.arc).toHaveBeenCalledTimes(1);
    expect(c.arc).toHaveBeenCalledWith(13, 13, 7, 0, Math.PI * 2);
  });

  it('marks once at the supplied position and carries finds by id into later stages and the result, until replay', () => {
    const { strip, items, c, drawIcon, game, tap, ghost } = setup();
    strip.update([{ ...items[0], found: true, mark: { x: 701, y: 503 } }, items[1]], false, 100, 40, 48);
    strip.effects(c);
    expect(c.translate).toHaveBeenCalledWith(701, 503);
    strip.step(0.7);
    const reversed = items.slice().reverse();
    for (const end of [false, true]) {
      strip.update(reversed, end, 100, 40, 48);
      strip.draw(c, reversed, 100, 40, 48);
      expect(drawIcon.mock.calls.splice(0).map((a) => a[1])).toEqual([false, false, true]);
    }
    tap();
    expect(game.down).toHaveBeenCalledOnce();
    strip.update(items, false, 100, 40, 48);
    tap();
    strip.reset();
    strip.effects(c);
    expect(ghost).not.toHaveBeenCalled();
    strip.draw(c, items, 100, 40, 48);
    expect(drawIcon.mock.calls.map((a) => a[1])).toEqual([false, false, false]);
  });
});
