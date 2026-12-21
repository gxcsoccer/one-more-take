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
  async function leaf(high = false) {
    const m = await marks(),
      a = high ? m.stalk : m.leaves[0];
    await stroke(
      a,
      [{ x: a.x - 0.252 * Math.min(width / 1.3, height), y: a.y - 0.028 * height }],
      high ? 'stalk' : 'leaf'
    );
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
  await wait('s.flight>2.9', 32);
  assert.ok(!(await omt('o.state.primed')));
  await leaf(true);
  await wait('s.lit[2]');
  await raise();
  await wait('s.shootable', 34);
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
  await wait('s.day===2 && s.clip');
  assert.ok(await omt('o.state.clock>2.9'));
  assert.equal(await omt('o.state.income'), -1);
  async function unclip() {
    const { kink } = await marks();
    await stroke(kink, [{ x: kink.x - 72, y: kink.y - 10 }], 'kink');
  }
  // Keep the head low until the moon comes up. Shooting the empty frame
  // gives a preview. A late climb then leaves too little food for the pose.
  await unclip();
  await wait('s.moon && s.store>=8', 70);
  assert.equal(await omt('o.state.shootable'), false);
  await prop('camera');
  await wait('s.preview>.9');
  assert.equal(await omt('o.state.pose'), -1);
  await wait('s.preview===0');
  await raise();
  await wait('s.shootable && s.store<4');
  await wait('s.short && s.shootable', 19);
  assert.equal(await omt('o.state.consumed'), 0);
  await shot('09-plant-four-sockets');
  await prop('red');
  await wait('s.failed && s.printReady');
  assert.equal(await omt('o.state.photos'), 1);
  assert.equal(await omt('o.state.done'), 1);
  await shot('09-plant-missed-night');
  await prop('slate');
  await wait('s.day===2 && s.clock<3');
  assert.equal(await omt('o.saved.retakes'), 2);
  await wait('s.clip');
  await unclip();
  await wait('s.elbow<.05 && s.store>=1');
  if (!(await omt('o.state.lit[2]'))) await leaf(true);
  await wait('s.lit.filter(Boolean).length>1 && s.clock>16 && s.store>=7');
  const { stem, frame } = await marks();
  assert.ok(stem.y - frame.y > height * 0.19);
  await stroke(stem, [{ x: stem.x, y: frame.y - 0.018 * height }], 'stem');
  await wait('s.height>=s.frameHeight-.45');
  await prop('camera');
  assert.ok(await omt('!o.state.moon && o.state.pose<0 && !o.state.preview'));
  assert.ok(['sun', 'moon', 'sit'].includes(await omt('o.state.nightCue')));
  await shot('09-plant-wait-for-moon');
  await wait('s.moon && s.dark>.99 && s.shootable', 58);
  assert.equal(await omt('o.state.shot'), -1);
  await prop('red');
  await wait('s.consumed===2');
  assert.equal(await omt('o.state.shot'), -1);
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
  }
  await wait('s.heat.plan && s.heat.detail===1 && s.heat.firstWilt>1.2 && s.heat.folds.includes(s.heat.example)', 32);
  assert.equal(await omt('o.state.heat.loss[o.state.heat.example]'), 0);
  await shot('09-plant-roll');
  await wait('s.hint==="fold" && s.heat.suggest !== s.heat.example');
  await wait('s.heat.plan && s.heat.over && s.stocks[1]===0', 48);
  await prop('parasol');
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
  await wait('s.proof.attempts===1 && s.proof.pick');
  const [dry, wet] = await omt('o.state.proof.results');
  assert.equal(dry.seconds, wet.seconds);
  assert.ok(!dry.reached && !dry.fed && wet.reached && wet.fed);
  assert.equal(await omt('o.state.done'), 2);
  await tap((await marks()).routes[1]);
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
    assert.equal(await omt('o.state.flight'), -1);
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
  await shot('09-plant-wrap');
  await page.tap('#notebook summary');
  assert.equal(await page.locator('#notebook .answers li').count(), 3);
  assert.match(await page.locator('.root-answer').innerText(), /干的那条|dry root/);
  assert.match(await page.locator('.rolled-leaf').innerText(), /气孔|pores/);
  assert.equal(await page.locator('#notebook ol').first().locator('li').count(), 3);
  await page.tap('#btn-lang');
  assert.equal(await page.locator('#notebook[open]').count(), 1);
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
