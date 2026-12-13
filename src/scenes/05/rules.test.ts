import { describe, expect, it } from 'vitest';
import { bilingual } from '../../i18n';
import { cursor } from '../../kit/run';
import { message } from './hud';
import { direct, fastTrip, finished, replay, reveal } from './direction';
import { fresh } from './progress';
import { arrows, course, cycle, desks, final, long, openStation, ready, relay, route, swap, total, verdict, waves } from './rules';

describe('The courier', () => {
  it('keeps the single prediction for the last wave', () => {
    const shots = Array.from({ length: total }, (_, i) => cursor(waves, i));
    expect(shots.map(c => c?.wave)).toEqual([0, 0, 1, 1, 1, 2]);
    expect(shots.filter(c => c?.blind)).toEqual([cursor(waves, final)]);
  });

  it('accepts edits between contacts only. Two stops miss the camera', () => {
    const s = { ...fresh(1), done: long };
    for (const a of [false, true]) for (const b of [false, true]) {
      s.stops = [a, b];
      s.liners = ['steel', 'wood'];
      const { approach, leave, arrive } = course(s);
      for (const [t, open] of [[0, 0], [approach, -1], [leave - .01, -1], [leave, 1], [arrive - .01, 1], [arrive, -1]]) {
        s.elapsed = t;
        expect(openStation(s)).toBe(open);
      }
      expect(verdict(s)).toBe(a ? b ? 'late' : 'right' : b ? 'slip' : 'stamp');
    }
  });

  it('needs both arrows on both sides and a single stamped itinerary in the live wave', () => {
    for (const done of [relay, swap]) {
      const s = { ...fresh(1), done };
      let wins = 0;
      for (const a of arrows) for (const b of arrows) {
        s.arrows = [a, b];
        if (verdict(s) === 'right') wins++;
      }
      expect(wins).toBe(1);
    }
    const s = { ...fresh(1), done: long };
    const results = [];
    for (const a of ['steel', 'wood'] as const) for (const b of ['steel', 'wood'] as const) {
      for (const x of [true, false]) for (const y of [true, false]) {
        s.liners = [a, b];
        s.stops = [x, y];
        s.elapsed = course(s).arrive;
        results.push(verdict(s));
      }
    }
    expect(results).toHaveLength(16);
    expect(results.filter(r => r === 'right')).toHaveLength(1);
    expect(results.filter(r => r === 'late')).toHaveLength(4);
    expect(results.filter(r => r === 'stamp')).toHaveLength(4);
  });

  it('one winner in eight per desk layout, no all-wood or all-metal shortcut', () => {
    const layouts = new Set<string>();
    for (let roll = 0; roll < cycle; roll++) {
      const s = { ...fresh(1, roll), done: final };
      s.liners = [null, null];
      expect(ready(s)).toBe(false);
      layouts.add([route(s)[0].station, ...desks(roll)].join());
      const wins = [];
      for (const a of ['steel', 'wood'] as const) for (const b of ['steel', 'wood'] as const) {
        s.liners = [a, b];
        s.stops = [false, false];
        expect(verdict(s)).toBe('');
        for (const first of [true, false]) {
          s.stops = [first, !first];
          expect(ready(s)).toBe(true);
          if (verdict(s) === 'right') wins.push(route(s).sort((x, y) => x.station - y.station));
        }
      }
      expect(wins).toEqual([[{ station: 4, liner: 'steel', stop: true }, { station: 38, liner: 'wood', stop: false }]]);
    }
    expect(layouts.size).toBe(8);
  });

  it('ends the replay on the first wrong crossing, in both languages and both orders', () => {
    const faults = {
      hotStop: [/stop.*38°C/i, /停.*38°C/],
      hotMetal: [/38°C.*metal/, /38°C.*金属/],
      coldPass: [/4°C.*stop|stop.*4°C/i, /4°C.*没停|没停.*4°C/],
      coldWood: [/4°C.*wood/i, /4°C.*木板/],
    };
    // Liner A, liner B, stop at A, ending with hot first, ending with cold first.
    const plans = [
      ['steel', 'steel', true,  'hotStop',  'hotMetal'],
      ['steel', 'steel', false, 'hotMetal', 'coldPass'],
      ['steel', 'wood',  true,  'hotStop',  'lastWin'],
      ['steel', 'wood',  false, 'hotMetal', 'coldPass'],
      ['wood',  'steel', true,  'hotStop',  'coldWood'],
      ['wood',  'steel', false, 'lastWin',  'coldPass'],
      ['wood',  'wood',  true,  'hotStop',  'coldWood'],
      ['wood',  'wood',  false, 'coldWood', 'coldPass'],
    ] as const;
    const end = replay + fastTrip + 2;
    for (const roll of [0, 1]) for (const [a, b, stop, hotFirst, coldFirst] of plans) {
      const s = { ...fresh(1, roll), done: final };
      s.liners = [a, b];
      s.stops = [stop, !stop];
      s.result = verdict(s);
      const expected = roll ? coldFirst : hotFirst;
      expect(s.result).toBe(expected === 'lastWin' ? 'right' : 'slip');
      const key = message(s, direct(s, end), end, finished(s, end));
      expect(key).toBe(expected);
      if (expected === 'lastWin') continue;
      const line = bilingual('ice.' + key);
      expect(line.en).toMatch(faults[expected][0]);
      expect(line.zh).toMatch(faults[expected][1]);
      expect(message(s, direct(s, replay + 1), replay + 1, false)).toBe('replay');
    }
  });

  it('covers before the first edit, exposes nothing en route, then replays a miss with the cover off', () => {
    const s = { ...fresh(1), done: final };
    s.liners = [null, null];
    expect(direct(s, 200)).toMatchObject({ covered: true, tray: 20, hideReading: false, lamps: 0 });
    s.liners = ['steel', 'steel'];
    s.stops = [false, true];
    s.result = verdict(s);
    for (let t = 0; t < reveal; t += .07) {
      expect(direct(s, t)).toMatchObject({ covered: true, hideReading: true, lamps: 0, stamp: -1, contact: null, melt: 0 });
    }
    expect(direct(s, reveal + 1)).toMatchObject({ covered: false, fallen: true });
    const contacts = new Set<number>();
    for (let t = replay; t < replay + fastTrip; t += .04) {
      const frame = direct(s, t);
      expect(frame.covered || finished(s, t)).toBe(false);
      if (frame.contact) contacts.add(frame.contact);
    }
    expect([...contacts]).toEqual([38, 4]);
    expect(finished(s, replay + fastTrip + 2)).toBe(true);
  });
});
