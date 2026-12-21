// Run with node scripts/glyphs.mjs against either the earlier set or the live lot.
// Use Chrome's actual rendering. A missing glyph can be as wide as a full-width Han character.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  page.setDefaultTimeout(120_000); // Software WebGL on a hosted runner.
  await page.goto(server.resolvedUrls.local[0] + '?lot');
  await page.waitForSelector('#slate-title:not(:empty)');
  if (await page.getAttribute('html', 'lang') !== 'zh-CN') await page.click('#btn-lang');
  const readable = await page.locator('html[lang="zh-CN"] #slate-title').evaluate(async title => {
    await document.fonts.ready;
    // Compare the actual ink of each distinct character in the translated title.
    const chars = new Set(title.innerText.match(/\p{Script=Han}/gu));
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.canvas.width = ctx.canvas.height = 72;
    const style = getComputedStyle(title);
    ctx.font = style.fontWeight + ' 48px ' + style.fontFamily;
    const ink = char => {
      ctx.clearRect(0, 0, 72, 72);
      ctx.fillText(char, 8, 60);
      return ctx.canvas.toDataURL();
    };
    const missing = new Set([ink(' '), ink('□'), ink('\uFFFD'), ink('\u{10FFFF}')]);
    const drawn = [...chars].map(ink);
    return drawn.length >= 2 && new Set(drawn).size === drawn.length && !drawn.some(g => missing.has(g));
  });
  await page.screenshot({ path: 'qa-out/00-title-zh.png' });
  if (!readable) throw new Error('Chinese title has missing, blank or repeated glyphs. See qa-out/00-title-zh.png');
} finally {
  await browser?.close();
  await server.close();
}
