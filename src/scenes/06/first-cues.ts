import type { Album } from '../../kit/album';
import { lang } from '../../i18n';
import { capacity, type Direction } from '../../sim/hat';
import { sites, unlock, type Crossing } from './crossing';
import type { Marks } from './focus';
import type { Point } from './hands';
import type { effects } from './hud';
import { ease, lerp } from './pose';

type Paint = ReturnType<typeof effects>['paint'];
const cream = '#fff8d9',
  gold = '#ffce59',
  ice = '#95f8ff',
  hot = '#ff9852',
  ink = '#302037';

function instrument({ c, line, dot }: Paint, g: Crossing, q: Marks) {
  const { x, y } = q.plate;
  const u = Math.max(q.unit, 7.4);
  const solid = g.liquid === 0;
  const freezing = g.s.water === 0 && !solid;
  const w = 18.26,
    h = 4.13;
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, 0.52);
  c.fillStyle = solid ? '#d8ffff' : '#fff2c9';
  c.fill();
  c.lineWidth = 0.46;
  c.strokeStyle = '#523023';
  c.stroke();
  c.lineWidth = 0.22;
  c.strokeStyle = solid ? ice : gold;
  c.stroke();
  const amount = g.liquid / capacity;
  line(0.47, '#b3cfdb', -7.83, 1.1, 7.83, 1.1);
  if (!solid) line(0.47, '#177bb3', -7.83, 1.1, -7.83 + 15.66 * amount, 1.1);
  else {
    dot(-7, -0.4, 1.06, '#037c75');
    line(0.27, 'white', -7.54, -0.44, -7.13, -0.06, -6.48, -0.88);
  }
  // The temperature stays put on the left while the water count and
  // the length of the blue bar fall independently on the right.
  const degrees = g.s.water > 0 ? Math.max(1, Math.round(g.s.water)) : 0;
  const left = solid ? -3.76 : -5.59;
  if (freezing) {
    c.beginPath();
    c.roundRect(left - 2.79, -1.56, 5.58, 2.32, 0.53);
    c.fillStyle = '#006b86';
    c.fill();
  }
  c.font = '850 1.83px system-ui,sans-serif';
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillStyle = freezing ? '#f4ffff' : '#173046';
  c.fillText(degrees + ' °C', left, -0.43, 5.04);
  c.fillStyle = solid ? '#014c64' : '#392424';
  c.fillText(g.liquid + ' mL ' + (lang === 'zh' ? '水' : 'water'), solid ? 3.61 : 2.86, -0.43, solid ? 8.92 : 10.7);
  c.restore();
}

// The heel breaks the surface. Keep the splash around that moving foot
// as the camera closes in, leaving the liquid and its reading in frame.
function splash({ c, dot }: Paint, toe: Point, u: number, amount: number, t: number) {
  if (amount <= 0) return;
  c.save();
  c.translate(toe.x, toe.y + u * 0.15);
  c.scale(u * amount, u * amount);
  c.strokeStyle = '#e0ffff';
  c.lineWidth = 0.15;
  for (let i = 0; i < 2; i++) {
    const r = 1.77 + i * 0.78 + 0.23 * Math.sin(t * 7 + i);
    c.beginPath();
    c.ellipse(0, 0.39, r, r * 0.3, 0, 0, 2 * Math.PI);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-1.64, 0.39);
  c.quadraticCurveTo(-1.67, -0.51, -2.85, -1.74);
  c.quadraticCurveTo(-1.47, -1.38, -1.12, -0.51);
  c.quadraticCurveTo(-1.19, -1.65, -0.68, -2.1);
  c.quadraticCurveTo(0.05, 0.84, 0.54, -0.93);
  c.quadraticCurveTo(1, -0.2, 1.15, -1.43);
  c.quadraticCurveTo(1.33, -2.05, 2.54, -2.63);
  c.quadraticCurveTo(1.47, -1.08, 1.84, -0.65);
  c.lineTo(3.1, -1.08);
  c.lineTo(1.57, 0.44);
  c.quadraticCurveTo(0, 1.29, -1.64, 0.39);
  const blue = c.createLinearGradient(0, -2, 0, 0.82);
  blue.addColorStop(0, '#ffffff');
  blue.addColorStop(0.58, '#75efff');
  blue.addColorStop(1, '#078bccbe');
  c.fillStyle = blue;
  c.fill();
  c.stroke();
  for (let i = 0; i < 11; i++) {
    const x = (i % 2 ? -1 : 1) * (1 + 2.9 * Math.cos(i * 2.57) ** 2);
    const y = -0.85 - 3.04 * Math.abs(Math.cos(i * 4 + 0.1)) + 0.27 * Math.cos(6 * t + i);
    const r = 0.11 + (i % 3) * 0.076;
    dot(x, y, r + 0.06, '#fff');
    dot(x, y, r, '#59dbff');
  }
  c.restore();
}

function arrow({ line }: Paint, at: Point, dir: number, u: number, colour: string) {
  const { x, y } = at;
  for (const [w, color] of [
    [0.97, ink],
    [0.58, colour],
  ] as const) {
    line(w * u, color, x - dir * 2.65 * u, y, x, y);
    line(w * u, color, x - dir * 1.15 * u, y - 1.19 * u, x, y, x - dir * 1.15 * u, y + 1.19 * u);
  }
}

function trail({ c, line }: Paint, from: Point, to: Point, dir: Direction, k: number) {
  c.save();
  c.setLineDash([1, 10 * k]);
  line(3.6 * k, dir > 0 ? hot : ice, from.x, from.y, to.x, to.y);
  c.restore();
}
function teachingHand(p: Paint, g: Crossing, q: Marks, k: number) {
  const b = g.cue;
  if (b < 0 || b >= 2.72) return;
  const travel = ease((b - 0.21) / 1.58);
  const from = q.source,
    to = q.target;
  const at = { x: lerp(from.x, to.x, travel), y: lerp(from.y, to.y, travel) };
  const { c, guide, power } = p;
  c.save();
  c.globalAlpha = ease(b / 0.18) * (1 - ease((b - 2.29) / 0.43));
  if (travel < 1) trail(p, at, to, g.need, k);
  power(at, g.need, g.now, k);
  c.restore();
  // Lift the hand away as soon as the pack lands. The token stays.
  if (travel < 1) guide.point(from, to, travel, ease(b / 0.18) * (1 - ease((b - 1.56) / 0.23)));
}

function photographs({ c, dot, glow }: Paint, film: HTMLCanvasElement, album: Album) {
  const negatives: (HTMLCanvasElement | HTMLImageElement)[] = [];
  // Use the existing optional JPEG store for the first picture until
  // the next clap. The checkpoint can outlive its photos.
  if (album.takes[0]) {
    const saved = new Image();
    saved.src = album.takes[0];
    negatives[0] = saved;
  }
  return (g: Crossing, q: Marks) => {
    if (g.phase === 'reset' || g.phase === 'pool' || g.phase === 'ice') negatives.length = 0;
    const walk = g.phase === 'walk' && g.age >= 2.87;
    const bow = g.phase === 'bow';
    const elapsed = walk ? g.age - 2.87 : bow ? g.age : -1;
    const index = bow ? 1 : 0;
    if ((elapsed >= 0 || g.phase === 'piston') && !negatives[index]) {
      const cell = document.createElement('canvas');
      cell.width = 256;
      cell.height = 162;
      const camera = cell.getContext('2d')!;
      const focus = bow ? q.crown : q.lock;
      const width = 43 * q.unit;
      const height = (width * cell.height) / cell.width;
      camera.drawImage(
        film,
        ((focus.x - width * 0.61) * film.width) / innerWidth,
        ((focus.y - height * (bow ? 0.99 : 0.58)) * film.height) / innerHeight,
        (width * film.width) / innerWidth,
        (height * film.height) / innerHeight,
        0,
        0,
        cell.width,
        cell.height
      );
      negatives[index] = cell;
      if (!index) album.add(0, cell.toDataURL('image/jpeg', 0.86), 'takes');
    }
    if (elapsed >= 0 && elapsed < 0.34) {
      c.save();
      c.globalAlpha = 0.91 * (1 - ease(elapsed / 0.34));
      c.fillStyle = '#fffdf0';
      c.fillRect(0, 0, innerWidth, innerHeight);
      c.restore();
    }
    if (g.fault || g.metalView > 0 || !negatives.length) return;
    const pictures = negatives.filter((pic) => !(pic instanceof HTMLImageElement) || pic.naturalWidth > 0);
    if (!pictures.length) return;
    c.save();
    const u = Math.min(innerWidth / 99, innerHeight / 72);
    c.translate(
      innerWidth * 0.044,
      innerHeight / 2 -
        Math.min(innerHeight / 2, innerWidth * 0.32) +
        Math.min(innerHeight * 0.155, innerWidth * 0.092)
    );
    c.scale(u, u);
    c.rotate(-0.042);
    c.fillStyle = '#21191b';
    c.beginPath();
    c.roundRect(0, -4.8, pictures.length * 12 + 0.4, 9.6, 0.37);
    c.fill();
    c.strokeStyle = gold;
    c.lineWidth = 0.18;
    c.stroke();
    pictures.forEach((pic, i) => {
      c.drawImage(pic, 12 * i + 0.55, -3.52, 11.27, 7.04);
      for (let j = 0; j < 6; j++)
        for (const y of [-4.43, 3.83]) {
          c.fillStyle = '#f9edbe';
          c.fillRect(12 * i + 1 + 1.9 * j, y, 1, 0.57);
        }
    });
    if (bow && g.filming) {
      for (let j = 0; j < 12; j++) {
        const x = 1.2 + 2 * j;
        dot(x, 6, 0.94, '#5c3e2e');
        dot(x, 6, 0.72, j < g.lamps ? cream : '#806354');
        if (j < g.lamps) glow(x, 6, 1.82, gold);
      }
    }
    c.restore();
  };
}

export function firstCues(p: Paint, film: HTMLCanvasElement, album: Album) {
  const { arc, guide, glint, glow, power, coldMotes, heatHaze, fallingStars, sparks, shimmer } = p;
  const snaps = photographs(p, film, album);
  return (g: Crossing, q: Marks, toe: Point, drag?: { dir: Direction; at: Point }, picked?: Direction) => {
    const { phase, age, fault, now: t, failureAge: a } = g;
    const { unit: u, crown, target, source, clap } = q;
    const k = Math.max(0.64, u / 16.3);
    if (g.showReading) instrument(p, g, q);
    if (phase !== 'bow' && phase !== 'leap' && phase !== 'reset' && !fault) {
      for (const side of [-1, 1]) {
        const twinkle = Math.max(0, Math.sin(t * 4 + side * 1.42)) ** 4;
        const x = crown.x + side * 2.69 * u,
          y = crown.y - (1.18 + side * 0.63) * u;
        if (twinkle > 0.01) {
          glow(x, y, 2.25 * u * twinkle, gold);
          glint(x, y, 1.41 * u * twinkle, '#ffffdf');
        }
      }
    }
    if (g.testing) splash(p, toe, u, ease((g.since - 1.03) / 0.14) * (1 - ease((g.since - 1.41) / 0.51)), t);
    if (fault === 'wet') splash(p, toe, u, ease((a - 0.64) / 0.23) * (1 - ease((a - 4.66) / 0.43)), t);
    const heated = g.site !== 'pool' || g.warmWater;
    if (heated && (fault === 'warm' || (g.pack === 1 && g.flight === 1))) {
      heatHaze(target, k, t, 0.94);
      shimmer(target, k * 1.68, t, 1);
    }
    if (phase === 'piston' && !g.filming && !fault && age >= 1.33 && age < 3.15 && !g.pack) {
      const f = ((age - 1.33) % 0.88) / 0.88;
      glow(lerp(q.lock.x, target.x, f), lerp(q.lock.y, target.y, f), 2.53 * u, gold);
    }
    if (fault === 'order') {
      if (g.insertPower === -1) coldMotes(target, t, k, 1);
      else if (heated) heatHaze(target, k, t, 0.9);
    }
    if (fault === 'jam' || fault === 'low') {
      const scale = ease(a / 0.42);
      const y = target.y + (fault === 'jam' ? 1.44 : 0.26) * u;
      for (const d of [-1, 1]) {
        const dir = fault === 'jam' ? d : -d;
        arrow(
          p,
          { x: target.x + u * d * (5.41 + 0.29 * Math.sin(t * 5)), y },
          dir,
          u * scale,
          fault === 'jam' ? '#ff7650' : ice
        );
      }
    }
    if (g.available) {
      const color = g.need > 0 ? hot : ice;
      const pulse = 0.5 - 0.5 * Math.cos(t * 4.6);
      if (!g.pack || (g.filming && (picked || drag))) {
        if (g.filming) {
          // Equal light on all three targets. Colour follows the child's
          // choice, never the answer key.
          const held = drag?.dir ?? picked;
          for (const name of sites) {
            const at = q[name];
            arc(
              at.x,
              at.y,
              u * (2.97 + 0.21 * pulse),
              held ? (held > 0 ? hot : ice) : cream,
              (held ? 4.3 : 2.76) * k
            );
          }
          for (const dir of [-1, 1] as const) {
            const key = dir === 1 ? q.heat : q.cold;
            const chosen = held === dir;
            arc(
              key.x,
              key.y,
              u * (4.83 + 0.31 * pulse),
              chosen ? cream : dir > 0 ? hot : ice,
              (chosen ? 6.2 : 2.62) * k
            );
            if (chosen && !drag) {
              glow(key.x, key.y, 5.34 * u, dir > 0 ? hot : ice);
              arc(key.x, key.y, u * 5.34, cream, 1.9 * k);
            }
          }
        } else {
          arc(target.x, target.y, u * (2.88 + 0.34 * pulse), color, 3.64 * k);
          arc(source.x, source.y, u * (4.75 + 0.57 * pulse), color, 3.32 * k);
        }
        if (drag) power(drag.at, drag.dir, t, k);
        else if (phase !== 'ice' && !picked) teachingHand(p, g, q, k);
      }
      if (g.pack) {
        const dir = g.pack;
        const key = dir === 1 ? q.heat : q.cold;
        const flight = ease(g.flight);
        const at = { x: lerp(key.x, q.pack.x, flight), y: lerp(key.y, q.pack.y, flight) };
        const size = g.site === 'pool' ? k * (1 - 0.39 * flight) : k;
        if (flight < 1) trail(p, key, q.pack, dir, k);
        else if (dir < 0) coldMotes(at, t, size, 1);
        power(at, dir, t, size);
        if (flight === 1 && !g.insertPower && dir === g.need) {
          arc(at.x, at.y, 41 * size, ink, 8 * size);
          arc(at.x, at.y, 41 * size, cream, 6 * size, g.progress);
        }
      }
    }
    if (phase === 'ice') {
      const b = g.cue;
      if (b >= 0) {
        const at = { x: q.duck.x - 4.23 * u, y: q.duck.y + 3.6 * u };
        guide.point(at, { x: at.x, y: at.y + 1.2 * u }, 0.5 - 0.5 * Math.cos(6 * b), ease(b / 0.18));
      }
      sparks(q.pool, age / 0.69, k * 1.67, ice, 18);
    }
    if (phase === 'walk') sparks(q.pool, age / 0.82, k * 2, ice, 29);
    if (phase === 'unlock') sparks(q.lock, (age - unlock.slide) / 0.71, k * 1.37, gold);
    if (phase === 'leap') sparks(q.air, age / 0.68, k * 1.18, hot);
    if (phase === 'bow') fallingStars(age / 2.5, { x: crown.x, y: crown.y - 10 * u }, k * 0.74);
    if (g.arrow) {
      const at = { x: clap.x + 1.1 * u, y: clap.y + 0.51 * u };
      glow(at.x, at.y, u * 3.26, gold);
      arrow(p, at, 1, u * 1.13, cream);
      if (age > 2.8) guide.point({ x: at.x - 1.3 * u, y: at.y - 1.8 * u }, at, 0.5 - 0.5 * Math.cos(4 * t));
    }
    snaps(g, q);
  };
}
