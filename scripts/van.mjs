// A complete unseeded load. Read screen positions and observations only.
// Multi-touch and early swipes use the same Chrome touch path as the iPad layout.
import assert from 'node:assert/strict';
import { gameWait } from './game-time.mjs';

export async function van({ page, root, shot, omt }) {
  await page.goto(root);
  await page.locator('.slate-card.van').tap();
  const wait = gameWait(page);
  const ready = async () => {
    await page.waitForFunction(() => window.__omt?.id === 'van' && window.__omt.ready);
    assert.equal(await omt('o.phase'), 'intro');
    await page.locator('#modal #go').tap();
  };
  const state = () => omt('o.state'),
    marks = () => omt('o.marks');
  const touch = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize();
  const span = Math.min(height, width * 0.75);
  const finger = (type, ...points) =>
    touch.send('Input.dispatchTouchEvent', {
      type: 'touch' + type,
      touchPoints: points.map(({ x, y, id = 0 }) => ({ x, y, id, force: 0.91, radiusX: 4, radiusY: 4 })),
    });
  const end = () => finger('End');
  const tap = async (key) => {
    const p = (await marks())[key];
    await page.touchscreen.tap(p.x, p.y);
  };
  async function delay(seconds) {
    await wait((n) => window.__omt.state.time >= n, (await state()).time + seconds);
  }
  async function drag(item, target, hold = false) {
    const a = await marks(),
      start = a[item],
      to = typeof target === 'string' ? a[target] : target;
    await finger('Start', start);
    assert.equal((await state()).grip, item);
    for (let i = 1; i <= 6; i++) {
      await finger('Move', { x: start.x + ((to.x - start.x) * i) / 6, y: start.y + ((to.y - start.y) * i) / 6 });
    }
    if (hold) return;
    await end();
    await delay(0.52);
  }
  const reload = async () => {
    await page.reload();
    await ready();
    if ((await state()).phase === 'wrap') await page.locator('.newspaper').waitFor();
    else await delay(0.52);
  };
  const fill = async (index, inlet) => {
    const a = await marks();
    const mouth = a.inlets[inlet];
    await drag('jug', mouth, true);
    // Neither mouth may move under a held jug. Finish with a small
    // adjustment on the rim to exercise the release hit test.
    await wait((age) => window.__omt.state.age > age + 0.44, (await state()).age);
    assert.deepEqual((await marks()).inlets, a.inlets);
    await finger('Move', { x: mouth.x + 1, y: mouth.y - 1 });
    assert.equal((await state()).hover, inlet ? 'low' : 'tall');
    await end();
    await delay(0.52);
    assert.ok((await state()).reading);
    // Start moving before the close-up is settled.
    await finger('Start', { x: width * 0.48, y: height * 0.32 });
    await finger('Move', { x: width * 0.48, y: height * 0.54 });
    await end();
    await wait(() => window.__omt.state.eye === 1);
    assert.equal((await state()).level, 1);
    if (!inlet) await shot('08-level');
    const p = (await marks()).read[index];
    await page.touchscreen.tap(p.x, p.y);
    await wait(() => window.__omt.state.eye === 0);
    await wait(() => window.__omt.state.amount === 0 && window.__omt.state.total > 249.99);
    await delay(0.92);
    const s = await state();
    assert.equal(s.pour, inlet);
    assert.equal(s.read, 150 + index * 50);
    const spill = Math.max(0, 250 - s.capacities[inlet]);
    assert.equal(Math.round(s.spill), spill);
    assert.equal(Math.round(s.water + s.spill), 250);
    assert.equal(s.wet, index === 2 && !spill);
  };
  const meter = async (over) => {
    const { pivot, tip, limitMark } = await marks();
    assert.ok(tip.y < pivot.y, 'Needle must follow the arc above its pivot');
    assert.equal(tip.x > limitMark.x, over, 'Physical pointer must agree with the 450 g mark');
  };
  const squeeze = async (g) => {
    const a = await marks();
    await drag('press', { x: a.press.x, y: a.press.y + span * 0.095 }, true);
    const s = await state();
    assert.equal(s.scaleBusy, false);
    assert.equal(s.grams, g);
    await meter(g > 450);
    assert.equal(s.ml, 240);
    assert.equal(s.locked, false);
    await shot('08-hold-' + g);
    await end();
    await delay(0.55);
    assert.ok((await state()).locked);
    assert.deepEqual((await state()).samples, [
      { ml: 400, grams: 30 },
      { ml: 240, grams: 30 },
    ]);
  };
  const call = async (name, second) => {
    await tap('slate');
    await wait((k) => window.__omt.state.shooting === k, name);
    await wait((t) => window.__omt.state.film >= t, second);
    await shot('08-' + name);
    if (name !== 'bridge') await wait(() => !window.__omt.state.shooting);
    await delay(0.5);
  };
  const next = async (n) => {
    await wait(() => window.__omt.state.shooting === 'bridge' && window.__omt.state.film >= 6.1);
    if (n === 1) await shot('08-salute');
    await wait(() => window.__omt.state.canAdvance);
    await delay(0.6);
    await shot('08-quay-' + n);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('omt.scene.van.v1')).checkpoint.done), n);
    if (n === 1) {
      await reload(); // Safari may drop the tab with the arrow still waiting.
      return;
    }
    await tap('slate');
    await wait((k) => (k === 3 ? window.__omt.phase === 'quiz' : window.__omt.state.wave === k + 1), n);
    await delay(0.64);
  };
  await ready();

  // Only the driver works until the needle has returned to zero.
  const opening = await state();
  assert.equal(opening.payload, 0);
  if (!opening.zero) {
    assert.equal(opening.grams, 760);
    await shot('08-blue');
  }
  await wait(() => window.__omt.state.zero && window.__omt.state.showing === 0);
  assert.equal((await state()).grams, 0);
  await meter(false);
  await shot('08-duck');
  await wait(() => window.__omt.state.goal === 'turn' && !window.__omt.state.busy);
  const chalk = page.locator('.van-cues');
  assert.ok(await chalk.isVisible(), 'The boot needs its curved arrow');
  await shot('08-turn');
  await tap('bag');
  await tap('jug');
  await tap('slate');
  assert.equal((await state()).reading, false);
  assert.equal((await state()).ml, 400);
  assert.equal((await state()).cause, undefined);
  await page.locator('.shoot-pause').tap();
  await page.locator('.shoot-restart').tap();
  await page.locator('#restart-back').tap();
  assert.ok((await state()).pause);
  const paused = (await state()).idle;
  await page.waitForTimeout(175);
  assert.equal((await state()).idle, paused);
  await page.locator('.shoot-resume').tap();
  assert.ok(!(await state()).pause);
  // The second finger cannot steal the boot or zero the scale. An OS
  // cancellation releases both contacts without committing the drop.
  const first = await marks();
  await drag('red', 'slot', true);
  const frozen = (await state()).time;
  await finger('Start', first.slot, { ...first.tare, id: 1 });
  await wait((age) => window.__omt.state.age > age + 0.17, (await state()).age);
  assert.equal((await state()).held, 2);
  assert.equal((await state()).grip, 'red');
  assert.equal((await state()).time, frozen);
  await finger('Cancel');
  await delay(0.56);
  assert.equal((await state()).held, 0);
  assert.equal((await state()).grip, undefined);
  assert.equal((await state()).boot, undefined);

  assert.equal((await state()).grams, 0);
  await drag('red', 'slot');
  assert.equal((await state()).seated, false);
  assert.equal((await state()).grams, 0);
  assert.equal((await state()).wrongShape, true);
  await wait(() => !window.__omt.state.busy);
  await shot('08-wrong-shape');
  await wait(() => !window.__omt.state.wrongShape);
  const a = await marks();
  const r = Math.hypot(a.turn.x - a.red.x, a.turn.y - a.red.y);
  await finger('Start', a.turn);
  assert.equal((await state()).grip, 'turn');
  for (let i = -4; i <= 4; i++) {
    const theta = (i * Math.PI) / 16;
    await finger('Move', { x: a.red.x - r * Math.cos(theta), y: a.red.y + r * Math.sin(theta) });
  }
  await end();
  await delay(0.48);
  assert.equal((await state()).goal, 'red');
  await shot('08-upright');
  await drag('red', 'slot');
  assert.equal((await state()).grams, 160);
  await wait(() => window.__omt.state.showing === 160);
  await shot('08-boot');
  await wait(() => window.__omt.state.reading && window.__omt.state.eye === 1);
  await shot('08-eye');
  await finger('Start', { x: width * 0.46, y: height * 0.42 });
  await finger('Move', { x: width * 0.46, y: height * 0.67 });
  await end();
  assert.equal((await state()).read, 250);
  assert.equal((await state()).reading, false);
  await shot('08-reading');
  await wait(() => !window.__omt.state.busy);
  // Aim across one tank, then change our mind. Check both directions
  // without letting go or reading the next target from a changed view.
  const pour = async (from, to, target) => {
    const before = await marks();
    await drag('jug', from, true);
    // Touch moves can be coalesced until the next paint. Wait for
    // the actual first hover, then release on the opposite side.
    await wait((bay) => window.__omt.state.hover === bay, from);
    assert.deepEqual((await marks()).inlets, before.inlets);
    await finger('Move', before[to]);
    await wait((age) => window.__omt.state.age > age + 0.27, (await state()).age);
    assert.deepEqual((await marks()).inlets, before.inlets);
    assert.equal((await state()).hover, to);
    await end();
    assert.equal((await state()).pour, target);
  };
  await pour('low', 'tall', 0);
  await wait(() => window.__omt.state.catching && window.__omt.state.spill > 49.99);
  assert.equal(Math.round((await state()).water), 200);
  assert.equal((await state()).grams, 368);
  assert.equal((await state()).catching, true);
  await shot('08-in-the-cap');
  await wait(() => window.__omt.state.returning);
  assert.deepEqual((await state()).overflow, { tank: 200, hat: 50 });
  await delay(1.45);
  assert.equal(Math.round((await state()).cylinder), 200);
  await delay(1.55);
  await shot('08-top-up');
  assert.ok((await state()).cylinder > 200 && (await state()).cylinder < 250);
  await wait(() => !window.__omt.state.busy);
  assert.equal((await state()).read, 250);
  assert.deepEqual((await state()).overflow, { tank: 200, hat: 50 });
  await pour('tall', 'low', 1);
  assert.equal((await state()).overflow, undefined);
  await wait(() => window.__omt.state.grams > 215 && window.__omt.state.grams < 410);
  await shot('08-filling');
  await wait(() => window.__omt.state.wet && !window.__omt.state.busy);
  assert.equal((await state()).boot, 'red');
  assert.equal((await state()).other, false);
  assert.equal((await state()).grams, 420);
  await tap('tare');
  assert.equal((await state()).grams, 420);
  assert.ok((await state()).refusing);
  await wait(() => window.__omt.state.refusing && window.__omt.state.busy);
  await delay(0.56);
  await shot('08-refuse');
  await wait(() => !window.__omt.state.refusing);
  await delay(1.82);
  await shot('08-shelf');
  // Tap the minus, then where the bar was just before the tray rose.
  const bar = (await marks()).press;
  await tap('valve');
  await wait(() => window.__omt.state.air === 'out');
  assert.equal((await state()).grams, 450);
  await page.touchscreen.tap(bar.x, bar.y);
  await delay(0.82);
  assert.equal((await state()).ml, 340);
  assert.equal((await state()).bagGrams, 30);
  assert.equal((await state()).air, 'out');
  assert.equal((await state()).goal, 'press');
  await shot('08-press');
  await squeeze(450);
  await wait(() => window.__omt.state.ready);
  assert.equal((await state()).shut, false);
  assert.ok(await chalk.isHidden(), 'The press arrow must leave when the latch catches');
  await shot('08-action');
  await tap('slate');
  await wait(() => window.__omt.state.gate > 0.33 && !window.__omt.state.shut);
  await shot('08-driver');
  await wait(() => window.__omt.state.shooting === 'bridge' && window.__omt.state.film > 3.74);
  assert.ok(await chalk.isHidden(), 'Keep the press arrow off the moving van');
  await shot('08-bridge');
  await next(1);
  assert.equal((await state()).wave, 2);
  assert.equal((await state()).inviting, true);
  await wait(() => window.__omt.state.tapHint > 0.8);
  assert.equal((await state()).grams, 760);
  await shot('08-red');

  // The second truck's valve transfers the entire 30 g charge into
  // either vessel. Drawing the gas back leaves the empty van at 760 g.
  for (const bay of ['low', 'tall']) {
    await drag('bag', bay);
    await delay(1.64);
    assert.equal((await state()).grams, 790);
    assert.equal((await state()).bagGrams, 30);
    assert.equal((await state()).filled, bay === 'low' ? 200 : 300);
    await shot('08-air-' + bay);
    await tap('bag');
    await delay(1.23);
    assert.equal((await state()).grams, 760);
    assert.equal((await state()).ml, 400);
  }
  // At the limit with the empty van still on the scale. The keeper
  // must stop the van at the barrier before it reaches the bridge.
  await tap('jug');
  await wait(() => window.__omt.state.eye === 1);
  const swipe = async (start, endY) => {
    await finger('Start', { x: width * 0.46, y: height * start });
    await finger('Move', { x: width * 0.46, y: height * endY });
    await end();
  };
  await swipe(0.34, 0.58);
  assert.equal((await state()).level, 1);
  await swipe(0.58, 0.34);
  assert.equal((await state()).level, 0);
  await page.locator('.van-exit').tap();
  await wait(() => window.__omt.state.eye === 0);
  assert.equal((await state()).reading, false);
  await fill(3, 0);
  assert.equal((await state()).grams, 1020);
  await shot('08-misread');
  await tap('jug');
  await wait(() => !window.__omt.state.returning);
  await tap('red');
  await drag('red', 'slot');

  await tap('tare');
  assert.ok((await state()).refusing);
  assert.equal((await state()).grams, 920);
  await wait(() => !window.__omt.state.refusing);
  await drag('red', 'pan');
  assert.equal((await state()).grams, 760);
  await drag('red', 'slot');
  await fill(2, 0);
  await drag('bag', 'shelf');

  await tap('door');
  await delay(0.62);
  assert.equal((await state()).cause, 'latch');
  await call('balloon', 1.5);
  await squeeze(1210);
  await tap('door');
  await delay(0.71);
  assert.equal((await state()).zero, false);
  assert.equal((await state()).payload, 450);
  await call('barrier', 2.93);
  assert.equal((await state()).done, 1);
  await wait(() => window.__omt.state.unloading && window.__omt.state.grams === 0 && window.__omt.state.zero);
  await shot('08-empty');
  await wait(() => !window.__omt.state.unloading);
  assert.equal((await state()).grams, 450);
  assert.equal((await state()).zero, true);
  await drag('red', 'pan');
  assert.equal((await state()).panGrams, 160);
  await drag('copper', 'pan');
  assert.equal((await state()).panGrams, 220);
  await drag('copper', 'slot');
  assert.equal((await state()).grams, 510);

  await call('spill', 4.97);
  assert.equal((await state()).water, 0);
  await wait(() => !window.__omt.state.unloading);
  assert.equal((await state()).grams, 510);
  await tap('door');
  await delay(0.63);
  await call('over', 4.29);
  assert.ok((await state()).shut);
  await tap('door');
  await delay(0.64);
  await drag('red', 'slot');
  assert.equal((await state()).grams, 450);
  await shot('08-switch');
  await tap('door');
  await delay(0.73);
  await tap('slate');
  await next(2);
  await tap('notes');
  await delay(0.32);
  await shot('08-two-rows');
  assert.deepEqual((await state()).saved, [
    { ml: 400, grams: 30 },
    { ml: 240, grams: 30 },
  ]);
  await tap('notes');
  const large = (await state()).capacities[0] === 300 ? 'tall' : 'low',
    small = large === 'low' ? 'tall' : 'low';
  await drag('heel', 'slot');
  await drag('wind', large);
  await drag('rain', small);
  assert.ok((await state()).ready);
  assert.ok((await state()).scaleBusy);
  await tap('slate');
  await wait(() => !!window.__omt.state.fault);
  await delay(3.07);
  assert.equal((await state()).fault, 'rain');
  assert.equal((await state()).run, 'return');
  assert.equal(Math.round((await state()).spill), 10);
  await shot('08-ticket-miss');
  await wait(() => !window.__omt.state.run);
  await delay(0.45);
  assert.equal((await state()).slips.rain, small);
  assert.equal((await state()).fault, 'rain');
  await shot('08-ticket-return');
  await drag('rain', large);
  await reload();
  assert.deepEqual((await state()).slips, { heel: 'slot', wind: small, rain: large });
  await shot('08-tickets');
  await tap('slate');
  await wait(() => !!window.__omt.state.run);
  await reload();
  assert.equal(await omt("o.evidence.filter(e=>e.kind==='take').length"), 1);
  await tap('slate');
  await next(3);
  assert.equal(await omt('o.interview.state'), 'asking', 'A tap on the quay must not answer the reporter');
  assert.equal(await omt("o.evidence.filter(e=>e.kind==='quiz').length"), 0);
  for (let i = 0; i < 3; i++) {
    await wait((n) => window.__omt.interview?.round === n, i);
    const choose = async (n) => page.locator('.opts button').nth(n).tap();
    if (i === 0) {
      await choose(((await omt('o.answer')) + 1) % 4);
      await wait(() => window.__omt.interview?.state === 'retry');
      assert.match(await page.locator('.observation').innerText(), /400 mL.+240 mL.+30 g/);
      await shot('08-wrong-answer');
      await reload();
      assert.match(await page.locator('.observation').innerText(), /400 mL.+240 mL.+30 g/);
      assert.equal(await page.locator('.opts button.wrong:disabled').count(), 1);
    }
    await choose(await omt('o.answer'));
    await wait(() => window.__omt.interview?.state === 'photo');
    assert.ok(await page.locator('#why').isVisible());
    assert.ok((await page.locator('#why').innerText()).trim().length > 8);
    if (i === 1) {
      const before = await page.locator('#why').innerText();
      await page.locator('#btn-lang').tap();
      assert.notEqual(await page.locator('#why').innerText(), before);
      assert.match(await page.locator('#why').innerText(), /250 mL/);
      await page.locator('#btn-lang').tap();
    }
    await shot('08-photo-' + (i + 1));
    await page.locator('#go').tap();
  }
  await page.locator('.newspaper').waitFor();
  await reload();
  assert.equal(await page.locator('.newspaper img').count(), 3);
  const evidence = await omt('o.evidence');
  assert.equal(evidence.filter((e) => e.kind === 'got-shot').length, 3);
  assert.equal(evidence.filter((e) => e.kind === 'take').length, 2);
  assert.deepEqual(
    evidence.filter((e) => e.kind === 'quiz').map((e) => e.data.right),
    [false, true, true, true]
  );
  await shot('08-front-page');
  await page.locator('#notebook summary').tap();
  assert.match(await page.locator('#notebook').innerText(), /250 mL/);
  assert.match(await page.locator('#notebook').innerText(), /30 g/);
  await shot('08-notebook');
  const previous = await state();
  await page.locator('#again').tap();
  await wait(() => window.__omt.state.wave === 1);
  assert.notEqual((await state()).runId, previous.runId);
  assert.equal((await state()).photos, 0);
  assert.equal((await state()).done, 0);
  await page.reload();
  await page.locator('#modal #go').waitFor();
  const continueLabel = /^(Continue filming|接着拍)$/;
  assert.match((await page.locator('#modal #go').innerText()).trim(), continueLabel);
  await page.locator('#btn-lang').tap();
  assert.match((await page.locator('#modal #go').innerText()).trim(), continueLabel);
  await ready();
  assert.equal((await state()).wave, 1);
  assert.equal((await state()).done, 0);
  await page.locator('.shoot-pause').tap();
  await page.locator('.shoot-scenes').tap();
  await page.locator('.slate-card.van').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('from'), 'van');
  assert.equal(await page.locator('.slate-card[aria-current="location"]').getAttribute('data-scene'), 'van');
  assert.match(await page.locator('.slate-card.van').innerText(), /Continue filming|接着拍/);
  await touch.detach();
  console.log(
    'Van ok: two fingers, cancel, tare, barrier, eye level, charge, catch, bridge, two trucks, retained slips, interviews and replay'
  );
}
