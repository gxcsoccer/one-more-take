// Work the actual handles, probe, dial and clapper. Check the positions
// of the model pins as well as the readings entered in the notebook.
import { gameWait } from './game-time.mjs';
import assert from 'node:assert/strict';

export async function bath({ page, root, shot, phase, omt, drag }) {
  const game = gameWait(page);
  const earlier = () => page.evaluate(() => ['monster', 'blackout', 'wardrobe']
    .map(k => localStorage.getItem('omt.scene.' + k + '.v1')));
  const ready = () => page.waitForFunction(() => window.__omt?.id === 'bath' && window.__omt.ready);
  const reload = async () => { await page.reload(); await ready(); await page.click('#go'); };
  const press = async id => {
    const b = page.locator('#' + id);
    await b.waitFor({ state: 'visible' });
    const r = await b.boundingBox();
    assert(r.width >= 40 && r.height >= 40, id + ' is too small');
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
  };
  const lift = async (key, n, pause = false) => {
    const [a, step, slack] = await omt('[o.grips.' + key + ',o.band,o.slack]');
    const y = a.y - slack - step * (n + .5);
    assert(y > 0 && a.x > 20 && a.y > 20);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(a.x, y, { steps: 3 });
    if (pause) {
      await game(() => {
        const o = window.__omt;
        return o.motion && o.measures.valves.some(v => v.vessel === 'kettle' && !v.upright)
          && o.measures.celsius > 34.1;
      });
      await shot('83-bath-pour');
      await game(() => {
        const o = window.__omt;
        return o.measures.parts > 14.99 && o.measures.valves.every(v => v.upright);
      });
      assert(await omt('o.measures.cap > .5 && !o.motion.released'));
      await shot('84-bath-too-hot');
    }
    await page.mouse.up();
    await game(() => window.__omt.readyForTake);
    const [p, w, m] = await omt('[o.saved.pours.at(-1),o.water,o.measures]');
    assert.equal(p.vessel, key);
    assert.equal(p.starts.length, n);
    assert(Math.abs(m.parts - w.parts) < .001 && Math.abs(m.celsius - w.celsius) < .001);
  };
  const clap = async () => {
    await press('tap-board');
    await game(() => window.__omt.developed);
  };
  const next = async () => {
    await press('carry-on');
    await game(() => window.__omt.phase !== 'shot');
  };
  const dip = async i => {
    const grips = await omt('o.grips');
    await drag(grips.probe, grips.targets[i], 4);
    await game(n => window.__omt.probe.dip === n && window.__omt.probe.seconds >= 2.43, i);
  };

  await page.goto(root);
  const prior = await earlier();
  await page.waitForSelector('.slate-card.bath');
  if (await page.getAttribute('html', 'lang') !== 'en') await page.click('#btn-lang');
  await page.click('.slate-card.bath');
  await ready();
  assert.equal((await omt('o.art.loaded')).filter(n => n.startsWith('model:bath-')).length, 17);
  assert.equal(await omt('o.saved'), null);
  await page.click('#go');
  await phase('live');
  await lift('kettle', 3, true);
  await clap();
  assert.deepEqual(await omt('[o.saved.lamps,o.saved.result]'), [2, 'hot']);
  await shot('85-bath-cap');
  await next();
  await lift('kettle', 2);
  await clap();
  await next();
  assert.deepEqual(await omt('o.saved.tags'), {});
  // Measure the pail first. Leaving its tag in place must not take the
  // thermometer away from the child or hide the handle behind the clip.
  const rack = await omt('o.grips.probe');
  await dip(1);
  assert.equal(await omt('Math.round(o.measures.column)'), 50);
  await press('sign');
  assert.equal(await omt('o.saved.tags.bucket.read'), 30);
  assert.deepEqual(await omt('o.grips.probe'), rack);
  await dip(0);
  assert.equal(await omt('Math.round(o.measures.column)'), 24);
  const wheel = await page.locator('#wheel').boundingBox();
  const x = wheel.x + wheel.width / 2, y = wheel.y + wheel.height / 2, r = .42 * wheel.width;
  await drag({ x, y: y - r }, { x: x - .9 * r, y: y - .4 * r }, 6);
  const turn = await omt('o.probe.dial');
  assert(Math.abs(turn - 24) <= 1);
  if (turn !== 24) await press(turn > 24 ? 'down' : 'up');
  await shot('86-bath-probe');
  await press('sign');
  assert.equal(await omt('o.saved.tags.kettle.read'), 24);
  await lift('kettle', 3);
  await clap();
  await next();

  for (const [i, n] of [[0, 2], [1, 5], [2, 4]]) {
    assert.equal(await omt('o.mode'), 'station');
    if (i === 2) await shot('87-bath-hearth');
    await dip(i);
    await press('sign');
    assert.equal(await omt('o.saved.tags.pitcher.read'), 50);
    await lift('pitcher', n);
    await clap();
    assert.equal(await omt('o.saved.result'), 'right');
    await next();
  }
  for (const [key, amount, temp] of [['cup', 1, 36], ['pitcher', 6, 40]]) {
    assert.equal(await omt('o.mode'), 'trial');
    await lift(key, amount);
    await clap();
    assert.equal(await omt('Math.round(o.measures.celsius)'), temp);
    await next();
  }
  await phase('blind');
  await shot('88-bath-towel');
  await lift('cup', 1);
  await reload();
  await phase('blind');
  assert(await omt('o.readyForTake && o.measures.towel && o.saved.pours.length === 1'));
  const { pitcher } = await omt('o.grips');
  await drag(pitcher, { ...pitcher, y: pitcher.y - 108 }, 3);
  assert.equal(await omt('o.saved.pours[0].vessel'), 'cup');
  await clap();
  assert(await omt('o.saved.result === "cold" && !o.measures.towel && o.saved.lamps === 1'));
  await shot('89-bath-shiver');
  await reload();
  await game(() => window.__omt.developed);
  assert.equal(await omt('o.stats.shots'), 1);
  await next();
  await page.click('.shoot-pause');
  await page.click('#btn-lang');
  await page.click('.shoot-resume');
  assert.deepEqual(await omt('o.goal'), { from: 36, goal: 38 });
  await lift('pitcher', 2);
  await shot('90-bath-locked-zh');
  await clap();
  assert.equal(await omt('Math.round(o.measures.celsius)'), 38);
  await shot('91-bath-reveal-zh');
  await next();
  await phase('wrap');
  const log = await omt('o.log');
  assert.deepEqual(log.filter(e => e.data.prediction).map(e => [e.data.amount, e.data.after, e.data.reason]),
    [[1, 36, 'cold'], [2, 38, 'right']]);
  const row = log.find(e => e.shot === 'bath-pour' && e.data.manual).data;
  assert.deepEqual([row.before, row.read, row.after, row.flow], [40, 24, 37, 'out']);
  assert.equal(JSON.parse(row.trace).at(-1)[1], 36.8);
  assert.deepEqual(log.filter(e => e.shot === 'bath-probe').map(e => e.data.station), ['', '', 'sun', 'plate', 'fire']);
  await page.click('#notebook summary');
  await shot('92-bath-notebook-zh');
  await page.click('#press');
  for (let n = 0; n < 3; n++) {
    await page.waitForSelector('.opts button');
    const choose = i => page.click('.opts button[data-i="' + i + '"]');
    const answer = await omt('o.quizAnswer');
    if (!n) {
      await choose((answer + 1) % 4);
      await game(() => window.__omt.interview.pair.every(p => p.spout));
      assert.equal(await omt('o.interview.state'), 'acting');
      assert.equal(await page.locator('#interview .opts button:enabled').count(), 0);
      assert.equal(await page.locator('#interview .opts button:not(.selected) i').first().textContent(), '…');
      await shot('93-bath-pair-zh');
      await page.waitForSelector('[data-state="retry"] .observation');
      assert(await page.locator('#interview button.wrong').isDisabled());
      assert.deepEqual((await omt('o.interview.pair')).map(p => p.temperature), [36, 40]);
    }
    await choose(answer);
    await page.waitForSelector('[data-state="photo"]');
    const result = await omt('o.interview');
    assert.equal(result.photos, n + 1);
    if (!n) assert.deepEqual(result.pair.map(p => p.hat), [false, true]);
    if (n === 2) {
      assert.equal(result.reading, 50);
      await shot('94-bath-graph-zh');
    }
    await page.click('#interview #go');
  }
  await phase('wrap');
  await page.waitForFunction(() => [...document.querySelectorAll('.newspaper img')].filter(x => x.naturalWidth === 448).length === 3);
  await shot('95-bath-paper-zh');
  assert.equal(await omt('o.stats.right'), 2);
  assert.deepEqual(await earlier(), prior);
  await page.click('#again');
  await phase('live');
  assert(await omt('o.saved.lamps === 3 && !o.stats.done && !o.log.length'));
  console.log('Bath ok: two reactions, a hand reading, three supplies, two rehearsals, sealed pour, retake, reporters and replay');
}
