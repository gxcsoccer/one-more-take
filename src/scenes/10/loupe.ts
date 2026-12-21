import * as T from 'three';
import { point } from '../../kit/props/rig';
import type { Stage } from '../../kit/stage';
import { clamp, ease, mix } from '../../sim/body';
import type { Film } from './film';
import { organs } from './meal';
import { bit, bite, remnant } from './food';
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
    const contact = Math.max(f.wobble('mouth', 0.32) * 0.66, occupied ? m.mouth.contact : 0);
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
      inTube = m.part === 'gullet';
    const near = m.hiccup;
    const on = inTube || near > 0.1;
    const u = m.inGlass;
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
  const drops = Array.from({ length: 5 }, () => bit(model, load, 'drop'));
  return (f: Film) => {
    const m = f.food,
      p = m.stomach;
    const occupied = m.part === 'stomach';
    const tilt = occupied ? m.tilt : 0;
    const squash = f.wobble('stomach');
    wall.rotation.z = tilt + (occupied ? m.lean * 0.21 : 0) + squash * 0.075;
    wall.scale.x = 1 - 0.055 * p.strain - 0.06 * squash;
    wall.scale.y = 1 - 0.075 * squash;
    const blended = occupied ? p.progress : 0;
    const arrive = ease(m.since / 1.03);
    pool.visible = occupied;
    if (occupied) {
      const s = (0.62 + 0.41 * blended) * (0.3 + 0.7 * arrive) * (1 - 0.79 * m.hold);
      pool.scale.set(s * (1 + 0.04 * tilt), s * (1 - 0.04 * tilt), 1);
      pool.rotation.z = -wall.rotation.z * 0.65;
    }
    batch.visible = occupied && p.opening > 0;
    batch.scale.x = p.opening;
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
      b.visible = occupied && blended < 1;
      if (!b.visible) return;
      const a = 1.25 * i + p.flow;
      b.position.copy(axis);
      b.position.x += 2.37 * Math.cos(a) + m.lean;
      b.position.y += Math.sin(a) * 2.28 + 1.12 + 0.51 * Math.sin(i + f.time * 6);
      b.position.z += 0.93;
      b.scale.setScalar(0.38 * (1 - 0.94 * blended));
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
  const secondaries = Array.from({ length: water ? 0 : 3 }, () => bit(model, load, 'drop'));

  return (f: Film) => {
    const m = f.food,
      t = f.time;
    const on = m.part === (water ? 'large' : 'small') && !m.ended;
    const tube = on ? (water ? m.large : m.small) : undefined;
    const dry = tube ? m.fraction : 0;
    const at = water ? 'large' : 'small';
    const pulse = on ? Math.sin(clamp(m.spent / 0.76) * Math.PI) : 0;
    walls.scale.y = 1 + Math.sin(t * 2.95) * 0.04 + 0.2 * pulse + 0.14 * f.wobble(at);
    origins.forEach((c, i) => {
      c.position.x = xs[i] + 0.46 * Math.sin(t * 2 + i);
      c.rotation.z = 0.64 * Math.cos(i + t * 1.1);
    });
    const going = tube?.flush ?? 0;
    leftovers.food.visible = water && on;
    if (leftovers.food.visible) {
      leftovers.draw(1, t);
      leftovers.food.position.copy(inside);
      leftovers.food.position.x += 7.71 * dry + 2.9 * going;
      leftovers.food.position.y += 0.51 + 0.3 * pulse + 0.18 * Math.sin(t * 3.2);
      leftovers.food.scale.setScalar((1.58 - 0.74 * dry) * (1 - going));
    }
    dots.forEach((dot, i) => {
      const q = tube?.particles[i];
      dot.visible = !!q;
      if (!q || !tube) return;
      const d = m.transit(q);
      const cx = water
        ? leftovers.food.position.x + (0.78 - 0.33 * dry) * (i - 2)
        : mix(-5.42, 5.42, i / Math.max(1, tube.total - 1));
      const sy = water
        ? inside.y + 1.08 + 0.39 * Math.cos(i * 5.2)
        : inside.y + 0.93 * Math.sin(3.4 * i + 0.49) + 0.37 * Math.sin(i + t * 2.8);
      const middle = water ? mix(-4.73, 3.78, i / 4) : cx * 0.91;
      const x = mix(cx, middle, ease(d / 0.84));
      const y = d < 0.61 ? mix(sy, through.y, ease(d / 0.61)) : mix(through.y, blood.y, ease((d - 0.61) / 0.39));
      dot.position.set(
        x + 0.18 * Math.sin(i + t * 2.2) + 0.75 * d,
        y + 0.071 * Math.sin(i + t * 4.2),
        through.z + (water ? 1.75 : 0.36)
      );
      dot.rotation.z = Math.sin(i + t * 3) * 0.24;
      dot.scale.setScalar((water ? 0.41 : 0.491 + (i % 3) * 0.021) * (1 - going));
    });
    // A blue bead accompanies the small intestine too. It is the
    // remaining water in the brown remnant that is pressed out later.
    secondaries.forEach((b, i) => {
      b.visible = on;
      if (!on) return;
      const w = i === 1 ? m.transit(m.small.particles[1]) : 0;
      b.position.set(2.74 * i - 1.61, inside.y + 0.87 - w * 8.4 + Math.sin(t * 2.3 + i) * 0.21, 2.91);
      b.scale.setScalar(0.29 * (1 - going));
    });
  };
}
export function loupe(stage: Stage, load: Load) {
  const at = v(23.728493, 0, 20.732);
  const base = prop(stage.scene, load('easel'), 'Desk', at);
  shadow(stage, at, 18, 14);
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
  return { draw, centre, pixel, lead, glass, source };
}
