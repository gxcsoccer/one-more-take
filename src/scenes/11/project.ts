import type { theatre } from './theatre';
import { dressing, type Drag } from './joints';
import type { Board } from './model';
import { intake, pose, type Script } from './performance';

export type SetView = ReturnType<typeof theatre>;
export type Frame = {
  at: number;
  supply?: number;
  close?: boolean;
  time: number;
  clock: number;
  removed?: number;
  flop?: number;
  hideBall?: boolean;
  breathOnly?: boolean;
  edit?: boolean;
  selected?: number;
  drag?: Drag | null;
  pulse?: number;
};

/** One pose for the actor, contact points, cues, retries, photographs and
 * interview. Rendering never submits a take or changes an arrangement. */
export function project(set: SetView, b: Board, run: Script, f: Frame) {
  const { at, supply = 0, time, clock, removed = 0, flop = 0 } = f;
  const poseAt = pose(run, at);
  const dress = dressing(b, !!f.edit, f.selected ?? -1, f.drag ?? null, f.pulse ?? 0);
  set.stageActor(flop, poseAt.bow, f.close ? supply : 0);
  const fed = b.take < 4 || supply >= intake - 0.16;
  const { spots, positions } = set.limbs(b, run.flow, poseAt, dress, fed, clock, removed, flop);
  set.body(b, run.flow, supply, clock, time, spots, f.breathOnly);
  set.stunt(b, poseAt, f.breathOnly ? 0 : supply, clock, flop, !f.hideBall);
  set.joints(b, dress);
  return { frame: poseAt, positions };
}
