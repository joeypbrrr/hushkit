/** Text statistics. Pure; unit-tested. */

export interface TextStats {
  readonly words: number;
  readonly characters: number;
  readonly charactersNoSpaces: number;
  readonly sentences: number;
  readonly paragraphs: number;
  readonly lines: number;
  /** Minutes at 238 wpm / 150 wpm. */
  readonly readingMinutes: number;
  readonly speakingMinutes: number;
}

const graphemes = (text: string): number => {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    let n = 0;
    for (const _ of new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text)) n += 1;
    return n;
  }
  return [...text].length;
};

export function countWords(text: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    let n = 0;
    for (const s of new Intl.Segmenter('en', { granularity: 'word' }).segment(text)) if (s.isWordLike) n += 1;
    return n;
  }
  return text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
}

export function countSentences(text: string): number {
  const t = text.trim();
  if (t === '') return 0;
  const parts = t.split(/(?<=[.!?…]["'”’)\]]*)\s+(?=\S)/u).filter((s) => /[\p{L}\p{N}]/u.test(s));
  return Math.max(1, parts.length);
}

export function textStats(text: string): TextStats {
  const words = countWords(text);
  return {
    words,
    characters: graphemes(text),
    charactersNoSpaces: graphemes(text.replace(/\s+/g, '')),
    sentences: countSentences(text),
    paragraphs: text.trim() === '' ? 0 : text.trim().split(/\n\s*\n/).filter((p) => p.trim() !== '').length,
    lines: text === '' ? 0 : text.split(/\r\n|\r|\n/).length,
    readingMinutes: words / 238,
    speakingMinutes: words / 150,
  };
}

/** 0.4 -> "under a minute", 2.6 -> "3 min". */
export function formatMinutes(min: number): string {
  if (min === 0) return '0 min';
  if (min < 1) return 'under a minute';
  return `${Math.round(min)} min`;
}

/** Most frequent words (3+ letters), excluding a short list of very common English words. */
const STOP = new Set('the and for are but not you all any can had her was one our out has his how its may new now old see two way who did get let put say she too use that this with from they will have what your which their there were been than them then into some when more also just only'.split(' '));
export function topWords(text: string, limit = 8): { word: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const m of text.toLowerCase().matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)) {
    const w = m[0].replace(/['’]s$/, '');
    if (w.length < 3 || STOP.has(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, c]) => c > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}
