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
    const sounds = new Set();
    page.on('request', (req) => {
      const clip = new URL(req.url()).pathname.split('/assets/audio/')[1];
      if (clip) sounds.add(clip);
    });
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
      assert.equal(await page.locator('nav img').count(), (n - 1) * 3);
      assert(
        await page.locator('nav img').evaluateAll((images) => images.every((i) => i.complete && i.naturalWidth > 0)),
        'Earlier stars should already be decoded on entry'
      );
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
    const checkResultRow = async (short) => {
      const row = await page.locator('.finish button').evaluateAll((items) =>
        items.map((b) => {
          const { left, top, width, height } = b.getBoundingClientRect();
          const hit = document.elementFromPoint(left + width / 2, top + height / 2);
          return { id: b.id, visible: width >= 44 && height >= 44 && b.contains(hit), left, right: left + width, top };
        })
      );
      assert.deepEqual(
        row.map((b) => b.id),
        short ? ['home', 'again', 'next'] : ['again', 'next']
      );
      assert(row.every((b, i) => b.visible && (!i || (b.left >= row[i - 1].right && b.top === row[0].top))));
      assert.equal(await page.locator('body > #home').count(), short ? 0 : 1);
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
        if (n === 1) {
          await checkResultRow(false);
          await resize(568, 320);
          await checkResultRow(true);
          await shot('1-result-short');
          await resize(844, 390);
          await checkResultRow(false);
          await resize(568, 320);
          await checkResultRow(true);
        }
        await press('#next');
        await page.locator('.finish').waitFor({ state: 'hidden' });
        if (n === 1) {
          assert.equal(await page.locator('body > #home, body > #again').count(), 2);
          await resize(1024, 768);
        }
      }
    };
    const predict = async (i, n = 2) => {
      await tapAt(607 + (i - (n - 1) / 2) * 148, 770);
      await wait(145);
    };
    const track =
      (x, y = 639, w = 316) =>
      (t) => [x + w * t, y];
    const lamp = (t) => [100 + 316 * t, 410.88 + 316 * 0.285 * t],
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
    // The same tap must leave the scene unchanged while asking, then
    // show a separate snapshot once the child has committed to a guess.
    const patch = async (x, y, w, h) =>
      page.locator('canvas').evaluate(
        (c, [x, y, w, h]) => {
          const ctx = c.getContext('2d'),
            m = ctx.getTransform();
          const data = ctx.getImageData(m.e + x * m.a, m.f + y * m.d, w * m.a, h * m.d).data;
          let light = 0;
          for (let i = 0; i < data.length; i += 4) light += data[i] + data[i + 1] + data[i + 2];
          return (light * 4) / (3 * data.length);
        },
        [x, y, w, h]
      );
    const sample = () => patch(750, 289, 145, 187);
    const asking = await sample();
    await page.touchscreen.tap(201, 34);
    await wait(480);
    assert(Math.abs((await sample()) - asking) < 3, 'The locked strip revealed a shadow');
    await shot('1-locked-strip');
    await drag(lamp(0.712), lamp(0.326), '1-locked');
    await wait(2500);
    await shot('1-waits-for-guess');
    await predict(0);
    const live = await sample();
    await page.touchscreen.tap(201, 34);
    await wait(480);
    assert(Math.abs((await sample()) - live) > 8, 'The unlocked strip did not show a preview');
    await shot('1-ghost');
    await wait(1850);
    // At 1.5×, the first find is centred at (308, 51). A touch 22px
    // below and to its right misses the old strip entirely.
    await resize(2304, 1400);
    await ready();
    const wide = await sample();
    await page.touchscreen.tap(330, 73);
    await wait(480);
    assert(Math.abs((await sample()) - wide) > 8, 'The enlarged find did not own its touch target');
    await shot('1-wide-ghost');
    await wait(1850);
    await resize(1024, 768);
    await ready();
    await drag(lamp(0.712), lamp(1), '1-rays');
    await wait(530);
    await shot('1-opposite');
    await drag(lamp(1), lamp(0));
    await wait(560);
    await shot('1-answer');
    await drag(lamp(0), lamp(0.326));
    await settle('1-hold');
    await predict(0);
    await drag(lamp(0.326), lamp(0.744));
    await settle();
    await predict(1);
    await drag(lamp(0.744), lamp(0.256));
    await settle();
    await finish(1);
    assert.deepEqual([...sounds].sort(), ['grip.wav', 'hop.wav', 'wake.wav', 'wrap.wav']);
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
    await predict(0);
    await drag(along(0.8312), along(0.4272));
    await settle();
    await finish(2);
    await start(3);
    await predict(1);
    await tapAt(60, 514);
    await wait(210);
    await shot('3-fixed-lamp');
    await drag(first(0.5903), first(1));
    await drag(second(0.025), second(0));
    await wait(600);
    await drag(first(1), first(0));
    await drag(second(0), second(1));
    await wait(600);
    await drag(first(0), first(0.4861), '3-post');
    await drag(second(1), second(0.3365), '3-wall');
    await settle();
    await predict(0);
    await drag(second(0.95), second(0.2219));
    await settle();
    await predict(0);
    await wait(6710);
    await shot('3-idle');
    await drag(first(0.132), first(0.8403));
    await drag(second(0.7937), second(0.23));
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
      if (!j) {
        await shot('4-still-on-edge');
        await drag(turn(1), turn(0));
        await wait(620);
      }
      await drag(turn(j ? 1 / 6 : 0), turn(position));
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
    await material(0);
    await material(1);
    await settle();
    const blank = await patch(740, 389, 135, 76);
    await shot('6-hidden');
    await predict(0, 3);
    assert(blank - (await patch(740, 389, 135, 76)) > 20, 'The screen must wait for the material prediction');
    await material(0);
    await material(1);
    await settle('6-glass-frost');
    await finish(6);
    await start(7);
    await predict(1);
    await drag([265, 390], [462, 526], '7-lamp', false, 2200);
    await settle('7-two-legs');
    await predict(1);
    await drag([525, 98], [445, 98]);
    await drag([445, 98], [535, 98]);
    await wait(600);
    await shot('7-blocked-reflection');
    await drag([535, 98], [593, 98]);
    await settle();
    await predict(1);
    await drag([300, 580], [390, 475]);
    await settle('7-again');
    await finish(7);
    await start(8);
    await predict(0);
    await drag([746, 399], [746, 557], '8-exposed', false, 3700);
    await settle('8-open');
    await shot('8-lamp-question');
    await predict(1);
    await page.touchscreen.tap(247, 34);
    await wait(360);
    await shot('8-lamp-preview');
    await wait(1830);
    await shot('8-lamp-marks');
    await drag([494, 431], [478, 472]);
    await wait(4520);
    await shot('8-both');
    await predict(1);
    await drag([173, 540], [425, 538]);
    await grip(true);
    await drag([870, 400], [870, 527], '8-last', false, 3670);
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
    for (const key of ['灯光照到书上', '物体挡住沿直线传播的光', '变大', '透明玻璃', '影子变高了', '一条细长的影子']) {
      const unanswered = await height();
      await answer(key);
      assert.equal(await height(), unanswered);
      await dialog.locator('.go').tap();
    }
    assert.match(await dialog.locator('h2').textContent(), /6 \/ 7/);
    const note = '两盏灯会有几个影子？';
    await dialog.locator('textarea').fill(note);
    await shot('question');
    const saved = await answers();
    assert.equal(saved.note, note);
    assert.equal(saved.first['light-L1'], 1);
    assert.equal(saved.solved.length, 7);
    await dialog.locator('.close').tap();
    await press('button[aria-label="Challenge"]');
    assert.equal(await dialog.locator('textarea').inputValue(), note);
    await dialog.locator('.review').tap();
    await answer('点亮的手电筒');
    assert.equal((await answers()).first['light-L1'], 1);
    await dialog.locator('.close').tap();
    await press('button[aria-label="Challenge"]');
    await dialog.locator('.go').tap();
    const homeTile = page.locator('[data-world="light"] .portal.pulse');
    await homeTile.waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-world="light"] .earned').count(), 24);
    await shot('after-cards-home');
    await homeTile.tap();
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
      [0.712, 0.326, 0],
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
    await resize(568, 320);
    await checkResultRow(true);
    await press('.finish #home');
    await homeTile.waitFor({ state: 'visible' });
    await homeTile.tap();
    await ready();
    await resize(1024, 768);
    await retry('**/assets/light/cut-disc.webp', 4, 2);
    // One uninterrupted, off-centre drag crosses both edges of the
    // window. Read the actual lift cue in the canvas after each hold.
    const hasLift = () =>
      page.locator('canvas').evaluate((canvas) => {
        const ctx = canvas.getContext('2d'),
          m = ctx.getTransform();
        const { data } = ctx.getImageData(m.e + 455 * m.a, m.f + 712 * m.d, 114 * m.a, 114 * m.d);
        let mint = 0;
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 1] > 202 && data[i + 2] > 150 && data[i + 1] - data[i] > 55) mint++;
        return mint > 20;
      });
    for (const [w, h, n, from, to] of [
      [1024, 768, 1, lamp(225 / 316), lamp(103 / 316)],
      [1024, 768, 3, first((294 - 124) / 288), first((626 / 2.56 - 124) / 288)],
      [1656, 962, 4, turn(1 / 6), turn(0.6)],
      [568, 320, 4, turn(1 / 6), turn(0.6)],
    ]) {
      await load(n);
      await resize(w, h);
      await ready();
      await predict(n === 4 ? 0 : 1, n === 4 ? 3 : 2);
      if (n === 4) await tapAt(105, 639);
      const offset = ([x, y], dx) => [x + dx + 6, y - 3];
      await finger('Start', offset(map(from), 0));
      for (const dx of [-13, -12, -11, 13, 12, 11]) {
        // Chrome can coalesce a touch move until the next display
        // frame. Advance our test clock only after real event delivery.
        const point = offset(map(to), dx);
        await page.evaluate(() => {
          window.lastTip = null;
          document.addEventListener(
            'pointermove',
            (e) => {
              window.lastTip = e.clientX;
            },
            { once: true }
          );
        });
        await finger('Move', point);
        await page.waitForFunction((x) => window.lastTip !== null && Math.abs(window.lastTip - x) < 0.01, point[0], {
          polling: 10,
        });
        await wait(1370);
        const lifted = await hasLift();
        const inside = Math.abs(dx) <= 12;
        if (n === 4 || lifted !== inside) await shot('band-' + n + '-' + w + '-' + dx);
        assert.equal(lifted, inside, `level ${n} at ${w} CSS px, finger offset ${dx}`);
      }
      await finger('End');
      await wait(1900);
      assert.equal(await hasLift(), false);
    }
    await resize(1024, 768);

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
