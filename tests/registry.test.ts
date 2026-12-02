import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { activeCategories, quickActions, relatedTools, searchItems, tools } from '../src/lib/registry';
import { categories } from '../src/lib/categories';
import { ICON_NAMES } from '../src/lib/icons';

describe('tool registry', () => {
  it('has the three core tools and at least 15 tools', () => {
    const slugs = tools.map((t) => t.slug);
    expect(slugs).toEqual(expect.arrayContaining(['compress-image', 'merge-pdf', 'format-json']));
    expect(tools.length).toBeGreaterThanOrEqual(15);
  });

  it('every tool is complete and SEO-safe', () => {
    const seen = new Set<string>();
    for (const t of tools) {
      expect(seen.has(t.slug), `duplicate slug ${t.slug}`).toBe(false);
      seen.add(t.slug);
      expect(t.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(`${t.title} | Hushkit`.length, t.slug).toBeLessThanOrEqual(60);
      expect(t.description.length, t.slug).toBeLessThanOrEqual(155);
      expect(t.faqs).toHaveLength(3);
      expect(t.related.length).toBeLessThanOrEqual(4);
      expect(categories.some((c) => c.slug === t.category), t.slug).toBe(true);
      expect(ICON_NAMES).toContain(t.icon);
      expect(existsSync(`src/pages/${t.slug}.astro`), `page for ${t.slug}`).toBe(true);
      expect(() => relatedTools(t)).not.toThrow();
      expect(t.related).not.toContain(t.slug);
    }
  });

  it('tool slugs never collide with category or static routes', () => {
    const reserved = new Set([...categories.map((c) => c.slug), 'about', 'privacy', 'terms', 'licenses', 'styleguide', '404', 'index']);
    for (const t of tools) expect(reserved.has(t.slug), t.slug).toBe(false);
  });

  it('builds search items and quick actions', () => {
    const items = searchItems();
    expect(items.length).toBe(tools.length + activeCategories.length);
    expect(items.every((i) => i.href.startsWith('/'))).toBe(true);
    expect(quickActions.length).toBeLessThanOrEqual(12);
    expect(quickActions.length).toBeGreaterThanOrEqual(8);
  });
});
