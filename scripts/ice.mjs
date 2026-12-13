import assert from 'node:assert/strict';
import { gameWait } from './game-time.mjs';

// Only real taps, drags and keys change the scene. Waiting on the scene
// clock keeps the same cues observable on a slower GPU.
export async function ice({ page, root, shot, phase, omt, drag }) {
  const game = gameWait(page);
  const priorBooks = () =>
    page.evaluate(() =>
      ['monster', 'blackout', 'wardrobe', 'bath', 'stunt', 'mail'].map((k) =>
        localStorage.getItem('omt.scene.' + k + '.v1')
      )
    );
  const wait = (expr) => game('(() => {const o=window.__omt;return o && (' + expr + ');})()');
  const ready = () => page.waitForFunction(() => window.__omt?.id === 'ice' && window.__omt.ready);
  const touch = (p) => page.touchscreen.tap(p.x, p.y);
  const frames = async (n) => {
    assert(await page.isVisible('#ice-camera .ice-seal:not(.earned)'));
    assert.equal(await omt('o.grips.friends.length'), n);
    assert.equal(await page.locator('#ice-camera .ice-strip i').count(), n);
  };
  const place = async (a, b) => {
    const p = await omt('o.grips.slots');
    await touch(p[a]);
    await touch(p[b]);
  };
  const light = async () => touch(await omt('o.grips.knob'));
  const expectBadges = async (count) => {
    const badges = page.locator('.guide button.guide-need');
    await badges.first().waitFor({ state: 'visible' });
    const sizes = await badges.evaluateAll((nodes) =>
      nodes.map((node) => {
        const { width, height, left, top, right, bottom } = node.getBoundingClientRect();
        const centre = document.elementFromPoint(left + width / 2, top + height / 2);
        const usable =
          width >= 44 &&
          height >= 44 &&
          left >= 0 &&
          top >= 0 &&
          right <= innerWidth &&
          bottom <= innerHeight &&
          node.contains(centre);
        return usable || { width, height, left, top, coveredBy: centre?.className };
      })
    );
    assert.deepEqual(sizes, Array(count).fill(true), 'All friends must have a clear, usable target');
  };
  const photo = async (reason) => {
    await wait("o.saved.phase==='photo'");
    assert.equal(await omt('o.log.at(-1).data.reason'), reason);
    await wait('o.age>.72');
    // Photographs must leave both trays readable, especially with three friends.
    const clear = await page.evaluate(() => {
      const o = window.__omt,
        slots = o.grips.slots;
      const trays = slots.slice(o.wave >= 5 ? -2 : -1);
      return [...document.querySelectorAll('#prints figure')].every((card) => {
        const b = card.getBoundingClientRect();
        if (
          document.querySelectorAll('#prints figure').length === 3 &&
          b.width < Math.min(innerHeight * 0.14, innerWidth * 0.097)
        )
          return false;
        return trays.every((t) => b.right < t.x - innerHeight * 0.093 || b.bottom < t.y - innerHeight * 0.05);
      });
    });
    assert(clear, 'A photograph hid the contents of a tray');
    assert(await omt('o.trayHeat.every(value=>value===0)'), 'A loose spoon retained a previous glow');
  };
  const next = async () => {
    await page.tap('#next');
    await phase('live');
  };
  const retry = async () => {
    await page.tap('#retry');
    await phase('live');
    assert.equal(await omt('o.cause'), null);
    assert(!(await page.isVisible('.guide-target.cause')));
  };
  const resume = async () => {
    const before = await omt('[o.log.length,o.saved.run]');
    await page.reload();
    await ready();
    assert.deepEqual(await omt('[o.saved.run]'), before.slice(1));
    assert(await omt('o.wave===o.saved.level&&o.grips.slots.length===o.saved.materials.length'));
    await page.tap('#go');
    assert.deepEqual(await omt('[o.log.length,o.saved.run]'), before);
  };
  const gift = async () => {
    await frames(3);
    assert.equal(await omt('o.saved.burns'), 0);
    assert.deepEqual(await omt('o.prize'), { embedded: true, visible: false, landed: false });
    await light();
    await wait("o.saved.phase==='burn'&&!o.prize.embedded&&o.prize.visible");
    assert(await page.isVisible('#ice-camera.rolling'));
    assert(!(await omt('o.prize.landed')));
    await wait("o.saved.phase==='reward'&&o.age>.55");
    assert.equal(await omt('o.log.at(-1).data.freed'), true);
    await shot('ice-release-' + (await omt('o.wave+1')));
    await wait("o.saved.phase==='reward' && o.prize.landed");
    assert.match(await page.textContent('.guide-line'), /又拿到一把勺子/);
    await phase('live');
    assert(await omt('o.saved.released'));
    await frames(3);
    assert.equal(await page.locator('#ice-camera i.exposed').count(), 1);
    if (await omt('o.wave===5')) {
      assert.match(await page.textContent('.guide-line'), /拆下/);
      await shot('134-ice-reuse-zh');
    }
    assert.equal(await omt('o.saved.burns'), 1);
    assert.deepEqual(await omt('o.prize'), { embedded: false, visible: true, landed: true });
  };
  await page.goto(root);
  const prior = await priorBooks();
  await page.waitForSelector('.slate-card.ice');
  if ((await page.getAttribute('html', 'lang')) !== 'en') await page.tap('#btn-lang');
  await page.tap('.slate-card.ice');
  await ready();
  assert.equal(await omt('o.saved'), null);
  for (const name of [
    'set',
    'queen',
    'duckling',
    'ice-block',
    'ice-block-spoon',
    'need-hot',
    'need-cold',
    'spoon-steel',
    'spoon-wood',
    'stove-single',
    'stove-double',
    'dial',
    'hob',
    'pipe',
    'joint',
    'tray',
    'rail',
    'pedestal',
    'photo',
  ]) {
    assert(await omt("o.art.loaded.includes('model:heat-" + name + "')"), 'Missing heat-' + name);
  }
  assert(await page.isVisible('#modal .controls'));
  assert.match(await page.textContent('#modal .controls'), /Drag a spoon/);
  assert(
    await page.evaluate(() => {
      const task = document.querySelector('#modal .sheet p');
      return (
        task.innerText.trim().split('\n').length === 3 &&
        getComputedStyle(task).fontSize === getComputedStyle(document.querySelector('#modal .controls')).fontSize
      );
    }),
    'Show the goal and full-size controls on the title card'
  );
  await shot('119-ice-story');
  await page.keyboard.press('Tab');
  assert.match(await page.textContent('#modal .controls'), /number keys/);
  await page.tap('#go');
  await wait('o.demo>3.4');
  await frames(1);
  assert.equal(await page.locator('#ice-camera .shooting').count(), 0);
  await shot('120-ice-melt');
  await wait('o.demo>5.55');
  await shot('121-ice-rewind');
  await phase('live');
  assert.deepEqual(await omt('[o.stats.done,o.stats.shots,o.log.length,o.saved.materials]'), [
    0,
    0,
    0,
    ['steel', 'steel', 'steel', 'wood'],
  ]);
  await frames(1);
  assert.equal(await omt('o.saved.burns'), 0);
  assert(await page.isVisible('#ice-invite svg'));
  await shot('121b-ice-stamp-rule');
  await page.tap('.shoot-pause');
  assert(await omt('o.paused'));
  await page.tap('.shoot-resume');
  await phase('live');
  const slots = await omt('o.grips.slots');
  await expectBadges(1);
  await page.tap('.guide button.guide-need');
  assert.match(await page.textContent('.guide-line'), /made of ice/);
  await touch(await omt('o.grips.burner'));
  assert.match(await page.textContent('.guide-line'), /Tap the flame/);
  const blank = { x: slots[0].x, y: slots[0].y - 117 };
  // Cancelling a selection on the bare table must not exchange the next spoon.
  const untouched = await omt('o.saved.materials');
  await touch(slots[3]);
  await touch(blank);
  await touch(slots[1]);
  assert.deepEqual(await omt('o.saved.materials'), untouched);
  await touch(slots[1]);
  await drag(slots[0], blank, 5);
  assert.equal(await omt('o.saved.parked'), 0);
  await light();
  assert.equal(await omt('o.stats.shots'), 0);
  await resume();
  await phase('live');
  assert.equal(await omt('o.saved.parked'), 0);
  await shot('135-ice-park');
  await touch(await omt('o.grips.gap'));
  assert.equal(await omt('o.saved.parked'), null);
  await drag({ x: slots[3].x + 15, y: slots[3].y + 8 }, slots[1], 5);
  assert.equal(await omt('o.saved.materials[1]'), 'wood');
  await light();
  assert.equal(await page.locator('#ice-camera.rolling .shooting').count(), 1);
  await photo('cold');
  assert(await page.isVisible('#ice-camera .ice-seal.earned'));
  await wait('o.age>1');
  assert.equal(await page.locator('#prints .ice-gold').count(), 1);
  assert.match(await page.textContent('#ice-clean'), /In one take/);
  assert(await page.isVisible('#ice-clean'));
  await shot('122-ice-protect');
  await page.tap('#redo');
  await phase('live');
  assert.equal(await omt('o.saved.materials[1]'), 'wood');
  assert(await page.isVisible('#next'));
  await place(1, 3);
  await light();
  assert(!(await page.isVisible('#next')));
  await photo('melt');
  assert(await page.isVisible('#ice-camera .ice-seal:not(.earned)'));
  assert.equal(await page.locator('#prints .ice-gold').count(), 0);
  assert(await page.isVisible('#ice-invite.missed svg'));
  assert.match(await page.textContent('#ice-invite'), /No gold this time/);
  assert.equal(await omt('o.saved.stamped[0]'), true);
  assert.deepEqual(await omt('o.cause'), { kind: 'spoon', index: 2 });
  assert(await page.isVisible('#next'));
  await retry();
  assert.match(await page.textContent('.guide-line'), /Keep the Ice Queen cool/);
  await next();
  await shot('122b-ice-two-choices');
  await place(4, 3);
  await light();
  await photo('blocked');
  await retry();
  await light();
  await photo('blocked');
  await game(() => document.querySelector('.guide-hand:not([hidden])'));
  assert(await page.isVisible('.guide-hand'));
  assert.deepEqual(await omt('o.cause'), { kind: 'spoon', index: 1 });
  assert(await page.isVisible('.guide-target.cause'));
  assert(!(await page.isVisible('#ice-invite')));
  await shot('123-ice-hint');
  await retry();
  assert.equal(await page.locator('.guide-key').count(), 0);
  await page.keyboard.press('Digit2');
  assert.deepEqual(await page.locator('.guide-key').allTextContents(), ['1', '2', '3', '4', '5']);
  await page.keyboard.press('Digit4');
  await page.keyboard.press('Space');
  await phase('shot');
  assert.equal(await page.locator('.guide-key').count(), 0);
  await resume();
  await photo('warm');
  assert.equal(await omt('o.stats.shots'), 5);
  assert.equal(await page.locator('#prints .ice-gold').count(), 0);
  assert.equal(await omt('o.saved.stamped[1]'), false);
  await touch(await omt('o.grips.friends[0]'));
  assert.match(await page.textContent('.guide-line'), /I’m free/);
  await page.tap('#next');
  await wait('o.demo>3.85');
  await shot('132-ice-fixed-pipe');
  await phase('live');
  assert.equal(await omt('o.stats.shots'), 5);
  await expectBadges(2);
  assert(await page.isVisible('#ice-notes'));
  assert.match(await page.textContent('#ice-notes'), /swap two spoons.+Pipes stay put/);
  await frames(2);
  await shot('123b-ice-crossing-notes');
  await resume();
  await phase('live');
  assert(await page.isVisible('#ice-notes'));
  assert.equal(await omt('o.saved.burns'), 0);
  await frames(2);
  const board = await omt('o.saved.materials');
  await touch(await omt('o.grips.tubes[1]'));
  assert.match(await page.textContent('.guide-line'), /Pipes/);
  assert(!(await page.isVisible('#ice-notes')));
  assert.equal(await omt('o.saved.crossingNotes'), undefined);
  assert.deepEqual(await omt('o.saved.materials'), board);
  await touch(await omt('o.grips.friends[0]'));
  assert.match(await page.textContent('.guide-line'), /Warm my ice/);
  await place(0, 2);
  await light();
  await photo('melt');
  assert.equal(await page.locator('.guide-target.cause:visible').count(), 2);
  assert.deepEqual(await omt('o.causes.map(f=>f.actor)'), [1, 0]);
  assert.match(await page.textContent('.guide-line'), /Queen.+duck|女王.+小鸭/);
  await shot('123c-ice-both-branches');
  await retry();
  await place(3, 4);
  await light();
  await wait('o.age>3');
  const fixed = await omt('o.saved.materials');
  await place(3, 4);
  assert.deepEqual(await omt('o.saved.materials'), fixed);
  await photo('both');
  assert.equal(await page.locator('#prints .safe').count(), 2);
  await page.tap('#btn-lang');
  assert.equal(await page.getAttribute('html', 'lang'), 'zh-CN');
  assert.match(await page.textContent('.guide-line'), /良导体.+不良导体/);
  await shot('124-ice-junction-zh');
  await page.tap('#next');
  await wait('o.demo>3.2');
  await shot('133-ice-fuel-zh');
  await wait('o.demo>4.85');
  assert.match(await page.textContent('.guide-line'), /火灭了/);
  await phase('live');
  assert.equal(await omt('o.stats.shots'), 7);
  assert.match(await page.textContent('.guide-line'), /走近路/);
  await light();
  await photo('detour');
  assert.match(await page.textContent('.guide-line'), /路太长/);
  assert.equal(await omt('o.cause.kind'), 'path');
  await shot('125-ice-long-way-zh');
  await retry();
  await place(2, 5);
  await light();
  await photo('warm');
  assert.deepEqual(await omt('o.hits'), [true]);
  assert.match(await page.textContent('.guide-line'), /走近路，热到得快/);
  await next();
  await place(1, 3);
  await place(4, 6);
  await light();
  await photo('both');
  await next();

  const locked = await omt('o.saved.materials');
  const sixth = await omt('o.grips.slots');
  await drag(sixth.at(-1), sixth[0], 4);
  await drag(sixth[0], sixth.at(-1), 4);
  assert.equal(await omt('o.saved.parked'), null);
  assert.deepEqual(await omt('o.saved.materials'), locked);
  await place(4, 2);
  await place(3, 1);
  await gift();
  await resume();
  await phase('live');
  assert(await omt('o.saved.released'));
  await frames(3);
  await place(1, 4);
  await place(2, 5);
  await place(8, 6);
  await light();
  await photo('both');
  assert(await omt('o.saved.stamped[5]'));
  await next();
  await place(0, 6);
  await place(5, 7);
  await gift();
  await place(1, 0);
  await place(6, 2);
  await place(7, 3);
  await place(9, 4);
  await light();
  await photo('both');
  await next();
  await expectBadges(3);
  await wait('o.age>.6');
  await shot('137-ice-frozen-zh');
  await touch(await omt('o.grips.friends[1]'));
  assert.match(await page.textContent('.guide-line'), /拿到勺子/);
  await place(5, 2);
  await place(1, 3);
  await gift();
  await place(2, 4);
  await place(3, 5);
  await place(8, 6);
  await light();
  await wait('o.age>2.98');
  await shot('132b-ice-near-miss-zh');
  await wait("o.age>5.2 && o.saved.phase==='burn'");
  await shot('132c-ice-hairpin-zh');
  await photo('both');
  assert.equal(await omt('o.saved.phase'), 'photo');
  await wait('o.age>=2.12');
  assert(await page.isVisible('#ice-film.celebrating'));
  assert.match(await page.textContent('.guide-line'), /谢幕/);
  await shot('136a-ice-bow-zh');
  await wait('o.age>=3.2');
  await shot('136-ice-final-zh');
  assert(await omt('o.saved.stamped[7]'));
  assert.equal(await page.locator('#prints > .ice-gold').count(), 1);
  assert(await page.isVisible('#ice-replay'));
  await page.tap('#ice-replay');
  await phase('live');
  await frames(3);
  assert.equal(await omt('o.wave'), 7);
  assert.equal(await omt('o.saved.released'), false);
  assert(await omt('o.saved.stamped[7]'));
  await wait('o.age>.55');
  await shot('136b-ice-retake-zh');
  await page.tap('#next');
  await wait("o.saved.phase==='album'&&document.querySelectorAll('.ice-print').length===8");
  assert.deepEqual(await omt('[o.stats.done,o.stats.shots,o.stats.misses]'), [8, 16, 5]);
  await resume();
  await page.waitForSelector('.ice-print');
  await wait("!document.querySelector('#prints').getAnimations({subtree:true}).some(a=>a.playState==='running')");
  assert.equal(await page.locator('.ice-print').count(), 8);
  assert.equal(await page.locator('.ice-idea strong').count(), 3);
  assert.match(await page.textContent('#ice-glow'), /不会这样发光/);
  assert.equal(await page.locator('.ice-print .ice-gold').count(), 5);
  await shot('126-ice-album-zh');
  const playBuffer = () =>
    page.evaluate(() => {
      const { width, height } = document.querySelector('#stage canvas');
      return [width, height, window.__omt.pixelRatio];
    });
  const beforeEnlargement = await playBuffer();
  await page.locator('.ice-print').nth(7).tap();
  assert.equal(await omt('o.saved.phase'), 'album');
  assert.equal(await page.locator('#ice-preview[open] canvas').count(), 3);
  const sizes = await page
    .locator('#ice-preview[open] canvas')
    .evaluateAll((cards) => cards.map(({ width, height }) => [width, height]));
  assert(
    sizes.every(([w, h]) => w === h && w >= 640),
    'Close-ups need sharp square prints, got ' + JSON.stringify(sizes)
  );
  assert.deepEqual(await playBuffer(), beforeEnlargement, 'The camera must restore the game resolution');
  assert(await page.isVisible('#ice-preview .ice-gold'));
  await shot('138-ice-preview-zh');
  await page.tap('#ice-cancel');
  assert.equal(await page.locator('.ice-print').count(), 8);
  await page.locator('.ice-print').nth(2).tap();
  await page.tap('#ice-reshoot');
  await phase('live');
  assert.equal(await omt('o.wave'), 2);
  assert.match(await page.textContent('#next'), /相册/);
  await page.tap('#next');
  await page.tap('#finish');
  await phase('wrap');
  await page.tap('#notebook summary');
  assert.equal(await page.locator('#notebook tbody tr').count(), 16);
  await shot('127-ice-log-zh');
  await page.tap('#press');
  for (const [i, topic] of ['hot', 'fast', 'short'].entries()) {
    await page.waitForSelector('.opts button');
    const answer = await omt('o.quizAnswer');
    if (i === 0)
      assert.match(await page.locator('.opts button').nth(answer).textContent(), /从较热的炉子传向较冷的勺子/);
    if (i === 2) assert.match(await page.textContent('.opts'), /两只同时/);
    if (i === 1) {
      await page.tap('.opts button[data-i="' + ((answer + 1) % 4) + '"]');
      await game(() => window.__omt.interview?.state === 'retry');
      await page.waitForSelector('.observation:not([hidden])');
      assert.equal(await omt('o.interview.photos'), 1);
      assert.equal(await page.textContent('.press-back'), '回到片场');
      assert(
        await page
          .locator('.speech b, .press-back')
          .evaluateAll(
            (labels) =>
              labels.length === 2 && labels.every((label) => parseFloat(getComputedStyle(label).fontSize) >= 16)
          )
      );
      await shot('128-ice-interview-zh');
    }
    await page.tap('.opts button[data-i="' + answer + '"]');
    await game(() => window.__omt.interview?.state === 'photo');
    assert.deepEqual(await omt('[o.interview.trial.topic,o.interview.photos]'), [topic, i + 1]);
    await wait("!document.querySelector('#interview').getAnimations({subtree:true}).some(a=>a.playState==='running')");
    if (i === 0) await shot('129-ice-direction-zh');
    if (i === 2) await shot('130-ice-distance-zh');
    await page.tap('#interview #go');
  }
  await phase('wrap');
  await resume();
  await phase('wrap');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.newspaper img')].filter((p) => p.naturalWidth === 448).length === 3
  );
  assert.equal(await omt('o.stats.right'), 2);
  assert.doesNotMatch(await page.textContent('.wrap-lead p'), /小记者/);
  assert.equal(await page.locator('.newspaper .ice-findings span').count(), 3);
  await shot('131-ice-paper-zh');
  await page.tap('.read-paper');
  assert(await page.isHidden('.wrap-lead h1'));
  assert(await page.isVisible('.reading .ice-findings'));
  await shot('139-ice-findings-zh');
  await page.tap('.read-paper');
  assert(await page.isVisible('.wrap-lead h1'));
  const captionsFit = () =>
    page.evaluate(() => {
      const labels = [...document.querySelectorAll('.newspaper .photo-fact')];
      const facts = [...document.querySelectorAll('.ice-findings span')];
      return (
        labels.length === 3 &&
        facts.length === 3 &&
        [...labels, ...facts].every(
          (label) => label.scrollWidth <= label.clientWidth + 1 && parseFloat(getComputedStyle(label).fontSize) >= 16
        )
      );
    });
  assert(await captionsFit(), 'Chinese photo captions must fit their columns');
  await page.tap('#btn-lang');
  assert(await captionsFit(), 'English photo captions must fit their columns');
  await page.tap('#btn-lang');
  assert.deepEqual(await priorBooks(), prior);
  await page.tap('#again');
  await page.tap('#watch');
  await phase('live');
  assert.deepEqual(await omt('[o.stats.done,o.log.length,o.stats.shots]'), [0, 0, 0]);
  console.log(
    'Ice ok, full demonstration, double miss, eight rescues, three spoon releases, album, reload, press and replay'
  );
}
