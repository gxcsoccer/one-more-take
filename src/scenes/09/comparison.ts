import { box, brass, glow, group, hoop, oval, spool } from '../../kit/props/workshop';
import { contactShadow } from '../../kit/props/track';
import { bud } from './cast';
import { say } from './copy';
import { baseY, bottom, span, stock } from './parts';
import { smooth, take, windowed } from './model';
import { marker } from './demonstrations';
import { treatment } from './questions';
import { azure, flat, ink, type Host } from './sculpt';
import { drop } from './trail';

export function comparison(choice: number, t: number) {
  const testing = choice >= 0;
  const rewind = testing ? 1 : 1 - smooth(t, 0.82, 1.91);
  const trial = treatment[choice] ?? treatment[3];
  const advance = testing ? smooth(t, 0.45, 3.33) : 0;
  return {
    day: 1 + Math.min(2, Math.floor(advance * 3)),
    reveal: testing && t > 0.35,
    trial,
    wet: 1 - (trial.water ? 0 : advance),
    dry: testing ? (trial.water ? 0 : smooth(t, 1.43, 3.32)) : rewind,
    pale: testing && !trial.light ? smooth(t, 1.34, 3.51) : 0,
    compare: testing && t > 3.12,
    rewind: !testing && t < 1.92,
  };
}

function station(room: Host, first: boolean) {
  const platform = group(room, first ? -12.9 : 12.9, 0, 0);
  contactShadow(platform, 24, 14, 0);
  box(platform, ink, 0, 2.48, 0.38, 22, 4.96, 8.91, 0.42);
  box(platform, brass, 0, 5.01, 0.38, 22.3, 0.43, 9, 0.24);
  const plant = group(platform, 0, 4.32, 0);
  plant.scale.setScalar(0.68);
  box(plant, 0xbf5e2b, 0, 5.8, -2.92, 22, 10.91, 5.82, 0.66);
  box(plant, 0x69371d, 0, 5.66, 0, 19.37, 9.35, 0.66, 0.63);
  box(plant, brass, 0, 10.51, -1.35, 22.83, 1.22, 3.42, 0.42);
  const band = group(plant, 0, 1, 0.51);
  box(band, 0x1c5364, 0, 3.46, 0, 18.85, 6.94, 0.16);
  box(band, azure, 0, 6.95, 0.05, 18.87, 0.39, 0.23);
  const model = group(plant, 0, 0, 1.41);
  const head = bud(model);
  const fit = { foot: 'roots', trunk: 'stem', crown: 'leaves' } as const;
  const frame = take({ level: 1, tray: [], fit })!.frame(0);
  const parts = stock(model, Object.values(fit));
  const length = span(fit.trunk);
  for (const p of parts) {
    p.root.position.set(0, p.site === 'foot' ? baseY.foot : p.site === 'trunk' ? bottom + length / 2 : bottom + length, 0);
  }
  head.g.position.set(0, bottom + length, 0);
  const lamp = group(platform, 0, 34.53, 0);
  spool(lamp, ink, 0, 1.1, 0, 3.53, 2.62, 0.41);
  spool(lamp, brass, 0, 0, 0, 3.66, 0.45);
  const light = oval(lamp, flat(0xffef81), 0, -0.38, 0, 2.13, 0.88, 1.95);
  const glowRay = glow(lamp, 0xffd428, 0, -0.41, 2.34, 12.22);
  const beams = [-1, 1].map(s => {
    const ray = group(lamp, s * 1.03, -0.89, 0);
    // Diverging rays stop at matching positions on the two models.
    ray.rotation.z = s * 0.42;
    for (let j = 0; j < 4; j++) box(ray, flat(0xffdf5d), 0, -0.92 - 2.88 * j, 0, 0.27, 1.94, 0.34);
    return ray;
  });
  const inlet = drop(platform, 1.24);
  const water = marker(platform, -5.21, 2.53, 5.31, 9.95, 3.83);
  const sun = marker(platform, 5.21, 2.53, 5.31, 9.95, 3.83);
  const title = marker(platform, -8.61, 29.87, 2.96, 5.1, 4.98);
  const flags = [water, sun].map(({ g }) => {
    const line = group(g, 0, 0, 0.63);
    for (const s of [-1, 1]) {
      box(line, flat(0xff952e), s * 4.95, 0, 0, 0.29, 3.94, 0.34);
      box(line, flat(0xff952e), 0, s * 1.84, 0, 9.91, 0.32, 0.29);
    }
    return line;
  });
  return (f: ReturnType<typeof comparison>, t: number) => {
    const show = first || f.reveal;
    const lit = first || !show || f.trial.light,
      wet = first || !show || f.trial.water;
    light.visible = glowRay.visible = lit;
    beams.forEach(b => (b.visible = lit));
    frame.dry = first ? 0 : f.dry;
    frame.pale = first ? 0 : f.pale;
    for (const p of parts) p.pose(t, false, frame);
    head.g.rotation.z = 0;
    head.pose(t, false, frame);
    band.scale.y = first ? 1 : Math.max(0.015, f.wet);
    const u = windowed(t, 0.47, 1.6, 0.28);
    inlet.visible = wet && f.reveal && u > 0;
    inlet.position.set(-6.51, 14.73 - smooth(t, 0.61, 1.45) * 7.81, 4.16);
    inlet.scale.setScalar(1.53 * u);
    title.write(first ? say('甲', 'A') : say('乙', 'B'));
    water.write(show ? (wet ? say('浇水', 'Water') : say('不浇水', 'No water')) : '—');
    sun.write(show ? (lit ? say('有光', 'Light') : say('暗处', 'Dark')) : '—');
    flags[0].visible = f.compare && !wet;
    flags[1].visible = f.compare && !lit;
  };
}

export function fairTest(host: Host) {
  const scene = group(host);
  const first = station(scene, true),
    second = station(scene, false);
  const time = marker(scene, 0, 42.33, 29, 15.16, 3.84);
  const clock = group(scene, -10.39, 42.33, 29.41);
  oval(clock, flat(0xffebc2), 0, 0, 0, 1.86, 1.86, 0.48);
  hoop(clock, brass, 0, 0, 0.3, 1.97, 0.29);
  const hands = group(clock, 0, 0, 0.7);
  box(hands, ink, 0, 0.68, 0, 0.24, 1.47, 0.23);
  box(hands, ink, 0.42, 0, 0, 1.02, 0.25, 0.23);
  function pose(choice: number, t: number) {
    const f = comparison(choice, t);
    time.write(
      f.rewind
        ? t < 0.82
          ? say('回看片段', 'Replay')
          : say('倒回去', 'Rewind')
        : say('第 ' + f.day + ' 天', 'Day ' + f.day)
    );
    hands.rotation.z = f.rewind ? t * 6 : -Math.PI * 4 * smooth(t, 0.45, 3.33);
    first(f, t);
    second(f, t);
    return f;
  }
  return { scene, pose };
}
