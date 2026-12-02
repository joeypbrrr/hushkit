/** Renders public/og.png (1200×630 share image) from local HTML with the self-hosted Inter font. */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const font = fs.readFileSync('src/assets/fonts/inter-latin-wght-normal.woff2').toString('base64');
const html = `<!doctype html><html><head><style>
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}
html,body{margin:0;width:1200px;height:630px}
body{font-family:Inter;background:#100f1a;color:#f2f1fb;display:flex;flex-direction:column;justify-content:center;padding:0 96px;box-sizing:border-box;
background-image:radial-gradient(circle at 85% 20%,rgba(119,80,226,.55),transparent 55%),radial-gradient(circle at 95% 95%,rgba(177,229,119,.25),transparent 45%)}
.brand{display:flex;align-items:center;gap:20px;font-size:44px;font-weight:800;letter-spacing:-.02em}
.tile{width:72px;height:72px;border-radius:18px;background:#7750e2;position:relative}
.tile:after{content:'';position:absolute;right:12px;bottom:12px;width:16px;height:16px;border-radius:50%;background:#b1e577}
h1{font-size:76px;line-height:1.05;letter-spacing:-.03em;margin:48px 0 20px;font-weight:800;max-width:900px}
p{font-size:32px;color:#c9c6dc;margin:0}
.chip{margin-top:40px;display:inline-block;background:#b1e577;color:#16210a;font-weight:700;font-size:26px;padding:10px 22px;border-radius:999px;align-self:flex-start}
</style></head><body><div class="brand"><div class="tile"></div>Hushkit</div>
<h1>Your files stay on your device.</h1><p>Compress, convert, merge and format, right in your browser.</p><div class="chip">100% local · no uploads</div></body></html>`;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html);
await p.waitForTimeout(200);
await p.screenshot({ path: 'public/og.png' });
await b.close();
console.log('wrote public/og.png');
