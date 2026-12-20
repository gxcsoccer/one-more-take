// Drive the same canvas as a player. Advance requestAnimationFrame between
// pointer events for repeatable weather, with no game state injected.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const dir = 'qa-out/grow';
mkdirSync(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: false }, logLevel: 'error' });
const mac = process.platform === 'darwin';
const args = mac
  ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer']
  : [];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args });
try {
  if (mac) {
    const session = await browser.newBrowserCDPSession();
    const { gpu } = await session.send('SystemInfo.getInfo');
    assert.match(gpu.auxAttributes.glRenderer, /Metal/);
  }
  const width = 1024,
    height = 768;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const touch = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.addInitScript(() => {
    const callbacks = new Map();
    let counter = 0,
      clock = 1;
    window.requestAnimationFrame = (fn) => {
      callbacks.set(++counter, fn);
      return counter;
    };
    window.cancelAnimationFrame = (id) => callbacks.delete(id);
    window.playFor = async (ms) => {
      let frames = 0;
      while (ms > 0) {
        const tick = Math.min(ms, 100);
        ms -= tick;
        clock += tick;
        const next = [...callbacks.values()];
        callbacks.clear();
        for (const fn of next) fn(clock);
        if (++frames % 16 === 0) await new Promise((r) => setTimeout(r, 16));
      }
    };
  });
  const wait = (seconds) => page.evaluate((ms) => window.playFor(ms), Math.round(1000 * seconds));
  const shot = (name) => page.screenshot({ path: dir + '/' + name + '.png' });
  const press = async (selector) => {
    const b = await page.locator(selector).boundingBox();
    assert(b && b.width >= 44 && b.height >= 44, selector);
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await page.locator('body:not([aria-busy])').waitFor({ state: 'attached' });
    await wait(0.11);
  };
  const url = server.resolvedUrls.local[0] + '?scene=grow';
  await page.goto(url);
  await page.locator('nav').waitFor({ state: 'attached' });
  await wait(1.1);
  await shot('guide');
  await wait(2.32);
  await shot('guide-leaf');
  await wait(0.47);
  await shot('guide-gold');
  await wait(2.6);
  await shot('guide-shoot');
  await wait(2.13);
  const stages = await page.locator('nav button').count();
  assert.equal(stages, 6);
  let n = 1;
  async function drag(a, b, duration = 0.76, mouse = false) {
    const count = Math.ceil(duration * 26),
      u = height / 720 / (n === 6 ? 1.2 : n === 4 ? 1.14 : 1);
    for (let i = 0; i <= count; i++) {
      const x = width / 2 + (a[0] + ((b[0] - a[0]) * i) / count) * u;
      const y = (height * 2) / 3 + (a[1] + ((b[1] - a[1]) * i) / count) * u;
      if (mouse) {
        await page.mouse.move(x, y);
        if (!i) await page.mouse.down();
      } else
        await touch.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x, y }],
        });
      if (i) await wait(duration / count);
    }
    if (mouse) await page.mouse.up();
    else await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  const record = () => page.evaluate(() => JSON.parse(localStorage.getItem('omt.world.grow.v1') || '[]'));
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
      // After a result stops scheduling animation frames, a resize or a
      // return from the background must still restore the painted canvas.
      await page.setViewportSize({ width: 1180, height: 820 });
      await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
      await wait(5);
      const pixel = await page
        .locator('body>canvas')
        .evaluate((el) => Array.from(el.getContext('2d').getImageData(38, 100, 1, 1).data));
      assert(pixel[1] > 30, 'End frame was cleared');
      await page.setViewportSize({ width, height });
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      await wait(0.25);
    }
    if (n < 6) await press('.finish button:last-child');
  }
  // Keep the first answer after changing language and correcting a miss.
  await press('.finish button:last-child');
  const panel = page.locator('dialog.challenge');
  assert.deepEqual(errors, []);
  assert(await panel.isVisible());
  if ((await panel.getAttribute('lang')) !== 'en') await press('.challenge .language');
  await shot('plant-question-en');
  async function answer(words) {
    const option = panel.locator('.answers-list button').filter({ hasText: words });
    assert.equal(await option.count(), 1);
    const b = await option.boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await wait(0.05);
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
  await press('#again');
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
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
