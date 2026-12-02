/** Page-range parsing for the PDF tools (1-based, inclusive). Pure and unit-tested. */

export interface PageRange {
  readonly from: number;
  readonly to: number;
}

export class PageRangeError extends Error {}

/**
 * "1-3, 5, 8-" with 10 pages -> [{1,3},{5,5},{8,10}].  "-4" means 1-4.
 * Throws a readable message for anything out of bounds or malformed.
 */
export function parseRanges(text: string, pageCount: number): PageRange[] {
  const parts = text
    .split(/[,;]/)
    .map((p) => p.replace(/\s+/g, ''))
    .filter(Boolean);
  if (parts.length === 0) throw new PageRangeError('Enter at least one page or range, for example “1-3, 5”.');
  return parts.map((part) => {
    const m = /^(\d*)(?:([-–])(\d*))?$/.exec(part);
    if (!m || (m[1] === '' && !m[2])) throw new PageRangeError(`“${part}” is not a page number or range.`);
    const from = m[1] === '' ? 1 : Number(m[1]);
    const to = m[2] ? (m[3] === '' ? pageCount : Number(m[3])) : from;
    if (from < 1 || to < 1) throw new PageRangeError(`Pages start at 1 (“${part}”).`);
    if (from > pageCount || to > pageCount) throw new PageRangeError(`“${part}” goes past the last page (${pageCount}).`);
    if (from > to) throw new PageRangeError(`“${part}” runs backwards. Write the lower page first.`);
    return { from, to };
  });
}

/** Flatten ranges into 0-based page indices, in order, keeping duplicates out. */
export function rangeIndices(ranges: readonly PageRange[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const r of ranges) {
    for (let p = r.from; p <= r.to; p += 1) {
      if (!seen.has(p)) {
        seen.add(p);
        out.push(p - 1);
      }
    }
  }
  return out;
}

export function rangeLabel(r: PageRange): string {
  return r.from === r.to ? `page-${r.from}` : `pages-${r.from}-${r.to}`;
}
