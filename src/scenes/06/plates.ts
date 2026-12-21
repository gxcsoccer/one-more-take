import { t } from '../../i18n';
import { clamp, ease, lerp, lampDelay, lampTravel, secondsPerLamp, type Pose } from './pose';
import { capacity, parts, type Part } from '../../sim/hat';
import { nameplates, type Point } from './hands';
import type { Positions } from './set';
import type { Trick } from './rules';

const brass = '#ffda8e',
  enamel = '#122430',
  cream = '#fff4d5';

// Reserve a place for each transfer label before arranging thermometers.
export function transfer(q: Positions, station: Part | 'key', u: number) {
  const signs = nameplates(q);
  const tag = station === 4 ? signs.piston : signs.ring;
  if (station === 0 || station === 4) return { x: Math.max(74 * u, tag.x), y: tag.y + 55 * u };
  const point = station === 'key' ? q.reverse!.key : station === 1 && q.reverse ? q.reverse.steam : q.parts[station];
  const [dx, dy] = { key: [-132, 34], 1: [107, 60], 2: [154, 6], 3: [-135, 32] }[station];
  return {
    x: Math.max(74 * u, Math.min(innerWidth - 74 * u, point.x + dx * u)),
    y: Math.max(innerHeight * 0.1 + 22 * u, point.y + dy * u),
  };
}
export function engravings(c: CanvasRenderingContext2D) {
  function lamp(x: number, y: number, r: number, ink: string) {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  function plaque(x: number, y: number, u: number, width: number, label: string, ink = cream, frame = brass) {
    c.save();
    c.translate(x, y);
    const h = Math.max(7.8, 20 * u),
      w = (width * u) / 2;
    c.fillStyle = enamel;
    c.strokeStyle = frame;
    c.lineWidth = Math.max(1.2, 2.6 * u);
    c.beginPath();
    c.roundRect(-w, -h, 2 * w, 2 * h, 8 * u);
    c.fill();
    c.stroke();
    lamp(-w + 7 * u, 0, 2.45 * u, frame);
    lamp(w - 7 * u, 0, 2.45 * u, frame);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '800 ' + Math.max(11, 28 * u) + 'px ui-rounded,system-ui';
    c.fillStyle = ink;
    c.fillText(label, 0, 1.5 * u, 2 * w - 22 * u);
    c.restore();
  }
  function labels(g: Trick, q: Positions, u: number) {
    const signs = nameplates(q);
    const labelPart = (point: Point, tag: Point, key: string, edge: number) => {
      c.save();
      c.lineWidth = 3.2 * u;
      c.strokeStyle = brass;
      c.beginPath();
      c.moveTo(point.x - edge * u, point.y);
      c.lineTo(tag.x, tag.y);
      c.stroke();
      c.restore();
      plaque(tag.x, tag.y, u, 126, t(key));
    };
    labelPart(q.parts[0], signs.ring, q.reverse ? 'hat.part5' : 'hat.part0', 63);
    if (!q.reverse) labelPart(q.parts[4], signs.piston, 'hat.part4', 31);
    if (q.reverse?.spouting) {
      // The hot gas is invisible. Point into the clear space below the mist.
      const { x, y } = q.reverse.steam;
      c.save();
      c.strokeStyle = brass;
      c.lineWidth = 3.2 * u;
      c.beginPath();
      c.moveTo(signs.column.x, signs.column.y);
      c.lineTo(x + 9 * u, y - 43 * u);
      c.stroke();
      lamp(x + 9 * u, y - 43 * u, 5 * u, brass);
      c.restore();
    }
    if (!q.reverse || q.reverse.spouting)
      plaque(signs.column.x, signs.column.y, u, q.reverse ? 167 : 115, t(q.reverse ? 'hat.hose' : 'hat.part1'));
    plaque(signs.air.x, signs.air.y, u, 98, t('hat.part2'));
    const water = q.sign;
    const scaleX = water.x + 33 * u;
    plaque(scaleX, water.y + 92 * u, u, 106, t('hat.part3'));
    if (g.s.ice === 0) {
      const scaleY = water.y + 144 * u;
      c.save();
      c.strokeStyle = cream;
      c.lineWidth = 3.8 * u;
      c.beginPath();
      c.moveTo(q.level.x, q.level.y);
      c.lineTo(q.level.x + 21 * u, q.level.y);
      c.lineTo(scaleX - 48 * u, scaleY);
      c.stroke();
      c.restore();
      plaque(
        scaleX,
        scaleY,
        u,
        123,
        (g.s.fill > 0 && g.s.fill * capacity < 0.5 ? '<1' : Math.round(capacity * g.s.fill)) + ' mL',
        '#bcfaff'
      );
    }
    if (g.s.boiling && !g.underSteam) {
      if (q.reverse) plaque(water.x, water.y - 236 * u, u, 132, t('hat.boil'));
      else {
        const { x, y } = q.surface;
        // The leader stops in the clear hot gap. White droplets form above it.
        const tx = x + 162 * u,
          ty = y - 100 * u;
        c.save();
        c.strokeStyle = brass;
        c.lineWidth = 3.2 * u;
        c.beginPath();
        c.moveTo(tx, ty);
        c.lineTo(x + 19 * u, y - 43 * u);
        c.stroke();
        lamp(x + 19 * u, y - 43 * u, 5 * u, brass);
        c.restore();
        plaque(tx, ty, u, 167, t('hat.hose'));
        plaque(x - 124 * u, y - 99 * u, u, 124, t('hat.boil'));
      }
    }
    if (q.reverse?.iced)
      plaque(q.reverse.key.x, q.reverse.key.y - 85 * u, u, 114, Math.round(g.journey.temperature) + '°C', '#aff6ff');
    plaque(q.heat.x, q.heat.y + 96 * u, u, 128, t('hat.source'), cream, '#ffaf70');
    plaque(q.cold.x, q.cold.y + 96 * u, u, 128, t('hat.sink'), cream, '#73e7ff');
  }
  // The same warm wisps travel in both directions. The blue source
  // receives energy from the part, never blows "cold" into it.
  function stream(
    q: Positions,
    point: Point,
    station: Part | 'key',
    d: number,
    u: number,
    age: number,
    time: number
  ) {
    if (!d || age > 0.82 || age < 0) return;
    const a = d === 1 ? q.heat : point,
      b = d === 1 ? point : q.cold;
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const bend = Math.min(76 * u, Math.hypot(dx, dy) * 0.17);
    const path = (s: number, offset: number) =>
      [
        a.x + dx * s + offset * u * Math.sin(s * 17 + time * 4),
        a.y + dy * s - 4 * s * (1 - s) * bend + offset * u * Math.cos(s * 25 - time * 4),
      ] as const;
    c.save();
    // Keep the thermometer legible even on the short diagonal to the cold pad.
    c.beginPath();
    c.rect(0, 0, innerWidth, innerHeight);
    c.rect(
      q.sign.x - Math.max(30, 74 * u),
      q.sign.y - Math.max(13, 37 * u),
      Math.max(60, 148 * u),
      Math.max(26, 74 * u)
    );
    c.clip('evenodd');
    const alpha = 1 - ease((age - 0.23) / 0.59);
    for (let i = 0; i < 6; i++) {
      const f = (time * 1.14 + i / 6) % 1;
      const offset = i % 2 ? 7 : -7;
      c.globalAlpha = alpha * Math.sin(f * Math.PI);
      c.strokeStyle = i % 2 ? '#ff833f' : '#ffdb84';
      c.lineWidth = 5.6 * u;
      c.beginPath();
      for (let n = 0; n < 12; n++) {
        const p = path(clamp(f - (11 - n) * 0.008), offset);
        if (n === 0) c.moveTo(...p);
        else c.lineTo(...p);
      }
      c.stroke();
      const [x, y] = path(f, offset);
      lamp(x, y, 7.6 * u, '#ffb050');
      lamp(x - u, y - 1.5 * u, 4.4 * u, '#fffad2');
    }
    c.globalAlpha = alpha;
    // Mount the heat label beside the receiving part. A moving centre
    // of a long arc can be half a stage away, over the duck or the hat.
    const { x, y } = transfer(q, station, u);
    c.beginPath();
    c.moveTo(point.x + Math.sign(x - point.x) * 47 * u, point.y);
    c.lineTo(x, y);
    c.lineWidth = 2.4 * u;
    c.strokeStyle = '#ffd293';
    c.stroke();
    plaque(x, y, u, 136, t(d > 0 ? 'hat.absorb' : 'hat.lose'), '#ffda8d', '#f68c4a');
    c.restore();
  }
  function heat(g: Trick, q: Positions, u: number) {
    const j = g.journey;
    if (q.reverse && j.ice) stream(q, q.reverse.key, 'key', j.direction, u, g.time - j.contact, g.time);
    for (const i of parts) {
      const at = i === 1 && q.reverse ? q.reverse.steam : q.parts[i];
      stream(q, at, i, g.sign[i], u, g.time - g.lastContact[i], g.time);
    }
  }
  function award(q: Positions, p: Pose, u: number) {
    if (p.earned > 0) {
      const cx = Math.min(innerWidth - 218 * u, Math.max(218 * u, q.clock.x));
      const y = q.clock.y + 146 * u;
      c.save();
      c.fillStyle = '#331c27';
      c.strokeStyle = brass;
      c.lineWidth = 3.3 * u;
      c.beginPath();
      c.roundRect(cx - 211 * u, y - 26 * u, 422 * u, 52 * u, 26 * u);
      c.fill();
      c.stroke();
      const lit = Math.min(p.lights, Math.max(0, 1 + Math.floor((p.earned - lampTravel) / lampDelay)));
      plaque(cx, y + 54 * u, u, 252, secondsPerLamp + ' s × ' + lit + ' = ' + lit * secondsPerLamp + ' s', brass);
      for (const [i, from] of q.bulbs.entries()) {
        const x = cx + (i - 5.5) * 33.6 * u;
        lamp(x, y, 14 * u, '#936537');
        lamp(x, y, 11.4 * u, '#432b2b');
        if (i >= p.lights || p.earned <= i * lampDelay) continue;
        const f = ease((p.earned - i * lampDelay) / lampTravel);
        c.shadowColor = '#ffbb22';
        c.shadowBlur = 16 * u;
        lamp(lerp(from.x, x, f), lerp(from.y, y, f) - 65 * u * 4 * f * (1 - f), lerp(18, 11.8, f) * u, '#fff7c9');
        c.shadowBlur = 0;
      }
      c.restore();
    }
    if (p.arrow || p.ready) {
      const { x, y } = q.clap;
      c.save();
      c.translate(x + 2 * u, y + 5 * u);
      c.scale(u, u);
      c.fillStyle = '#ffcf60';
      c.strokeStyle = cream;
      c.lineWidth = 5;
      c.shadowColor = '#ffbb48';
      c.shadowBlur = (4 + 3 * Math.sin(p.time * 4)) * u;
      c.beginPath();
      c.moveTo(-18, -24);
      c.lineTo(24, 0);
      c.lineTo(-18, 24);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
  }
  return { labels, heat, award, plaque };
}
