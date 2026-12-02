/**
 * Build-time only (Node): collects licence data for everything shipped to visitors, by walking the
 * runtime `dependencies` tree in node_modules. Used by /licenses. Never bundled for the browser.
 */
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';

export interface ShippedPackage {
  readonly name: string;
  readonly version: string;
  readonly license: string;
  readonly homepage: string;
  readonly licenseText: string;
  readonly notice?: string;
}

const ROOT = process.cwd();

function nodeModulesOf(dir: string): string {
  let d = dirname(dir);
  while (basename(d) !== 'node_modules' && d !== dirname(d)) d = dirname(d);
  return d;
}

function readText(dir: string, re: RegExp): string | undefined {
  const file = readdirSync(dir).find((f) => re.test(f));
  return file ? readFileSync(join(dir, file), 'utf8').trim() : undefined;
}

export function shippedPackages(): ShippedPackage[] {
  const rootPkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { dependencies?: Record<string, string> };
  const seen = new Map<string, ShippedPackage>();
  const visit = (name: string, fromNodeModules: string) => {
    const link = join(fromNodeModules, name);
    if (!existsSync(link)) return;
    const dir = realpathSync(link);
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as {
      name: string;
      version: string;
      license?: string;
      homepage?: string;
      repository?: string | { url?: string };
      dependencies?: Record<string, string>;
    };
    const key = `${pkg.name}@${pkg.version}`;
    if (seen.has(key)) return;
    const repo = typeof pkg.repository === 'string' ? pkg.repository : (pkg.repository?.url ?? '');
    const notice = readText(dir, /^notice(\.(md|txt))?$/i);
    seen.set(key, {
      name: pkg.name,
      version: pkg.version,
      license: pkg.license ?? 'UNKNOWN',
      homepage: (pkg.homepage ?? repo).replace(/^git\+/, '').replace(/\.git$/, ''),
      licenseText: readText(dir, /^(licen[cs]e|copying)(\.(md|txt))?$/i) ?? '(no licence file found)',
      ...(notice !== undefined && { notice }),
    });
    const nm = nodeModulesOf(dir);
    for (const dep of Object.keys(pkg.dependencies ?? {})) visit(dep, nm);
  };
  for (const dep of Object.keys(rootPkg.dependencies ?? {})) visit(dep, join(ROOT, 'node_modules'));
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function fontLicenses(): { name: string; license: string; text: string }[] {
  const dir = join(ROOT, 'src/assets/fonts');
  return [
    { name: 'Inter (variable)', license: 'OFL-1.1', text: readFileSync(join(dir, 'OFL-Inter.txt'), 'utf8').trim() },
    { name: 'JetBrains Mono (variable)', license: 'OFL-1.1', text: readFileSync(join(dir, 'OFL-JetBrainsMono.txt'), 'utf8').trim() },
  ];
}
