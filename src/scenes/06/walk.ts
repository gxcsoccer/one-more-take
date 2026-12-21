import { CylinderGeometry, Mesh } from 'three';
import { launchMark, travel } from '../../sim/hat';
import { clamp, ease, footClearance, initial, lerp } from './pose';
import { closeUpEnd, unlock, type Crossing } from './crossing';
import type { magician } from './magician';
import { v } from './props';

export const bank = -12.6,
  width = 18.4,
  deck = 11.55,
  z = 15.7,
  edge = -16.34,
  landing = 9.95,
  chest = 21.37,
  lip = 18.6,
  post = 33.36;
const arch = (u: number) => 4 * clamp(u) * (1 - clamp(u));
const windowAt = (t: number, a: number, b: number, r = 0.3) => ease((t - a) / r) * ease((b - t) / r);

const rest = initial();
export function action(g: Crossing) {
  const { phase, age: t, s } = g,
    back = phase === 'reset',
    flying = phase === 'leap',
    bow = phase === 'bow',
    air = phase === 'air';
  const wet = g.fault === 'wet',
    warm = g.fault === 'warm';
  const fail = g.failureAge;
  const show = windowAt(fail, 0.71, closeUpEnd, 0.4);
  const rescue = wet ? ease((g.rescueAge - 0.49) / 1.13) : 0;
  const waiting = phase === 'ice';
  const ready = air || flying || bow || back;
  const retreat = back ? ease((t - 0.62) / 1.85) : 0;
  // First the collar clears, then the weight drops. The latch has its
  // own travel and comes to rest before the lid begins to move.
  const unpin = phase === 'unlock' ? ease((t - unlock.drop) / 0.61) : ready ? 1 - retreat : 0;
  const slide = phase === 'unlock' ? ease((t - unlock.slide) / 0.48) : ready ? 1 - retreat : 0;
  const open = phase === 'unlock' ? ease((t - unlock.open) / 0.89) : ready ? 1 - retreat : 0;
  const expose = (part: 'piston' | 'air') => (phase === part ? clamp((t - 0.27) / 0.97) : 0);
  const metal = g.filming ? 1 : phase === 'piston' ? expose('piston') : phase === 'unlock' || ready ? 1 : 0;
  const cloth = g.filming ? 1 : air ? expose('air') : flying || bow ? 1 : 0;
  const walk = phase === 'walk' ? clamp((t - 0.13) / 2.07) : 0;
  const lift =
    air || g.site === 'air'
      ? s.gas < 20
        ? (s.gas - 20) / 28
        : clamp((s.gas - 20) / (launchMark - 20))
      : flying || bow
        ? 1
        : 0;
  const rise = back ? 1 - retreat : lift;
  const hop = flying ? clamp((t - 0.34) / 0.98) : bow || back ? 1 : 0;
  const crown = flying ? ease((t - 1.45) / 0.38) : bow ? 1 : back ? 1 - ease((t - 0.2) / 0.53) : 0;
  const peek = g.testing ? g.since : -1;
  const shiver = wet ? show : windowAt(peek, 1.08, 2.72);
  const hot = warm && g.warmWater;
  const test = hot ? windowAt(fail, 0.18, 1.15, 0.36) : 0;
  const yelp = hot ? arch((fail - 0.93) / 0.74) : 0;
  const dip = wet ? ease((fail - 0.1) / 0.53) * (1 - rescue) : Math.max(test, windowAt(peek, 0.4, 1.94, 0.61));
  const pad = bank + width * g.wetAt;
  const feeling = g.phase === 'pool' && g.site === 'pool' && g.pack === -1 && s.ice > 0;
  const probe = (feeling ? 1 : warm && !g.warmWater ? show : 0) * (0.5 - 0.5 * Math.cos(g.time * 6));
  // The stuck bolt gives way under neither tug. The second pull
  // unbalances the duck and it sits, both feet still kicking.
  const jam = g.fault === 'jam';
  const tug = jam
    ? windowAt(fail, 0.27, 1.65, 0.17)
    : phase === 'piston' && !g.pack && !g.fault
      ? windowAt(t, 1.18, 3.05)
      : 0;
  const sit = jam ? ease((fail - 1.41) / 0.47) * (1 - ease((fail - 3.88) / 0.83)) : 0;
  const bounce = sit * Math.exp(-3.8 * Math.max(0, fail - 1.8)) * Math.sin(15 * Math.max(0, fail - 1.8));
  // A folding bellows pitches the top-heavy magician forward. The
  // open rim hides the hat first. The two feet pop back out last.
  const low = g.fault === 'low';
  const tumble = low ? ease((fail - 0.51) / 1.15) * (1 - ease((fail - 3.69) / 1.11)) : 0;
  const knock = phase === 'walk' ? windowAt(t, 2.04, 2.87, 0.17) : 0;
  const reach = air && !g.fault && !g.pack ? windowAt(t, 1.21, 3.19) : 0;
  const buzz = Math.sin(g.time * 32);
  const launch = arch(hop);
  // Let the raised wing sweep past the beak before turning out to
  // the audience. A partial thaw at zero gets the tentative probe only.
  const fan = hot ? windowAt(fail, 1.26, 3.57) * (0.77 + 0.22 * Math.sin((fail - 1.26) * 14)) : 0;
  const turn = hot ? windowAt(fail, 2.95, 4.69, 0.46) : 0;
  const groan = jam || low ? show * (1 - sit) * (1 - tumble) : 0;
  const scan = waiting ? ease(t / 0.46) : phase === 'walk' ? 1 - ease(t / 0.34) : windowAt(peek, 1.6, 3.64, 0.61);
  const p = { ...rest, s };
  p.time = g.time;
  p.boardVisible = p.arrow = g.arrow;
  p.earned = bow && g.filming ? g.lamps : 0;
  p.wind = g.time * 2.7;
  p.deck = deck;
  p.shiver = shiver;
  p.peck = 0.7 * dip + 0.64 * probe + 0.17 * tug + 0.25 * groan + 0.12 * Math.sin(4 * g.time);
  p.point = Math.max(
    windowAt(peek, 0, 1.13),
    0.25 * dip,
    waiting ? 0.46 + 0.22 * Math.cos(5 * t) : 0,
    probe * 0.69,
    knock,
    tug,
    0.78 * sit,
    reach,
    fan,
    yelp,
    launch * 0.63
  );
  p.look =
    0.46 *
    Math.max(
      scan,
      turn,
      wet ? 0.06 : shiver * 0.62,
      groan,
      windowAt(t, 2.44, 3.83) * (phase === 'piston' || air ? 1 : 0),
      bow ? ease(t / 0.71) : 0
    );
  // Keep the beak facing the clasp during the tug. On the forward
  // tumble the spin axis runs across the open hole, not towards camera.
  if (jam || low) p.look = 0;
  if (low) p.spin = 0.316 * ease(tumble / 0.29);
  p.dip = dip + 0.62 * probe - 0.76 * reach + 0.42 * tug - 1.81 * fan - 0.64 * yelp + 0.39 * knock + sit;
  p.moustache = 0.46 * buzz * (shiver + groan + 1.8 * yelp + fan) + 0.059 * Math.sin(9 * g.time);
  p.lockShake = tug + (jam ? 0.57 * groan : 0);
  p.prize = crown;
  p.open = open;
  p.fall = unpin * travel;
  p.bow = bow ? arch((t - 0.14) / 1.04) : 0;
  const step = walk * 7,
    tread = Math.sin(Math.PI * step);
  p.stride = walk;
  const x0 = edge + (wet ? (pad - 3.63 - edge) * dip : 1.61 * dip) + 0.76 * probe;
  const x =
    phase === 'pool' || waiting
      ? x0
      : phase === 'walk'
        ? lerp(edge, landing, walk)
        : back
          ? lerp(chest, edge, retreat)
          : lerp(landing, chest, hop);
  p.sink = flying ? arch((t - 1.21) / 0.87) : tumble;
  const y = back
    ? lerp(lip, deck, retreat) + 4.8 * arch(retreat)
    : deck +
      (lip - deck) * (air || flying || bow ? rise : 0) +
      4.33 * launch +
      3.1 * yelp -
      0.3 * dip -
      9 * p.sink +
      5.16 * arch(rescue);
  const feet = lerp(y, lip + 5.62, tumble) + 5.13 * arch(tumble) + 1.03 * bounce;
  p.jump = feet - deck;
  const pitch =
    0.32 * yelp -
    0.19 * dip -
    0.17 * probe -
    0.15 * knock +
    0.15 * tug * Math.sin(14 * t) +
    0.17 * reach +
    0.14 * groan * buzz -
    0.31 * p.bow +
    0.18 * launch +
    0.79 * sit +
    0.13 * bounce -
    2.93 * tumble;
  return {
    p,
    x:
      lerp(x, chest - 1.46, tumble) -
      4.46 * arch(tumble) -
      1.97 * yelp +
      0.1 * buzz * shiver +
      0.36 * knock * Math.sin(22 * t) +
      (jam ? 1.39 * tug * (0.59 + 0.41 * Math.cos(10 * fail)) : 0) +
      3.76 * sit,
    y: feet,
    sit,
    tumble,
    slide,
    depth: z + 1.4 * dip,
    pitch,
    tread,
    dip,
    probe,
    fan,
    yelp,
    groan,
    open,
    metal,
    cloth,
    rise,
    crown,
    retreat,
    rescue,
    show,
    back,
    step,
  };
}
export type Action = ReturnType<typeof action>;

export function puppeteer(duck: ReturnType<typeof magician>) {
  const feet = duck.body.children.filter((o) => o.position.y === 0.85).map((o) => ({ o, at: o.position.clone() }));
  const toe = feet.find(({ at }) => at.x > 0 && at.z > 0)!.o as Mesh;
  const leg = new Mesh(new CylinderGeometry(0.47, 0.52, 1, 12), toe.material);
  duck.body.add(leg);
  const hip = v(1.76, 3.23, 2.2);
  const up = v(0, 1, 0),
    axis = v(),
    key = v();
  return (a: Action) => {
    const { p, x, y, depth, pitch, step, tread, dip, probe } = a;
    duck.draw(p);
    const standing = footClearance(pitch);
    // The tilted duck lands on the lower tangent of its round body.
    const sin = Math.sin(pitch),
      cos = Math.cos(pitch);
    const seat = 1.054 * (Math.hypot(7.4 * sin, 4 * cos) + 1.5 * sin - 5 * cos);
    const support = lerp(standing, seat, a.sit) * (1 - a.tumble);
    duck.body.position.set(x, y + support + 0.53 * tread ** 2, depth);
    duck.body.rotation.z = pitch + 0.04 * Math.sin(2 * Math.PI * step) + 0.028 * p.shiver * Math.sin(p.time * 37);
    duck.body.rotation.x = 0.087 * tread;
    for (const { o, at } of feet) {
      const near = at.z > 0;
      const advance = near ? tread : -tread;
      const foot = near && at.x > 0 ? 1 : 0;
      o.position.copy(at);
      o.position.x += 1.52 * advance + foot * (1.65 * dip + 1.71 * probe - 0.72 * a.sit + a.yelp * 1.76);
      o.position.y += 1.1 * Math.max(0, advance) - 0.68 * dip * foot + (0.32 * probe + 2.1 * a.yelp) * foot;
      const kick = Math.sin(p.time * 19 + (near ? 0 : Math.PI));
      o.position.y += Math.max(a.sit, a.tumble) * (0.86 + 0.5 * kick);
      o.rotation.z = 0.26 * advance - 0.38 * dip * foot + (a.sit + a.tumble) * (0.23 + 0.52 * kick);
    }
    axis.subVectors(hip, toe.position);
    leg.position.lerpVectors(hip, toe.position, 0.5);
    leg.scale.y = axis.length();
    leg.quaternion.setFromUnitVectors(up, axis.normalize());
    return duck.key.getWorldPosition(key).add(v(0, 12, 0));
  };
}
