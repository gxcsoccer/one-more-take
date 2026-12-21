import { dt } from '../../sim/body';
import { Meal, type Part, type Play } from './meal';

// The clap keeps the live meal. Only a retry or reload needs a mark
// from which to replay the contacts the child already made.
export type Mark =
  | { part: 'mouth'; chews: number }
  | { part: 'gullet'; chews: number; down: number }
  | { part: 'stomach'; chews: number; flow: number }
  | { part: 'small'; chews: number; grains: number };

export function mark(m: Meal): Mark {
  const chews = m.eaten;
  if (m.part === 'mouth' && !m.swallowingNow) return { part: 'mouth', chews };
  if (m.swallowingNow || (m.part === 'gullet' && !m.inTransit)) return { part: 'gullet', chews, down: m.down };
  if (m.part === 'gullet' || (m.part === 'stomach' && !m.inTransit))
    return { part: 'stomach', chews, flow: m.stomach.flow };
  // Once the remnant leaves, the last photographable moment is the gold
  // in the blood. Opening there still requires a real shutter press.
  return { part: 'small', chews, grains: m.small?.count ?? 0 };
}

// Rewind a single biscuit to a close-up using the same contacts as the
// wide shot. The rehearsal is silent. No organ or particle is teleported.
export function closeUp(part: Part, sound?: Play, chews = 4) {
  return replay(part, sound, part === 'mouth' ? 0 : chews);
}

export function fromMark(start: Mark, sound?: Play) {
  return replay(start.part, sound, start.chews, start);
}

function replay(part: Part, sound: Play | undefined, chews: number, start?: Mark) {
  let live = false;
  const m = new Meal((beat, pitch) => {
    if (live) sound?.(beat, pitch);
  });
  const wait = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / dt); i++) m.step();
  };
  for (let i = 0; i < chews; i++) {
    m.chew();
    wait(0.36);
  }
  if (part !== 'mouth') {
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
  }
  if (start?.part === 'gullet' && start.down) {
    m.squeeze(false, start.down);
    wait(2);
  }
  if (start?.part === 'stomach') m.stomach.stir(start.flow);
  const grains = part === 'large' ? m.small.total : start?.part === 'small' ? start.grains : 0;
  if (grains) {
    m.brush(grains);
    wait(7.8);
  }
  if (part === 'large') {
    m.continue();
    wait(2.98);
  }
  live = true;
  return m;
}
