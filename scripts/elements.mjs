// The browser sends pointer events to the production canvas. The only
// controlled part of the page is the animation clock.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const world = process.argv[2] || 'heat';
const dir = 'qa-out/' + world;
mkdirSync(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: false }, logLevel: 'error' });
const mac = process.platform === 'darwin';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: mac ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer'] : [],
});
try {
  if (mac) {
    const cdp = await browser.newBrowserCDPSession();
    const { gpu } = await cdp.send('SystemInfo.getInfo');
    assert.match(gpu.auxAttributes.glRenderer, /Metal/);
  }
  const width = 1024,
    height = 768;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const input = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack || e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const capture = (name) => page.screenshot({ path: dir + '/' + name + '.png' });
  const base = server.resolvedUrls.local[0] + '?scene=' + world;
  const load = async () => {
    await page.goto(base);
    await page.locator('#again img').waitFor({ state: 'attached' });
  };
  const xy = (point) => point;
  await page.addInitScript(() => {
    let t = 1,
      id = 0,
      jobs = new Map();
    window.requestAnimationFrame = (fn) => {
      jobs.set(++id, fn);
      return id;
    };
    window.cancelAnimationFrame = (index) => jobs.delete(index);
    window.advance = async (ms) => {
      while (ms > 0) {
        let step = Math.min(100, ms);
        t += step;
        ms -= step;
        const next = [...jobs.values()];
        jobs.clear();
        for (const fn of next) fn(t);
        if (Math.ceil(ms / 100) % 15 === 0) await new Promise((r) => setTimeout(r, 8));
      }
    };
  });
  await load();
  const wait = (ms) => page.evaluate((n) => window.advance(n), ms);
  async function sw(a, b, ms = 660, touch = true) {
    const count = Math.ceil(ms / 40);
    for (let i = 0; i <= count; i++) {
      const [x, y] = xy(a.map((v, k) => v + ((b[k] - v) * i) / count));
      if (touch)
        await input.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x, y }],
        });
      else {
        await page.mouse.move(x, y);
        if (!i) await page.mouse.down();
      }
      if (i) await wait(ms / count);
    }
    if (touch) await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    else await page.mouse.up();
    await wait(25);
  }
  const tap = async (selector) => {
    const b = await page.locator(selector).boundingBox();
    assert(b && b.width >= 44 && b.height >= 44, selector);
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await page.locator('body:not([aria-busy])').waitFor({ state: 'attached' });
    await wait(120);
  };
  const record = (name = world) =>
    page.evaluate((name) => JSON.parse(localStorage.getItem('omt.world.' + name + '.v1') || '[]'), name);

  const level = async (n, skip = 3400) => {
    await tap('nav button:nth-child(' + n + ')');
    assert.equal(await page.locator('nav [aria-current]').textContent(), String(n));
    await wait(skip);
  };
  const stroke = async (points) => {
    for (let k = 1; k < points.length; k++) {
      let a = points[k - 1],
        b = points[k];
      const frames = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 12);
      for (let i = k === 1 ? 0 : 1; i <= frames; i++) {
        const [x, y] = xy(a.map((v, j) => v + ((b[j] - v) * i) / frames));
        await input.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x, y }],
        });
        await wait(39);
      }
    }
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(220);
  };

  async function hold(x, y, ...parts) {
    const a = xy([x, y]);
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a[0], y: a[1] }] });
    for (const n of parts) {
      if (typeof n === 'string') await capture(n);
      else await wait(n);
    }
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(60);
  }

  async function state(n) {
    const entry = (await record())[n - 1];
    assert.equal(entry?.best, 3, world + ' ' + n);
    assert.deepEqual(entry.last.stars, [true, true, true]);
    assert.equal(await page.locator('#next').isVisible(), true, 'missing next at ' + n);
    await capture(n + '-win');
    console.log(world, n, entry.last.seconds.toFixed(1) + 's', entry.last.stars);
    return entry;
  }
  async function challenge(wrong, correct, note) {
    await tap('#next');
    const panel = page.locator('dialog.challenge');
    assert(await panel.isVisible());
    if ((await panel.getAttribute('lang')) !== 'en') await tap('.challenge .language');
    async function answer(text) {
      const item = panel.locator('.answers-list button').filter({ hasText: text });
      assert.equal(await item.count(), 1, String(text));
      const b = await item.boundingBox();
      assert(b && b.height >= 44);
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await wait(110);
    }
    await capture('question-first');
    await answer(wrong);
    assert(await panel.locator('.wrong').isVisible());
    await tap('.challenge .language');
    assert.match(await panel.locator('footer').innerText(), /[一-龥]/);
    await capture('question-retry');
    await tap('.challenge .language');
    for (const [index, text] of correct.entries()) {
      if (index === 5 && world === 'heat') {
        assert(await panel.locator('canvas').isVisible());
        await capture('question-curve');
      }
      await answer(text);
      assert(await panel.locator('.right').isVisible(), String(text));
      await tap('.challenge .go');
    }
    assert.match(await panel.locator('h2').textContent(), /5 \/ 6/);
    await panel.locator('textarea').fill(note);
    await capture('question-note');
    await tap('.challenge .go');
    await tap('#next');
    assert.equal(await panel.locator('textarea').inputValue(), note);
    await tap('.challenge .close');
    const name = 'omt.world.' + world + '.challenge.v1';
    const saved = await page.evaluate((name) => JSON.parse(localStorage.getItem(name)), name);
    assert.equal(saved.solved.length, 6);
    assert.equal(saved.note, note);
    assert.equal(Object.values(saved.first).filter((i) => i === 0).length, 5);
  }

  if (world === 'heat') {
    await wait(1760);
    await capture('1-demo');
    await wait(2250);
    await capture('1-ready');
    await sw([598, 673], [557, 417]);
    await wait(5880);
    await capture('1-wood6');
    await sw([548, 267], [343, 274], 420, false);
    await capture('1-woodprobe');
    await sw([343, 274], [548, 267], 440);
    await sw([558, 592], [508, 416]);
    await wait(320);
    await capture('1-front');
    await wait(1450);
    await capture('1-mid');
    await wait(3150);
    await capture('1-melt');
    await wait(2120);
    await capture('1-late');
    await wait(4780);
    await capture('1-release');
    await wait(7630);
    await capture('1-win');
    const first = (await record())[0];
    assert.deepEqual(errors, []);
    assert.deepEqual(first.last.used, [1, 0]);
    assert(first.last.runs.every((v) => v.length >= 30));
    assert(Math.max(...first.last.runs[1]) > 60);
    assert(first.last.runs[0].at(-1) > 85);
    assert.deepEqual(first.last.stars, [true, true, true]);
    await tap('#again');
    await sw([578, 567], [525, 419], 552, false);
    await wait(12900);
    const after = (await record())[0];
    assert(after.last.seconds > 9 && after.last.seconds < 12);
    assert.equal(after.best, 3);
    assert.deepEqual(after.last.stars, [true, false, true]);

    console.log('Heat 1, wood and metal, two traces and a preserved best');
    await level(2);
    await capture('forge-2');
    await stroke([
      [162, 365],
      [360, 365],
      [398, 450],
      [583, 450],
      [640, 365],
      [773, 365],
    ]);
    await capture('forge-2-path');
    await sw([744, 231], [209, 228], 860);
    await wait(7700);
    await capture('forge-2-hot');
    await sw([209, 228], [814, 232], 830);
    await wait(9270);
    await capture('forge-2-last');
    await wait(6300);
    await state(2);
    await level(3);
    await capture('forge-3');
    await sw([322, 646], [462, 325]);
    await wait(8850);
    await capture('forge-3-mat');
    await wait(9500);
    await capture('forge-3-win');
    await state(3);

    await level(4);
    await capture('4-a');
    await sw([312, 244], [118, 399]);
    await sw([891, 494], [118, 399], 820);
    await wait(2200);
    await sw([891, 494], [891, 494], 80);
    await wait(4200);
    await capture('4-c');
    await wait(6100);
    await state(4);
    await level(5);
    await capture('5-a');
    await sw([270, 218], [271, 500]);
    await wait(2400);
    await sw([745, 218], [754, 500]);
    await wait(2350);
    await capture('5-c');
    await wait(4400);
    await state(5);
    await level(6);
    await capture('6-a');
    await sw([238, 224], [238, 224], 80);
    await wait(6100);
    await sw([471, 224], [471, 224], 80);
    await wait(3300);
    await capture('6-c');
    await wait(8500);
    await state(6);
    await level(7);
    await capture('7-a');
    await hold(290, 438, 2450, '7-b', 2650, '7-c', 1710);
    await wait(2900);
    await hold(513, 356, 3270, '7-e');
    await hold(513, 545, 2400, '7-f', 2270, '7-g', 2400);
    await wait(2900);
    await capture('7-h');
    await sw([762, 316], [443, 301], 850);
    await wait(3200);
    await hold(443, 580, 3900, '7-j', 2040, '7-k');
    await wait(7400);
    await state(7);
    await level(8);
    await capture('8-a');
    await sw([278, 606], [360, 401]);
    await wait(3500);
    await wait(5810);
    await capture('8-c');
    await hold(146, 465, 6580, '8-d', 1390, '8-e', 3700);
    await wait(3250);
    await sw([413, 520], [578, 401], 690);
    await wait(6440);
    await wait(5200);
    await capture('8-h');
    await state(8);
    await challenge(
      /The Sun/,
      [
        /A blanket/,
        /tea starts hotter, but/,
        /soup to the spoon, until both/,
        /Metal is a good conductor/,
        /gained heat and expanded/,
        /ice is melting/,
      ],
      'Can we use sunlight to melt the ice?'
    );
  }
  await page.reload();
  await page.locator('#again img').waitFor({ state: 'attached' });
  await wait(860);
  assert.equal(await page.locator('nav img').count(), world === 'heat' ? 24 : 21);
  assert.deepEqual(errors, []);
  console.log(world, 'all levels, stars, bilingual challenge, first try, note, reload');
} finally {
  await browser.close();
  await server.close();
}
