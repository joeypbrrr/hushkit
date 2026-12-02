// Dev helper (not part of the build): Phase 2 screenshots + behaviour assertions, using system Chrome.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = '/workspace/local-tools-site-shots/phase2';
const BASE = 'http://localhost:4398';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const log = [];
const note = (...a) => { const s = a.join(' '); log.push(s); console.log(s); };

const pages = [['home', '/'], ['styleguide', '/styleguide'], ['tool-shell', '/styleguide/tool-shell'], ['category-shell', '/styleguide/category-shell']];
for (const [w, h] of [[360, 740], [1280, 800]]) {
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
    for (const [name, path] of pages) {
      const page = await ctx.newPage();
      const errors = []; const external = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('request', (r) => { if (!r.url().startsWith(BASE)) external.push(r.url()); });
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const de = document.documentElement;
        const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
        const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
        const small = [];
        for (const el of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary')) {
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || cs.display === 'none') continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          // inline text links in running text are exempt (inline exception); everything else must be 24px
          const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline';
          if (!inline && (r.width < 24 || r.height < 24)) small.push(`${el.tagName.toLowerCase()}#${el.id}.${el.className.toString().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        const unlabeled = [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter((el) => !(el.labels?.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby'))).map((e) => e.id || e.name);
        const noName = [...document.querySelectorAll('button,a[href]')].filter((el) => { const cs = getComputedStyle(el); if (cs.display === 'none') return false; return !(el.textContent.trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')); }).map((e) => e.outerHTML.slice(0, 70));
        return { sw: de.scrollWidth, cw: de.clientWidth, h1: document.querySelectorAll('h1').length, dup, small, unlabeled, noName };
      });
      note(`${name.padEnd(14)} ${w} ${scheme.padEnd(5)} overflow=${m.sw > m.cw}(${m.sw}/${m.cw}) h1=${m.h1} dupIds=${m.dup.join('|') || '-'} small=${m.small.length} unlabeled=${m.unlabeled.join('|') || '-'} noName=${m.noName.length} jsErrors=${errors.length} external=${external.length}`);
      if (m.small.length) note('   small:', m.small.slice(0, 8).join(' ; '));
      if (m.noName.length) note('   noName:', m.noName.slice(0, 4).join(' ; '));
      if (errors.length) note('   errors:', errors.slice(0, 3).join(' ; '));
      // content-visibility:auto skips off-screen cards in full-page captures; force-render for the screenshot only.
      await page.addStyleTag({ content: '.cv-auto{content-visibility:visible !important}' });
      await page.screenshot({ path: `${OUT}/${name}-${w}-${scheme}.png`, fullPage: true });
      await page.close();
    }
    await ctx.close();
  }
}

// ---- behaviour + close-ups (light + dark at 1280, plus 360 for mobile bits) ------------------------------
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/styleguide', { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: '[data-site-header]{position:static !important}' });
  const shot = async (sel, file) => { const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: `${OUT}/${file}.png` }); };

  // DropZone -> FileList (real change event via setInputFiles)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await page.setInputFiles('#dz-live', [
    { name: 'a.png', mimeType: 'image/png', buffer: png },
    { name: 'b.png', mimeType: 'image/png', buffer: png },
    { name: 'c.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') },
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') },
  ]);
  note('dropzone: items added =', await page.locator('#demo-files [data-filelist-items] li').count(), '(expect 3), error shown =', await page.locator('#dz-live').evaluate((i) => i.closest('[data-dropzone-root]').querySelector('[data-dropzone-error]').textContent));
  // keyboard reorder: focus "Move b.png up" then Enter
  const items = () => page.locator('#demo-files li [data-name]').allTextContents();
  note('order before:', (await items()).join(','));
  await page.getByRole('button', { name: 'Move b.png up' }).focus();
  await page.keyboard.press('Enter');
  note('order after Enter on "Move b.png up":', (await items()).join(','), '| focus kept on:', await page.evaluate(() => document.activeElement?.textContent?.trim()));
  await page.waitForTimeout(100); note('live region:', await page.locator('#demo-files [data-filelist-live]').textContent());
  await page.getByRole('button', { name: 'Remove a.png' }).click();
  note('after remove a.png:', (await items()).join(','));
  await page.click('#demo-add-files');
  await shot('#file-list', 'closeup-filelist');

  // Search dialog
  await page.click('[data-search-trigger="demo-search"]');
  await page.waitForTimeout(150);
  note('search open:', await page.locator('#demo-search').evaluate((d) => d.open), 'focus in input:', await page.evaluate(() => document.activeElement?.id));
  await page.keyboard.type('pdf');
  note('search status:', await page.locator('#demo-search [data-search-status]').textContent());
  await page.screenshot({ path: `${OUT}/closeup-search-dialog.png` });
  await page.keyboard.press('Escape');
  note('search closed by Esc:', !(await page.locator('#demo-search').evaluate((d) => d.open)), 'focus returned to trigger:', await page.evaluate(() => document.activeElement?.getAttribute('data-search-trigger')));
  await page.keyboard.press('Control+k');
  note('Ctrl+K opens site search:', await page.locator('#site-search').evaluate((d) => d.open));
  await page.keyboard.press('Escape');

  // ActionBar run + abort
  await page.locator('#action-bar').scrollIntoViewIfNeeded();
  await page.click('#demo-actions [data-action="primary"]');
  await page.waitForTimeout(500);
  note('running: primary aria-busy =', await page.locator('#demo-actions [data-action="primary"]').getAttribute('aria-busy'), '| abort visible =', await page.locator('#demo-actions [data-action="abort"]').isVisible(), '| progress now =', await page.locator('#demo-progress [role=progressbar]').getAttribute('aria-valuenow'));
  await shot('#action-bar', 'closeup-actionbar-running');
  await page.click('#demo-actions [data-action="abort"]');
  note('aborted: abort hidden =', !(await page.locator('#demo-actions [data-action="abort"]').isVisible()), '| status =', await page.locator('#demo-progress [data-progress-status]').textContent());

  // Toasts
  await page.click('[data-toast-demo="danger"]'); await page.click('[data-toast-demo="success"]');
  await page.waitForTimeout(300);
  note('toasts visible:', await page.locator('[data-toast-region] .toast').count());
  await page.screenshot({ path: `${OUT}/closeup-toasts.png` });
  await page.locator('[data-toast-region] [data-action=dismiss]').first().click();
  note('after dismiss:', await page.locator('[data-toast-region] .toast').count());
  await page.locator('[data-toast-region] [data-action=dismiss]').first().click();

  // Slider updates output
  await page.locator('#opt-quality').fill('30');
  note('range output:', await page.locator('#opt-quality-output').textContent());

  // aria-disabled swallow
  await page.evaluate(() => { window.__c = 0; document.querySelector('[data-action=primary]').addEventListener('click', () => window.__c++); });
  note('aria-disabled click swallowed (ActionBar disabled demo):', await page.evaluate(() => { const b = [...document.querySelectorAll('.action-bar[data-state=disabled] [data-action=primary]')][0]; let hit = 0; b.addEventListener('click', () => hit++); b.click(); return hit === 0; }));

  // keyboard focus ring on a real button (Tab, not forced)
  await page.locator('#buttons').scrollIntoViewIfNeeded();
  await page.focus('#buttons .btn');
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
  await shot('#buttons', 'closeup-buttons-states');
  await shot('#dropzone', 'closeup-dropzone-states');
  await shot('#options', 'closeup-options');
  await shot('#colors', 'closeup-colors');
  await shot('#category-card', 'closeup-category-cards');
  await shot('#result', 'closeup-result-panel');
  await shot('#callout', 'closeup-callouts');
  await shot('#toggle', 'closeup-toggle');
  await shot('#progress', 'closeup-progress');
  await shot('#states', 'closeup-empty-error');
  await ctx.close();
}
// dark close-ups
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/styleguide', { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: '[data-site-header]{position:static !important}' });
  for (const [sel, f] of [['#buttons', 'buttons-states'], ['#dropzone', 'dropzone-states'], ['#options', 'options'], ['#callout', 'callouts'], ['#tool-card', 'tool-cards']]) {
    const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: `${OUT}/closeup-dark-${f}.png` });
  }
  await ctx.close();
}
// mobile: nav drawer on styleguide, filelist at 360, dialog at 360
{
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/styleguide', { waitUntil: 'networkidle' });
  await page.click('#demo-add-files');
  const el = page.locator('#file-list'); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: `${OUT}/closeup-360-filelist.png` });
  await page.click('[data-search-trigger="demo-search"]'); await page.keyboard.type('j');
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/closeup-360-search-dialog.png` });
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/_report.txt`, log.join('\n') + '\n');
