/** Markdown -> HTML (marked, MIT) and the locked-down preview document. */
import { marked } from 'marked';

export function renderMarkdown(md: string): string {
  return marked.parse(md, { gfm: true, breaks: false, async: false }) as string;
}

/**
 * Preview document for a sandboxed iframe (no allow-scripts). Its own CSP blocks every network
 * request, so remote images, fonts and styles in pasted Markdown are never fetched.
 */
export function previewDocument(bodyHtml: string, dark: boolean): string {
  const fg = dark ? '#ecebf5' : '#1b1a26';
  const bg = dark ? '#16151f' : '#ffffff';
  const muted = dark ? '#b4b2c6' : '#55536a';
  const border = dark ? '#3a384d' : '#d9d8e5';
  const code = dark ? '#211f2e' : '#f3f2fa';
  const link = dark ? '#c4b5fd' : '#5b3cc4';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><meta name="color-scheme" content="${dark ? 'dark' : 'light'}"><style>
html{font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;color:${fg};background:${bg}}body{margin:0;padding:1rem 1.25rem;overflow-wrap:anywhere}
h1,h2,h3,h4{line-height:1.25;margin:1.4em 0 .5em}h1:first-child,h2:first-child,h3:first-child{margin-top:0}
a{color:${link}}code,pre{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.9em;background:${code};border-radius:4px}
code{padding:.1em .3em}pre{padding:.75rem 1rem;overflow:auto}pre code{padding:0;background:none}
blockquote{margin:1em 0;padding:.25em 1em;border-left:4px solid ${border};color:${muted}}
table{border-collapse:collapse;display:block;overflow:auto}th,td{border:1px solid ${border};padding:.35em .7em}
img{max-width:100%}hr{border:0;border-top:1px solid ${border}}
</style></head><body>${bodyHtml}</body></html>`;
}

export function exportDocument(bodyHtml: string, title: string): string {
  const safeTitle = title.replace(/[<&>]/g, (c) => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' })[c] ?? c);
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${safeTitle}</title>\n</head>\n<body>\n${bodyHtml}</body>\n</html>\n`;
}
