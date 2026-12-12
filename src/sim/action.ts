import { interpolate, signal } from './stride';
import { smooth, type Part, type Pose } from './stunt';

/** Keep the feet on the active step while the camera follows a process.
 * The arm only straightens after its bead arrives. */
export function perform(pose: Pose, part: Part, action: number, clock: number, beltTime?: number) {
  const release = smooth((action - (part === 'pump' ? .717 : .16)) / .24);
  const from = signal(structuredClone(pose), part, clock, beltTime);
  if (part === 'pump') {
    pose.hands[1] = [17.294, 9.461, 1.073];
    pose.nod = -.114;
  }
  if (part === 'food') {
    pose.hands[1] = [15.34, 3.27, 2.379];
    pose.nod = .273 * Math.sin(Math.PI * action);
  }
  if (part === 'frame') {
    pose.turn[2] = 0;
    pose.centre[1] -= .62;
    pose.hands = [[-13.427, -4.543, 1.492], [13.427, -4.543, 1.492]];
  }
  if (part === 'reel') {
    pose.centre[1] -= 1.37 * Math.sin(action * Math.PI);
    pose.hands[0] = [-17.633, 3.98, 1.703];
  }
  return interpolate(from, pose, release);
}
