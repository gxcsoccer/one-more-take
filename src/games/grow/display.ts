import { challenge } from '../../kit/challenge';
import { diagram, questions } from './challenge';
import { waterPockets } from './land';
import { example, finds } from './finds';
import { capacity, clamp, mark, healthyLeaves, type Plant, type Sample, type Stars } from '../../sim/grow';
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
    const healthy = healthyLeaves(p);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.rotate(-0.6);
      c.globalAlpha *= healthy >= (side === 1 ? 2 : 1) ? 1 : 0.42;
      art.draw(c, 'leaf-oval-lit', 0, 0, 0.165, 0.26);
      c.restore();
    }
  } else {
    shape(c, 'M-14 0Q0 -19 14 0Q0 19 -14 0Z', '#12394a', '#defff8', 2);
    dot(c, '#ffe189', 0, 0, 5);
  }
}
function sugar(c: Brush, art: Art, p: Plant) {
  const enough = p.store >= mark(p);
  if (enough) glow(c, 0, 0, 21, '255,201,50', 0.75);
  if (p.won && !enough) {
    c.scale(0.63, 0.63);
    arc(c, 0, 0, 21, '#081729', 6);
    arc(c, 0, 0, 21, '#d3edef91', 3.5);
    arc(c, 0, 0, 21, '#ffcb41', 4.9, p.store / capacity);
    storeNotch(c, art, p, false);
  }
  droplet(c, '#ffce2c', enough ? '#fffbc0' : '#fff2ac', enough ? 1 : 0);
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

  const pool = waterPockets(art);
  let review: Strip | undefined;
  let ghost: ReturnType<typeof example> | undefined;
  let pictures: ReturnType<typeof finds>;
  let view: View;
  const hud = worldHud(art, {
    count: levels.length,
    edge: true,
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
  function reset(p: Plant, fromTab: boolean) {
    const n = p.level.id;
    ghost = undefined;
    pictures = finds(
      p,
      (c) => sugar(c, art, p),
      (showStore) => {
        review = undefined;
        const sample = example(p, showStore);
        ghost = sample;
        return (c) => sample.paint(c, art, view, pool);
      }
    );
    review = fromTab ? book.get(n)?.bestRun : undefined;
    hud.reset(n);
  }
  function paused(dt: number) {
    if (!hud.step(dt)) {
      ghost = undefined;
      return false;
    }
    ghost?.tick();
    return true;
  }
  function remember(p: Plant) {
    const stars = p.won!.stars;
    book.save(p.level.id, stars.filter(Boolean).length, { stars, samples: p.samples, seconds: p.time });
    hud.refresh();
  }
  function draw(c: Brush, p: Plant, v: View) {
    view = v;
    if (p.drag || p.won) review = undefined;
    const time = p.won ? p.age - p.won.age : 0;
    // Keep the light, water and sugar traces in view alongside the
    // common result. Tapping the selected tab recalls the best run.
    const record = review ?? (time > 0.52 ? p : undefined);
    if (record) {
      const k = Math.min(1 / v.unit, v.width / v.scale / 545, v.playBottom / v.scale / 280);
      const x = review ? v.left / v.scale - 129 * k : 129 * k - v.left / v.scale;
      const y = review ? -v.top / v.scale + 145 * k : (v.playBottom - v.top) / v.scale - 113 * k;
      c.save();
      c.translate(x, y);
      c.scale(k, k);
      if (!review) c.globalAlpha *= clamp((time - 0.52) / 0.24);
      c.fillStyle = '#102c3bf2';
      c.beginPath();
      c.roundRect(-111, -68, 222, 133, 23);
      c.fill();
      if (review) {
        for (let i = 0; i < 3; i++)
          art.draw(c, review.stars[i] ? 'star-full' : 'star-empty', 34 * (i - 1), -45, 0.64);
      } else {
        c.save();
        c.translate(-57, -45);
        droplet(c, '#ffce2c', '#fff2ac', 1);
        c.restore();
        c.fillStyle = '#ffebae';
        c.font = '650 19px system-ui';
        c.textAlign = 'center';
        c.fillText(Math.floor(p.store) + ' / ' + mark(p), 5, -38);
      }
      c.translate(0, 13);
      c.scale(1.12, 1.12);
      evidence(c, record);
      c.restore();
    }
    hud.draw(c, v, {
      finds: pictures,
      icon: (ctx, i) => icon(ctx, art, i, p),
      result: p.won && {
        stars: p.won.stars,
        time,
        shortfall: () => '',
        margin: {
          value: healthyLeaves(p),
          target: 2,
          drawItem(ctx) {
            art.draw(ctx, 'leaf-oval-lit', -13, 0, 0.27, 0.35);
            ctx.fillStyle = '#fff4cd';
            ctx.font = '650 14px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(healthyLeaves(p) + ' / 2', 86, -19);
          },
        },
      },
    });
  }
  return { reset, remember, draw, paused, input: hud.input, height: hud.height };
}
