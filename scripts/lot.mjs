// Check the deployed entry points. The per-scene jobs play through
// the films from their named buttons on the lot.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const films = [
  ['01', 'monster'],
  ['02', 'blackout'],
  ['03', 'wardrobe'],
  ['04', 'bath'],
  ['05', 'ice'],
  ['07', 'mail'],
  ['11', 'stunt'],
];
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  const soft = !!process.env.CI || process.platform !== 'darwin';
  browser = await chromium.launch({
    channel: 'chrome',
    args: soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu'],
  });
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true });
  const root = server.resolvedUrls.local[0];
  const errors = [],
    paths = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => paths.push(new URL(r.url()).pathname));
  mkdirSync('qa-out/lot', { recursive: true });
  const shot = (name) => page.screenshot({ path: 'qa-out/lot/' + name + '.png' });
  const lot = async () => {
    await page.waitForSelector('.slate-card.monster');
    const cards = await page
      .locator('.slate-card')
      .evaluateAll((items) => items.map((b) => [b.querySelector('i').textContent, b.dataset.scene]));
    assert.deepEqual(cards, films);
    assert.equal(await page.locator('[data-world], .portal, body.world').count(), 0);
  };
  await page.goto(root);
  await lot();
  assert(!paths.some((p) => /\/assets\/(hub|light|grow|models)\//.test(p)));
  await shot('scenes');
  const title = await page.locator('#slate-title').textContent();
  await page.locator('#btn-lang').tap();
  assert.notEqual(await page.locator('#slate-title').textContent(), title);
  await lot();
  await shot('translated');
  for (const [number, id] of films) {
    for (const key of [number, id]) {
      await page.goto(root + '?scene=' + key + '&origin=bookmark' + (soft ? '&pr=.5&sm=512' : ''));
      await page.waitForFunction(
        (id) => {
          const film = window.__omt;
          return id === 'monster'
            ? film?.wave && film.art.ready && film.art.loaded.includes('model:cat')
            : film?.id === id && (film.ready || film.art?.ready);
        },
        id,
        { timeout: 90000 }
      );
      assert.equal(await page.locator('body.world, [data-world]').count(), 0);
      const query = new URL(page.url()).searchParams;
      assert.equal(query.get('scene'), key);
      assert.equal(query.get('origin'), 'bookmark');
      if (key === number) await shot(number + '-' + id);
    }
  }
  for (const name of ['grow', 'light']) {
    await page.goto(root + '?scene=' + name);
    await page.waitForSelector('body.' + name + ':not([aria-busy]) nav button[aria-current]');
    await page.locator('#home').tap();
    await lot();
  }
  assert.deepEqual(errors, []);
  console.log('Verified seven film numbers and names, both languages and direct links to Grow and Light.');
} finally {
  await browser?.close();
  server.httpServer.close();
}
