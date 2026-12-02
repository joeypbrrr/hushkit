import type { SearchItem } from './types';
import { searchItems } from './registry';

/** Items for the site-wide search dialog, generated from the tool registry. */
export function getSearchItems(): readonly SearchItem[] {
  return searchItems();
}
