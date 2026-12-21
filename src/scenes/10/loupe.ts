import * as T from 'three';
import { point } from '../../kit/props/rig';
import type { Stage } from '../../kit/stage';
import { clamp, ease, mix } from '../../sim/body';
import type { Film } from './film';
import { organs } from './meal';
import { bulbs, jaws, outlet } from './fittings';
import { bit, bite, remnant, liquid, cream } from './food';
import { node, prop, shadow, v, type Load } from './props';

// The glass is a second, working miniature of the selected organ.
// Both sets take their poses from one bite. Changing the lens is free.
function teeth(root: T.Object3D, load: Load) {
  const model = prop(root, load('bite'), 'Screen', v());
  const top = node(model, 'Upper'),
    jaw = node(model, 'Lower'),
    tongue = node(model, 'Tongue');
  const morsel = bite(model, load);
  const at = node(model, 'Bite').position.clone();
  const y = [top.position.y, jaw.position.y, tongue.position.y];
  return (f: Film) => {
    const m = f.food;
    const occupied = m.part === 'mouth';
    const contact = Math.max(f.wobble('mouth', 0.32) * 0.66, occupied ? m.mouth.contact : 0, f.invitation * 0.57);
    const slide = m.swallowing;
    const snap = m.hiccup;
    top.position.y = y[0] - contact * 2.023;
    jaw.position.y = y[1] + contact * 1.852;
    tongue.position.y = y[2] + Math.sin(Math.PI * slide) * 1.18 + 0.15 * Math.sin(f.time * 3);
    tongue.rotation.z = 0.117 - 0.07 * contact - 0.16 * snap;
    morsel.base.visible = occupied && slide < 0.87;
    if (!morsel.base.visible) return;
    morsel.base.position.copy(at);
    morsel.base.position.x += 3.91 * snap + 5.58 * slide;
    morsel.base.position.y += Math.sin(f.time * 2.67) * 0.14 - snap * 0.57 + Math.sin(Math.PI * slide) * 0.48;
    morsel.base.rotation.z = snap * 0.59 + slide * 1.51;
    const scale = (1.92 - 0.38 * contact) * (1 - ease((slide - 0.53) / 0.34)) * f.newBite;
    morsel.base.scale.set(scale, scale * (1 - 0.51 * contact), scale);
    morsel.draw(m.eaten, m.mouth.wet, f.time, 1.08, contact);
  };
}

function squeeze(root: T.Object3D, load: Load) {
  const part = prop(root, load('push'), 'Screen', v()),
    wave = node(part, 'Wave');
  const edges = [-1, 1].flatMap((side) =>
    Array.from({ length: 15 }, (_, i) => {
      const band = node(part, (side === 1 ? 'R' : 'L') + (1 + i));
      return { band, side, x: band.position.x, y: band.position.y };
    })
  );
  const lump = bite(part, load);
  const top = node(part, 'From').position,
    foot = node(part, 'To').position;
  return (f: Film) => {
    const m = f.food,
      inTube = m.part === 'gullet' || m.swallowingNow;
    const near = m.hiccup;
    const on = inTube || near > 0.1;
    const u = m.swallowingNow ? 0 : m.inGlass;
    const y = inTube ? mix(top.y, foot.y, u) + m.back * 0.72 : top.y + 0.57 - 1.76 * near;
    const weight = Math.max(
      m.back,
      near,
      inTube && (m.pushing || (m.down > 0 && m.down < 1)) ? 0.86 : 0,
      f.wobble('gullet')
    );
    const pinch = clamp(y + (m.back > 0.05 ? -2.374 : 2.374), 1.08, 14.18);
    for (const edge of edges) {
      const force = Math.exp(-(((edge.y - pinch) / 1.053) ** 2)) * weight;
      edge.band.position.x = edge.x - edge.side * force * 1.926;
      edge.band.scale.x = 1 + 0.216 * force;
    }
    wave.visible = weight > 0.16;
    wave.position.y = pinch;
    lump.base.visible = on;
    if (on) {
      lump.base.position.set(0, y, top.z + 0.37);
      lump.base.rotation.z = Math.sin(f.time * 5.7) * 0.09 + m.back * 0.64;
      lump.base.scale.setScalar(inTube ? 1.23 : 1.67);
      lump.draw(m.eaten, m.mouth.wet, f.time, 1, near);
    }
  };
}

function churn(root: T.Object3D, load: Load) {
  const model = prop(root, load('mix'), 'Screen', v());
  const pool = node(model, 'Pool'),
    wall = node(model, 'Wall'),
    batch = node(model, 'Batch');
  const axis = node(model, 'Stir').position,
    start = node(model, 'Entry').position;
  const pieces = Array.from({ length: 11 }, () => bit(model, load, 'crumb'));
  const drops = Array.from({ length: 5 }, () => liquid(model, load, 'juice'));
  const valve = outlet(root, v(-6.48, -2.25, 2.76), 1.13);
  const squeeze = bulbs(model, 4.36, 11.11, 2.95, 0.99, 0.97);
  return (f: Film) => {
    const m = f.food,
      p = m.stomach;
    const occupied = m.part === 'stomach';
    const tilt = occupied ? m.tilt : 0;
    const squash = f.wobble('stomach', 0.74) * Math.sin(f.time * 19) + m.juice * 0.45;
    wall.rotation.z = tilt + (occupied ? m.lean * 0.21 : 0) + squash * 0.075;
    wall.scale.x = 1 - 0.055 * p.strain - 0.06 * squash;
    wall.scale.y = 1 - 0.075 * squash;
    const blended = occupied ? p.progress : 0;
    valve(m, f.time);
    squeeze(occupied, Math.max(m.juice, (1 - blended) * (0.5 + 0.5 * Math.cos(5 * f.time))));
    const arrive = ease(m.since / 1.03);
    pool.visible = occupied;
    if (occupied) {
      const s = (0.62 + 0.41 * blended) * (0.3 + 0.7 * arrive) * (1 - 0.79 * m.hold);
      pool.scale.set(s * (1 + 0.04 * tilt), s * (1 - 0.04 * tilt), 1);
      pool.rotation.z = -wall.rotation.z * 0.65 + m.juice * Math.sin(f.time * 11) * 0.21;
    }
    batch.visible = occupied && m.hold > 0;
    batch.scale.x = Math.sin(m.hold * Math.PI);
    pieces.forEach((b, i) => {
      b.visible = occupied && blended < 1;
      if (!b.visible) return;
      const theta = p.flow + i * 2.397;
      const fly = ease((m.since - i * 0.033) / 0.71);
      const radius = (0.51 + 0.4 * (i % 4)) * (1 + 0.32 * p.strain);
      b.position.copy(start).lerp(axis, fly);
      b.position.x += Math.cos(theta) * radius * (1.08 * fly + 0.13) + m.lean;
      b.position.y += Math.sin(theta) * radius * (fly + 0.09) + 0.89 * (1 - fly) * Math.sin(i * 2.81);
      b.position.z += 0.62 + 0.034 * i;
      b.rotation.set(0.6 * i, p.flow * 0.59, theta);
      b.scale.setScalar(0.55 * (1 - 0.79 * blended) * clamp((1 - blended) * 6));
    });
    drops.forEach((b, i) => {
      b.visible = occupied && (blended < 1 || m.juice > 0.04);
      if (!b.visible) return;
      const a = 1.25 * i + p.flow;
      b.position.copy(axis);
      b.position.x += 2.37 * Math.cos(a) + m.lean;
      b.position.y += Math.sin(a) * 2.28 + 1.12 + 0.51 * Math.sin(i + f.time * 6) + m.juice * (i % 2 ? 1.9 : -0.9);
      b.position.z += 0.93;
      const side = i % 2 ? 1 : -1;
      const fall = (m.since * 0.81 + i * 0.23) % 1;
      b.position.lerp(v(0.97 + side * 3.68, 10.28, 3.41), 1 - ease(fall * 1.6));
      b.scale.setScalar(0.41 * Math.max(m.juice, 1 - blended));
      b.rotation.z = -Math.cos(a) * 0.41;
    });
  };
}

function absorb(root: T.Object3D, load: Load, water: boolean) {
  const model = prop(root, load(water ? 'wring' : 'absorb'), 'Screen', v());
  const vessel = prop(node(model, 'Vessel'), load('vessel'), 'Back', v());
  const walls = node(model, 'Wall');
  const origins = Array.from({ length: 4 }, (_, i) => node(vessel, 'Cell' + (i + 1)));
  const xs = origins.map((c) => c.position.x);
  const leftovers = remnant(model, load);
  const inside = node(model, water ? 'Entry' : 'Inside').position;
  const through = node(model, 'Through').position,
    blood = node(model, 'Blood').position;
  const dots = Array.from({ length: water ? 5 : 7 }, () => bit(model, load, water ? 'drop' : 'grain'));
  const juice = Array.from({ length: water ? 0 : 4 }, () => liquid(model, load, 'juice'));
  const folds = Array.from({ length: water ? 0 : 9 }, (_, i) => node(model, 'Fold' + (i + 1)));
  const dollops = Array.from({ length: water ? 0 : 7 }, () => cream(model));
  const squeeze = !water ? bulbs(model, 5.71, 8.21, 2.91, 0.92) : undefined;
  const pads = water ? jaws(model) : undefined;
  const rinses = Array.from({ length: water ? 0 : 2 }, () => bit(model, load, 'drop'));

  return (f: Film) => {
    const m = f.food,
      t = f.time;
    const on = m.part === (water ? 'large' : 'small') && !m.ended;
    const tube = on ? (water ? m.large : m.small) : undefined;
    const dry = tube ? m.fraction : 0;
    pads?.(m, f.bench, t);
    squeeze?.(on, Math.sin(m.split * Math.PI));
    const at = water ? 'large' : 'small';
    const pulse = on ? Math.sin(clamp(m.spent / 0.76) * Math.PI) : 0;
    walls.scale.y = 1 + (water && !f.bench ? 0 : Math.sin(t * 2.95) * 0.04) + 0.2 * pulse + 0.14 * f.wobble(at);
    const wave = f.wobble(at, 1.06);
    folds.forEach((fold, i) => (fold.scale.y = 1 + wave * 0.31 * Math.sin(t * 8 - i * 0.88)));
    walls.rotation.z = 0.064 * wave * Math.sin(t * 12);
    walls.scale.x = 1 - 0.063 * wave;
    origins.forEach((c, i) => {
      c.position.x = xs[i] + 0.46 * Math.sin(t * 2 + i);
      c.rotation.z = 0.64 * Math.cos(i + t * 1.1);
    });
    const going = on ? m.flush : 0;
    const split = water ? 1 : m.split;
    leftovers.food.visible = on && (water || split > 0.19);
    if (leftovers.food.visible) {
      leftovers.draw(1, t);
      leftovers.food.position.copy(inside);
      leftovers.food.position.x += 7.71 * dry + 2.9 * going - (water ? 0.74 * m.back : 0);
      leftovers.food.position.y += 0.51 + 0.3 * pulse + 0.18 * Math.sin(t * 3.2);
      leftovers.food.scale.setScalar((1.58 - 0.74 * dry) * (1 - going));
      if (!water) {
        leftovers.food.position.set(-1.1 + Math.sin(t) * 0.21 + 2.1 * going, inside.y + 0.99, inside.z - 0.14);
        leftovers.food.scale.setScalar(0.97 * ease((split - 0.2) / 0.66) * (1 - going));
      }
    }
    dots.forEach((dot, i) => {
      const q = tube?.particles[i];
      dot.visible = !!q;
      if (!q || !tube) return;
      const d = water && i === 0 && !q.pass && !m.returningDrop ? 0.42 * m.back : m.transit(q);
      const cx = water
        ? leftovers.food.position.x + (0.78 - 0.33 * dry) * (i - 2)
        : mix(-5.42, 5.42, i / Math.max(1, tube.total - 1)) * (0.53 + 0.47 * split);
      const sy = water
        ? inside.y + 1.08 + 0.39 * Math.cos(i * 5.2)
        : inside.y + 0.93 * Math.sin(3.4 * i + 0.49) + 0.37 * Math.sin(i + t * 2.8);
      const middle = water ? mix(-4.73, 3.78, i / 4) : cx * 0.91;
      const x = mix(cx, middle, ease(d / 0.84));
      const y = d < 0.61 ? mix(sy, through.y, ease(d / 0.61)) : mix(through.y, blood.y, ease((d - 0.61) / 0.39));
      dot.position.set(
        mix(x + 0.18 * Math.sin(i + t * 2.2) + 0.75 * d, 6.17, !water && i === 0 ? m.carried : 0),
        y + 0.071 * Math.sin(i + t * 4.2),
        through.z + (water ? 1.75 : 0.36)
      );
      dot.rotation.z = Math.sin(i + t * 3) * 0.24;
      const leaving = !water && i === 0 ? ease((m.carried - 0.9) / 0.1) : 0;
      dot.scale.setScalar(
        (water ? 0.49 : 0.58 + (i % 3) * 0.021) * ease((split - 0.24) / 0.71) * (1 - going) * (1 - leaving)
      );
      // Keep the first crossing visible even if it is the only stroke.
      // A second gold bead above the stream comes in with the next stroke.
      if (!water && i === 0 && tube.count < 2) {
        dot.position.x = mix(x + 0.74 * d, 5.39, m.carried);
        dot.scale.setScalar(0.59 * ease((split - 0.24) / 0.71) * (1 - going));
      }
    });
    if (!water && tube && f.deliveryAge > 0) {
      dots.forEach((dot, i) => {
        if (!tube.particles[i]?.pass?.entered) return;
        const travel = ease((f.deliveryAge - 0.09 * i) / 1.32);
        dot.position.x = mix(dot.position.x, 6.32, travel);
        dot.scale.multiplyScalar(1 - ease((travel - 0.88) / 0.12));
      });
    }
    // Two blue drops accompany the nutrients through the small wall.
    // Leave them in the vessel until the photographer has the crossing.
    rinses.forEach((drop, i) => {
      const q = tube?.particles[i * 2];
      drop.visible = !!q && split > 0.29;
      if (!drop.visible || !q) return;
      const d = m.transit(q);
      const dx = i ? 1 : -1;
      const y =
        d < 0.61 ? mix(inside.y + 1.04, through.y, ease(d / 0.61)) : mix(through.y, blood.y, ease((d - 0.61) / 0.39));
      drop.position.set(dx * (2.34 + 0.73 * d + 0.09 * Math.cos(4 * t)), y + 0.26, through.z + 0.95);
      drop.scale.setScalar(0.49 * ease((split - 0.29) / 0.64) * (1 - going));
    });
    dollops.forEach((b, i) => {
      b.visible = on && split < 1;
      if (!b.visible) return;
      const a = i * 2.4;
      const s = (1 - split) * (0.75 + ease(m.since / 0.84) * 0.38);
      b.position.set(
        (i - 3) * (0.72 + 0.84 * split),
        inside.y + 0.52 * Math.sin(a + t * 2.3),
        inside.z + 0.38 * Math.cos(a)
      );
      b.scale.set(1.32 * s, (1.15 + 0.19 * Math.cos(a + t)) * s, 0.81 * s);
    });
    juice.forEach((b, i) => {
      const u = ease((split - 0.06 * i) / 0.72);
      b.visible = on && u > 0 && u < 1;
      if (!b.visible) return;
      b.position.set(
        (i % 2 ? -1 : 1) * (5.12 - (3.4 + (i < 2 ? 0 : 0.7)) * u),
        mix(7.49, inside.y, u) + 0.47 * Math.sin(u * Math.PI),
        3.28
      );
      b.scale.setScalar(0.54 * Math.sin(Math.PI * u));
      b.rotation.z = (i % 2 ? 1 : -1) * 0.96;
    });
  };
}
export function loupe(stage: Stage, load: Load, at = v(23.728493, 0, 20.732), size = 1) {
  const base = prop(stage.scene, load('easel'), 'Desk', at);
  const shade = shadow(stage, at, 18 * size, 14 * size);
  base.position.sub(at).multiplyScalar(size).add(at);
  base.scale.multiplyScalar(size);
  const glass = prop(node(base, 'Swap'), load('loupe'), 'Pivot', v());
  const source = node(glass, 'Source');
  const parts = organs.map(() => new T.Group());
  source.add(...parts);
  const drawings = [
    teeth(parts[0], load),
    squeeze(parts[1], load),
    churn(parts[2], load),
    absorb(parts[3], load, false),
    absorb(parts[4], load, true),
  ];
  function draw(f: Film) {
    const current = organs.indexOf(f.lens);
    parts.forEach((p, i) => (p.visible = i === current));
    drawings[current](f);
  }
  const focus = node(glass, 'Focus');
  const centre = () => point(focus);
  const lead = node(glass, 'Lead');
  const pixel = (x = 0, y = 0) => {
    const p = focus.localToWorld(v(x, y, 0));
    return stage.toClient(p.x, p.y, p.z);
  };
  const blank = () =>
    parts.forEach((p) => {
      p.visible = false;
    });
  return { draw, centre, pixel, lead, glass, source, base, shade, blank };
}
