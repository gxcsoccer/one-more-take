import { describe, expect, it } from 'vitest';
import { DUCK, hidden } from '../sim/light';
import { monster, project, winCentre } from './monster';
import { duckAt, lampAt } from './scene02';
import { nightView } from './monster-view';

describe('The fixed night shot', () => {
  it('projects the eye onto the front of the set on the ray from the lens', () => {
    for (const lampZ of [monster.lamp.min, monster.lamp.max]) {
      const lamp = lampAt({ lampZ, markX: 0 });
      const eye = { x: 5.15, y: 13.05, z: 0 };
      const duckX = -8;
      const p = project({ lampZ, duckX }, eye, 1.3);
      const f = (lampZ - monster.duck.z) / (lampZ - 1.3);
      expect(lamp.x + (p.x - lamp.x) * f).toBeCloseTo(duckX + eye.x);
      expect(lamp.y + (p.y - lamp.y) * f).toBeCloseTo(eye.y);
    }
  });

  it('leaves at least three quarters of each ground-floor target in view across the rail', () => {
    // Both tablet sizes have the same viewpoint. Trace from the camera, not from the lamp.
    const camera = nightView(1180 / 820).pos;
    const glass = monster.windows;
    const ground = monster.waves.flatMap(w => w.targets.flatMap(t => t.windows)).filter(([, floor]) => floor === 0);
    for (const { x: cx, y: cy } of new Map(ground.map(w => [w[0], winCentre(w)])).values()) {
      const samples = Array.from({ length: 35 * 40 }, (_, n) => ({
        x: cx + glass.w * (((n % 35) + 0.5) / 35 - 0.5),
        y: cy + glass.h * ((Math.floor(n / 35) + 0.5) / 40 - 0.5),
        z: 0.9,
      }));
      let most = 0;
      for (let x = monster.duck.min; x <= monster.duck.max; x += 0.25) {
        const pose = duckAt(x);
        const blocked = samples.filter(p => hidden(camera, p, DUCK, pose)).length;
        most = Math.max(most, blocked / samples.length);
      }
      expect(most, `window at x=${cx}`).toBeLessThanOrEqual(0.25);
    }
  });
});
