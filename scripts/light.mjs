import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { worldPlay } from '../src/kit/world-play.mjs';

await worldPlay(
  'light',
  async ({
    resize,
    tabs,
    retry,
    page,
    base,
    load,
    record: book,
    wait,
    capture: shot,
    tap: press,
    finger,
    sw,
    grip,
  }) => {
    page.setDefaultTimeout(6500);
    const answers = () => page.evaluate(() => JSON.parse(localStorage.getItem('omt.world.light.challenge.v2') ?? '{}'));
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
        await wait(2050);
      } else await wait(2325);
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
      console.log('Light', n, 'predictions', record.last.predictions, 'comparisons', record.last.observations);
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
    const predict = async (i, n = 2) => {
      await tapAt(607 + (i - (n - 1) / 2) * 148, 770);
      await wait(145);
    };
    const track =
      (x, y = 639, w = 316) =>
      (t) => [x + w * t, y];
    const lamp = track(132),
      along = track(60),
      lift = (t) => [179, 551 - 316 * t];
    const first = track(88),
      second = track(620),
      turn = track(512, 639, 400);
    const disc = track(354, 494),
      arch = track(354);
    // Every old address lands in Light. Previous takes and both v1 books
    // must survive without awarding any of the new stars or answers.
    await page.goto(base);
    await page.locator('.slate-card.bath').waitFor({ state: 'attached' });
    const prior = {
      'omt.scene.monster.v1': '{"take":11}',
      'omt.world.light.v1': JSON.stringify([{ best: 3 }]),
      'omt.world.light.challenge.v1': JSON.stringify({
        first: { 'light-L1': 0, 'light-L2': 0, 'light-L3': 0, 'light-L4': 0, 'light-L5': 0 },
      }),
    };
    await page.evaluate((rows) => {
      for (const [key, value] of Object.entries(rows)) localStorage.setItem(key, value);
    }, prior);
    for (const id of ['01', '02', '03', 'monster', 'blackout', 'wardrobe']) {
      await page.goto(base + '?scene=' + id + '&origin=bookmark');
      await ready();
      const query = new URL(page.url()).searchParams;
      assert.equal(query.get('scene'), 'light');
      assert.equal(query.get('origin'), 'bookmark');
      assert.equal(await page.locator('nav img').count(), 0);
      assert.equal(await page.locator('nav button[aria-current]').textContent(), '1');
    }
    assert.deepEqual(await answers(), {});
    await load();
    await start(1);
    assert.equal(await page.locator('nav button').count(), 8);
    assert.equal((await book()).length, 0);
    // A comparison is a separate snapshot. No ghost can answer a question.
    await page.touchscreen.tap(201, 34);
    await wait(480);
    await shot('1-ghost');
    await drag(lamp(0.712), lamp(0.326), '1-locked');
    await wait(2500);
    await shot('1-waits-for-guess');
    await predict(1);
    await drag(lamp(0.712), lamp(1), '1-rays');
    await wait(530);
    await shot('1-answer');
    await drag(lamp(1), lamp(0));
    await wait(560);
    await drag(lamp(0), lamp(0.326));
    await settle('1-hold');
    await predict(0);
    await drag(lamp(0.326), lamp(0.744));
    await settle();
    await predict(1);
    await drag(lamp(0.744), lamp(0.256));
    await settle();
    await finish(1);
    await start(2);
    await predict(1);
    await drag(along(0), along(1), '2-closer');
    await wait(600);
    await drag(along(1), along(0));
    await wait(600);
    await drag(along(0), along(0.8312));
    await settle('2-double');
    await predict(0);
    await tapAt(643, 472);
    await wait(240);
    await shot('2-fixed-post');
    await drag(lift(0.2532), lift(0.7595), '2-raise');
    await settle();
    await predict(1);
    await drag(along(0.8312), along(0.4272));
    await settle();
    await finish(2);
    await start(3);
    await predict(1);
    await tapAt(60, 514);
    await wait(210);
    await shot('3-fixed-lamp');
    await drag(first(0.5095), first(1));
    await drag(second(0.114), second(0));
    await wait(600);
    await drag(first(1), first(0));
    await drag(second(0), second(1));
    await wait(600);
    await drag(first(0), first(0.386), '3-post');
    await drag(second(1), second(0.394), '3-wall');
    await settle();
    await predict(1);
    await drag(second(0.665), second(0.274));
    await settle();
    await predict(0);
    await wait(6710);
    await shot('3-idle');
    await drag(first(0.12), first(0.797));
    await drag(second(0.896), second(0.251));
    await settle();
    await finish(3);
    await start(4);
    for (const [j, [key, position, tag]] of [
      [0, 0.6, 'disc'],
      [1, 0.533, 'spire'],
      [0, 0.789, 'ellipse'],
      [2, 0.689, 'fork'],
    ].entries()) {
      await predict(key, 3);
      if (!j) {
        await drag(turn(1 / 6), turn(1), '4-turn');
        await wait(580);
        await shot('4-edge');
      }
      await tapAt(105 + 146 * key, 639);
      await wait(660);
      await drag(turn(0), turn(position));
      await settle('4-' + tag);
    }
    await finish(4);
    await start(5);
    await predict(1);
    await drag(disc(0.089), disc(0.5));
    await drag(arch(0.919), arch(0.5));
    await settle('5-join');
    await predict(0);
    await drag(disc(0.5), disc(0));
    await drag(arch(0.5), arch(1));
    await wait(640);
    await drag(disc(0), disc(0.1875));
    await drag(arch(1), arch(0.8125));
    await settle('5-apart');
    await predict(1);
    await drag(disc(0.1875), disc(0.69));
    await drag(arch(0.8125), arch(0.3734));
    await settle('5-offset');
    await finish(5);
    await start(6);
    async function material(i, times = 1) {
      for (let k = 0; k < times; k++) {
        await tapAt(i ? 555 : 404, 611);
        await wait(730);
      }
    }
    await predict(1, 3);
    await wait(600);
    await shot('6-glass');
    await material(0);
    await shot('6-solid');
    await material(0);
    await material(1);
    await settle('6-frost');
    await predict(2, 3);
    await material(1, 2);
    await settle();
    await predict(0, 3);
    await material(0);
    await material(1);
    await settle('6-glass-frost');
    await finish(6);
    await start(7);
    await predict(0);
    await drag([265, 254], [462, 526], '7-lamp', false, 2200);
    await settle('7-two-legs');
    await predict(1);
    await drag([525, 98], [445, 98]);
    await drag([445, 98], [535, 98]);
    await wait(600);
    await shot('7-blocked-reflection');
    await drag([535, 98], [593, 98]);
    await settle();
    await predict(0);
    await drag([163, 523], [390, 475]);
    await settle('7-again');
    await finish(7);
    await start(8);
    await predict(0);
    await drag([746, 447], [746, 605], '8-exposed', false, 3700);
    await settle('8-open');
    await predict(1);
    await drag([494, 431], [478, 472]);
    await wait(4520);
    await shot('8-both');
    await predict(0);
    await drag([173, 540], [425, 538]);
    await grip(true);
    await drag([693, 420], [693, 551], '8-last', false, 3670);
    await wait(880);
    assert.equal((await book())[7], null, 'No record while the resting thumb is down');
    await grip(false);
    await settle();
    await finish(8);
    const dialog = page.locator('dialog.challenge');
    const answer = (txt) => dialog.locator('.answers-list button').filter({ hasText: txt }).tap();
    await press('button[aria-label="Challenge"]');
    assert.equal(await dialog.locator('.answers-list button').count(), 4);
    assert.equal(await dialog.locator('textarea').count(), 0);
    if ((await dialog.getAttribute('lang')) !== 'zh-CN') await dialog.locator('.language').tap();
    const height = async () => Math.round((await dialog.boundingBox()).height);
    const before = await height();
    await answer('月亮');
    assert.equal(await height(), before);
    await shot('challenge-correction');
    const feedback = dialog.locator('[role="status"]');
    assert.match(await feedback.textContent(), /自己发光/);
    assert.doesNotMatch(await feedback.textContent(), /手电筒/);
    assert.equal(await dialog.locator('.wrong').count(), 1);
    assert.equal(await dialog.locator('.go').count(), 0);
    await dialog.locator('.language').tap();
    assert.equal(await dialog.getAttribute('lang'), 'en');
    await shot('challenge-en');
    const english = await height();
    await answer('A lit torch');
    assert.equal(await height(), english);
    assert.match(await feedback.textContent(), /reflect light/);
    await dialog.locator('.go').tap();
    await dialog.locator('.language').tap();
    await shot('challenge-zh');
    for (const key of ['灯光照到书上', '光沿直线传播', '变大', '透明玻璃']) {
      const unanswered = await height();
      await answer(key);
      assert.equal(await height(), unanswered);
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
    // Three wrong predictions and no excursions to the stops still win.
    for (const [a, b, key] of [
      [0.712, 0.326, 1],
      [0.326, 0.744, 1],
      [0.744, 0.256, 0],
    ]) {
      await predict(key);
      await drag(lamp(a), lamp(b), undefined, true);
      await settle();
    }
    const replay = (await book())[0];
    assert.equal(replay.best, 3);
    assert.deepEqual(replay.last.stars, [true, false, false]);
    assert.deepEqual(replay.bestRun.stars, [true, true, true]);
    await wait(1460);
    await shot('1-goals-only');
    await resize(1180, 820, 'pageshow');
    assert(await page.locator('.finish').isVisible());
    await resize(1024, 768);
    await retry('**/assets/light/cut-disc.webp', 4, 2);
    // On short screens the tabs can sit beside the room only if the
    // whole left grip remains available, including the end of its rail.
    await press('nav button:nth-child(2)');
    for (const [w, h] of [
      [520, 379],
      [520, 325],
      [568, 320],
    ]) {
      await resize(w, h);
      await ready();
      for (const x of [30, 60, 90]) {
        const free = await page.evaluate(
          ([x, y]) => document.elementFromPoint(x, y) === document.querySelector('body>canvas'),
          map([x, 639])
        );
        assert(free, 'Lamp grip under a tab at ' + w + ' × ' + h);
      }
    }
    await tabs([
      [520, 379],
      [568, 320],
      [320, 700],
    ]);
    for (const [key, value] of Object.entries(prior))
      assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), value);
    console.log('Light verified all eight levels, bilingual cards, replay, retry and resize');
  },
  2
);
