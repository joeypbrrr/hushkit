import type { SearchItem } from './types';

/** Case-insensitive, all-tokens-must-match filter with a simple relevance rank. Pure. */
export function filterItems(items: readonly SearchItem[], query: string): SearchItem[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [...items];

  const scored: { item: SearchItem; score: number; index: number }[] = [];
  items.forEach((item, index) => {
    const title = item.title.toLowerCase();
    const rest = [item.description, item.category, ...(item.keywords ?? [])].join(' ').toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (title.startsWith(token)) score += 4;
      else if (title.includes(token)) score += 3;
      else if (rest.includes(token)) score += 1;
      else return; // every token must match somewhere
    }
    scored.push({ item, score, index });
  });
  return scored.sort((a, b) => b.score - a.score || a.index - b.index).map((s) => s.item);
}
