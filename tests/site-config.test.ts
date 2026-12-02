import { describe, expect, it } from 'vitest';
import { site, siteUrl } from '../src/site.config';

describe('site config', () => {
  it('has a meta-description-safe positioning line', () => {
    expect(site.positioning.length).toBeLessThanOrEqual(155);
  });
  it('builds a bare https origin', () => {
    expect(siteUrl).toBe(`https://${site.domain}`);
    expect(site.domain).not.toMatch(/^https?:|\/$/);
  });
  it('has valid hex theme colours', () => {
    expect(site.themeColor.light).toMatch(/^#[0-9a-f]{6}$/);
    expect(site.themeColor.dark).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('only uses same-origin nav links', () => {
    for (const item of [...site.nav, ...site.footerNav]) expect(item.href.startsWith('/')).toBe(true);
  });
});
