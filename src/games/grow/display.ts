import { challenge } from '../../kit/challenge';
import { diagram, questions } from './challenge';
import { capacity, clamp, mark, type Plant, type Sample, type Stars } from '../../sim/grow';
import { worldBook } from '../../kit/world';
import { arc, dot, glow, storeNotch, tau, type Art, type Brush } from './art';
import { levels } from './levels';
import { worldHud } from '../../kit/world-hud';
import type { View, Choose } from '../../kit/world-scene';

export interface Strip {
  stars: Stars;
  samples: Sample[];
  seconds: number;
}
export function decodeStrip(raw: unknown): Strip | null {
  const s = raw as Strip;
  if (
    !s ||
    !Array.isArray(s.stars) ||
    s.stars.length !== 3 ||
    !s.stars[0] ||
    s.stars.some((b) => typeof b !== 'boolean') ||
    !Number.isFinite(s.seconds) ||
    s.seconds <= 0 ||
    !Array.isArray(s.samples) ||
    !s.samples.length ||
    s.samples.length > 480
  )
    return null;
  if (
    !s.samples.every(
      (a) =>
        Array.isArray(a) &&
        a.length === 3 &&
        [0, 1].includes(a[0]) &&
        [0, 1].includes(a[1]) &&
        Number.isFinite(a[2]) &&
        a[2] >= 0 &&
        a[2] <= capacity
    )
  )
    return null;
  return s;
}

function shape(c: Brush, outline: string, fill: string, stroke?: string, width = 1.5) {
  const path = new Path2D(outline);
  c.fillStyle = fill;
  c.fill(path);
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(path);
  }
}
function droplet(c: Brush, fill: string, edge: string, fraction = 1) {
  const d = 'M0 -12C-2 -7 -9 0 -8 5C-7 14 7 14 8 5C9 0 2 -7 0 -12Z';
  shape(c, d, '#173544cc', edge);
  c.save();
  c.beginPath();
  c.rect(-11, 13 - 26 * fraction, 22, 26);
  c.clip();
  shape(c, d, fill);
  c.restore();
}
function icon(c: Brush, art: Art, n: number, p: Plant) {
  if (!n) {
    art.draw(c, p.won ? 'flower-4' : 'flower-0', 0, 0, 0.25);
  } else if (n === 1) {
    c.rotate(-0.71);
    if (p.wilted) {
      // A broken outline records a past wilt even after recovery.
      shape(c, 'M-16 1Q-11 -9 -3 -9L-6 -2L-1 0L-7 6Q-13 5 -16 1Z', '#b26636', '#ffd895');
      shape(c, 'M2 -10Q10 -10 16 -5Q13 6 -2 7L5 -1L0 -4Z', '#b26636', '#ffd895');
    } else art.draw(c, 'leaf-oval-lit', -13, 0, 0.27, 0.35);
  } else {
    const enough = p.store >= mark(p);
    if (enough) glow(c, 0, 0, 24, '255,201,50', 0.82);
    if (p.won && !enough) {
      c.scale(0.69, 0.69);
      arc(c, 0, 0, 21, '#081729', 6);
      arc(c, 0, 0, 21, '#d3edef91', 3.5);
      arc(c, 0, 0, 21, '#ffcb41', 4.9, p.store / capacity);
      storeNotch(c, art, p, false);
    }
    droplet(c, '#ffce2c', enough ? '#fffbc0' : '#fff2ac', enough ? 1 : 0);
  }
}
function evidence(c: Brush, p: Pick<Strip, 'samples'>) {
  c.save();
  c.translate(-73, -21);
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(0, i * 26);
    c.scale(0.66, 0.66);
    if (!i) {
      dot(c, '#fff2ad', 0, 0, 7);
      for (let j = 0; j < 8; j++) {
        c.rotate(tau / 8);
        c.fillStyle = '#ffdd71';
        c.fillRect(-1, 9, 2, 4);
      }
    } else droplet(c, i === 1 ? '#33cffe' : '#ffc72d', '#fff6ba');
    c.restore();
    const y = i * 26;
    c.fillStyle = '#a1bab633';
    c.fillRect(17, y - 7, 140, 14);
    const values = p.samples;
    const width = 140 / values.length;
    if (i < 2) {
      c.fillStyle = i === 0 ? '#fff1a4' : '#4cdbfc';
      values.forEach((a, j) => {
        if (a[i]) c.fillRect(17 + j * width, y - 4, width + 0.25, 8);
      });
    } else {
      c.beginPath();
      c.lineWidth = 2.4;
      c.strokeStyle = '#ffca25';
      values.forEach((a, j) => c.lineTo(17 + j * width, y + 8 - (16 * a[2]) / capacity));
      c.stroke();
    }
  }
  c.restore();
}

export function display(art: Art, choose: Choose) {
  const ask = challenge('grow', questions, (q) => (q.id === 'grow-P1' ? diagram(art) : undefined));
  const book = worldBook('grow', levels.length, decodeStrip);

  let review: Strip | undefined;
  const hud = worldHud(art, {
    count: levels.length,
    choose,
    challenge: ask,
    best: (id) => book.get(id)?.best ?? 0,
    review(id) {
      const record = book.get(id);
      const best =
        record?.bestRun ?? (record?.last?.stars.filter(Boolean).length === record?.best ? record?.last : undefined);
      if (!best) return false;
      review = review ? undefined : best;
      return true;
    },
  });
  function reset(n: number, fromTab: boolean) {
    review = fromTab ? book.get(n)?.bestRun : undefined;
    hud.reset(n);
  }
  function remember(p: Plant) {
    const stars = p.won!.stars;
    book.save(p.level.id, stars.filter(Boolean).length, { stars, samples: p.samples, seconds: p.time });
    hud.refresh();
  }
  function draw(c: Brush, p: Plant, v: View) {
    if (p.drag || p.won) review = undefined;
    if (review) {
      const size = clamp(1 / v.unit, 0.93, 1.35);
      c.save();
      c.translate(v.left / v.scale - 134 * size, -v.top / v.scale + 143 * size);
      c.scale(size, size);
      c.fillStyle = '#102c3bed';
      c.beginPath();
      c.roundRect(-111, -68, 222, 133, 23);
      c.fill();
      for (let i = 0; i < 3; i++) art.draw(c, review.stars[i] ? 'star-full' : 'star-empty', 34 * (i - 1), -45, 0.64);
      c.translate(0, 13);
      c.scale(1.12, 1.12);
      evidence(c, review);
      c.restore();
    }
    hud.draw(c, v, {
      icon: (ctx, i) => icon(ctx, art, i, p),
      result: p.won && {
        stars: p.won.stars,
        time: p.age - p.won.age,
        y: -244 * p.level.scale,
        shortfall: (i) => (i === 2 ? Math.floor(p.store) + ' / ' + mark(p) : '0 / 1'),
        detail(ctx) {
          ctx.scale(1.25, 1.25);
          evidence(ctx, p);
        },
      },
    });
  }
  return { reset, remember, draw };
}
