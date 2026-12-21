import { type Expand, flaskZoom, tubeZoom } from '../../sim/elements/expand';
import { clamp } from '../../sim/elements/lab';
import { arc, glow, dot, type Brush, type Art } from './art';
import { degrees, number } from './instruments';

export function comparison(c: Brush, art: Art, p: Expand) {
  const pair = p.pair!,
    { draw } = art;
  const { hotPlate, cooler } = p;
  const heating = p.pressure === 0,
    cooling = p.cooling;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '800 34px ui-rounded,system-ui';
  // The two stands share both controls, so a longer press cannot
  // bias the prediction. Keep their different heat sources visible.
  c.beginPath();
  c.moveTo(p.sample(0).x, 583);
  c.lineTo(p.sample(1).x, 583);
  c.strokeStyle = '#162d41';
  c.lineWidth = 22;
  c.stroke();
  c.strokeStyle = heating ? '#ffac66' : cooling ? '#7ce6ff' : '#71919d';
  c.lineWidth = 8;
  c.stroke();
  for (const i of [0, 1]) {
    const { x, y } = p.sample(i),
      q = p.question(i),
      t = pair.samples.temperature[i];
    const bath = pair.baths[i],
      h = pair.height(i);
    if (heating || cooling)
      glow(c, x, 558, 155, cooling ? '77,207,255' : bath > 70 ? '255,113,56' : '255,198,64', 0.68, 0.55);
    draw(c, cooling ? 'cold-plate' : 'hot-plate', x, 574, 0.98, 0.9, cooling || heating ? 1 : 0.65);
    c.fillStyle = '#14283efa';
    c.beginPath();
    c.roundRect(x - 61, 594, 122, 40, 16);
    c.fill();
    if (!cooling) {
      for (const dx of [-7, 0, 7]) {
        c.beginPath();
        c.moveTo(x - 36 + dx, 621);
        c.bezierCurveTo(x - 44 + dx, 615, x - 29 + dx, 613, x - 36 + dx, 606);
        c.lineWidth = 2.5;
        c.strokeStyle = bath > 70 ? '#ff8c55' : '#ffcb73';
        c.stroke();
      }
    }
    number(
      c,
      x + (cooling ? 0 : 13),
      615,
      cooling ? 20 : bath,
      22,
      cooling ? '#a6eeff' : bath > 70 ? '#ffbe88' : '#ffeaa3',
      '°C'
    );
    if (pair.gas) flask(c, art, p, i, t, h);
    else {
      const joint = y - 32 * tubeZoom;
      draw(c, 'tube-bulb', x, y, tubeZoom);
      draw(c, 'bulb-fluid', x, y, tubeZoom);
      draw(c, 'tube-stem', x, joint, tubeZoom);
      c.beginPath();
      c.moveTo(x, y - 21 * tubeZoom);
      c.lineTo(x, joint - h * tubeZoom);
      c.strokeStyle = '#ed6a34';
      c.lineWidth = 10 * tubeZoom;
      c.stroke();
      c.lineWidth = 2;
      c.strokeStyle = '#ffe3a6';
      c.stroke();
      mark(c, x, joint - tubeZoom * (pair.reached ? pair.back : pair.target), pair.reached, i);
    }
    degrees(c, x + (i ? 128 : -128), 306, t, 1);
    if (pair.asking || pair.guess === i || pair.higher === i) {
      const tint = pair.reached ? (i === pair.higher ? '#a5ffd8' : '#ff9984') : '#ffdf81';
      const chosen = pair.guess === i;
      dot(c, chosen ? '#5a3d21' : '#142e49', q.x, q.y, 35);
      arc(c, q.x, q.y, 34, tint, 3);
      c.fillStyle = tint;
      c.fillText(pair.reached ? (i === pair.higher ? '✓' : '×') : chosen ? '↑' : '?', q.x, q.y + 1);
    }
  }
  const heatAction = !pair.reached;
  c.fillStyle = '#102b41ed';
  c.beginPath();
  c.roundRect(435, 235, 154, 61, 23);
  c.fill();
  c.fillStyle = heatAction ? '#ffd583' : '#a7edff';
  c.fillText(pair.asking ? '↑ ? ↑' : heatAction ? '↑   ↑' : pair.ready ? '✓' : '↓   ↓', 512, 267);
  for (const [q, hot, on] of [
    [hotPlate, true, heating],
    [cooler, false, cooling],
  ] as const) {
    const { x, y } = q,
      tint = hot ? '#ffc977' : '#99edff';
    if (on) glow(c, x, y, 131, hot ? '255,118,46' : '76,185,255', 0.8, 0.8);
    draw(c, hot ? 'hot-plate' : 'cold-plate', x, y, 0.86, 0.94, pair.asking || p.ready ? 0.48 : 1);
    dot(c, '#10293a', x, y + 4, 36);
    arc(c, x, y + 4, 34, tint, on ? 6 : 2);
    c.fillStyle = tint;
    c.fillText(hot ? '↑' : '↓', x, y + 4);
  }
  c.restore();
}
// The same air stays inside the flask and its flexible film. Trace the
// circular cross section through both lips and the computed height.
function flask(c: Brush, art: Art, p: Expand, i: number, t: number, h: number) {
  const { x, y } = p.sample(i);
  const lip = -224,
    r = 35;
  const radius = h > 0.01 ? (h * h + r * r) / (2 * h) : 0;
  const cy = lip - h + radius;
  const hot = clamp((t - 20) / 70);
  c.save();
  c.translate(x, y);
  c.scale(flaskZoom, flaskZoom);
  glow(c, 0, -80, 135, '255,158,34', 0.52 * hot);
  if (radius) {
    const theta = Math.atan2(h - radius, r);
    c.beginPath();
    c.arc(0, cy, radius, Math.PI - theta, Math.PI * 2 + theta);
    const film = c.createLinearGradient(-r, lip - h, r, lip);
    film.addColorStop(0, '#acf7ffb0');
    film.addColorStop(0.35, '#abebff50');
    film.addColorStop(0.64, '#df9cff32');
    film.addColorStop(1, '#ffdc7b95');
    c.fillStyle = film;
    c.fill();
    c.strokeStyle = '#ccfffe';
    c.lineWidth = 2.5;
    c.stroke();
    if (h > 8) arc(c, 0, cy, radius * 0.9, '#ffffefe0', 3, 0.09, -0.39);
  } else {
    c.fillStyle = '#d6faff';
    c.fillRect(-35, lip - 1, 70, 3);
  }
  art.draw(c, 'flask');
  const ceiling = lip - h;
  for (let i = 0; i < 52; i++) {
    const phase = p.age * (0.72 + 0.18 * (i % 4)) + i * 5.68;
    const u = 0.5 + 0.5 * Math.sin(phase);
    const py = -14 + (ceiling + 19) * u;
    let width = 35 + 53 * clamp((py + 159) / 105);
    if (py < lip && radius) width = Math.sqrt(Math.max(0, radius * radius - (py - cy) ** 2));
    const px = (width - 6) * Math.sin(phase * 0.74 + i * 4.7);
    dot(c, i % 3 ? '#bff8ffcc' : '#fffbe3', px, py, 1.8 + (i % 3) * 0.46);
  }
  c.fillStyle = '#c6fbff';
  c.fillRect(-35, lip - 1, 70, 2);
  mark(c, 0, lip - (p.pair!.reached ? p.pair!.back : p.pair!.target), p.pair!.reached, i);
  c.restore();
}

function mark(c: Brush, x: number, y: number, cooling: boolean, i: number) {
  const color = cooling ? '#99f3ff' : '#ffe080';
  c.save();
  c.translate(x, y);
  if (i) c.scale(-1, 1);
  c.fillStyle = color;
  c.fillRect(-56, -2, 112, 4);
  dot(c, color, -56, 0, 5);
  c.translate(-73, 0);
  if (cooling) c.scale(1, -1);
  c.beginPath();
  c.moveTo(-8, 0);
  c.lineTo(0, -10);
  c.lineTo(8, 0);
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.stroke();
  c.fillRect(-2, -7, 4, 19);
  c.restore();
}
