import type { APIRoute } from 'astro';
import { activeCategories, tools } from '../lib/registry';
import { absoluteUrl } from '../lib/paths';

export const GET: APIRoute = ({ site }) => {
  const origin = site?.href ?? 'https://hushkit.app';
  const paths = ['/', ...activeCategories.map((c) => `/${c.slug}`), ...tools.map((t) => `/${t.slug}`), '/about', '/privacy', '/terms', '/licenses'];
  const lastmod = new Date().toISOString().slice(0, 10);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${absoluteUrl(p, origin)}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
