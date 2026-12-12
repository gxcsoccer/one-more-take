// Work the real trolley, dial, lamp, screen, samples and clapper.
// The measurements below are from the set, including the two eye crops.
import assert from 'node:assert/strict';

export async function wardrobe({ page, root, shot, phase, omt, drag }) {
  const ready = () => page.waitForFunction(() => window.__omt?.id === 'wardrobe' && window.__omt.ready);
  const resume = async () => { await page.reload(); await ready(); await page.click('#go'); };
  const earlier = () => page.evaluate(() => ['monster', 'blackout'].map(id => localStorage.getItem('omt.scene.' + id + '.v1')));
  const touch = async key => {
    const { x, y } = await omt('o.grips.' + key);
    await page.touchscreen.tap(x, y);
  };
  const aim = async i => {
    await page.waitForFunction(n => {
      const o = window.__omt;
      return o.stats.done === n && o.readyForTake && o.pose.aligned;
    }, i);
    const { move, goal } = await omt('o.goal');
    const [{ x, y }, rig, span, [lo, hi], measured] =
      await omt('[o.grips[o.goal.move], o.rig, o.travel, o.clamps[o.goal.move], o.measurements]');
    assert(measured.wheels.every(h => Math.abs(h - .34) < .001));
    assert.equal(measured.casters, 1);
    if (i === 1) {
      assert.equal(await omt('o.measured.reason'), 'turn');
      await touch('dial');
      await page.waitForFunction(() => window.__omt.readyForTake && window.__omt.rig.turn === Math.PI);
    }
    await shot(['71-wardrobe-bear', '72-wardrobe-bull', '73-wardrobe-lamp', '75-wardrobe-screen'][i]);
    const from = move === 'screen' ? { x: x - page.viewportSize().width * .12, y: y - 65 } : { x, y };
    await drag(from, { x: from.x + (goal - rig[move]) * span / (hi - lo), y: from.y }, 5);
    await phase('cheer');
    const obs = await omt('o.measured');
    assert.equal(obs.part, move);
    assert(obs.hit && obs.width > obs.was);
    assert.equal(obs.firstMove, Math.sign(goal - rig[move]));
    if (i < 2) return;
    const after = await omt('o.measurements');
    assert.deepEqual(after.pivot, measured.pivot);
    assert.deepEqual(after[move === 'lamp' ? 'target' : 'point'], measured[move === 'lamp' ? 'target' : 'point']);
    if (move === 'lamp') assert(obs.fromLamp > obs.toProp && obs.fromScreen === obs.toScreen);
    else assert(obs.fromScreen < obs.toScreen && obs.fromLamp === obs.toProp);
    await page.waitForSelector('#proceed');
    await shot(i === 2 ? '74-wardrobe-whiskers' : '76-wardrobe-horns');
    await touch('slate');
  };

  await page.goto(root);
  const saved = await earlier();
  await page.waitForSelector('.slate-card.wardrobe');
  if (await page.getAttribute('html', 'lang') !== 'en') await page.click('#btn-lang');
  await page.click('.slate-card.wardrobe');
  await ready();
  assert.equal((await omt('o.art.loaded')).filter(k => k.startsWith('model:wardrobe-')).length, 13);
  assert.equal(await omt('o.saved'), null);
  await page.click('#go');
  await phase('live');
  await page.waitForFunction(() => window.__omt.pose.bend === 1);
  await touch('slate');
  await page.waitForSelector('#proceed');
  assert(await omt('o.miss && o.measurements.mark.y < o.measurements.pivot.y - 4.9'));
  assert.match(await page.innerText('#caption'), /forehead/);
  await shot('70-wardrobe-forehead');
  await resume();
  await page.waitForSelector('#proceed');
  assert(await omt('o.miss && o.stats.misses === 1 && o.log.length === 1'));
  await touch('photo');
  for (let i = 0; i < 4; i++) await aim(i);

  await phase('blind');
  await shot('77-wardrobe-rehearsal');
  await page.waitForFunction(() => !window.__omt.trial);
  assert.equal(await omt('o.measurements.lampPower'), 0);
  const mask = async m => {
    const button = page.locator('.mask-pick[data-material="' + m + '"]');
    await button.waitFor({ state: 'visible' });
    const r = await button.boundingBox();
    assert(r.width >= 40 && r.height >= 40);
    await page.touchscreen.tap(r.x + r.width / 2, r.y + .4 * r.height);
  };
  const answer = { bright: 'clear', dim: 'gauze', hidden: 'card' };
  const first = await omt('o.wanted');
  assert(new Set(first).size >= 2);
  assert(await page.isDisabled('#shout'));
  const wrong = ['clear', 'gauze', 'card'];
  if (first.every((k, i) => answer[k] === wrong[i])) wrong.reverse();
  await mask(wrong[0]);
  await resume();
  await phase('blind');
  assert.deepEqual(await omt('o.picks'), [wrong[0], null, null]);
  await mask(wrong[1]);
  assert(await page.isDisabled('#shout'));
  await mask(wrong[2]);
  assert.equal(await omt('o.measurements.lampPower'), 0);
  await page.waitForSelector('#shout:enabled');
  await touch('slate');
  await phase('shot');
  await resume();
  await phase('shot');
  const levels = {};
  for (const m of wrong) {
    const pass = { clear: 1, gauze: .5, card: 0 }[m];
    const reading = await page.waitForFunction(pass => {
      const o = window.__omt, { lampPower, transmission, eyes, casters } = o.measurements;
      if (document.querySelector('#wardrobe-panel').hidden || !lampPower || transmission !== pass) return false;
      // The scene draws in its animation frame. Read it in the same
      // frame before the browser discards the WebGL drawing buffer.
      const canvas = document.querySelector('#stage canvas');
      const c = document.createElement('canvas');
      c.width = c.height = 16;
      const ctx = c.getContext('2d'), d = canvas.width / innerWidth, r = innerHeight * d * .01;
      const light = eyes.map(({ x, y }) => {
        ctx.drawImage(canvas, x * d - r, y * d - r, 2 * r, 2 * r, 0, 0, 16, 16);
        const pixels = ctx.getImageData(0, 0, 16, 16).data;
        let l = 0;
        for (let i = 0; i < pixels.length; i += 4) l += .213 * pixels[i] + .715 * pixels[i + 1] + .072 * pixels[i + 2];
        return Math.round(l / 256);
      });
      return { light, casters };
    }, pass);
    const { light, casters } = await reading.jsonValue();
    assert.equal(casters, m === 'clear' ? 0 : 1);
    levels[m] = light;
  }
  console.log('Eye brightness', levels);
  for (const i of [0, 1]) {
    assert(levels.clear[i] > levels.gauze[i] + 12 && levels.gauze[i] > levels.card[i] + 30 && levels.card[i] < 12);
  }
  await page.waitForSelector('#proceed');
  assert.equal(await omt('o.prints'), 3);
  assert.equal(await omt('o.log.filter(e => e.shot === "wardrobe-mask").length'), 3);
  await shot('78-wardrobe-miss');
  await touch('slate');
  await phase('blind');
  const second = await omt('o.wanted');
  assert.notDeepEqual(second, first);
  assert(new Set(second).size >= 2 && new Set([...first, ...second]).size === 3);
  await page.click('.shoot-pause');
  await page.click('#btn-lang');
  await page.click('.shoot-resume');
  for (const wanted of second) await mask(answer[wanted]);
  await page.click('.film-frame[data-frame="0"]');
  await mask(answer[second[0]]);
  assert.deepEqual(await omt('o.picks'), second.map(k => answer[k]));
  await page.waitForSelector('#shout:enabled');
  await touch('slate');
  await page.waitForSelector('#proceed');
  await shot('79-wardrobe-developed-zh');
  await touch('slate');
  await phase('wrap');
  const log = await omt('o.log');
  assert.equal(log.filter(e => e.kind === 'got-shot').length, 4);
  const predictions = log.filter(e => e.shot === 'wardrobe-mask');
  assert.equal(predictions.length, 6);
  for (const { data } of predictions) assert.equal(data.correct, data.requested === data.observed);
  assert(await omt('o.stats.misses === 1 && o.stats.first === 0 && o.stats.shots === 2 && o.stats.done === 5'));
  await page.click('#notebook summary');
  await shot('80-wardrobe-notebook-zh');
  await page.click('#press');
  for (let i = 0; i < 3; i++) {
    await page.waitForSelector('.opts button');
    const choose = n => page.click('.opts button[data-i="' + n + '"]');
    if (i === 1) {
      await choose(((await omt('o.quizAnswer')) + 1) % 4);
      await page.waitForSelector('[data-state="retry"] .observation');
      await shot('81-wardrobe-reporter-zh');
    }
    await choose(await omt('o.quizAnswer'));
    await page.waitForSelector('[data-state="photo"]');
    assert.equal(await omt('o.interview.photos'), i + 1);
    await page.click('#interview #go');
  }
  await phase('wrap');
  await page.waitForFunction(() => [...document.querySelectorAll('.newspaper img')].filter(x => x.naturalWidth === 448).length === 3);
  await shot('82-wardrobe-paper-zh');
  assert.equal(await omt('o.stats.right'), 2);
  assert.deepEqual(await earlier(), saved);
  await page.click('#again');
  await phase('live');
  assert(await omt('!o.stats.done && !o.stats.misses && !o.stats.shots && !o.log.length'));
  console.log('Wardrobe ok: real miss, both poses, lamp and screen, live eye crops, changed order, resume, reporters, replay');
}
