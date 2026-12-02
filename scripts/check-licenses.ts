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
 *           BUILD_TOOL_REVIEW below, each with a reason, and is printed on every run so it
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
 * Build-time tools that are permissively licensed but off the strict whitelist or ship no
 * LICENSE file. Keyed by package NAME (any version). NOTHING here reaches the client bundle.
 * STATUS: pending the owner's approval (see the Phase 1 review notes).
 */
const BUILD_TOOL_REVIEW: Readonly<Record<string, string>> = {
  lightningcss: 'MPL-2.0 (file-level copyleft). Mandatory dependency of Tailwind 4; build-time CSS minifier only.',
  argparse: 'Python-2.0 (permissive PSF-style). Transitive of js-yaml/astro; build-time only.',
  tslib: '0BSD (public-domain-equivalent). Transitive TS helper; build-time only.',
  'spdx-exceptions': 'CC-BY-3.0 (data file, attribution). Transitive of license-checker; dev tool only.',
  'spdx-ranges': '(MIT AND CC-BY-3.0). Transitive of license-checker; dev tool only.',
};
/** BlueOak-1.0.0 is a permissive licence (OSI-approved) used by the isaacs/npm toolchain. */
const BUILD_TOOL_LICENSE_REVIEW: Readonly<Record<string, string>> = {
  'BlueOak-1.0.0': 'permissive, OSI-approved; used by glob/minimatch/tar/lru-cache (build/dev tooling only)',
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
  status: 'ok' | 'review' | 'fail';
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
  } else if (tier === 'runtime') {
    rows.push({
      ...base,
      status: 'fail',
      why: allowed(license) ? 'no LICENSE file in package' : `licence "${license}" is not on the whitelist`,
    });
  } else {
    const reason =
      BUILD_TOOL_REVIEW[nameOf(id)] ??
      Object.entries(BUILD_TOOL_LICENSE_REVIEW).find(([l]) => license.includes(l))?.[1] ??
      (allowed(license) && !fileOk
        ? 'declares a whitelisted licence in package.json but ships no LICENSE file'
        : undefined);
    if (reason) rows.push({ ...base, status: 'review', why: reason });
    else rows.push({ ...base, status: 'fail', why: `new off-whitelist build tool "${license}" needs owner approval` });
  }
}

const count = (t: Row['tier']) => rows.filter((r) => r.tier === t).length;
console.log(`Checked ${rows.length} packages: ${count('runtime')} runtime (shipped), ${count('build')} build-time tooling.\n`);

const tally = new Map<string, number>();
for (const r of rows) tally.set(`${r.tier}: ${r.license}`, (tally.get(`${r.tier}: ${r.license}`) ?? 0) + 1);
for (const [k, n] of [...tally].sort()) console.log(`  ${String(n).padStart(4)}  ${k}`);

const review = rows.filter((r) => r.status === 'review');
if (review.length) {
  console.log(`\nREVIEW LIST (build-time only, not shipped; pending owner sign-off): ${review.length}`);
  for (const r of review) console.log(`  ~ ${r.id} [${r.license}] ${r.why}`);
}

mkdirSync(resolve(root, 'docs'), { recursive: true });
writeFileSync(
  resolve(root, 'docs/licenses.md'),
  [
    '# Dependency licences',
    '',
    `_Generated by \`pnpm licenses:check\`. Whitelist: ${[...WHITELIST].join(', ')}._`,
    '',
    '`runtime` = bundled/served to users. `build` = tooling that never ships. `review` = build-time only, off-whitelist or no LICENSE file; needs owner sign-off.',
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
