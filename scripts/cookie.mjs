// Run the newspaper assignment through the same grips and both live
// shutters. Only the clock used while waiting is different in CI.
import assert from 'node:assert/strict';
import { filmWait, gameWait } from './game-time.mjs';

export async function cookie({ page, root, shot, omt, drag }) {
  const sampled = !!process.env.CI || process.env.OMT_COOKIE_CLOCK === '1';
  const wait = sampled ? filmWait(page) : gameWait(page);
  const title = () =>
    page.waitForFunction(
      () =>
        window.__omt?.id === 'cookie' &&
        window.__omt.ready &&
        !document.documentElement.classList.contains('curtain') &&
        getComputedStyle(document.body, '::before').visibility === 'hidden',
      null,
      { timeout: 90000 }
    );
  const ready = async () => {
    await title();
    assert.equal(await omt('o.phase'), 'intro');
    assert.equal(await omt('o.seconds'), 0);
    assert.equal(await page.locator('#restart').count(), Number(!!(await omt('!!o.saved'))));
    await page.locator('#modal #go').tap();
  };
  const after = async (delay) => wait((t) => window.__omt.seconds >= t, (await omt('o.seconds')) + delay);
  const mode = (name, limit) => wait((v) => window.__omt.stage.mode === v, name, limit);
  const part = (name) => wait((v) => window.__omt.stage.part === v, name);
  const touch = (p) => page.touchscreen.tap(p.x, p.y);
  const tap = async (key) => touch(await omt('o.grips.' + key));
  const picture = async (name) => {
    console.log('Cookie', name, Math.round(await omt('o.seconds')), 's');
    if (sampled && !['cookie-gold', 'cookie-dry', 'cookie-pins', 'cookie-paper'].includes(name)) return;
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await shot(name);
  };
  const previous = () =>
    page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('omt.scene.') && !k.startsWith('omt.scene.cookie.'))
        .sort()
        .map((k) => [k, localStorage.getItem(k)])
    );
  const pageTurn = async (i = 0) => {
    await page.locator('.cookie-cover footer button').nth(i).tap();
    await page.locator('.cookie-room').waitFor({ state: 'hidden' });
  };
  const print = async () => {
    await mode('flash');
    await wait(() => window.__omt.stage.printReady);
    const slot = await omt('o.stage.shot.slot');
    assert.equal(await page.locator('.cookie-cover').count(), 0);
    await tap('film[' + slot + ']');
    assert.equal(await omt('o.stage.enlarged'), slot);
    await after(0.44);
    assert.equal(await omt('o.stage.mode'), 'flash');
    assert.equal(await omt('o.stage.enlarged'), slot);
    await mode('page');
    await page.locator('.cookie-cover').waitFor();
  };
  const closeNote = async () => {
    await page.locator('.cookie-note').waitFor();
    assert.equal(await page.locator('.cookie-note input, .cookie-note textarea').count(), 0);
    const before = await omt('o.stage.stalled');
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await omt('o.stage.stalled'), before, 'the notebook must also pause guidance');
    await page.touchscreen.tap(15, 15);
    await page.locator('.cookie-room').waitFor({ state: 'hidden' });
  };
  const interruptOnce = (event) =>
    page.evaluate((event) => {
      window.addEventListener(event, () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })), {
        once: true,
      });
    }, event);
  const clapper = async (to = 'rolling') => {
    await after(0.82);
    assert(await omt('o.stage.slate'));
    await tap('clap');
    await mode(to);
    await after(0.75);
  };
  await page.goto(root);
  const before = await previous();
  await page.locator('.slate-card[data-scene=cookie]').tap();
  await ready();
  await mode('toy');
  const rehearsal = await page.locator('#caption').textContent();
  assert.match(rehearsal, /Camera rehearsal|试拍/);
  const grips = await omt('o.grips');
  const u = grips.radius / 160;
  const organ = (i, x = 0, y = 0) => ({ x: grips.organs[i].x + x * u, y: grips.organs[i].y + y * u });
  const glass = (x = 0, y = 0) => ({ x: grips.glass.x + x * u, y: grips.glass.y + y * u });
  const reachSmall = async () => {
    await touch(organ(0));
    assert.equal(await omt('o.pose.chews'), 1);
    for (let i = 2; i <= 4; i++) {
      await touch(glass());
      await wait((n) => window.__omt.pose.chews >= n, i);
      await after(0.26);
    }
    await wait(() => window.__omt.stage.ready);
    await drag(glass(-36), glass(96), 3);
    // Start the squeeze immediately, while the tongue is still moving.
    await drag(glass(0, -99), glass(0, 105), 4);
    await part('gullet');
    await wait(() => window.__omt.pose.down > 0.14);
    await part('stomach');
    await after(0.84);
    await touch(glass());
    assert(await omt('o.pose.mixed > 0 && o.pose.mixed < 1'));
    for (let i = 0; i < 10 && !(await omt('o.stage.smooth')); i++) {
      const d = i % 2 ? 1 : -1;
      await drag(glass(d * 76, -15), glass(-d * 76, 15), 3);
    }
    await wait(() => window.__omt.stage.smooth);
    await after(0.88);
    assert.equal(await omt('o.stage.inTransit'), false);
    await tap('outlet[1]');
    await part('small');
    await after(0.83);
    assert.equal(await omt('o.stage.proof'), false);
    assert.equal(await omt('o.stage.shutterLit'), false);
  };
  const tooSoon = async () => {
    const spent = await omt('o.stats.shots');
    const slot = await omt('o.stage.slot');
    assert.equal(await omt('o.stage.shutterLit'), false);
    await tap('shutter');
    assert(await omt('o.stage.directing && o.stage.sampleVisible'));
    assert.equal(await omt('o.stage.flash'), 0);
    assert.equal(await omt('o.stage.photos'), 0);
    assert.equal(await omt('o.stage.roll.length'), 0);
    assert.equal(await omt('o.stats.shots'), spent);
    assert.equal(await omt('o.stage.slot'), slot);
  };
  // A press before the first bite gets the same answer as in the real take.
  await tooSoon();
  await tap('film[0]');
  assert.equal(await page.locator('.cookie-note').count(), 0);
  // No automatic end to exploration and no required keyboard.
  await touch(organ(1));
  await touch(organ(2));
  await touch(organ(4));
  // Offering the slate takes ten foreground seconds. Fast-forwarding
  // the meal cannot make the child finish exploring early.
  await page.waitForFunction(() => window.__omt.stage.mode === 'ready', null, { timeout: 45000 });
  await after(2);
  assert.equal(await omt('o.stage.mode'), 'ready');
  await tooSoon();
  await tap('sample');
  assert(await omt('o.stage.directing'));
  await tap('pin');
  await closeNote();
  assert.deepEqual(await omt('o.stage.notes'), []);
  // The first pin opens its notebook and stops the film clock at once.
  // Wait for that page instead of waiting for the set to settle.
  await page.mouse.move(grips.pin.x, grips.pin.y);
  await page.mouse.down();
  await page.mouse.move(organ(2).x, organ(2).y, { steps: 4 });
  await page.mouse.up();
  await wait(() => window.__omt.stage.notes.includes('stomach'));
  assert.equal(await omt('o.stage.photos'), 0);
  await closeNote();
  await page.locator('.cookie-pin').tap();
  await closeNote();
  await touch(organ(0));
  await touch(glass());
  await wait(() => window.__omt.pose.chews === 1);
  assert.equal(await page.locator('#caption').textContent(), rehearsal);
  await clapper();
  assert.equal(await omt('o.pose.chews'), 1);
  assert.notEqual(await page.locator('#caption').textContent(), rehearsal);
  await tap('film[1]');
  assert.equal(await omt('o.stage.slot'), 1);
  assert(await omt('o.stage.sampleVisible'));
  await tooSoon();
  await mode('rolling');
  await picture('cookie-direction');
  await reachSmall();
  await tap('shutter');
  await mode('flash');
  assert(await omt('o.stage.waste'));
  await after(4.16);
  assert.equal(await omt('o.pose.cap'), 0);
  await picture('cookie-burp');
  await print();
  assert.equal(await omt('o.stage.shot.slot'), 1);
  assert.equal(await omt('o.stage.shot.hit'), false);
  assert.equal(await page.locator('.cookie-prints strong').count(), 1);
  assert.equal(await page.locator('.cookie-gag').count(), 1);
  await picture('cookie-miss');
  const headline = () => page.locator('.cookie-cover h1').textContent();
  const miss = await headline();
  const toggle = () => page.locator('.cookie-room .cookie-language').tap();
  const firstImage = await page.locator('.cookie-pair figure:last-child img').getAttribute('src');
  const attempt = await omt('o.stats.shots');
  const frozen = await omt('o.seconds');
  await toggle();
  assert.notEqual(await headline(), miss);
  assert.equal(await page.locator('.cookie-pair figure:last-child img').getAttribute('src'), firstImage);
  await toggle();
  assert.equal(await headline(), miss);
  assert.equal(await omt('o.seconds'), frozen);
  assert.equal(await omt('o.stats.shots'), attempt);
  await pageTurn(1);
  await mode('rolling');
  assert.equal(await omt('o.stage.slot'), 0);
  await tap('film[1]');
  assert.equal(await headline(), miss);
  assert.equal(await page.locator('.cookie-prints strong').count(), 1);
  await pageTurn();
  assert.equal(await omt('o.stage.photos'), 1);
  await tap('shutter');
  await print();
  assert.equal(await omt('o.stage.photos'), 2);
  assert.equal(await page.locator('.cookie-prints strong').count(), 2);
  await pageTurn();
  await mode('rolling');
  assert.equal(await omt('o.stage.photos'), 0);
  assert.equal(await omt('o.stage.part'), 'mouth');
  assert.equal(await omt('o.stats.bites'), 2);
  assert.equal(await omt('o.stage.slate'), false);
  await reachSmall();
  // The spare plate must be a real second chance on this bite.
  await tap('shutter');
  await print();
  await pageTurn(1);
  await mode('rolling');
  assert.equal(await omt('o.stage.part'), 'small');
  await drag(glass(0, -70), glass(0, 76), 4);
  await wait(() => window.__omt.stage.proof);
  assert.equal(await omt('o.pose.gold'), 1);
  assert.equal(await omt('o.stage.cores'), 2);
  assert(await omt('o.stage.shutterLit'));
  // The shutter can capture the very first crossing.
  await picture('cookie-gold');
  await tap('shutter');
  await mode('flash');
  await after(6.15);
  assert.equal(await omt('o.stage.part'), 'small');
  assert.equal(await omt('o.stage.loose'), 0);
  assert.equal(await omt('o.stage.cores'), 2);
  assert.equal(await omt('o.stage.shot.grains'), 1);
  assert.equal(await omt('o.pose.gold'), 5);
  assert(await omt('o.stage.waitingPrint'));
  await picture('cookie-delivery');
  await print();
  assert.equal(await omt('o.stage.shot.slot'), 1);
  assert.equal(await omt('o.stage.shot.hit'), true);
  assert.equal(await omt('o.stage.shot.number'), 2);
  assert.equal(await page.locator('.cookie-prints strong').count(), 1);
  const gold = await page.locator('.cookie-pair figure:last-child img').last().getAttribute('src');
  await pageTurn();
  await mode('second');
  await page.reload();
  await ready();
  await mode('second');
  assert.equal(await omt('o.stage.photos'), 1);
  assert.equal(await omt('o.saved.prints[0].image'), gold);
  assert.equal(await omt('o.stage.slot'), 0);
  assert.equal(await omt('o.stage.loose'), 0);
  assert.equal(await omt('o.stage.cores'), 2);
  await clapper();
  await part('large');
  await after(0.63);
  // A wet picture returns just this assignment, preserving the gold print.
  await tap('shutter');
  await print();
  assert.equal(await omt('o.stage.shot.hit'), false);
  assert.equal(await page.locator('.cookie-prints strong').count(), 1);
  await pageTurn();
  await mode('rolling');
  assert.equal(await omt('o.stage.part'), 'large');
  assert.equal(await omt('o.stage.shutterLit'), false);
  await page.reload();
  await ready();
  await mode('second');
  assert.equal(await omt('o.saved.prints[0].image'), gold);
  assert.equal(await omt('o.stage.slot'), 0);
  assert.equal(await omt('o.stage.loose'), 0);
  assert.equal(await omt('o.stage.cores'), 2);
  assert.equal(await omt('o.stage.photos'), 1);
  await clapper();
  await part('large');
  assert.equal(await omt('o.pose.water'), 0);
  await tap('pressure[0]');
  await wait(() => window.__omt.pose.water === 1);
  await tap('pressure[0]');
  assert.equal(await omt('o.stage.pressing'), 1);
  await drag(grips.pressure[0], { ...grips.pressure[0], x: grips.pressure[0].x - 46 * u }, 3);
  await wait(() => window.__omt.pose.water === 0 && window.__omt.pose.back > 0.05);
  await after(1.07);
  for (let i = 0; i < 5; i++) {
    await tap('pressure[' + i + ']');
    assert.equal(await omt('o.stage.pressing'), i + 1);
    if (i < 4) assert.equal(await omt('o.stage.waterProof'), false);
    await wait((n) => window.__omt.pose.water === n, i + 1);
  }
  await wait(() => window.__omt.stage.waterProof);
  assert.equal(await omt('o.pose.water'), 5);
  assert(await omt('o.stage.shutterLit'));
  await picture('cookie-dry');
  await tap('shutter');
  await wait(() => window.__omt.stage.done);
  assert.equal(await omt('o.stage.loose'), 0);
  await print();
  assert.equal(await page.locator('.cookie-prints strong').count(), 0);
  assert.equal(await page.locator('.cookie-pair').count(), 2);
  const live = await page
    .locator('.cookie-pair figure:last-child img')
    .evaluateAll((images) => images.map((p) => p.src));
  // Pause in the same event as leaving the second shoot. The first
  // camera placement must belong to the next page even before a paint.
  await interruptOnce('click');
  await pageTurn();
  assert.equal(await omt('o.paused'), true);
  assert.equal(await omt('o.saved.reel'), 'plan');
  assert.deepEqual(await omt('o.saved.pair'), live);
  await page.locator('.shoot-resume').tap();
  await mode('plan');
  const pin = async (i, n) => {
    await tap('letters[' + i + ']');
    await touch(organ(n));
  };
  const wrong = { gold: 'stomach', water: 'small' };
  await tap('letters[0]');
  await interruptOnce('pointerup');
  await touch(organ(2));
  assert.equal(await omt('o.paused'), true);
  await page.reload();
  await ready();
  await mode('plan');
  assert.deepEqual(await omt('o.saved.pair'), live);
  assert.deepEqual(await omt('o.stage.pins'), { gold: 'stomach' });
  assert.equal(await omt('o.stage.slate'), false);
  await pin(1, 3);
  assert.deepEqual(await omt('o.stage.pins'), wrong);
  await clapper('auto');
  await mode('flash', 15);
  await print();
  assert.deepEqual(await omt('o.stage.tilted'), wrong);
  assert.equal(await page.locator('.cookie-prints strong').count(), 2);
  assert.equal(await page.locator('.cookie-tilt').count(), 2);
  await pageTurn();
  await mode('plan');
  assert.deepEqual(await omt('o.stage.pins'), wrong);
  await drag(grips.letters[0], organ(3), 3);
  assert.deepEqual(await omt('o.stage.tilted'), { water: 'small' });
  await pin(1, 4);
  assert.deepEqual(await omt('o.stage.tilted'), {});
  assert.deepEqual(await omt('o.stage.pins'), { gold: 'small', water: 'large' });
  assert.deepEqual(await omt('o.stage.first'), wrong);
  await after(0.72);
  await picture('cookie-pins');
  await clapper('auto');
  // Replaying a submitted pair after the first automatic exposure does
  // not add an attempt, duplicate an exposure or change the first pins.
  await wait(() => window.__omt.stage.photos === 1);
  const planShots = await omt('o.stats.shots');
  await page.reload();
  await ready();
  await mode('plan');
  await clapper('auto');
  assert.equal(await omt('o.stats.shots'), planShots);
  await mode('flash', 15);
  assert.equal(await omt("o.log.filter(e=>e.shot==='plan'&&e.kind==='take').length"), 2);
  assert.equal(await omt("o.log.filter(e=>e.shot==='plan-gold'&&e.kind==='take').length"), 2);
  assert.equal(await omt('o.stats.first'), 0);
  await print();
  assert.equal(await page.locator('.cookie-prints strong').count(), 0);
  assert.equal(await omt('o.stage.roll.every(p=>p.hit)'), true);
  await pageTurn();
  const interview = (v) => wait((state) => window.__omt.interview?.state === state, v);
  const choose = (i) => page.locator('#interview .opts button[data-i="' + i + '"]').tap();
  for (let i = 0; i < 3; i++) {
    await interview('asking');
    if (!i) {
      const miss = ((await omt('o.quizAnswer')) + 1) % 4;
      // The four answers reshuffle on reload. Follow the actual choice.
      const marked = await page.locator('#interview .opts button[data-i="' + miss + '"] span').textContent();
      await choose(miss);
      await interview('retry');
      const pose = await omt('o.interview.trial');
      await page.reload();
      await ready();
      await interview('retry');
      assert.deepEqual(await omt('o.interview.trial'), pose);
      const disabled = page.locator('#interview .opts button.wrong:disabled span');
      assert.deepEqual(await disabled.allTextContents(), [marked]);
    }
    if (i === 2) {
      const options = await page.locator('#interview .opts button span').allTextContents();
      assert(!options.some((label) => /小肠|small intestine/i.test(label)));
    }
    await choose(await omt('o.quizAnswer'));
    await interview('photo');
    assert.equal(await omt('o.interview.trial.part'), ['gullet', 'small', 'large'][i]);
    assert.equal(await omt('o.interview.photos'), i + 1);
    await page.locator('#interview #go').tap();
  }
  await mode('wrap');
  assert.equal(await omt('o.stats.right'), 2);
  assert.equal(await omt('o.stats.asked'), 3);
  assert.equal(await omt('o.stats.takes'), 2);
  assert.equal(await omt('o.stats.bites'), 2);
  assert.deepEqual(await omt('o.saved.first'), wrong);
  assert.equal(await page.locator('.newspaper img').count(), 3);
  const captions = await page
    .locator('.newspaper .photo-fact')
    .evaluateAll((list) => list.map((el) => [el.textContent, el.scrollWidth, el.clientWidth]));
  assert.equal(captions.length, 3);
  for (const [caption, width, available] of captions) assert(width <= available + 1, caption + ' exceeds its column');
  assert.deepEqual(await page.locator('.contact-prints img').evaluateAll((images) => images.map((p) => p.src)), live);
  await picture('cookie-paper');
  await page.locator('#notebook summary').tap();
  assert.equal(await page.locator('.cookie-log tbody tr').count(), 2);
  assert.equal(await page.locator('.answers li').count(), 3);
  await picture('cookie-notebook');
  const finished = await omt('o.saved.run');
  await page.reload();
  await title();
  assert.equal(await omt('o.phase'), 'intro');
  const last = await page.locator('#modal #go').textContent();
  await page.locator('#restart').tap();
  await page.locator('#restart-back').tap();
  assert.equal(await omt('o.saved.run'), finished);
  await ready();
  await mode('wrap');
  assert.equal(await omt('o.stats.asked'), 3);
  assert.deepEqual(await page.locator('.contact-prints img').evaluateAll((items) => items.map((p) => p.src)), live);
  await page.locator('#again').tap();
  await mode('toy');
  assert.equal(await omt('o.stats.done'), 0);
  assert.deepEqual(await omt('o.stage.notes'), []);
  assert.equal(await page.locator('.cookie-pin').count(), 0);
  const fresh = await omt('o.saved.run');
  assert(fresh > finished);
  await page.reload();
  await title();
  assert.equal(await omt('o.saved.run'), fresh);
  assert.equal(await omt('o.saved.reel'), 'toy');
  const first = await page.locator('#modal #go').textContent();
  assert.notEqual(first, last);
  assert.match(first, /1.*3/);
  await page.locator('#slate').tap();
  const card = page.locator('.slate-card[data-scene=cookie]');
  await card.waitFor();
  assert.equal(await card.locator('span').textContent(), first);
  assert.equal(await card.getAttribute('aria-current'), 'location');
  await card.tap();
  await ready();
  await mode('toy');
  assert.equal(await omt('o.saved.run'), fresh);
  assert.equal(await omt('o.stats.done'), 0);
  assert.deepEqual(await previous(), before);
  console.log(
    'Cookie passed. Opening, free direction, direct retake, bilingual paper, spare frame, full absorption, five presses, reversal, interrupted plan, interviews, replay and scene list.'
  );
}
