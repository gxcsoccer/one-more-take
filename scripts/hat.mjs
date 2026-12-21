// Three reels on the film set. Drive only the controls visible to a
// player. Slow renderers wait on the clamped film clock, never wall time.
import assert from 'node:assert/strict';
import { filmWait, gameWait } from './game-time.mjs';

export async function hat({ page, root, shot, phase, omt }) {
  const sampled = !!process.env.CI || process.env.OMT_HAT_CLOCK === '1';
  const wait = sampled ? filmWait(page) : gameWait(page);
  const frame = async (name) => {
    if (sampled) {
      console.log('Hat:', name, Math.round(await omt('o.seconds')), 'game seconds');
      if (!['hat-crown', 'hat-return', 'hat-plan', 'hat-paper'].includes(name)) return;
      await page.evaluate(() => new Promise(requestAnimationFrame));
    }
    await shot(name);
  };
  const mode = (m) => wait((v) => window.__omt.stage.mode === v, m);
  const leg = (m) => wait((v) => window.__omt.stage.leg === v, m);
  const after = async (delta) => wait((t) => window.__omt.seconds >= t, (await omt('o.seconds')) + delta);
  const ready = () =>
    page.waitForFunction(() => window.__omt?.id === 'hat' && window.__omt.ready, null, { timeout: 90000 });
  const tap = async (where) => {
    const p = await omt('o.grips.' + where);
    await page.touchscreen.tap(p.x, p.y);
  };
  async function apply(part, dir, until) {
    await tap(dir > 0 ? 'heat' : 'cold');
    const { x, y } = await omt(part === 'key' ? 'o.grips.reverse.key' : 'o.grips.parts[' + part + ']');
    await page.mouse.move(x, y);
    await page.mouse.down();
    try {
      await wait(until, undefined, 16);
    } finally {
      await page.mouse.up();
    }
  }
  const next = async () => {
    await wait(() => window.__omt.stage.arrow);
    await after(0.59);
    assert(await omt('o.pose.arrow && o.grips.slate'));
    await tap('clap');
  };
  const solve = async () => {
    await apply(3, -1, () => window.__omt.pose.s.ice === 1);
    await apply(4, -1, () => window.__omt.stage.unlocked);
    await apply(1, 1, () => window.__omt.pose.s.liquid > 68);
    await apply(2, 1, () => window.__omt.stage.mode === 'cross');
  };
  await page.goto(root);
  const previous = () =>
    page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('omt.scene.') && !k.startsWith('omt.scene.hat.'))
        .sort()
        .map((k) => [k, localStorage.getItem(k)])
    );
  const books = await previous();
  await page.locator('.slate-card[data-scene="hat"]').tap();
  await ready();
  await mode('toy');
  for (const name of ['gauge-ring', 'thermo', 'whiskers', 'lift', 'rostrum', 'clock', 'ice', 'water']) {
    assert((await omt('o.art.loaded')).includes('model:hat-' + name), name);
  }
  await apply(1, 1, () => window.__omt.stage.rang);
  await tap('parts[4]');
  await tap('parts[0]');
  await wait(() => window.__omt.stage.arrow);
  await after(0.74);
  await mode('toy');
  await next();
  await mode('clear');
  await mode('want');
  assert.equal(await omt('o.stage.rang||o.stage.unlocked'), false);
  await mode('live');
  assert.equal(await omt('o.stage.obstacle'), 'lake');
  await solve();
  await mode('bow');
  await next();
  await mode('ready');
  await after(0.69);
  assert.equal(await omt('o.stage.remaining'), 60);
  await frame('hat-slate');
  await mode('take');
  await after(0.63);
  assert.equal(await omt('o.pose.point'), 0);
  assert.equal(await omt('o.grips.slate'), false);
  await solve();
  await mode('bow');
  await wait(() => window.__omt.pose.sink > 0.98);
  await wait(() => window.__omt.pose.prize === 1 && window.__omt.pose.bow > 0.99);
  await wait(() => window.__omt.stage.arrow);
  assert((await omt('o.pose.earned')) > 2);
  assert((await omt('o.stage.lamps')) > 0);
  await frame('hat-crown');
  await next();
  await mode('return');
  await leg('grip');
  assert.equal(await omt('o.saved.reel'), 'return');
  await frame('hat-return');
  await apply('key', 1, () => window.__omt.stage.leg === 'slip');
  async function returnHome(slipped = false) {
    if (slipped) {
      await apply(0, -1, () => window.__omt.stage.leg === 'drop');
      assert.equal(await omt('o.stage.jacket'), 0);
      await leg('boil');
    } else {
      await apply(0, -1, () => window.__omt.stage.leg === 'melt');
      await apply('key', 1, () => window.__omt.stage.leg === 'boil');
    }
    assert.equal(await omt('o.pose.s.ice'), 1);
    await apply(3, 1, () => window.__omt.stage.leg === 'sail');
    assert.equal(await omt('o.pose.s.water'), 100);
    assert((await omt('o.pose.s.steam')) > 0.2);
    await leg('lower');
    await apply(2, -1, () => window.__omt.stage.leg === 'home');
    await wait(() => window.__omt.stage.arrow);
    assert.equal(await omt('o.pose.bow'), 1);
    await next();
  }
  await returnHome(true);
  await mode('ready');
  await after(0.71);
  assert.equal(await omt('o.saved.reel'), 'homeTake');
  await mode('return');
  await after(1.12);
  assert(await omt('o.stage.running && !o.pose.point'));
  await returnHome();
  await mode('plan');
  assert((await omt('o.stage.homeScore')) > 0);
  const stamp = async (part, dir) => {
    await page.locator('.hat-ink[data-dir="' + dir + '"]').tap();
    await page.locator('.hat-subject[data-part="' + part + '"]').tap();
  };
  await stamp(2, 1);
  await stamp(3, -1);
  await stamp(1, 1);
  assert.equal(await page.locator('.hat-roll').getAttribute('data-incomplete'), 'true');
  // Read both animations on the click itself, even if software rendering
  // takes longer than the wobble before Playwright can poll the next frame.
  const feedback = await page.evaluateHandle(() => {
    const visible = { roll: false, blink: false };
    document.addEventListener(
      'click',
      () => {
        visible.roll = document.querySelector('.hat-roll').getAnimations().length > 0;
        const empty = [...document.querySelectorAll('.hat-slip.empty')];
        visible.blink = empty.length > 0 && empty.every((n) => n.getAnimations().length > 0);
      },
      { once: true }
    );
    return visible;
  });
  await page.locator('.hat-roll').tap();
  await mode('plan');
  assert.deepEqual(await feedback.jsonValue(), { roll: true, blink: true });
  await feedback.dispose();
  await stamp(4, -1);
  await stamp(0, 1);
  await stamp(0, 1);
  assert.deepEqual(await omt('o.stage.plan.map(m=>m.part)'), [2, 3, 1, 0]);
  assert.equal(await page.locator('.hat-roll').getAttribute('data-incomplete'), 'true');
  await stamp(5, -1);
  await stamp(6, 1);
  await stamp(7, 1);
  await stamp(8, -1);
  const marks = await omt('o.stage.plan');
  await page.locator('.hat-roll').tap();
  await mode('flop');
  await mode('plan');
  assert.deepEqual(await omt('o.stage.plan'), marks);
  assert.equal(await omt('o.stage.failed'), 2);
  assert.equal(await page.locator('.hat-paper .failed').count(), 2);
  const strip = page.locator('.hat-order');
  await strip.locator('[data-ticket="0"]').dragTo(strip.locator('[data-ticket="3"]'));
  assert.deepEqual(await omt('o.stage.plan.map(m=>m.part)'), [3, 1, 0, 2, 5, 6, 7, 8]);
  await frame('hat-plan');
  await page.locator('.hat-roll').tap();
  await mode('cross');
  await mode('return');
  await leg('boil');
  await leg('sail');
  await leg('home');
  // On a slow GPU the first interview may already be in the DOM when
  // Chrome sends the compatibility click for the last canvas touch.
  // Force that ordering once. The clapper sits over answer B on a 4:3 iPad.
  if (sampled) {
    await page.evaluate(() => {
      window.addEventListener('pointerup', () => window.__omt.stepFilm(), { once: true });
    });
  }
  await next();
  await phase('quiz');
  assert.equal(await omt('o.interview.state'), 'asking', 'the clapper must never answer a reporter');
  assert.equal(await omt('o.interview.attempts'), 0);
  assert.equal(await omt('o.stats.done'), 3);
  assert.equal(await omt('o.stage.takes'), 2);
  for (let n = 0; n < 3; n++) {
    const state = (want) => wait((v) => window.__omt.interview?.state === v, want);
    const pick = (i) => page.locator('#interview .opts [data-i="' + i + '"]').tap();
    await state('asking');
    if (!n) {
      await pick(((await omt('o.quizAnswer')) + 1) % 4);
      await state('retry');
      await page.reload();
      await ready();
      await state('retry');
      assert.equal(await omt('o.interview.attempts'), 1);
    }
    await pick(await omt('o.quizAnswer'));
    await state('photo');
    assert.equal(await omt('o.interview.photos'), n + 1);
    if (n === 2) {
      assert.equal(await omt('o.interview.trial.volume'), 100);
      await after(0.51);
      await frame('hat-press');
    }
    await page.locator('#interview #go').tap();
  }
  await phase('wrap');
  assert.equal(await omt('o.stats.right'), 2);
  assert.equal(await omt('o.stats.asked'), 3);
  assert.equal(await page.locator('.newspaper img').count(), 3);
  await frame('hat-paper');
  assert.equal(await page.locator('.hat-bulbs').count(), 2);
  const paper = page.locator('.newspaper');
  const rect = await paper.boundingBox();
  const replay = page.locator('#again');
  const replayRect = await replay.boundingBox();
  await page.locator('#notebook summary').tap();
  assert.equal(await page.locator('.hat-marks li').count(), 8);
  assert.equal(await page.locator('.hat-ledger span').count(), 2);
  assert.deepEqual(await paper.boundingBox(), rect);
  assert.deepEqual(await replay.boundingBox(), replayRect);
  await frame('hat-notebook');
  await page.locator('.read-paper').tap();
  const enlarged = await page.locator('.newspaper.reading').boundingBox();
  assert(enlarged.y > 0 && enlarged.y + enlarged.height < page.viewportSize().height);
  await page.locator('.read-paper').tap();
  await page.locator('#again').tap();
  await mode('toy');
  assert.equal(await omt('o.stats.done'), 0);
  assert.deepEqual(await previous(), books);
  console.log(
    'Hat passed. Manual claps, two timed takes, separate key and basin, two-leg prediction retake, three interviews, notebook and replay.'
  );
}
