import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { worldPlay } from '../src/kit/world-play.mjs';

await worldPlay('light', async ({ page, load, record: book, wait, capture: shot, tap: press, finger, sw, grip }) => {
  page.setDefaultTimeout(6500);
  const answers = () => page.evaluate(() => JSON.parse(localStorage.getItem('omt.world.light.challenge.v1') ?? '{}'));
  const dir = new URL('../public/assets/light/', import.meta.url);
  const { levels, assets } = JSON.parse(readFileSync(new URL('kit.json', dir), 'utf-8'));
  const all = Object.keys(assets);
  assert.deepEqual([...new Set(Object.values(levels).flat())].sort(), all.sort());
  assert.deepEqual(
    readdirSync(dir)
      .filter((f) => f.endsWith('.webp'))
      .sort(),
    all.map((id) => assets[id].file).sort()
  );
  const loaded = new Set();
  page.on('response', (res) => {
    const file = new URL(res.url()).pathname.split('/assets/light/')[1];
    if (file?.endsWith('.webp')) loaded.add(file);
  });
  // The shared frame can letterbox the room. Project the same physical
  // gestures using the browser's canvas transform.
  let map;
  const tapAt = (x, y) => page.touchscreen.tap(...map([x, y]));
  const ready = async () => {
    await page.locator('body:not([aria-busy]) #again img').waitFor({ state: 'visible' });
    await wait(160);
    const [s, x, y] = await page.locator('canvas').evaluate((c) => {
      const m = c.getContext('2d').getTransform(),
        k = c.clientWidth / c.width;
      return [m.a * k, m.e * k, m.f * k];
    });
    map = ([u, v]) => [x + u * s, y + v * s];
  };
  // A few drags need a frame mid-gesture or a check before release.
  const drag = async (a, b, tag, mouse = false, held = 0) => {
    a = map(a);
    b = map(b);
    if (mouse || !tag) await sw(a, b, 660, !mouse);
    else {
      await finger('Start', a);
      for (let i = 1; i <= 12; i++) {
        await finger(
          'Move',
          a.map((v, k) => v + ((b[k] - v) * i) / 12)
        );
        await wait(55);
        if (i === 7) await shot(tag);
      }
      if (held) {
        await wait(held);
        await shot(tag + '-held');
        assert.equal(await page.locator('.finish').isVisible(), false);
      }
      await finger('End');
    }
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
    await wait(1720);
    assert.equal(await page.locator('.finish').isVisible(), false);
  };
  const start = async (n) => {
    await page
      .locator('nav button[aria-current="step"]')
      .filter({ hasText: String(n) })
      .waitFor();
    await ready();
    assert.equal(await page.locator('nav button[aria-current]').textContent(), String(n));
    const expected = Object.values(levels)
      .slice(0, n)
      .flat()
      .map((id) => assets[id].file);
    assert.deepEqual(loaded, new Set(expected), 'Only fetch sprites for visited levels');
    await guide(n);
    await shot(n + '-start');
  };
  const finish = async (n) => {
    const record = (await book())[n - 1];
    if (!record) await shot(n + '-unexpected');
    assert(record, 'no result for level ' + n);
    assert.equal(record.best, 3);
    assert.deepEqual(record.last.stars, [true, true, true]);
    await wait(1460);
    assert.equal(await page.locator('.finish').isVisible(), true);
    await shot(n + '-finish');
    console.log(
      'Light',
      n,
      record.last.moves,
      'moves, predictions',
      record.last.predictions,
      'comparisons',
      record.last.observations
    );
    if (n < 8) {
      if (n === 1) {
        const rect = await page.getByRole('button', { name: 'Next' }).boundingBox();
        const x = rect.x + rect.width / 2;
        await finger('Start', [x, rect.y + rect.height / 2]);
        await finger('Move', [x, rect.y - 60]);
        await finger('End');
        await wait(110);
        assert(await page.locator('.finish').isVisible(), 'Dragging off Next must cancel the tap');
      }
      await press('#next');
      await page.locator('.finish').waitFor({ state: 'hidden' });
    }
  };
  const predict = (i, n = 2) => tapAt(607 + (i - (n - 1) / 2) * 148, 770);
  const line = (x) => (t) => [x + 400 * t, 639];
  const lamp = line(51),
    distance = line(120),
    lift = (t) => [239, 592 - 400 * t];
  const first = line(40),
    second = line(584),
    turn = line(512);
  await load();
  await start(1);
  assert.equal(await page.locator('nav button').count(), 8);
  assert.equal((await book()).length, 0);
  await tapAt(504, 443);
  await wait(1190);
  await shot('1-locked');
  await predict(1);
  await drag(lamp(0.832), lamp(1), '1-rays');
  await drag(lamp(1), lamp(0));
  await drag(lamp(0), lamp(0.407));
  await settle('1-hold');
  await predict(0);
  await drag(lamp(0.367), lamp(0.75));
  await settle();
  await predict(1);
  await drag(lamp(0.794), lamp(0.25));
  await settle();
  await finish(1);
  await start(2);
  await predict(1);
  await drag(distance(0), distance(1), '2-closer');
  await drag(distance(1), distance(0));
  await drag(distance(0), distance(0.75));
  await settle('2-double');
  await predict(0);
  await drag(lift(0.107), lift(0.551), '2-raise');
  await settle();
  await predict(0);
  await drag(distance(0.864), distance(0.489));
  await settle();
  await finish(2);
  await start(3);
  await tapAt(209, 498);
  await wait(100);
  await shot('3-fixed-lamp');
  await predict(1);
  await drag(first(0.75), first(1));
  await drag(second(0.23), second(0));
  await drag(first(1), first(0));
  await drag(second(0), second(1));
  await drag(first(0), first(0.59), '3-post');
  await drag(second(1), second(0.41), '3-wall');
  await settle();
  await predict(0);
  await drag(second(0.76), second(0.37));
  await settle();
  await predict(1);
  await drag(first(0.86), first(0.29));
  await drag(second(0.14), second(0.71));
  await settle();
  await finish(3);
  await start(4);
  await predict(0, 3);
  await tapAt(105, 639);
  await wait(1220);
  await shot('4-disc');
  await drag(turn(0), turn(1), '4-turn');
  await shot('4-edge');
  await drag(turn(1), turn(0.6));
  await settle();
  await predict(0, 3);
  await drag(turn(0), turn(0.75));
  await settle('4-ellipse');
  await predict(1, 3);
  await tapAt(251, 639);
  await drag(turn(0), turn(0.533));
  await settle('4-spire');
  await predict(2, 3);
  await tapAt(397, 639);
  await drag(turn(0), turn(0.689));
  await settle('4-fork');
  await finish(4);
  await start(5);
  await predict(1);
  await drag(first(1), first(0));
  await drag(second(0), second(1));
  await drag(first(0), first(0.25));
  await drag(second(1), second(0.745));
  await settle('5-join');
  await predict(0);
  await drag(second(0.777), second(0.462));
  await drag(first(0.218), first(0.619));
  await settle();
  await predict(1);
  await drag(first(0.659), first(0.339));
  await drag(second(0.519), second(0.25));
  await settle();
  await finish(5);
  await start(6);
  async function material(i, times = 1) {
    for (let k = 0; k < times; k++) {
      await tapAt(i ? 555 : 404, 611);
      await wait(190);
    }
  }
  await predict(0, 3);
  await material(0, 3);
  await shot('6-glass');
  await material(0);
  await material(1);
  await settle('6-opaque-frost');
  await predict(2, 3);
  await material(0);
  await material(1);
  await settle();
  await predict(1, 3);
  await material(0, 2);
  await material(1, 2);
  await settle();
  await finish(6);
  await start(7);
  await predict(0);
  await drag([265, 254], [488, 580], '7-lamp', false, 2200);
  await settle('7-two-legs');
  await predict(1);
  await drag([700, 132], [565, 132]);
  await shot('7-blocked-reflection');
  await drag([565, 132], [620, 132]);
  await settle();
  await finish(7);
  await start(8);
  await predict(0);
  await drag([746, 447], [746, 697], '8-exposed');
  await wait(480);
  await shot('8-closed');
  await drag([746, 697], [746, 520]);
  await wait(2200);
  await shot('8-open');
  await drag([746, 520], [746, 605]);
  await settle('8-shade');
  await predict(1);
  await drag([514, 414], [480, 540]);
  await wait(3690);
  await shot('8-both');
  await predict(0);
  await drag([155, 455], [470, 576]);
  // The moving fingertip can leave while an unrelated thumb rests
  // on the margin. Neither contact may be carried into the result.
  await grip(true);
  await drag([746, 414.5], [746, 570], '8-last', false, 3600);
  await wait(880);
  assert.equal((await book())[7], null, 'No record while the resting thumb is down');
  await grip(false);
  await settle();
  await finish(8);
  const dialog = page.locator('dialog.challenge');
  const answer = (txt) => dialog.locator('.answers-list button').filter({ hasText: txt }).tap();
  await press('button[aria-label="Challenge"]');
  if ((await dialog.getAttribute('lang')) !== 'zh-CN') await dialog.locator('.language').tap();
  await answer('月亮');
  await shot('challenge-correction');
  const feedback = dialog.locator('[role="status"]');
  assert.match(await feedback.textContent(), /房间/);
  assert.doesNotMatch(await feedback.textContent(), /手电筒/);
  assert.equal(await dialog.locator('.wrong').count(), 1);
  assert.equal(await dialog.locator('.go').count(), 0);
  await dialog.locator('.language').tap();
  assert.equal(await dialog.getAttribute('lang'), 'en');
  await shot('challenge-en');
  await answer('A lit torch');
  assert.match(await feedback.textContent(), /reflect light/);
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
  await dialog.locator('.close').tap();
  await press('button[aria-label="Challenge"]');
  assert.equal(await dialog.locator('textarea').inputValue(), note);
  await dialog.locator('.review').tap();
  await answer('点亮的手电筒');
  assert.equal((await answers()).first['light-L1'], 1);
  await dialog.locator('.close').tap();
  await press('button[aria-label="Challenge"]');
  await dialog.locator('.go').tap();
  await ready();
  assert.equal(await page.locator('nav button[aria-current]').textContent(), '1');
  assert.equal(await page.locator('nav img').count(), 24);
  await shot('after-cards');
  await page.reload();
  await ready();
  assert.equal((await book()).filter(Boolean).length, 8);
  assert.equal((await answers()).note, note);
  await press('nav button:first-child');
  await ready();
  await wait(4600);
  // The exact same targets still count if no prediction or comparison is made.
  for (const [a, b] of [
    [0.832, 0.407],
    [0.367, 0.75],
    [0.794, 0.25],
  ]) {
    await drag(lamp(a), lamp(b), undefined, true);
    await settle();
  }
  const replay = (await book())[0];
  assert.equal(replay.best, 3);
  assert.deepEqual(replay.last.stars, [true, false, false]);
  assert.deepEqual(replay.bestRun.stars, [true, true, true]);
  await wait(1460);
  await shot('1-goals-only');
  // A single undecodable asset should leave the old level usable. Retrying
  // must decode the missing art and retire the old one.
  await page.route(
    '**/assets/light/cut-disc.webp',
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/webp',
        body: 'truncated',
      }),
    { times: 1 }
  );
  await press('nav button:nth-child(4)');
  assert.equal(await page.locator('nav button[aria-current]').textContent(), '1');
  assert(await page.locator('#again').isVisible());
  await press('nav button:nth-child(4)');
  await ready();
  assert.equal(await page.locator('nav button[aria-current]').textContent(), '4');
  // Tapping a tab must not shrink its hit area. Include a short landscape
  // phone and the wrapped navigation on a narrow portrait screen.
  for (const [width, height] of [
    [568, 320],
    [320, 700],
  ]) {
    await page.setViewportSize({ width, height });
    // Resize is delivered by the browser, outside the controlled frame clock.
    // Wait for its backing-store reset before asking the game to paint.
    await page.waitForFunction(
      ([w, h]) => {
        const c = document.querySelector('canvas');
        return c.width === w && c.height === h;
      },
      [width, height],
      { polling: 20 }
    );
    await wait(180);
    const target = await page.locator('nav button:nth-child(4)').boundingBox();
    await finger('Start', [target.x + 22, target.y + 22]);
    const sizes = await page.locator('nav button,#again').evaluateAll((items) =>
      items.map((el) => {
        const r = el.getBoundingClientRect();
        return [r.width, r.height, r.left, r.right];
      })
    );
    assert(
      sizes.every(([w, h, l, r]) => w >= 44 && h >= 44 && l >= 0 && r <= width),
      JSON.stringify(sizes)
    );
    await finger('Cancel');
    await wait(90);
    assert(
      await page.locator('canvas').evaluate((el) => {
        const ctx = el.getContext('2d');
        return ctx.getImageData(el.width / 2, el.height / 2, 1, 1).data[2] > 0;
      }),
      'Expected a painted room after resizing'
    );
    await shot('tabs-' + width);
  }
  console.log('Light verified all eight levels, bilingual cards, replay, retry and resize');
});
