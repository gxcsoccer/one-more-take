import assert from 'node:assert/strict';

// Follow the same grips and clock with or without GPU acceleration.
// No timer or answer is written by the driver.
export async function stunt({ page, root, shot, phase, omt, drag }) {
  const earlier = () => page.evaluate(() => ['monster', 'blackout', 'wardrobe', 'bath']
    .map(k => localStorage.getItem('omt.scene.' + k + '.v1')));
  const ready = () => page.waitForFunction(() => window.__omt?.id === 'stunt' && window.__omt.ready);
  const resume = async () => {
    const before = await omt('o.log.length');
    await page.reload();
    await ready();
    await page.click('#go');
    assert.equal(await omt('o.log.length'), before);
  };
  const tap = async key => {
    const p = await omt('o.grips.' + key);
    await page.touchscreen.tap(p.x, p.y);
  };
  const next = async () => {
    await page.waitForFunction(() => window.__omt.finished);
    await page.tap('#stunt-next');
    await page.waitForFunction(() => window.__omt.phase !== 'shot');
  };
  const swipe = async (key, a, picture) => {
    await page.mouse.move(a.x, a.y);
    if (a.age != null) await page.waitForFunction(t => window.__omt.age >= t + .47, a.age);
    await page.mouse.down();
    await page.waitForFunction(() => window.__omt.measures.lit, null, { timeout: 10000 });
    assert.equal(await omt('o.measures.lit'), key);
    if (picture) await shot(picture);
    await page.mouse.move(a.x + 38, a.y, { steps: 3 });
    await page.mouse.up();
    await page.waitForFunction(() => window.__omt.saved.showing || window.__omt.phase === 'shot');
    assert.equal(await omt('o.saved.actions.at(-1)'), key);
  };

  await page.goto(root);
  const prior = await earlier();
  await page.waitForSelector('.slate-card.stunt');
  if (await page.getAttribute('html', 'lang') !== 'en') await page.click('#btn-lang');
  await page.click('.slate-card.stunt');
  await ready();
  const loaded = await omt('o.art.loaded');
  assert.equal(loaded.filter(k => k.startsWith('model:stunt-')).length, 22);
  assert.equal(loaded.filter(k => k.startsWith('stunt-proof-')).length, 6);
  assert.equal(await omt('o.saved'), null);
  await page.click('#go');
  await phase('live');
  await shot('100-stunt-plug');
  await tap('button');
  await page.waitForFunction(() => window.__omt.measures.moustache < .001);
  await shot('101-stunt-moustache');
  await next();
  for (let i = 0; i < 2; i++) {
    const { plug, hole } = await omt('o.grips');
    const offset = i ? 19 : -19;
    await drag({ x: plug.x + offset, y: plug.y + offset }, { x: hole.x + offset, y: hole.y + offset }, 4);
    await page.waitForFunction(() => window.__omt.lock === 1 && window.__omt.saved.connected);
    await tap('button');
    await phase('shot');
    if (!i) {
      await page.waitForFunction(() => window.__omt.measures.tendon);
      await page.waitForFunction(() => window.__omt.age >= 1.15);
      await shot('102-stunt-pie');
    }
    await page.waitForFunction(() => window.__omt.finished);
    const m = await omt('o.measures');
    assert(m.soles.every(a => Math.abs(a[1] - m.landing) < .001));
    assert(m.wheels < 0);
    if (!i) await shot('103-stunt-bow');
    await next();
  }
  // Start on the faceplate below the bone, beyond the usual reach.
  const { frame, air } = await omt('o.grips.units');
  await swipe('frame', { x: frame.x, y: frame.y + .94 * (frame.y - air.y) });
  assert.equal(await omt('o.saved.result'), 'wrong');
  await page.waitForFunction(() => window.__omt.cue === 'food' && window.__omt.measures.snack);
  await shot('103b-stunt-still-hungry');
  await next();
  assert.equal(await omt('o.stats.done'), 2);
  const pairs = [['food', 'pump'], ['air', 'pump'], ['frame', 'reel']];
  for (const [i, pair] of pairs.entries()) {
    assert.deepEqual(await omt('o.needs'), pair);
    for (const key of pair) {
      assert.equal(await omt('o.cue'), key);
      if (key === 'frame') await shot('106b-stunt-sag');
      if (key === 'food') {
        assert.equal(await omt('o.measures.snack'), true);
        await shot('104-stunt-snack');
      }
      // Let the actor move for half a second after aiming. Try the pump
      // during the step and the lower edge of the bone during the shuffle.
      if (i === 1 && key === 'pump') await page.waitForFunction(() => window.__omt.elapsed >= 7.38);
      await page.waitForFunction(() => window.__omt.age >= .2);
      const a = await omt(`({ ...o.grips.units.${key}, age: o.age })`);
      if (key === 'frame') { a.x -= 15; a.y += 19; }
      await swipe(key, a, key === 'frame' ? '106c-stunt-grip' : undefined);
      if (!i && key === 'pump') {
        await page.waitForFunction(() => window.__omt.age >= 1.66);
        await shot('105-stunt-bead');
      }
      await page.waitForFunction(() => !window.__omt.saved.showing);
    }
    if (i === 1) {
      await page.waitForFunction(() => window.__omt.elapsed >= 9.07);
      assert(Math.abs(await omt('o.measures.soles[1][1]') - 8.41792) < .001);
      await shot('106-stunt-step');
    }
    const point = await omt('o.grips.button');
    await page.waitForFunction(() => window.__omt.measures.stripe);
    await page.touchscreen.tap(point.x, point.y);
    await phase('shot');
    assert.equal(await omt('o.saved.result'), 'right');
    await next();
  }
  await phase('blind');
  await page.waitForSelector('#punch.slate');
  assert(await page.isDisabled('#punch'));
  await page.tap('#stunt-slow');
  await page.waitForFunction(() => window.__omt.saved.slow);
  await tap('units.reel');
  await tap('prints[2]');
  await resume();
  assert.deepEqual(await omt('[o.saved.suspect,o.saved.choice,o.saved.slow]'), ['reel', 2, true]);
  await shot('107-stunt-curtain');
  await page.tap('#punch');
  await phase('shot');
  await resume();
  await phase('shot');
  assert.equal(await omt('o.stats.shots'), 1);
  await page.waitForFunction(() => window.__omt.age >= 4.03);
  const miss = await omt('o.measures');
  assert(miss.cap[0] === false && miss.cover < .1 && miss.reel > 2 && miss.soles[1][1] < 2.513);
  await shot('108-stunt-reveal');
  await page.waitForFunction(() => window.__omt.age >= 7.43);
  assert(await omt('o.measures.cap.every(Boolean) && o.measures.soles[1][1] > 5.8'));
  await next();
  await phase('blind');
  assert.equal(await omt('o.saved.choice'), -1);
  await tap('units.reel');
  await tap('prints[0]');
  await page.tap('#punch');
  await next();
  await phase('wrap');
  const log = await omt('o.log');
  assert.deepEqual(log.filter(e => e.data.prediction).map(e => [e.data.fault, e.data.choice, e.data.result]),
    [['frame', 'shoe', 'fault'], ['reel', 'shoe', 'right']]);
  assert.deepEqual(await omt('[o.stats.done,o.stats.shots,o.stats.first,o.stats.misses]'), [6, 2, 0, 3]);
  await page.click('#btn-lang');
  await page.click('#notebook summary');
  await shot('109-stunt-log-zh');
  await page.click('#press');
  for (const [n, part] of ['reel', 'air', 'pump'].entries()) {
    await page.waitForSelector('.opts button');
    const answer = await omt('o.quizAnswer');
    if (n === 0) {
      await page.tap('.opts button[data-i="' + ((answer + 1) % 4) + '"]');
      await page.waitForSelector('[data-state="retry"] .observation');
      assert.equal(await omt('o.interview.photos'), 0);
    }
    await page.tap('.opts button[data-i="' + answer + '"]');
    await page.waitForSelector('[data-state="photo"]');
    assert.deepEqual(await omt('[o.interview.part,o.interview.photos]'), [part, n + 1]);
    if (n === 2) await shot('110-stunt-arm-zh');
    await page.tap('#interview #go');
  }
  await phase('wrap');
  await resume();
  await phase('wrap');
  await page.waitForFunction(() => [...document.querySelectorAll('.newspaper img')].filter(x => x.naturalWidth === 448).length === 3);
  await shot('111-stunt-paper-zh');
  assert.equal(await omt('o.stats.right'), 2);
  assert.deepEqual(await earlier(), prior);
  await page.click('#again');
  await phase('live');
  assert(await omt('o.saved.roll === 2 && !o.stats.done && !o.log.length'));
  console.log('Stunt ok, two plugs, three runs, a sealed prediction, a fresh fault, three interviews and replay');
}
