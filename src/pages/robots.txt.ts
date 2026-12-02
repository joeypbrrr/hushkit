import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/paths';

export const GET: APIRoute = ({ site }) => {
  const origin = site?.href ?? 'https://hushkit.app';
  return new Response(`User-agent: *\nAllow: /\nDisallow: ${new URL(absoluteUrl('/styleguide', origin)).pathname}\n\nSitemap: ${absoluteUrl('/sitemap.xml', origin)}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
