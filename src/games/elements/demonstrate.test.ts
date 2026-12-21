import { describe, it, expect } from 'vitest';
import kit from '../../../public/assets/matter/kit.json';
import { heat, matter } from './world';
import { Demonstration } from './demonstrate';
import { Bridge } from '../../sim/elements/bridge';
import { Solids } from '../../sim/elements/solids';
import { Pressure } from '../../sim/elements/pressure';
import { Air } from '../../sim/elements/air';
import { Balance } from '../../sim/elements/balance';
import { Pour } from '../../sim/elements/pour';

describe('First gestures', () => {
  for (const l of [...matter, ...heat.slice(0, 6)])
    it('can see every find without changing the live lab in ' + l.kind + ' ' + l.id, () => {
      const live = new Demonstration(l, kit.assets).lab;
      for (let i = 0; i < live.observation[1]; i++) {
        const d = new Demonstration(l, kit.assets, i);
        for (let t = 0; t < 119; t++) d.step();
        expect(d.misses).toBe(0);
        expect(d.lab.observedSites.has(i), 'find ' + i).toBe(true);
        expect(d.lab.won).toBeUndefined();
        expect(live.age).toBe(0);
        expect(live.observedSites.size).toBe(0);
      }
    });
  for (const level of [...heat, ...matter])
    it('can actually operate ' + level.kind + ' ' + level.id, () => {
      const d = new Demonstration(level, kit.assets),
        p = d.lab;
      let contact = 0;
      while (!d.done && p.age < 11) {
        d.step();
        if (d.contact) contact++;
      }
      expect(d.done).toBe(true);
      expect(d.misses).toBe(0);
      if (level.kind === 'states' || level.kind === 'delivery') {
        expect(contact).toBe(0);
        expect(p.started).toBe(false);
        return;
      }
      if (level.kind === 'cups') {
        expect([...p.observedSites]).toEqual([0]);
        expect(p.reading()).toBe(level.items[0].temp);
        expect(p.started).toBe(false);
        return;
      }
      if (level.kind === 'sources') expect(p.observedSites.has(0)).toBe(true);
      if (level.kind === 'forge') {
        expect(p.won).toBeUndefined();
        expect(contact).toBeGreaterThan(12);
        if (level.obstacle) expect(p.started).toBe(false);
        return;
      }
      expect(p.started).toBe(true);
      expect(contact).toBeGreaterThan(12);
      expect(p.won).toBeUndefined();
      if (p instanceof Bridge) {
        expect(p.bar).toBe(1);
        expect(p.left).toBeGreaterThan(50);
        expect(p.right).toBeLessThan(20);
        expect([...p.observedSites]).toEqual([1]);
      }
      if (p instanceof Solids) {
        expect(p.observation).toEqual([1, 3]);
        expect(p.comparison).toEqual([1, 3]);
        expect(p.load).toBe(0);
      }
      if (p instanceof Air) {
        expect(p.docked).toBe(true);
        expect(p.wet).toBe(false);
        expect(p.air).toBe(p.capacity);
      }
      if (p instanceof Pressure) {
        expect(p.open || p.latched).toBe(false);
        expect([...p.tried]).toEqual([0]);
        expect(p.tracers.every((t) => t === 0)).toBe(true);
      }
      if (p instanceof Balance) {
        expect(p.extra).toBe(1);
        expect(p.open || p.bonus).toBe(false);
      }
      if (p instanceof Pour) {
        expect(p.received).toBeGreaterThan(10);
        if (!p.relay) expect(p.source.id).toBe('bottle');
      }
    });
});
