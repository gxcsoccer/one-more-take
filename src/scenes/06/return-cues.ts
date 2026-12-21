import { t, lang } from '../../i18n';
import type { Direction } from '../../sim/hat';
import type { Marks } from './direct-return';
import { nameplates, type Point } from './hands';
import { reaction, stations, type Homeward } from './homeward';
import { ease, lerp } from './pose';
import { arrow, slate, teachingHand, trail, type Paint } from './signals';

const cream = '#fff8de',
  gold = '#ffcc64',
  frost = '#97f5ff',
  fire = '#ff8d52';
const colour = (dir: Direction) => (dir > 0 ? fire : frost);

function boiler(p: Paint, r: Homeward, q: Marks) {
  const { u, sign, surface } = q;
  const { line, dot, plaque, vapour, boiling, chase } = p;
  const { reading: s, leg } = r;
  const spout = q.reverse!;
  const size = Math.max(0.43, u);
  const time = r.game.time;
  if (leg === 'boil' || leg === 'sail' || leg === 'lower' || r.effect?.site === 'pool') {
    const x = sign.x + 36 * u,
      y = sign.y + 89 * u;
    line(3 * u, cream, q.level.x, q.level.y, q.level.x + 16 * u, q.level.y, x - 50 * size, y);
    plaque(x, y, size, 143, r.liquid + ' mL', frost);
  }
  if (!s.boiling && leg !== 'sail') return;
  // The pipe is outside the frame in the close-up. In portrait a
  // glint following it would otherwise cross the dark lower margin.
  if (r.zoom < 0.15) chase(spout.pipe, (time * 1.26) % 1.37, u, cream);
  if (s.boiling) boiling(surface, u, time);
  // Bubbles break at the surface. The first visible droplets appear
  // higher up. Point into the clear region, never into the white mist.
  function jet(at: Point, show: boolean) {
    const { x, y } = at;
    vapour(at, u, time);
    if (!show) return;
    const right = x + 177 * u + 91 * size < innerWidth ? 1 : -1;
    const gap = at === surface ? 62 : 44;
    if (at === surface) {
      const xx = x - right * 161 * u,
        yy = y - 141 * u;
      line(2.9 * u, frost, xx, yy, x - right * 20 * u, yy);
      dot(x - right * 20 * u, yy, 4 * u, frost);
      plaque(xx, yy, size, 163, lang === 'zh' ? '小水滴' : 'Tiny drops', frost);
    }
    const label = x + right * 173 * u,
      top = y - 73 * u;
    line(3.1 * u, gold, label, top, x + right * 20 * u, y - gap * u);
    dot(x + right * 20 * u, y - gap * u, 5 * u, gold);
    plaque(label, top, size, 184, t('hat.hose'));
  }
  jet(surface, r.zoom > 0.72);
  if (leg === 'sail' && spout.spouting) jet(spout.steam, r.zoom < 0.28);
}

function lights(p: Paint, r: Homeward, q: Marks, drag?: { dir: Direction; at: Point }, picked?: Direction) {
  const { arc, glow, power, guide } = p;
  const { u, heat, cold } = q;
  const k = Math.max(0.57, u);
  const held = drag?.dir ?? picked,
    t = r.now;
  const pulse = 0.5 - 0.5 * Math.cos(t * 4.6);
  if (r.available && (!r.pack || (r.filming && held))) {
    for (const name of stations) {
      if (!r.filming && name !== r.goal) continue;
      const at = q[name],
        tint = r.filming ? (held ? colour(held) : cream) : colour(r.need);
      const radius = (56 + 4 * pulse) * u;
      arc(at.x, at.y, radius, '#40252894', 6 * k);
      arc(at.x, at.y, radius, tint, (held || !r.filming ? 4.6 : 2.8) * k);
    }
    for (const dir of [-1, 1] as const) {
      if (!r.filming && dir !== r.need) continue;
      const at = dir > 0 ? heat : cold,
        chosen = held === dir;
      arc(at.x, at.y, u * (89 + 5 * pulse), chosen ? cream : colour(dir), (chosen ? 6 : 3.2) * k);
      if (chosen && !drag) glow(at.x, at.y, 94 * u, colour(dir));
    }
    if (drag) power(drag.at, drag.dir, t, k);
    else if (!picked && r.goal && r.cue >= 0) {
      if (r.leg === 'release') {
        const at = q.key;
        guide.point({ x: at.x, y: at.y - 31 * u }, at, 0.5 - 0.5 * Math.cos(5 * r.cue), ease(r.cue / 0.18));
      } else teachingHand(p, r.need > 0 ? heat : cold, q[r.goal], r.need, r.cue, t, k);
    }
  }
  if (r.pack && q.pack && !drag) {
    const dir = r.pack.dir,
      key = dir > 0 ? heat : cold;
    const f = ease(r.flight);
    const at = { x: lerp(key.x, q.pack.x, f), y: lerp(key.y, q.pack.y, f) };
    const size = k * (1 - 0.2 * f);
    if (f < 1) trail(p, key, q.pack, dir, k);
    power(at, dir, t, size);
    if (f === 1 && !r.effect?.wrong) {
      arc(at.x, at.y, 41 * size, '#302037', 8 * size);
      arc(at.x, at.y, 41 * size, cream, 6 * size, r.progress);
    }
  }
}

export function returnCues(
  p: Paint,
  r: Homeward,
  q: Marks,
  drag?: { dir: Direction; at: Point },
  picked?: Direction
) {
  const { game: g, leg, fault } = r;
  if (g.mode === 'change') return slate(p, 2, g.age, !r.filming);
  const { u, reverse: rig, clap } = q;
  if (!rig) return;
  const { guide, glow, sparks, chase, plaque, coldMotes, heatHaze } = p;
  const k = Math.max(0.43, u),
    a = g.journey.age;
  if (r.zoom < 0.2 && g.mode === 'return' && leg !== 'home') {
    const tags = nameplates(q);
    plaque(Math.max(67 * k, tags.ring.x), tags.ring.y, k, 126, t('hat.part5'));
    plaque(tags.air.x, tags.air.y, k, 98, t('hat.part8'));
    if (rig.iced) plaque(q.key.x, q.key.y - 85 * u, k, 114, Math.round(g.journey.temperature) + '°C', frost);
    if (!g.journey.seated && r.effect?.site !== 'pool')
      plaque(q.sign.x + 34 * u, q.sign.y + 90 * u, k, 108, t('hat.part7'));
  }
  if (g.mode === 'ready' || g.arrow) {
    const b = g.arrow ? g.celebrationAge - (g.final ? 5.95 : 4.15) : g.age;
    glow(clap.x, clap.y, u * 74, gold);
    arrow(p, clap, 1, u * 21, cream);
    if (b >= 1.3) guide.point({ x: clap.x, y: clap.y - 54 * u }, clap, 0.5 - 0.5 * Math.cos(b * 4));
    return;
  }
  boiler(p, r, q);
  if (r.pack?.site === 'ring' && r.flight === 1)
    chase(rig.gripPath, (g.time * 0.83) % 1.4, u, gold, r.pack.dir === 1);
  if (leg === 'melt' || leg === 'release') sparks(rig.receiver, a / 0.77, u * 1.43, gold);
  if (leg === 'drop' || leg === 'slip') {
    sparks(rig.receiver, (a - 0.51) / 0.66, u * 1.76, gold);
    if (leg === 'slip') chase(rig.gripPath, (a - 0.58) / 1.26, u * 1.21, gold, true);
    else if (a > 0.92 && a < 3.26) glow(q.key.x, q.key.y, u * 79, gold);
  }
  if (leg === 'home') p.fallingStars(a / 3, q.brim, u);
  const e = r.effect;
  if (e && r.flight === 1 && e.dir < 0) coldMotes(q[e.site], g.time, u, 0.76);
  if (fault && e) {
    const at = q[e.site];
    const strength = ease(r.failureAge / 0.37) * ease((reaction - r.failureAge) / 0.65);
    if (e.dir < 0) coldMotes(at, g.time, u * 1.38, strength);
    else if (e.site !== 'pool' || r.reading.water > 29) heatHaze(at, u, g.time, strength);
    if (e.site === 'air' || e.site === 'ring' || (e.site === 'key' && !g.journey.ice)) {
      for (const side of [-1, 1]) {
        const x = at.x + side * u * (85 + 6 * Math.sin(6 * g.time));
        arrow(p, { x, y: at.y }, side * e.dir, u * strength * 18, colour(e.dir));
      }
    } else if (e.dir < 0) sparks(at, (r.failureAge % 1.36) / 1.08, u * 1.83, frost, 19);
  }
  lights(p, r, q, drag, picked);
}
