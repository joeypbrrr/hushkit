import { describe, expect, it } from 'vitest';
import { parseRanges, rangeIndices, rangeLabel } from '../src/tools/split-pdf/logic';

describe('page ranges', () => {
  it('parses lists, ranges and open ends', () => {
    expect(parseRanges('1-3, 5, 8-', 10)).toEqual([{ from: 1, to: 3 }, { from: 5, to: 5 }, { from: 8, to: 10 }]);
    expect(parseRanges(' -2 ', 4)).toEqual([{ from: 1, to: 2 }]);
    expect(parseRanges('2–3', 4)).toEqual([{ from: 2, to: 3 }]);
  });
  it('rejects bad input with readable messages', () => {
    expect(() => parseRanges('', 3)).toThrow(/at least one/);
    expect(() => parseRanges('4', 3)).toThrow(/past the last page/);
    expect(() => parseRanges('3-1', 3)).toThrow(/backwards/);
    expect(() => parseRanges('a', 3)).toThrow(/not a page/);
    expect(() => parseRanges('0', 3)).toThrow(/start at 1/);
  });
  it('flattens to unique zero-based indices', () => {
    expect(rangeIndices([{ from: 3, to: 3 }, { from: 1, to: 3 }])).toEqual([2, 0, 1]);
    expect(rangeLabel({ from: 2, to: 2 })).toBe('page-2');
    expect(rangeLabel({ from: 2, to: 5 })).toBe('pages-2-5');
  });
});
