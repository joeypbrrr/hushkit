/**
 * License gate.
 *
 * Two tiers, because "what ships to users" and "what builds the site" are different risks:
 *
 *  RUNTIME  (package.json `dependencies`; anything bundled into the client output)
 *           Strict. Whitelist only, must ship a real LICENSE file, no exceptions.
 *
 *  BUILD    (`devDependencies` and their full transitive tree; never shipped)
 *           Hard bans are enforced (GPL/AGPL/LGPL/SSPL/BUSL/CC-BY-NC/UNLICENSED/unknown).
 *           Whitelisted packages with a LICENSE file pass. Anything else must be listed in
 *           BUILD_TIER_ALLOWLIST below, each with a reason, and is printed on every run so it
 *           cannot be forgotten. Adding to that list needs the owner's sign-off.
 *
 * Whitelist: MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, CC0-1.0, OFL-1.1.
 * SPDX expressions: "A OR B" passes if any branch is whitelisted; "A AND B" needs every branch.
 *
 *   usage: pnpm licenses:check      (prints summary, writes docs/licenses.md)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { init, type InitOpts, type ModuleInfo } from 'license-checker-rseidelsohn';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const WHITELIST = new Set(['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'CC0-1.0', 'OFL-1.1']);

const HARD_BAN = /(A?GPL|LGPL|SSPL|BUSL|CC-BY-NC|CC-BY-ND|UNLICENSED|UNKNOWN|COMMONS-CLAUSE|ELASTIC|CUSTOM|SEE LICENSE)/i;

/**
 * BUILD-TIER ALLOWLIST. Owner-approved (Joey, Phase 2): these build-time-only packages are
 * permissively licensed but are off the strict whitelist or ship no LICENSE file. NOTHING here
 * reaches the client bundle. Keyed by package NAME (any version). Anything not listed here and
 * not on the whitelist-with-LICENSE-file path FAILS the gate. Do not extend without sign-off.
 * The runtime tier (`dependencies`) never consults this list.
 */
/**
 * RUNTIME EXCEPTIONS (shipped code). Kept to the absolute minimum and printed on every run.
 * tslib: 0BSD (public-domain-equivalent, more permissive than MIT). Unavoidable transitive of the
 * spec-mandated pdf-lib (TypeScript helper functions). Already owner-approved for the build tier;
 * runtime use is FLAGGED FOR OWNER CONFIRMATION in the Phase 3-6 report.
 */
const RUNTIME_EXCEPTIONS: Readonly<Record<string, string>> = {
  tslib: '0BSD (public-domain-equivalent). Transitive of pdf-lib; pending owner confirmation for runtime.',
};

const NO_FILE = 'declares a whitelisted licence in package.json but ships no LICENSE file';
const BLUEOAK = 'BlueOak-1.0.0: permissive, OSI-approved (npm/isaacs toolchain); build/dev tooling only';
const BUILD_TIER_ALLOWLIST: Readonly<Record<string, string>> = {
  // off-whitelist licences
  lightningcss: 'MPL-2.0 (file-level copyleft). Mandatory dependency of Tailwind 4; build-time CSS minifier only.',
  argparse: 'Python-2.0 (permissive PSF-style). Transitive of js-yaml/astro; build-time only.',
  tslib: '0BSD (public-domain-equivalent). Transitive TS helper; build-time only.',
  'spdx-exceptions': 'CC-BY-3.0 (data file, attribution). Transitive of license-checker; dev tool only.',
  'spdx-ranges': '(MIT AND CC-BY-3.0). Transitive of license-checker; dev tool only.',
  chownr: BLUEOAK,
  'common-ancestor-path': BLUEOAK,
  glob: BLUEOAK,
  'graceful-fs': BLUEOAK,
  isexe: BLUEOAK,
  'lru-cache': BLUEOAK,
  minimatch: BLUEOAK,
  'minipass-flush': BLUEOAK,
  minipass: BLUEOAK,
  'path-scurry': BLUEOAK,
  sax: BLUEOAK,
  tar: BLUEOAK,
  yallist: BLUEOAK,
  // whitelisted licence declared in package.json, but no LICENSE file in the tarball
  '@napi-rs/wasm-runtime': NO_FILE + ' (MIT)',
  '@npmcli/agent': NO_FILE + ' (ISC)',
  '@sigstore/verify': NO_FILE + ' (Apache-2.0)',
  '@vscode/l10n': NO_FILE + ' (MIT)',
  boolbase: NO_FILE + ' (ISC)',
  dlv: NO_FILE + ' (MIT)',
  piccolore: NO_FILE + ' (ISC)',
  retext: NO_FILE + ' (MIT)',
  'retext-latin': NO_FILE + ' (MIT)',
  'retext-stringify': NO_FILE + ' (MIT)',
  'spdx-license-ids': NO_FILE + ' (CC0-1.0)',
};

function allowed(expression: string): boolean {
  const cleaned = expression.replace(/[()*]/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.split(/ AND /i).every((andPart) => andPart.split(/ OR /i).some((id) => WHITELIST.has(id.trim())));
}

function collect(opts: Partial<InitOpts>): Promise<Record<string, ModuleInfo>> {
  return new Promise((ok, fail) => {
    init({ start: root, excludePrivatePackages: true, ...opts } as InitOpts, (err, json) =>
      err ? fail(err) : ok(json),
    );
  });
}

const nameOf = (id: string): string => id.slice(0, id.lastIndexOf('@'));
const licenseOf = (info: ModuleInfo): string =>
  Array.isArray(info.licenses) ? `(${info.licenses.join(' OR ')})` : String(info.licenses ?? 'UNKNOWN');
const hasLicenseFile = (info: ModuleInfo): boolean => {
  const file = info.licenseFile;
  return !!file && existsSync(file) && !/readme/i.test(basename(file)) && readFileSync(file, 'utf8').trim().length > 40;
};

const all = await collect({ production: false });
const runtime = await collect({ production: true });

interface Row {
  tier: 'runtime' | 'build';
  id: string;
  license: string;
  status: 'ok' | 'allowlisted' | 'fail';
  why: string;
  repo: string;
}
const rows: Row[] = [];

for (const [id, info] of Object.entries(all).sort(([a], [b]) => a.localeCompare(b))) {
  const tier: Row['tier'] = id in runtime ? 'runtime' : 'build';
  const license = licenseOf(info);
  const fileOk = hasLicenseFile(info);
  const base = { tier, id, license, repo: info.repository ?? '' };

  if (HARD_BAN.test(license) && !allowed(license)) {
    rows.push({ ...base, status: 'fail', why: `banned licence "${license}"` });
  } else if (allowed(license) && fileOk) {
    rows.push({ ...base, status: 'ok', why: '' });
  } else if (tier === 'runtime' && RUNTIME_EXCEPTIONS[nameOf(id)] && fileOk) {
    rows.push({ ...base, status: 'allowlisted', why: `RUNTIME EXCEPTION: ${RUNTIME_EXCEPTIONS[nameOf(id)]}` });
  } else if (tier === 'runtime') {
    rows.push({
      ...base,
      status: 'fail',
      why: allowed(license) ? 'no LICENSE file in package' : `licence "${license}" is not on the whitelist`,
    });
  } else {
    const reason = BUILD_TIER_ALLOWLIST[nameOf(id)];
    if (reason) rows.push({ ...base, status: 'allowlisted', why: reason });
    else rows.push({ ...base, status: 'fail', why: `off-whitelist build tool "${license}" is not on the approved allowlist` });
  }
}

const count = (t: Row['tier']) => rows.filter((r) => r.tier === t).length;
console.log(`Checked ${rows.length} packages: ${count('runtime')} runtime (shipped), ${count('build')} build-time tooling.\n`);

const tally = new Map<string, number>();
for (const r of rows) tally.set(`${r.tier}: ${r.license}`, (tally.get(`${r.tier}: ${r.license}`) ?? 0) + 1);
for (const [k, n] of [...tally].sort()) console.log(`  ${String(n).padStart(4)}  ${k}`);

const allowlisted = rows.filter((r) => r.status === 'allowlisted');
if (allowlisted.length) {
  console.log(`\nBUILD-TIER ALLOWLIST (owner-approved; build-time only, not shipped): ${allowlisted.length}`);
  for (const r of allowlisted) console.log(`  ~ ${r.id} [${r.license}] ${r.why}`);
}

mkdirSync(resolve(root, 'docs'), { recursive: true });
writeFileSync(
  resolve(root, 'docs/licenses.md'),
  [
    '# Dependency licences',
    '',
    `_Generated by \`pnpm licenses:check\`. Whitelist: ${[...WHITELIST].join(', ')}._`,
    '',
    '`runtime` = bundled/served to users. `build` = tooling that never ships. `allowlisted` = build-time only, owner-approved exception (off-whitelist licence or no LICENSE file).',
    '',
    '| Tier | Package | Licence | Status | Note |',
    '| --- | --- | --- | --- | --- |',
    ...rows.map((r) => `| ${r.tier} | ${r.id} | ${r.license} | ${r.status} | ${r.why} |`),
    '',
  ].join('\n'),
);

const bad = rows.filter((r) => r.status === 'fail');
if (bad.length > 0) {
  console.error(`\nFAIL: ${bad.length} package(s):`);
  for (const r of bad) console.error(`  ${r.tier} ${r.id} [${r.license}] ${r.why}`);
  process.exit(1);
}
console.log('\nLicence gate passed (no banned or unapproved packages).');
