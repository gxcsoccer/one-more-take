import * as T from 'three';
import type { Stage } from '../../../kit/stage';
import { hook, point, tint, type Stock } from '../../../kit/props/bathroom';
import { thermometer } from '../../../kit/props/thermometer';
import { tub } from '../../../kit/props/tub';
import { jug } from '../../../kit/props/vessels';
import { group } from '../../../kit/props/workshop';
import { clamp01 } from '../../../sim/heat';
import { say, siteName } from './copy';
import { floor, front, scale } from './frame';
import { equalBaths, readings, stoneReading, supply, type Insert } from './interviews';
import { board, place, smooth, warmed, type Source } from './model';
import { jet } from './rack';
import { sources } from './sources';
import { stoneDuck } from './stone';

// The experiment has its own set. Dotted ink is always the player's
// forecast. Solid marks and moving props come from the heat model.
export function proof(stage: Stage, stock: Stock) {
  const room = group(stage.scene);
  room.visible = false;
  const film = document.createElement('canvas');
  film.id = 'proof';
  film.hidden = true;
  film.width = 2048;
  film.height = 1536;
  document.getElementById('hud')!.append(film);
  const ctx = film.getContext('2d')!;
  ctx.scale(2, 2);
  const set = [group(room), group(room), group(room), group(room)];
  const [measure, compare, warm, stone] = set;
  const probe = thermometer(stock, measure);
  function vessel(parent: T.Group, cup = false, colour = 0xffd17a) {
    const pot = jug(stock, parent, parent, cup ? 'cup' : 'pitcher');
    tint(pot.root, 'juglac', colour).map = null;
    hook(pot.root, 'SixMeasures').visible = false;
    const pin = hook(pot.root, 'Pivot');
    const stream = jet(parent);
    return { pot, pin, stream };
  }
  function pool(parent: T.Group, x: number, y: number, size: number) {
    const bath = tub(stock, parent);
    bath.root.position.copy(floor(x, y));
    bath.root.scale.setScalar(size);
    bath.dial(30, null, null);
    hook(bath.root, 'GaugeMount').visible = false;
    return bath;
  }
  const sample = vessel(measure);
  sample.pot.root.scale.setScalar(.82);
  sample.pot.park(floor(241, 496));
  sample.pot.pose(0, null, 6);
  const tests = [273, 708].map((x, i) => {
    const bath = pool(compare, x, 501, .728);
    const { pot, pin, stream } = vessel(compare, i === 0, i ? 0xffab28 : 0xffecbc);
    pot.root.scale.setScalar(i ? .607 : .52);
    return { x, bath, pot, pin, stream };
  });
  const spots = sources(stock, warm);
  const route: Source[] = ['fire', 'sun', 'blanket', 'lamp'];
  const stations = route.map((key, i) => {
    const spot = spots.places.find(p => p.site === key)!;
    const x = 156 + i * 234;
    spot.base.position.copy(floor(x, 497));
    spot.base.scale.setScalar(.752);
    const { pot } = vessel(warm);
    pot.root.scale.setScalar(.703);
    pot.park(point(spot.seat));
    pot.pose(0, null, 6);
    const b = board(4);
    place(b, 'plain', key);
    return { spot, x, temp: warmed(b, 'plain') };
  });
  const unused = spots.places.find(p => p.site === 'stove')!;
  unused.base.visible = false;
  unused.line(0, point(unused.start), point(unused.end));
  const rock = pool(stone, 510, 491, 1.013);
  rock.fill(8);
  const duck = stoneDuck(stone, rock.water);
  duck.stand.visible = false;
  const cream = '#fff4ce', navy = '#103948', red = '#b22721', blue = '#1564a3';
  function label(s: string, x: number, y: number, size: number, colour: string, maxWidth = 680) {
    ctx.fillStyle = colour;
    ctx.font = '900 ' + size + 'px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y, maxWidth);
  }
  function plate(x: number, y: number, w: number, h: number, colour = cream, dotted = false) {
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 13);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.lineWidth = dotted ? 4 : 2;
    ctx.strokeStyle = dotted ? '#bb3520' : '#d79c49';
    ctx.setLineDash(dotted ? [4, 6] : []);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const degree = (c: number) => c.toFixed(1) + '°C';
  function gauge(x: number, initial: number, now: number, low: number, range: number, colour: string) {
    plate(x, 384, 84, 223);
    const y = (c: number) => 461 - (c - low) / range * 172;
    ctx.fillStyle = '#c8b68d';
    ctx.fillRect(x - 11, 287, 22, 174);
    ctx.fillStyle = colour;
    ctx.fillRect(x - 11, y(now), 22, 461 - y(now));
    ctx.fillStyle = navy;
    for (let n = 0; n < 5; n++) ctx.fillRect(x - 28 + 12 * n, y(initial), 7, 2.8);
    label(degree(now), x, 478, 19, colour);
  }
  function pattern(x: number, y: number, endX: number, endY: number, colour: string) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = colour;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function meter(id: 'rise' | 'fall', choice: number, u: number) {
    const steps = readings[id];
    const count = Math.min(4, u * 4.51);
    const k = Math.floor(count);
    const value = steps[k] + (steps[Math.min(4, k + 1)] - steps[k]) * (count - k);
    const bulb = point(sample.pot.surface);
    bulb.y -= 4.72;
    probe.root.scale.setScalar(.68);
    probe.show(bulb, value);
    plate(636, 389, 491, 254);
    const x = (i: number) => 481 + 88 * i;
    const y = (c: number) => 437 - (c - 20) * 4.34;
    for (let i = 20; i <= 55; i += 5) {
      ctx.fillStyle = '#b791654a';
      ctx.fillRect(455, y(i), 400, 1);
      if (i % 10 === 0) label(String(i), 423, y(i), 18, navy);
    }
    for (let i = 0; i < 5; i++) {
      label(String(i + 1) + say('秒', 's'), x(i), 486, 17, navy);
      ctx.fillStyle = '#97775442';
      ctx.fillRect(x(i), 286, 1, 173);
    }
    if (choice >= 0) {
      const guess = steps[3 - choice];
      pattern(455, y(guess), 855, y(guess), blue);
      ctx.beginPath();
      ctx.arc(x(3 - choice), y(guess), 12, 0, 2 * Math.PI);
      ctx.strokeStyle = blue;
      ctx.stroke();
    }
    ctx.beginPath();
    for (let i = 0; i <= k; i++) ctx.lineTo(x(i), y(steps[i]));
    ctx.lineTo(x(count), y(value));
    ctx.strokeStyle = red;
    ctx.lineWidth = 4;
    ctx.stroke();
    for (let i = 0; i <= k; i++) {
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.arc(x(i), y(steps[i]), 5, 0, 2 * Math.PI);
      ctx.fill();
      const dy = steps[i] > 40 ? -18 : 19;
      const shift = i === 1 ? id === 'rise' ? 19 : -19 : 0;
      const tx = x(i) + shift, ty = y(steps[i]) + dy;
      ctx.fillStyle = cream;
      ctx.fillRect(tx - 26, ty - 11, 52, 22);
      label(steps[i] + '°C', tx, ty, 19, red);
    }
    plate(242, 524, 126, 41, navy);
    label(Math.round(value) + '°C', 242, 524, 22, cream);
  }
  function compareBaths(school: boolean, choice: number, u: number) {
    const portion = smooth((u - .29) / .52);
    if (choice >= 0) {
      const hot = school ? [0, 0, 1, 2][choice] : 2;
      const predicted = school ? [1, 0, -1, 2][choice] : [1, 0, 2, 3][choice];
      const side = (i: number) => [say('小杯', 'Cup'), say('大壶', 'Jug'), say('一样', 'Same'), say('不变', 'No change')][i];
      const guess = school ? say('更烫', 'Hotter') + ' · ' + side(hot) : say('更暖的浴缸', 'Warmer bath');
      plate(434, 237, 232, 65, cream, true);
      label(guess, 434, 224, 17, red);
      const line = predicted < 0 ? say('预测', 'Your guess') : school
        ? say('带来更多热', 'More heat') + ' · ' + side(predicted)
        : [say('左缸', 'Left'), say('右缸', 'Right'), say('一样暖', 'Equal'), say('都还是 30°C', 'Both 30°C')][predicted];
      label(line, 434, 249, 18, red, 211);
    }
    const water = equalBaths(school, portion);
    const tilt = smooth(u / .22) * (1 - smooth((u - .71) / .22));
    tests.forEach(({ x, pot, pin, bath, stream }, i) => {
      bath.fill(water[i].parts);
      const p = front({ x: x - 104, y: 329 }, 25);
      pot.park(p);
      pot.pose(0, null, i ? 6 : 1);
      pin.rotation.z = (i ? -1.41 : -1.62) * tilt;
      pot.lid.visible = false;
      pot.surface.visible = !tilt && !portion;
      const a = point(pot.out), sink = point(bath.landing);
      sink.x += 6.31;
      sink.z += .86;
      const mid = a.clone().lerp(sink, .76);
      mid.y = a.y;
      stream(a, mid, sink, clamp01((u - .2) / .09), clamp01((u - .73) / .09), i ? .41 : .2);
      gauge(x + 152, 30, water[i].celsius, 29, 9, red);
      const name = i ? say('大壶', 'Jug') : say('小杯', 'Cup');
      plate(x + 36, 295, 130, 42, cream, school && (choice === 2 && i === 1 || choice === 3));
      label(name + ' ' + supply(school)[i] + '°C', x + 36, 295, 20, navy);
      const chosen = choice === 0 && !!i || choice === 1 && !i;
      const forecast = choice >= 0 && (chosen || choice === 3 || !school && choice === 2);
      plate(x - 8, 525, 175, 44, forecast ? cream : navy, forecast);
      label((i ? say('右缸 ', 'Right ') : say('左缸 ', 'Left ')) + degree(water[i].celsius),
        x - 8, 525, 20, forecast ? red : cream);
    });
  }
  function sourcesTest(choice: number, u: number) {
    const fraction = smooth(u);
    stations.forEach(({ spot, temp, x }, i) => {
      const hot = temp > 24;
      spot.line(hot ? fraction : 0, point(spot.start), point(spot.end));
      const forecast = choice === 3 || choice === 0 && i <= 1 || choice === 1 && i === 2 || choice === 2 && i === 3;
      plate(x, 525, 176, 47, forecast ? cream : navy, forecast);
      label(siteName(spot.site), x, 525, 21, forecast ? red : cream);
      plate(x, 369, 91, 42);
      label(Math.round(24 + fraction * (temp - 24)) + '°C', x, 369, 21, navy);
    });
  }
  function flow(reverse: boolean, choice: number, u: number) {
    const t = 1 - (1 - u) ** 2;
    const now = stoneReading(reverse, t), start = stoneReading(reverse, 0);
    const delta = Math.sign(start.water.celsius - start.stone);
    duck.draw(0, undefined, undefined, { stone: { elapsed: u, flight: 1, reading: now.stone,
      direction: u > 0 && u < 1 ? delta : 0 } });
    gauge(251, start.stone, now.stone, 18, 24, blue);
    gauge(771, start.water.celsius, now.water.celsius, 18, 24, red);
    for (const side of [-1, 1]) {
      const x = 511 + 260 * side;
      plate(x, 524, 155, 40, navy);
      label(side > 0 ? say('水', 'Water') : say('石头鸭', 'Stone duck'), x, 524, 20, cream);
    }
    if (choice >= 0) {
      // The dashed forecast is deliberately unnumbered. Only the actual
      // columns have a scale. The two traces can cross or stay apart.
      const up = 236, low = 285;
      const water = reverse ? low : up, duck = reverse ? up : low;
      const hotEnd = [259, 221, 280, up][choice];
      const coolEnd = [259, 295, 245, 262][choice];
      plate(511, 251, 374, 107, cream, true);
      label(say('你的预测', 'Your prediction'), 511, 216, 18, navy);
      label(say('石头鸭', 'Duck'), 372, duck, 16, blue);
      label(say('水', 'Water'), 372, water, 16, red);
      pattern(410, duck, 665, reverse ? hotEnd : coolEnd, blue);
      pattern(410, water, 665, reverse ? coolEnd : hotEnd, red);
    }
    if (u === 1) {
      plate(511, 461, 107, 42, navy);
      label('= ' + degree(now.stone), 511, 461, 22, cream);
    }
  }
  function draw(id: Insert, choice: number, elapsed: number) {
    const u = smooth((elapsed - .44) / 2.67);
    film.style.setProperty('--fit', String(scale()));
    room.visible = true;
    film.hidden = false;
    ctx.clearRect(0, 0, 1024, 768);
    set.forEach(g => g.visible = false);
    if (id === 'fall' || id === 'rise') { measure.visible = true; meter(id, choice, u); }
    else if (id === 'coldStone' || id === 'warmStone') { stone.visible = true; flow(id === 'warmStone', choice, u); }
    else if (id === 'source') { warm.visible = true; sourcesTest(choice, u); }
    else { compare.visible = true; compareBaths(id === 'contrast', choice, u); }
    if (choice >= 0 && id === 'source') {
      plate(512, 230, 222, 34, cream, true);
      label(say('虚线是你的预测', 'Dashes = your guess'), 512, 230, 18, red);
    }
    stage.render(0);
  }
  function hide() { room.visible = false; film.hidden = true; }
  function photo() {
    const paper = document.createElement('canvas');
    paper.width = 448;
    paper.height = 336;
    const canvas = stage.renderer.domElement;
    const c = paper.getContext('2d')!;
    const height = Math.min(canvas.width * .75, canvas.height);
    c.drawImage(canvas, (canvas.width - height * 4 / 3) / 2, (canvas.height - height) / 2,
      height * 4 / 3, height, 0, 0, 448, 336);
    c.drawImage(film, 0, 0, 448, 336);
    return paper.toDataURL('image/jpeg', .84);
  }
  return { hide, draw, photo };
}
