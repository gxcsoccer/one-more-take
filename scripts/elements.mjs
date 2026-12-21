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

  async function closeLevel(n) {
    const button = page.locator('#finish-experiment');
    assert.equal(await page.locator('#next').isVisible(), false, 'early panel at ' + n);
    assert.equal(await button.isVisible(), true, 'missing tick at ' + n);
    const box = await button.boundingBox();
    assert(box.width >= 44 && box.height >= 44);
    for (const id of ['home', 'again']) {
      const other = await page.locator('#' + id).boundingBox();
      assert(other && box.x + box.width <= other.x, 'finish overlaps ' + id);
    }
    await capture(n + '-goal');
    await tap('#finish-experiment');
    await wait(1410);
    assert.equal(await button.isVisible(), false);
  }
  async function state(n) {
    assert.equal((await record())[n - 1]?.best, undefined, 'score saved without a tap at ' + n);
    await closeLevel(n);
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
    await hold(196, 347, 1150, '1-wood-hot');
    await sw([512, 593], [465, 415], 720, false);
    await hold(196, 347, 439, '1-front', 783, '1-mid', 859, '1-melt');
    await wait(2600);
    await state(1);
    await tap('#again');
    await page.waitForURL((url) => url.searchParams.get('level') === '1');
    await wait(104);
    assert(!(await page.locator('#next').isVisible()));
    await sw([578, 592], [525, 419], 552, false);
    await hold(196, 347, 3300);
    await wait(1200);
    await closeLevel(1);
    assert.deepEqual((await record())[0], { best: 3 });
    await level(2);
    await capture('forge-2');
    await hold(116, 298, 1150, 'forge-2-missing');
    await sw([163, 365], [771, 365], 920);
    await capture('forge-2-wipe');
    const route = (y) =>
      stroke([
        [163, 365],
        [350, 365],
        [350, y],
        [611, y],
        [611, 365],
        [771, 365],
      ]);
    await route(232);
    await hold(116, 298, 1410, 'forge-2-long');
    await hold(470, 232, 110);
    await wait(515);
    await route(450);
    await capture('forge-2-path');
    await hold(116, 298, 646, 'forge-2-hot', 714, 'forge-2-times', 1610, 'forge-2-ice');
    await wait(1430);
    await state(2);
    await level(3);
    await capture('forge-3');
    await sw([656, 642], [378, 330]);
    await hold(116, 298, 1630, 'forge-3-metal');
    await wait(1410);
    await capture('forge-3-saved');
    await sw([325, 642], [378, 330], 606);
    await hold(116, 298, 1980, 'forge-3-mat');
    await wait(2080);
    await capture('forge-3-cool');
    await hold(116, 298, 2110);
    await wait(1370);
    await state(3);

    await level(4);
    await capture('4-a');
    // The clear cover passes sunlight. Keep this discovery after a
    // failed trial. The next pair is heated from the plates below.
    await sw([657, 656], [268, 386]);
    await hold(512, 247, 1040, '4-clear', 940, '4-retry');
    await hold(512, 364, 110);
    await sw([367, 656], [268, 386]);
    await hold(512, 247, 3030, '4-shade');
    await wait(170);
    await hold(512, 364, 110);
    await capture('4-stove');
    await sw([657, 656], [268, 386]);
    await hold(512, 467, 1210, '4-foil', 960);
    await hold(512, 364, 110);
    await sw([367, 656], [268, 386]);
    await hold(512, 467, 2990, '4-insulated');
    await wait(149);
    await capture('4-plates');
    await wait(1800);
    await state(4);
    await level(5, 3200);
    await capture('5-a');
    // Drag the dial itself onto the nail. It docks the sensing tip.
    await sw([131, 486], [190, 261], 760);
    await capture('5-nail');
    const dunk = async (x) => {
      await sw([x, 261], [528, 515], 680);
      await wait(2900);
    };
    const empty = async () => {
      await hold(269, 646, 114);
      await wait(783);
    };
    await sw([190, 261], [528, 511], 711);
    await capture('5-predict');
    await hold(743, 204, 110);
    await wait(2490);
    await capture('5-short');
    await hold(514, 261, 946, '5-occupied');
    assert.equal((await record())[4]?.best, undefined);
    await empty();
    await dunk(514);
    assert(await page.locator('#finish-experiment').isVisible());
    await capture('5-first-goal');
    await empty();
    await dunk(839);
    await capture('5-high');
    await hold(281, 461, 86);
    await capture('5-hold');
    await empty();
    await dunk(514);
    await state(5);
    await level(6);
    await capture('6-a');
    await hold(512, 515, 1350, '6-needs-water');
    await hold(136, 224, 1540);
    await hold(512, 515, 410, '6-unequal', 3010, '6-weighted');
    assert(!(await page.locator('#finish-experiment').isVisible()));
    await hold(512, 667, 106);
    await wait(1760);
    await hold(136, 224, 833);
    await hold(363, 224, 1167);
    await hold(590, 224, 1220);
    await capture('6-closed');
    await hold(512, 515, 1040, '6-turn');
    await wait(480);
    await capture('6-stopped');
    await hold(512, 515, 4010);
    await wait(1360);
    await state(6);
    await level(7, 4250);
    await capture('7-a');
    const proceed = async () => {
      await hold(933, 433, 109);
      await wait(310);
    };
    await grip(true);
    await hold(290, 438, 1350, '7-b', 2760, '7-crossing-held');
    await proceed();
    await capture('7-thumb-held');
    await grip(false);
    await wait(560);
    await capture('7-ring');
    await hold(513, 356, 944, '7-ball');
    await hold(513, 545, 1980, '7-jam');
    await hold(190, 555, 1190, '7-park');
    await hold(513, 545, 1080, '7-release');
    await wait(1570);
    await capture('7-through');
    await proceed();
    await hold(443, 580, 953, '7-missing');
    await sw([762, 316], [443, 301], 788);
    await wait(180);
    await capture('7-choose');
    await hold(359, 187, 96);
    await hold(512, 447, 1420, '7-j', 1540, '7-k');
    await hold(512, 589, 1150);
    await capture('7-contract');
    await proceed();
    await capture('7-air');
    await hold(512, 589, 940, '7-cold');
    await hold(262, 472, 116);
    await hold(512, 447, 1450, '7-swell', 1430, '7-balloon');
    await hold(512, 589, 805, '7-shrink', 1010);
    await wait(1320);
    await state(7);
    await level(8);
    await capture('8-a');
    await hold(146, 481, 1280, '8-no-bar');
    await sw([278, 606], [360, 401], 708);
    await hold(146, 481, 1320, '8-melt', 1100, '8-float');
    await wait(450);
    await capture('8-advance');
    await hold(502, 255, 132);
    await wait(217);
    await hold(146, 481, 1820, '8-rising', 1230, '8-boiled');
    await wait(460);
    await hold(502, 255, 117);
    await wait(219);
    await capture('8-loose');
    await wait(3740);
    await capture('8-bench');
    // First use the hot bare strip. Leave the tray in place to
    // freeze the water without a hold, then try the insulating mat.
    await sw([751, 611], [751, 482], 629);
    await wait(1790);
    await capture('8-leaving');
    await wait(8420);
    assert(await page.locator('#finish-experiment').isVisible());
    await capture('8-bare');
    await hold(502, 255, 119);
    await wait(258);
    await sw([413, 520], [578, 401], 610);
    await sw([751, 611], [751, 482], 629);
    await hold(751, 491, 2010, '8-ice', 1920, '8-lift');
    await wait(1360);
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
      if (shot.startsWith('m2more')) {
        await wait(985);
        await capture(shot + '-stream');
        await wait(pause - 985);
      } else await wait(pause);
      await finger('End');
      await wait(80);
    };

    // Play the two-second picture from a later stage with a real
    // reading in progress. It may neither score nor advance the lab.
    async function preview(i, name) {
      const before = await record();
      await page.touchscreen.tap(206 + i * 53, 34);
      await wait(1130);
      await capture(name);
      await wait(1010);
      assert.deepEqual(await record(), before);
    }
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
      [[115, 352], [450, 264], 2040],
    ];
    for (const [i, [grab, aim, ms]] of pours.entries()) {
      await tilt(grab, aim, 622, ms, 'm2-' + i);
      await wait(748);
      await capture('m2pause' + i);
      await tilt(grab, aim, 630, 4370, 'm2more' + i);
      await wait(i === 2 ? 2800 : 1380);
      await capture('m2after' + i);
    }
    await state(2);
    await level(3, 3620);
    await capture('m3a');
    await tilt([132, 273], [565, 350], 750, 2200, 'm3sample');
    await wait(920);
    await capture('m3short');
    await hold(73, 535, 150, 'm3wrong');
    await hold(132, 273, 152);
    await wait(580);
    await capture('m3return');
    await wait(1440);
    await tilt([73, 535], [415, 285], 750, 2500, 'm3f');
    await wait(1450);
    await capture('m3g');
    await hold(697, 395, 860, 'm3flow');
    await wait(890);
    await capture('m3stopped');
    await hold(697, 395, 2900, 'm3held');
    await wait(1520);
    await capture('m3before');
    await hold(246, 285, 138);
    await sw([246, 487], [620, 306], 725);
    await wait(1300);
    await capture('m3small');
    await preview(1, 'm3lift');
    assert.equal((await record())[2]?.best, undefined);
    await hold(620, 596, 130);
    await sw([246, 285], [620, 306], 725);
    await wait(540);
    await capture('m3stone');
    await wait(920);
    await capture('m3compare');

    await wait(2560);
    await state(3);
    await level(4);
    await capture('m4a');
    await tilt([512, 200], [643, 441], 970, 310, 'm4leak');
    await wait(370);
    await capture('m4bubbles');
    await sw([606, 406], [475, 155], 690);
    await wait(374);
    await capture('m4refill');
    await sw([512, 137], [512, 441], 750);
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
    await preview(0, 'm4look');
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
    await hold(69, 157, 430, 'm7tap', 864);
    for (const x of [793, 207, 512]) {
      await sw([x, 169], [874, 398], 620);
      await wait(486);
      await capture('m7gate' + x);
      await wait(862);
    }
    await sw([793, 169], [152, 510]);
    await wait(1230);
    await capture('m7rock');
    await wait(2040);
    await capture('m7ontray');
    await sw([207, 169], [395, 510]);
    await wait(823);
    await capture('m7ride');
    await wait(2510);
    await capture('m7cup');
    await sw([512, 169], [637, 506]);
    await wait(1080);
    await capture('m7box');
    await wait(2320);
    await capture('m7ready');
    assert.equal((await record())[6]?.best, undefined);

    await wait(2590);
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
