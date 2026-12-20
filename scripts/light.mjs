// Touch the production canvas and read its public records. Only the
// frame clock is controlled; answers, poses and scores are never injected.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const dir = 'qa-out/light';
mkdirSync(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: false }, logLevel: 'error' });
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [],
});
try {
  const page = await browser.newPage({
    locale: 'zh-CN',
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(6500);
  const input = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(() => {
    let time = 1,
      next = 0;
    const jobs = new Map();
    window.requestAnimationFrame = (cb) => {
      jobs.set(++next, cb);
      return next;
    };
    window.cancelAnimationFrame = (id) => jobs.delete(id);
    window.advance = async (ms) => {
      for (let i = 0; ms > 0; i++) {
        const step = Math.min(ms, 90);
        ms -= step;
        time += step;
        const callbacks = [...jobs.values()];
        jobs.clear();
        callbacks.forEach((cb) => cb(time));
        if (i % 16 === 15) await new Promise((resolve) => setTimeout(resolve, 5));
      }
    };
  });
  const wait = (ms) => page.evaluate((ms) => window.advance(ms), ms);
  const shot = (name) => page.screenshot({ path: dir + '/' + name + '.png' });
  const book = () => page.evaluate(() => JSON.parse(localStorage.getItem('omt.world.light.v1') ?? '[]'));
  const answers = () => page.evaluate(() => JSON.parse(localStorage.getItem('omt.world.light.challenge.v1') ?? '{}'));
  const ready = async () => {
    await page.locator('body:not([aria-busy]) #again img').waitFor({ state: 'visible' });
    await wait(160);
  };
  const press = async (selector) => {
    const item = page.locator(selector),
      r = await item.boundingBox();
    assert(r && r.width >= 44 && r.height >= 44, selector);
    // Wait for a stable hit target on top of the canvas.
    await item.tap();
  };
  const touch = (type, xy) =>
    input.send('Input.dispatchTouchEvent', { type, touchPoints: xy ? [{ x: xy[0], y: xy[1] }] : [] });
  const drag = async (a, b, tag, mouse = false) => {
    if (mouse) {
      await page.mouse.move(...a);
      await page.mouse.down();
    } else await touch('touchStart', a);
    for (let i = 1; i <= 12; i++) {
      const q = a.map((v, k) => v + ((b[k] - v) * i) / 12);
      if (mouse) await page.mouse.move(...q);
      else await touch('touchMove', q);
      await wait(55);
      if (i === 7 && tag) await shot(tag);
    }
    if (mouse) await page.mouse.up();
    else await touch('touchEnd');
    await wait(100);
  };
  const settle = async (tag) => {
    if (tag) {
      await wait(275);
      await shot(tag);
      await wait(1490);
    } else await wait(1765);
  };
  const guide = async (n) => {
    await wait(1360);
    await shot(n + '-guide');
    await wait(4250);
    assert.equal(await page.locator('.finish').isVisible(), false);
  };
  const start = async (n) => {
    await page
      .locator('nav button[aria-current="step"]')
      .filter({ hasText: String(n) })
      .waitFor();
    await ready();
    assert.equal(await page.locator('nav button[aria-current]').textContent(), String(n));
    await guide(n);
    await shot(n + '-start');
  };
  const finish = async (n) => {
    const record = (await book())[n - 1];
    if (!record) await shot(n + '-unexpected');
    assert(record, 'no result for level ' + n);
    assert.equal(record.best, 3);
    assert.deepEqual(record.last.stars, [true, true, true]);
    assert.equal(await page.locator('.finish').isVisible(), true);
    await shot(n + '-finish');
    console.log('Light', n, record.last.moves, 'moves, accuracy', record.last.accuracy);
    if (n < 8) {
      if (n === 1) {
        const rect = await page.getByRole('button', { name: 'Next' }).boundingBox();
        const x = rect.x + rect.width / 2;
        await touch('touchStart', [x, rect.y + rect.height / 2]);
        await touch('touchMove', [x, rect.y - 60]);
        await touch('touchEnd');
        await wait(110);
        assert(await page.locator('.finish').isVisible(), 'Dragging off Next must cancel the tap');
      }
      const events = await page.evaluateHandle(() => {
        const seen = [];
        const next = document.querySelector('.finish button[aria-label="Next"]');
        for (const type of ['pointerdown', 'pointercancel', 'pointerup', 'touchend', 'click']) {
          next.addEventListener(type, (e) => seen.push(type + ' on ' + e.target.nodeName), { once: true });
        }
        return seen;
      });
      try {
        await press('button[aria-label="Next"]');
        await page.locator('.finish').waitFor({ state: 'hidden' });
      } catch (error) {
        await shot(n + '-transition');
        console.error('After Next', page.url(), await events.jsonValue(), errors);
        throw error;
      } finally {
        await events.dispose();
      }
    }
  };
  const url = server.resolvedUrls.local[0] + '?scene=light';
  await page.goto(url);
  await start(1);
  assert.equal(await page.locator('nav button').count(), 8);
  assert.equal((await book()).length, 0);
  await page.touchscreen.tap(504, 443);
  await wait(190);
  await shot('1-locked');
  const moveLamp = (a, b, mouse = false) =>
    drag([169 + a, 595 + 0.285 * a], [169 + b, 595 + 0.285 * b], mouse ? undefined : '1-rays', mouse);
  await moveLamp(54, -18.5);
  await wait(420);
  await shot('1-hold');
  assert.equal((await book()).length, 0);
  await wait(1350);
  await moveLamp(-18.5, 69);
  await settle();
  await moveLamp(69, -74);
  await settle();
  await finish(1);
  await start(2);
  const lamp = (d) => [188 + d, 595 - 0.104 * d];
  await drag(lamp(0), lamp(294.4), '2-closer');
  await settle('2-double');
  await wait(4600);
  await drag([503, 488], [503, 451], '2-raise');
  await settle();
  await drag([503, 451], [331, 469]);
  await settle();
  await finish(2);
  await start(3);
  const at = (d, h) => [209 + d, 595 - 0.104 * d - h];
  const shift = async (from, to, h, tag) => {
    await drag(at(from, h), at(to, h), tag);
    await settle();
  };
  await shift(360, 174, 81, '3-post');
  await wait(4600);
  await shift(594, 451, 146, '3-wall');
  await shift(174, 235, 81);
  await shift(451, 579, 146);
  await finish(3);
  await start(4);
  await page.touchscreen.tap(203, 660);
  await wait(220);
  await drag([562, 403], [436, 403]);
  await settle('4-disc');
  await drag([484, 607], [644, 607], '4-turn');
  await settle('4-edge');
  await page.touchscreen.tap(409, 660);
  await wait(140);
  await drag([644, 607], [484, 607]);
  await settle();
  await finish(4);
  await start(5);
  async function slide(i, a, b) {
    const d = i ? 321 : 222,
      y = 595 - 0.104 * d + 38 + i * 66;
    await drag([209 + d + a, y + 0.285 * a], [209 + d + b, y + 0.285 * b]);
  }
  await slide(0, -56, -16);
  await slide(1, 58, 33);
  await settle('5-join');
  await slide(1, 33, -29);
  await slide(0, -16, 15);
  await settle();
  await slide(0, 15, -7);
  await slide(1, -29, 13);
  await settle();
  await finish(5);
  await start(6);
  async function material(i) {
    await page.touchscreen.tap(i ? 555 : 404, 611);
    await wait(180);
  }
  await material(0);
  await material(1);
  await settle('6-opaque-frost');
  await material(0);
  await material(1);
  await material(1);
  await settle();
  await material(0);
  await material(1);
  await settle('6-glass');
  await finish(6);
  await start(7);
  await drag([170, 480], [488, 580]);
  await settle('7-two-legs');
  await wait(4300);
  await shot('7-blocked-reflection');
  await drag([591, 178], [625, 178]);
  await settle();
  await finish(7);
  await start(8);
  await drag([746, 412], [746, 543]);
  await settle('8-asleep');
  await wait(4300);
  await drag([514, 414], [475, 571]);
  await settle();
  await wait(5700);
  await drag([155, 455], [463, 588]);
  await shot('8-awake');
  await drag([746, 402], [746, 541]);
  await settle();
  await finish(8);
  const dialog = page.locator('dialog.challenge');
  const answer = (txt) => dialog.locator('.answers-list button').filter({ hasText: txt }).tap();
  await press('button[aria-label="Challenge"]');
  await answer('月亮');
  await shot('challenge-correction');
  assert.equal(await dialog.locator('.wrong').count(), 1);
  assert.equal(await dialog.locator('.go').count(), 0);
  await dialog.locator('.language').tap();
  assert.equal(await dialog.getAttribute('lang'), 'en');
  await shot('challenge-en');
  await answer('A lit torch');
  await dialog.locator('.go').tap();
  await dialog.locator('.language').tap();
  await shot('challenge-zh');
  for (const key of ['灯光照到书上', '光沿直线传播', '变大', '透明玻璃']) {
    await answer(key);
    await dialog.locator('.go').tap();
  }
  assert.match(await dialog.locator('h2').textContent(), /4 \/ 5/);
  const note = '两盏灯会有几个影子？';
  await dialog.locator('textarea').fill(note);
  await shot('question');
  const saved = await answers();
  assert.equal(saved.note, note);
  assert.equal(saved.first['light-L1'], 1);
  assert.equal(saved.solved.length, 5);
  await dialog.locator('.go').tap();
  await press('button[aria-label="Challenge"]');
  assert.equal(await dialog.locator('textarea').inputValue(), note);
  await dialog.locator('.review').tap();
  await answer('点亮的手电筒');
  assert.equal((await answers()).first['light-L1'], 1);
  await dialog.locator('.close').tap();
  await page.reload();
  await ready();
  assert.equal((await book()).filter(Boolean).length, 8);
  assert.equal((await answers()).note, note);
  await press('nav button:first-child');
  await ready();
  await wait(4600);
  // Keep the whole first pass on touch. Use a mouse throughout the replay.
  await moveLamp(54, -10.5, true);
  await settle();
  await moveLamp(-18.5, 69, true);
  await settle();
  await moveLamp(69, -74, true);
  await settle();
  const replay = (await book())[0];
  assert.equal(replay.best, 3);
  assert.deepEqual(replay.last.stars, [true, false, true]);
  assert.deepEqual(replay.bestRun.stars, [true, true, true]);
  assert.deepEqual(errors, []);
  console.log('Light: eight three-star records, bilingual challenge, note, replay and first answers verified');
} finally {
  await browser.close();
  server.httpServer?.close();
}
