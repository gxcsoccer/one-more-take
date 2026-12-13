import { afterEach, describe, expect, it, vi } from 'vitest';
import { setLang, t } from '../../i18n';
import { caption } from './hud';
import { cursor } from '../../kit/run';
import { deliver, grams, type Key } from '../../sim/mail';
import { direct, length, replayStrike, reveal, segment, shut } from './direction';
import { advance, challenge, cut } from './evidence';
import { book, checkpointOf, fresh } from './progress';
import { belt, fault, final, letters, route, seal, start, tap, total, undo, verdict, waves } from './rules';

const plans: Key[][] = [[], ['in'], ['out'], ['in', 'in'], ['in', 'out'], ['out', 'in'], ['out', 'out']];
const take = (done: number, mirror = false) => ({ ...fresh(123 + done, mirror), opened: true, done, first: 'bell' as const });
const restored = (s: unknown) => checkpointOf(JSON.parse(JSON.stringify(s)));

describe('The last post', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('keeps the sealed pair as the only blind take', () => {
    expect(Array.from({ length: total }, (_, i) => cursor(waves, i)?.wave)).toEqual([0, 1, 1, 2, 3]);
    expect(waves.flatMap(w => w.targets).filter(t => 'blind' in t)).toHaveLength(1);
  });

  it('has one winning triple in 343 and leaves the right amount in the can', () => {
    for (const mirror of [false, true]) {
      const s = take(belt, mirror), winners = [];
      for (const a of plans) for (const b of plans) for (const c of plans) {
        s.plans = [a, b, c];
        if (letters(s).every(l => l.result === 'right')) winners.push(s.plans);
      }
      expect(winners).toEqual([mirror ? [['in'], ['out','out'], ['in']] : [['out'], ['in','in'], ['out']]]);
      s.plans = winners[0];
      for (const l of letters(s)) {
        expect(plans.filter(p => deliver(l.readings[0], p, l.lane).result === 'right')).toHaveLength(1);
      }
      expect(grams(start(s).puffs)).toBe(mirror ? 314.8 : 314.2);
      const end = letters(s)[2].end;
      expect(grams(end.puffs)).toBe(mirror ? 313.6 : 313);
      expect(end.k).toBe(4);
    }
  });

  it('replays the real prints in order and identifies the first failed letter in all 96 misses', () => {
    vi.stubGlobal('document', { documentElement: {} });
    for (const mirror of [false, true]) {
      const s = take(final, mirror), winners = [];
      s.index = 2;
      for (const a of plans) for (const b of plans) {
        s.plans = [a, b, []];
        s.result = verdict(s);
        const before = JSON.stringify(s);
        let k = 4, puffs = mirror ? 2 : 1, ml = 0;
        const results = [a, b].map((keys, i) => {
          let empty = false;
          for (const key of keys) {
            if (key === 'in') {
              if (!puffs) empty = true;
              else { k--; puffs--; }
            } else if (k < 6) { k++; ml += 500; }
          }
          const target = Boolean(i) === mirror ? 3 : 5;
          const print = k < target ? 'blank' : k > target ? 'wet' : 'right';
          const f = direct(s, reveal + i * segment + replayStrike + .15);
          expect([f.print, f.k, f.puffs, f.ml]).toEqual([print, k, puffs, ml]);
          const spoken = caption(s, f, reveal + i * segment + replayStrike + .15, false);
          expect(spoken).toContain(t('mail.' + (empty ? 'flat' : print)));
          return empty ? 'flat' : print;
        });
        const first = results.findIndex(r => r !== 'right');
        if (first < 0) winners.push([a, b]);
        expect(fault(s)).toEqual({ index: first, result: results[first] ?? 'right' });
        expect(s.result).toBe(results[first] ?? 'right');
        const end = direct(s, length(s));
        for (const lang of ['en', 'zh'] as const) {
          setLang(lang);
          const line = first < 0 ? t('mail.onboard') : t('mail.miss.' + results[first], { name: first ? 'B' : 'A' });
          expect(caption(s, end, length(s), false)).toBe(line);
          if (first >= 0) expect(line).toContain(first ? 'B' : 'A');
        }
        setLang('en');
        expect(JSON.stringify(s)).toBe(before);
      }
      expect(winners).toEqual([mirror ? [['out'], ['in','in']] : [['in'], ['out','out']]]);
    }
  });

  it('hides all plans behind the same water, hose and gag while showing the two readings', () => {
    const s = take(final);
    for (const a of plans) for (const b of plans) {
      s.plans = [a, b, []];
      const { puffs, ml, ...f } = direct(s, shut + 1);
      expect({ puffs, ml }).toEqual({ puffs: letters(s)[1].end.puffs, ml: letters(s)[1].end.ml });
      expect(f).toEqual({ k: 4, lane: 0, rise: 0, lift: 0, release: 0, key: '', depth: 0,
        flip: 0, print: '', look: 0, suck: 0, wind: 0, focus: 0, cover: 1, reel: -1, pointer: false, surveying: false });
    }
  });

  it('can replan either letter, restore the clap and retake with a fresh supply', () => {
    const s = take(final);
    tap(s, 'in'); seal(s, 0); tap(s, 'out'); seal(s, 1);
    expect(undo(s)).toBe(true);
    expect(s.index).toBe(1);
    expect(seal(s, 0)).toBe(true);
    expect(s.plans).toEqual([[], [], []]);
    expect(start(s).puffs).toBe(1);
    expect(tap(s, 'out')).toBe(true);
    seal(s, 0); seal(s, 1);
    expect(restored(s)).toEqual(s);
    const before = book.forRun(s.run).length;
    cut(s);
    s.head = length(s) - .32;
    const copy = restored(s)!;
    cut(copy);
    expect(copy).toEqual(s);
    expect(book.forRun(s.run)).toHaveLength(before + 1);
    expect(copy.stats.shots).toBe(1);
    advance(copy);
    expect([route(copy), start(copy).puffs]).toEqual([[1,-1], 2]);
    expect(restored(copy)).toEqual(copy);
  });

  it('logs both predictions even when wrong, and only the first slip is free', () => {
    const s = fresh(567);
    s.opened = true;
    for (const key of ['in', 'in', 'out'] as const) {
      tap(s, key); cut(s);
      expect(restored(s)).toEqual(s);
      advance(s);
    }
    challenge(s, 'can'); challenge(s, 'bell');
    for (let i = 0; i < 2; i++) {
      s.guess = 'same';
      cut(s);
      expect(restored(s)).toEqual(s);
      advance(s);
    }
    const log = book.forRun(s.run);
    expect(log.slice(0, 3).map(e => e.data?.free)).toEqual([true, false, false]);
    expect(log.slice(3).map(e => e.shot)).toEqual(['mail-first', 'mail-can', 'mail-bell']);
    expect(s.done).toBe(belt);
    expect(s.stats.misses).toBe(2);
  });
});
