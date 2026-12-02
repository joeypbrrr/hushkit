import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'merge-pdf',
  title: "Merge PDF Files",
  category: 'pdf',
  order: 1,
  icon: 'combine',
  quickLabel: "Merge PDFs",
  description: "Combine several PDF files into one, in the order you choose. Reorder with buttons or drag. Runs privately in your browser.",
  keywords: ["merge", "combine", "join", "pdf", "append", "concatenate"],
  accepts: ['application/pdf', '.pdf'],
  destructive: true,
  worker: true,
  related: ["split-pdf", "compress-image", "convert-image"],
  faqs: [
    { question: "Is there a limit on file size or count?", answer: "There is no fixed limit. Everything happens in your browser’s memory, so very large sets may be slow on older phones." },
    { question: "Can I merge password-protected PDFs?", answer: "Not yet. Encrypted PDFs are detected and you are told which file is protected. Remove the password in your PDF reader first." },
    { question: "Will links and bookmarks survive?", answer: "Pages, text, images and fonts are copied exactly. Document-level extras such as the bookmark outline and form fields may not carry over." },
  ],
};

export default meta;
