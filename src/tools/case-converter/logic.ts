/** Letter-case conversions. Pure; unit-tested. */

export const CASES = [
  { id: 'upper', label: 'UPPER CASE' },
  { id: 'lower', label: 'lower case' },
  { id: 'title', label: 'Title Case' },
  { id: 'sentence', label: 'Sentence case' },
  { id: 'camel', label: 'camelCase' },
  { id: 'pascal', label: 'PascalCase' },
  { id: 'snake', label: 'snake_case' },
  { id: 'kebab', label: 'kebab-case' },
  { id: 'constant', label: 'CONSTANT_CASE' },
  { id: 'dot', label: 'dot.case' },
  { id: 'invert', label: 'iNVERT cASE' },
] as const;
export type CaseId = (typeof CASES)[number]['id'];

const SMALL = new Set('a an and as at but by for in nor of on or per so the to up via vs yet'.split(' '));

/** Split identifiers and prose into words: "parseHTTPResponse_v2 now" -> parse HTTP Response v2 now. */
export function splitWords(text: string): string[] {
  return text
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const cap = (w: string) => (w ? w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase() : w);

function titleCase(text: string): string {
  // Word-by-word, keeping punctuation and spacing; small words stay lower unless first/last.
  const tokens = text.split(/(\s+)/);
  const wordIdx = tokens.map((t, i) => (/\S/.test(t) ? i : -1)).filter((i) => i >= 0);
  const first = wordIdx[0];
  const last = wordIdx[wordIdx.length - 1];
  return tokens
    .map((t, i) => {
      if (!/\S/.test(t)) return t;
      const bare = t.toLocaleLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      const prev = wordIdx[wordIdx.indexOf(i) - 1];
      const afterStop = prev !== undefined && /[.!?:]["'”’)\]]*$/.test(tokens[prev] ?? '');
      if (i !== first && i !== last && !afterStop && SMALL.has(bare)) return t.toLocaleLowerCase();
      return t.replace(/[\p{L}\p{N}][^\s-]*/gu, (w) => cap(w));
    })
    .join('');
}

function sentenceCase(text: string): string {
  return text.toLocaleLowerCase().replace(/(^\s*|[.!?…]\s+|\n\s*)(\p{L})/gu, (_, pre: string, ch: string) => pre + ch.toLocaleUpperCase());
}

export function convertCase(text: string, to: CaseId): string {
  switch (to) {
    case 'upper':
      return text.toLocaleUpperCase();
    case 'lower':
      return text.toLocaleLowerCase();
    case 'title':
      return titleCase(text);
    case 'sentence':
      return sentenceCase(text);
    case 'invert':
      return [...text].map((c) => (c === c.toLocaleUpperCase() ? c.toLocaleLowerCase() : c.toLocaleUpperCase())).join('');
    default:
      return text
        .split(/\r?\n/)
        .map((line) => {
          const words = splitWords(line).map((w) => w.toLocaleLowerCase());
          if (words.length === 0) return '';
          switch (to) {
            case 'camel':
              return words.map((w, i) => (i === 0 ? w : cap(w))).join('');
            case 'pascal':
              return words.map(cap).join('');
            case 'snake':
              return words.join('_');
            case 'kebab':
              return words.join('-');
            case 'constant':
              return words.join('_').toLocaleUpperCase();
            case 'dot':
              return words.join('.');
          }
        })
        .join('\n');
  }
}
