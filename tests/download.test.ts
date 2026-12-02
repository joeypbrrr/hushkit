import { describe, expect, it } from 'vitest';
import { sanitizeFilename, suffixFilename } from '../src/lib/download';

describe('sanitizeFilename', () => {
  it('strips paths and traversal', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('C:\\Users\\me\\scan.pdf')).toBe('scan.pdf');
  });
  it('removes reserved and control characters', () => {
    expect(sanitizeFilename('a<b>:c"d|e?f*.txt')).toBe('abcdef.txt');
    expect(sanitizeFilename('bad\u0000name.txt')).toBe('badname.txt');
  });
  it('falls back for empty or dot-only names', () => {
    expect(sanitizeFilename('')).toBe('file');
    expect(sanitizeFilename('...')).toBe('file');
    expect(sanitizeFilename('///')).toBe('file');
  });
  it('caps length but keeps the extension', () => {
    const out = sanitizeFilename('x'.repeat(300) + '.png');
    expect(out.length).toBeLessThanOrEqual(120);
    expect(out.endsWith('.png')).toBe(true);
  });
});

describe('suffixFilename', () => {
  it('never returns the original name', () => {
    expect(suffixFilename('photo.JPG', 'compressed')).toBe('photo-compressed.JPG');
    expect(suffixFilename('holiday.photo.png', 'small')).toBe('holiday.photo-small.png');
  });
  it('can swap extension and handles no extension', () => {
    expect(suffixFilename('doc.json', 'min', 'json')).toBe('doc-min.json');
    expect(suffixFilename('README', 'copy')).toBe('README-copy');
    expect(suffixFilename('a.pdf', 'merged', '.zip')).toBe('a-merged.zip');
  });
});
