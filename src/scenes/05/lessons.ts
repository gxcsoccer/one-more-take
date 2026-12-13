import { rehearsal, moveCue } from '../../kit/rehearsal';
import { travel, clamp } from '../../sim/ice';

// The camera gets poses only. The child's layout and book never receive
// a gesture from these short takes, even when the reel is skipped.
export function lesson(level: number, age: number) {
  if (level === 0) {
    const cue = rehearsal(age);
    if (!cue) return null;
    return {
      ...cue,
      from: 3,
      to: 1,
      line: '',
      elapsed: cue.pressed ? cue.safe * 2.23 : cue.danger * 4.54,
    };
  }
  if (level === 2 && age < 5.85) {
    // Put the left silver spoon in the crossing. The other inlet is
    // still hot. Follow it through the lower fixed pipe.
    const elapsed = clamp((age - 2.24) / 3.04) * 3.54;
    const hand = age < 2 ? 'move' : age < 2.62 ? 'press' : age >= 3.26 && age < 5 ? 'pipe' : null;
    return {
      from: 0,
      to: 2,
      drag: moveCue(age, 0.46, 1.18),
      hand,
      elapsed,
      rewinding: false,
      pressed: age >= 2.24,
      safe: 0,
      line: age < 2.24 ? 'ice.play.swap' : 'ice.play.pipe',
    };
  }
  if (level === 3 && age < 5.94) {
    const elapsed = clamp((age - 0.66) / 4.06) * (travel + 0.36);
    return {
      from: 0,
      to: 0,
      drag: 0,
      elapsed,
      hand: age < 1.14 ? 'press' : null,
      rewinding: false,
      pressed: age >= 0.66,
      safe: 0,
      line: elapsed < travel ? 'ice.play.goal3' : 'ice.play.out',
    };
  }
  return null;
}
export const guided = (level: number) => level === 0 || level === 2 || level === 3;
export type Lesson = ReturnType<typeof lesson>;
