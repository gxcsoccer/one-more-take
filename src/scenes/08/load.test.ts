import { describe, expect, it } from 'vitest';
import { Loading, type Role, type Wave } from './load';

const point = { x: 30, y: 45 };
function play(wave: Wave = 1, deal = 0) {
  const scene = new Loading(undefined, wave, deal);
  function tap(role: Role, mark?: number | 'outside') {
    scene.down(role, point, point, mark);
    scene.up();
  }
  function drag(role: Role, hover?: Role, down = -15) {
    scene.down(role, point);
    scene.move({ x: 30, y: point.y + down }, 768, hover);
    scene.up();
  }
  function wait(seconds: number, held = false) {
    for (let f = 0; f < Math.round(seconds * 60); f++) scene.update(1 / 60, held);
  }
  function line(ml = 250) {
    drag('mark', undefined, 90);
    wait(1.1);
    tap('mark', ml);
    wait(1.86);
  }
  const pack = () => {
    tap('tare');
    wait(16);
    drag('jug', 'tall');
    line();
    wait(4.18);
    drag('copper', 'slot');
    wait(8.62);
    drag('bag', 'shelf');
    wait(0.78);
    drag('press', undefined, 60);
    wait(0.78);
    tap('press');
  };
  return { scene, tap, drag, wait, pack, line };
}

describe('The loader calls the take', () => {
  it('uses the active clock for a visible empty tare, even across a slow frame', () => {
    const guide = { time: 0, idle: 0, progress: () => {} };
    const c = new Loading(undefined, 1, 0, guide),
      plan = new Loading(undefined, 3, 0, guide);
    const tick = (at: number) => {
      guide.time = guide.idle = at;
      c.update(0.1);
      plan.update(0.1);
    };
    tick(1);
    expect(c.grams).toBe(760);
    tick(1.3);
    expect(c.zero).toBe(true);
    expect(c.lesson!.mass).toBe(760);
    tick(1.52);
    expect(c.lesson!.mass).toBeGreaterThan(0);
    expect(c.lesson!.mass).toBeLessThan(760);
    tick(1.77);
    expect(c.lesson!.mass).toBe(0);
    expect(c.moving).toBe(true);
    tick(3.76);
    expect(plan.briefing).toBe(1);
    expect(c.moving).toBe(true);
    tick(4.56);
    expect(c.goal).toBe('turn');
    expect(c.moving).toBe(false);
    expect(c.time).toBeCloseTo(0.6);
    tick(10);
    expect(plan.briefing).toBe(0);
    expect(c.lesson!.waiting).toBeGreaterThan(5);
  });
  it('cannot press an empty tray, even if a stale pointer targets it directly', () => {
    const { scene, drag, wait } = play(2);
    drag('press', undefined, 70);
    expect(scene.locked).toBe(false);
    expect(scene.wind.volume).toBe(400);
    expect(scene.samples).toEqual([]);
    expect(scene.firstPair).toBeUndefined();
    drag('bag', 'shelf');
    wait(0.8);
    scene.down('press', point);
    scene.air = 'table';
    scene.move({ x: 30, y: 129 }, 768);
    scene.up();
    expect(scene.wind.volume).toBe(400);
    expect(scene.locked).toBe(false);
    expect(scene.firstPair).toBeUndefined();
    drag('bag', 'shelf');
    wait(0.8);
    drag('press', undefined, 70);
    expect(scene.firstPair).toEqual([
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ]);
  });

  it('holds the load during an actual grip or second contact, with no idle deadline', () => {
    const { scene, wait, tap } = play(2);
    scene.down('bag', point);
    wait(4);
    expect(scene.wind.volume).toBe(280);
    scene.up();
    wait(60);
    expect(scene.takes).toEqual([]);
    tap('bag');
    wait(0.72);
    expect(scene.wind.volume).toBe(400);
    scene.down('jug', point);
    const t = scene.time;
    wait(17);
    expect(scene.time).toBe(t);
    scene.up(true);
    wait(23, true);
    expect(scene.time).toBe(t);
    expect(scene.takes).toEqual([]);
  });
  it('rejects a loaded zero even with a crooked boot, and never gives a negative mass', () => {
    const { scene, drag, tap, wait, line } = play(2);
    expect(scene.grams).toBe(760);
    drag('red', 'slot');
    expect(scene.payload).toBe(160);
    expect(scene.grams).toBe(920);
    expect(scene.seated).toBe(false);
    drag('door', undefined, 350);
    expect(scene.gate).toBeCloseTo(0.1916, 3);
    wait(0.8);
    expect(scene.gate).toBeLessThan(0.01);
    tap('red');
    expect(scene.seated).toBe(true);
    expect(scene.grams).toBe(920);
    expect(scene.panic).toBe(true);
    tap('grams');
    expect(scene.grams).toBe(920);
    tap('tare');
    expect(scene.grams).toBe(920);
    expect(scene.refusing).toBe(true);
    expect(scene.feedback?.cause).toBe('zero');
    wait(3.2);
    expect(scene.refusing).toBe(true);
    expect(scene.zero).toBe(false);
    wait(1);
    drag('red', 'table');
    expect(scene.grams).toBe(760);
    tap('tare');
    expect(scene.zero).toBe(true);
    expect(scene.grams).toBe(0);
    drag('jug', 'grams');
    expect(scene.grams).toBe(330);
    tap('jug');
    drag('jug', 'low');
    line();
    wait(4.2);
    drag('jug', 'grams');
    expect(scene.grams).toBe(278);
    tap('jug');
    tap('low');
    wait(1.52);
    expect(scene.cylinder).toBeCloseTo(200);
    expect(scene.topUp).toBe(0);
    wait(0.63);
    expect(scene.cylinder).toBeGreaterThan(200);
    expect(scene.cylinder).toBeLessThan(250);
    wait(3.61);
    expect(scene.cylinder).toBe(250);
    expect(scene.grams).toBe(0);
    tap('slate');
    expect(scene.rejectedClap).toBe(scene.time);
    expect(scene.shooting).toBeUndefined();
  });
  it('weighs either boot alone on a separate pan and never counts it twice', () => {
    const { scene, drag, tap } = play(2);
    tap('tare');
    drag('copper', 'pan');
    expect(scene.panGrams).toBe(220);
    drag('red', 'pan');
    expect(scene.panGrams).toBe(160);
    expect(scene.grams).toBe(0);
    drag('red', 'slot');
    expect(scene.panGrams).toBe(0);
    expect(scene.grams).toBe(160);
    drag('copper', 'pan');
    expect(scene.panGrams).toBe(220);
    expect(scene.grams).toBe(160);
    drag('red', 'pan');
    expect(scene.panGrams).toBe(160);
    expect(scene.grams).toBe(0);
  });
  it('can lower and raise the camera or dismiss the close-up without placing an order', () => {
    const { scene, drag, tap, wait } = play(2);
    drag('jug', 'tall');
    wait(1.2);
    drag('mark', undefined, 120);
    expect(scene.level).toBe(1);
    drag('mark', undefined, -112);
    expect(scene.level).toBe(0);
    drag('mark', undefined, 112);
    scene.down('mark', point);
    scene.move({ x: 30, y: -90 }, 768);
    scene.up(true);
    expect(scene.level).toBe(1);
    tap('mark', 'outside');
    wait(1.8);
    expect(scene.eye).toBe(0);
    expect(scene.aimed).toBeUndefined();
    expect(scene.read).toBeUndefined();
    expect(scene.pouring).toBeUndefined();
    expect(scene.moving).toBe(false);
  });
  for (const wave of [2] as const)
    for (const ml of [150, 200, 250, 300])
      for (const bay of [0, 1] as const) {
        it('pours the real 250 mL into the chosen tank ' + bay + ' for reading ' + ml + ' on van ' + wave, () => {
          const { scene, drag, tap, wait, line } = play(wave);
          tap('tare');
          wait(11);
          drag('jug', bay === 0 ? 'tall' : 'low');
          line(ml);
          wait(4);
          const retained = Math.min(250, scene.tanks[bay].capacity);
          expect(scene.pouring?.target).toBe(bay);
          expect(scene.water).toBeCloseTo(retained);
          expect(scene.read).toBe(ml);
          expect(scene.pouring?.spilled).toBeCloseTo(250 - retained);
          expect(scene.grams).toBe(Math.round((retained * 260) / 250));
          expect(scene.wet).toBe(ml === 250 && retained === 250);
        });
      }
  it('keeps the misread ticket on the second truck until the tank is emptied', () => {
    const { scene, drag, tap, wait, line } = play(2);
    tap('tare');
    drag('jug', 'low');
    tap('mark', 250);
    expect(scene.read).toBeUndefined();
    line(200);
    expect(scene.pouring?.target).toBe(1);
    wait(1.5);
    const ml = scene.water;
    expect(ml).toBeGreaterThan(0);
    wait(8, true);
    expect(scene.water).toBe(ml);
    wait(6.2);
    expect(scene.water).toBeCloseTo(200);
    expect(scene.pouring?.spilled).toBeCloseTo(50);
    expect(scene.wet).toBe(false);
    expect(scene.read).toBe(200);
    tap('jug');
    wait(1.61);
    expect(scene.cylinder).toBeCloseTo(200);
    wait(1.78);
    expect(scene.cylinder).toBeGreaterThan(200);
    expect(scene.cylinder).toBeLessThan(250);
    wait(2.45);
    expect(scene.cylinder).toBe(250);
    expect(scene.grams).toBe(0);
    drag('jug', 'tall');
    line(300);
    wait(4.6);
    expect(scene.pouring?.target).toBe(0);
    expect(scene.water).toBeCloseTo(250);
    expect(scene.grams).toBe(260);
    expect(scene.wet).toBe(false);
    tap('tall');
    wait(2);
    drag('jug', 'tall');
    line();
    wait(4.3);
    expect(scene.pouring?.target).toBe(0);
    expect(scene.wet).toBe(true);
    expect(scene.water).toBeCloseTo(250);
  });
  it('answers the bag immediately and distinguishes a closed tank, suction and venting to the air', () => {
    const { scene, tap, drag, wait } = play(2);
    scene.down('bag', point);
    expect(scene.wind.volume).toBeLessThan(400);
    scene.up();
    wait(0.8);
    tap('tare');
    drag('jug', 'duck');
    wait(4);
    expect(scene.pouring?.spilled).toBeCloseTo(250);
    tap('jug');
    wait(5.91);
    for (const bay of ['low', 'tall'] as const) {
      drag('bag', bay);
      wait(3.1);
      expect(scene.wind.filled).toBe(bay === 'low' ? 200 : 300);
      expect(scene.grams).toBe(30);
      expect(scene.wind.volume).toBe(0);
      tap('bag');
      wait(1.2);
      expect(scene.wind.content).toBeCloseTo(160);
      expect(scene.grams).toBe(0);
    }
    tap('valve');
    wait(2);
    expect(scene.grams).toBe(30);
    tap('low');
    wait(0.58);
    expect(scene.breeze?.released).toBeCloseTo(160);
    expect(scene.grams).toBe(0);
    wait(3.6);
    expect(scene.wind.content).toBe(0);
    expect(scene.flat).toBe(true);
    drag('bag', 'shelf');
    expect(scene.pumping).toBe(true);
    wait(1.15);
    expect(scene.wind.volume).toBeGreaterThan(0);
    expect(scene.wind.volume).toBeLessThan(400);
    expect(scene.air).toBe('table');
    wait(2.4);
    expect(scene.wind.content).toBeCloseTo(160);
    expect(scene.air).toBe('out');
    expect(scene.grams).toBe(30);
  });
  it('forgets the press stop when a bag is taken off the tray or the valve is reopened', () => {
    const { scene, drag, tap, wait } = play(2);
    tap('tare');
    drag('bag', 'shelf');
    tap('press');
    expect(scene.wind.volume).toBe(340);
    drag('press', 'table', 12);
    wait(0.9);
    expect(scene.air).toBe('table');
    expect(scene.wind.volume).toBe(400);
    drag('bag', 'shelf');
    for (const ml of [340, 280, 240]) {
      tap('press');
      expect(scene.wind.volume).toBe(ml);
      expect(scene.bagGrams).toBe(30);
      expect(scene.locked).toBe(ml === 240);
    }
    tap('valve');
    wait(0.9);
    expect(scene.wind.volume).toBe(400);
    tap('press');
    expect(scene.wind.volume).toBe(340);
    expect(scene.locked).toBe(false);
  });
  it('a partial stroke or cancelled squeeze springs back and only release at the stop catches', () => {
    const { scene, drag, tap, wait } = play(2);
    drag('bag', undefined, 55);
    wait(0.73);
    expect(scene.wind.volume).toBe(400);
    tap('tare');
    drag('bag', 'shelf');
    wait(0.74);
    drag('press', undefined, 32);
    wait(0.84);
    expect(scene.wind.volume).toBe(400);
    scene.down('press', point);
    scene.move({ x: 30, y: 125 }, 768);
    wait(3.2);
    expect(scene.scaleBusy).toBe(false);
    expect(scene.grams).toBe(30);
    expect(scene.wind.volume).toBe(240);
    scene.up(true);
    wait(0.77);
    expect(scene.wind.volume).toBe(400);
    drag('press', undefined, 63);
    wait(0.99);
    expect(scene.samples).toEqual([
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ]);
    expect(scene.locked).toBe(true);
    tap('press');
    expect(scene.air).toBe('in');
    tap('press');
    tap('valve');
    wait(0.98);
    expect(scene.locked).toBe(false);
    expect(scene.wind.volume).toBe(400);
  });
  it('a held frame, an open-door spill, an overloaded bridge and the successful retake share one load', () => {
    const { scene, drag, tap, wait, pack } = play(2);
    pack();
    expect(scene.grams).toBe(510);
    expect(scene.samples).toEqual([
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ]);
    expect(scene.ready).toBe(false);
    tap('slate');
    expect(scene.shooting).toBe('spill');
    wait(12, true);
    expect(scene.film).toBe(0);
    wait(9);
    expect(scene.previous).toBe('spill');
    expect(scene.water).toBe(0);
    expect(scene.grams).toBe(250);
    expect(scene.pouring?.spilled).toBeCloseTo(250);
    wait(11.2);
    expect(scene.water).toBeCloseTo(250);
    expect(scene.grams).toBe(510);
    tap('door');
    wait(0.78);
    tap('slate');
    expect(scene.shooting).toBe('over');
    wait(9);
    expect(scene.shut).toBe(true);
    tap('door');
    tap('red');
    drag('red', 'slot');
    expect(scene.grams).toBe(450);
    drag('door', undefined, 310);
    wait(0.8);
    expect(scene.shut).toBe(true);
    tap('slate');
    wait(14);
    expect(scene.takes).toEqual(['spill', 'over', 'bridge']);
    expect(scene.shooting).toBe('bridge');
    expect(scene.water).toBeCloseTo(250);
  });
  it('stops the action for a sideways heel or an unlatched bag, and is stopped before the bridge for an untared reading', () => {
    const { scene, tap, drag, wait, line } = play(2);
    drag('red', 'slot');
    drag('jug', 'tall');
    line();
    wait(4.2);
    drag('bag', 'shelf');
    tap('slate');
    expect(scene.shooting).toBe('snag');
    wait(4);
    tap('red');
    tap('door');
    expect(scene.shut).toBe(false);
    expect(scene.feedback?.part).toBe('press');
    tap('slate');
    expect(scene.shooting).toBe('balloon');
    wait(4);
    drag('press', undefined, 70);
    tap('door');
    wait(0.9);
    expect(scene.shut).toBe(true);
    expect(scene.grams).toBe(1210);
    expect(scene.payload).toBe(450);
    expect(scene.panic).toBe(true);
    expect(scene.ready).toBe(false);
    tap('slate');
    expect(scene.shooting).toBe('barrier');
    wait(12.3);
    expect(scene.loaded).toBe(false);
    expect(scene.grams).toBe(760);
    wait(2.5);
    expect(scene.zero).toBe(true);
    expect(scene.loaded).toBe(false);
    expect(scene.grams).toBe(0);
    wait(8);
    expect(scene.wind.volume).toBe(240);
    expect(scene.water).toBeCloseTo(250);
    expect(scene.grams).toBe(450);
    expect(scene.seated).toBe(true);
    tap('door');
    wait(0.9);
    tap('slate');
    expect(scene.shooting).toBe('bridge');
  });
  it('refuses a loaded zero with the shutter closed and keeps the true load at the bridge', () => {
    const { scene, pack, tap, wait } = play(2);
    pack();
    tap('door');
    wait(0.9);
    tap('tare');
    expect(scene.grams).toBe(510);
    expect(scene.payload).toBe(510);
    expect(scene.shut).toBe(true);
    expect(scene.zero).toBe(true);
    expect(scene.refusing).toBe(true);
    tap('slate');
    expect(scene.shooting).toBeUndefined();
    wait(4.27);
    expect(scene.grams).toBe(510);
    expect(scene.firstPair).toEqual([
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ]);
    tap('slate');
    expect(scene.shooting).toBe('over');
  });
  it('offers both boots from the start of the red truck', () => {
    const second = play(2);
    second.tap('tare');
    second.drag('copper', 'slot');
    expect(second.scene.grams).toBe(220);
    second.drag('jug', 'tall');
    second.line(300);
    second.wait(4.5);
    expect(second.scene.water).toBeCloseTo(250);
    expect(second.scene.wet).toBe(false);
    expect(second.scene.pouring?.target).toBe(0);
    second.tap('tall');
    second.wait(2);
    second.drag('jug', 'tall');
    second.line();
    second.wait(4);
    second.drag('bag', 'shelf');
    second.drag('press', undefined, 77);
    second.tap('door');
    second.wait(1);
    expect(second.scene.grams).toBe(510);
    second.tap('slate');
    expect(second.scene.shooting).toBe('over');
    second.wait(9);
    second.tap('door');
    second.tap('red');
    second.drag('red', 'slot');
    second.wait(9);
    expect(second.scene.grams).toBe(450);
    second.tap('door');
    second.wait(1);
    second.tap('slate');
    expect(second.scene.shooting).toBe('bridge');
  });
  for (let deal = 0; deal < 12; deal++) {
    it('rejects the second truck’s tank assignment in ticket order, deal ' + deal, () => {
      const { scene, drag, tap, wait } = play(3, deal);
      drag('heel', 'slot');
      drag('wind', 'low');
      drag('rain', 'tall');
      tap('slate');
      wait(4.1);
      expect(scene.tanks.map((t) => t.capacity)).toEqual([240, 300]);
      const airFirst = scene.booking.order.indexOf('wind') < scene.booking.order.indexOf('rain');
      expect(scene.locked).toBe(airFirst);
      expect(scene.wind.volume).toBe(airFirst ? 300 : 400);
      expect(scene.wind.grams).toBeCloseTo(30);
      if (airFirst) expect(scene.grams).toBe(190);
      else expect(scene.pouring?.target).toBe(0);
      for (let i = 0; i < 80 && !scene.run?.fault; i++) wait(0.1);
      expect(scene.run?.fault).toBe('rain');
      expect(scene.pouring?.received).toBeCloseTo(240);
      expect(scene.pouring?.spilled).toBeCloseTo(10);
      expect(scene.pouring?.total).toBeCloseTo(250);
      for (let i = 0; i < 120 && scene.run; i++) wait(0.1);
      expect(scene.booking.fault).toBe('rain');
      expect(scene.wind.volume).toBe(400);
      expect(scene.air).toBe('table');
      expect(scene.grams).toBe(0);
    });
  }
  for (const deal of [0, 10])
    it('marks only after action, then compresses into the lidded tank ' + deal, () => {
      const { scene, tap, drag, wait } = play(3, deal);
      const full = 'low',
        small = 'tall';
      tap('rain');
      tap(small);
      drag('wind', full);
      drag('heel', 'slot');
      drag('wind', 'slot');
      expect(scene.booking.slips.heel).toBe(full);
      wait(35);
      expect(scene.scaleBusy).toBe(true);
      expect(scene.feedback).toBeUndefined();
      expect(scene.booking.fault).toBeUndefined();
      expect(scene.ready).toBe(true);
      tap('slate');
      wait(1.7);
      expect(scene.run?.fault).toBe('heel');
      wait(7);
      expect(scene.booking.fault).toBe('heel');
      drag('wind', full);
      expect(scene.booking.fault).toBeUndefined();
      tap('slate');
      wait(22);
      expect(scene.booking.slips.rain).toBe(small);
      expect(scene.booking.fault).toBe('rain');
      drag('rain', full);
      expect(scene.booking.slips.wind).toBe(small);
      expect(scene.booking.fault).toBeUndefined();
      tap('slate');
      wait(27, true);
      expect(scene.run?.age).toBe(0);
      wait(23);
      expect(scene.shooting).toBe('bridge');
      expect(scene.grams).toBe(450);
      expect(scene.wind.volume).toBe(240);
      expect(scene.arrived).toBe(true);
    });
});
