import { along, begin, move, release, step, tip, world } from '../../sim/grow';
import { cutting } from './continuity';
import { CloseUp } from './take';

// A two-leaf control for the isolated night and heat experiments. Grow a
// real intake in the right-hand well before serializing the lower stem.
export function previousDay() {
  const c = new CloseUp();
  const p = c.plant;
  const start = tip(p.roots[0].path);
  c.down('root', start, 0, start);
  for (const q of [
    { x: 9, y: 109 },
    { x: 37, y: 140 },
    { x: 126, y: 128 },
  ])
    c.drag(q, q);
  c.up();
  const path = p.shoots[0].path;
  p.store = 48;
  begin(p, world(p, tip(path)));
  for (let i = 0; i < 60 && tip(path).y > -162; i++) {
    move(p, { x: 2, y: -162 });
    p.drag!.moved = p.age;
    step(p);
  }
  release(p);
  p.leaves[0].joint = along(path, 100);
  p.leaves[0].length = 90;
  p.leaves[1].joint = along(path, 73);
  return JSON.parse(JSON.stringify(cutting(p))) as ReturnType<typeof cutting>;
}
