// Run the newspaper assignment through the same grips and both live
// shutters. Only the clock used while waiting is different in CI.
import assert from 'node:assert/strict';
import { filmWait, gameWait } from './game-time.mjs';

export async function cookie({ page, root, shot, omt, drag }) {
  const sampled = !!process.env.CI || process.env.OMT_COOKIE_CLOCK === '1';
  const wait = sampled ? filmWait(page) : gameWait(page);
  const ready = () =>
    page.waitForFunction(
      () =>
        window.__omt?.id === 'cookie' &&
        window.__omt.ready &&
        !document.documentElement.classList.contains('curtain') &&
        getComputedStyle(document.body, '::before').visibility === 'hidden',
      null,
      { timeout: 90000 }
    );
  const after = async (delay) => wait((t) => window.__omt.seconds >= t, (await omt('o.seconds')) + delay);
  const mode = (name, limit) => wait((v) => window.__omt.stage.mode === v, name, limit);
  const part = (name) => wait((v) => window.__omt.stage.part === v, name);
  const touch = (p) => page.touchscreen.tap(p.x, p.y);
  const tap = async (key) => touch(await omt('o.grips.' + key));
  const picture = async (name) => {
    console.log('Cookie', name, Math.round(await omt('o.seconds')), 's');
    if (sampled && !['cookie-gold', 'cookie-dry', 'cookie-pins', 'cookie-paper'].includes(name)) return;
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await shot(name);
  };
  const previous = () =>
    page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('omt.scene.') && !k.startsWith('omt.scene.cookie.'))
        .sort()
        .map((k) => [k, localStorage.getItem(k)])
    );
  const pageTurn = async (i = 0) => {
    await page.locator('.cookie-cover footer button').nth(i).tap();
    await page.locator('.cookie-room').waitFor({ state: 'hidden' });
  };
  const interruptOnce = (event) =>
    page.evaluate((event) => {
      window.addEventListener(event, () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })), {
        once: true,
      });
    }, event);
  const clapper = async (to = 'rolling') => {
    await after(0.82);
    assert(await omt('o.stage.slate'));
    await tap('clap');
    await mode(to);
    await after(0.75);
  };
  await page.goto(root);
  const before = await previous();
  await page.locator('.slate-card[data-scene=cookie]').tap();
  await ready();
  await mode('toy');
  const grips = await omt('o.grips');
  const u = grips.radius / 160;
  const organ = (i, x = 0, y = 0) => ({ x: grips.organs[i].x + x * u, y: grips.organs[i].y + y * u });
  // No automatic end to exploration and no required keyboard.
  await touch(organ(1));
  await touch(organ(2));
  await touch(organ(4));
  await mode('ready');
  await after(2);
  assert.equal(await omt('o.stage.mode'), 'ready');
  await tap('pin');
  await touch(organ(0));
  assert.deepEqual(await omt('o.stage.notes'), []);
  await drag(grips.pin, organ(2), 4);
  await wait(() => window.__omt.stage.notes.includes('stomach'));
  assert.equal(await omt('o.stage.photos'), 0);
  await page.locator('.cookie-pin').tap();
  assert.equal(await page.locator('.cookie-note input, .cookie-note textarea').count(), 0);
  await page.touchscreen.tap(15, 15);
  await page.locator('.cookie-room').waitFor({ state: 'hidden' });
  await clapper();
  await tap('shutter');
  await mode('page');
  assert.equal(await omt('o.stage.shot.hit'), false);
  assert.equal(await page.locator('.cookie-prints strong').count(), 1);
  await picture('cookie-miss');
  const headline = () => page.locator('.cookie-cover h1').textContent();
  const miss = await headline();
  await pageTurn(1);
  await mode('rolling');
  await tap('film[0]');
  assert.equal(await headline(), miss);
  assert.equal(await page.locator('.cookie-prints strong').count(), 1);
  await pageTurn();
  assert.equal(await omt('o.stage.photos'), 1);
  await tap('shutter');
  await mode('page');
  assert.equal(await omt('o.stage.photos'), 2);
  assert.equal(await page.locator('.cookie-prints strong').count(), 2);
  await pageTurn();
  await mode('ready');
  assert.equal(await omt('o.stage.photos'), 0);
  await clapper();
  // The spare plate must be a real second chance on this bite.
  await tap('shutter');
  await mode('page');
  await pageTurn(1);
  await mode('rolling');
  for (let i = 1; i <= 4; i++) {
    await touch(organ(0));
    await wait((n) => window.__omt.pose.chews >= n, i);
    await after(0.26);
  }
  await wait(() => window.__omt.stage.ready);
  await drag(organ(0, -22, 3), grips.neck[0], 3);
  // Start the squeeze immediately, while the tongue is still moving.
  await drag(organ(1, 0, -33), organ(1, 0, 67), 4);
  await part('gullet');
  await wait(() => window.__omt.pose.down > 0.14);
  await part('stomach');
  await after(0.84);
  for (let i = 0; i < 9 && !(await omt('o.stage.inTransit')); i++) {
    const d = i % 2 ? 1 : -1;
    await drag(organ(2, d * 46, -5), organ(2, -d * 44, 12), 3);
  }
  await part('small');
  await after(0.83);
  assert.equal(await omt('o.stage.proof'), false);
  await drag(organ(3, -65, -12), organ(3, 72, -6), 4);
  await wait(() => window.__omt.stage.proof);
  assert((await omt('o.pose.gold')) >= 1);
  await picture('cookie-gold');
  await tap('shutter');
  await mode('page');
  assert.equal(await omt('o.stage.shot.hit'), true);
  assert.equal(await omt('o.stage.shot.number'), 2);
  assert.equal(await page.locator('.cookie-prints strong').count(), 1);
  const gold = await page.locator('.cookie-pair figure:last-child img').last().getAttribute('src');
  await pageTurn();
  await mode('second');
  await page.reload();
  await ready();
  await mode('second');
  assert.equal(await omt('o.stage.photos'), 1);
  assert.equal(await omt('o.saved.prints[0].image'), gold);
  await clapper();
  await part('large');
  await after(0.63);
  // A wet picture returns just this assignment, preserving the gold print.
  await tap('shutter');
  await mode('page');
  assert.equal(await omt('o.stage.shot.hit'), false);
  assert.equal(await page.locator('.cookie-prints strong').count(), 1);
  await pageTurn();
  await mode('second');
  await page.reload();
  await ready();
  await mode('second');
  assert.equal(await omt('o.saved.prints[0].image'), gold);
  assert.equal(await omt('o.stage.photos'), 1);
  await clapper();
  await part('large');
  assert.equal(await omt('o.pose.water'), 0);
  await tap('pressure[0]');
  await wait(() => window.__omt.pose.water === 1);
  await tap('pressure[0]');
  assert.equal(await omt('o.stage.pressing'), 1);
  await tap('pumps[2]');
  await wait(() => window.__omt.pose.water === 0 && window.__omt.pose.back > 0.05);
  await after(1.07);
  for (let i = 0; i < 5; i++) {
    await tap('pumps[' + i + ']');
    assert.equal(await omt('o.stage.pressing'), i + 1);
    if (i < 4) assert.equal(await omt('o.stage.waterProof'), false);
    await wait((n) => window.__omt.pose.water === n, i + 1);
  }
  await wait(() => window.__omt.stage.waterProof);
  assert.equal(await omt('o.pose.water'), 5);
  await picture('cookie-dry');
  await tap('shutter');
  await wait(() => window.__omt.stage.done);
  await mode('page');
  assert.equal(await page.locator('.cookie-prints strong').count(), 0);
  assert.equal(await page.locator('.cookie-pair').count(), 2);
  const live = await page
    .locator('.cookie-pair figure:last-child img')
    .evaluateAll((images) => images.map((p) => p.src));
  // Pause in the same event as leaving the second shoot. The first
  // camera placement must belong to the next page even before a paint.
  await interruptOnce('click');
  await pageTurn();
  assert.equal(await omt('o.paused'), true);
  assert.equal(await omt('o.saved.reel'), 'plan');
  assert.deepEqual(await omt('o.saved.pair'), live);
  await page.locator('.shoot-resume').tap();
  await mode('plan');
  const pin = async (i, n) => {
    await tap('letters[' + i + ']');
    await touch(organ(n));
  };
  const wrong = { gold: 'stomach', water: 'large' };
  await tap('letters[0]');
  await interruptOnce('pointerup');
  await touch(organ(2));
  assert.equal(await omt('o.paused'), true);
  await page.reload();
  await ready();
  await mode('plan');
  assert.deepEqual(await omt('o.saved.pair'), live);
  assert.deepEqual(await omt('o.stage.pins'), { gold: 'stomach' });
  assert.equal(await omt('o.stage.slate'), false);
  await pin(1, 4);
  assert.deepEqual(await omt('o.stage.pins'), wrong);
  await clapper('auto');
  await mode('page', 56);
  assert.equal(await page.locator('.cookie-prints strong').count(), 1);
  await pageTurn();
  await mode('plan');
  assert.deepEqual(await omt('o.stage.pins'), wrong);
  await drag(grips.letters[0], organ(3), 3);
  assert.deepEqual(await omt('o.stage.pins'), { gold: 'small', water: 'large' });
  assert.deepEqual(await omt('o.stage.first'), wrong);
  await after(0.72);
  await picture('cookie-pins');
  await clapper('auto');
  await mode('page', 56);
  assert.equal(await page.locator('.cookie-prints strong').count(), 0);
  assert.equal(await omt('o.stage.roll.every(p=>p.hit)'), true);
  await pageTurn();
  const interview = (v) => wait((state) => window.__omt.interview?.state === state, v);
  const choose = (i) => page.locator('#interview .opts button[data-i="' + i + '"]').tap();
  for (let i = 0; i < 3; i++) {
    await interview('asking');
    if (!i) {
      await choose(((await omt('o.quizAnswer')) + 1) % 4);
      await interview('retry');
      const pose = await omt('o.interview.trial');
      await page.reload();
      await ready();
      await interview('retry');
      assert.deepEqual(await omt('o.interview.trial'), pose);
    }
    await choose(await omt('o.quizAnswer'));
    await interview('photo');
    assert.equal(await omt('o.interview.trial.part'), ['gullet', 'small', 'large'][i]);
    assert.equal(await omt('o.interview.photos'), i + 1);
    await page.locator('#interview #go').tap();
  }
  await mode('wrap');
  assert.equal(await omt('o.stats.right'), 2);
  assert.equal(await omt('o.stats.asked'), 3);
  assert.equal(await omt('o.stats.takes'), 2);
  assert.equal(await omt('o.stats.bites'), 2);
  assert.deepEqual(await omt('o.saved.first'), wrong);
  assert.equal(await page.locator('.newspaper img').count(), 3);
  assert.deepEqual(await page.locator('.cookie-contact img').evaluateAll((images) => images.map((p) => p.src)), live);
  await picture('cookie-paper');
  await page.locator('#notebook summary').tap();
  assert.equal(await page.locator('.cookie-log tbody tr').count(), 2);
  assert.equal(await page.locator('.answers li').count(), 3);
  await picture('cookie-notebook');
  await page.locator('#again').tap();
  await mode('toy');
  assert.equal(await omt('o.stats.done'), 0);
  assert.deepEqual(await omt('o.stage.notes'), []);
  assert.equal(await page.locator('.cookie-pin').count(), 0);
  assert.deepEqual(await previous(), before);
  console.log(
    'Cookie passed. Spare plate, immediate squeeze, wet retake, gold over reload, five presses and a reversal, prediction retake, interviews, paper and replay.'
  );
}
