/** JSON formatting and error location. Pure; used by the worker and unit tests. */

export type Indent = '2' | '4' | 'tab' | 'min';

export interface FormatOptions {
  readonly indent: Indent;
  readonly sortKeys: boolean;
}

function sortDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) {
      out[key] = sortDeep((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

export function formatJson(text: string, opts: FormatOptions): string {
  const parsed: unknown = JSON.parse(stripBom(text));
  const value = opts.sortKeys ? sortDeep(parsed) : parsed;
  const space = opts.indent === 'min' ? undefined : opts.indent === 'tab' ? '\t' : Number(opts.indent);
  return JSON.stringify(value, null, space);
}

export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export interface JsonErrorInfo {
  readonly message: string;
  readonly line?: number;
  readonly column?: number;
}

/**
 * Offset of the first syntax error in `text`, found with a small strict JSON scanner.
 * Engines differ in how (or whether) they report positions, so we locate it ourselves.
 * Returns null when the text is valid JSON.
 */
export function findJsonErrorOffset(text: string): number | null {
  let i = 0;
  const n = text.length;
  class Fail extends Error {
    constructor(readonly at: number) {
      super('fail');
    }
  }
  const ws = () => {
    while (i < n && (text[i] === ' ' || text[i] === '\t' || text[i] === '\n' || text[i] === '\r')) i += 1;
  };
  const fail = (): never => {
    throw new Fail(i);
  };
  const literal = (word: string) => {
    if (text.startsWith(word, i)) i += word.length;
    else fail();
  };
  const str = () => {
    i += 1; // opening quote
    while (i < n) {
      const c = text.charCodeAt(i);
      if (c === 34) {
        i += 1;
        return;
      }
      if (c < 0x20) fail();
      if (c === 92) {
        const e = text[i + 1];
        if (e === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) {
            i += 1;
            fail();
          }
          i += 6;
        } else if (e !== undefined && '"\\/bfnrt'.includes(e)) i += 2;
        else {
          i += 1;
          fail();
        }
      } else i += 1;
    }
    fail();
  };
  const num = () => {
    const m = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i, i + 400));
    if (!m || m[0] === '' || m[0] === '-') fail();
    i += (m as RegExpExecArray)[0].length;
  };
  const value = (): void => {
    ws();
    const c = text[i];
    if (c === '{') {
      i += 1;
      ws();
      if (text[i] === '}') {
        i += 1;
        return;
      }
      for (;;) {
        ws();
        if (text[i] !== '"') fail();
        str();
        ws();
        if (text[i] !== ':') fail();
        i += 1;
        value();
        ws();
        if (text[i] === ',') {
          i += 1;
          continue;
        }
        if (text[i] === '}') {
          i += 1;
          return;
        }
        fail();
      }
    } else if (c === '[') {
      i += 1;
      ws();
      if (text[i] === ']') {
        i += 1;
        return;
      }
      for (;;) {
        value();
        ws();
        if (text[i] === ',') {
          i += 1;
          continue;
        }
        if (text[i] === ']') {
          i += 1;
          return;
        }
        fail();
      }
    } else if (c === '"') str();
    else if (c === 't') literal('true');
    else if (c === 'f') literal('false');
    else if (c === 'n') literal('null');
    else if (c === '-' || (c !== undefined && c >= '0' && c <= '9')) num();
    else fail();
  };
  try {
    value();
    ws();
    return i < n ? i : null;
  } catch (e) {
    if (e instanceof Fail) return e.at;
    throw e;
  }
}

/** Turns an engine's SyntaxError into "line 3, column 12: Unexpected token ','". */
export function describeJsonError(err: unknown, text: string): JsonErrorInfo {
  const raw = err instanceof Error ? err.message : String(err);
  if (text.trim() === '') return { message: 'The input is empty. Paste or drop some JSON first.' };
  const lc = /line (\d+) column (\d+)/i.exec(raw);
  const pos = /position (\d+)/i.exec(raw);
  let line: number | undefined;
  let column: number | undefined;
  if (lc?.[1] && lc[2]) {
    line = Number(lc[1]);
    column = Number(lc[2]);
  } else {
    const found = findJsonErrorOffset(text) ?? (pos?.[1] ? Number(pos[1]) : null);
    if (found === null) return { message: raw };
    const p = Math.min(found, text.length);
    const before = text.slice(0, p);
    line = before.split('\n').length;
    column = p - before.lastIndexOf('\n');
  }
  const at = line !== undefined && column !== undefined ? text.split('\n')[line - 1]?.[column - 1] : undefined;
  const what =
    at === undefined
      ? 'The JSON ends too early. Check for a missing closing bracket, brace or quote'
      : `Unexpected ${JSON.stringify(at)}. Check for a stray or missing comma, quote or bracket here`;
  const where = line !== undefined ? `Line ${line}, column ${column}: ` : '';
  return { message: `${where}${what}.`, ...(line !== undefined && { line }), ...(column !== undefined && { column }) };
}
