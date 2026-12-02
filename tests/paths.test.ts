import { describe, expect, it } from 'vitest';
import { absoluteUrl, stripBase, withBase } from '../src/lib/paths';

describe('base paths', () => {
  it('handles a root deployment', () => {
    expect(withBase('/', '')).toBe('/');
    expect(withBase('/about', '')).toBe('/about');
    expect(withBase('/#tools', '')).toBe('/#tools');
  });
  it('handles a sub-path deployment', () => {
    expect(withBase('/', '/hushkit')).toBe('/hushkit/');
    expect(withBase('/about', '/hushkit')).toBe('/hushkit/about');
    expect(withBase('about', '/hushkit')).toBe('/hushkit/about');
    expect(withBase('/#tools', '/hushkit')).toBe('/hushkit/#tools');
    expect(absoluteUrl('/merge-pdf', 'https://joeypbrrr.github.io', '/hushkit')).toBe('https://joeypbrrr.github.io/hushkit/merge-pdf');
  });
  it('leaves external URLs and fragments alone', () => {
    expect(withBase('mailto:a@b.c', '/x')).toBe('mailto:a@b.c');
    expect(withBase('https://x.y/z', '/x')).toBe('https://x.y/z');
    expect(withBase('#main', '/x')).toBe('#main');
  });
  it('strips the base', () => {
    expect(stripBase('/hushkit/about', '/hushkit')).toBe('/about');
    expect(stripBase('/hushkit', '/hushkit')).toBe('/');
    expect(stripBase('/other', '/hushkit')).toBe('/other');
  });
});
