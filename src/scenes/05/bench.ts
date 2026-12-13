import type { Stage } from '../../kit/stage';
import { enamel, raceRail, relayTrays, runner } from '../../kit/props/iceBench';
import type { Stock } from '../../kit/props/palace';
import { point } from '../../kit/props/rig';
import { box, brass, glow, group, spool } from '../../kit/props/workshop';
import { couple, materials, melted, type Material } from '../../sim/ice';
import { bells, linked } from './direction';
import { word } from './hud';
import type { Save } from './progress';
import { lineup, race, relay } from './rules';

const fraction = (n: number) => Math.max(0, Math.min(1, n));
export const screen = (stage: Stage, o: Parameters<typeof point>[0]) => {
  const p = point(o);
  return stage.toClient(p.x, p.y, p.z);
};

export function bench(stage: Stage, stock: Stock) {
  const root = group(stage.scene), field = group(root, 0, 0, -4.65), trays = group(root);
  const heat = raceRail(field, stock);
  const runners = materials.map(m => ({ ...runner(field, stock, m), material: m }));
  const badges = ['first', 'last'].map((key, i) => {
    const { sign, write } = enamel(field, 17.36, 5.96, i ? 0x00514b : 0x99201c);
    sign.position.set(i ? 8.49 : -10.09, 3.23, 43.17);
    sign.rotation.x = -.47;
    box(field, brass, sign.position.x, .56, sign.position.z, 17.95, 1.12, 4.62, .35);
    return { sign, write, key };
  });
  const flags = (['steel', 'air'] as const).map((name, i) => {
    const { sign, write } = enamel(field, 10.52, 4.13, i ? 0x00756c : 0xbd2517);
    spool(sign, brass, 0, -3.8, -.65, .16, 6.87);
    return { name, sign, write };
  });
  const { pose, thumb, buttons } = relayTrays(trays, stock, true);
  const beads = [-1, 0, 1].map(() => glow(trays, 0xff9128, 0, 8.98, 22.2, 8));
  const grips = {
    cubes: [] as { x: number; y: number; base: number; material: Material }[],
    markers: badges.map(b => screen(stage, b.sign)), latch: screen(stage, thumb),
    arrows: buttons.map(b => ({ ...screen(stage, b.disc), arrow: b.arrow, index: b.index })),
  };
  function dress(s: Save, t: number, age: number) {
    field.visible = s.done === race;
    trays.visible = !field.visible;
    const rolling = !!s.result;
    if (field.visible) {
      const order = lineup(s.roll, s.attempt);
      const clock = rolling ? 11 * fraction((age - .31) / (bells - .31)) : 0;
      heat(rolling, t);
      grips.cubes = runners.map(({ root, material, label, pin, melt }) => {
        root.position.set((order.indexOf(material) - 2) * 14.18, 6.66, 17.1);
        const piece = melted(material, clock);
        melt(piece, t);
        label.write(word('material.' + material));
        const selected = s.tips.indexOf(material);
        label.face.color.setHex(selected === 0 ? 0x9a1d12 : selected === 1 ? 0x046762 : 0x06373b);
        return { ...screen(stage, pin), material, base: screen(stage, label.sign).y };
      });
      flags.forEach(({ name, sign, write }, i) => {
        sign.visible = i ? order.every(m => m === name || melted(m, clock) === 1) : melted(name, clock) === 1;
        if (sign.visible) {
          sign.position.set((order.indexOf(name) - 2) * 14.18, 17.18, 14.96);
          sign.rotation.z = (i ? 1 : -1) * .074;
          write(word(i ? 'last' : 'first'));
        }
      });
      badges.forEach(({ sign, write, key }, i) => {
        write(word(key) + ' · ' + (s.tips[i] ? word('material.' + s.tips[i]) : '?'));
        grips.markers[i] = screen(stage, sign);
      });
    } else {
      const u = rolling ? fraction((age - .46) / (linked - .46)) : 0;
      const hotLeft = s.done === relay;
      pose(couple(hotLeft, u), s.arrows, rolling ? fraction(age / .46) : 0);
      beads.forEach((light, i) => {
        const k = (u * 3 + i / 3) % 1;
        light.visible = u > 0 && u < 1;
        light.position.x = (k - .5) * (hotLeft ? 31 : -31);
        light.material.opacity = Math.sin(Math.PI * k) * Math.min(1, (1 - u) * 5);
      });
      grips.latch = screen(stage, thumb);
      grips.arrows = buttons.map(b => ({ ...screen(stage, b.disc), arrow: b.arrow, index: b.index }));
    }
  }
  return { root, grips, dress };
}
