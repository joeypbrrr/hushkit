import type { CategoryMeta } from './types';

/** Category slugs double as URLs (/images, /pdf, /text, /developer). */
export const categories: readonly CategoryMeta[] = [
  {
    slug: 'images',
    title: 'Image tools',
    description: 'Compress, resize, convert, crop and rotate photos and graphics without uploading them.',
    icon: 'image',
  },
  {
    slug: 'pdf',
    title: 'PDF tools',
    description: 'Merge and split PDF files on your own device. Nothing is sent to a server.',
    icon: 'file-text',
  },
  {
    slug: 'text',
    title: 'Text tools',
    description: 'Count words, change letter case and preview Markdown, right in your browser.',
    icon: 'type',
  },
  {
    slug: 'developer',
    title: 'Developer tools',
    description: 'Format JSON, convert CSV, encode Base64 and URLs, hash, make UUIDs, QR codes and colours.',
    icon: 'braces',
  },
];

export function getCategory(slug: string): CategoryMeta {
  const c = categories.find((x) => x.slug === slug);
  if (!c) throw new Error(`Unknown category "${slug}"`);
  return c;
}
