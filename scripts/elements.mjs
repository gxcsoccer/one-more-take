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
  const record = (name = 'heat') =>
    page.evaluate((name) => JSON.parse(localStorage.getItem('omt.world.' + name + '.v1') || '[]'), name);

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
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
