// The browser sends pointer events to the production canvas. The only
// controlled part of the page is the animation clock.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const world = process.argv[2] || 'heat';
assert(['heat', 'matter'].includes(world));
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
  // The new storage keys coexist with earlier scene books on the same device.
  const earlier = ['bath', 'ice', 'mail'].map((id) => 'omt.scene.' + id + '.v1');
  await page.goto(server.resolvedUrls.local[0]);
  await page.evaluate((ids) => {
    for (const id of ids) localStorage.setItem(id, JSON.stringify({ v: 1, entries: [], marker: id }));
  }, earlier);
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
  const tap = async (selector, pointer = page.touchscreen) => {
    const b = await page.locator(selector).boundingBox();
    assert(b && b.width >= 44 && b.height >= 44, selector);
    const x = b.x + b.width / 2,
      y = b.y + b.height / 2;
    if (pointer === page.mouse) await page.mouse.click(x, y);
    else await page.touchscreen.tap(x, y);
    await page.locator('body:not([aria-busy])').waitFor({ state: 'attached' });
    await wait(120);
  };
  const record = (name = world) =>
    page.evaluate((name) => JSON.parse(localStorage.getItem('omt.world.' + name + '.v1') || '[]'), name);

  // Drive the tabs with the mouse right after a drag, and also check the
  // same 1 → 2 transition by touch on the reloaded, completed world.
  const level = async (n, skip = 3400, pointer = page.mouse) => {
    const tab = 'nav button:nth-child(' + n + ')';
    await tap(tab, pointer);
    // A mobile click can follow touchend. An idle body alone also
    // matches the old level before the new images start decoding.
    const selected = page.locator('body:not([aria-busy]) ' + tab + '[aria-current="step"]');
    try {
      await selected.waitFor({ state: 'visible', timeout: 10000 });
    } catch (error) {
      await capture(n + '-navigation-failed');
      console.error(world, n, page.url(), await page.locator('nav [aria-current]').textContent(), errors);
      throw error;
    }
    assert.equal(new URL(page.url()).searchParams.get('level'), String(n));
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
    await page.waitForURL((url) => url.searchParams.get('level') === '1');
    await wait(104);
    await page.locator('body:not([aria-busy]) #again:not(.end)').waitFor({ state: 'visible' });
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
  } else {
    const tilt = async (a, b, ms = 640, pause = 1720, shot = '') => {
      const count = Math.ceil(ms / 45);
      for (let i = 0; i <= count; i++) {
        const [x, y] = xy(a.map((v, j) => v + ((b[j] - v) * i) / count));
        await input.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x, y }],
        });
        if (i) await wait(ms / count);
        if (shot && i === Math.ceil(count * 0.58)) await capture(shot + '-tilt');
      }
      if (shot) await capture(shot + '-flow');
      await wait(pause);
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await wait(80);
    };

    await wait(3540);
    await capture('m1start');
    await sw([231, 166], [306, 363]);
    await capture('m1wrong');
    await sw([231, 166], [512, 364], 750, false);
    await wait(920);
    await capture('m1first');
    await sw([512, 166], [717, 364]);
    await sw([793, 166], [307, 364]);
    await wait(3490);
    await state(1);
    await level(2);
    await capture('m2a');
    await tilt([139, 402], [513, 207], 630, 210, 'm2b');
    await wait(920);
    await capture('m2c');
    await tilt([139, 402], [525, 179], 680, 1800);
    await wait(2350);
    await capture('m2d');
    await tilt([165, 403], [525, 184], 700, 1800, 'm2e');
    await wait(2380);
    await capture('m2f');
    await tilt([150, 403], [530, 175], 720, 1770, 'm2g');
    await wait(3240);
    await state(2);
    await level(3);
    await capture('m3a');
    await tilt([158, 254], [592, 117], 820, 1800, 'm3b');
    await wait(2160);
    await capture('m3c');
    await sw([697, 410], [697, 410], 65);
    await wait(1320);
    await capture('m3d');
    await wait(2550);
    await capture('m3e');
    await tilt([101, 551], [543, 283], 810, 1880, 'm3f');
    await wait(2450);
    await capture('m3g');
    await sw([697, 410], [697, 410], 65);
    await wait(4800);
    await state(3);
    await level(4);
    await capture('m4a');
    await tilt([512, 242], [725, 380], 950, 160, 'm4leak');
    await wait(370);
    await capture('m4wet');
    await wait(2920);
    await capture('m4dry');
    await sw([512, 244], [512, 487], 1050);
    await wait(600);
    await capture('m4safe');
    await wait(2350);
    await capture('m4fill');
    await sw([498, 215], [498, 215], 42);
    await capture('m4clog');
    await sw([649, 208], [649, 208], 65);
    await wait(1100);
    await capture('m4drain');
    await wait(4960);
    await state(4);
    await level(5);
    await capture('m5a');
    await sw([313, 627], [313, 627], 35);
    await wait(410);
    await capture('m5spread');
    await wait(1730);
    await capture('m5b');
    await sw([856, 186], [856, 391], 840);
    await capture('m5water');
    await wait(600);
    await tilt([158, 185], [158, 306], 660, 540, 'm5press');
    await wait(1200);
    await capture('m5up');
    await sw([158, 185], [158, 402], 1070);
    await wait(510);
    await capture('m5gas');
    await wait(3480);
    await state(5);
    await level(6);
    await capture('m6a');
    await sw([87, 444], [87, 518], 690);
    await wait(1230);
    await capture('m6down');
    await sw([841, 657], [811, 350], 650);
    await wait(1240);
    await capture('m6two');
    await sw([940, 657], [811, 387], 700);
    await wait(3920);
    await state(6);

    await level(7);
    await capture('m7a');
    await sw([837, 169], [832, 478]);
    await capture('m7stone');
    await sw([190, 169], [191, 504]);
    await wait(1050);
    await capture('m7spill');
    await wait(3730);
    await capture('m7wrong');
    await sw([512, 169], [512, 497]);
    await wait(710);
    await capture('m7free');
    await wait(4370);
    await sw([190, 169], [832, 494]);
    await wait(4900);
    await capture('m7waterbox');
    await sw([832, 502], [512, 500]);
    await wait(1020);
    await capture('m7ride');
    await wait(3800);
    await capture('m7cup');
    await sw([837, 169], [191, 510]);
    await wait(2460);
    await capture('m7rock');
    await wait(2380);
    await sw([512, 169], [832, 492]);
    await wait(1340);
    await capture('m7box');
    await wait(5700);
    await state(7);
    await challenge(
      /Air has mass/,
      [
        /Air occupies space/,
        /Its shape changes/,
        /air in a balloon/,
        /air can be pushed in a little/,
        /measuring cylinder with water/,
        /Air has mass/,
      ],
      'Will the boat stay dry in deeper water?'
    );
  }
  const previous = await page.evaluate((name) => localStorage.getItem(name), 'omt.world.' + world + '.challenge.v1');
  await page.reload();
  await page.locator('#again img').waitFor({ state: 'attached' });
  await wait(860);
  assert.equal(await page.locator('nav img').count(), world === 'heat' ? 24 : 21);
  await level(1, 400, page.touchscreen);
  await level(2, 400, page.touchscreen);
  assert.equal(await page.locator('nav img').count(), world === 'heat' ? 24 : 21);
  assert.deepEqual(
    await page.evaluate((ids) => ids.map((id) => JSON.parse(localStorage.getItem(id))?.marker), earlier),
    earlier
  );
  assert.deepEqual(errors, []);
  assert.equal(
    await page.evaluate((name) => localStorage.getItem(name), 'omt.world.' + world + '.challenge.v1'),
    previous
  );
  console.log(world, 'all levels, stars, bilingual challenge, first try, note, reload');
} finally {
  await browser.close();
  await server.close();
}
