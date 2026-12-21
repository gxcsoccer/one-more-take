import * as T from 'three';
import { between, point } from '../../kit/props/rig';
import type { Stage } from '../../kit/stage';
import { clamp, ease } from '../../sim/body';
import { organs, type Part } from './meal';
import type { Film } from './film';
import { v, node, prop, joint, pivot, shadow, type Load } from './props';
import { mechanism } from './parcel';
import { delivery, bubbles } from './delivery';
import { droppers, outlet } from './fittings';
import { bite, bit, remnant, cream, liquid } from './food';

export const mounts = ['Bite', 'Push', 'Mix', 'Gain', 'Dry'];
const setNames = ['teeth', 'throat', 'stomach', 'small-bowel', 'large-bowel'];
const plugs = ['Jaw', 'Sleeve', 'Back', 'Back', 'Back'];
export function puppet(stage: Stage, load: Load) {
  const foot = v(-0.417649, 0, 30.556);
  const actor = joint(stage.scene, foot);
  actor.scale.setScalar(0.974);
  const board = prop(actor, load('player'), 'Desk', v());
  shadow(stage, foot, 31, 12);
  const head = prop(node(board, 'Head'), load('profile-head'), 'Nape', v());
  const face = node(head, 'Face'),
    eye = node(head, 'Eye'),
    sleeves = ['SleeveL', 'SleeveR'].map((key) => node(board, key));
  const note = pivot(node(board, 'Hook'), load('pin-note'), 'Paper');
  note.rotation.set(0, -0.145, -0.166);
  const gust = pivot(node(head, 'Puff'), load('gust'), 'Puff');
  const parts = setNames.map((id, i) => prop(node(board, mounts[i] + 'Seat'), load(id), plugs[i], v()));
  const marks = mounts.map((n) => node(board, n + 'Mark'));
  const aims = mounts.map((n) => node(board, n + 'Aim'));
  const pinches = [1, 2, 3].map((i) => node(parts[1], 'Pinch' + i));
  const hinges = ['Bottom', 'Top', 'Tongue'].map((n) => node(parts[0], n));
  const stops = hinges.map((h) => h.position.y);
  const sac = node(parts[2], 'Sac'),
    coils = node(parts[3], 'Coils'),
    rim = node(parts[4], 'Haustra');
  // All paths are measured once in the coordinate system of the wooden puppet.
  const tracks = parts.map((part, i) =>
    Array.from({ length: [8, 12, 12, 33, 33][i] }, (_, j) => between(actor, node(part, 'Path' + (j + 1))))
  );
  for (let i = 0; i < 3; i++) {
    const seam = tracks[i].at(-1)!.lerp(tracks[i + 1][0], 0.5);
    tracks[i + 1][0].copy(seam);
  }
  for (let i = 0; i < 3; i++) tracks[3][30 + i].z = [3.786, 4.084, 4.113][i];
  tracks[3][32].set(-7.656, 5.426, 4.113);
  tracks[4][0].copy(tracks[3][32]);
  const curves = tracks.map((path) => new T.CatmullRomCurve3(path));
  const path = (i: number, f: number) => curves[i].getPointAt(clamp(f));
  const trap = mechanism(actor, path);
  const carry = delivery(actor, load, sleeves[1]);
  const burp = bubbles(actor, path);
  const valve = outlet(actor, path(2, 0.84).add(v(0, 0, 1.05)), 0.93);
  const squeeze = droppers(actor, 2.91, 22.63, 4.13, 0.66, 3.12);
  const offer = between(actor, node(parts[0], 'Offer'));
  const bolus = bite(actor, load);
  const debris = Array.from({ length: 7 }, () => bit(actor, load, 'crumb'));
  const specks = Array.from({ length: 8 }, () => bit(actor, load, 'grain'));
  const drips = Array.from({ length: 5 }, () => bit(actor, load, 'drop'));
  const dry = remnant(actor, load);
  const marker = joint(actor);
  const juice = Array.from({ length: 4 }, () => liquid(actor, load, 'juice'));
  const paste = cream(actor);
  const gustStars = node(gust, 'Stars');
  const from = face.position.clone();
  const glimmer = node(head, 'Ear');
  const aim = (part: Part) => point(aims[organs.indexOf(part)]);
  const walk = (i: number, f: number) => {
    const p = actor.localToWorld(path(i, f));
    return stage.toClient(p.x, p.y, p.z);
  };
  function pose(f: Film, beak: T.Vector3) {
    const m = f.food,
      t = f.time,
      w = f.wind;
    trap(f);
    const active = m.part;
    const bob = f.wobble('mouth') * 0.48;
    const jaw = Math.max(active === 'mouth' ? m.mouth.contact : 0, bob);
    // Two tentative nibbles show the hinge without taking the child's bite.
    const tease = f.invitation;
    const welcome = active === 'mouth' && !m.eaten ? 0.5 + 0.5 * Math.sin(t * 3.2) : 0;
    const motion = f.wobble('arm', 0.84);
    sleeves[0].rotation.z = 0.055 - Math.sin(t * 1.57) * 0.028 - motion * 0.7 - f.wind * 0.35;
    sleeves[1].rotation.z = -0.055 + Math.sin(t * 1.71) * 0.026 + motion * 0.94 + f.wind * 0.48;
    carry.draw(f);
    burp(f);
    eye.scale.y = (1 - 0.93 * Math.pow(Math.max(0, Math.cos(2.13 * t)), 84)) * (1 - 0.72 * w);
    eye.scale.x = 1 + 0.3 * w;
    face.position.copy(from);
    face.position.y += 0.09 * jaw;
    head.rotation.z = -0.035 * w - 0.06 * m.back;
    actor.rotation.z = 0.012 * Math.sin(t * 12) * w + 0.0045 * jaw;
    note.rotation.z = -0.166 + 0.052 * Math.sin(t * 2.9) + f.wobble('pin') * 0.43;
    hinges[0].position.y = stops[0] + 0.82 * jaw - 0.2 * w + 0.07 * welcome + 0.47 * tease;
    hinges[1].position.y = stops[1] - 0.37 * jaw - 0.22 * tease;
    hinges[2].position.y = stops[2] + 0.25 * jaw + 0.48 * Math.sin(Math.PI * m.swallowing);
    gustStars.visible = f.waste || (active === 'mouth' && !m.eaten);
    gust.visible = w > 0.002;
    const gustSize = f.waste ? 1.39 : 1;
    gust.scale.set(Math.max(0.001, w * 1.09 * gustSize), Math.max(0.001, w * 0.97 * gustSize), 1);
    gust.rotation.set(-0.124, 0.282, 0.242 - 0.24 * w);
    const force = active === 'gullet' ? m.throatPosition : 0;
    const g = m.gullet;
    const flow = ease(m.since / 0.77);
    const throat = active === 'gullet';
    pinches.forEach((p, i) => {
      const phase = [0.14, 0.311, 0.477][i];
      const band = throat ? g.tightness(g.level.start + phase * (g.level.exit - g.level.start)) : 0;
      p.scale.x = 1 - 0.39 * band - 0.2 * f.wobble('gullet') - 0.21 * m.back;
      p.scale.y = 1 + 0.19 * band + 0.12 * m.hiccup;
    });
    const mix = active === 'stomach',
      rock = mix ? m.lean : 0;
    const jig = f.wobble('stomach', 0.98) * Math.sin(18 * t) + m.juice * 0.84;
    sac.rotation.z = rock * 0.22 + (mix ? m.tilt : 0) + 0.05 * Math.sin(t * 1.7) + 0.13 * jig;
    sac.scale.set(1 + 0.053 * jig - 0.068 * rock, 1 - 0.13 * jig + 0.059 * rock, 1);
    valve(m, t);
    squeeze(mix, Math.max(m.juice, m.stomach.strain));
    const rumble = active === 'small' ? Math.exp(-m.spent * 2) : 0;
    coils.position.y = -4.628 + 0.12 * f.wobble('small') + 0.102 * rumble;
    rim.position.y = -1.404 + 0.17 * f.wobble('large');
    coils.scale.x = 1 + 0.071 * f.wobble('small', 0.98) * Math.sin(t * 14);
    rim.scale.y = 1 + 0.035 * f.wobble('large', 0.98) * Math.sin(t * 12);
    const chew = active === 'mouth',
      thin = active === 'small',
      thick = active === 'large';
    bolus.base.visible = chew || throat;
    if (chew) {
      const at = offer.clone().lerp(path(0, 0), ease(Math.min(m.eaten, 1) + jaw));
      at.y += welcome * 0.1;
      at.x += tease * 0.88;
      if (f.newBite < 1) {
        at.lerp(actor.worldToLocal(beak), 1 - f.newBite);
        at.y += 2.83 * Math.sin(f.newBite * Math.PI);
      }
      if (m.swallowing) at.copy(path(0, m.swallowing));
      if (m.hiccup > 1e-4) {
        const u = (m.time - m.jam) / 1.45;
        const q = u < 0.54 ? ease(u / 0.54) : 1 - ease((u - 0.54) / 0.46);
        at.lerp(path(0, 0), ease(q * 4)).lerp(path(0, q), ease(q * 5));
        at.y -= 0.44 * m.hiccup;
      }
      marker.position.copy(at);
    } else if (throat) {
      marker.position.copy(path(1, force));
      marker.position.y += m.back * 0.46;
    } else if (mix) marker.position.copy(path(2, 0.29 + 0.71 * m.hold));
    else if (thin || thick) marker.position.copy(path(thin ? 3 : 4, m.flow));
    else marker.position.copy(offer);
    if (bolus.base.visible) {
      bolus.base.position.copy(marker.position);
      bolus.base.position.z += 0.26;
      bolus.base.scale.setScalar(chew ? 1 - 0.18 * jaw - 0.19 * m.swallowing : 0.68);
      bolus.base.rotation.z = throat
        ? -0.78 + 0.24 * Math.sin(t * 6)
        : (f.newBite - 1) * 2.93 + 0.18 * jaw + 0.35 * m.hiccup;
      bolus.draw(m.eaten, m.mouth.wet, t, 1, jaw);
    }
    debris.forEach((b, i) => {
      b.visible = mix && m.stomach.progress < 1;
      if (!b.visible) return;
      const a = i * 2.39 + m.stomach.flow;
      b.position.copy(marker.position);
      b.position.x += Math.cos(a + jig * 0.9) * (1.38 + 0.59 * jig) * flow;
      b.position.y += Math.sin(a + jig) * 0.87 * flow + jig * Math.sin(i * 2.8 + t * 13) * 1.24;
      b.position.z += 0.51;
      b.scale.setScalar((0.51 - 0.39 * m.stomach.progress) * Math.min(1, (1 - m.stomach.progress) * 6));
      b.rotation.z = a;
    });
    paste.visible = (mix && m.stomach.progress > 0) || (thin && m.split < 1);
    if (paste.visible) {
      paste.position.copy(marker.position);
      paste.position.z = Math.max(4.98, paste.position.z + 1.23);
      const size = mix ? m.stomach.progress * (1.47 - 0.31 * m.hold) : 1.32 * (1 - m.split);
      paste.scale.set(size * 1.41, size * 0.78, size * 0.52);
      paste.rotation.z = mix ? m.tilt : Math.sin(m.flow * 21) * 0.29;
    }
    juice.forEach((b, i) => {
      b.visible = mix || (thin && m.split > 0 && m.split < 1);
      if (!b.visible) return;
      if (thin) {
        b.position.copy(marker.position);
        b.position.x += (i % 2 ? 1 : -1) * (3.18 - 3.11 * m.split);
        b.position.y += 1.37 * (1 - m.split) + 0.36 * (i - 1.5);
        b.position.z += 0.8;
        b.scale.setScalar(0.39 * Math.sin(Math.PI * m.split));
        b.rotation.z = i % 2 ? -0.73 : 0.73;
        return;
      }
      const a = i * 2.37 + m.stomach.flow;
      b.position.copy(marker.position);
      b.position.x += Math.cos(a) * 1.08 * (1 - m.hold);
      b.position.y += Math.sin(a) * 0.69 * (1 - m.hold);
      b.position.z += 0.64;
      b.scale.setScalar((0.34 + 0.083 * m.stomach.strain + 0.27 * m.juice) * (1 - 0.61 * m.hold));
      b.rotation.z = a;
    });
    dry.food.visible = (thin && m.split > 0.18) || thick;
    if (dry.food.visible) {
      dry.food.position.copy(marker.position);
      dry.food.position.z += 0.29;
      dry.food.position.y -= m.ended ? ease(m.since / 0.51) * 2.21 : 0;
      dry.food.rotation.z = thick && m.flow < 0.21 ? 1.49 : Math.sin(m.flow * 25) * 0.17;
      dry.draw(thick ? m.fraction : 0, t);
      dry.food.scale.multiplyScalar(
        (thin ? 0.77 * ease((m.split - 0.18) / 0.72) : 0.79) * (m.ended ? 1 - ease(m.since / 0.26) : 1)
      );
    }
    specks.forEach((b, i) => {
      const particle = thin || thick ? m.small.particles[i] : undefined;
      if (thick && particle && !particle.pass) {
        b.visible = dry.food.visible && !m.ended;
        b.position.copy(dry.food.position).add(v((i - 3) * 0.52, -0.62 + 0.15 * Math.cos(i * 3), 1.23));
        b.scale.setScalar(0.35);
        return;
      }
      b.visible = !!particle && m.split > 0.23;
      if (!particle || !b.visible) return;
      const degree = m.transit(particle);
      b.position.copy(path(3, m.flow + 0.029 * (i - 2)));
      b.position.z += 0.83;
      if (!particle.pass && m.flush > 0) {
        b.position.lerp(marker.position.clone().add(v((i - 3) * 0.52, -0.62, 1.23)), ease(m.flush * 2));
      }
      if (particle.pass) {
        b.position.x += Math.cos(i * 4) * degree * 1.18;
        b.position.y += degree * 1.57;
      }
      b.scale.setScalar(
        (0.67 + 0.038 * Math.cos(t * 4 + i) - 0.32 * m.flush) *
          ease((m.split - 0.23) / 0.73) *
          clamp((1 - degree) * 7)
      );
    });
    drips.forEach((b, i) => {
      const particle = thick ? m.large.particles[i] : undefined;
      const d = particle ? m.transit(particle) : 0;
      b.visible = !!particle && (!!particle.pass || m.returningDrop === particle) && d < 1;
      if (!b.visible) return;
      b.position.copy(marker.position);
      b.position.z += 1.26;
      b.position.x += 1.41 * Math.sin(i) * d;
      b.position.y += d * 1.27;
      b.scale.setScalar(0.47 * (1 - 0.64 * d));
    });
  }
  return { actor, board, marks, aim, walk, marker, note, head, glimmer, sleeves, tips: carry.tips, pose };
}
export type Puppet = ReturnType<typeof puppet>;
