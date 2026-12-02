import { describe, expect, it } from 'vitest';
import { describeAccept, matchesAccept, splitAccepted } from '../src/lib/file-accept';

describe('matchesAccept', () => {
  it('matches by extension, MIME and wildcard (case-insensitive)', () => {
    expect(matchesAccept({ name: 'A.JSON', type: '' }, ['.json'])).toBe(true);
    expect(matchesAccept({ name: 'x', type: 'image/png' }, ['image/png'])).toBe(true);
    expect(matchesAccept({ name: 'x', type: 'image/webp' }, ['image/*'])).toBe(true);
    expect(matchesAccept({ name: 'x.txt', type: 'text/plain' }, ['image/*', '.json'])).toBe(false);
  });
  it('accepts anything when the list is empty', () => {
    expect(matchesAccept({ name: 'x', type: '' }, [])).toBe(true);
  });
});

describe('describeAccept / splitAccepted', () => {
  it('builds a readable hint', () => {
    expect(describeAccept(['image/png', 'image/jpeg', '.png'])).toBe('PNG, JPEG');
    expect(describeAccept(['image/*'])).toBe('IMAGE files');
  });
  it('splits accepted from rejected', () => {
    const files = [{ name: 'a.pdf', type: 'application/pdf' }, { name: 'b.png', type: 'image/png' }];
    const { accepted, rejected } = splitAccepted(files, ['application/pdf']);
    expect(accepted.map((f) => f.name)).toEqual(['a.pdf']);
    expect(rejected.map((f) => f.name)).toEqual(['b.png']);
  });
});
