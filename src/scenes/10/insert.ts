import { dt } from '../../sim/body';
import { Meal, type Part, type Play } from './meal';

// Rewind a single biscuit to a close-up using the same contacts as the
// wide shot. The rehearsal is silent. No organ or particle is teleported.
export function closeUp(part: Part, sound?: Play, chews = 4, gold = 0) {
  let live = false;
  const m = new Meal((beat, pitch) => {
    if (live) sound?.(beat, pitch);
  });
  const wait = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / dt); i++) m.step();
  };
  if (part !== 'mouth') {
    for (let i = 0; i < chews; i++) {
      m.chew();
      wait(0.36);
    }
    m.swallow();
    wait(2.86);
  }
  if (part === 'stomach' || part === 'small' || part === 'large') {
    m.squeeze(false, 1);
    wait(4.4);
  }
  if (part === 'small' || part === 'large') {
    for (let i = 0; i < 5; i++) {
      m.rock(i % 2 ? 1.5 : -1.5, 0);
      wait(0.42);
    }
    m.pour();
    wait(2.65);
    if (gold || part === 'large') {
      m.brush(part === 'large' ? m.small.total : gold);
      wait(7.8);
    }
  }
  if (part === 'large') {
    m.continue();
    wait(2.98);
  }
  live = true;
  return m;
}
