import { afterEach, describe, expect, it, vi } from 'vitest';
import { worldInput } from './world-input';
import { worldView } from './world-scene';

const board = { width: 1024, height: 768 };

function glass(w = 568, h = 320) {
  const captured = new Set<number>();
  const canvas = {
    clientWidth: w,
    clientHeight: h,
    width: w * 2,
    height: h * 2,
    style: {},
    setPointerCapture: (id: number) => captured.add(id),
    releasePointerCapture: (id: number) => captured.delete(id),
    hasPointerCapture: (id: number) => captured.has(id),
    getBoundingClientRect: () => ({ left: 10, top: 20, width: w, height: h }),
  } as unknown as HTMLCanvasElement;
  const view = worldView({ ...board, inset: { top: 11, bottom: 59 } }, canvas);
  const pressed = vi.fn(),
    up = vi.fn(),
    move = vi.fn();
  const down = vi.fn(({ x }: { x: number }) => x > 0);
  vi.stubGlobal('window', new EventTarget());
  const reset = worldInput(canvas, () => view, { down, move, up, pressed });
  // The origin of the canvas can differ from that of the viewport.
  function event(pointerId: number, x = 512, y = 384) {
    const clientX = 10 + view.left / 2 + x * view.unit;
    const clientY = 20 + view.top / 2 + y * view.unit;
    return { pointerId, clientX, clientY, button: 0 } as PointerEvent;
  }
  return { canvas, event, pressed, up, move, down, captured, reset };
}
afterEach(() => vi.unstubAllGlobals());

describe('World contacts', () => {
  it('keeps the board pressed until the last contact lifts, with one drag owner', () => {
    const { canvas, event, pressed, up, move, down, captured } = glass();
    canvas.onpointerdown!(event(1, -20));
    expect(pressed.mock.calls).toEqual([[true]]);
    canvas.onpointerdown!(event(2));
    canvas.onpointerdown!(event(3));
    expect(down).toHaveBeenCalledTimes(2);
    canvas.onpointerup!(event(1));
    canvas.onpointermove!(event(3));
    expect(move).not.toHaveBeenCalled();
    canvas.onpointerup!(event(2, 598, 673));
    expect(move).toHaveBeenCalledTimes(1);
    expect(move.mock.calls[0][0].x).toBeCloseTo(598);
    expect(move.mock.calls[0][0].y).toBeCloseTo(673);
    expect(up.mock.calls).toEqual([[false]]);
    expect(pressed.mock.calls).toEqual([[true]]);
    canvas.onpointercancel!(event(3));
    canvas.onlostpointercapture!(event(3));
    expect(pressed.mock.calls).toEqual([[true], [false]]);
    expect(captured.size).toBe(0);
  });

  it('clears rejected touches and cancels a drag once on lost capture, blur or scene reset', () => {
    const { canvas, event, pressed, up, reset, captured } = glass();
    canvas.onpointerdown!(event(1, -20));
    canvas.onlostpointercapture!(event(1));
    for (const stop of [() => window.dispatchEvent(new Event('blur')), reset]) {
      canvas.onpointerdown!(event(2));
      canvas.onpointerdown!(event(3));
      stop();
      canvas.onpointerup!(event(2));
      expect(captured.size).toBe(0);
    }
    expect(pressed.mock.calls.flat()).toEqual([true, false, true, false, true, false]);
    expect(up.mock.calls.flat()).toEqual([true, true]);
  });
});

describe('World frame insets', () => {
  it.each([
    [568, 320, 0, 59],
    [844, 390, 0, 57],
    [1024, 768, 66, 0],
    [320, 700, 0, 112],
  ])('fits between the tab edges at %i × %i CSS pixels', (w, h, top, bottom) => {
    const v = worldView(
      { ...board, inset: { top, bottom } },
      { width: w * 2, height: h * 2, clientWidth: w, clientHeight: h }
    );
    const unit = Math.min(w / board.width, (h - top - bottom) / board.height);
    expect(v.unit).toBeCloseTo(unit);
    expect(v.playBottom / 2).toBeCloseTo(h - bottom);
    expect(v.left / 2).toBeCloseTo((w - board.width * unit) / 2);
    expect(v.top / 2).toBeCloseTo(top + (h - top - bottom - board.height * unit) / 2);
  });
});
