import assert from 'node:assert/strict';
import { gameWait } from './game-time.mjs';

// Use the public controls, including on retakes and after reloading.
// Never set the arrangement, the clock or the result through the probe.
export async function stunt({ page, root, shot, phase, omt, drag }) {
  const game = gameWait(page);
  const otherBooks = () => page.evaluate(() => ['monster', 'blackout', 'wardrobe', 'bath', 'ice', 'mail']
    .map(k => localStorage.getItem('omt.scene.' + k + '.v1')));
  const ready = () => page.waitForFunction(() => window.__omt?.id === 'stunt' && window.__omt.ready);
  const mode = want => game(name => window.__omt.mode === name, want);
  const touch = p => page.touchscreen.tap(p.x, p.y);
  const reload = async () => {
    const before = await omt('[o.saved.run, o.log.length, o.stats.shots]');
    await page.reload();
    await ready();
    await page.tap('#go');
    assert.deepEqual(await omt('[o.saved.run, o.log.length, o.stats.shots]'), before);
  };
  const decline = async selector => {
    const before = await omt('[o.saved.run, o.stats.shots, o.log.length, o.paused]');
    await page.tap(selector);
    const prompt = await page.locator('#restart-question').innerText();
    await page.tap('#restart-back');
    assert.match(prompt, /从头开始/);
    assert.deepEqual(await omt('[o.saved.run, o.stats.shots, o.log.length, o.paused]'), before);
    assert(await page.isVisible(selector));
  };
  const fit = async (index, site, slide = false) => {
    const { grips, sites } = await omt('({grips:o.grips,sites:o.sites})');
    const a = grips[index], b = sites[site];
    assert(a && !a.fixed && b && a.site !== site, 'movable piece and open socket');
    if (slide) await drag(a, b, 7);
    else {
      await touch(a);
      assert.equal(await omt('o.selected'), index);
      await touch(b);
    }
    assert.equal(await omt('o.saved.sites[' + index + ']'), site, 'fit ' + site);
  };
  const result = async reason => {
    await mode('result');
    assert.equal(await omt('o.miss'), reason);
    assert.equal(await omt('o.log.at(-1).kind'), reason ? 'take' : 'got-shot');
    if (reason) assert.equal(await omt('o.log.at(-1).data.reason'), reason);
    assert.equal(await page.locator('#replay').isVisible(), true);
  };
  const take = async reason => {
    await page.tap('#action');
    await result(reason);
  };
  const edit = async n => {
    await page.tap('#action');
    // Entering edit resets age before the next draw replaces the old strip.
    await game(() => window.__omt.mode === 'edit' && window.__omt.age > 0);
    assert.equal(await omt('o.saved.level'), n);
    assert.equal(await page.locator('.stunt-strip i').count(), 7);
    const expected = [[1], [1], [1, 2], [1], [1, 1], [1, 1, 1], [2, 1, 2]][n - 1];
    const strip = await page.locator('#story .beat').evaluateAll(tiles => tiles.map(tile => [
      tile.querySelectorAll('.stunt-motion').length, tile.querySelectorAll('.guide-need').length,
    ]));
    assert.deepEqual(strip, expected.map(count => [count, count]), 'arrows and badges on take ' + n);
    assert(await omt("o.grips.every(p=>p.fixed||document.elementFromPoint(p.x,p.y)?.id==='toy')"));
  };

  await page.goto(root);
  const previous = await otherBooks();
  await page.tap('.slate-card.stunt');
  await ready();
  if (!(await page.evaluate(() => document.documentElement.lang.startsWith('zh')))) await page.tap('#btn-lang');
  assert.match(await page.textContent('.controls'), /把肌肉拖到骨头上/);
  await shot('stunt-00');
  await page.keyboard.press('Tab');
  assert.match(await page.textContent('.controls'), /按数字选零件/);
  await page.tap('#go');
  await mode('demo');
  await game(() => window.__omt.age > 2);
  await shot('stunt-01-stockings');
  await page.tap('#show');
  await phase('live');
  await game(() => window.__omt.pulse > 0.7);
  await shot('stunt-02-idle');
  await fit(0, 'low', true);
  await page.tap('.shoot-pause');
  assert(await omt('o.paused'));
  await decline('.shoot-restart');
  await page.tap('.shoot-resume');
  await page.tap('#action');
  await mode('roll');
  await reload();
  await result('away');
  await shot('stunt-03-splat');
  await page.tap('#replay');
  await mode('roll');
  await result('away');
  assert.deepEqual(await omt('[o.stats.shots,o.stats.misses,o.log.length]'), [1, 1, 1]);
  await edit(1);
  await take('away');
  await game(() => !document.querySelector('.guide-hand').hidden);
  await edit(1);
  await page.keyboard.press('1');
  await page.keyboard.press('1');
  assert.equal(await omt('o.saved.sites[0]'), 'high');
  await take();
  assert.equal(await omt('o.saved.stamped[0]'), false);

  await edit(2);
  await fit(1, 'high2');
  await page.tap('#action');
  await game(() => window.__omt.age >= 0.65);
  await shot('stunt-04-spring');
  await result('stuckHigh');
  await edit(2);
  await fit(1, 'low', true);
  await take();
  await edit(3);
  await fit(1, 'kick');
  await fit(2, 'high');
  await take('bone');
  await shot('stunt-05-no-bone');
  await edit(3);
  await fit(3, 'shin', true);
  await take();
  await edit(4);
  await fit(2, 'leg');
  await take('return');
  await shot('stunt-06-return');
  await edit(4);
  await fit(3, 'legBack');
  await take();
  await edit(5);
  assert(await omt("o.grips.every(g => g.fixed || (!g.site && g.kind === 'tube'))"));
  await fit(3, 'arm');
  await fit(4, 'air');
  await fit(5, 'stomach');
  await page.tap('#action');
  await game(() => window.__omt.age > 4.42 && window.__omt.mode === 'roll');
  await shot('stunt-07-churn');
  await result('stomach');
  await edit(5);
  await take('stomach');
  await game(() => !document.querySelector('.guide-hand').hidden);
  await shot('stunt-07-stomach');
  await edit(5);
  await fit(5, 'gut');
  await take();
  await edit(6);
  assert(await omt('o.grips.every(g=>g.fixed || g.site===null)'));
  await shot('stunt-08-empty');
  await fit(1, 'high');
  await fit(2, 'low');
  await fit(4, 'legBack');
  await take('fork');
  await edit(6);
  await fit(3, 'fork');
  await reload();
  await mode('edit');
  await take();
  await shot('stunt-09-shared');
  await edit(7);
  await fit(2, 'low');
  await fit(3, 'kick');
  await fit(5, 'legBack');
  await take('return');
  await edit(7);
  await fit(4, 'armBack');
  await page.tap('#action');
  await game(() => window.__omt.age > 6.68 && window.__omt.mode === 'roll');
  await shot('stunt-10-last');
  await game(() => window.__omt.age > 8.82 && window.__omt.mode === 'roll');
  await shot('stunt-10-bow');
  await result();
  assert.deepEqual(await omt('[o.saved.wins.length, o.stats.shots, o.stats.misses]'), [7, 16, 9]);
  assert(await omt("o.log.filter(e=>e.kind==='got-shot' && e.data.level>=4).every(e=>e.data.oxygen && e.data.nutrients && e.data.armRound && e.data.legRound)"));
  await page.tap('#action');
  await mode('album');
  assert.equal(await page.locator('.stunt-ideas > div').count(), 5);
  assert.deepEqual(await page.locator('.stunt-ideas > div').evaluateAll(rows => rows.map(row =>
    [...row.querySelectorAll('.stunt-print img')].map(img => img.parentElement.dataset.level).join()
  )), ['3', '1,2', '5', '5', '4,6,7']);
  await shot('stunt-11-album');
  await page.tap('[data-system="digestion"] .stunt-print');
  assert.match(await page.textContent('.stunt-detail p'), /消化系统/);
  await page.tap('#film-back');
  await page.tap('.stunt-print[data-level="1"]');
  await page.tap('#reshoot');
  await mode('edit');
  await fit(0, 'high');
  await take();
  assert.equal(await omt('o.saved.stamped[0]'), true);
  assert.deepEqual(await omt("o.log.filter(e=>e.shot==='stunt-1').map(e=>e.data.attempt)"), [1, 2, 3, 4]);
  await page.tap('#action');
  await page.tap('#to-wrap');
  const mine = '为什么我跑步时心跳会变快？';
  await page.fill('#question', mine);
  await page.tap('#ask-own button');
  assert.deepEqual(await omt('[o.log.at(-1).objectives, o.log.at(-1).data.question]'), [['H03'], mine]);
  await page.tap('#to-album');
  assert.equal(await page.textContent('.stunt-own'), '我还想知道：' + mine);
  await page.tap('#to-wrap');
  await page.reload();
  await ready();
  await decline('#restart');
  await page.tap('#go');
  assert.equal(await page.inputValue('#question'), mine);
  await page.tap('#press');
  await phase('quiz');
  const option = (i) => page.tap('.opts button[data-i="' + i + '"]');
  const state = want => game(x => window.__omt.interview?.state === x, want);
  for (let i = 0; i < 3; i++) {
    const q = ['double-lower', 'double-sources', 'double-journey'][i];
    assert.equal(await omt('o.interview.id'), q);
    if (i === 0) {
      await option((await omt('o.quizAnswer') + 1) % 4);
      await state('acting');
      assert.equal(await page.locator('#why').textContent(), '');
      await reload();
      await page.tap('#press');
      await state('retry');
      assert.equal(await omt('o.interview.id'), q);
      assert(await page.isVisible('.observation'));
      await shot('stunt-12-interview');
    }
    const correct = await omt('o.quizAnswer');
    await page.tap('#btn-lang');
    assert.equal(await omt('o.quizAnswer'), correct);
    await option(correct);
    await state('photo');
    assert(await page.isVisible('#why'));
    await page.tap('#go');
  }
  await phase('wrap');
  await page.waitForFunction(() => [...document.querySelectorAll('.newspaper img')].filter(x => x.naturalWidth === 448).length === 3);
  assert.deepEqual(await omt('[o.stats.asked,o.stats.right]'), [3, 2]);
  assert.deepEqual(await omt("o.log.filter(e=>e.kind==='quiz').map(e=>e.data.attempt)"), [1, 2, 1, 1]);
  assert.equal(await omt("o.log.filter(e=>e.kind==='got-shot').length"), 8);
  await page.tap('.read-paper');
  assert.equal(await page.locator('.stunt-findings > div').count(), 3);
  assert.match(await page.textContent('.stunt-findings'), /small intestine/);
  assert((await page.textContent('.newspaper .stunt-own')).endsWith(mine));
  await shot('stunt-13-paper');
  await page.tap('.read-paper');
  await page.tap('#notebook summary');
  assert.equal(await page.locator('#notebook tbody tr').count(), 17);
  await page.tap('#notebook summary');
  await page.tap('#again');
  await mode('demo');
  assert.deepEqual(await omt('[o.stats.shots,o.saved.wins.length,o.log.length]'), [0, 0, 0]);
  const replay = await omt('o.saved.run');
  await page.tap('.shoot-pause');
  await page.tap('.shoot-restart');
  await page.tap('#restart-accept');
  await mode('demo');
  assert.notEqual(await omt('o.saved.run'), replay);
  assert.equal(await omt('o.paused'), false);
  assert.deepEqual(await otherBooks(), previous);
  console.log('Stunt ok: seven stunts, support, pulls, flow, shared supply, reshoot, own question and three interviews');
}
