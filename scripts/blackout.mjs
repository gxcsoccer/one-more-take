// Play with real taps and a drag. Lift the partition only while paused for the shadow check.
import assert from 'node:assert/strict';

export async function blackout({ page, root, shot, phase, omt, drag }) {
  const tap = async key => {
    const p = await omt('o.' + key);
    await page.touchscreen.tap(p.x, p.y);
  };
  const found = n => page.waitForFunction(n => {
    const o = window.__omt;
    return o.stats.found === n && o.phase !== 'cheer';
  }, n);
  const ready = () => page.waitForFunction(() => window.__omt?.id === 'blackout' && window.__omt.art.ready);
  const resume = async () => { await page.reload(); await ready(); await page.click('#go'); };
  const monster = () => page.evaluate(() => localStorage.getItem('omt.scene.monster.v1'));
  await page.goto(root);
  const saved = await monster();
  await page.waitForSelector('.slate-card.blackout');
  if (await page.getAttribute('html', 'lang') !== 'en') await page.click('#btn-lang');
  await page.click('.slate-card.blackout');
  await ready();
  const art = await omt('o.art.loaded');
  for (const name of ['blackout-stage', 'exit-sign', 'paper-star', 'lamp-switch', 'viewfinder-corner', 'lamp', 'cat'])
    assert(art.includes('model:' + name), 'Blackout: missing ' + name);
  assert(!await omt('o.saved'), 'A retired level was resumed');
  await page.click('#go');
  await phase('live');
  assert(await omt('o.doorDuck && o.rig.on'), 'The duck should already be standing under the EXIT sign');
  await tap('face');
  await page.waitForFunction(() => window.__omt.stats.woke === 1);
  await shot('60-blackout-awake');
  await page.waitForFunction(() => !window.__omt.resetting);
  assert(!await omt('o.rig.on || o.stats.found'));
  await tap('switch');
  const [handle, aim, duck] = await omt('[o.handle, o.aim, o.duck]');
  await drag(handle, { x: handle.x + duck.x - aim.x, y: handle.y + duck.y - aim.y }, 5);
  await found(1);
  await shot('61-blackout-swing');
  await tap('duck');
  await found(2);
  await page.click('.shoot-pause');
  const charge = await omt('o.charge');
  await page.click('#btn-lang');
  assert.equal(await omt('o.charge'), charge);
  await page.click('.shoot-resume');
  const wall = await omt('o.aimAt(25, 8.74)');
  await page.touchscreen.tap(wall.x, wall.y);
  assert(await omt('o.rig.on && o.doorDuck && o.measured.byExit && o.measured.blocked && o.measured.end.x < o.measured.duck.x'),
    'The green sign lights the duck while the red beam stops on the partition');
  await shot('62-blackout-exit-zh');
  // Stop the clock and lift only the opaque partition, leaving the aim,
  // EXIT light and ray calculation untouched. The shadow on the duck
  // must disappear and come back in the same place.
  const low = await omt('o.aimAt(21, 4.2)');
  await page.touchscreen.tap(low.x, low.y);
  await page.click('.shoot-pause');
  const shadow = await page.evaluate(async () => {
    const { partition, duck } = window.__omt;
    const stage = document.querySelector('#stage canvas');
    const d = stage.width / innerWidth, r = Math.round(stage.height * .07);
    const x = Math.round(duck.x * d) - r, y = Math.round(duck.y * d) - r;
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.canvas.width = ctx.canvas.height = 2 * r;
    const sample = async () => {
      await new Promise(requestAnimationFrame);
      ctx.drawImage(stage, -x, -y);
      return ctx.getImageData(0, 0, 2 * r, 2 * r).data;
    };
    const before = await sample();
    let lit;
    try {
      partition.visible = false;
      lit = await sample();
    } finally { partition.visible = true; }
    const after = await sample();
    let count = 0;
    // The red lamp reaches the green-lit alcove only in the middle frame.
    for (let i = 0; i < lit.length; i += 4) {
      if (lit[i] > before[i] + 6 && lit[i] > after[i] + 6) count++;
    }
    return count;
  });
  console.log('Partition shadow pixels', shadow);
  assert(shadow > 20, `Only ${shadow} pixels darkened behind the partition`);
  await page.click('.shoot-resume');
  // The first resumed frame puts the switch back over the canvas.
  await page.waitForSelector('#power');
  await tap('switch');
  await page.waitForFunction(() => !window.__omt.rig.on && window.__omt.measured.byExit);
  const remaining = await omt('o.charge');
  assert(remaining > 0, 'The switch should turn the lamp off before the battery runs out');
  await tap('duck');
  await found(3);
  assert(await omt('o.charge') >= remaining, 'Green light consumed battery');
  await tap('switch');
  await tap('duck');
  assert(await omt('!o.measured.clean && o.measured.end.x < o.measured.duck.x'), 'The direct ray crossed the flag');
  await tap('mirror');
  assert(await omt('o.measured.bounce && !o.measured.clean && o.measured.catLit'));
  await page.click('#rotate');
  await page.waitForFunction(() => window.__omt.progress > 0 || window.__omt.phase === 'cheer');
  await shot('63-blackout-mirror-zh');
  await found(4);
  await phase('blind');

  const emitting = ['jar', 'exit', 'candle', 'bulb'];
  const mark = async (i, lit) => {
    const selector = '.prop-box[data-item="' + i + '"]';
    const { x, y, width, height } = await page.locator(selector).boundingBox();
    assert(width >= 40 && height >= 40);
    await page.touchscreen.tap(x + width / 2, y + height * .32);
    await page.waitForSelector(selector + '[data-tag="lantern"]');
    if (!lit) {
      await page.touchscreen.tap(x + width / 2, y + height * .81);
      await page.waitForSelector(selector + '[data-tag="cover"]');
    }
  };
  const trays = [];
  for (let n = 0; n < 3; n++) {
    await page.waitForSelector('#cut');
    const items = await omt('o.lineup');
    assert.equal(new Set(items).size, 5);
    assert.equal(await page.locator('.prop-box[data-tag="empty"]').count(), 5);
    assert(!await omt('o.lastDuck.visible'), 'The last duck is still hiding');
    if (n) assert(items.some(k => !trays.at(-1).includes(k)), 'A missed tray was repeated');
    if (n === 2) {
      assert(items.every(k => trays.flat().includes(k)));
      assert.equal(await page.locator('.prop-box:not([data-clue=""])').count(), 5);
      await shot('66-blackout-help');
    }
    trays.push(items);
    assert(await page.isDisabled('#cut'));
    for (const [i, item] of items.entries()) {
      await mark(i, emitting.includes(item) !== (n < 2 && i === 1));
      if (!n && i === 2) {
        const partial = await omt('o.picks');
        await resume();
        await phase('blind');
        assert.deepEqual(await omt('o.picks'), partial);
        assert(await page.isDisabled('#cut'));
        await page.click('.shoot-pause');
        await page.click('#btn-lang');
        await page.click('.shoot-resume');
        assert.deepEqual(await omt('o.lineup'), items);
        await shot('64-blackout-predictions');
      }
    }
    if (n === 2) {
      await page.tap('.prop-box[data-item="0"]');
      await page.waitForSelector('#cut:disabled');
      await page.tap('.prop-box[data-item="0"]');
    }
    await page.click('#cut');
    await phase('shot');
    if (!n) { await resume(); await phase('shot'); }
    await page.waitForSelector('#bring');
    assert.equal(await page.locator('.prop-box:disabled').count(), 5);
    assert.equal(await page.locator('.prop-box[data-result="match"]').count(), n === 2 ? 5 : 4);
    assert.equal(await omt('o.stats.found'), 4);
    const last = await omt('o.lastDuck');
    assert.equal(last.visible, n === 2);
    if (last.visible) assert(emitting.includes(items[last.item]) && last.z > 0 && last.x < 0,
      'The fifth duck should walk out in the light from a real source');
    assert.equal(await omt('o.stats.shots'), n + 1);
    if (!n) await shot('65-blackout-compare');
    if (n === 2) await shot('67-blackout-reveal');
    await page.click('#bring');
    if (n < 2) await phase('blind');
  }
  await phase('wrap');
  assert.equal(await omt('o.stats.found'), 5);
  assert.equal(await omt('o.stats.first'), 0);
  const log = await omt('o.log');
  assert.equal(log.filter(e => e.kind === 'got-shot').length, 5);
  const records = log.filter(e => e.shot === 'blackout-prediction');
  assert.equal(records.length, 15);
  assert.equal(records.filter(e => e.data.reason).length, 2);
  for (const { data } of records) {
    assert.equal(data.observed, emitting.includes(data.item));
    assert.equal(data.correct, data.observed === data.prediction);
    assert.equal(data.assisted, data.tray === 3);
  }

  await page.click('#press');
  for (let n = 0; n < 3; n++) {
    await page.waitForSelector('.opts button');
    const choose = i => page.click('.opts button[data-i="' + i + '"]');
    if (!n) {
      await choose(((await omt('o.quizAnswer')) + 1) % 4);
      await page.waitForSelector('[data-state="retry"] .observation');
      const q = await omt('o.interview.id');
      await resume();
      await phase('wrap');
      await page.click('#press');
      await page.waitForSelector('[data-state="retry"] .observation');
      assert.equal(await omt('o.interview.id'), q);
    }
    await choose(await omt('o.quizAnswer'));
    await page.waitForSelector('[data-state="photo"]');
    assert.equal(await omt('o.interview.photos'), n + 1);
    if (n === 2) { await page.waitForTimeout(460); await shot('68-blackout-evidence'); }
    await page.click('#go');
  }
  await phase('wrap');
  await page.waitForFunction(() => [...document.querySelectorAll('.newspaper img')].filter(x => x.naturalWidth === 448).length === 3);
  await shot('69-blackout-paper');
  assert.equal(await omt('o.stats.right'), 2);
  assert.equal(await monster(), saved);
  await page.click('#again');
  await phase('live');
  assert.equal(await omt('o.stats.found'), 0);
  assert((await omt('o.lineup')).some(k => !trays.at(-1).includes(k)));
  console.log('Blackout ok: five rescues, two missed predictions, guided third, reloads, reporters, newspaper, replay');
}
