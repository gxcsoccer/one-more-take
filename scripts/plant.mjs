import assert from 'node:assert/strict';
import { gameWait } from './game-time.mjs';

// All actions, including prediction and retakes, go through the touch surface.
// The marks are the actual projected centres of the props, never input hooks.
export async function plant({ page, root, shot, phase, omt }) {
  const game = gameWait(page);
  const wait = (test, seconds = 20) =>
    game('(() => { const s = window.__omt.state; return ' + test + '; })()', null, seconds);
  async function ready() {
    await page.waitForFunction(() => window.__omt?.id === 'plant' && window.__omt.ready);
    await phase('intro');
    await page.tap('#modal #go');
  }
  const marks = () => omt('o.state.marks');
  const tap = ({ x, y }) => page.touchscreen.tap(x, y);
  const prop = async (name) => tap((await marks())[name]);
  const earlier = () =>
    page.evaluate(() =>
      ['monster', 'blackout', 'wardrobe', 'bath', 'stunt', 'ice', 'mail'].map((k) =>
        localStorage.getItem('omt.scene.' + k + '.v1')
      )
    );
  const session = await page.context().newCDPSession(page);
  const touch = (type, ...points) =>
    session.send('Input.dispatchTouchEvent', {
      type: 'touch' + type,
      touchPoints: points.map(({ x, y }, id) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 0.9 })),
    });
  const { width, height } = page.viewportSize();
  async function stroke(a, points, role, n = 9) {
    await touch('Start', a);
    assert.equal(await omt('o.state.grip'), role);
    for (const b of points) {
      for (let i = 1; i <= n; i++)
        await touch('Move', { x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n });
      a = b;
    }
    await touch('End');
  }
  async function branch(via, budOnly = false) {
    const {
      cuts: [a, b],
      tips,
      bud,
    } = await marks();
    const path = via.map(([x, y]) => ({ x: a.x + ((b.x - a.x) * x) / 100, y: a.y + ((b.y - a.y) * y) / 100 }));
    await stroke(budOnly ? bud : tips[0], path, 'root', 4);
  }
  async function leaf() {
    const m = await marks(),
      a = m.leaves[0];
    await stroke(a, [{ x: a.x - 0.252 * Math.min(width / 1.3, height), y: a.y - 0.028 * height }], 'leaf');
  }
  async function raise() {
    const { stem, frame } = await marks();
    await stroke(stem, [{ x: frame.x, y: frame.y - 0.029 * height }], 'stem', 11);
  }
  async function exposed(day) {
    await wait('s.printReady && s.shot>0', 41);
    const before = await omt('o.state');
    assert.equal(before.done, day);
    assert.equal(before.photos, day);
    assert.equal(before.slate, '➜');
    await shot('09-plant-day-' + day);
    if (day === 2) {
      // A successful night is safe even if Safari drops the tab before
      // the child touches the arrow.
      await page.reload();
      await ready();
    } else await prop('slate');
    if (day < 3) {
      await wait('s.day===' + (day + 1) + ' && s.time>.65');
      const after = await omt('o.state');
      assert.equal(after.photos, day);
      assert.equal(after.done, day);
      assert.equal(after.handles.length, before.handles.length);
      for (const [i, handle] of before.handles.entries()) {
        for (const k of ['x', 'y', 's']) assert.ok(Math.abs(after.handles[i][k] - handle[k]) <= 0.016);
      }
      assert.deepEqual(after.widths, before.widths);
      assert.equal(after.height, before.height);
      assert.equal(after.marks.wall.length, day);
    }
  }
  await page.goto(root);
  await page.waitForSelector('.slate-card.plant');
  const books = await earlier();
  await page.tap('.slate-card.plant');
  await ready();
  await wait('s.time>1');
  assert.ok(await omt('o.state.goal'));
  assert.equal(await page.locator('.plant-stroke:visible').count(), 2);
  await shot('09-plant-goal');
  await prop('root');
  await wait('s.hint==="root" && !!s.hand.via');
  await prop('camera');
  await wait('s.inspectingSeeds && s.cameraAnswer==="leaf" && s.direction==="leaf" && s.hint==="leaf"');
  await shot('09-plant-camera-leaf');
  await prop('stem');
  assert.ok((await omt('o.state.cry')) > 0);
  await prop('slate');
  assert.equal(await omt('o.saved.retakes'), 0);
  await page.waitForSelector('.restart-confirm[open]');
  const heldDay = await omt('o.state.time');
  const confirmText = await page.locator('#restart-question').innerText();
  await page.tap('.restart-lang');
  assert.notEqual(await page.locator('#restart-question').innerText(), confirmText);
  await page.tap('.restart-lang');
  assert.equal(await omt('o.state.time'), heldDay);
  await page.tap('#restart-back');
  await wait('!s.paused');
  assert.equal(await omt('o.saved.retakes'), 0);
  await prop('slate');
  await page.tap('#restart-accept');
  await wait('!s.paused && s.time>.3');
  assert.equal(await omt('o.saved.retakes'), 1);
  await wait('s.time>3.94');
  await raise();
  await wait('s.seedCue && s.hint==="leaf"');
  await shot('09-plant-blocked-lift');
  await branch([
    [9, 109],
    [37, 140],
    [90, 142],
    [126, 128],
  ]);
  await wait('s.contact===126');
  await leaf();
  await wait('s.income>0');
  await raise();
  await wait('s.shootable && s.fed', 34);
  assert.ok(!(await omt('o.state.goal')));
  assert.equal(await omt('o.state.shot'), -1);
  await prop('red');
  await exposed(1);
  // The lot constructs the continuation key dynamically, only after a save.
  await page.tap('.shoot-pause');
  await page.tap('.shoot-scenes');
  const label = page.locator('.slate-card.plant span');
  const first = await label.innerText();
  await page.tap('#btn-lang');
  const second = await label.innerText();
  assert.deepEqual([first, second].sort(), ['Continue filming', '接着拍']);
  await page.tap('#btn-lang');
  await page.tap('.slate-card.plant');
  await ready();
  await page.waitForFunction(() => getComputedStyle(document.body, '::before').visibility === 'hidden');
  await wait('s.day===2 && !s.transition && s.ringCloseUp===1 && s.clock===0 && s.sockets===0');
  await shot('09-plant-four-rings');
  await wait('s.day===2 && s.clip');
  assert.equal(await omt('o.state.ringCloseUp'), 0);
  assert.ok(await omt('o.state.clock>2.9'));
  assert.equal(await omt('o.state.income'), -1);
  async function unclip() {
    const { kink } = await marks();
    await stroke(kink, [{ x: kink.x - 72, y: kink.y - 10 }], 'kink');
  }
  // A late release can fund the lift but leave too little for the
  // portrait. The first press meets a wing. A deliberate retake follows.
  // With a single collecting blade the first half of the day is
  // enough lost light to leave only two whole seeds after the lift.
  assert.ok(await omt('o.state.target.filled===0 && !o.state.target.ready'));
  await shot('09-plant-empty-ring');
  await wait('s.clock>29.5', 46);
  await unclip();
  await wait('s.target?.warning && s.direction==="sun" && !s.hint', 43);
  await shot('09-plant-sunset');
  await wait('s.moon', 14);
  const dusk = await omt('o.state');
  assert.ok(dusk.store >= 4 && dusk.store < 7.9 && !dusk.shootable);
  await raise();
  await wait('s.shootable && s.covered');
  const cost = await omt('o.state.sockets');
  assert.ok(cost < 4);
  await prop('red');
  assert.equal(await omt('o.state.pose'), -1);
  await shot('09-plant-four-sockets');
  await wait('!s.covered && s.shootable');
  assert.equal(await omt('o.state.consumed'), 0);
  await prop('red');
  await wait('s.failed && s.printReady && s.receipt?.age>1');
  assert.equal(await omt('o.state.photos'), 1);
  assert.equal(await omt('o.state.done'), 1);
  assert.equal(await omt('o.state.receipt.shown'), cost);
  await shot('09-plant-missed-night');
  await wait('s.receipt.retry && s.hint==="slate"');
  assert.equal(await omt('o.state.slate'), '↻');
  const ring = page.locator('.guide-target:visible').first();
  await ring.waitFor();
  await shot('09-plant-retake');
  // Compare the ring and its projected grip in the same animation
  // frame. Touch the visible cue even if the board has risen since.
  const { centre, slate } = await ring.evaluate((node) => {
    const box = node.getBoundingClientRect();
    return {
      centre: { x: box.x + box.width / 2, y: box.y + box.height / 2 },
      slate: window.__omt.state.marks.slate,
    };
  });
  assert.ok(Math.hypot(centre.x - slate.x, centre.y - slate.y) < 4, JSON.stringify({ centre, slate }));
  await tap(centre);
  await wait('s.day===2 && s.clock<3');
  assert.equal(await omt('o.state.ringCloseUp'), 0);
  assert.equal(await omt('o.saved.retakes'), 2);
  assert.ok(await omt('o.state.sockets===0 && !o.state.receipt && o.state.photos===1'));
  await wait('s.clip');
  await prop('camera');
  await wait('s.rail && s.direction==="sun" && !s.hint');
  await shot('09-plant-rail');
  await unclip();
  await wait('s.elbow<.05 && s.store>=1 && s.hint==="leaf"');
  await leaf();
  await wait('s.sockets>0 && s.sockets<4 && !s.moon');
  await shot('09-plant-collect');
  await wait('s.store===8 && s.nightCue && s.target?.ready && !s.moon && s.low && s.hint!=="stem"', 47);
  await shot('09-plant-wait-for-moon');
  // Inspect the lit frame even if capturing the previous still spans dusk.
  await wait('s.target?.moonLit && !s.target.warning && s.target.filled===4', 5);
  await shot('09-plant-frame-lit');
  await wait('s.moon && s.dark>.99 && s.hint==="stem"', 8);
  assert.equal(await omt('o.state.shootable'), false);
  await prop('camera');
  await wait('s.preview>.9 && s.corner===0xff8b3c');
  await shot('09-plant-low-frame');
  await wait('s.preview===0');
  await raise();
  await wait('s.shootable');
  assert.ok(await omt('o.state.sockets===4 && !o.state.covered && o.state.store>=4'));
  assert.equal(await omt('o.state.shot'), -1);
  await prop('red');
  await wait('s.transit?.fraction>.32 && s.delivered===1');
  await shot('09-plant-flight');
  await wait('s.delivered===3');
  assert.equal(await omt('o.state.shot'), -1);
  await shot('09-plant-lit');
  await wait('s.eject>.35 && s.delivered===4');
  await shot('09-plant-paper');
  await wait('s.shot>0');
  assert.equal(await omt('o.saved.done'), 2);
  await wait('s.photos===2');
  assert.equal(await omt('o.state.printReady'), false);
  assert.ok(await omt('o.state.consumed===4 && o.state.bank-o.state.store>3.99 && !o.state.lit.some(Boolean)'));
  await exposed(2);
  const old = await omt('o.state.handles');
  await wait('s.heat.fork && s.offer');
  assert.deepEqual(await omt('o.state.handles.slice(0,' + old.length + ')'), old);
  assert.equal(await omt('o.state.proof'), null);
  for (const i of [0, 1]) {
    const m = await marks();
    await stroke(m.prongs[i], [m.routes[i]], 'root');
    await wait('s.pool?.index===' + (i + 1) + ' && !s.pool.dry');
    if (i === 1) await shot('09-plant-drink');
  }
  await wait('s.heat.plan && s.heat.detail===1 && s.heat.firstWilt>1.2 && s.heat.folds.includes(s.heat.example)', 32);
  assert.equal(await omt('o.state.heat.loss[o.state.heat.example]'), 0);
  await shot('09-plant-roll');
  await wait('s.hint==="fold" && s.heat.suggest !== s.heat.example');
  await wait('s.heat.plan && s.heat.over && s.stocks[1]===0', 48);
  await prop('sun');
  await wait('s.heat.shade && !s.lit.some(Boolean) && !s.gold && !s.heat.over');
  assert.equal(await omt('o.state.proof'), null);
  const shaded = await omt('o.state');
  assert.equal(shaded.direction, 'shade');
  await wait('s.burns>' + shaded.burns, 5);
  assert.ok((await omt('o.state.store')) < shaded.store);
  await prop('sun');
  for (const leaf of (await marks()).leaves.keys()) {
    if (!leaf) continue;
    await tap((await marks()).leaves[leaf]);
    await wait('s.heat.folds.includes(' + leaf + ')', 4);
  }
  await wait('!s.heat.shade && s.heat.steady>=2.2');
  assert.equal(await omt('o.state.primed'), false);
  await prop('card');
  await wait('s.proof?.pick');
  const pair = (await marks()).routes;
  assert.equal(pair[1].x > pair[0].x, await omt('o.saved.springRight'));
  await shot('09-plant-routes');
  await tap((await marks()).routes[0]);
  await wait('s.proof.frown && s.proof.current===1');
  await shot('09-plant-dry-root');
  await wait('s.proof.attempts===1 && s.proof.pick');
  const [dry, wet] = await omt('o.state.proof.results');
  assert.equal(dry.seconds, wet.seconds);
  assert.ok(!dry.reached && !dry.fed && wet.reached && wet.fed);
  assert.equal(await omt('o.state.done'), 2);
  await tap((await marks()).routes[1]);
  await wait('s.proof.verdict >= 0.1');
  const win = await omt('o.state.proof');
  assert.ok(!win.pick && !win.pass);
  assert.deepEqual(win.results, [wet, dry]);
  await shot('09-plant-wet-root');
  await wait('s.proof.pass && s.primed');
  assert.equal(await omt('o.state.shot'), -1);
  await prop('red');
  await wait('s.consumed===2');
  assert.equal(await omt('o.state.shot'), -1);
  await exposed(3);
  await phase('quiz');
  const prompt = page.locator('#interview .speech h2');
  const original = await prompt.innerText();
  const key = await omt('o.quizAnswer');
  await page.tap('#btn-lang');
  assert.notEqual(await prompt.innerText(), original);
  assert.equal(await omt('o.quizAnswer'), key);
  await page.tap('#btn-lang');
  assert.equal(await prompt.innerText(), original);
  assert.ok((await page.locator('#interview .press-back').boundingBox()).height >= 44);
  for (let i = 0; i < 3; i++) {
    let correct = await omt('o.quizAnswer');
    const choose = (option) => page.locator('#interview .opts button').nth(option).tap();
    if (!i) {
      await choose((correct + 1) % 4);
      await game(() => window.__omt.interview?.state === 'retry');
      await choose((correct + 2) % 4);
      await game(() => window.__omt.interview?.state === 'retry');
      const crossed = page.locator('#interview .opts button.wrong:disabled');
      assert.equal(await crossed.count(), 2);
      await page.reload();
      await ready();
      await phase('quiz');
      assert.equal(await crossed.count(), 2);
      correct = await omt('o.quizAnswer');
    }
    await choose(correct);
    await game(() => window.__omt.interview?.state === 'photo');
    const why = page.locator('#interview #why');
    assert.ok((await why.isVisible()) && (await why.innerText()).length > 5);
    assert.equal(await omt('o.state.grip'), undefined);
    await page.tap('#interview #go');
  }
  await phase('wrap');
  const saved = await omt('o.saved');
  assert.deepEqual([saved.stats.shots, saved.stats.first, saved.stats.asked, saved.stats.right], [2, 0, 3, 2]);
  const log = await omt('o.log');
  for (const [kind, n] of [
    ['take', 4],
    ['got-shot', 3],
    ['quiz', 5],
  ])
    assert.equal(log.filter((e) => e.kind === kind).length, n);
  await page.reload();
  await ready();
  await phase('wrap');
  assert.deepEqual(await omt('o.log'), log);
  assert.equal(await page.locator('.contact-prints img,.newspaper img').count(), 6);
  const album = await page.evaluate(() => localStorage.getItem('omt.photos.plant.v1')?.length);
  assert.ok(album > 0 && album < 600000);
  console.log('Plant album', album, 'characters including six JPEGs');
  await page.waitForFunction(() => getComputedStyle(document.body, '::before').visibility === 'hidden');
  await page.locator('.contact-prints img').first().waitFor();
  async function captionsFit() {
    const widths = await page
      .locator('.newspaper .photo-fact')
      .evaluateAll((lines) => lines.map((el) => [el.textContent.trim().length, el.scrollWidth, el.clientWidth]));
    assert.equal(widths.length, 3);
    assert.ok(widths.every(([letters, ink, box]) => letters > 0 && box > 0 && ink <= box + 1));
  }
  await captionsFit();
  await shot('09-plant-wrap');
  await page.tap('#notebook summary');
  assert.equal(await page.locator('#notebook .answers li').count(), 3);
  assert.ok((await page.locator('#notebook .answers li').allTextContents()).every((line) => /[？?]/.test(line)));
  assert.match(await page.locator('.root-answer').innerText(), /干的那条|dry root/);
  assert.match(await page.locator('.rolled-leaf').innerText(), /气孔|pores/);
  assert.equal(await page.locator('#notebook ol').first().locator('li').count(), 3);
  await page.tap('#btn-lang');
  assert.equal(await page.locator('#notebook[open]').count(), 1);
  await captionsFit();
  assert.ok((await page.locator('#notebook .answers li').allTextContents()).every((line) => /[？?]/.test(line)));
  await page.tap('#btn-lang');
  await page.tap('#notebook summary');
  await page.locator('.contact-prints img').first().tap();
  await page.waitForSelector('.album-zoom[open]');
  const enlarged = page.locator('.album-zoom img');
  const firstPrint = await enlarged.getAttribute('src');
  await page.waitForFunction(() => document.querySelector('.album-zoom img')?.naturalWidth >= 700);
  await touch('Start', { x: width * 0.7, y: height * 0.51 });
  await touch('Move', { x: width * 0.45, y: height * 0.51 });
  await touch('Move', { x: width * 0.25, y: height * 0.51 });
  await touch('End');
  await page.waitForSelector('.album-zoom[open]');
  assert.notEqual(await enlarged.getAttribute('src'), firstPrint);
  await page.tap('.album-zoom .album-close');
  await page.tap('.read-paper');
  await page.waitForSelector('.newspaper.reading');
  const paper = await page.locator('.newspaper').boundingBox();
  assert.ok(paper.width > width * 0.5 && paper.height < height);
  await page.tap('.read-paper');
  await page.tap('#scenes');
  await page.waitForSelector('.slate-card.plant');
  assert.match(await label.innerText(), /Wrapped|已杀青/);
  await page.tap('.slate-card.plant');
  await ready();
  await phase('wrap');
  await page.tap('#again');
  await phase('live');
  assert.ok((await omt('o.saved.run')) > saved.run);
  assert.equal(await omt('o.saved.springRight'), !saved.springRight);
  assert.equal(await omt('o.state.photos'), 0);
  await page.reload();
  await page.waitForSelector('#modal #go');
  const playing = await page.locator('#modal #go').innerText();
  assert.match(playing, /^(Continue filming|接着拍)$/);
  await ready();
  await wait('s.day===1 && s.time>.3');
  assert.equal(await omt('o.state.photos'), 0);
  await page.tap('.shoot-pause');
  await page.tap('.shoot-scenes');
  await page.waitForSelector('.slate-card.plant[aria-current="location"]');
  assert.equal(await label.innerText(), playing);
  assert.deepEqual(await earlier(), books);
  await session.detach();
  console.log(
    'Plant ok: three days, saved food at night, matched water routes, six prints, interviews, resume and replay'
  );
}
