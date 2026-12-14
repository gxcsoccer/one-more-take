import { describe, expect, it, vi } from 'vitest';
import { demand, direction, ideas } from './copy';
import { interviews } from './interviews';
import { afterToe, board, flat, heatSpots, place, reshoot, runPen, take, tray, type Board, type Source } from './model';

let locale: 'zh' | 'en';
vi.mock('../../../i18n', () => ({ get lang() { return locale; } }));

function lines(b: Board) {
  const film = take(b)!;
  return (['zh', 'en'] as const).map(lang => {
    locale = lang;
    return direction(b, 1, false, film, film.frame(film.end));
  });
}

describe('The observations belong to the shot', () => {
  it('compares heaters only in shots with the same amount of water and exposure time', () => {
    const spots: (Source | undefined)[] = [...heatSpots, undefined];
    let equal = 0, different = 0;
    for (const x of spots) for (const y of spots) for (const z of spots) {
      const order = [x, y, z];
      if (new Set(order.filter(Boolean)).size !== order.filter(Boolean).length) continue;
      const b = board(4);
      order.forEach((site, i) => { if (site) place(b, tray[4][i], site); });
      const [zh, en] = lines(b);
      const film = take(b)!;
      const fire = film.evidence.pours.find(p => p.site === 'fire');
      const stove = film.evidence.pours.find(p => p.site === 'stove');
      const comparable = !!fire && !!stove && fire.amount === stove.amount;
      expect(zh.includes('升温更多')).toBe(comparable);
      expect(en.includes('warmed more')).toBe(comparable);
      if (comparable) {
        expect(fire.supply).toBeGreaterThan(stove.supply);
        expect(zh).toContain('水一样多，加热时间一样');
        expect(en).toContain('Same amount of water, same time');
        equal++;
      }
      if (film.passed) {
        expect(fire?.amount).not.toBe(stove?.amount);
        expect(zh).toContain('阳光');
        expect(en).toContain('sunlight');
        different++;
      }
      expect(zh + en).not.toMatch(/保温|凉得慢|slows cooling/);
    }
    expect([equal, different]).toEqual([8, 4]);
  });

  it('names the size of a heated cup and only says it warmed up if it actually did', () => {
    const b = board(7);
    place(b, 'cup', 'left');
    place(b, 'gold', 'right');
    place(b, 'gold', 'fire');
    expect(lines(b)).toEqual([expect.stringContaining('小杯没加热'), expect.stringContaining('unheated')]);
    place(b, 'cup', 'stove');
    expect(take(b)!.evidence.pours.map(p => p.supply).sort()).toEqual([62, 72]);
    expect(lines(b)).toEqual([expect.stringContaining('小杯水少，升温快'), expect.stringContaining('cup held very little')]);
  });

  it('describes the correct bath after an order swap', () => {
    const b = reshoot(board(7));
    place(b, 'gold', 'left');
    place(b, 'gold', 'fire');
    place(b, 'short', 'right');
    place(b, 'short', 'stove');
    expect(lines(b)).toEqual([expect.stringContaining('左边烫，右边凉'), expect.stringContaining('Hot on the left, cold on the right')]);
  });

  it('distinguishes a rising pen from water temperature and a successful second pour', () => {
    const first = board(6, .5);
    const b = afterToe(first, take(first)!);
    place(b, 'cup', 'right');
    locale = 'zh';
    expect(demand(b, 1)).toContain('快点');
    locale = 'en';
    expect(demand(b, 1)).toContain('Hurry');
    expect(lines(b)).toEqual([expect.stringContaining('读数还会变'), expect.stringContaining('reading was still changing')]);
    runPen(b, flat);
    expect(lines(b)).toEqual([expect.stringContaining('两次倒水'), expect.stringContaining('both pours')]);
  });

  it('gives the same equilibrium in both languages, both directions, the photos and the printed interview', () => {
    const photo = ideas.find(i => i.levels.includes(5))!;
    for (const reverse of [false, true]) {
      const b = board(5);
      if (reverse) place(b, 'stone', 'stove');
      const [zh, en] = lines(b);
      expect(zh).toContain(reverse ? '热从石头鸭传给水' : '热从热水传到冷石头');
      expect(en).toContain(reverse ? 'from the stone to the water' : 'from the water to the cooler stone');
      const article = interviews.find(q => q.id === (reverse ? 'warmStone' : 'coldStone'))!;
      expect(article.options[0].zh).toContain(reverse ? '热从石头鸭传给水' : '热从水传给石头鸭');
      expect([article.caption.zh, article.caption.en]).toEqual(photo.title);
      expect([article.why.zh, article.why.en]).toEqual(photo.line);
      for (const line of [zh, article.options[0].zh, article.why.zh]) expect(line).toContain('温度一样');
      for (const line of [en, article.options[0].en, article.why.en]) expect(line).toContain('same temperature');
    }
  });
});
