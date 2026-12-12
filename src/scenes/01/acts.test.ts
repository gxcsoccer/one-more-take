import { describe, expect, it } from 'vitest';
import { DUCK, hidden } from '../../sim/light';
import { actFor, heightOf, home, interpolate, seat } from './acts';
import { QUESTIONS } from './questions';
import { catShade, duckAt, monster } from './rules';
import { mirrorAt, mirrorNormal, observer, raysFor } from './rays';

describe('the reporter runs the option on the set', () => {
  it('can act all 36 choices, always starting from the same setup on retry', () => {
    let count = 0;
    for (const question of QUESTIONS) {
      const base = actFor(question.id, 0).from;
      question.options.forEach((_, i) => {
        const { from, to } = actFor(question.id, i);
        expect(from).toEqual(base);
        expect(interpolate(from, to, 0)).toEqual(from);
        expect(interpolate(from, to, 1)).toEqual(to);
        expect(to.lampZ).toBeGreaterThanOrEqual(monster.lamp.min);
        expect(to.lampZ).toBeLessThanOrEqual(monster.lamp.max);
        expect(to.duckZ).toBeLessThan(to.lampZ);
        expect(to.duckZ).toBeGreaterThan(to.wall);
        count++;
      });
    }
    expect(count).toBe(36);
  });

  it('only moving the lamp closer enlarges the first shadow', () => {
    const initial = heightOf(home);
    expect([0, 1, 2, 3].map(i => Math.sign(actFor('L-size-lamp', i).actual! - initial))).toEqual([1, -1, 0, -1]);
    for (let i = 0; i < 4; i++) {
      expect(actFor('L-brighter', i).actual).toBe(initial);
      expect(actFor('L-object-screen', i).actual).toBeLessThan(initial);
    }
  });

  it('marks the selected height, then measures the real 20 cm take for every prediction', () => {
    const q = QUESTIONS.find(q => q.id === 'L-table')!;
    for (const [i, option] of q.options.entries()) {
      const act = actFor(q.id, i);
      expect(act.compare).toBe(parseInt(option.en));
      expect(act.to.lampZ - act.to.duckZ).toBe(20);
      expect(act.actual).toBe(parseInt(q.options[0].en));
      expect(act.actual === act.compare).toBe(i === 0);
    }
  });

  it('changes only the lamp gap for a fair test and leaves the lamp fixed for the cat', () => {
    for (let i = 0; i < 4; i++) {
      const { from, to } = actFor('L-fair', i);
      const changed = (Object.keys(to) as (keyof typeof to)[]).filter(k => from[k] !== to[k]);
      expect(changed.length === 1 && changed[0] === 'lampZ').toBe(i === 0);
      const cat = actFor('L-position', i);
      expect(cat.from.lampZ).toBe(cat.to.lampZ);
      expect(catShade(cat.from, seat)).toBeGreaterThan(.9);
      expect(cat.to.power > 0 && catShade(cat.to, seat) < .05).toBe(i === 0);
    }
  });

  it('stops at the lit surface and never draws a ray through the duck', () => {
    for (const id of ['L-see', 'L-why-shadow', 'L-source']) {
      for (let i = 0; i < 4; i++) {
        const rays = raysFor(id, i);
        for (const { a, b, reflected } of rays) {
          // Endpoints can lie on the skin. The open segment must be clear.
          const start = a.clone().lerp(b, .001), end = b.clone().lerp(a, .001);
          expect(hidden(start, end, DUCK, duckAt(0)), `${id} ${i} ${reflected ? 'reflected' : 'incident'}`).toBe(false);
          if (!reflected) expect(a.z).toBeGreaterThan(b.z);
          else { expect(a).toEqual(rays[0].b); expect(b).toEqual(observer); }
        }
      }
    }
    const [incident, outgoing] = raysFor('L-source', 3);
    const bounced = incident.b.clone().sub(incident.a).normalize().reflect(mirrorNormal(mirrorAt));
    expect(bounced.dot(outgoing.b.clone().sub(outgoing.a).normalize())).toBeCloseTo(1, 6);
  });
});
