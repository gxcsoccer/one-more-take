// Drive a production world through the browser. The only controlled part
// of the game is requestAnimationFrame. Durations are in milliseconds.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

export async function worldPlay(world, play) {
  const dir = 'qa-out/' + world;
  mkdirSync(dir, { recursive: true });
  const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: false }, logLevel: 'error' });
  let browser;
  try {
    const mac = process.platform === 'darwin';
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: mac
        ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer']
        : [],
    });
    if (mac) {
      const session = await browser.newBrowserCDPSession();
      const { gpu } = await session.send('SystemInfo.getInfo');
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

    const wait = (ms) => page.evaluate((n) => window.playFor(n), ms);
    const capture = (name) => page.screenshot({ path: dir + '/' + name + '.png' });
    const base = server.resolvedUrls.local[0];
    const url = base + '?scene=' + world;
    async function load(level) {
      await page.goto(level ? url + '&level=' + level : url);
      await page.locator('#again img').waitFor({ state: 'attached' });
    }
    const record = (name = world) =>
      page.evaluate((key) => JSON.parse(localStorage.getItem('omt.world.' + key + '.v1') || '[]'), name);

    async function tap(selector, pointer = page.touchscreen) {
      const el = typeof selector === 'string' ? page.locator(selector) : selector;
      const b = await el.boundingBox();
      assert(b && b.width >= 44 && b.height >= 44, String(selector));
      const x = b.x + b.width / 2,
        y = b.y + b.height / 2;
      if (pointer === page.mouse) await page.mouse.click(x, y);
      else if (thumb) {
        await finger('Start', [x, y]);
        await finger('End');
      } else await page.touchscreen.tap(x, y);
      await page.locator('body:not([aria-busy])').waitFor({ state: 'attached' });
      await wait(110);
    }
    // Keep one real contact on the border. Ending just the moving
    // fingertip leaves that contact down across taps and drags.
    let thumb, tip;
    async function grip(held) {
      thumb = held ? { x: 8, y: height - 12, id: 1 } : undefined;
      await input.send('Input.dispatchTouchEvent', {
        type: held ? 'touchStart' : 'touchEnd',
        touchPoints: thumb ? [thumb] : [],
      });
    }
    async function finger(type, point) {
      if (point) tip = { x: point[0], y: point[1], id: 2 };
      const points = thumb ? (point ? [thumb, tip] : [tip]) : point ? [tip] : [];
      await input.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: points });
    }
    async function sw(a, b, ms = 660, touch = true) {
      const frames = Math.max(1, Math.ceil(ms / 40));
      for (let i = 0; i <= frames; i++) {
        const point = a.map((v, k) => v + ((b[k] - v) * i) / frames);
        if (touch) await finger(i ? 'Move' : 'Start', point);
        else {
          await page.mouse.move(...point);
          if (!i) await page.mouse.down();
        }
        if (i) await wait(ms / frames);
      }
      if (touch) await finger('End');
      else await page.mouse.up();
    }
    async function hold(x, y, ...parts) {
      await finger('Start', [x, y]);
      for (const n of parts) {
        if (typeof n === 'string') await capture(n);
        else await wait(n);
      }
      await finger('End');
      await wait(60);
    }
    // Worlds with a fitted board use drawing units for gestures. Read
    // the current transform after load or a resize. DOM taps stay in CSS pixels.
    async function board() {
      const [x, y, sx, sy] = await page.locator('body > canvas').evaluate((canvas) => {
        const t = canvas.getContext('2d').getTransform();
        const r = canvas.getBoundingClientRect(),
          w = r.width / canvas.width,
          h = r.height / canvas.height;
        return [r.left + t.e * w, r.top + t.f * h, t.a * w, t.d * h];
      });
      const at = ([a, b]) => [x + a * sx, y + b * sy];
      return {
        finger: (type, point) => finger(type, point && at(point)),
        sw: (a, b, ...args) => sw(at(a), at(b), ...args),
        hold: (a, b, ...args) => hold(...at([a, b]), ...args),
      };
    }
    await play({ page, width, height, base, url, load, record, wait, capture, tap, finger, sw, hold, grip, board });
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await server.close();
  }
}
