/** Final screenshots: home + tools in use, 360/1280, light/dark.  node scripts/shoot-final.mjs <base> <outdir> */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const base = (process.argv[2] ?? 'http://localhost:4398/hushkit').replace(/\/$/, '');
const out = process.argv[3] ?? '/workspace/local-tools-site-shots/final';
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const shots = [];
const scenes = {
  home: async (p) => {
    await p.goto(`${base}/`);
  },
  'compress-image-result': async (p) => {
    await p.goto(`${base}/compress-image`);
    await p.setInputFiles('#ci-drop', ['tests/fixtures/photo.jpg', 'tests/fixtures/logo.png']);
    await p.selectOption('#ci-format', 'webp');
    await p.click('#ci-actions [data-action="primary"]');
    await p.waitForSelector('#ci-results:not([hidden])');
    await p.waitForTimeout(1500); // let the progress bar hide
  },
  'format-json-result': async (p) => {
    await p.goto(`${base}/format-json`);
    await p.fill('#fj-source-text', '{"name":"Hushkit","tools":["compress","merge","format"],"local":true,"uploads":0,"settings":{"theme":"system","indent":2}}');
    await p.click('#fj-actions [data-action="primary"]');
    await p.waitForSelector('#fj-output:not([hidden])');
    await p.waitForTimeout(1500);
  },
};
for (const [name, scene] of Object.entries(scenes)) {
  for (const width of [360, 1280]) {
    for (const theme of ['light', 'dark']) {
      const ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: width === 360 ? 2 : 1, colorScheme: theme });
      await ctx.addInitScript((t) => localStorage.setItem('lk-theme', t), theme);
      const p = await ctx.newPage();
      await scene(p);
      // Full-page captures: render deferred cards, and keep the sticky header at the top of the image.
      await p.addStyleTag({ content: '.cv-auto{content-visibility:visible!important}.site-header{position:static!important}' });
      await p.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.scrollTo(0, 0);
      });
      await p.waitForTimeout(300);
      const file = `${out}/${name}-${width}-${theme}.png`;
      await p.screenshot({ path: file, fullPage: true });
      shots.push(file);
      await ctx.close();
    }
  }
}
await b.close();
console.log(shots.join('\n'));
