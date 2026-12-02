/**
 * WCAG 2.2 contrast gate. Parses src/styles/tokens.css, resolves every semantic role in BOTH
 * themes (light-dark()), and verifies the pairs the UI actually uses:
 *   text  >= 4.5:1   (SC 1.4.3)
 *   UI / focus / control borders >= 3:1   (SC 1.4.11, 2.4.13)
 * Also checks the <meta theme-color> hex values in site.config.ts match --surface.
 * Writes docs/contrast-report.md. Exits 1 on any failure.
 *   usage: pnpm contrast
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { converter, formatHex, inGamut, parse, toGamut, type Color } from 'culori';
import { site } from '../src/site.config';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(resolve(root, 'src/styles/tokens.css'), 'utf8');

type Theme = 'light' | 'dark';
const toRgb = converter('rgb');
const clampToSrgb = toGamut('rgb', 'oklch');

// --- parse palette ( --color-name-step: oklch(...) ) -------------------------------------
const palette = new Map<string, string>();
for (const m of css.matchAll(/(--color-[a-z0-9-]+):\s*(oklch\([^)]+\))\s*;/g)) {
  palette.set(m[1] as string, m[2] as string);
}

// --- parse semantic roles ( --role: light-dark(var(--a), var(--b)) | var(--a) ) ----------
const roles = new Map<string, { light: string; dark: string }>();
for (const m of css.matchAll(
  /^\s*--([a-z0-9-]+):\s*light-dark\(\s*(var\(--[a-z0-9-]+\)|oklch\([^)]*\))\s*,\s*(var\(--[a-z0-9-]+\)|oklch\([^)]*\))\s*\)\s*;/gm,
)) {
  roles.set(m[1] as string, { light: m[2] as string, dark: m[3] as string });
}
for (const m of css.matchAll(/^\s*--(on-accent):\s*(var\(--[a-z0-9-]+\))\s*;/gm)) {
  roles.set(m[1] as string, { light: m[2] as string, dark: m[2] as string });
}

function resolveValue(value: string): string {
  const v = /^var\((--[a-z0-9-]+)\)$/.exec(value);
  if (!v) return value;
  const hit = palette.get(v[1] as string);
  if (!hit) throw new Error(`Unresolved token ${value}`);
  return hit;
}

function colorOf(role: string, theme: Theme): Color {
  const r = roles.get(role);
  if (!r) throw new Error(`Unknown role --${role}`);
  const parsed = parse(resolveValue(r[theme]));
  if (!parsed) throw new Error(`Cannot parse --${role} (${theme})`);
  return parsed;
}

function srgb(c: Color) {
  const rgb = toRgb(clampToSrgb(c));
  return { r: rgb.r, g: rgb.g, b: rgb.b };
}

function luminance(c: Color): number {
  const { r, g, b } = srgb(c);
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function ratio(a: Color, b: Color): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// --- pairs the UI uses -----------------------------------------------------------------------
type Kind = 'text' | 'ui' | 'info';
interface Pair {
  kind: Kind;
  fg: string;
  bg: string;
  note: string;
}
const surfaces = ['surface', 'surface-raised', 'surface-sunken', 'surface-overlay'];
const pairs: Pair[] = [
  ...surfaces.map((bg): Pair => ({ kind: 'text', fg: 'fg', bg, note: 'body text' })),
  ...['surface', 'surface-raised', 'surface-sunken'].map(
    (bg): Pair => ({ kind: 'text', fg: 'fg-muted', bg, note: 'secondary text' }),
  ),
  ...['surface', 'surface-raised', 'surface-sunken'].map(
    (bg): Pair => ({ kind: 'text', fg: 'link', bg, note: 'link text' }),
  ),
  { kind: 'text', fg: 'link-hover', bg: 'surface', note: 'link hover' },
  { kind: 'text', fg: 'fg', bg: 'border', note: 'nav item :active background' },
  { kind: 'text', fg: 'fg', bg: 'selection', note: '::selection text' },
  { kind: 'text', fg: 'on-primary', bg: 'primary', note: 'primary button label' },
  { kind: 'text', fg: 'on-primary', bg: 'primary-hover', note: 'primary button hover' },
  { kind: 'text', fg: 'on-primary', bg: 'primary-active', note: 'primary button active' },
  { kind: 'text', fg: 'on-accent', bg: 'accent', note: 'accent badge text' },
  { kind: 'text', fg: 'accent-fg', bg: 'surface', note: 'accent-coloured text/icon' },
  { kind: 'text', fg: 'accent-fg', bg: 'surface-sunken', note: 'accent text in footer' },
  ...surfaces.map((bg): Pair => ({ kind: 'ui', fg: 'border-strong', bg, note: 'control border' })),
  ...surfaces.map((bg): Pair => ({ kind: 'ui', fg: 'focus', bg, note: 'focus ring' })),
  { kind: 'ui', fg: 'fg', bg: 'surface', note: 'skip-link focus ring (offset 3px, sits on the page)' },
  { kind: 'ui', fg: 'primary', bg: 'surface', note: 'primary control vs page' },
  { kind: 'ui', fg: 'primary', bg: 'surface-raised', note: 'primary control vs card' },
  ...(['info', 'warn', 'danger', 'success'] as const).map(
    (n): Pair => ({ kind: 'text', fg: `${n}-fg`, bg: `${n}-bg`, note: `${n} callout / toast text + icon` }),
  ),
  ...(['info', 'warn', 'danger', 'success'] as const).map(
    (n): Pair => ({ kind: 'info', fg: `${n}-border`, bg: n === 'info' ? 'surface' : 'surface', note: `${n} callout border (decorative; icon+text carry meaning)` }),
  ),
  ...['surface', 'surface-raised', 'surface-sunken'].map(
    (bg): Pair => ({ kind: 'text', fg: 'danger-text', bg, note: 'error text on surface' }),
  ),
  ...['surface', 'surface-raised', 'surface-sunken'].map(
    (bg): Pair => ({ kind: 'text', fg: 'success-text', bg, note: 'success text on surface' }),
  ),
  { kind: 'text', fg: 'on-danger', bg: 'danger', note: 'destructive button label' },
  { kind: 'text', fg: 'on-danger', bg: 'danger-hover', note: 'destructive button hover' },
  { kind: 'text', fg: 'on-danger', bg: 'danger-active', note: 'destructive button active' },
  { kind: 'ui', fg: 'danger', bg: 'surface', note: 'destructive control / error border vs page' },
  { kind: 'ui', fg: 'danger', bg: 'surface-raised', note: 'error border vs card' },
  { kind: 'ui', fg: 'primary', bg: 'surface-sunken', note: 'progress fill / toggle on vs track' },
  { kind: 'ui', fg: 'on-primary', bg: 'primary', note: 'toggle knob / check mark on primary' },
  { kind: 'ui', fg: 'border-strong', bg: 'surface-raised', note: 'unchecked toggle knob + track outline' },
  { kind: 'info', fg: 'border', bg: 'surface', note: 'decorative divider (exempt)' },
  { kind: 'info', fg: 'accent', bg: 'surface', note: 'accent fill vs page (decorative; text carries meaning)' },
];

interface Row {
  theme: Theme;
  pair: Pair;
  value: number;
  pass: boolean;
}
const rows: Row[] = [];
for (const theme of ['light', 'dark'] as const) {
  for (const pair of pairs) {
    const value = ratio(colorOf(pair.fg, theme), colorOf(pair.bg, theme));
    const min = pair.kind === 'text' ? 4.5 : pair.kind === 'ui' ? 3 : 0;
    rows.push({ theme, pair, value, pass: value >= min });
  }
}

// --- gamut check: every palette colour must be representable in sRGB -------------------------
const outOfGamut: string[] = [];
for (const [name, value] of palette) {
  const c = parse(value);
  if (c && !inGamut('rgb')(c)) outOfGamut.push(`${name}: ${value}`);
}

for (const [role, v] of roles) {
  for (const theme of ['light', 'dark'] as const) {
    const lit = v[theme];
    if (lit.startsWith('oklch')) {
      const c = parse(lit);
      if (c && !inGamut('rgb')(c)) outOfGamut.push(`--${role} (${theme}): ${lit}`);
    }
  }
}

// --- theme-color meta must match --surface ----------------------------------------------------
const themeColorMismatches: string[] = [];
const surfaceHex: Record<Theme, string> = { light: '', dark: '' };
for (const theme of ['light', 'dark'] as const) {
  surfaceHex[theme] = formatHex(clampToSrgb(colorOf('surface', theme)));
  if (site.themeColor[theme].toLowerCase() !== surfaceHex[theme]) {
    themeColorMismatches.push(
      `site.themeColor.${theme} is ${site.themeColor[theme]} but --surface (${theme}) is ${surfaceHex[theme]}`,
    );
  }
}

// --- report -------------------------------------------------------------------------------------
const need = (k: Kind) => (k === 'text' ? '4.5' : k === 'ui' ? '3.0' : 'n/a');
const lines: string[] = [
  '# Contrast report',
  '',
  '_Generated by `pnpm contrast` from `src/styles/tokens.css`. Do not edit by hand._',
  '',
  'Text pairs need >= 4.5:1 (WCAG 1.4.3). UI/focus/control-border pairs need >= 3:1 (1.4.11, 2.4.13).',
  '',
  '| Theme | Kind | Foreground | Background | Use | Ratio | Needs | Result |',
  '| --- | --- | --- | --- | --- | ---: | ---: | --- |',
  ...rows.map(
    (r) =>
      `| ${r.theme} | ${r.pair.kind} | ${r.pair.fg} | ${r.pair.bg} | ${r.pair.note} | ${r.value.toFixed(2)} | ${need(r.pair.kind)} | ${r.pair.kind === 'info' ? 'info' : r.pass ? 'PASS' : 'FAIL'} |`,
  ),
  '',
  `Surface hex: light ${surfaceHex.light}, dark ${surfaceHex.dark}.`,
  outOfGamut.length ? `\nOut-of-gamut palette colours: ${outOfGamut.join(', ')}` : '\nAll palette colours are inside sRGB.',
];
mkdirSync(resolve(root, 'docs'), { recursive: true });
writeFileSync(resolve(root, 'docs/contrast-report.md'), lines.join('\n') + '\n');

const failures = rows.filter((r) => !r.pass);
for (const r of rows) {
  const tag = r.pair.kind === 'info' ? 'info' : r.pass ? 'PASS' : 'FAIL';
  console.log(
    `${tag.padEnd(4)} ${r.theme.padEnd(5)} ${r.pair.kind.padEnd(4)} ${r.pair.fg} on ${r.pair.bg} = ${r.value.toFixed(2)} (${r.pair.note})`,
  );
}
for (const m of themeColorMismatches) console.error(`FAIL ${m}`);
for (const g of outOfGamut) console.error(`FAIL out of sRGB gamut: ${g}`);
const bad = failures.length + themeColorMismatches.length + outOfGamut.length;
console.log(bad === 0 ? '\nAll contrast checks passed.' : `\n${bad} problem(s).`);
process.exit(bad === 0 ? 0 : 1);
