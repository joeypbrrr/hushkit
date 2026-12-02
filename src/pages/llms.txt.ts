import type { APIRoute } from 'astro';
import { activeCategories, toolsIn } from '../lib/registry';
import { absoluteUrl } from '../lib/paths';
import { site as config } from '../site.config';

/** llms.txt: a plain-Markdown map of the site for language-model crawlers (llmstxt.org). */
export const GET: APIRoute = ({ site }) => {
  const origin = site?.href ?? 'https://hushkit.app';
  const lines = [
    `# ${config.brand}`,
    '',
    `> ${config.positioning} Every tool runs locally in the browser (Web Workers, OffscreenCanvas, Web Crypto); files are never uploaded. No accounts, analytics or cookies.`,
    '',
  ];
  for (const c of activeCategories) {
    lines.push(`## ${c.title}`, '');
    for (const t of toolsIn(c.slug)) lines.push(`- [${t.title}](${absoluteUrl(`/${t.slug}`, origin)}): ${t.description}`);
    lines.push('');
  }
  lines.push('## About', '', `- [Privacy policy](${absoluteUrl('/privacy', origin)}): what is and is not stored (nothing but an optional theme preference)`, `- [About](${absoluteUrl('/about', origin)})`, `- [Open-source licences](${absoluteUrl('/licenses', origin)})`, '');
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
