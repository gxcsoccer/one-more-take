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
  // Refuse a graphics context once in each real entry point. The reload
  // must preserve the deep link and mount the actual set on the next try.
  await page.addInitScript(() => {
    const fail = sessionStorage.getItem('fail-first-build');
    if (!fail) return;
    sessionStorage.removeItem('fail-first-build');
    if (fail === 'slate') {
      // This one fails after an awaited texture, inside the actual async build.
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
        if (image.src?.endsWith('/clapper-board.webp')) throw new Error('Could not paint slate');
        return draw.call(this, image, ...args);
      };
    } else HTMLCanvasElement.prototype.getContext = () => { throw new Error('No graphics context'); };
  });
  async function failOnce(url, fault = 'context') {
    await page.evaluate((fault) => sessionStorage.setItem('fail-first-build', fault), fault);
    await page.goto(url);
    const button = page.locator('#load-retry');
    await button.waitFor();
    assert.equal(await page.locator('html.curtain').count(), 0);
    const english = (await page.locator('html').getAttribute('lang')) === 'en';
    assert.equal(await button.textContent(), english ? 'Try again' : '重新加载');
    return button;
  }
  async function retry(url) {
    const button = await failOnce(url);
    await Promise.all([page.waitForEvent('domcontentloaded'), button.tap()]);
    assert.equal(page.url(), url);
  }
  await page.goto(root);
  await lot();
  assert(!paths.some((p) => /\/assets\/(hub|light|grow|models)\//.test(p)));
  const current = page.locator('.slate-card[aria-current="true"]');
  assert.equal(await current.count(), 0);
  await shot('scenes');
  await failOnce(root + '?scene=bath', 'slate');
  await shot('load-error');
  await page.locator('#load-scenes').tap();
  await lot();
  assert.equal(await current.getAttribute('data-scene'), 'bath');
  const title = await page.locator('#slate-title').textContent();
  await page.locator('#btn-lang').tap();
  assert.notEqual(await page.locator('#slate-title').textContent(), title);
  await lot();
  assert.equal(await current.getAttribute('data-scene'), 'bath');
  await shot('translated');
  await failOnce(root + '?scene=01');
  await page.locator('#load-scenes').tap();
  await lot();
  assert.equal(await current.getAttribute('data-scene'), 'monster');
  for (const [number, id] of films) {
    for (const key of [number, id]) {
      const url = root + '?scene=' + key + '&origin=bookmark' + (soft ? '&pr=.5&sm=512' : '');
      if (key === number) await retry(url);
      else await page.goto(url);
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
    await retry(root + '?scene=' + name);
    await page.waitForSelector('body.' + name + ':not([aria-busy]) nav button[aria-current]');
    await page.locator('#home').tap();
    await lot();
  }
  assert.deepEqual(errors, []);
  console.log('Verified', films.length, 'films, both languages, Grow and Light, including a failed load and retry for each.');
} finally {
  await browser?.close();
  server.httpServer.close();
}
