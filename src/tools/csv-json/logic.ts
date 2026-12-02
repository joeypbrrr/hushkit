/** RFC 4180-style CSV parsing/writing and CSV <-> JSON conversion. Pure; unit-tested. */

export type Delimiter = ',' | ';' | '\t' | '|';

/** Guess the delimiter from the first line, ignoring quoted text. */
export function detectDelimiter(text: string): Delimiter {
  const firstLine = (text.split(/\r?\n/, 1)[0] ?? '').replace(/"[^"]*"/g, '');
  const candidates: Delimiter[] = [',', ';', '\t', '|'];
  let best: Delimiter = ',';
  let bestCount = 0;
  for (const d of candidates) {
    const n = firstLine.split(d).length - 1;
    if (n > bestCount) {
      best = d;
      bestCount = n;
    }
  }
  return best;
}

export class CsvError extends Error {}

/** Parse CSV text into rows of strings. Handles quotes, escaped quotes ("") and newlines in quotes. */
export function parseCsv(text: string, delimiter: Delimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let i = 0;
  let line = 1;
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  while (i < src.length) {
    const c = src[i] as string;
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i += 1;
        continue;
      }
      if (c === '\n') line += 1;
      field += c;
      i += 1;
      continue;
    }
    if (c === '"' && field === '') {
      quoted = true;
      i += 1;
      continue;
    }
    if (c === delimiter) {
      row.push(field);
      field = '';
      i += 1;
      continue;
    }
    if (c === '\r' || c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += c === '\r' && src[i + 1] === '\n' ? 2 : 1;
      line += 1;
      continue;
    }
    field += c;
    i += 1;
  }
  if (quoted) throw new CsvError(`A quoted value that starts before line ${line} is never closed.`);
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

export interface CsvToJsonOptions {
  readonly delimiter: Delimiter | 'auto';
  readonly header: boolean;
  /** Turn "12", "true", "null" into numbers/booleans/null. */
  readonly typed: boolean;
}

function typedValue(v: string): unknown {
  if (v === '') return '';
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null') return null;
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(v) && v.length < 16) return Number(v);
  return v;
}

export function csvToJson(text: string, opts: CsvToJsonOptions): unknown[] {
  const delimiter = opts.delimiter === 'auto' ? detectDelimiter(text) : opts.delimiter;
  const rows = parseCsv(text, delimiter);
  const conv = (v: string) => (opts.typed ? typedValue(v) : v);
  if (!opts.header) return rows.map((r) => r.map(conv));
  const [head, ...body] = rows;
  if (!head) return [];
  const keys = head.map((h, i) => (h.trim() === '' ? `column${i + 1}` : h.trim()));
  return body.map((r) => {
    const obj: Record<string, unknown> = {};
    keys.forEach((k, i) => {
      obj[k] = conv(r[i] ?? '');
    });
    return obj;
  });
}

function cell(value: unknown, delimiter: string): string {
  const s = value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /["\r\n]/.test(s) || s.includes(delimiter) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function jsonToCsv(text: string, delimiter: Delimiter): string {
  const data: unknown = JSON.parse(text);
  const rows: unknown[] = Array.isArray(data) ? data : [data];
  if (rows.length === 0) return '';
  if (rows.every((r) => Array.isArray(r))) {
    return (rows as unknown[][]).map((r) => r.map((v) => cell(v, delimiter)).join(delimiter)).join('\r\n');
  }
  if (!rows.every((r) => r !== null && typeof r === 'object' && !Array.isArray(r))) {
    throw new CsvError('Expected an array of objects (or an array of arrays).');
  }
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const r of rows as Record<string, unknown>[]) {
    for (const k of Object.keys(r)) {
      if (!seen.has(k)) {
        seen.add(k);
        keys.push(k);
      }
    }
  }
  const lines = [keys.map((k) => cell(k, delimiter)).join(delimiter)];
  for (const r of rows as Record<string, unknown>[]) lines.push(keys.map((k) => cell(r[k], delimiter)).join(delimiter));
  return lines.join('\r\n');
}
