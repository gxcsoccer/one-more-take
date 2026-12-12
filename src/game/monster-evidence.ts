import { book } from './monster-progress';
import { monster, SCARE, type Pair, type Reading, type Wave } from './monster';

/** The child predicts that the chosen pose will reach the marked band
 * and cover the named window. The measured height belongs to the reveal. */
export function recordTake(run: number, wave: Wave, index: number, p: Pair, r: Reading, attempt: number, advice: string) {
  const t = wave.targets[index];
  const hitWindows = r.coverage.every(v => v >= SCARE);
  const reason = r.clean ? 'hit' : r.inBand ? 'window' : hitWindows ? 'height' : 'window+height';
  book.record({
    run, shot: `monster-${wave.id}`, kind: 'take',
    objectives: t.blind ? ['L04', 'L05', 'I04'] : ['L02', 'L03', 'L04'],
    data: {
      target: index + 1, windows: t.windows.map(w => w.join(',')).join(' '),
      lampToDuck: p.lampZ - monster.duck.z, duckX: p.duckX,
      blind: !!t.blind, attempt, retake: attempt > 1, hit: r.clean, reason, advice,
      ...(t.band && { bandMin: t.band[0], bandMax: t.band[1] }),
      actualEyeHeight: r.eye.y, actualEyeX: r.eye.x,
      coverage: r.coverage[0], ...(r.coverage.length > 1 && { secondCoverage: r.coverage[1] }),
    },
  });
}
