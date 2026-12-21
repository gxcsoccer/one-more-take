// Launch from the lot, use the real grips and verify each checkpoint.
// npm run smoke plays the whole lot. Pass one stable scene id to start with a fresh save.
import { gameWait } from './game-time.mjs';
import { chromium } from 'playwright-core';
import { mail } from './mail.mjs';
import { ice } from './ice.mjs';
import { stunt } from './stunt.mjs';
import { bath } from './bath.mjs';
import { watchWords } from './words.mjs';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';

const plays = { bath, stunt, ice, mail };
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

try {
  for (const id of only ? [only] : ids) {
    console.time(id);
    await plays[id]({ page, root: root + '?lot', shot, phase, omt, drag });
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
