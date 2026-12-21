// Capture seven pictures per language (fourteen in all) with the visible controls.
// In CI, stepFilm advances 1/30 s per simulation tick during waits and checks
// each tick, skipping intermediate paints. Run without CI or OMT_HAT_CLOCK
// to check real-time pacing and the animation between those pictures.
import assert from 'node:assert/strict';
import { filmWait, gameWait } from './game-time.mjs';

export async function hat(context) {
  for (const language of ['en', 'zh-CN']) await shoot(context, language);
}

async function shoot({ page, root, shot, phase, omt }, language) {
  const sampled = !!process.env.CI || process.env.OMT_HAT_CLOCK === '1';
  const wait = sampled ? filmWait(page) : gameWait(page);
  const frame = async (name) => {
    if (sampled) {
      console.log('Hat:', name, Math.round(await omt('o.seconds')), 'game seconds');
      await page.evaluate(() => new Promise(requestAnimationFrame));
    }
    await shot(language === 'en' ? name : name.replace('hat-', 'hat-zh-'));
  };
  const mode = (m) => wait((v) => window.__omt.stage.mode === v, m);
  const leg = (m) => wait((v) => window.__omt.stage.leg === v, m);
  const after = async (delta) => wait((t) => window.__omt.seconds >= t, (await omt('o.seconds')) + delta);
  const ready = async () => {
    await page.waitForFunction(
      () =>
        window.__omt?.id === 'hat' &&
        window.__omt.ready &&
        getComputedStyle(document.body, '::before').visibility === 'hidden',
      null,
      { timeout: 90000 }
    );
    assert.equal(await page.getAttribute('html', 'lang'), language);
    if (!(await omt('o.stats.done')) && (await omt('o.phase')) === 'live') {
      assert.equal(await page.locator('#modal').isVisible(), false);
      assert.equal(await page.locator('#caption').textContent(), '');
      return;
    }
    assert.equal(await omt('o.phase'), 'intro');
    assert.equal(await page.locator('#modal #restart').isVisible(), !!(await omt('o.saved')));
    await page.locator('#modal #go').tap();
  };
  const tap = async (where) => {
    const p = await omt('o.grips.' + where);
    await page.touchscreen.tap(p.x, p.y);
  };
  const next = async (mode, reel, done) => {
    await wait(() => window.__omt.stage.arrow);
    await after(0.59);
    assert(await omt('o.pose.arrow && o.grips.slate'));
    // Pause on release, before the next paint. Inspect the checkpoint in
    // this event too, so a later animation tick cannot mask a stale save.
    const snapshot = await page.evaluateHandle((sampled) => {
      const result = {};
      window.addEventListener(
        'pointerup',
        () => {
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
          const o = window.__omt;
          Object.assign(result, { mode: o.stage.mode, reel: o.saved.reel, paused: o.paused, done: o.stats.done });
          // On a slow GPU the reporter can already be under the finger
          // when Chrome delivers the compatibility click on this touch.
          if (sampled && o.stage.mode === 'press') o.stepFilm();
        },
        { once: true }
      );
      return result;
    }, sampled);
    await tap('clap');
    const paused = mode !== 'press'; // Escape is inactive in the interview.
    assert.deepEqual(await snapshot.jsonValue(), { mode, reel, paused, done });
    await snapshot.dispose();
    if (paused) await page.locator('.shoot-resume').tap();
  };
  async function drop(from, to) {
    await wait(() => window.__omt.stage.available);
    const { x, y } = await omt('o.grips.' + from);
    const end = await omt('o.grips.' + to);
    await page.mouse.move(x, y);
    await page.mouse.down();
    try {
      await page.mouse.move(end.x, end.y, { steps: 6 });
    } finally {
      await page.mouse.up();
    }
    assert.equal(await omt('o.stage.held'), 0);
  }
  const cross = async (from) => {
    if (from === 'cold') {
      // In the real take the child chooses both a power and a prop.
      assert.deepEqual(await omt('o.stage.lit'), ['pool', 'piston', 'air']);
      await tap('pool');
      assert.equal(await omt('o.stage.applied'), undefined);
      await tap('cold');
      assert.equal(await omt('o.stage.selected'), -1);
      assert.equal(await omt('o.pose.s.water'), 20);
    }
    await tap('pool');
    await mode('ice');
    await after(1.1);
    assert.equal(await omt('o.stage.mode'), 'ice');
    assert.equal(await omt('o.stage.liquid'), 0);
    assert.equal(await omt('o.saved.opening.step'), 'ice');
    await tap('duck');
    await mode('walk');
  };
  const lift = async () => {
    await wait(() => window.__omt.stage.available);
    if (await omt('o.stage.final')) {
      assert.deepEqual(await omt('o.stage.lit'), ['pool', 'piston', 'air']);
      assert.equal(await omt('o.stage.cue'), -1);
      await tap('piston');
      assert.equal(await omt('o.stage.applied'), undefined);
      await drop('cold', 'piston');
    } else await tap('piston');
    await wait(() => window.__omt.stage.closeUp > 0.95);
    assert.equal(await omt('o.pose.open'), 0);
    await mode('unlock');
    assert.equal(await omt('o.pose.s.fits'), true);
    await wait(() => window.__omt.pose.fall > 9.9);
    assert.equal(await omt('o.pose.open'), 0);
    await drop('heat', 'air');
    await mode('leap');
    await wait(() => window.__omt.pose.sink > 0.95);
    await mode('bow');
    await wait(() => window.__omt.pose.prize === 1 && window.__omt.pose.bow > 0.97);
  };
  await page.goto(root);
  await page.locator('.slate-card[data-scene="hat"]').waitFor();
  if ((await page.getAttribute('html', 'lang')) !== language) await page.locator('#btn-lang').tap();
  const previous = () =>
    page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('omt.scene.') && !k.startsWith('omt.scene.hat.'))
        .sort()
        .map((k) => [k, localStorage.getItem(k)])
    );
  const books = await previous();
  await page.locator('.slate-card[data-scene="hat"]').tap();
  await ready();
  await mode('pool');
  for (const name of ['gauge-ring', 'thermo', 'whiskers', 'lift', 'rostrum', 'clock', 'ice', 'water']) {
    assert((await omt('o.art.loaded')).includes('model:hat-' + name), name);
  }
  // A dropped pack stays. Only the child's tap sends the duck out
  // over the remaining water. The close-up and rescue run in real time.
  await tap('piston');
  assert.equal(await omt('o.stage.mode'), 'pool');
  assert.equal(await omt('o.pose.s.ball'), 20);
  await drop('cold', 'pool');
  await wait(() => window.__omt.pose.s.water === 0);
  assert.equal(await omt('o.stage.liquid'), 130);
  await wait(() => window.__omt.stage.liquid <= 72);
  assert.equal(await omt('o.stage.applied'), -1);
  assert.equal(await omt('o.stage.fault'), undefined);
  await tap('duck');
  assert.equal(await omt('o.stage.fault'), 'wet');
  assert.equal(await omt('o.pose.s.water'), 0);
  const left = await omt('o.stage.liquid');
  assert(left > 0 && left <= 72);
  await page.waitForFunction(() => window.__omt.stage.failureAge >= 1.32);
  assert.equal(await omt('o.stage.liquid'), left);
  await page.waitForFunction(() => window.__omt.stage.rescueAge >= 0.5);
  assert.equal(await omt('o.stage.liquid'), left);
  await page.waitForFunction(() => window.__omt.stage.available);
  await cross('pool');
  assert.equal(await omt('o.stage.liquid'), 0);
  await lift();
  await wait(() => window.__omt.stage.arrow);
  await after(0.55);
  await frame('hat-slate');
  await next('reset', 'take', 0);
  await mode('pool');
  assert.equal(await omt('o.stage.final'), true);
  assert.equal(await omt('o.pose.s.ice'), 0);
  assert.equal(await omt('o.pose.timer'), 0);
  await cross('cold');
  assert.equal(await omt('o.stage.misses'), 0);
  const run = await omt('o.saved.run');
  assert.equal(await omt('o.saved.opening.step'), 'piston');
  await page.reload();
  await ready();
  await mode('piston');
  assert.equal(await omt('o.saved.run'), run);
  assert.equal(await omt('o.pose.s.ice'), 1);
  assert.equal(await omt('o.stage.final'), true);
  await lift();
  await wait(() => window.__omt.stage.arrow);
  assert.equal(await omt('o.pose.earned'), await omt('o.stage.lamps'));
  await after(0.53);
  assert.equal(await omt('o.stage.misses'), 0);
  await frame('hat-crown');
  await next('change', 'return', 1);
  assert.equal(await omt("o.log.filter(e=>e.shot==='cross' && e.kind==='take').length"), 1);
  assert.equal(await omt("o.log.filter(e=>e.shot==='cross' && e.kind==='got-shot').length"), 1);
  await mode('return');
  await leg('grip');
  assert.equal(await omt('o.saved.reel'), 'return');
  await frame('hat-return');
  assert.deepEqual(await omt('o.stage.lit'), ['ring']);
  await tap('key');
  await tap('heat');
  assert.equal(await omt('o.stage.applied'), undefined);
  await tap('ring');
  await leg('melt');
  assert.deepEqual(await omt('o.stage.lit'), ['key']);
  await tap('heat');
  await leg('boil');
  async function returnHome(filming) {
    assert.equal(await omt('o.pose.s.ice'), 1);
    if (filming) await drop('heat', 'pool');
    else {
      assert.deepEqual(await omt('o.stage.lit'), ['pool']);
      await tap('pool');
    }
    await wait(() => window.__omt.pose.s.water === 100);
    assert.equal(await omt('o.stage.closeUp'), 1);
    assert.equal(await omt('o.stage.liquid'), 130);
    await wait(() => window.__omt.stage.liquid <= 128);
    assert.equal(await omt('o.pose.s.water'), 100);
    await leg('sail');
    assert.equal(await omt('o.pose.s.water'), 100);
    assert.equal(await omt('o.stage.liquid'), 126);
    assert((await omt('o.pose.s.steam')) * 130 >= 4);
    await leg('lower');
    if (filming) {
      await tap('cold');
      await tap('air');
    } else await tap('air');
    await leg('home');
    await wait(() => window.__omt.stage.arrow);
    assert.equal(await omt('o.pose.bow'), 1);
    if (filming) await next('plan', 'plan', 2);
    else await next('change', 'homeTake', 1);
  }
  await returnHome(false);
  await mode('ready');
  await after(0.71);
  assert.equal(await omt('o.saved.reel'), 'homeTake');
  await mode('return');
  await after(1.12);
  assert(await omt('o.stage.running && !o.pose.point'));
  assert.deepEqual(await omt('o.stage.lit'), ['ring', 'key', 'pool', 'air']);
  await tap('key');
  assert.equal(await omt('o.stage.applied'), undefined);
  await tap('heat');
  assert.equal(await omt('o.stage.selected'), 1);
  await tap('key');
  await leg('slip');
  await after(1.37);
  assert((await omt('o.pose.slip')) > 0.96);
  await leg('grip');
  assert.equal(await omt('o.stage.recovered'), true);
  await drop('cold', 'ring');
  await leg('release');
  assert.equal(await omt('o.saved.home.step'), 'release');
  await page.reload();
  await ready();
  await mode('return');
  await after(0.35);
  assert.equal(await omt('o.saved.run'), run);
  assert.equal(await omt('o.stage.leg'), 'release');
  assert.equal(await omt('o.stage.misses'), 1);
  assert.equal(await omt('o.stage.jacket'), 0);
  await tap('key');
  await leg('boil');
  await returnHome(true);
  assert.equal(await omt("o.log.filter(e=>e.shot==='return' && e.kind==='take').length"), 1);
  assert.equal(await omt("o.log.find(e=>e.shot==='return' && e.kind==='got-shot').data.misses"), 1);
  assert.equal(await omt('o.saved.home'), undefined);
  // The last stage frame can remain on the HUD canvas after a failed run.
  // Keep the whole layer behind the board, including during fast playback.
  const effects = page.locator('.hat-particles');
  const onBoard = async () => {
    await mode('plan');
    assert.equal(await effects.isVisible(), false, 'no prop labels on the plan');
  };
  assert.equal(await omt('o.saved.reel'), 'plan');
  assert.equal(await omt('o.stats.done'), 2);
  await onBoard();
  assert((await omt('o.stage.homeScore')) > 0);
  const stamp = async (part, dir) => {
    await page.locator('.hat-ink[data-dir="' + dir + '"]').tap();
    await page.locator('.hat-subject[data-part="' + part + '"]').tap();
  };
  const questions = page.locator('.hat-subject.empty:not(.alternative) .hat-stamp');
  assert(
    await questions.evaluateAll(
      (stamps) =>
        stamps.length === 9 &&
        stamps.every((s) => {
          const box = s.getBoundingClientRect();
          return (
            box.width >= 64 && box.height >= 64 && box.bottom <= s.nextElementSibling.getBoundingClientRect().top
          );
        })
    )
  );
  const pencil = await page.locator('.hat-ink[data-dir="1"]').boundingBox();
  const board = await page.locator('.hat-paper').boundingBox();
  await page.mouse.move(pencil.x + pencil.width / 2, pencil.y + pencil.height / 2);
  await page.mouse.down();
  await page.mouse.move(board.x + board.width * 0.6, board.y + board.height * 0.378, { steps: 3 });
  const spring = await page.evaluateHandle(() => {
    const feedback = { returned: false, pulsed: false };
    document.addEventListener(
      'pointerup',
      () => {
        feedback.returned = !!document.querySelector('.hat-pencil.spring:not([hidden])');
        feedback.pulsed = document.querySelectorAll('.hat-stamp.missing').length === 1;
      },
      { once: true }
    );
    return feedback;
  });
  await page.mouse.up();
  assert.deepEqual(await spring.jsonValue(), { returned: true, pulsed: true });
  await spring.dispose();
  assert.deepEqual(await omt('o.stage.plan'), []);
  await stamp(2, 1);
  await page.reload();
  await ready();
  await onBoard();
  assert.deepEqual(await omt('o.saved.plan.map(m=>m.part)'), [2]);
  assert.equal(await omt('o.saved.run'), run);
  assert.equal(await omt("o.log.filter(e=>e.kind==='got-shot' && e.shot==='return').length"), 1);
  await stamp(3, -1);
  await stamp(1, 1);
  assert.equal(await page.locator('.hat-roll').getAttribute('data-incomplete'), 'true');
  // Read both animations on the click itself, even if software rendering
  // takes longer than the wobble before Playwright can poll the next frame.
  const feedback = await page.evaluateHandle(() => {
    const visible = { roll: false, blink: false };
    document.addEventListener(
      'click',
      () => {
        visible.roll = document.querySelector('.hat-roll').getAnimations().length > 0;
        const empty = [...document.querySelectorAll('.hat-slip.empty')];
        visible.blink = empty.length > 0 && empty.every((n) => n.getAnimations().length > 0);
      },
      { once: true }
    );
    return visible;
  });
  await page.locator('.hat-roll').tap();
  await onBoard();
  assert.deepEqual(await feedback.jsonValue(), { roll: true, blink: true });
  await feedback.dispose();
  assert.equal(await page.locator('.hat-slip.empty.first-gap').innerText(), '4');
  assert((await page.locator('.hat-stamp.missing').count()) > 0);
  await stamp(4, -1);
  await stamp(0, 1);
  await stamp(0, 1);
  assert.deepEqual(await omt('o.stage.plan.map(m=>m.part)'), [2, 3, 1, 0]);
  assert.equal(await page.locator('.hat-roll').getAttribute('data-incomplete'), 'true');
  await stamp(5, -1);
  await stamp(6, 1);
  await stamp(7, 1);
  await stamp(8, -1);
  const marks = await omt('o.stage.plan');
  await page.locator('.hat-roll').tap();
  await mode('flop');
  await onBoard();
  assert.deepEqual(await omt('o.stage.plan'), marks);
  assert.equal(await omt('o.stage.failed'), 2);
  assert.equal(await page.locator('.hat-paper .failed').count(), 2);
  const strip = page.locator('.hat-order');
  await strip.locator('[data-ticket="0"]').dragTo(strip.locator('[data-ticket="3"]'));
  assert.deepEqual(await omt('o.stage.plan.map(m=>m.part)'), [3, 1, 0, 2, 5, 6, 7, 8]);
  await frame('hat-plan');
  await page.locator('.hat-roll').tap();
  await mode('cross');
  assert(await effects.isVisible(), 'stage readings return with the action');
  await mode('return');
  await leg('boil');
  await leg('sail');
  await leg('home');
  await next('press', 'press', 3);
  await phase('quiz');
  assert.equal(await omt('o.interview.state'), 'asking', 'the clapper must never answer a reporter');
  assert.equal(await omt('o.interview.attempts'), 0);
  assert.equal(await omt('o.stats.done'), 3);
  assert.equal(await omt('o.stage.takes'), 2);
  for (let n = 0; n < 3; n++) {
    const state = (want) => wait((v) => window.__omt.interview?.state === v, want);
    const pick = (i) => page.locator('#interview .opts [data-i="' + i + '"]').tap();
    await state('asking');
    if (!n) {
      await pick(((await omt('o.quizAnswer')) + 1) % 4);
      await state('acting');
      assert.equal(await page.locator('#interview .opts button:enabled').count(), 0);
      assert.equal(await page.locator('#interview .opts button:not(.selected) i').first().textContent(), '…');
      await state('retry');
      assert(await page.locator('#interview button.wrong').isDisabled());
      await page.reload();
      await ready();
      await state('retry');
      const crossed = page.locator('#interview button.wrong');
      assert(await crossed.isDisabled());
      const box = await crossed.boundingBox();
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      assert.equal(await omt('o.interview.state'), 'retry');
      assert.equal(await omt('o.interview.attempts'), 1);
    }
    await pick(await omt('o.quizAnswer'));
    await state('photo');
    assert.equal(await omt('o.interview.photos'), n + 1);
    if (n === 2) {
      assert.equal(await omt('o.interview.trial.volume'), 100);
      await after(0.51);
      await frame('hat-press');
    }
    await page.locator('#interview #go').tap();
  }
  await phase('wrap');
  assert.equal(await omt('o.stats.right'), 2);
  assert.equal(await omt('o.stats.asked'), 3);
  assert.equal(await page.locator('.newspaper img').count(), 3);
  await frame('hat-paper');
  assert.equal(await page.locator('.hat-bulbs').count(), 2);
  const paper = page.locator('.newspaper');
  const rect = await paper.boundingBox();
  const replay = page.locator('#again');
  const replayRect = await replay.boundingBox();
  await page.locator('#notebook summary').tap();
  assert.equal(await page.locator('.hat-marks li').count(), 8);
  assert.equal(await page.locator('.hat-ledger span').count(), 2);
  assert.deepEqual(await paper.boundingBox(), rect);
  assert.deepEqual(await replay.boundingBox(), replayRect);
  await frame('hat-notebook');
  await page.locator('.read-paper').tap();
  const enlarged = await page.locator('.newspaper.reading').boundingBox();
  assert(enlarged.y > 0 && enlarged.y + enlarged.height < page.viewportSize().height);
  await page.locator('.read-paper').tap();
  await page.locator('#again').tap();
  await mode('pool');
  assert.equal(await omt('o.stats.done'), 0);
  assert.deepEqual(await previous(), books);
  await page.locator('.shoot-pause').tap();
  await page.locator('.shoot-scenes').tap();
  await page.locator('.slate-card[aria-current]').waitFor();
  assert.deepEqual(
    await page.locator('.slate-card[aria-current]').evaluateAll((rows) => rows.map((row) => row.dataset.scene)),
    ['hat']
  );
  console.log(
    'Hat passed',
    language,
    'Wet patch, manual claps, interrupted take, release-time pauses, plan reload, retake, press, notebook and replay.'
  );
}
