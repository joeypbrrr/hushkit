/** Colour parsing and conversion (sRGB, HSL, OKLCH) plus WCAG contrast. Pure; unit-tested. */

export interface Rgba {
  /** 0-255 (may be fractional while converting). */
  readonly r: number;
  readonly g: number;
  readonly b: number;
  /** 0-1 */
  readonly a: number;
}

export class ColorParseError extends Error {}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round = (n: number, d = 0) => {
  const f = 10 ** d;
  return Math.round(n * f) / f;
};

function num(token: string, max: number): number {
  const t = token.trim();
  if (t.endsWith('%')) return (Number.parseFloat(t) / 100) * max;
  const v = Number.parseFloat(t);
  if (Number.isNaN(v)) throw new ColorParseError(`“${token}” is not a number.`);
  return v;
}

function alpha(token: string | undefined): number {
  if (token === undefined || token.trim() === '') return 1;
  return clamp(num(token, 1), 0, 1);
}

function hue(token: string): number {
  const t = token.trim().toLowerCase();
  const v = Number.parseFloat(t);
  if (Number.isNaN(v)) throw new ColorParseError(`“${token}” is not a hue.`);
  if (t.endsWith('turn')) return v * 360;
  if (t.endsWith('rad')) return (v * 180) / Math.PI;
  if (t.endsWith('grad')) return v * 0.9;
  return v;
}

/** "rgb(1 2 3 / 50%)" or "rgb(1, 2, 3, .5)" -> ["1","2","3","50%"] */
function args(body: string): string[] {
  const [main = '', slash] = body.split('/');
  const parts = main.includes(',') ? main.split(',') : main.trim().split(/\s+/);
  const out = parts.map((p) => p.trim()).filter(Boolean);
  if (slash !== undefined) out.push(slash.trim());
  return out;
}

const NAMED: Record<string, string> = {
  black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00',
  orange: '#ffa500', purple: '#800080', gray: '#808080', grey: '#808080', transparent: '#00000000', rebeccapurple: '#663399',
};

export function parseColor(input: string): Rgba {
  const s = input.trim().toLowerCase();
  if (s === '') throw new ColorParseError('Enter a colour, for example #7750e2 or rgb(119 80 226).');
  const named = NAMED[s];
  if (named) return parseColor(named);
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(s);
  if (hex?.[1]) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const n = (i: number) => Number.parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? round(n(6) / 255, 3) : 1 };
  }
  const fn = /^(rgba?|hsla?|oklch)\((.*)\)$/.exec(s);
  if (!fn?.[1] || fn[2] === undefined) throw new ColorParseError(`“${input.trim()}” is not a colour this tool understands. Try HEX, rgb(), hsl() or oklch().`);
  const a = args(fn[2]);
  if (a.length < 3) throw new ColorParseError('A colour function needs three values.');
  const [x = '', y = '', z = '', w] = a;
  if (fn[1].startsWith('rgb')) {
    return { r: clamp(num(x, 255), 0, 255), g: clamp(num(y, 255), 0, 255), b: clamp(num(z, 255), 0, 255), a: alpha(w) };
  }
  if (fn[1].startsWith('hsl')) {
    return { ...hslToRgb(hue(x), clamp(num(y, 100), 0, 100), clamp(num(z, 100), 0, 100)), a: alpha(w) };
  }
  const L = x.trim().endsWith('%') ? Number.parseFloat(x) / 100 : num(x, 1);
  const C = y.trim().endsWith('%') ? (Number.parseFloat(y) / 100) * 0.4 : num(y, 0.4);
  return { ...oklchToRgb(L, C, hue(z)), a: alpha(w) };
}

export function hslToRgb(h: number, s: number, l: number): Omit<Rgba, 'a'> {
  const S = s / 100;
  const L = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const A = S * Math.min(L, 1 - L);
  const f = (n: number) => L - A * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 };
}

export function rgbToHsl({ r, g, b }: Omit<Rgba, 'a'>): { h: number; s: number; l: number } {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l: l * 100 };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === R) h = ((G - B) / d) % 6;
  else if (max === G) h = (B - R) / d + 2;
  else h = (R - G) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s: s * 100, l: l * 100 };
}

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export function rgbToOklch({ r, g, b }: Omit<Rgba, 'a'>): { l: number; c: number; h: number } {
  const R = toLinear(r);
  const G = toLinear(g);
  const B = toLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(A * A + Bb * Bb);
  let H = (Math.atan2(Bb, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L, c: C, h: C < 1e-4 ? 0 : H };
}

export function oklchToRgb(L: number, C: number, H: number): Omit<Rgba, 'a'> & { inGamut: boolean } {
  const hr = (H * Math.PI) / 180;
  const A = C * Math.cos(hr);
  const B = C * Math.sin(hr);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const R = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const G = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const Bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  const eps = 1e-4;
  const inGamut = [R, G, Bl].every((v) => v >= -eps && v <= 1 + eps);
  return { r: clamp(fromLinear(R), 0, 255), g: clamp(fromLinear(G), 0, 255), b: clamp(fromLinear(Bl), 0, 255), inGamut };
}

export function relativeLuminance({ r, g, b }: Omit<Rgba, 'a'>): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(a: Omit<Rgba, 'a'>, b: Omit<Rgba, 'a'>): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const h2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');

export interface ColorFormats {
  readonly hex: string;
  readonly rgb: string;
  readonly hsl: string;
  readonly oklch: string;
}

export function formatColor(c: Rgba): ColorFormats {
  const a = c.a < 1 ? round(c.a, 3) : 1;
  const hex = `#${h2(c.r)}${h2(c.g)}${h2(c.b)}${a < 1 ? h2(a * 255) : ''}`;
  const slash = a < 1 ? ` / ${round(a * 100)}%` : '';
  const hsl = rgbToHsl(c);
  const ok = rgbToOklch(c);
  return {
    hex,
    rgb: `rgb(${Math.round(c.r)} ${Math.round(c.g)} ${Math.round(c.b)}${slash})`,
    hsl: `hsl(${round(hsl.h)} ${round(hsl.s)}% ${round(hsl.l)}%${slash})`,
    oklch: `oklch(${round(ok.l * 100, 1)}% ${round(ok.c, 3)} ${round(ok.h, 1)}${slash})`,
  };
}
