import { describe, expect, it, vi } from 'vitest';
import { createOuttakes } from './outtakes';

const entries = [
  { id: 'slip', level: '泡泡下的秘密', label: '滑了一跤', silhouette: 'puddle.svg' },
  { id: 'wave', level: 'Two stars, one wave', label: 'Overboard', silhouette: 'wave.svg' },
] as const;
type Id = typeof entries[number]['id'];
type Clip = { board: { jug: string }; frame: number };
const spill = () => ({ board: { jug: 'cup' }, frame: 0 });
const flood = () => ({ board: { jug: 'gold' }, frame: 42 });

describe('Outtakes', () => {
  it('reveals only hints for missing shots and keeps the first clip on a repeat', () => {
    const reel = createOuttakes<Id, Clip>({ entries });
    expect(reel.record('wave', flood())).toEqual({ fresh: true, count: 1, total: 2, justCompleted: false });
    expect(reel.record('wave', spill())).toEqual({ fresh: false, count: 1, total: 2, justCompleted: false });
    expect(reel.slots()).toEqual([
      { id: 'slip', level: '泡泡下的秘密', found: false, silhouette: 'puddle.svg' },
      { id: 'wave', level: 'Two stars, one wave', found: true, label: 'Overboard', clip: flood() },
    ]);
    expect(reel.snapshot()).toEqual([{ id: 'wave', clip: flood() }]);
  });

  it('completes in catalogue order once, including across partial and complete reloads', () => {
    const onComplete = vi.fn();
    const first = createOuttakes<Id, Clip>({ entries, onComplete });
    first.record('wave', flood());
    const saved = JSON.parse(JSON.stringify(first.snapshot()));
    const next = createOuttakes<Id, Clip>({ entries, captured: saved, onComplete });
    expect(onComplete).not.toHaveBeenCalled();
    expect(next.record('slip', spill())).toEqual({ fresh: true, count: 2, total: 2, justCompleted: true });
    expect(onComplete).toHaveBeenCalledWith([spill(), flood()]);
    expect(next.record('wave', flood()).justCompleted).toBe(false);
    const restored = createOuttakes({ entries, captured: next.snapshot(), onComplete });
    expect(restored.slots().map(s => s.found && s.clip.frame)).toEqual([0, 42]);
    expect(restored.record('slip', flood()).justCompleted).toBe(false);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('isolates the stored board from a retake, a save and the scene replay', () => {
    const source = spill();
    const reel = createOuttakes<Id, Clip>({ entries, onComplete: clips => { clips[0].board.jug = 'red'; } });
    reel.record('slip', source);
    source.board.jug = 'gold';
    const snap = reel.snapshot();
    const restored = createOuttakes({ entries, captured: snap });
    snap[0].clip.board.jug = 'blue';
    const slot = restored.slots()[0];
    if (slot.found) slot.clip.board.jug = 'empty';
    reel.record('wave', flood());
    expect(restored.snapshot()[0].clip).toEqual(spill());
    expect(reel.snapshot()[0].clip).toEqual(spill());
  });

  it('restores by id across changed order and language, ignoring stale and duplicate clips', () => {
    const updated = [{ ...entries[1], level: '海啸！', label: '落水' }, entries[0]];
    const reel = createOuttakes({ entries: updated, captured: [
      { id: 'retired', clip: spill() }, { id: 'wave', clip: flood() }, { id: 'wave', clip: spill() },
    ] });
    expect(reel.slots()[0]).toEqual({ id: 'wave', level: '海啸！', label: '落水', found: true, clip: flood() });
    expect(reel.record('slip', spill()).justCompleted).toBe(true);
    expect(reel.snapshot().map(s => s.id)).toEqual(['wave', 'slip']);
  });

  it('rejects bad registrations and never lets an unlisted id complete a reel', () => {
    expect(() => createOuttakes({ entries: [entries[0], entries[0]] })).toThrow(/distinct/);
    const onComplete = vi.fn();
    const reel = createOuttakes<string, number>({ entries: [entries[0]], onComplete });
    expect(() => reel.record('missing', 1)).toThrow(/Unknown/);
    expect(reel.snapshot()).toEqual([]);
    expect(onComplete).not.toHaveBeenCalled();
    expect(reel.record('slip', 0).justCompleted).toBe(true);
    expect(reel.slots()[0].clip).toBe(0);
  });
});
