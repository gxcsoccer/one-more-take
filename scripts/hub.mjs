import assert from 'node:assert/strict';
import { worldPlay } from '../src/kit/world-play.mjs';

await worldPlay('hub', async ({ page, base, wait, capture, record, sw, width, height, finger }) => {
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
    'matter',
    'heat',
    'body',
  ]);
  assert.equal(await page.locator('.earned').count(), 0);
  assert.equal(await page.locator('.level').count(), 34);
  assert(!urls.some((s) => /\/assets\/(grow|light|heat|matter|body)\//.test(s)), 'the hub downloaded a game');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [w, h] of [
    [1024, 768],
    [1194, 834],
    [844, 390],
    [568, 320],
    [768, 1024],
    [320, 700],
    [400, 846],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.reload();
    await home('grow');
    await capture('home-' + w);
    const failures = await page.locator('main a:visible, main button:visible').evaluateAll((items) =>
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
  assert.equal(await page.locator('a.cards').count(), 0);
  await page.goto(base + '?scene=light&cards');
  await current('light', 1);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await page.locator('#home').tap();
  await home('light');
  const sound = page.locator('.sound');
  assert.equal(await sound.getAttribute('aria-pressed'), 'true');
  await sound.tap();
  assert.equal(await sound.getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('.pulse').count(), 0);
  await page.locator('.globe').tap();
  await page.locator('.choice[lang="zh"]').tap();
  await page.evaluate(() =>
    localStorage.setItem('omt.world.light.v2', JSON.stringify(Array.from({ length: 8 }, () => ({ best: 3 }))))
  );
  await page.reload();
  await tile('light').waitFor();
  assert.equal(await sound.getAttribute('aria-pressed'), 'false');
  assert.equal(await sound.locator('img.sound-off').count(), 1);
  assert.equal(await page.locator('[data-world="light"] .earned').count(), 24);
  await tile('light').tap();
  await current('light', 1);
  await page.locator('#home').tap();
  await home('light');
  const cards = page.locator('[data-world="light"] .cards');
  await cards.tap();
  const dialog = page.locator('dialog.challenge[open]');
  await dialog.waitFor();
  assert.equal(await dialog.getAttribute('lang'), 'zh-CN');
  const answer = (key) => dialog.locator('.answers-list button').filter({ hasText: key }).tap();
  await answer('月亮');
  for (const key of [
    '点亮的手电筒',
    '灯光照到书上',
    '物体挡住沿直线传播的光',
    '变大',
    '透明玻璃',
    '影子变高了',
    '一条细长的影子',
  ]) {
    await answer(key);
    await dialog.locator('.go').tap();
  }
  const note = '两面镜子面对面，会看到几个我？';
  await dialog.locator('textarea').fill(note);
  await dialog.locator('.go').tap();
  await home('light');
  await page.locator('.title-mark').tap();
  assert.equal(new URL(page.url()).searchParams.has('parent'), false);
  const r = await page.locator('.title-mark').boundingBox();
  const center = [r.x + r.width / 2, r.y + r.height / 2];
  await finger('Start', center);
  await finger('Move', [center[0] + 35, center[1]]);
  await finger('End');
  assert.equal(await page.locator('.holding').count(), 0);
  await finger('Start', center);
  await page.locator('.scores').waitFor();
  await finger('End');
  assert(new URL(page.url()).searchParams.has('parent'));
  const summary = (world) => page.locator('.scores [data-world="' + world + '"]');
  assert.match(await summary('grow').textContent(), /1 \/ 6.*3 \/ 18/);
  assert.match(await summary('light').textContent(), /6 \/ 7/);
  assert.equal(await page.locator('.missed article').count(), 1);
  assert.match(await page.locator('.missed').textContent(), /月亮.*光源自己发光/);
  assert.equal(await page.locator('.notes article p').textContent(), note);
  assert.equal(await page.locator('[data-objective]').count(), 26);
  assert.equal(await page.locator('[data-objective="P01"] [aria-label="已接触"]').count(), 1);
  assert.equal(await page.locator('[data-objective="T01"] [aria-label="已接触"]').count(), 0);
  for (const href of await page.locator('nav a').evaluateAll((links) => links.map((a) => a.href))) {
    const res = await page.request.get(href);
    assert(res.ok());
    assert.match(await res.text(), /<title>[^<]*[Pp]aper/);
  }
  await capture('parent');
  const open = page.locator('header .clear');
  const confirm = page.locator('dialog[open]');
  await open.tap();
  await confirm.getByText('继续').tap();
  await confirm.getByText('取消').tap();
  await page.reload();
  await page.locator('.scores').waitFor();
  assert.equal(await page.locator('.notes article p').textContent(), note);
  // A tab with a completed card set may still hold the old answers.
  const child = page.waitForEvent('popup');
  await page.evaluate(() => {
    window.open('?scene=light&level=1&cards');
  });
  const openGame = await child;
  await openGame.locator('dialog.challenge textarea').waitFor();
  const markup = '<b>小芽的第一片叶子从哪里来？</b>';
  await openGame.evaluate((text) => {
    localStorage.setItem('omt.world.grow.challenge.v1', JSON.stringify({ note: text, notedAt: Date.now() }));
  }, markup);
  await page.locator('.notes article p').filter({ hasText: markup }).waitFor();
  assert.equal(await page.locator('.notes article p b').count(), 0);
  assert.deepEqual(await page.locator('.notes article p').allTextContents(), [markup, note]);
  await page.evaluate(() => localStorage.setItem('other.app', 'keep'));
  await open.tap();
  await confirm.getByText('继续').tap();
  await confirm.getByText('确认清空').tap();
  await openGame.locator('dialog.challenge').waitFor({ state: 'detached' });
  await openGame.locator('body.light nav button[aria-current]').waitFor();
  assert.equal(await openGame.locator('nav img').count(), 0);
  await openGame.close();
  assert.equal(await page.locator('article').count(), 0);
  assert.match(await summary('grow').textContent(), /0 \/ 6.*0 \/ 18/);
  assert.equal(await page.locator('[aria-label="已接触"]').count(), 0);
  assert.equal(await page.evaluate(() => localStorage.getItem('other.app')), 'keep');
  await page.locator('header a').tap();
  await home('grow');
  assert.equal(await sound.getAttribute('aria-pressed'), 'false');
  await sound.tap();
  assert.equal(await sound.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.earned,.cards').count(), 0);
  // The first Grow diagram needs leaves from the last level. Entering
  // from a fresh page must work without playing through the world first.
  const counts = await page
    .locator('.world-stop')
    .evaluateAll((tiles) => tiles.map((tile) => [tile.dataset.world, tile.querySelectorAll('.level').length]));
  await page.evaluate((counts) => {
    for (const [id, count] of counts) {
      const version = id === 'light' ? 2 : 1;
      localStorage.setItem('omt.world.' + id + '.v' + version, JSON.stringify(Array(count).fill({ best: 1 })));
    }
  }, counts);
  await page.reload();
  for (const [id, count] of counts) {
    if (id === 'body') continue;
    await page.locator('[data-world="' + id + '"] .cards').tap();
    await dialog.locator('.answers-list button').first().waitFor();
    if (id === 'grow') {
      await dialog.locator('canvas').waitFor();
      await capture('grow-direct');
    }
    assert.equal(new URL(page.url()).searchParams.has('cards'), false);
    await dialog.locator('.close').tap();
    await current(id, count);
    await page.locator('#home').tap();
    await home(id);
  }
  await page.goto(base + '?scene=grow&level=1&cards');
  await dialog.locator('canvas').waitFor();
  for (const [slug, world] of [
    ['01', 'light'],
    ['bath', 'heat'],
    ['mail', 'matter'],
    ['plant', 'grow'],
    ['11', 'body'],
  ]) {
    await page.goto(base + '?scene=' + slug + '&origin=test');
    await current(world, 1);
    assert.equal(new URL(page.url()).searchParams.get('origin'), 'test');
  }
  console.log('Hub verified on seven layouts, real play, card feedback, parent records, deletion and legacy links');
});
