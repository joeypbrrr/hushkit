/**
 * End-to-end + accessibility smoke test, run against a built site (local preview or the live URL).
 *   node scripts/e2e.mjs http://localhost:4398/hushkit
 * Exercises every tool headlessly, then audits every page at 360px and 1280px in both themes:
 * horizontal overflow, one <h1>, duplicate ids, unlabeled controls, small targets, console errors,
 * CSP violations and any request to another origin. Also records LCP/CLS and initial JS (gzip).
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import zlib from 'node:zlib';

const base = (process.argv[2] ?? 'http://localhost:4398').replace(/\/$/, '');
const origin = new URL(base).origin;
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
const fx = (f) => `tests/fixtures/${f}`;
const results = [];
const fail = [];
const ok = (name, cond, info = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${info ? `  (${info})` : ''}`);
  if (!cond) fail.push(name);
};

const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ acceptDownloads: true });
const page = await ctx.newPage();
const consoleErrors = [];
const external = [];
page.on('console', (m) => {
  // The deliberate 404 check logs a "Failed to load resource" error; that one is expected.
  if (m.type() === 'error' && !(/definitely-not-here/.test(page.url()) && /404/.test(m.text()))) consoleErrors.push(`${page.url()}: ${m.text()}`);
});
page.on('pageerror', (e) => consoleErrors.push(`${page.url()}: ${e.message}`));
page.on('request', (r) => {
  const u = r.url();
  if (!u.startsWith(origin) && !u.startsWith('blob:') && !u.startsWith('data:') && !u.startsWith('about:')) external.push(u);
});
const go = (path) => page.goto(`${base}${path}`, { waitUntil: 'load' });
const download = async (selector) => {
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click(selector)]);
  return { name: d.suggestedFilename(), size: fs.statSync(await d.path()).size };
};
const step = async (name, fn) => {
  try {
    await fn();
  } catch (e) {
    ok(name, false, e.message.split('\n')[0]);
  }
};

// ---------- core tools ----------
await step('compress-image', async () => {
  await go('/compress-image');
  await page.setInputFiles('#ci-drop', [fx('photo.jpg'), fx('logo.png')]);
  await page.click('#ci-actions [data-action="primary"]');
  await page.waitForSelector('#ci-results:not([hidden])', { timeout: 30000 });
  const rows = await page.$$eval('#ci-results li', (l) => l.map((x) => x.innerText));
  ok('compress-image: 2 results', rows.length === 2, rows[0]?.replace(/\s+/g, ' '));
  ok('compress-image: photo smaller', /smaller/.test(rows[0] ?? ''));
  const zip = await download('#ci-results [data-action="zip"]');
  ok('compress-image: ZIP download', zip.name === 'compressed-images.zip' && zip.size > 1000, `${zip.name} ${zip.size} B`);
  const one = await download('#ci-results li:first-child [data-action="download-one"]');
  ok('compress-image: filename suffix', one.name === 'photo-compressed.jpg', one.name);
});

await step('compress-image abort', async () => {
  await go('/compress-image');
  const many = Array.from({ length: 12 }, () => fx('photo.jpg'));
  await page.setInputFiles('#ci-drop', many);
  await page.selectOption('#ci-format', 'png');
  await page.click('#ci-actions [data-action="primary"]');
  await page.waitForSelector('#ci-actions[data-state="running"]');
  await page.click('#ci-actions [data-action="abort"]');
  await page.waitForSelector('#ci-actions[data-state="idle"]');
  const files = await page.$$eval('#ci-files li', (l) => l.length);
  ok('compress-image: abort returns to idle, inputs kept', files === 12, `${files} files kept`);
});

await step('compress-image error', async () => {
  await go('/compress-image');
  await page.setInputFiles('#ci-drop', [fx('broken.png')]);
  await page.click('#ci-actions [data-action="primary"]');
  await page.waitForSelector('#ci-error:not([hidden])');
  const t = await page.innerText('#ci-error');
  ok('compress-image: error names the step', /Decoding broken\.png/.test(t), t.split('\n')[1]);
});

await step('merge-pdf', async () => {
  await go('/merge-pdf');
  await page.setInputFiles('#mp-drop', [fx('a.pdf'), fx('b.pdf')]);
  await page.waitForFunction(() => document.querySelectorAll('#mp-files li[data-status="ready"]').length === 2);
  await page.click('#mp-files li:nth-child(2) [data-action="up"]');
  const order = await page.$$eval('#mp-files [data-name]', (l) => l.map((x) => x.textContent));
  ok('merge-pdf: reorder by keyboard buttons', order.join() === 'b.pdf,a.pdf', order.join());
  await page.click('#mp-actions [data-action="primary"]');
  await page.waitForSelector('#mp-results:not([hidden])');
  const status = await page.textContent('#mp-results [data-results-status]');
  ok('merge-pdf: 5 pages', /5 pages/.test(status ?? ''), status ?? '');
  const d = await download('#mp-results [data-action="download-one"]');
  ok('merge-pdf: download', d.name === 'b-merged.pdf' && d.size > 1000, `${d.name} ${d.size} B`);
});

await step('format-json', async () => {
  await go('/format-json');
  await page.fill('#fj-source-text', '{"b":1,"a":[true,null]}');
  await page.click('#fj-actions [data-action="primary"]');
  await page.waitForSelector('#fj-output:not([hidden])');
  const out = await page.inputValue('#fj-output-text');
  ok('format-json: pretty print', out === '{\n  "b": 1,\n  "a": [\n    true,\n    null\n  ]\n}');
  await page.fill('#fj-source-text', '{\n  "a": 1,\n  "b": [1, 2,,]\n}');
  await page.click('#fj-actions [data-action="primary"]');
  await page.waitForSelector('#fj-error:not([hidden])');
  const err = await page.innerText('#fj-error');
  ok('format-json: error with line/column', /Line 3, column 14/.test(err), err.split('\n').slice(1, 3).join(' '));
  await page.setInputFiles('#fj-source-file', fx('sample.json'));
  await page.click('#fj-actions [data-action="primary"]');
  await page.waitForFunction(() => /sample\.json|Valid/.test(document.querySelector('#fj-output [data-output-status]')?.textContent ?? ''));
  const d = await download('#fj-output [data-action="download-output"]');
  ok('format-json: file in, file out', d.name === 'sample-formatted.json', d.name);
});

// ---------- phase 4 tools ----------
await step('resize-image', async () => {
  await go('/resize-image');
  await page.setInputFiles('#ri-drop', [fx('photo.jpg')]);
  await page.click('#ri-actions [data-action="primary"]');
  await page.waitForSelector('#ri-results:not([hidden])');
  ok('resize-image: fit 1280', /1280×800/.test(await page.innerText('#ri-results')));
});
await step('convert-image', async () => {
  await go('/convert-image');
  await page.setInputFiles('#cv-drop', [fx('logo.png')]);
  await page.click('#cv-actions [data-action="primary"]');
  await page.waitForSelector('#cv-results:not([hidden])');
  const d = await download('#cv-results [data-action="download-one"]');
  ok('convert-image: PNG to WebP', d.name === 'logo-converted.webp', d.name);
});
await step('crop-rotate-image', async () => {
  await go('/crop-rotate-image');
  await page.setInputFiles('#cr-drop', fx('photo.jpg'));
  await page.waitForSelector('#cr-stage:not([hidden])');
  await page.check('input[name="cr-aspect"][value="16:9"]', { force: true });
  await page.click('#cr-rot-right');
  await page.click('#cr-actions [data-action="primary"]');
  await page.waitForSelector('#cr-results:not([hidden])');
  ok('crop-rotate-image: 16:9 then rotate', /900×1600/.test(await page.innerText('#cr-results')), (await page.textContent('#cr-results [data-results-status]')) ?? '');
});
await step('split-pdf', async () => {
  await go('/split-pdf');
  await page.setInputFiles('#sp-drop', fx('a.pdf'));
  await page.waitForSelector('#sp-files li[data-status="ready"]');
  await page.click('#sp-actions [data-action="primary"]');
  await page.waitForSelector('#sp-results:not([hidden])');
  const d = await download('#sp-results [data-action="download-one"]');
  ok('split-pdf: every page to ZIP', d.name === 'a-split.zip', `${d.name} ${d.size} B`);
});
await step('word-counter', async () => {
  await go('/word-counter');
  await page.fill('#wc-text', 'One two three. Four five!');
  await page.waitForTimeout(100);
  ok('word-counter: 5 words / 2 sentences', (await page.textContent('[data-stat="words"]')) === '5' && (await page.textContent('[data-stat="sentences"]')) === '2');
});
await step('case-converter', async () => {
  await go('/case-converter');
  await page.fill('#cc-text', 'hello big world');
  await page.check('input[name="cc-case"][value="snake"]', { force: true });
  ok('case-converter: snake_case', (await page.inputValue('#cc-output-text')) === 'hello_big_world');
});
await step('markdown-preview', async () => {
  await go('/markdown-preview');
  await page.fill('#md-text', '# Title\n\n**bold** ![x](https://example.com/x.png)');
  await page.waitForTimeout(400);
  const frame = page.frameLocator('#md-frame');
  ok('markdown-preview: renders in sandbox', (await frame.locator('h1').textContent()) === 'Title');
  ok('markdown-preview: remote image not fetched', (await frame.locator('img').count()) === 0 && /\[Image: x\]/.test((await frame.locator('body').textContent()) ?? ''));
  const d = await download('#md-download');
  ok('markdown-preview: HTML export', d.name === 'document-preview.html', d.name);
});
await step('csv-json', async () => {
  await go('/csv-json');
  await page.setInputFiles('#cj-source-file', fx('people.csv'));
  await page.click('#cj-actions [data-action="primary"]');
  await page.waitForSelector('#cj-output:not([hidden])');
  const v = JSON.parse(await page.inputValue('#cj-output-text'));
  ok('csv-json: quoted CSV file to JSON', v[0]?.name === 'Smith, Jo' && v[1]?.city === 'He said "hi"' && v[0]?.age === 34);
});
await step('base64', async () => {
  await go('/base64');
  await page.fill('#b64-text', 'héllo ✓');
  ok('base64: encode text', (await page.inputValue('#b64-output-text')) === 'aMOpbGxvIOKckw==');
  await page.check('input[name="b64-mode"][value="file"]', { force: true });
  await page.setInputFiles('#b64-file', fx('logo.png'));
  await page.waitForFunction(() => /encoded/.test(document.querySelector('#b64-output [data-output-status]')?.textContent ?? ''));
  ok('base64: file in worker', (await page.inputValue('#b64-output-text')).startsWith('iVBORw0KGgo'));
});
await step('url-encode', async () => {
  await go('/url-encode');
  await page.fill('#ue-text', 'a b&c');
  ok('url-encode: component', (await page.inputValue('#ue-output-text')) === 'a%20b%26c');
});
await step('hash-generator', async () => {
  await go('/hash-generator');
  await page.fill('#hg-text', 'abc');
  await page.waitForFunction(() => document.querySelector('[data-hash="SHA-256"]')?.textContent?.startsWith('ba7816bf'));
  ok('hash-generator: SHA-256 of text', true);
  await page.check('input[name="hg-source"][value="file"]', { force: true });
  await page.setInputFiles('#hg-file', fx('photo.jpg'));
  await page.waitForFunction(() => /Hashed photo\.jpg/.test(document.querySelector('#hg-status')?.textContent ?? ''));
  ok('hash-generator: file hashed in worker', (await page.textContent('[data-hash="SHA-512"]'))?.length === 128);
});
await step('uuid-generator', async () => {
  await go('/uuid-generator');
  const lines = (await page.inputValue('#uu-output-text')).split('\n');
  ok('uuid-generator: 10 v4 UUIDs', lines.length === 10 && lines.every((l) => /^[0-9a-f-]{36}$/.test(l)));
});
await step('qr-code-generator', async () => {
  await go('/qr-code-generator');
  ok('qr-code-generator: SVG preview', (await page.$$('#qr-preview svg path')).length === 1);
  const d = await download('#qr-png');
  ok('qr-code-generator: PNG download', d.name === 'qr-code.png' && d.size > 200, `${d.size} B`);
});
await step('color-converter', async () => {
  await go('/color-converter');
  await page.fill('#cc-input', 'rgb(119 80 226)');
  ok('color-converter: rgb to hex', (await page.textContent('#cc-hex')) === '#7750e2');
});

// ---------- site features ----------
await step('search', async () => {
  await go('/');
  await page.keyboard.press('Control+k');
  await page.waitForSelector('dialog#site-search[open]');
  await page.keyboard.type('pdf');
  const n = await page.$$eval('#site-search [data-search-results] a', (l) => l.length);
  ok('search: Ctrl+K finds PDF tools', n >= 2, `${n} results`);
  await page.keyboard.press('Escape');
});
await step('home drop zone', async () => {
  await go('/');
  await page.setInputFiles('#home-drop', fx('a.pdf'));
  const links = await page.$$eval('#home-suggest-list a', (l) => l.map((a) => a.textContent));
  ok('home: PDF suggests PDF tools', links.includes('Merge PDF Files') && links.includes('Split PDF'), links.join(', '));
});
for (const f of ['/sitemap.xml', '/robots.txt', '/llms.txt', '/search-index.json', '/favicon.svg']) {
  await step(f, async () => {
    const r = await page.request.get(`${base}${f}`);
    ok(`static ${f}`, r.ok(), String(r.status()));
  });
}
await step('404', async () => {
  const r = await page.goto(`${base}/definitely-not-here`);
  ok('404 page served', (await page.textContent('h1'))?.includes('doesn’t exist') === true, String(r?.status()));
});

// ---------- audits on every page ----------
const sitemap = await (await page.request.get(`${base}/sitemap.xml`)).text();
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(new URL(base).pathname, '') || '/');
ok('sitemap lists pages', paths.length >= 25, `${paths.length} URLs`);
const audit = async (path, width, theme) => {
  await page.setViewportSize({ width, height: 800 });
  await go(path);
  await page.evaluate((t) => {
    document.documentElement.dataset.theme = t;
  }, theme);
  return page.evaluate(() => {
    const issues = [];
    if (document.documentElement.scrollWidth > window.innerWidth + 1) issues.push(`overflow ${document.documentElement.scrollWidth}px`);
    const h1 = document.querySelectorAll('h1').length;
    if (h1 !== 1) issues.push(`${h1} h1`);
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dup.length) issues.push(`dup ids ${[...new Set(dup)].join(',')}`);
    const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
    for (const el of document.querySelectorAll('input, select, textarea, button, a[href]')) {
      if (!visible(el) || el.type === 'hidden') continue;
      const name =
        el.getAttribute('aria-label') ||
        (el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent) ||
        (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) ||
        el.closest('label')?.textContent ||
        (el.matches('button, a') && el.textContent) ||
        el.getAttribute('title');
      if (!name || !name.trim()) issues.push(`unlabeled ${el.tagName.toLowerCase()}#${el.id}`);
      if (el.matches('button, a.btn, select, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file])')) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && (r.width < 24 || r.height < 24)) issues.push(`small target ${el.tagName.toLowerCase()} ${Math.round(r.width)}x${Math.round(r.height)} "${(el.textContent || '').trim().slice(0, 20)}"`);
      }
    }
    for (const img of document.querySelectorAll('img')) if (!img.hasAttribute('alt')) issues.push('img without alt');
    return issues;
  });
};
for (const path of paths) {
  for (const [w, t] of [[360, 'light'], [1280, 'dark']]) {
    const issues = await audit(path, w, t);
    ok(`audit ${path} @${w} ${t}`, issues.length === 0, issues.slice(0, 4).join('; '));
  }
}

// ---------- performance ----------
const perf = [];
for (const path of ['/', '/compress-image', '/merge-pdf', '/format-json']) {
  const p2 = await ctx.newPage();
  await p2.setViewportSize({ width: 412, height: 860 });
  const scripts = [];
  p2.on('response', async (r) => {
    if (r.request().resourceType() === 'script') scripts.push(r);
  });
  await p2.addInitScript(() => {
    window.__lcp = 0;
    window.__cls = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__cls += e.value))).observe({ type: 'layout-shift', buffered: true });
  });
  await p2.goto(`${base}${path}`, { waitUntil: 'networkidle' });
  await p2.waitForTimeout(500);
  const { lcp, cls } = await p2.evaluate(() => ({ lcp: window.__lcp, cls: window.__cls }));
  let gz = 0;
  for (const r of scripts) {
    try {
      gz += zlib.gzipSync(await r.body()).length;
    } catch {}
  }
  perf.push(`${path}: LCP ${Math.round(lcp)} ms, CLS ${cls.toFixed(3)}, initial JS ${(gz / 1024).toFixed(1)} KB gzip`);
  ok(`perf ${path}: LCP < 1800ms`, lcp < 1800, `${Math.round(lcp)} ms`);
  ok(`perf ${path}: CLS < 0.05`, cls < 0.05, cls.toFixed(3));
  ok(`perf ${path}: initial JS < 60KB gzip`, gz < 60 * 1024, `${(gz / 1024).toFixed(1)} KB`);
  await p2.close();
}

ok('no console errors (incl. CSP)', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
ok('no external requests', external.length === 0, external.slice(0, 3).join(' | '));
await browser.close();

const report = [`E2E against ${base}`, ...results, '', ...perf, '', `${results.length - fail.length}/${results.length} passed`].join('\n');
console.log(report);
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync(process.env.E2E_REPORT ?? 'docs/e2e-report.txt', `${report}\n`);
process.exit(fail.length ? 1 : 0);
