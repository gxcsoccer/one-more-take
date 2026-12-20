import assert from 'node:assert/strict';
import { worldPlay } from '../src/kit/world-play.mjs';

const world = process.argv[2] || 'heat';
assert(['heat', 'matter'].includes(world));

async function play({ page, base, load, record, wait, capture, tap, board, grip }) {
  // The new storage keys coexist with earlier scene books on the same device.
  const earlier = ['bath', 'ice', 'mail'].map((id) => 'omt.scene.' + id + '.v1');
  await page.goto(base);
  await page.evaluate((ids) => {
    for (const id of ids) localStorage.setItem(id, JSON.stringify({ v: 1, entries: [], marker: id }));
  }, earlier);
  await load();
  const { sw, finger, hold } = await board();
  const level = async (n, skip = 3400, pointer = page.touchscreen) => {
    const tab = 'nav button:nth-child(' + n + ')';
    await tap(tab, pointer);
    await page
      .locator('body:not([aria-busy]) ' + tab + '[aria-current="step"]')
      .waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(new URL(page.url()).searchParams.get('level'), String(n));
    await wait(skip);
  };
  const stroke = async (points) => {
    for (let k = 1; k < points.length; k++) {
      let a = points[k - 1],
        b = points[k];
      const frames = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 12);
      for (let i = k === 1 ? 0 : 1; i <= frames; i++) {
        const point = a.map((v, j) => v + ((b[j] - v) * i) / frames);
        await finger(i ? 'Move' : 'Start', point);
        await wait(39);
      }
    }
    await finger('End');
    await wait(220);
  };

  async function state(n) {
    const entry = (await record())[n - 1];
    assert.equal(entry?.best, 3, world + ' ' + n);
    assert.deepEqual(entry, { best: 3 });
    assert.equal(await page.locator('#next').isVisible(), true, 'missing next at ' + n);
    await capture(n + '-win');
    console.log(world, n, entry.best, 'stars');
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
      const top = async () => (await panel.locator('h2').boundingBox()).y;
      const y = await top();
      await tap(item);
      assert(Math.abs((await top()) - y) < 1, 'The question moved after ' + text);
    }
    await capture('question-first');
    await answer(wrong);
    assert(await panel.locator('.wrong').isVisible());
    const feedback = panel.locator('[role=status]');
    assert.match(await feedback.innerText(), world === 'heat' ? /heat of their own/ : /water level/);
    assert.doesNotMatch(await feedback.innerText(), /blanket|takes up space/i);
    assert.equal(await panel.locator('.go').count(), 0);
    await tap('.challenge .language');
    assert.match(await feedback.innerText(), /[一-龥]/);
    assert.doesNotMatch(await feedback.innerText(), /毯子|占着空间/);
    await capture('question-retry');
    await tap('.challenge .language');
    for (const [index, text] of correct.entries()) {
      if (index === 5 && world === 'heat') {
        assert(await panel.locator('canvas').isVisible());
        await capture('question-curve');
      }
      await answer(text);
      assert(await panel.locator('.right').isVisible(), String(text));
      assert((await feedback.innerText()).length > 0);
      if (index === 0) {
        assert.match(await feedback.innerText(), world === 'heat' ? /blanket/ : /takes up space/);
        await capture('question-right');
      }
      if (index === 4 && world === 'heat') {
        assert.match(await feedback.innerText(), /Most things expand/);
        await tap('.challenge .language');
        assert.match(await panel.locator('h2').innerText(), /玻璃罐/);
        assert.match(await feedback.innerText(), /大多数/);
        await tap('.challenge .language');
      }
      await tap('.challenge .go');
    }
    assert.match(await panel.locator('h2').textContent(), /5 \/ 6/);
    await panel.locator('textarea').fill(note);
    await capture('question-note');
    await tap('.challenge .close');
    await tap('#next');
    assert.equal(await panel.locator('textarea').inputValue(), note);
    await tap('.challenge .go');
    assert(!(await panel.isVisible()));
    assert(!(await page.locator('.finish').isVisible()));
    assert(await page.locator('nav button:first-child[aria-current="step"]').isVisible());
    assert.equal(await page.locator('nav img').count(), world === 'heat' ? 24 : 21);
    assert.equal(new URL(page.url()).searchParams.get('level'), '1');
    await capture('question-done');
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
    await sw([547, 266], [324, 284], 630, false);
    await capture('1-wood-hot');
    await sw([324, 284], [695, 284], 830);
    await capture('1-wood-cold');
    await sw([695, 284], [547, 266], 530);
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
    await state(1);
    await tap('#again');
    await page.waitForURL((url) => url.searchParams.get('level') === '1');
    await wait(104);
    assert(!(await page.locator('#next').isVisible()));
    await sw([578, 592], [525, 419], 552, false);
    await wait(12900);
    assert.deepEqual((await record())[0], { best: 3 });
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
    // The tip lands on the lower bend of this route.
    await sw([640, 335], [206, 232], 860);
    await wait(3900);
    await capture('forge-2-hot');
    await sw([206, 232], [814, 232], 830);
    await wait(12500);
    await capture('forge-2-last');
    await wait(11200);
    await state(2);
    await level(3);
    await capture('forge-3');
    await sw([322, 646], [379, 328]);
    await sw([692, 232], [286, 232]);
    await sw([286, 232], [420, 178]);
    await wait(8850);
    await capture('forge-3-mat');
    await wait(9500);
    await capture('forge-3-win');
    await state(3);

    await level(4);
    await capture('4-a');
    await sw([367, 656], [268, 386]);
    await wait(7650);
    await sw([519, 205], [310, 289]);
    await capture('4-insulated');
    await sw([310, 289], [798, 289]);
    await wait(2950);
    await capture('4-c');
    await wait(3900);
    await state(4);
    await level(5, 4120);
    await capture('5-a');
    for (const x of [183, 512, 841]) {
      await sw([x, 218], [x, 500]);
      await wait(420);
      await hold(x + 81, 343, 116);
    }
    await wait(2600);
    await capture('5-choose');
    assert.equal((await record())[4]?.best, undefined);
    await hold(512, 500, 135);
    await wait(1680);
    await state(5);
    await level(6);
    await capture('6-a');
    await hold(363, 224, 110);
    await wait(2500);
    await capture('6-closed');
    for (const x of [202, 822]) await hold(x, 354, 130);
    await hold(512, 515, 130);
    await wait(810);
    await capture('6-turn');
    for (const x of [202, 822]) await hold(x, 354, 130);
    await wait(5800);
    await state(6);
    await level(7, 4250);
    await capture('7-a');
    await hold(396, 223, 122);
    await grip(true);
    await hold(290, 438, 2450, '7-b', 4700, '7-crossing-held');
    await wait(650);
    await capture('7-thumb-held');
    await grip(false);
    await wait(750);
    await hold(513, 356, 1200, '7-jam');
    await hold(735, 222, 150);
    await hold(513, 545, 1360);
    await hold(243, 244, 145);
    await hold(513, 545, 3800, '7-widen', 3200, '7-through-held');
    await wait(1380);
    await capture('7-h');
    await sw([762, 316], [443, 301], 850);
    await wait(610);
    await hold(443, 580, 3900, '7-j', 2100, '7-k');
    await wait(2100);
    await capture('7-contract');
    await wait(3550);
    await capture('7-air');
    await hold(512, 588, 2180, '7-swell', 3600, '7-balloon');
    await wait(2100);
    await capture('7-shrink');
    await wait(5260);
    await state(7);
    await level(8);
    await capture('8-a');
    await hold(899, 216, 146);
    await sw([278, 606], [360, 401]);
    await wait(2600);
    await capture('8-melting');
    await wait(4200);
    await hold(877, 362, 140);
    await hold(146, 465, 4930, '8-d', 3190, '8-boiled');
    await wait(1250);
    await capture('8-separated');
    await sw([413, 520], [578, 401], 690);
    await wait(1750);
    await capture('8-leaving');
    await wait(4390);
    await capture('8-h');
    await wait(3400);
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
        const point = a.map((v, j) => v + ((b[j] - v) * i) / count);
        await finger(i ? 'Move' : 'Start', point);
        if (i) await wait(ms / count);
        if (shot && i === Math.ceil(count * 0.58)) await capture(shot + '-tilt');
      }
      if (shot) await capture(shot + '-flow');
      await wait(pause);
      await finger('End');
      await wait(80);
    };

    await wait(3030);
    await capture('m1start');
    for (const x of [231, 512, 793]) await hold(x, 151, 313, 'm1press' + x);
    await wait(760);
    await capture('m1compared');
    for (const x of [307, 512, 717]) {
      await sw([936, 154], [x, 364], 550);
      await wait(380);
      await capture('m1liquid' + x);
      await wait(976);
    }
    await sw([231, 151], [512, 364], 750, false);
    await wait(920);
    await capture('m1first');
    await sw([512, 151], [717, 364]);
    await sw([793, 151], [307, 364]);
    await wait(2540);
    await state(1);
    await level(2, 3680);
    await capture('m2a');
    const pours = [
      [[111, 387], [435, 305], 584],
      [[155, 408], [558, 427], 711],
      [[115, 352], [450, 264], 975],
    ];
    for (const [i, [grab, aim, ms]] of pours.entries()) {
      await tilt(grab, aim, 622, ms, 'm2-' + i);
      await wait(748);
      await capture('m2pause' + i);
      await tilt(grab, aim, 630, 2470, 'm2more' + i);
      await wait(i === 2 ? 2800 : 1380);
      await capture('m2after' + i);
    }
    await state(2);
    await level(3, 3620);
    await capture('m3a');
    await tilt([132, 273], [565, 350], 750, 1780, 'm3sample');
    await wait(920);
    await capture('m3short');
    await hold(132, 273, 152);
    await wait(580);
    await capture('m3return');
    await wait(1440);
    await tilt([73, 535], [415, 285], 750, 2080, 'm3f');
    await wait(1450);
    await capture('m3g');
    await hold(697, 395, 163);
    await wait(850);
    await capture('m3flow');
    await wait(2460);
    await capture('m3before');
    await sw([246, 285], [620, 306], 725);
    await wait(540);
    await capture('m3stone');
    await wait(3120);
    await state(3);
    await level(4);
    await capture('m4a');
    await tilt([512, 200], [614, 441], 970, 310, 'm4leak');
    await wait(370);
    await capture('m4bubbles');
    await sw([583, 443], [481, 510], 880);
    await wait(590);
    await capture('m4safe');
    await wait(650);
    await capture('m4transition');
    await wait(1550);
    await capture('m4fill');
    await hold(304, 137, 124);
    await wait(1550);
    await capture('m4clog');
    await hold(649, 208, 116);
    await wait(635);
    await capture('m4drain');
    await hold(649, 208, 105);
    await wait(448);
    await capture('m4pause');
    await hold(649, 208, 115);
    await wait(4960);
    await state(4);
    await level(5);
    await capture('m5a');
    await sw([158, 185], [158, 269], 510);
    await wait(565);
    await sw([856, 186], [856, 381], 730);
    await capture('m5water');
    await wait(1190);
    await tilt([158, 185], [158, 404], 960, 520, 'm5press');
    await wait(1480);
    await capture('m5crowd');
    await hold(313, 627, 133);
    await wait(320);
    await capture('m5spread');
    await wait(780);
    await capture('m5gas');
    await wait(4390);
    await state(5);
    await level(6);
    await capture('m6a');
    await sw([87, 444], [87, 519], 402);
    await wait(660);
    await hold(259, 410, 144);
    await wait(580);
    await capture('m6vent');
    for (let k = 1; k <= 5; k++) {
      await tilt([87, 444], [87, 518], 450, 128, k === 1 ? 'm6first' : '');
      await wait(436);
      await capture('m6stroke' + k);
    }
    await tilt([87, 444], [87, 518], 420, 182, 'm6full');
    await wait(740);
    await sw([940, 675], [348, 500], 680);
    await wait(650);
    await capture('m6compare');
    await sw([345, 512], [806, 346], 710);
    await wait(3560);
    await state(6);

    await level(7);
    await capture('m7a');
    await hold(69, 157, 781);
    for (const x of [793, 207, 512]) {
      await sw([x, 169], [874, 398], 620);
      await wait(486);
      await capture('m7gate' + x);
      await wait(862);
    }
    await sw([793, 169], [152, 510]);
    await wait(1230);
    await capture('m7rock');
    await wait(1560);
    await capture('m7ontray');
    await sw([207, 169], [395, 510]);
    await wait(823);
    await capture('m7ride');
    await wait(1940);
    await capture('m7cup');
    await sw([512, 169], [637, 506]);
    await wait(1080);
    await capture('m7box');
    await wait(3650);
    await state(7);
    await challenge(
      /no air inside the glass/,
      [
        /Air occupies space/,
        /Its shape changes/,
        /air in a room/,
        /air can be pushed in and/,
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

  assert.equal(
    await page.evaluate((name) => localStorage.getItem(name), 'omt.world.' + world + '.challenge.v1'),
    previous
  );
  console.log(world, 'all levels, stars, bilingual challenge, first try, note, reload');
}
await worldPlay(world, play);
