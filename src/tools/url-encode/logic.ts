/** URL encoding helpers. Pure; unit-tested. */
export type UrlMode = 'component' | 'full';

export class UrlDecodeError extends Error {}

export function encodeUrl(text: string, mode: UrlMode, spaceAsPlus = false): string {
  const out = mode === 'component' ? encodeURIComponent(text) : encodeURI(text);
  return spaceAsPlus ? out.replace(/%20/g, '+') : out;
}

export function decodeUrl(text: string, mode: UrlMode, plusAsSpace = false): string {
  const src = plusAsSpace ? text.replace(/\+/g, ' ') : text;
  try {
    return mode === 'component' ? decodeURIComponent(src) : decodeURI(src);
  } catch {
    const bad = /%(?![0-9a-f]{2})|%[0-9a-f]{2}/i.exec(src);
    throw new UrlDecodeError(
      bad ? `The text contains an invalid escape sequence near “${src.slice(bad.index, bad.index + 6)}”.` : 'The text contains an invalid escape sequence.',
    );
  }
}

export interface UrlParts {
  readonly protocol: string;
  readonly host: string;
  readonly pathname: string;
  readonly hash: string;
  readonly params: readonly (readonly [string, string])[];
}

/** Break a full URL into parts (query values decoded), or null if it is not an absolute URL. */
export function urlParts(text: string): UrlParts | null {
  const t = text.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) return null;
  try {
    const u = new URL(t);
    return { protocol: u.protocol, host: u.host, pathname: decodeURIComponentSafe(u.pathname), hash: u.hash, params: [...u.searchParams.entries()] };
  } catch {
    return null;
  }
}

function decodeURIComponentSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
