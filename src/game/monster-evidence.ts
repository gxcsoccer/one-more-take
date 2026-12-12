import { record } from '../evidence';
import { monster, SCARE, type Pair, type Reading, type Wave } from './monster';

const twoPlaces = (v: number) => Math.round(v * 100) / 100;

/** The child predicts that the chosen pose will reach the marked band
 * and cover the named window. The measured height belongs to the reveal. */
export function recordTake(wave: Wave, index: number, p: Pair, r: Reading, attempt: number, advice: string) {
  const t = wave.targets[index];
  const hitWindows = r.coverage.every(v => v >= SCARE);
  const reason = r.clean ? 'hit' : r.inBand ? 'window' : hitWindows ? 'height' : 'window+height';
  record({
    level: monster.id, shot: `monster-${wave.id}`, kind: 'take',
    objectives: t.blind ? ['L04', 'L05', 'I04'] : ['L02', 'L03', 'L04'],
    data: {
      target: index + 1, windows: t.windows.map(w => w.join(',')).join(' '),
      lampToDuck: twoPlaces(p.lampZ - monster.duck.z), duckX: twoPlaces(p.duckX),
      blind: !!t.blind, attempt, retake: attempt > 1, hit: r.clean, reason, advice,
      ...(t.band && { predictedEyeMin: t.band[0], predictedEyeMax: t.band[1] }),
      actualEyeHeight: twoPlaces(r.eye.y), actualEyeX: twoPlaces(r.eye.x),
      coverage: r.coverage[0], ...(r.coverage.length > 1 && { secondCoverage: r.coverage[1] }),
    },
  });
}
