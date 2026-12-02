/**
 * Tool registry: every `src/tools/<slug>/meta.ts` is collected at build time.
 * Pages, the search index, sitemap, llms.txt and the home grid are all generated from this list.
 */
import { categories } from './categories';
import type { CategoryMeta, SearchItem, ToolDefinition } from './types';
import { withBase } from './paths';

const modules = import.meta.glob<{ default: ToolDefinition }>('../tools/*/meta.ts', { eager: true });

export const tools: readonly ToolDefinition[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

export function getTool(slug: string): ToolDefinition {
  const t = tools.find((x) => x.slug === slug);
  if (!t) throw new Error(`Unknown tool "${slug}"`);
  return t;
}

export function toolsIn(category: string): readonly ToolDefinition[] {
  return tools.filter((t) => t.category === category);
}

export function relatedTools(tool: ToolDefinition): readonly ToolDefinition[] {
  return tool.related.map(getTool).slice(0, 4);
}

export const activeCategories: readonly CategoryMeta[] = categories.filter((c) => toolsIn(c.slug).length > 0);

export function categoryTitle(slug: string): string {
  return categories.find((c) => c.slug === slug)?.title ?? slug;
}

/** Items for the search dialog: tools first, then category pages. Hrefs include the base path. */
export function searchItems(): readonly SearchItem[] {
  return [
    ...tools.map((t) => ({
      title: t.title,
      href: withBase(`/${t.slug}`),
      description: t.description,
      category: categoryTitle(t.category),
      keywords: t.keywords,
    })),
    ...activeCategories.map((c) => ({
      title: c.title,
      href: withBase(`/${c.slug}`),
      description: c.description,
      category: 'Category',
      keywords: [c.slug],
    })),
  ];
}

/** Tools whose `accepts` list matches a file (for the home page's universal drop zone). */
export const quickActions: readonly ToolDefinition[] = tools.filter((t) => t.quickLabel).slice(0, 12);
