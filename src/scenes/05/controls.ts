import { controls } from '../../kit/input';
import type { Run } from '../../kit/run';
import type { Stage } from '../../kit/stage';
import type { Set05, Drag } from './set';

export function hands(
  stage: Stage,
  run: Run,
  world: Set05,
  on: {
    released: () => boolean;
    swap: (a: number, b: number) => void;
    park: (slot: number | null) => boolean;
    refused: (slot: number) => void;
    tube: (index: number) => void;
    greet: (index: number) => void;
    burner: () => void;
    ping: (p: { x: number; y: number }) => void;
    action: () => void;
    pause: (paused: boolean) => void;
    checkpoint: () => void;
    touch: (keyboard?: boolean) => void;
  }
) {
  let active: Drag | undefined,
    marked = -1;
  const pick = (i: number) => {
    if (world.parked !== null) {
      if (i === world.parked) on.park(null);
      else on.swap(i, world.parked);
      marked = -1;
      return;
    }
    if (marked === -1) {
      marked = i;
      return;
    }
    if (marked !== i) on.swap(marked, i);
    marked = -1;
  };
  function react(x: number, y: number) {
    const i = world.friendAt(x, y);
    if (i >= 0) return on.greet(i);
    if (world.burnerAt(x, y)) return on.burner();
    marked = -1;
    on.ping({ x, y });
  }
  const locked = (i: number) => world.board.gift !== undefined && !on.released() && i === world.slots.length - 1;
  function forbidden(x: number, y: number) {
    const last = world.slots.length - 1;
    const tray = world.position(last);
    const sealed =
      locked(last) && Math.abs(tray.x - x) < innerHeight * 0.145 && Math.abs(tray.y - y) < innerHeight * 0.066;
    return sealed || world.pipeAt(x, y) >= 0 || world.friendAt(x, y) >= 0 || world.burnerAt(x, y);
  }
  const input = controls(stage, run, [], {
    ...on,
    tap(x, y) {
      if (active) return true;
      on.touch();
      const dial = world.dial();
      if (Math.hypot(x - dial.x, y - dial.y) < Math.max(34, 0.087 * innerHeight)) {
        on.action();
        return true;
      }
      return false;
    },
    stroke(x, y) {
      const index = world.nearest(x, y, on.released());
      if (index < 0) {
        if (world.atGap(x, y)) on.park(null);
        else {
          const tube = world.pipeAt(x, y);
          if (tube >= 0) on.tube(tube);
          else react(x, y);
        }
        return;
      }
      const p = world.position(index);
      const drag: Drag = { index, x: p.x, y: p.y, target: -1, moved: false };
      active = drag;
      return {
        move(dx, dy) {
          drag.x = p.x + dx;
          drag.y = p.y + dy;
          if (Math.hypot(dx, dy) > 6) drag.moved = true;
          let target = world.nearest(drag.x, drag.y, on.released());
          if (target < 0) target = world.nearest(x + dx, y + dy, on.released());
          if (world.atGap(x + dx, y + dy) || world.atGap(drag.x, drag.y)) target = world.parked!;
          // The tray rim is also a valid drop target.
          if (target < 0) {
            let best = Infinity;
            for (const [i, slot] of world.slots.entries()) {
              if ((slot.z <= 21 && i !== world.parked) || i === index || locked(i)) continue;
              const b = world.position(i);
              const dist = Math.max(Math.abs(b.x - drag.x) / 0.158, Math.abs(b.y - drag.y) / 0.098);
              if (dist < innerHeight && dist < best) {
                target = i;
                best = dist;
              }
            }
          }
          drag.target = target;
        },
        release() {
          active = undefined;
          if (!drag.moved) pick(index);
          else {
            if (drag.target >= 0 && drag.target !== index) on.swap(index, drag.target);
            else if (world.parked === index && world.atGap(drag.x, drag.y)) on.park(null);
            else if (drag.target === index || forbidden(drag.x, drag.y) || !on.park(index)) on.refused(index);
            marked = -1;
          }
        },
        cancel() {
          active = undefined;
        },
      };
    },
  });
  window.addEventListener('keydown', (e) => {
    if (
      run.paused ||
      !run.playing ||
      input.dragging ||
      e.repeat ||
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    if (e.code === 'Space' || e.code === 'Enter') {
      if (e.target instanceof HTMLButtonElement && e.target.offsetWidth) return;
      e.preventDefault();
      on.action();
      return;
    }
    if (!run.canMove || !/^(Digit|Numpad)[0-9]$/.test(e.code)) return;
    const i = (Number(e.code.at(-1)) + 9) % 10;
    on.touch(true);
    if (i >= world.slots.length || locked(i)) return;
    pick(i);
  });
  return {
    clear() {
      input.clear();
      active = undefined;
      marked = -1;
    },
    get active() {
      return active;
    },
    get marked() {
      return marked;
    },
    react,
  };
}
