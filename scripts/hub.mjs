import assert from 'node:assert/strict';
import { worldPlay } from '../src/kit/world-play.mjs';

await worldPlay('hub', async ({ page, base, wait, capture, record, sw, width, height }) => {
  page.setDefaultTimeout(8000);
  const tile = (id) => page.locator('[data-world="' + id + '"] .portal');
  const level = (id, n) => page.locator('[data-world="' + id + '"] [data-level="' + n + '"]');
  const home = async (id) => {
    await tile(id).waitFor({ state: 'visible' });
    assert(await tile(id).evaluate((a) => a.classList.contains('pulse')));
    assert.doesNotMatch(await page.locator('body').innerText(), /[^\d\s]/u);
    await page.evaluate(() => Promise.all(Array.from(document.images, (img) => img.decode())));
  };
  async function current(world, n) {
    await page.locator('body.' + world + ':not([aria-busy]) nav button[aria-current="step"]').waitFor();
    await wait(180);
    assert.equal(await page.locator('nav button[aria-current]').textContent(), String(n));
    assert.equal(new URL(page.url()).searchParams.get('scene'), world);
  }
  const urls = [];
  page.on('request', (r) => urls.push(new URL(r.url()).pathname));
  await page.goto(base);
  await home('grow');
  assert.deepEqual(await page.locator('[data-world]').evaluateAll((v) => v.map((a) => a.dataset.world)), [
    'grow',
    'light',
  ]);
  assert.equal(await page.locator('.earned').count(), 0);
  assert.equal(await page.locator('.level').count(), 14);
  assert(!urls.some((s) => /\/assets\/(grow|light|heat|matter|body)\//.test(s)), 'the hub downloaded a game');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [w, h] of [
    [1024, 768],
    [1194, 834],
    [844, 390],
    [568, 320],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.reload();
    await home('grow');
    await capture('home-' + w);
    const failures = await page.locator('main a, main button').evaluateAll((items) =>
      items.flatMap((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return r.width >= 44 &&
          r.height >= 44 &&
          r.left >= 0 &&
          r.right <= innerWidth &&
          r.top >= 0 &&
          r.bottom <= innerHeight &&
          el.contains(hit)
          ? []
          : [[el.outerHTML.slice(0, 100), r.toJSON()]];
      })
    );
    assert.deepEqual(failures, [], 'touch targets at ' + w + ' x ' + h);
  }
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await tile('grow').tap();
  await current('grow', 1);
  await wait(10400);
  const pos = ([x, y]) => [width / 2 + (x * height) / 720, (height * 2) / 3 + (y * height) / 720];
  for (const [a, b, d, pause] of [
    [[-11, 47], [-104, 104], 760, 740],
    [[1, -76], [-129, -105], 550, 20700],
    [[0, -76], [0, -162], 910, 17000],
    [[0, -162], [0, -244], 820, 22000],
    [[0, -244], [0, -309], 800, 16000],
    [[0, -309], [0, -358], 750, 3000],
  ]) {
    await sw(pos(a), pos(b), d);
    await wait(pause);
  }
  assert.equal((await record('grow'))[0]?.best, 3);
  await capture('grow-bloom');
  await page.locator('#home').tap();
  await home('grow');
  const earned = () => level('grow', 1).locator('.earned').count();
  assert.equal(await earned(), 3);
  await capture('earned');
  await page.reload();
  await tile('grow').waitFor();
  assert.equal(await earned(), 3);
  await tile('grow').tap();
  await current('grow', 2);
  await page.locator('#home').tap();
  await home('grow');
  await level('light', 8).tap();
  await current('light', 8);
  await page.locator('#home').tap();
  await home('light');
  await page.evaluate(() =>
    localStorage.setItem('omt.world.light.v2', JSON.stringify(Array.from({ length: 8 }, () => ({ best: 3 }))))
  );
  await page.reload();
  await tile('light').waitFor();
  assert.equal(await page.locator('[data-world="light"] .earned').count(), 24);
  await tile('light').tap();
  await current('light', 1);
  await page.goto(base + '?scene=01');
  await current('light', 1);
  console.log('Hub verified on five layouts, Grow 1, replayed progress, level selection and legacy links');
});
