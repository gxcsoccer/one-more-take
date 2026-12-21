// Launch from the lot, use the real grips and verify each checkpoint.
// npm run smoke plays the whole lot. Pass one stable scene id to start with a fresh save.
import { gameWait } from './game-time.mjs';
import { chromium } from 'playwright-core';
import { cookie } from './cookie.mjs';
import { mail } from './mail.mjs';
import { ice } from './ice.mjs';
import { stunt } from './stunt.mjs';
import { bath } from './bath.mjs';
import { wardrobe } from './wardrobe.mjs';
import { blackout } from './blackout.mjs';
import { watchWords } from './words.mjs';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';

const plays = { monster, blackout, wardrobe, bath, stunt, ice, mail, cookie };
const ids = Object.keys(plays);
const [only, ...rest] = process.argv.slice(2);
if (rest.length || (only !== undefined && !ids.includes(only))) throw new Error('Expected one of: ' + ids.join(', '));
if (process.env.SCENE_COUNT && Number(process.env.SCENE_COUNT) !== ids.length) throw new Error('Update the scene matrix in ci.yml');

const out = 'qa-out';
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'error' });
await server.listen();
// Without a usable GPU (CI, and any machine that is not a Mac) the game is
// rendered in software and runs in slow motion: use 1x and allow far more time.
const SOFT = !!process.env.CI || process.platform !== 'darwin', SLOW = SOFT ? 8 : 1;
const gpu = SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu'];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...gpu, '--ignore-gpu-blocklist'] });
const root = server.resolvedUrls.local[0];
// Each isolated job starts without its own save. Leave distinct entries in
// earlier books so the existing cross-scene checks still catch a wipe.
const earlier = only ? ids.slice(0, ids.indexOf(only)) : [];
const storageState = {
  cookies: [],
  origins: [{ origin: new URL(root).origin, localStorage: earlier.map(level => ({
    name: 'omt.scene.' + level + '.v1',
    value: JSON.stringify({ v: 1, entries: [{ level, run: 1, kind: 'take', shot: 'previous', at: '2026-01-01', objectives: [] }] }),
  })) }],
};
const page = await browser.newPage({ storageState, viewport: SOFT ? { width: 1024, height: 768 } : { width: 1180, height: 820 }, deviceScaleFactor: SOFT ? 1 : 2, hasTouch: true });
page.setDefaultTimeout(30000 * SLOW);
await page.addInitScript(watchWords);
// Only the software-rendered CI jobs use the stage's render-scale knobs.
// Keep the tablet viewport, touch geometry, shadows, bloom and game clock.
if (only && process.env.CI) {
  await page.addInitScript(id => {
    const url = new URL(location.href);
    if (url.searchParams.get('scene') !== id) return;
    url.searchParams.set('pr', '.5');
    url.searchParams.set('sm', '512');
    history.replaceState(history.state, '', url);
  }, only);
}
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => m.type() === 'error' && errors.push(m.text()));
page.on('response', r => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
const fail = msg => { throw new Error(msg); };
const omt = expr => page.evaluate(`(() => { const o = window.__omt; return ${expr}; })()`);
const shot = name => page.screenshot({ path: `${out}/${name}.png` });
const game = gameWait(page);
const phase = p => game(want => window.__omt.phase === want, p);

async function drag(from, to, steps = 12) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
  await page.mouse.up();
  // Let the released piece settle even when a single frame takes longer than 80 ms.
  await game(start => window.__omt.seconds - start >= .08, await omt('o.seconds'));
}

async function monster() {
  await page.goto(root);
  const old = {
    'omt.save.v1': JSON.stringify({ v: 1, lang: 'zh', sound: true, scenes: { '01': { completed: 1 }, '02': { takeNo: 2 } } }),
    'omt.evidence.v2': JSON.stringify([{ level: '02', shot: 'dark', kind: 'take' }]),
  };
  await page.evaluate(old => { for (const [key, value] of Object.entries(old)) localStorage.setItem(key, value); }, old);
  // Old save slots never start a different film automatically.
  await page.reload();
  await page.waitForSelector('.slate-card[data-scene="monster"]');
  if ((await page.locator('.slate-card').evaluateAll(cards => cards.map(c => c.dataset.scene))).join() !== 'monster,blackout,wardrobe,bath,ice,mail,cookie,stunt' ||
      await page.evaluate(() => !!window.__omt))
    fail('Expected all registered scenes on the lot');
  if (await page.getAttribute('html', 'lang') !== 'zh-CN') fail('Lost the language preference');
  await shot('01-lot-zh');
  await page.click('#btn-lang');
  await shot('02-lot');
  await page.click('.slate-card[data-scene="monster"]');
  await page.waitForFunction(() => window.__omt?.wave && window.__omt.art.ready, null, { timeout: 30000 * SLOW });
  const nightArt = await omt('o.art.loaded');
  for (const name of ['facade', 'floor', 'sky', 'clapper-board', 'night-bay', 'night-pane', 'target-waiting', 'target-scared', 'window-sleeper-asleep-1', 'window-sleeper-awake-1', 'model:cat', 'model:lamp']) {
    if (!nightArt.includes(name)) fail(`Shadow Monster: missing night art "${name}"`);
  }
  if (await omt('o.saved')) fail('Mistook progress in a retired scene for the new one');
  const all = (await omt('o.art.loaded')).sort();
  // The spotlight model: its lens must sit exactly at the height of the simulated light source,
  // and it must be the size of a toy, not a prop that swallows the track.
  const lampModel = (await omt('o.models')).lamp;
  if (!lampModel) fail('the spotlight model did not load');
  // Checked by rendering this file from both ends: the lens is at the model's −x end, the dome at +x.
  if ((await omt('o.lampLens')) !== '-x') fail(`the lens end of the spotlight was taken to be ${await omt('o.lampLens')}; in lamp.glb it is -x`);
  if (Math.abs(lampModel.lensHeight - 4) > 0.05) fail(`spotlight lens is ${lampModel.lensHeight} cm above the table, must be 4`);
  // Its wheels must stand on the rails. Measured from the meshes as they stand in the scene:
  // each of the four wheels has part of itself over a rail, resting on the rail top.
  const onRails = c => c.length === 4 && c.every(w => w.over > 0 && Math.abs(w.gap) < 0.08);
  const contact = await omt('o.lampContact()');
  if (!onRails(contact)) fail(`spotlight wheels are not on the rails: ${JSON.stringify(contact)}`);
  // And the check must be able to fail: with the rails 1 cm further out, no wheel reaches them.
  if (onRails(await omt('o.lampContact(1)'))) fail('the wheel-on-rail check still passes with the rails moved 1 cm out');
  if (lampModel.height < 6 || lampModel.height > 10 || lampModel.depth > 13 || lampModel.width > 10) fail(`spotlight size is off: ${JSON.stringify(lampModel)}`);
  console.log(`spotlight model: ${JSON.stringify(Object.fromEntries(Object.entries(lampModel).map(([k, v]) => [k, +v.toFixed(2)])))}`);
  // The cat model: compare the head and body from sim/cat.ts. Looking at the cat
  // from the front, nearly every point the rule samples must land on the model, close to its surface,
  // or the picture and the verdict part ways. It must also face the audience: found from its eyes.
  const catModel = (await omt('o.models')).cat;
  if (!catModel) fail('the cat model did not load');
  if (catModel.eyeVerts < 8) fail(`the cat's eyes were not found in its texture (${catModel.eyeVerts} yellow points on the head), so its facing is a guess`);
  if (catModel.covered < 0.92) fail(`only ${Math.round(catModel.covered * 100)}% of the judged cat lies on the cat model`);
  if (catModel.surfaceGap > 0.35) fail(`the judged cat surface is ${catModel.surfaceGap.toFixed(2)} cm from the model's on average`);
  if (catModel.height < 7 || catModel.height > 9.5 || catModel.width > 6 || catModel.depth > 5.4) fail(`cat size is off: ${JSON.stringify(catModel)}`);
  console.log(`cat model: ${JSON.stringify(Object.fromEntries(Object.entries(catModel).map(([k, v]) => [k, +v.toFixed(2)])))}`);
  if (!(await page.isVisible('.controls')) || !(await page.textContent('.controls')).includes('Slide the lamp'))
    fail('Expected the touch gesture before the first key');
  const lame = await browser.newPage({ viewport: page.viewportSize(), locale: 'en-US' });
  await lame.addInitScript(watchWords);
  lame.on('console', m => { if (/Raw translation key|Missing .* translation/.test(m.text())) errors.push(m.text()); });
  await lame.route('**/assets/{floor.png,monster/target-4-spooked.webp}', r => r.fulfill({ status: 404, body: '' }));
  // A second 3D page next to the first is slow under software rendering: allow for it, and do not
  // wait for the load event, only for the game to report that its art has finished loading.
  lame.setDefaultTimeout(30000 * SLOW);
  await lame.goto(`${server.resolvedUrls.local[0]}?scene=monster`, { waitUntil: 'commit' });
  await lame.waitForFunction(() => window.__omt && window.__omt.art.ready, null, { timeout: 30000 * SLOW });
  if (!(await lame.textContent('.controls')).includes('Slide the lamp')) fail('Mouse alone selected keyboard help');
  await lame.keyboard.press('Tab');
  if (!(await lame.textContent('.controls')).includes('W / S')) fail('Keyboard instructions missing after Tab');
  const some = await lame.evaluate(() => window.__omt.art.loaded.sort());
  const pair = await lame.evaluate(() => {
    const o = window.__omt;
    o.show(2, 2);
    return o.targetHomes.map(h => h.spot.face);
  });
  if (pair.join() !== 'target-5-waiting,target-waiting') fail('A missing pose should affect only that actor and use the original pair');
  await lame.close();
  const missing = all.filter(n => !some.includes(n));
  if (missing.join() !== 'floor,target-4-spooked') fail('Unexpected missing art: ' + missing.join());
  const acted = state => game(s => window.__omt.interview?.state === s, state);
  const answer = async (translate = false) => {
    await phase('quiz');
    const index = await omt('o.quizAnswer'), n = await omt('o.stats.asked');
    const words = () => page.locator('.speech h2, .opts span').allTextContents();
    const before = await words();
    if (translate) {
      await page.click('#btn-lang');
      const after = await words();
      if (after.length !== 5 || !after.every(s => /\p{Script=Han}/u.test(s)) || index !== await omt('o.quizAnswer'))
        fail('Question or choices did not switch to Chinese in place');
      await shot('48-monster-question-zh');
      await page.click('#btn-lang');
      if (JSON.stringify(before) !== JSON.stringify(await words())) fail('Translating changed the order');
    }
    await page.click(`.opts button[data-i="${index}"]`);
    if (translate) await page.click('#btn-lang');
    await acted('photo');
    if (await omt('o.interview.photos') !== n + 1 || await omt('o.stats.asked') !== n + 1)
      fail('Expected one new press photo and one completed question');
    if (translate) {
      if (!(await page.textContent('.speech h2')).includes('答对了')) fail('Wrong feedback language');
      await page.click('#btn-lang');
      if (!(await page.textContent('.speech h2')).startsWith('Correct!') || await page.locator('.opts button:enabled').count() ||
        await omt('o.stats.asked') !== 1 || await omt('o.stats.right') !== 0) fail('Lost the retry or verdict');
    }
    if (n === 2) await shot('50-monster-ray');
    await page.click('#go');
  };
  const board = async word => {
    if (!(await page.evaluate(w => window.hasPaintedLabel(w), word))) fail('Missing clapper label ' + word);
  };
  const tablet = page.viewportSize();
  for (const { width, height } of [{ width: 1366, height: 1024 }, { width: 1180, height: 820 }, tablet]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(s => window.__omt.fitted === s, `${width}x${height}`, { timeout: 15000 * SLOW });
    const { wallWidth, grips } = await omt('o.framing');
    if (wallWidth < width * 0.68) fail(`Shadow Monster: the building spans only ${wallWidth} of ${width}px`);
    if (!grips.every(p => p.x >= 30 && p.x <= width - 30 && p.y >= 30 && p.y <= height - 30)) {
      fail(`Shadow Monster: a 60px grip crosses the frame at ${width}x${height}: ${JSON.stringify(grips)}`);
    }
  }
  await page.click('#go');
  await phase('live');
  await page.click('.shoot-pause');
  await page.waitForSelector('body.shoot-paused');
  await page.click('#btn-lang');
  if (await page.textContent('.shoot-restart') !== '从头开始' || await page.textContent('.shoot-scenes') !== '选场次')
    fail('Pause menu did not translate');
  await board('开拍！');
  await shot('39-monster-pause-zh');
  await page.click('#btn-lang');
  const enabled = await page.getAttribute('#btn-sound', 'aria-pressed');
  await page.click('#btn-sound');
  if (!enabled || await page.getAttribute('#btn-sound', 'aria-pressed') === enabled || await omt('o.activeSounds'))
    fail('Shadow Monster: pause did not silence the set or expose the sound switch');
  await page.click('#btn-sound');
  await page.click('.shoot-resume');
  // One pointer; a cut can arrive before the second drag on an easy window.
  // A hit starts a 1.05 s cheer. Stop waiting as soon as it starts, even
  // when a software renderer finishes the move before its settle deadline.
  const settle = async (count, ms) => game(([n, until]) =>
    window.__omt.stats.scared !== n || window.__omt.seconds >= until, [count, await omt('o.seconds') + ms / 1000]);
  const put = async (what, v) => {
    const before = await omt('o.stats.scared');
    for (let i = 0; i < 4; i++) {
      if ((await omt('o.stats.scared')) !== before) return;
      await drag((await omt('o.handles'))[what], await omt(what === 'lamp' ? `o.lampAt(${v})` : `o.duckAt(${v})`));
      await settle(before, 250);
      if (Math.abs((await omt(what === 'lamp' ? 'o.pair.lampZ' : 'o.pair.duckX')) - v) < 0.4) return;
    }
    fail(`Shadow Monster: could not drag the ${what} to ${v}: ${JSON.stringify(await omt('o.pair'))}`);
  };
  const clap = async () => {
    await board('ACTION!');
    const c = await omt('o.clapper');
    await page.mouse.click(c.x, c.y);
    await phase('shot');
  };
  const reloadTake = async exit => {
    const saved = await omt('o.saved');
    if (exit) {
      await page.click(exit);
      await page.click('.slate-card[data-scene="monster"]');
    } else await page.reload();
    await page.waitForFunction(() => window.__omt?.art.ready && document.getElementById('restart'), null, { timeout: 30000 * SLOW });
    const back = await omt('o.saved');
    if (back.run !== saved.run || back.stats.scared !== saved.stats.scared || back.stats.shots !== saved.stats.shots) {
      fail('Shadow Monster: reload changed the run or its scores');
    }
    await page.click('#go');
  };
  const missed = async direction => {
    await clap();
    if (direction === 'left') await reloadTake();
    await game(d => window.__omt.advice === d, direction, 10);
    if (!(await omt('o.lampOn')) || (await omt('o.reading.clean'))) fail('Shadow Monster: a miss should reveal the wrong pose');
    await board('ACTION!');
    await shot('44-monster-' + direction);
    await phase('blind');
    await board('ACTION!');
    if (direction === 'closer') {
      await reloadTake();
      await phase('blind');
      if ((await omt('o.advice')) !== direction) fail('Shadow Monster: lost the correction on reload');
    }
    const tries = await omt('o.stats.shots');
    await page.keyboard.press('Space');
    if ((await omt('o.stats.shots')) !== tries) fail('Shadow Monster: a retry must need a new move');
  };
  const cast = new Set(nightArt.filter(s => /^target-\d+-/.test(s)));
  if (cast.size !== 18) fail('Expected six full sets of three reactions');
  const seen = new Set(), reactions = new Set();
  for (let n = 0; n < 17; n++) {
    await game(k => {
      const o = window.__omt;
      return o.stats.scared === k && o.phase === (k < 13 ? 'live' : 'blind');
    }, n);
    const homes = await omt('o.targetHomes');
    if (homes.length !== (n >= 8 && n < 12 ? 2 : 1)) fail('Shadow Monster: wrong number of glowing windows');
    for (const home of homes) {
      if (Math.abs(home.spot.x - home.window.x) > 0.01 || Math.abs(home.spot.y - home.window.y) > 0.01) fail(`Shadow Monster: neighbour in wrong room: ${JSON.stringify(home)}`);
    }
    if ([0, 4, 8, 12].includes(n)) seen.clear();
    const roles = await omt('o.target.cast');
    const checkFaces = (rooms, hit) => rooms.forEach(({ spot }, i) => {
      const actor = roles[i];
      const pose = !hit ? 'waiting' : seen.has(actor) ? 'spooked' : 'scared';
      const name = `target-${actor}-${pose}`;
      if (hit ? !(spot.scale > 1.8 && spot.z > 2) : spot.scale !== 1) fail('Window popped outside its cheer or stayed flat: ' + name);
      if (spot.face !== name || spot.glow !== name) fail(`Window at target ${n + 1} expected ${name}, got ${spot.face}/${spot.glow}`);
      reactions.add(name);
    });
    checkFaces(homes, false);
    if (n === 4 || n === 12) {
      await game(() => document.getElementById('burst').hidden && document.getElementById('caption').textContent);
      if (!(await omt('o.lampOn && !!o.target.band && !o.target.sleepers.length'))) fail('Shadow Monster: teach height in the light, without sleepers');
      if (!['Make the monster this tall!', '让金眼睛和黄条一样高！'].includes(await page.textContent('#caption'))) fail('Shadow Monster: missing height caption');
    }
    if (n === 1 || n === 5) {
      // Even a pose already covering the next window cannot win or wake anyone.
      const before = await omt('[o.stats.time, o.seconds]');
      await game(([t, s]) => window.__omt.stats.time > t + 1.25 && window.__omt.seconds > s + 1.25, before);
      if ((await omt('o.stats.scared')) !== n || (await omt('o.stats.woke')) || (await omt('o.scare'))) fail('Shadow Monster: the pose carried across the cut scored or woke someone');
      if (n === 1 && !(await omt('o.reading.clean'))) fail('Shadow Monster: no longer testing overlapping windows');
    }
    if (n === 5) {
      if (!(await omt('o.reading.sleepers.some(v => v >= 0.25)'))) fail('Shadow Monster: no sleeper under the carried pose');
      // At this known wrong pose the window and height are correct, but a single sleeper is covered.
      await put('duck', 1);
      await put('lamp', 58);
      await game(() => window.__omt.stats.woke >= 1 && window.__omt.advice);
      await shot('41-monster-woke');
      const before = await omt('[o.stats.time, o.seconds]');
      await game(([t, s]) => window.__omt.stats.time > t + 4 && window.__omt.seconds > s + 4, before, 30);
      if (!(await omt('o.stats.woke === 1 && o.stats.scared === 5'))) fail('Shadow Monster: one resting pose counted more than once');
      await page.click('.shoot-pause');
      await reloadTake('.shoot-scenes');
      await phase('live');
      if (!(await omt('o.saved.woken[0] && o.stats.woke === 1'))) fail('Shadow Monster: forgot who already woke on this target');
    }
    if (n >= 8 && n < 12) {
      if (!(await omt('o.catX === o.target.catX'))) fail('Shadow Monster: the cat did not land on its ledge');
      if (n === 9) await shot('42-monster-cat');
    }
    // The first pose deliberately covers the next neighbour too.
    const to = n === 0 ? { lampZ: 51.25, duckX: 4 } : await omt('o.answer');
    if (n === 13) {
      await shot('43-monster-dark');
      await put('duck', 28);
      await missed('left');
      await put('duck', to.duckX);
      await put('lamp', 94);
      await missed('closer');
      checkFaces(await omt('o.targetHomes'), false);
    }
    if (n < 4) {
      await put('lamp', to.lampZ);
      await settle(n, 700);
      if (n === 3 && (await omt('o.stats.scared')) !== n) fail('Shadow Monster: the lamp alone scared the top-floor neighbour');
      if ((await omt('o.stats.scared')) === n) await put('duck', to.duckX);
    } else {
      const first = n === 8 || n === 10 ? 'lamp' : 'duck';
      await put(first, first === 'lamp' ? to.lampZ : to.duckX);
      if ((await omt('o.stats.scared')) === n && (n >= 13 || !(await omt('o.reading.clean')))) {
        if (first === 'lamp') await put('duck', to.duckX);
        else await put('lamp', to.lampZ);
      }
    }
    if (n >= 13) {
      if ((await omt('o.lampOn'))) fail('Shadow Monster: the prediction was lit before ACTION');
      await clap();
    }
    await game(k => window.__omt.stats.scared === k + 1, n);
    await game(() => window.__omt.phase !== 'cheer' || window.__omt.targetHomes.every(h => h.spot.scale >= 2));
    const popped = await omt('o.targetHomes');
    checkFaces(popped, true);
    if (popped.length === 2) {
      const [a, b] = popped.map(h => h.spot);
      if (Math.abs(a.x - b.x) < 7.6 * a.scale && Math.abs(a.y - b.y) < 8.6 * a.scale) fail('Overlapping windows during the cheer');
    }
    roles.forEach(id => seen.add(id));
    if (n === 2) await shot('40-monster-scared');
    if (n === 10) await shot('42-monster-reactions');
    if (n === 13) await shot('45-monster-hit');
  }
  if ([...cast].some(name => !reactions.has(name))) fail('Some neighbours never got their second fright');
  await phase('wrap');
  if (!(await page.textContent('#modal h1')).includes('★★★')) fail('Shadow Monster: counted retries against a first-try hit');
  await shot('46-monster-wrap');
  await page.click('#notebook summary');
  if (await page.locator('#notebook table:first-of-type tr').count() !== 5 ||
      await page.locator('#notebook table:last-of-type tr:nth-child(2) td').count() !== 6 ||
      await page.locator('#notebook table:last-of-type tr').count() !== 7) fail('Shadow Monster: missing waves or takes at wrap');
  await shot('47-monster-notebook');
  await page.click('#btn-lang');
  if (!(await page.locator('#notebook[open]').count()) || await page.textContent('#scenes') !== '选场次') fail('Lost the open notebook');
  await page.click('#btn-lang');
  await page.click('#press');
  const first = await omt('o.interview.id');
  if (await page.locator('#modal').isVisible() || !(await omt('o.lampOn'))) fail('The question covered or darkened the set');
  await page.locator('.opts button').filter({ hasText: 'Move the lamp further' }).click();
  await acted('acting');
  if (await page.locator('.wrong, .observation:visible, .opts button:enabled').count() || await omt('o.stats.asked')) fail('Revealed a verdict before acting');
  await acted('retry');
  if (!(await omt('o.interview.pose.lampZ === 98 && !o.interview.photos && !o.stats.asked')) ||
    !await page.locator('.wrong').isVisible() || await page.locator('#go').isVisible()) fail('Wrong answer did not act and retry');
  const observation = () => page.locator('.observation:visible').innerText();
  const clue = await observation();
  if (!clue.includes('25 cm')) fail('The reporter did not describe the measured miss');
  await page.click('#btn-lang');
  if (!(await observation()).includes('25 厘米')) fail('Untranslated observation after a miss');
  await page.click('#btn-lang');
  await shot('49-monster-retry');
  await page.click('.press-back');
  await page.click('#press');
  if (await omt('o.interview.id') !== first || await omt('o.interview.attempts') !== 1) fail('A miss skipped a question');
  if (await observation() !== clue || !await page.locator('.wrong').isVisible() ||
    await omt('o.interview.pose.lampZ') !== 98) fail('Returning lost the failed experiment');
  await answer(true);
  await phase('quiz');
  await reloadTake();
  await phase('wrap');
  if ((await omt('o.stats.asked')) !== 1) fail('Shadow Monster: lost the first reporter answer');
  await page.click('#press');
  for (let i = 1; i < 3; i++) await answer();
  await phase('wrap');
  if (!(await omt('o.stats.shots === 6 && o.stats.right === 2 && o.stats.first === 3'))) fail('Shadow Monster: wrong attempts or reporter score');
  const prints = () => page.locator('.newspaper img').evaluateAll(images => images.map(img => img.src));
  await page.waitForFunction(() => [...document.querySelectorAll('.newspaper img')].filter(x => x.naturalWidth === 448 && x.naturalHeight === 336).length === 3);
  const front = await prints();
  if (new Set(front).size !== 3 || !front.every(photo => photo.startsWith('data:image/jpeg;')))
    fail('Missing or duplicate press photographs');
  if (!(await page.textContent('#notebook .marks')).includes('4 / 6') || (await page.innerText('#modal')).includes('marks'))
    fail('First-try marks must stay inside the notebook');
  if ((await page.locator('#notebook .answers b').allTextContents()).join() !== '0 / 2,2 / 2,2 / 2')
    fail('A retry changed the first marks in the notebook');
  await shot('51-monster-newspaper');
  await page.click('.read-paper');
  await page.click('#btn-lang');
  if (JSON.stringify(await prints()) !== JSON.stringify(front)) fail('Translating replaced the photos');
  const labels = await page.locator('.newspaper.reading .photo-fact').allTextContents();
  if (labels.length !== 3 || !labels.every(s => /\p{Script=Han}/u.test(s))) fail('Lost the translated photo captions');
  await shot('52-monster-newspaper-zh');
  const firstPrint = page.locator('.newspaper img').first();
  await firstPrint.tap();
  const print = page.locator('.album-zoom[open] img');
  if (await print.getAttribute('src') !== front[0]) fail('Enlarged the wrong photo');
  await page.keyboard.press('ArrowLeft');
  if (await print.getAttribute('src') !== front[2]) fail('Missed the last print');
  await page.tap('.album-next');
  if (await print.getAttribute('src') !== front[0]) fail('Did not return to the first print');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.album-zoom', { state: 'detached' });
  if (!await firstPrint.evaluate(img => img === document.activeElement)) fail('Lost the position on the page');
  if (!await page.locator('.newspaper.reading').isVisible()) fail('Closing a print hid the newspaper');
  await page.click('.read-paper');
  await page.click('#btn-lang');
  const monsterRecords = await page.evaluate(() => JSON.parse(localStorage.getItem('omt.scene.monster.v1')).entries);
  if (monsterRecords.some(e => e.level !== 'monster')) fail('Shadow Monster: the new scene shared an old evidence key');
  const takes = monsterRecords.filter(e => e.kind === 'take' && e.data?.blind).map(e => e.data);
  if (takes.length !== 6 || takes.map(t => t.attempt).join() !== '1,2,3,1,1,1' || takes.some((t, i) => t.hit !== (i >= 2) || t.retake !== (t.attempt > 1) || !t.reason || !t.actualEyeHeight || !t.bandMin || !(t.bandMax > t.bandMin) || t.duckX == null || !t.lampToDuck || t.coverage == null)) {
    fail(`Shadow Monster: incomplete prediction evidence: ${JSON.stringify(takes)}`);
  }
  const finished = await omt('o.saved.run');
  const preserved = await page.evaluate(old => Object.entries(old).every(([k, v]) => localStorage.getItem(k) === v), old);
  if (!preserved) fail('A previous save or evidence file was modified');
  await reloadTake('#scenes');
  await phase('wrap');
  if (await omt('o.stats.right') !== 2 || JSON.stringify(await prints()) !== JSON.stringify(front)) fail('Leaving wrap lost the answers or photos');
  await page.click('#again');
  await phase('live');
  if ((await omt('o.saved.run')) === finished) fail('Shadow Monster: replay reused the previous take book');
  const firstReplay = await omt('o.saved.run');
  await page.click('.shoot-pause');
  await page.click('.shoot-restart');
  const question = page.locator('#restart-question');
  const firstText = await question.innerText();
  await page.click('.restart-lang');
  if (await question.innerText() === firstText) fail('Restart card did not translate');
  await page.click('.restart-lang');
  await page.click('#restart-back');
  if (await omt('o.saved.run') !== firstReplay || !(await page.isVisible('.shoot-menu'))) fail('Cancel left pause or erased the take');
  await page.click('.shoot-restart');
  await page.click('#restart-accept');
  await page.waitForSelector('body.shoot-live');
  if (await omt('o.saved.run') === firstReplay || await page.locator('.shoot-menu').isVisible()) fail('Start over stayed in pause');
  await page.reload();
  await page.click('#restart');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#restart-question', { state: 'detached' });
  if (!(await page.isVisible('#restart'))) fail('Cancelling a restart closed the title');
  await page.click('#restart');
  await page.click('#restart-accept');
  await phase('live');
  if (await omt('o.stats.scared || o.stats.woke || o.stats.shots')) fail('Shadow Monster: replay kept the previous scores');
  const kinds = monsterRecords.map(e => `${e.shot}:${e.kind}`);
  for (const wave of ['big', 'hush', 'cat', 'dark']) {
    for (const kind of ['take', 'got-shot']) if (!kinds.includes(`monster-${wave}:${kind}`)) fail(`No ${kind} for ${wave}`);
  }
  const responses = monsterRecords.filter(e => e.kind === 'quiz').map(e => e.data);
  if (responses.map(r => r.attempt).join() !== '1,2,1,1' || responses[0].right || !responses.slice(1).every(r => r.right) ||
    responses[0].question !== responses[1].question) fail('Missing or repeated reporter evidence');
  console.log('Monster ok: opening slate and saved takes, lens, wheels, cat, 17 live targets, wake, retakes, resume, three reporters and replay');
}

try {
  for (const id of only ? [only] : ids) {
    console.time(id);
    await plays[id]({ page, root, shot, phase, omt, drag });
    console.timeEnd(id);
  }
  if (errors.length) fail(`page errors:\n${errors.join('\n')}`);
  console.log('smoke ok:', only || ids.join(', '));
} catch (e) {
  await shot('zz-failure').catch(() => {});
  console.error(e.stack || String(e));
  if (errors.length) console.error(errors.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
