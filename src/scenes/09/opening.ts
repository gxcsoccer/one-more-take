import { mark, pocket, type Drag } from './layout';
import { fit, setup, smooth, take, windowed, type Point } from './model';

// Rehearse on a separate double so a skipped or rewound rehearsal never
// counts as a prediction or changes what is waiting on the child's tray.
export function opening() {
  const empty = setup(1),
    rigged = setup(1);
  empty.tray = ['skate'];
  rigged.tray = ['skate'];
  fit(rigged, 'skate', 'foot');
  const windy = take(rigged)!;
  const start = pocket(empty, 0),
    dst = mark.foot;
  return (age: number) => {
    const to = smooth(age, 1.11, 2.59) - smooth(age, 8.38, 9.23);
    const moving = to > 0 && to < 1;
    const hit = age > 3.73 && age < 8.38;
    const sec = Math.min(windy.end, age - 3.73) * (1 - smooth(age, 7.45, 8.38));
    const at = { x: start.x * (1 - to) + dst.x * to, y: start.y * (1 - to) + dst.y * to - 68 * Math.sin(to * Math.PI) };
    const drag: Drag | undefined = moving ? { prop: 'skate', at } : undefined;
    const board = to === 1 ? rigged : empty;
    let hand: Point | undefined;
    if (age >= 0.7 && age < 2.77) hand = at;
    if (age >= 3 && age < 3.91) hand = { x: 893, y: 716 };
    return { board, drag, hand, frame: hit ? windy.frame(sec) : undefined, hide: windowed(age, 0.05, 3.37, 0.54) };
  };
}
