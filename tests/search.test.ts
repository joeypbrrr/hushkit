import { describe, expect, it } from 'vitest';
import { filterItems } from '../src/lib/search';
import type { SearchItem } from '../src/lib/types';

const items: SearchItem[] = [
  { title: 'Compress images', href: '/a', description: 'Shrink PNG, JPEG and WebP', category: 'Images', keywords: ['reduce', 'optimize'] },
  { title: 'Merge PDFs', href: '/b', description: 'Combine documents', category: 'Documents' },
  { title: 'Format JSON', href: '/c', description: 'Prettify or minify', category: 'Developer' },
];

describe('filterItems', () => {
  it('returns everything for an empty query', () => {
    expect(filterItems(items, '  ')).toHaveLength(3);
  });
  it('matches title, description, category and keywords', () => {
    expect(filterItems(items, 'pdf').map((i) => i.href)).toEqual(['/b']);
    expect(filterItems(items, 'optimize').map((i) => i.href)).toEqual(['/a']);
    expect(filterItems(items, 'developer').map((i) => i.href)).toEqual(['/c']);
  });
  it('requires every token and ranks title prefixes first', () => {
    expect(filterItems(items, 'merge json')).toEqual([]);
    expect(filterItems(items, 'm').map((i) => i.href)[0]).toBe('/b');
  });
});
