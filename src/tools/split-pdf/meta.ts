import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'split-pdf',
  title: "Split PDF",
  category: 'pdf',
  order: 2,
  icon: 'scissors',
  quickLabel: "Split a PDF",
  description: "Split a PDF into single pages, extract a page range, or cut it into several parts. Everything stays on your device.",
  keywords: ["split", "extract pages", "separate", "cut", "pdf", "page range"],
  accepts: ['application/pdf', '.pdf'],
  destructive: true,
  worker: true,
  related: ["merge-pdf", "compress-image"],
  faqs: [
    { question: "How do I write a page range?", answer: "Use commas and dashes: “1-3, 5, 8-” means pages 1 to 3, page 5, and page 8 to the end. Spaces are ignored." },
    { question: "What do I get when splitting into single pages?", answer: "One PDF per page, packed into a ZIP file so you only have to download once." },
    { question: "Is my PDF sent to a server?", answer: "No. The PDF is read and split by your browser in a background worker. It never leaves your device." },
  ],
};

export default meta;
