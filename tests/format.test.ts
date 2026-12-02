import { describe, expect, it } from 'vitest';
import { formatBytes, formatDuration, formatSavings, pluralize } from '../src/lib/format';

describe('formatBytes', () => {
  it('formats common sizes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1023)).toBe('1,023 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB');
    expect(formatBytes(123 * 1024 * 1024)).toBe('123 MB');
  });
  it('guards bad input', () => {
    expect(formatBytes(-5)).toBe('0 B');
    expect(formatBytes(Number.NaN)).toBe('0 B');
  });
});

describe('formatSavings', () => {
  it('reports smaller / larger / unchanged', () => {
    expect(formatSavings(1000, 400)).toBe('60% smaller');
    expect(formatSavings(1000, 1120)).toBe('12% larger');
    expect(formatSavings(1000, 1000)).toBe('no change');
    expect(formatSavings(0, 10)).toBe('no change');
  });
});

describe('formatDuration', () => {
  it('formats ms, seconds and minutes', () => {
    expect(formatDuration(950)).toBe('950 ms');
    expect(formatDuration(4200)).toBe('4.2 s');
    expect(formatDuration(30000)).toBe('30 s');
    expect(formatDuration(125000)).toBe('2 min 5 s');
    expect(formatDuration(120000)).toBe('2 min');
  });
});

describe('pluralize', () => {
  it('handles 1 and many', () => {
    expect(pluralize(1, 'file')).toBe('1 file');
    expect(pluralize(3, 'file')).toBe('3 files');
  });
});
