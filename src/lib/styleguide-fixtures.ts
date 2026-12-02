import type { CategoryMeta, FaqEntry, SearchItem, ToolMeta } from './types';

/** Sample data for /styleguide and the layout shells. Not real tools. */
export const sampleCategories: readonly CategoryMeta[] = [
  { slug: 'images', title: 'Images', description: 'Shrink, convert and resize pictures without uploading them.', icon: 'image' },
  { slug: 'documents', title: 'Documents', description: 'Merge, split and tidy PDFs and other documents.', icon: 'file-text' },
  { slug: 'developer', title: 'Developer', description: 'Format, validate and transform text and data.', icon: 'braces' },
];

export const sampleTools: readonly ToolMeta[] = [
  { slug: 'image-compress', title: 'Compress images', category: 'images', description: 'Shrink PNG, JPEG and WebP files with a live size preview.', keywords: ['reduce', 'optimize'], accepts: ['image/png', 'image/jpeg', 'image/webp'], destructive: true, worker: true, icon: 'image' },
  { slug: 'pdf-merge', title: 'Merge PDFs', category: 'documents', description: 'Combine two or more PDFs into one, in the order you choose.', keywords: ['combine', 'join'], accepts: ['application/pdf'], destructive: true, worker: true, icon: 'files' },
  { slug: 'json-format', title: 'Format JSON', category: 'developer', description: 'Pretty-print, minify and sort JSON with live error positions.', keywords: ['prettify', 'beautify'], accepts: ['.json'], destructive: false, worker: false, icon: 'braces' },
  { slug: 'text-diff', title: 'Compare text', category: 'developer', description: 'Spot the differences between two blocks of text.', keywords: ['diff'], accepts: [], destructive: false, worker: false },
];

export const sampleSearchItems: readonly SearchItem[] = sampleTools.map((t) => ({
  title: t.title,
  href: `/${t.slug}`,
  description: t.description,
  category: sampleCategories.find((c) => c.slug === t.category)?.title ?? t.category,
  keywords: t.keywords,
}));

export const sampleFaqs: readonly FaqEntry[] = [
  { question: 'Does my file get uploaded?', answer: 'No. Everything runs in your browser on your own device. There is no server that receives your files.' },
  { question: 'Does it work offline?', answer: 'Once the page has loaded, the tool does not need the network, so it keeps working if you go offline.' },
  { question: 'Is there a file size limit?', answer: 'Only what your device can handle. Very large files may be slow on phones, but nothing is capped by us.' },
];
