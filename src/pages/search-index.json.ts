import type { APIRoute } from 'astro';
import { searchItems } from '../lib/registry';

/** Machine-readable tool index (same data the search dialog embeds). */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(searchItems(), null, 0), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
