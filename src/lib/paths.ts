/**
 * Base-path aware URLs. The site can be served from a domain root ("/") or a sub-path
 * (GitHub Pages project site: "/hushkit"). Every internal href goes through `withBase()`.
 */
const RAW_BASE: string = import.meta.env.BASE_URL ?? '/';

/** "" for a root deployment, "/hushkit" for a sub-path deployment (never a trailing slash). */
export const BASE = RAW_BASE.replace(/\/+$/, '');

/** Join an app path ("/about", "/#tools", "/") onto the deployment base. External URLs pass through. */
export function withBase(path: string, base: string = BASE): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
  const p = path.startsWith('/') ? path : `/${path}`;
  if (p === '/') return `${base}/`;
  if (p.startsWith('/#') || p.startsWith('/?')) return `${base}/${p.slice(1)}`;
  return `${base}${p}`;
}

/** Strip the deployment base from a pathname, giving the app path ("/hushkit/about" -> "/about"). */
export function stripBase(pathname: string, base: string = BASE): string {
  if (base && (pathname === base || pathname.startsWith(`${base}/`))) {
    const rest = pathname.slice(base.length);
    return rest === '' ? '/' : rest;
  }
  return pathname || '/';
}

/** Absolute URL for an app path on the configured `site` origin. */
export function absoluteUrl(path: string, site: string, base: string = BASE): string {
  return new URL(withBase(path, base), site).href;
}
