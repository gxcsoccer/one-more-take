import assert from 'node:assert/strict';
import { worldPlay } from '../src/kit/world-play.mjs';

async function grow({ page, width, height, load, record, wait: advance, capture: shot, tap: press, sw, grip }) {
  const wait = (seconds) => advance(Math.round(seconds * 1000));
  await load();
  await wait(1.1);
  await shot('guide');
  await wait(2.32);
  await shot('guide-leaf');
  await wait(0.47);
  await shot('guide-gold');
  await wait(2.6);
  await shot('guide-shoot');
  await wait(2.13);
  assert.deepEqual(await record(), [], 'the demo must not save progress');
  for (const [name, x] of [
    ['deep', 205],
    ['store', 258],
  ]) {
    await page.touchscreen.tap(x, 34);
    await wait(1.34);
    await shot('find-' + name);
    await wait(0.85);
    assert.deepEqual(await record(), [], 'a find must not save the ghost');
  }
  const stages = await page.locator('nav button').count();
  assert.equal(stages, 6);
  let n = 1;
  async function drag(a, b, duration = 0.76, mouse = false) {
    const u = height / 720 / (n === 6 ? 1.2 : n === 4 ? 1.14 : 1);
    const pos = ([x, y]) => [width / 2 + x * u, (height * 2) / 3 + y * u];
    await sw(pos(a), pos(b), duration * 1000, !mouse);
  }
  await grip(true);
  for (n = 1; n <= stages; n++) {
    assert.equal(await page.locator('nav [aria-current]').textContent(), String(n));
    assert.doesNotMatch(await page.locator('body').innerText(), /[^\d\s]/u);
    const pool = n === 5 ? [-265, 178] : [-104, 104];
    await drag([-11, 47], pool, n === 5 ? 1.24 : 0.76);
    await wait(n === 5 ? 1.45 : 0.74);
    const y = n === 3 ? -166 : n === 5 ? -142 : -76;
    if (n === 3 || n === 5) await drag([4, -76], [0, y], 0.92);
    await drag([1, y], [-129, y - 29], 0.55);
    await wait(n === 3 ? 2.3 : 0.65);
    if (n !== 1) await drag([1, y], [131, y - 30], 0.55, true);
    await wait(9.7);
    if (n === 3) {
      await drag([-6, 36], [153, 46], 0.96);
      await drag([153, 46], [166, 160], 0.83);
    }
    if (n === 2) {
      await drag(pool, [-119, 178]);
      await drag([-119, 178], [-267, 186]);
    }
    if (n === 4) {
      await drag([-6, 36], [201, 45], 1.12);
      await drag([201, 45], [217, 159], 0.87);
    }
    if (n === 6) {
      await drag(pool, [-145, 200]);
      await drag([-145, 200], [-165, 226]);
      await drag([-165, 226], [-322, 222], 1.04);
    }
    await shot(n + '-roots');
    if (n === 6) {
      await wait(12);
      await drag([0, -76], [-6, -170], 1);
      await wait(11);
      await shot('fork');
      await drag([-28, -196], [-112, -287], 1.02);
      await wait(22);
      await drag([-108, -287], [-127, -406], 1.12);
      await wait(16);
      await shot('first-flower');
      await drag([28, -196], [96, -286], 0.94);
      await wait(20);
      await drag([95, -286], [104, -355], 0.87);
    } else if (n === 4) {
      await wait(11);
      await drag([0, -76], [-11, -163], 0.89);
      await wait(17);
      await drag([-11, -163], [-26, -244], 0.83);
      await wait(21);
      await drag([-26, -244], [-37, -318], 0.9);
      await wait(16);
      await drag([-37, -318], [-42, -374], 0.7);
      await wait(10);
      await drag([-42, -374], [-49, -420], 0.78);
    } else if (n === 5) {
      await wait(9);
      await drag([0, y], [0, -211], 0.86);
      await wait(16);
      await drag([0, -211], [0, -288], 0.8);
      await wait(18);
      await drag([0, -288], [0, -355], 0.8);
    } else {
      if (n === 3) {
        await wait(23);
        await drag([0, y], [0, -244], 0.84);
        await wait(25);
      } else {
        await wait(11);
        await drag([0, y], [0, -162], 0.91);
        await wait(17);
        await shot(n + '-light');
        await drag([0, -162], [0, -244], 0.82);
        await wait(22);
      }
      await drag([0, -244], [0, -309], 0.8);
      await wait(16);
      await drag([0, -309], [0, -358], 0.75);
    }
    await wait(3);
    await shot(n + '-bloom');
    const result = (await record())[n - 1];
    assert(result, 'No bloom on level ' + n);
    console.log('Grow', n, result.best, 'stars', result.last.seconds.toFixed(1), 'seconds');
    assert.deepEqual(result.last.stars, [true, true, true]);
    assert(result.last.seconds <= 120);
    assert(result.last.samples.length >= 70);
    assert(result.last.samples.some(([light, wet, sugar]) => light && wet && sugar > 8));
    assert(await page.locator('.finish').isVisible());
    if (n === 1) {
      await grip(false);
      // After a result stops scheduling animation frames, a resize or a
      // return from the background must still restore the painted canvas.
      await page.setViewportSize({ width: 1180, height: 820 });
      await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
      await wait(5);
      const pixel = await page
        .locator('body>canvas')
        .evaluate((el) => Array.from(el.getContext('2d').getImageData(38, 100, 1, 1).data));
      assert(pixel[1] > 30, 'End frame was cleared');
      // The seed is two thirds down the region between the strip and tabs.
      for (const [w, h] of [
        [568, 320],
        [844, 390],
      ]) {
        await page.setViewportSize({ width: w, height: h });
        await page.evaluate(() => window.dispatchEvent(new Event('resize')));
        const anchored = await page.locator('body>canvas').evaluate((canvas) => {
          const { a, e, f } = canvas.getContext('2d').getTransform();
          const h = canvas.height / canvas.clientHeight;
          const bottom = document.querySelector('nav').getBoundingClientRect().top;
          const room = (bottom - 62) * h;
          return (
            Math.abs(a * 720 - room) < 0.01 &&
            Math.abs(e - canvas.width / 2) < 0.01 &&
            Math.abs(f - 62 * h - (room * 2) / 3) < 0.01
          );
        });
        assert(anchored, 'Grow shifted at ' + w + ' × ' + h);
      }
      await page.setViewportSize({ width, height });
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      await wait(0.25);
      await grip(true);
    }
    if (n < 6) await press('.finish button:last-child');
    if (n === 1) await grip(false);
  }
  await grip(true);
  // Keep the first answer after changing language and correcting a miss.
  await press('.finish button:last-child');
  await grip(false);
  const panel = page.locator('dialog.challenge');
  assert(await panel.isVisible());
  if ((await panel.getAttribute('lang')) !== 'en') await press('.challenge .language');
  await shot('plant-question-en');
  async function answer(words) {
    const option = panel.locator('.answers-list button').filter({ hasText: words });
    assert.equal(await option.count(), 1);
    await press(option);
  }
  await answer(/^[ABCD]X$/);
  assert(await panel.locator('.wrong').isVisible());
  await press('.challenge .language');
  assert.match(await panel.locator('footer').innerText(), /矿物质/);
  await shot('plant-question-retry');
  await answer(/^[ABCD]Z$/);
  await press('.challenge .go');
  await press('.challenge .language');
  for (const text of [
    /It supports the plant/,
    /Its leaves get no light/,
    /different amounts of water and put them/,
    /The stem carries water/,
  ]) {
    await answer(text);
    const fit = await panel.locator('.go').evaluate((button) => button.clientWidth >= button.scrollWidth);
    assert(fit, 'Next button clips the label');
    if (text.source.includes('supports')) await shot('challenge-next');
    await press('.challenge .go');
  }
  assert.match(await panel.locator('h2').textContent(), /4 \/ 5/);
  await panel.locator('textarea').fill('Why do plants growing in shade lean?');
  await shot('my-question');
  await press('.challenge .go');
  await press('.finish button:last-child');
  assert.equal(await panel.locator('textarea').inputValue(), 'Why do plants growing in shade lean?');
  await press('.challenge .close');
  await grip(true);
  await press('#again');
  await grip(false);
  assert(!(await page.locator('.finish').isVisible()));
  await page.reload();
  await page.locator('nav').waitFor({ state: 'attached' });
  await wait(0.3);
  assert.equal(await page.locator('nav img').count(), 18);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('omt.world.grow.challenge.v1')));
  assert.equal(saved.note, 'Why do plants growing in shade lean?');
  assert.equal(saved.first['grow-P1'], 1);
  await press('nav button:first-child');
  assert.equal(await page.locator('nav [aria-current]').textContent(), '1');
  await shot('previous-strip');
  assert.deepEqual((await record())[0].bestRun.stars, [true, true, true]);

  // A single leaf can bloom without the pair. Grow the loose root
  // and keep enough sugar to earn the two finds on that run.
  n = 1;
  await drag([-11, 47], [-104, 104]);
  let y = -76;
  for (const target of [-133, -191, -249, -307, -355]) {
    await wait(23);
    await drag([0, y], [0, target]);
    y = target;
  }
  await wait(2);
  const first = (await record())[0];
  assert.deepEqual(first.last.stars, [true, false, true]);
  assert.deepEqual(first.bestRun.stars, [true, true, true]);
  await shot('single-leaf');
  await press('#again');
  // A decode failure must leave the old world playable. A retry and
  // a quick change of mind must select only the most recent level.
  const leaf = '**/leaf-lance-lit.webp';
  await page.route(leaf, (r) => r.fulfill({ contentType: 'image/webp', body: 'damaged' }), { times: 1 });
  await press('nav button:nth-child(2)');
  assert.equal(await page.locator('nav [aria-current]').textContent(), '1');
  assert.equal(await page.locator('body>canvas').evaluate((c) => c.inert), false);
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(
    leaf,
    async (r) => {
      await held;
      await r.continue();
    },
    { times: 1 }
  );
  const pending = page.waitForRequest(leaf);
  await page.locator('nav button:nth-child(2)').click();
  try {
    await pending;
    await press('nav button:nth-child(3)');
  } finally {
    release();
  }
  await wait(0.3);
  assert.equal(await page.locator('nav [aria-current]').textContent(), '3');
  await press('nav button:nth-child(2)');
  assert.equal(await page.locator('nav [aria-current]').textContent(), '2');
  assert.equal(await page.locator('nav img').count(), 18);
}
await worldPlay('grow', grow);
