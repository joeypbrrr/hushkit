/**
 * Originality gate: fails if the competitor's name appears anywhere in the repo outside the
 * licenses page. The word is assembled at runtime so this file does not trip its own gate.
 *   usage: pnpm grep-gate
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NEEDLE = new RegExp(['jel', 'ly'].join(''), 'i');
const SKIP_DIRS = new Set(['node_modules', 'dist', '.astro', '.git', '.wrangler']);
const SKIP_FILES = new Set(['pnpm-lock.yaml']);
const ALLOWED = new Set(['src/pages/licenses.astro']); // Phase 5 may mention it here only
const BINARY = /\.(woff2?|png|jpe?g|gif|webp|ico|pdf|zip|wasm)$/i;

const hits: string[] = [];
function walk(dir: string): void {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(root, full).split('\\').join('/');
    if (statSync(full).isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(full);
      continue;
    }
    if (SKIP_FILES.has(name) || BINARY.test(name) || ALLOWED.has(rel)) continue;
    const lines = readFileSync(full, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (NEEDLE.test(line)) hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 100)}`);
    });
  }
}
walk(root);

if (hits.length > 0) {
  console.error('grep-gate FAILED: forbidden term found outside the licenses page:');
  for (const h of hits) console.error('  ' + h);
  process.exit(1);
}
console.log('grep-gate passed.');
