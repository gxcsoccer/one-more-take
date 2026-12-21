import type { Stage } from '../../kit/stage';
import { briefs, type Film } from './film';
import { bit } from './food';
import { sample } from './sample';
import { type Load, pivot, print, v, node, project } from './props';

export function request(stage: Stage, load: Load) {
  const cards = briefs.map((b, i) => {
    const side = i ? -1 : 1;
    const brief = pivot(stage.scene, load('brief'), 'Back', v(side * 23.53, 31.75, 20.3));
    const target = node(brief, 'Icon');
    const grains = i ? [bit(target, load, 'remnant')] : Array.from({ length: 3 }, () => bit(target, load, 'grain'));
    print(node(brief, 'Caption'), sample(b));
    return { brief, grains, b, side };
  });
  function draw(f: Film) {
    for (const { brief, grains, b, side } of cards) {
      const t = f.time;
      brief.visible = f.requested && (b === 'gold' || f.wave > 1);
      if (!brief.visible) continue;
      const featured = f.mode === 'plan' ? b === f.selected : f.wave < 3 && b === f.direction;
      brief.position.y = 31.71 + 0.25 * f.wobble('paper') + 0.078 * Math.sin(2.3 * t);
      brief.scale.set(featured ? 1.19 : 1.07, featured ? 1.04 : 0.94, 1);
      brief.rotation.set(-0.08, -0.116 * side, side * (0.036 + 0.044 * f.wobble('paper')));
      grains.forEach((item, i) => {
        if (b === 'water') {
          item.position.set(0, 0, 0.28);
          item.scale.setScalar(1.44);
          item.rotation.z = 0.17 + 0.096 * Math.sin(t * 2.4);
          return;
        }
        const a = (i * 2 * Math.PI) / 3 + 0.16 * t;
        item.position.set(1.22 * Math.cos(a), 1.17 * Math.sin(a), 0.27);
        item.scale.setScalar(0.69 + 0.05 * Math.sin(i + t * 3));
      });
    }
  }
  return { draw, centres: () => cards.map((c) => project(stage, c.brief)) };
}
