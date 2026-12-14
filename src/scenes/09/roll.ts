import { dayLength, gustAt, planDays, type CareTake } from './care';
import { splitAt, type Take } from './model';
import type { SetUp } from './layout';
import type { Blooper } from './copy';

export type Clip = NonNullable<ReturnType<typeof outtake>> & { url: string };

// Save a frozen board as well as its deterministic motion. A retake must
// not change what gets projected when the last reel is filled.
export function outtake(shot: Take | CareTake, b: SetUp) {
  if (shot.verdict === 'bloom' || shot.verdict === 'star') return;
  const spill = shot.kind === 'care' ? shot.entry.spill : undefined;
  const key: Blooper = spill ? 'slip' : shot.verdict;
  const at =
    shot.kind === 'care'
      ? spill
        ? (spill - 1) * dayLength + 2.43
        : shot.verdict === 'gust'
          ? gustAt + 1.32
          : shot.reactAt + 1.22
      : !shot.entry.held
        ? 1.89
        : shot.entry.folded
          ? shot.windAt + 1.83
          : shot.verdict === 'floppy'
            ? shot.waterAt + 2.78
            : shot.entry.test === 1
              ? shot.reactAt + 0.38
              : shot.verdict === 'covered'
                ? shot.reactAt + 0.19
                : splitAt + 0.68;
  const board: SetUp =
    b.level === 7
      ? Object.assign(planDays(), { day: b.day, plan: b.plan.map(p => ({ ...p })), scheduled: [...b.scheduled] })
      : { ...b, fit: { ...b.fit }, tray: [...b.tray] };
  return { level: b.level, board, shot, key, at };
}
