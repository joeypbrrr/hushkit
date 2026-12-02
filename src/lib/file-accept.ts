/** Matches files against an `accept` list: ".json", "image/png", "image/*". Pure (no DOM, never reads content). */
export interface FileLike {
  readonly name: string;
  readonly type: string;
}

export function matchesAccept(file: FileLike, accept: readonly string[]): boolean {
  if (accept.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.some((raw) => {
    const rule = raw.trim().toLowerCase();
    if (rule === '') return false;
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/** [".png", "image/jpeg"] -> "PNG, JPEG" for hints and error messages. */
export function describeAccept(accept: readonly string[]): string {
  const labels = accept.map((rule) => {
    const r = rule.trim();
    if (r.startsWith('.')) return r.slice(1).toUpperCase();
    if (r.endsWith('/*')) return r.slice(0, -2).toUpperCase() + ' files';
    return (r.split('/')[1] ?? r).toUpperCase();
  });
  return [...new Set(labels)].join(', ');
}

export function splitAccepted<T extends FileLike>(files: readonly T[], accept: readonly string[]): { accepted: T[]; rejected: T[] } {
  const accepted: T[] = [];
  const rejected: T[] = [];
  for (const file of files) (matchesAccept(file, accept) ? accepted : rejected).push(file);
  return { accepted, rejected };
}
