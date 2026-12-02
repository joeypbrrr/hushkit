// Dev helper (not part of the build): screenshots + layout assertions using the system Chrome.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] ?? '/workspace/local-tools-site-shots';
const BASE = process.argv[3] ?? 'http://localhost:4399/';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const report = [];
for (const [w, h] of [[360, 740], [768, 900], [1280, 800]]) {
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const external = [];
    page.on('request', (r) => { if (!r.url().startsWith(new URL(BASE).origin)) external.push(r.url()); });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const de = document.documentElement;
      const small = [];
      for (const el of document.querySelectorAll('a,button,input,select,textarea,[tabindex]')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue; // not rendered
        if (r.width < 24 || r.height < 24) small.push(el.outerHTML.slice(0, 80) + ` ${r.width}x${r.height}`);
      }
      return {
        scrollWidth: de.scrollWidth, clientWidth: de.clientWidth,
        h1: document.querySelectorAll('h1').length,
        landmarks: ['banner','main','contentinfo','navigation'].map(r => r + ':' + document.querySelectorAll(`[role=${r}],${{banner:'header',main:'main',contentinfo:'footer',navigation:'nav'}[r]}`).length).join(' '),
        fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family),
        bodyFont: getComputedStyle(document.body).fontFamily.slice(0, 40),
        small,
      };
    });
    report.push({ w, scheme, external, ...m, overflow: m.scrollWidth > m.clientWidth });
    await page.screenshot({ path: `${OUT}/home-${w}-${scheme}.png`, fullPage: true });
    await ctx.close();
  }
}
// interaction checks at 360
{
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  const navVisible = () => page.locator('#primary-nav').isVisible();
  const r = { navClosedInitially: !(await navVisible()) };
  await page.keyboard.press('Tab');
  r.skipLinkFocused = await page.evaluate(() => document.activeElement?.className === 'skip-link');
  await page.screenshot({ path: `${OUT}/home-360-skiplink-focus.png` });
  await page.locator('[data-nav-toggle]').click();
  r.navOpen = await navVisible();
  await page.waitForTimeout(500);
  r.expanded = await page.locator('[data-nav-toggle]').getAttribute('aria-expanded');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/home-360-drawer-open.png` });
  await page.keyboard.press('Escape');
  r.navClosedAfterEsc = !(await navVisible());
  r.focusReturned = await page.evaluate(() => document.activeElement?.hasAttribute('data-nav-toggle'));
  // theme toggle cycles + persists a preference only
  const t = page.locator('[data-theme-toggle]');
  const seq = [];
  for (let i = 0; i < 3; i++) {
    await t.click();
    seq.push(await page.evaluate(() => ({ attr: document.documentElement.dataset.theme ?? null, pref: document.documentElement.dataset.themePref, ls: localStorage.getItem('lk-theme'), scheme: getComputedStyle(document.documentElement).colorScheme, bg: getComputedStyle(document.body).backgroundColor })));
  }
  r.themeCycle = seq;
  await t.click(); await t.click(); // -> light then dark; reload with stored dark
  await page.reload({ waitUntil: 'networkidle' });
  r.afterReloadDark = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.screenshot({ path: `${OUT}/home-360-forced-dark.png` });
  // focus ring screenshot on a nav link
  await ctx.close();
  console.log(JSON.stringify(r, null, 1));
}
// desktop keyboard focus visuals
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  await page.screenshot({ path: `${OUT}/home-1280-focus-nav.png`, clip: { x: 0, y: 0, width: 1280, height: 120 } });
  await ctx.close();
}
await browser.close();
for (const r of report) console.log(r.w, r.scheme, 'overflow=' + r.overflow, `(${r.scrollWidth}/${r.clientWidth})`, 'h1=' + r.h1, 'ext=' + r.external.length, 'small=' + r.small.length, r.landmarks, 'fonts=' + r.fonts.join('|'));
for (const r of report) if (r.small.length) console.log('SMALL', r.w, r.small);
