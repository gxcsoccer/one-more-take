import { describe, it, expect } from 'vitest';
import { Loading } from './load';
import { goods, labels, Tickets } from './tickets';
import { book, fresh, checkpoint, reserve, crossed, status } from './progress';

describe('The booking desk', () => {
  it('shows the active take on replay and only offers the last report after all interviews', () => {
    const saved = fresh(28);
    saved.notes = [
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ];
    saved.done = saved.stats.asked = 3;
    saved.stats.shots = 1;
    book.write(saved);
    expect(status()).toEqual({ done: 4, total: 4 });
    const replay = fresh(29);
    for (const done of [0, 1, 2, 3]) {
      replay.done = done;
      if (done) replay.notes = saved.notes;
      if (done === 3) replay.stats.shots = 1;
      // An old save may still have the previous shoot's completion flag.
      const restored = checkpoint({ ...replay, wrapped: true });
      expect(restored).not.toBeNull();
      book.write(restored!);
      expect(status()).toEqual({ done, total: 4 });
    }
  });
  it('never changes the save if a staged arrival is missing one compression reading', () => {
    const s = fresh(30);
    const c = new Loading();
    c.boot = 'red';
    c.read = 250;
    c.pour(1);
    c.shooting = 'bridge';
    c.film = 6;
    c.samples = [{ ml: 240, grams: 30 }];
    expect(crossed(s, c)).toBe(false);
    expect(s.done).toBe(0);
    expect(s.notes).toEqual([]);
    expect(book.forRun(s.run)).toEqual([]);
  });
  it('charges only the completed first trip after a reload during dispatch', () => {
    const s = fresh(51, 0);
    s.done = 2;
    s.notes = [
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ];
    const depart = (save: typeof s) => {
      const c = new Loading(undefined, 3, save.deal);
      Object.assign(c.booking.slips, save.slips);
      c.down('slate', { x: 1, y: 1 });
      c.up();
      reserve(save, c);
      for (let i = 0; i < 54; ++i) c.update(0.1);
      expect(c.run).toBeDefined();
      return c;
    };
    s.slips = { heel: 'slot', wind: 'low', rain: 'tall' };
    depart(s);
    const resumed = checkpoint(JSON.parse(JSON.stringify(s)))!;
    const c = depart(resumed);
    for (let i = 0; i < 280 && !c.arrived; i++) c.update(0.1);
    expect(crossed(resumed, c)).toBe(true);
    expect(resumed.stats.shots).toBe(1);
    expect(resumed.stats.first).toBe(1);
    expect(book.forRun(51).filter((e) => e.shot === 'van-order')).toHaveLength(1);
  });

  it('has twelve different ticket orders, with both boots the same size', () => {
    const orders = Array.from({ length: 12 }, (_, i) => new Tickets(i).order);
    expect(new Set(orders.map((order) => order.join()))).toHaveLength(12);
    for (const order of orders) expect(order.slice().sort()).toEqual(goods.slice().sort());
    expect(labels.heel.ml).toBe(labels.copperBoot.ml);
    expect(labels.heel.g).toBeLessThan(labels.copperBoot.g);
  });

  for (let deal = 0; deal < 12; deal++)
    it('resolves all 24 loadouts and crosses with exactly one for deal ' + deal, () => {
      let tried = 0,
        wins = 0,
        heavy = 0;
      for (const tall of goods)
        for (const low of goods)
          for (const slot of goods) {
            if (new Set([tall, low, slot]).size !== 3) continue;
            tried++;
            const desk = fresh(1000 + deal * 100 + tried, deal);
            desk.done = 2;
            desk.notes = [
              { ml: 400, grams: 30 },
              { ml: 240, grams: 30 },
            ];
            const c = new Loading(undefined, 3, deal);
            c.booking.assign(tall, 'tall');
            c.booking.assign(low, 'low');
            c.booking.assign(slot, 'slot');
            const booked = { [tall]: 'tall', [low]: 'low', [slot]: 'slot' };
            expect(c.ready).toBe(true);
            expect(c.feedback).toBeUndefined();
            expect(c.grams).toBe(0);
            c.down('slate', { x: 0, y: 0 });
            c.up();
            reserve(desk, c);
            expect(desk.stats.shots).toBe(0);
            expect(desk.slips).toEqual(booked);
            expect(checkpoint(JSON.parse(JSON.stringify(desk)))).toEqual(desk);
            let held = 0;
            for (let i = 0; i < 380; i++) {
              c.update(0.1);
              if (c.run?.fault && c.run.holding) held += 0.1;
              if (c.booking.fault || c.arrived) break;
            }
            expect(c.run).toBeUndefined();
            reserve(desk, c);
            reserve(desk, c);
            expect(desk.stats.shots).toBe(c.arrived ? 0 : 1);
            expect(c.booking.slips).toEqual(booked);
            if (c.arrived) {
              wins++;
              expect(slot).toBe('heel');
              expect(deal >= 6 ? tall : low).toBe('wind');
              expect(deal >= 6 ? low : tall).toBe('rain');
              expect(c.grams).toBe(450);
              expect(crossed(desk, c)).toBe(true);
              expect(crossed(desk, c)).toBe(false);
              expect(checkpoint(desk)?.stats.first).toBe(1);
            } else {
              expect(held).toBeGreaterThanOrEqual(3);
              expect(c.ready).toBe(true);
              const fault = c.booking.fault!;
              if (booked.heel && booked.heel !== 'slot') expect(['heel', 'copperBoot']).toContain(fault);
              else if (booked.copperBoot && booked.copperBoot !== 'slot') expect(fault).toBe('copperBoot');
              else if ((deal >= 6 ? tall : low) === 'rain') expect(fault).toBe('rain');
              else {
                heavy++;
                expect(fault).toBe('copperBoot');
                expect(c.takes).toEqual(['over']);
              }
              expect(c.pouring).toBeUndefined();
              expect(c.wind.grams).toBeCloseTo(30);
              expect(c.grams).toBe(0);
              expect(crossed(desk, c)).toBe(false);
            }
            const entries = book.forRun(desk.run).filter((e) => e.shot === 'van-order');
            expect(entries).toHaveLength(1);
            expect(entries[0].data).toMatchObject(booked);
            expect(Object.values(entries[0].data!)).not.toContain(undefined);
            expect(checkpoint(JSON.parse(JSON.stringify(desk)))).toEqual(desk);
          }
      expect(tried).toBe(24);
      expect(wins).toBe(1);
      expect(heavy).toBe(1);
    });
  it('preserves the first compression on the blue van through the red van and a reload', () => {
    const desk = fresh(47, 3);
    const first = [
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ];
    for (const wave of [1, 2] as const) {
      const c = new Loading(undefined, wave);
      c.zero = true;
      c.boot = 'red';
      c.turns.red = wave === 1 ? 0 : 2;
      c.read = 250;
      c.pour(wave === 1 ? 1 : 0);
      c.air = 'in';
      c.locked = c.shut = true;
      c.wind.press(1);
      c.firstPair =
        wave === 1
          ? first
          : [
              { ml: 400, grams: 30 },
              { ml: 240, grams: 30 },
            ];
      for (let i = 0; i < 48; i++) c.update(0.1);
      c.roll();
      for (let i = 0; i < 64; i++) c.update(0.1);
      expect(crossed(desk, c)).toBe(true);
    }
    expect(checkpoint(JSON.parse(JSON.stringify(desk)))?.notes).toEqual(first);
  });
  it('rejects impossible save data but keeps a legitimate wrong booking', () => {
    const s = fresh(5, 3);
    expect(checkpoint(s)).toBe(s);
    s.done = 2;
    expect(checkpoint(s)).toBeNull();
    s.notes = [
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ];
    s.slips = { heel: 'low', wind: 'slot' };
    expect(checkpoint(s)).toBe(s);
    s.slips.rain = 'low';
    expect(checkpoint(s)).toBeNull();
    delete s.slips.rain;
    s.notes[1].grams = 450;
    expect(checkpoint(s)).toBeNull();
    s.notes[0].grams = 450;
    expect(checkpoint(s)).toBeNull();
  });
});
