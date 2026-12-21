import { gameWait } from './game-time.mjs';
import assert from 'node:assert/strict';

// Play from the slate with one finger. Only read the public instruments
// while the blind is down. Compare both physical prints after the clap.
export async function mail({ page, root, shot, phase, omt }) {
  const game = gameWait(page);
  const earlier = () => page.evaluate(() => ['monster', 'blackout', 'wardrobe', 'bath', 'stunt', 'ice']
    .map(k => localStorage.getItem('omt.scene.' + k + '.v1')));
  const wait = expr => game(`(() => { const o = window.__omt; return o && (${expr}); })()`);
  const ready = () => page.waitForFunction(() => window.__omt?.id === 'mail' && window.__omt.ready);
  const tap = key => page.tap('#mail-' + key);
  const close = (a, b) => assert(Math.abs(a - b) < .001, `${a} should be ${b}`);
  async function resume() {
    const log = await omt('o.log');
    await page.reload();
    await ready();
    await page.tap('#go');
    assert.deepEqual(await omt('o.log'), log);
  }
  async function next(result, key = 'clap') {
    await wait('o.finished');
    assert.equal(await omt('o.saved.result'), result);
    await tap(key);
    await wait("o.phase !== 'shot'");
  }
  async function edge(id) {
    const key = page.locator('#mail-' + id);
    await key.waitFor({ state: 'visible' });
    const b = await key.boundingBox();
    assert(b && b.width >= 40 && b.height >= 40);
    await page.touchscreen.tap(b.x + b.width / 2 + 18, b.y + b.height / 2 - 18);
  }

  await page.goto(root);
  const prior = await earlier();
  assert(prior.every(Boolean));
  await page.waitForSelector('.slate-card.mail');
  if (await page.getAttribute('html', 'lang') !== 'en') await page.tap('#btn-lang');
  const card = await page.locator('.slate-card.mail').boundingBox();
  assert(card && card.y + card.height <= page.viewportSize().height);
  await page.tap('.slate-card.mail');
  await ready();
  assert.equal(await omt('o.saved'), null);
  await page.tap('#go');
  await wait('o.age > 1 && !o.canPress');
  const dive = await omt('o.measures');
  assert(dive.dry > 0 && dive.wo > dive.wi && dive.valve < .001 && dive.can < .001);
  await shot('140-mail-dive');
  await wait('o.canPress && o.age > 3.5');
  const dry = await omt('o.measures');
  close(dry.gap, 1.037205);
  close(dry.offset, 0);
  assert(dry.wo > dry.roof && dry.dry > 0);
  assert.equal(await omt('o.stats.time'), 0);
  await shot('141-mail-gap');
  await edge('in');
  await next('blank');
  assert(await omt('o.stats.free'));
  // Start sampling before the key press. Even a slow frame spans at
  // most .1 s. Measure the front meniscus while the close-up is still.
  const rise = game(() => {
    const o = window.__omt;
    if (!o.pose.release || o.pose.focus !== 1 || !o.measures.bubbles.length) return false;
    return o.measures.waterline.y;
  });
  const [start] = await Promise.all([rise, edge('out')]);
  const startY = await start.jsonValue();
  await wait("o.phase === 'shot' && o.pose.print === 'right'");
  const stamp = await omt('o.measures');
  assert(startY - stamp.waterline.y > 25);
  close(stamp.gap, 0);
  close(stamp.dry, .628);
  close(stamp.compression, .202795);
  await wait('o.finished');
  await shot('142-mail-stamp');
  await next('right');

  await page.waitForSelector('#mail-bell');
  assert.equal(await omt("o.art.loaded.filter(k => k.startsWith('model:mail-')).length"), 22);
  await tap('bell');
  await tap('up');
  await wait('o.measures?.water?.volume > 1');
  const { volume, remaining } = await omt('o.measures.water');
  close(volume + remaining, 500);
  await shot('143-mail-pour');
  await wait('o.finished');
  assert.deepEqual(await omt('[o.pose.ml,o.pose.k]'), [500, 4]);
  await next('seen');
  await wait('o.measures?.weight?.grams === 312.4');
  await shot('144-mail-can');
  await tap('same');
  await wait('o.measures?.weight?.attached');
  assert.equal(await omt('o.measures.weight.grams'), null);
  await wait('o.finished');
  assert.deepEqual(await omt('o.measures.weight'), { attached: false, extra: 0, grams: 313 });
  await shot('145-mail-scale');
  await next('seen', 'next');
  assert.deepEqual(await omt('o.log.slice(2).map(e => [e.shot, e.data.first, e.data.guess || ""])'),
    [['mail-first', 'bell', ''], ['mail-bell', 'bell', 'up'], ['mail-can', 'bell', 'same']]);

  await wait('o.canPress && o.age > .4');
  assert.deepEqual(await omt('[o.saved.elapsed,o.pose.puffs]'), [0, 3]);
  await tap('out'); await tap('out');
  await wait("o.pose.print === 'wet'");
  close(await omt('o.measures.dry'), -.612);
  await wait('o.pose.suck > .85 && o.pose.flip > .85');
  await shot('146-mail-fat');
  await next('wet');
  for (const [i, key] of ['out', 'in', 'out'].entries()) {
    await wait(`o.canPress && o.saved.index === ${i}`);
    await tap(key);
    if (i === 1) await tap(key);
    else await tap('clap');
    await wait("o.phase === 'shot' && o.pose.print === 'right'");
    close(await omt('o.measures.dry'), .628);
  }
  await wait('o.finished');
  assert.deepEqual(await omt('[o.pose.puffs,o.pose.k,o.pose.ml]'), [1, 4, 1000]);
  await next('right');

  await phase('blind');
  await wait('o.canPress');
  await tap('out'); await edge('seal-0'); await tap('in'); await tap('seal-1');
  await tap('undo'); await tap('seal-0');
  assert.deepEqual(await omt('[o.pose.puffs,o.pose.ml,o.pose.k,o.measures]'), [1, 0, 4, null]);
  await tap('in'); await tap('seal-0');
  await tap('in'); await tap('out'); await tap('seal-1');
  await resume();
  await wait("o.phase === 'blind' && o.pose.cover === 1");
  assert.deepEqual(await omt('[o.pose.puffs,o.pose.ml,o.pose.k,o.pose.print,o.measures]'), [0, 500, 4, '', null]);
  await wait('o.age > 1.23');
  await shot('147-mail-plans');
  await tap('clap');
  await wait("o.pose.reel === 0 && o.pose.print === 'right'");
  await wait('o.pose.reel === 1 && o.age > 7.3');
  await page.tap('.shoot-pause');
  assert(await omt('o.paused'));
  await page.tap('#btn-lang');
  await resume();
  await wait('o.finished');
  assert.deepEqual(await omt('[o.stats.shots,o.pose.print,o.log.at(-1).data.firstFault]'), [1, 'blank', 1]);
  assert.match(await page.textContent('#caption'), /B.*气/);
  await shot('148-mail-miss-zh');
  await next('flat');
  await wait('o.canPress');
  assert.equal(await omt('o.pose.puffs'), 2);
  await tap('out'); await tap('seal-0');
  await tap('in'); await tap('in'); await tap('seal-1');
  await page.waitForSelector('#mail-clap');
  await shot('149-mail-swap-zh');
  await tap('clap');
  for (const [i, mark] of [5, 3].entries()) {
    await wait(`o.pose.reel === ${i} && o.pose.print === 'right'`);
    close(await omt('o.measures.gap'), 0);
    assert.deepEqual(await omt('[o.pose.k,o.pose.puffs,o.pose.ml]'), [mark, i ? 0 : 2, 500]);
  }
  await next('right');
  await phase('wrap');
  assert.deepEqual(await omt('[o.stats.done,o.stats.misses,o.stats.first,o.stats.shots]'), [5, 3, 0, 2]);
  assert.deepEqual(await omt('o.log.filter(e => e.data.prediction).map(e => [e.data.cause,e.data.end,e.data.startB,e.data.afterB])'),
    [['flat', 3, 3, 312.4], ['right', 5, 5, 312.4]]);
  await page.tap('#notebook summary');
  await shot('150-mail-book-zh');
  await page.tap('#press');
  for (const [n, kind] of ['gap', 'mass', 'volume'].entries()) {
    await page.waitForSelector('.opts button');
    if (!n) {
      const wrong = (await omt('o.quizAnswer') + 1) % 4;
      await page.locator('.opts button').nth(wrong).tap();
      await page.waitForSelector('[data-state="retry"] .observation');
      await resume();
      await page.tap('#press');
      await page.waitForSelector('[data-state="retry"] .observation');
      const crossed = page.locator('#interview button.wrong');
      assert.equal(await crossed.locator('i').textContent(), '×');
      assert(await crossed.isDisabled());
      const p = await crossed.boundingBox();
      await page.touchscreen.tap(p.x + p.width / 2, p.y + p.height / 2);
      assert.equal(await omt('o.interview.state'), 'retry');
      assert.equal(await omt('o.interview.attempts'), 1);
    }
    await page.locator('.opts button').nth(await omt('o.quizAnswer')).tap();
    await page.waitForSelector('[data-state="photo"]');
    assert.deepEqual(await omt('[o.interview.trial.kind,o.interview.photos]'), [kind, n + 1]);
    if (n === 0) assert.equal(await omt('o.interview.print'), 'right');
    if (n === 1) assert.equal(await omt('o.interview.weight.grams'), 313);
    if (n === 2) {
      assert.equal(await omt('o.interview.water.volume'), 500);
      await shot('151-mail-press-zh');
    }
    await page.tap('#interview #go');
  }
  await phase('wrap');
  await resume();
  await phase('wrap');
  await page.waitForFunction(() => [...document.querySelectorAll('.newspaper img')].filter(i => i.naturalWidth === 448).length === 3);
  assert.deepEqual(await omt('[o.stats.right,o.stats.asked]'), [2, 3]);
  await shot('152-mail-paper-zh');
  assert.deepEqual(await earlier(), prior);
  await page.tap('#again');
  await phase('live');
  assert(await omt('o.saved.mirror && !o.stats.done && !o.log.length'));
  console.log('Mail ok, dry dive, two disputes, wet and dry prints, two sealed pairs, retake, reload and interviews');
}
