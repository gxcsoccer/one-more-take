import { gameWait } from './game-time.mjs';
import assert from 'node:assert/strict';

// Play the physical samples, flags, latch, lever and board. Only the
// visible set is inspected during the sealed take.
export async function ice({ page, root, shot, phase, omt, drag }) {
  const game = gameWait(page);
  const earlier = () => page.evaluate(() => ['monster', 'blackout', 'wardrobe', 'bath', 'stunt']
    .map(k => localStorage.getItem('omt.scene.' + k + '.v1')));
  const wait = expr => game(`(() => { const o = window.__omt; return o && (${expr}); })()`);
  const touch = p => page.touchscreen.tap(p.x, p.y);
  const ready = () => page.waitForFunction(() => window.__omt?.id === 'ice' && window.__omt.ready);
  const resume = async () => {
    const before = await omt('o.log.length');
    await page.reload();
    await ready();
    await page.click('#go');
    assert.equal(await omt('o.log.length'), before);
  };
  const next = async result => {
    await wait('o.finished');
    assert.equal(await omt('o.saved.result'), result);
    await page.tap('#ice-next');
    await wait("o.phase !== 'shot'");
  };
  const press = async (material, index) => {
    const samples = await omt('o.grips.samples');
    await touch(samples.find(c => c.index === index && c.material === material));
  };
  const lever = async side => {
    const p = await omt('o.grips.lever');
    await drag(p, { x: p.x + side * 66, y: p.y }, 4);
  };
  await page.goto(root);
  const prior = await earlier();
  await page.waitForSelector('.slate-card.ice');
  if (await page.getAttribute('html', 'lang') !== 'en') await page.click('#btn-lang');
  await page.click('.slate-card.ice');
  await ready();
  assert.equal(await omt("o.art.loaded.filter(k=>k.startsWith('model:ice-')).length"), 22);
  assert.equal(await omt('o.saved'), null);
  await page.click('#go');
  await phase('live');
  await wait('o.age >= .35');
  assert.equal(await omt('o.elapsed'), 0);
  assert.deepEqual(await omt('[o.measures.plate, o.measures.tray]'), ['steel', 16]);
  await shot('120-ice-first');
  const { samples, seat } = await omt('o.grips');
  await drag({ x: samples[1].x + 19, y: samples[1].y + 19 }, seat, 4);
  await wait("o.measures.plate === 'wood' && o.measures.contact === 38");
  assert(Math.abs((await omt('o.measures.sole[1]')) - 2.006) < .001);
  await next('right');

  for (const material of ['steel', 'air']) {
    await touch(await omt(`o.grips.bench.cubes.find(c => c.material === '${material}')`));
  }
  await page.tap('#ice-clap');
  await wait("o.phase === 'shot' && o.age > 2.2");
  await shot('121-ice-race');
  await next('right');
  for (const hot of [0, 1]) {
    assert.deepEqual(await omt('o.saved.arrows'), [null, null]);
    for (const i of [0, 1]) {
      const b = await omt(`o.grips.bench.arrows.find(c => c.index === ${i} && c.arrow === '${i === hot ? 'down' : 'up'}')`);
      await touch({ x: b.x - 19, y: b.y + 19 });
    }
    const latch = await omt('o.grips.bench.latch');
    await drag(latch, { x: latch.x, y: latch.y - 122 }, 4);
    await wait("o.phase === 'shot' && o.age >= 1.36");
    if (hot) await shot('122-ice-relay');
    await next('right');
  }
  await touch(await omt('o.grips.lever'));
  await wait('o.measures.contact === 4');
  const before = await omt('o.measures');
  await wait('o.measures.stamped && o.measures.tray <= 10');
  const after = await omt('o.measures');
  assert(after.plate === 'steel' && !after.drip && after.tray < before.tray && after.puddle > before.puddle);
  await shot('123-ice-stamp');
  await wait('o.measures.open === 1');
  await press('wood');
  await next('right');

  await phase('blind');
  assert.deepEqual(await omt('[o.pose.stations,o.measures.tray,o.measures.covered,o.measures.plate]'), [[38, 4], 20, true, null]);
  const controls = await omt('[...o.grips.samples,o.grips.lever,o.grips.board]');
  for (const p of controls) for (const q of controls) if (p !== q) assert(Math.hypot(p.x - q.x, p.y - q.y) > 60);
  await press('wood', 0);
  await lever(-1);
  assert(await page.isDisabled('#ice-clap'));
  await press('steel', 1);
  await press('steel', 0);
  await lever(1);
  await resume();
  await phase('blind');
  assert.deepEqual(await omt('[o.saved.liners,o.saved.stops,o.saved.result,o.stats.shots]'), [['steel', 'steel'], [false, true], '', 0]);
  await wait('o.age > .46');
  await shot('124-ice-closed');
  await page.tap('#ice-clap');
  await wait("o.measures.section === 'sealed' && o.age > .62");
  assert.deepEqual(await omt('[o.measures.tray,o.measures.plate,o.measures.drip,o.measures.lamps,o.measures.tilt]'), [null, null, false, 0, null]);
  await wait('o.measures.bill');
  await shot('125-ice-bill');
  await wait("o.measures.section === 'replay' && o.measures.contact === 38");
  assert.equal(await omt('o.measures.plate'), 'steel');
  await shot('126-ice-replay');
  await next('slip');
  assert.deepEqual(await omt('[o.pose.stations,o.saved.liners,o.saved.stops]'), [[4, 38], [null, null], [false, false]]);
  await press('steel', 0);
  await press('wood', 1);
  await lever(-1);
  await page.tap('#ice-clap');
  await wait('o.finished');
  assert(await omt('o.measures.crown && o.measures.tray === 8 && o.measures.stamped'));
  await shot('127-ice-gate');
  await next('right');
  await phase('wrap');
  assert.deepEqual(await omt('o.log.filter(e=>e.data.prediction).map(e=>[e.data.result,Math.round(e.data.tray)])'),
    [['slip', 8], ['right', 8]]);
  assert.deepEqual(await omt('[o.stats.done,o.stats.misses,o.stats.first,o.stats.shots]'), [6, 1, 0, 2]);
  await page.click('#btn-lang');
  await page.click('#notebook summary');
  await shot('128-ice-log-zh');
  await page.click('#press');
  for (const [n, kind] of ['trays', 'compare', 'ride'].entries()) {
    await page.waitForSelector('.opts button');
    const answer = await omt('o.quizAnswer');
    if (n === 1) {
      await page.tap('.opts button[data-i="' + ((answer + 1) % 4) + '"]');
      await page.waitForSelector('[data-state="retry"] .observation');
      assert.equal(await omt('o.interview.photos'), 1);
      await shot('129-ice-compare-zh');
    }
    await page.tap('.opts button[data-i="' + answer + '"]');
    await page.waitForSelector('[data-state="photo"]');
    assert.deepEqual(await omt('[o.interview.trial.kind,o.interview.photos]'), [kind, n + 1]);
    if (n === 2) {
      await page.waitForFunction(() => !document.querySelector('#interview').getAnimations({ subtree: true }).some(a => a.playState === 'running'));
      await shot('130-ice-press-zh');
    }
    await page.tap('#interview #go');
  }
  await phase('wrap');
  await resume();
  await phase('wrap');
  await page.waitForFunction(() => [...document.querySelectorAll('.newspaper img')].filter(i => i.naturalWidth === 448).length === 3);
  assert.equal(await omt('o.stats.right'), 2);
  await shot('131-ice-paper-zh');
  assert.deepEqual(await earlier(), prior);
  await page.click('#again');
  await phase('live');
  assert(await omt('o.saved.roll === 2 && !o.stats.done && !o.log.length'));
  console.log('Ice ok, one swap, five cubes, two relays, one stamp, a sealed trip, replay and three interviews');
}
