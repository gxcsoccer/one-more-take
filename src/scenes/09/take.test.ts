import { chin, firstFrame } from './days';
import { describe, expect, it } from 'vitest';
import { bloomCost, dt, inside, leafCost, tip, wetHeight, type Point } from '../../sim/grow';
import { cutting, viable } from './continuity';
import { CloseUp, bud, chalk, drinking, faceTip, inFrame, inSun, playTime, portrait, supplied } from './take';

const seed = { x: 0, y: 0 };
const shallow = [
  [-35, 92],
  [-70, 103],
  [-110, 92],
  [-128, 82],
];
const deep = [
  [9, 109],
  [37, 140],
  [90, 142],
  [126, 128],
];
const now = (c: CloseUp) => -faceTip(c.plant).y;
const root = (c: CloseUp, i = 0) => tip(c.plant.roots[i].path);

function wait(c: CloseUp, t: number, held = false) {
  for (let i = 0; i < Math.ceil(t / dt); i++) c.update(dt, held);
}
function enter(age = 57) {
  const c = new CloseUp();
  if (age >= 56) {
    wait(c, 4);
    c.down('soil', seed);
    c.drag({ x: 18, y: 1 }, { x: 42, y: 20 });
    c.up();
    wait(c, age - 4);
  } else wait(c, age);
  return c;
}
function trace(c: CloseUp, points: number[][], handle: Point = root(c)) {
  c.down('root', seed, 0, handle);
  for (const [x, y] of points) c.drag({ x, y }, { x, y });
  c.up();
}
function leaf(c: CloseUp, dx = 178) {
  const a = faceTip(c.plant);
  c.down('stalk', seed);
  c.drag({ x: dx, y: 0 }, { x: a.x + dx, y: a.y });
  c.up();
}
function pull(c: CloseUp, held = false) {
  c.down('stem', seed);
  c.drag(portrait, portrait);
  if (!held) c.up();
}
function snap(c: CloseUp) {
  expect(c.shootable).toBe(true);
  expect(c.photo).toBeUndefined();
  c.down('camera', seed);
  expect(c.photo).toBeUndefined();
  c.up();
}
function prepared(target = portrait) {
  const c = enter();
  trace(c, deep);
  leaf(c);
  wait(c, 6);
  c.down('stem', seed);
  c.drag(target, target);
  c.up();
  wait(c, 16);
  expect(c.canPose).toBe(true);
  expect(c.photo).toBeUndefined();
  return c;
}

describe('One take in the greenhouse', () => {
  it('keeps the plant alive and the grip still throughout the first drag lesson', () => {
    const c = enter(0.75),
      p = c.plant;
    const origin = root(c);
    expect(p.water[1].stock).toBe(p.water[1].seconds);
    expect(p.leaves.every((l) => l.wet && !l.lit)).toBe(true);
    wait(c, 1.75);
    expect(c.demo?.from).toBe(origin);
    expect(root(c)).toBe(origin);
    expect(p.water.some((w) => inside(root(c), w))).toBe(false);
    wait(c, 10);
    expect(c.demo?.part).toBe('root');
    wait(c, 2.4);
    expect(c.demo?.part).toBe('root');
    wait(c, 1.12);
    expect(c.demo?.via).toBeDefined();
    expect(p.drag).toBeUndefined();
    expect(c.limp(0)).toBe(0);
    wait(c, 24);
    expect(c.limp(0)).toBe(0);
    expect(p.water[1].stock).toBeGreaterThan(0);
    wait(c, 60);
    expect(p.water[1].stock).toBe(p.water[1].seconds);
    c.down('soil', seed);
    c.drag({ x: 20, y: 0 }, { x: 22, y: 142 });
    c.up();
    wait(c, 43);
    expect(c.sag).toBe(0);
    expect(c.limp(0)).toBeGreaterThan(c.limp(1));
    expect(c.limp(0)).toBeLessThan(1);
    wait(c, 13);
    expect(c.thirst).toBe(1);
    expect(c.limp(1)).toBe(1);
    expect(supplied(p)).toBe(false);
    expect(drinking(p)).toBeUndefined();
    expect(c.onAir).toBe(true);
    expect(c.miss).toBeLessThan(0);
    expect(c.photo).toBeUndefined();
  });

  it('leaves ten whole seconds for toys and waits out a resting finger', () => {
    const c = enter(0.2);
    c.down('duck', seed);
    c.up();
    wait(c, playTime - 0.05);
    expect(c.onAir).toBe(false);
    expect(c.limp(0)).toBe(0);
    wait(c, 3, true);
    expect(c.onAir).toBe(false);
    wait(c, 0.1);
    expect(c.onAir).toBe(true);
    wait(c, 1.85, true);
    expect(c.miss).toBeLessThan(0);
    wait(c, 0.1);
    expect(c.miss).toBeLessThan(0);
    expect(c.checking).toBe(true);
    expect(c.photo).toBeUndefined();
  });

  it.each([9.8, 10.7, 11.38])('keeps a premature press at %ss from making an unwanted rehearsal print', (age) => {
    const c = enter(0.25);
    c.down('duck', seed);
    c.up();
    wait(c, age);
    c.down('camera', seed);
    c.up();
    expect(c.duck).toBe(c.time);
    wait(c, 5.3);
    expect(c.miss).toBeLessThan(0);
    expect(c.photo).toBeUndefined();
  });

  it.each([
    [-128, 82, 0],
    [126, 128, 1],
  ])('meets a stone on the direct line to %i,%i', (x, y, i) => {
    const c = enter(),
      p = c.plant,
      r = p.level.rocks[i];
    const before = p.store;
    trace(c, [[x, y]]);
    expect(p.flash?.rock).toBe(r);
    expect(c.bump?.kind).toBe('stone');
    expect(drinking(p)).toBeUndefined();
    expect(p.roots[0].path.every((q) => !inside(q, r, 6))).toBe(true);
    expect(p.store).toBeLessThan(before);
    expect(c.dust).toBeUndefined();
  });

  it('credits a real stroke into the nursery puddle and preserves an intake at dawn', () => {
    const c = enter(1);
    const w = c.plant.water[1];
    expect(drinking(c.plant)).toBeUndefined();
    trace(c, [[w.x, w.y]]);
    expect(c.poolCue).toMatchObject({ index: 1, dry: false });
    expect(c.sip?.at).toBe(c.time);
    expect(c.perk).toBe(c.time);
    expect(drinking(c.plant)).toBe(w);
    wait(c, 3.2);
    expect(c.poolCue?.well).toBe(w);
    leaf(c);
    wait(c, 9);
    pull(c);
    wait(c, 8);
    snap(c);
    const morning = new CloseUp(2, cutting(c.plant));
    expect(drinking(morning.plant)).toBe(morning.plant.water[1]);
    wait(morning, 62);
    expect(supplied(morning.plant)).toBe(true);
  });
  it('acknowledges a new water contact while the starter still supplies the plant', () => {
    const c = enter(3.7),
      p = c.plant;
    expect(supplied(p)).toBe(true);
    trace(c, deep, root(c, 1));
    expect(c.sip).toMatchObject({ ...p.water[2].contact, at: c.time });
    expect(c.recovered).toBe(true);
    const first = c.sip;
    wait(c, 1.8);
    trace(c, shallow);
    expect(c.sip).not.toBe(first);
    expect(c.sip).toMatchObject({ ...p.water[0].contact, at: c.time });
    expect(c.limp(0)).toBe(0);
    expect(c.limp(1)).toBe(0);
  });

  it('slides just the lamp on a drag and keeps its setting', () => {
    const c = enter(1),
      p = c.plant;
    c.down('light', seed);
    c.up();
    wait(c, 0.5);
    expect(c.blind).toBe(0);
    expect(inSun(p)).toBeUndefined();
    c.down('light', seed);
    c.drag({ x: 0, y: 92 }, seed);
    c.up();
    expect(c.cord).toBe(1);
    expect(c.blind).toBe(0);
    wait(c, 0.08);
    expect(c.blind).toBeGreaterThan(0);
    expect(c.blind).toBeLessThan(1);
    wait(c, 2);
    expect(inSun(p)).toBe(p.leaves[0]);
    expect(p.income).toBeGreaterThan(0);
    c.down('light', seed);
    c.drag({ x: 0, y: -90 }, seed);
    c.up();
    wait(c, 1.45);
    expect(inSun(p)).toBeUndefined();
    expect(p.gold).toHaveLength(0);
  });

  it.each([1, 4, 8])('tracks six seconds of root drawing at %i moves per frame', (events) => {
    const c = enter(5);
    const p = c.plant,
      start = p.age;
    c.down('root', seed, 0, root(c));
    for (let frame = 0; frame < 360; frame++) {
      for (let j = 0; j < events; j++) {
        const n = frame * events + j;
        const point = { x: 140 * Math.sin(n * 0.411), y: 88 + 65 * Math.cos(n * 0.721) };
        c.drag(point, point);
      }
      c.update(dt, true);
    }
    c.up();
    expect(p.age - start).toBeCloseTo(6, 6);
    expect(p.roots[0].path.length).toBeGreaterThan(50);
  });

  it('can drink, shoot and resume after crossing the same wells thousands of times', () => {
    const c = enter(5);
    const p = c.plant;
    c.down('root', seed, 0, root(c));
    for (let i = 0; i < 5760; i++) {
      const point = { x: 140 * Math.sin(i * 0.411), y: 88 + 65 * Math.cos(i * 0.721) };
      c.drag(point, point);
      if (i % 8 === 7) c.update(1 / 120, true);
    }
    c.up();
    expect(p.roots[0].path.length).toBeGreaterThan(16384);
    leaf(c);
    wait(c, 18);
    pull(c);
    wait(c, 26);
    leaf(c);
    wait(c, 20);
    pull(c);
    wait(c, 24);
    snap(c);
    const saved = JSON.parse(JSON.stringify(cutting(p)));
    expect(viable(saved)).toBe(true);
    expect(saved.roots[0].path.length).toBeLessThanOrEqual(160);
    expect(JSON.stringify(saved).length).toBeLessThan(28000);
    const samePoint = (actual: ReturnType<typeof tip>, original: ReturnType<typeof tip>) => {
      for (const k of ['x', 'y', 's'] as const) expect(Math.abs(actual[k] - original[k])).toBeLessThanOrEqual(0.016);
    };
    const dawn = new CloseUp(2, saved).plant;
    samePoint(tip(dawn.roots[0].path), root(c));
    samePoint(bud(dawn), bud(p));
    for (const i of [0, 2]) {
      expect(dawn.water[i].contact).toBeDefined();
      samePoint(tip(dawn.water[i].route!), tip(p.water[i].route!));
    }
  });

  it('does not double the water clock when a child sweeps a leaf across the stem', () => {
    const c = enter(1),
      p = c.plant;
    const start = p.water[1].stock;
    c.down('leaf', seed, -1);
    const a = c.grip!.anchor;
    for (let i = 1; i <= 180; i++) {
      c.drag({ x: 2 * i, y: 0 }, { x: a.x + 2 * i, y: a.y });
      c.update(dt, true);
    }
    c.up();
    expect(p.leaves).toHaveLength(2);
    expect(inSun(p)).toBe(p.leaves[0]);
    expect(start - p.water[1].stock).toBeCloseTo(0, 1);
    wait(c, 3);
    expect(start - p.water[1].stock).toBeCloseTo(3, 1);
  });

  it('enters cracked clay without manufacturing water', () => {
    const c = enter();
    trace(c, [[chalk.x, chalk.y]], root(c, 1));
    expect(c.bump?.kind).toBe('dry');
    expect(inside(c.dust!, chalk)).toBe(true);
    wait(c, 2);
    expect(supplied(c.plant)).toBe(false);
    expect(c.limp(0)).toBe(1);
    pull(c);
    expect(c.bump?.kind).toBe('water');
    expect(now(c)).toBe(76);
  });

  it('delivers the root drink, recovers leaf by leaf, refills both big pools and keeps the old route', () => {
    const c = enter(),
      p = c.plant;
    trace(c, shallow);
    const first = p.water[0];
    expect(drinking(p)).toBe(first);
    expect(wetHeight(p)).toBeLessThan(0);
    const oldRoute = first.route;
    wait(c, 1.05);
    expect(wetHeight(p)).toBeGreaterThan(55);
    expect(c.limp(0)).toBe(1);
    wait(c, 2.1);
    expect(c.limp(0)).toBeLessThan(0.24);
    expect(c.limp(1)).toBe(1);
    wait(c, 2.24);
    expect(c.limp(1)).toBeGreaterThan(0);
    wait(c, 0.95);
    expect(c.limp(1)).toBe(0);
    wait(c, 27);
    expect(first.stock).toBe(first.seconds);
    expect(drinking(p)).toBe(first);
    expect(c.limp(0)).toBe(0);
    trace(c, deep, root(c, 1));
    expect(first.route).toBe(oldRoute);
    expect(p.water[2].contact).toBeDefined();
    wait(c, 640);
    expect(p.water[2].stock).toBe(p.water[2].seconds);
    expect(first.stock).toBe(first.seconds);
    expect(c.limp(1)).toBe(0);
  });

  it('refuses a dry leaf, a shaded leaf, and a pull before the first real drop of food', () => {
    const c = enter(),
      p = c.plant;
    leaf(c);
    wait(c, 2);
    expect(p.leaves[0].lit).toBe(true);
    expect(p.income).toBe(-1);
    pull(c);
    expect(c.bump?.kind).toBe('water');
    leaf(c, 65);
    trace(c, deep);
    wait(c, 5.5);
    expect(p.gold).toHaveLength(0);
    pull(c);
    expect(c.bump?.kind).toBe('light');
    expect(now(c)).toBe(76);
    leaf(c);
    const saved = p.store;
    wait(c, 0.19);
    expect(inSun(p)).toBe(p.leaves[0]);
    expect(p.gold.length).toBeGreaterThan(0);
    expect(p.store).toBe(saved);
    pull(c);
    expect(now(c)).toBe(76);
    wait(c, 1.68);
    expect(p.income).toBeGreaterThan(0);
    expect(now(c)).toBeGreaterThan(76);
    expect(now(c)).toBeLessThan(156);
    expect(p.store).toBeLessThan(saved);
    expect(c.photo).toBeUndefined();
  });

  it.each(['leaf', 'root', 'frame'] as const)(
    'answers a day-one camera tap by pointing to the %s for three seconds',
    (part) => {
      const c = part === 'frame' ? prepared({ ...portrait, y: -151 }) : enter(14);
      if (part === 'root') {
        leaf(c);
        wait(c, 2);
      }
      const ask = () => {
        c.down('camera', seed);
        c.up();
      };
      ask();
      for (let i = 0; i < 30; i++) {
        expect(c.photo).toBeUndefined();
        expect(c.cameraAnswer).toBe(part);
        expect(c.pointAt).toBe(part);
        expect(c.preview).toBe(0);
        wait(c, 0.1);
      }
      wait(c, 0.1);
      expect(c.cameraAnswer).toBeUndefined();
      ask();
      expect(c.cameraAnswer).toBe(part);
      c.down('duck', seed);
      expect(c.cameraAnswer).toBeUndefined();
      c.up(true);
    }
  );
  it('points at the frame when a funded pull falls just short', () => {
    const c = prepared({ ...portrait, y: -151 });
    expect(inFrame(c.plant)).toBe(false);
    expect(c.demonstrationTarget).toBe('stem');
    expect(c.pointAt).toBe('frame');
    pull(c);
    wait(c, 3);
    expect(c.canPose).toBe(true);
    expect(c.shootable).toBe(true);
  });

  it('tests the actual chin against the day-one bracket, including a 149-unit lift', () => {
    const c = prepared();
    leaf(c);
    wait(c, 4);
    const tipAt = tip(c.plant.shoots[0].path);
    const limit = c.frame.y + firstFrame.halfHeight - chin;
    expect(limit).toBe(-156);
    tipAt.x = c.frame.x;
    for (const y of [-149, limit + 0.01, limit, limit - 0.01]) {
      tipAt.y = y;
      expect(c.belowFrame).toBe(y > limit);
      expect(c.pointAt).toBe(y > limit ? 'frame' : undefined);
      expect(inFrame(c.plant)).toBe(y <= limit);
    }
  });
  it('answers an empty camera press with the seed ring and a full leaf stroke together for over three seconds', () => {
    const c = enter(0.4);
    c.plant.store = c.plant.reserve = 0;
    c.down('camera', seed);
    c.up();
    for (let i = 0; i < 36; i++) {
      expect(c.hungryPreview).toBe(true);
      expect(c.preview).toBe(0);
      expect(c.pointAt).toBe('leaf');
      expect(c.demo?.part).toBe('leaf');
      wait(c, 0.1);
    }
    c.down('leaf', seed);
    expect(c.hungryPreview).toBe(false);
    c.up(true);
  });
  it('makes an unlit head wait even when there is enough in the seed', () => {
    const c = prepared({ ...portrait, y: -150 }),
      p = c.plant;
    c.down('leaf', seed, 1, undefined, 0);
    const a = c.grip!.anchor;
    c.drag({ x: -85, y: 0 }, { x: a.x - 85, y: a.y });
    c.up();
    wait(c, 2.6);
    const height = now(c),
      earned = c.opening,
      before = p.store;
    pull(c);
    wait(c, 3);
    expect(inSun(p)).toBeUndefined();
    expect(c.bump?.kind).toBe('light');
    expect(earned).toBeGreaterThan(0);
    expect(c.opening).toBe(earned);
    expect(p.store).toBe(before);
    expect(now(c)).toBe(height);
    expect(c.ready).toBe(false);
  });

  it('leaves the lamp where it landed and accepts another way to light a low blade', () => {
    const c = prepared();
    c.down('light', seed);
    c.drag({ x: 0, y: 98 }, seed);
    c.up();
    wait(c, 1.5);
    expect(c.blind).toBeGreaterThan(0.98);
    expect(c.canPose).toBe(true);
    pull(c);
    wait(c, 18);
    expect(c.blind).toBeGreaterThan(0.98);
    snap(c);
    expect(c.photo).toBeDefined();
  });

  it('earns the portrait via a higher blade, once the last finger lifts', () => {
    const c = prepared(),
      p = c.plant;
    const saved = p.store;
    leaf(c);
    expect(p.leaves).toHaveLength(3);
    expect(p.store).toBeCloseTo(saved - leafCost);
    expect(p.leaves[2].joint.y).toBeLessThanOrEqual(-131);
    wait(c, 1.78);
    expect(p.leaves[2].lit && p.leaves[2].wet).toBe(true);
    pull(c, true);
    wait(c, 18, true);
    expect(inFrame(p)).toBe(true);
    expect(p.store).toBeGreaterThanOrEqual(bloomCost);
    expect(c.ready).toBe(true);
    expect(c.photo).toBeUndefined();
    c.up();
    wait(c, 0.95, true);
    expect(c.photo).toBeUndefined();
    wait(c, 33);
    expect(c.canPose).toBe(true);
    expect(c.shot).toBe(-1);
    snap(c);
    const original = c.photo;
    wait(c, 0.3);
    c.down('camera', seed);
    c.up();
    expect(c.photo).toBe(original);
    expect(c.shot).toBeGreaterThan(0);
    expect(p.won).toBeUndefined();
    const exposure = c.shot;
    wait(c, 0.5, true);
    expect(c.shot).toBeCloseTo(exposure + 0.5);
    wait(c, 4);
    const height = now(c);
    c.down('stem', seed);
    c.drag({ x: 0, y: 43 }, { x: 0, y: faceTip(p).y + 43 });
    expect(c.bow.y).toBe(43);
    c.up();
    wait(c, 1);
    expect(c.bow.y).toBeLessThan(0.1);
    expect(now(c)).toBe(height);
  });

  it('cancels a pending paid pull without undoing existing growth', () => {
    const c = enter(),
      p = c.plant;
    trace(c, deep);
    leaf(c);
    wait(c, 3);
    pull(c, true);
    c.up(true);
    const height = now(c);
    expect(height).toBeGreaterThan(76);
    wait(c, 10);
    expect(now(c)).toBe(height);
    expect(p.drag).toBeUndefined();
    expect(c.photo).toBeUndefined();
  });

  it('will search for water even with nothing to pay and never spend that safety margin on a shoot', () => {
    const c = enter(124),
      p = c.plant;
    p.store = p.reserve = 0;
    trace(c, [[126, 128]]);
    expect(c.bump?.kind).toBe('stone');
    expect(c.dust).toBeUndefined();
    const stop = root(c);
    wait(c, 105);
    expect(root(c)).toBe(stop);
    const { via, to } = c.demo!;
    trace(c, [
      [via!.x, via!.y],
      [to.x, to.y],
    ]);
    const well = drinking(p)!;
    expect(well).toBe(to);
    expect(p.store + p.reserve).toBe(0);
    wait(c, 61);
    expect(well.stock).toBe(well.seconds);
    pull(c);
    expect(now(c)).toBe(76);
    leaf(c);
    wait(c, 34);
    pull(c);
    wait(c, 15);
    expect(c.canPose).toBe(true);
    leaf(c);
    wait(c, 1.5);
    pull(c);
    wait(c, 20);
    snap(c);
    expect(c.photo).toBeDefined();
  });
  it('only branches at a visible bud or a tip and never from a bare-soil touch', () => {
    const c = enter(7),
      p = c.plant;
    const roots = structuredClone(p.roots);
    c.down('soil', seed, 0, root(c));
    c.drag(p.water[2], p.water[2]);
    c.up();
    trace(c, deep, p.roots[1].path[2]);
    expect(p.roots).toEqual(roots);
    trace(c, deep, bud(p));
    expect(p.roots.length).toBe(3);
    expect(p.water[2].contact).toBeDefined();
  });
  it('never moves the lamp when calling for a shot', () => {
    const c = prepared();
    const x = c.plant.level.wall.x;
    snap(c);
    wait(c, 2);
    expect(c.plant.level.wall.x).toBe(x);
    expect(c.blind).toBe(0);
  });
  it('curls a long dry root back up to water instead of refusing a vertical stroke', () => {
    const c = enter(),
      p = c.plant;
    trace(c, [[126, 128]]);
    trace(c, [
      [14, 148],
      [-125, 148],
    ]);
    expect(root(c).y).toBeCloseTo(148, 0);
    expect(drinking(p)).toBeUndefined();
    p.store = 0;
    p.reserve = 0;
    trace(c, [[-125, 82]]);
    expect(p.water[0].contact).toBeDefined();
    expect(p.store).toBe(0);
  });
  it('starts the replay from the second tip when that is where the child tapped', () => {
    const c = enter(1);
    const point = root(c, 1);
    c.down('root', seed, 0, point);
    c.up();
    expect(c.demo?.from).toBe(point);
    expect(c.demo?.via).toBeDefined();
    expect(c.demo?.age).toBe(0);
  });
  it('answers a tapped tip with a complete drag without moving or charging it', () => {
    const c = enter(4);
    const before = root(c);
    c.down('root', seed, 0, before);
    c.up();
    expect(root(c)).toBe(before);
    expect(c.demo?.from).toBe(before);
    expect(c.demo?.via).toBeDefined();
    expect(c.demo?.age).toBe(0);
    wait(c, 90);
    expect(c.firstDrag).toBeUndefined();
    expect(c.plant.water[1].stock).toBe(c.plant.water[1].seconds);
  });
  it('waits for a real delivery under a displaced lamp before posing', () => {
    const c = enter();
    trace(c, deep);
    c.down('light', seed);
    c.drag({ x: 2, y: 98 }, seed);
    c.up();
    wait(c, 0.2);
    expect(c.canPose).toBe(false);
    wait(c, 9);
    expect(c.canPose).toBe(true);
    pull(c);
    wait(c, 29);
    expect(c.photo).toBeUndefined();
    expect(c.blind).toBeCloseTo(1);
    expect(c.shootable).toBe(true);
  });
  it('counts coincident strokes only once as an active intake', () => {
    const c = enter();
    for (let i = 0; i < 18; i++) trace(c, deep, bud(c.plant));
    expect(drinking(c.plant)).toBeDefined();
    expect(c.plant.roots.length).toBeLessThanOrEqual(9);
    const contact = tip(drinking(c.plant)!.route!);
    expect(c.plant.roots.some((r) => r.path.includes(contact))).toBe(true);
  });
  it('can still drink after many unproductive dry scribbles', () => {
    const c = enter(),
      p = c.plant;
    for (let i = 0; i < 22; i++) {
      trace(c, [[i % 2 ? 160 : -160, 28]], bud(p));
    }
    expect(drinking(p)).toBeUndefined();
    expect(p.roots.length).toBeLessThanOrEqual(9);
    trace(c, deep, root(c, 1));
    expect(drinking(p)).toBe(p.water[2]);
    leaf(c);
    wait(c, 8);
    expect(inSun(p)).toBeDefined();
  });
});
