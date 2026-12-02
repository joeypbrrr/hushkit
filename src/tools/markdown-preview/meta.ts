import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'markdown-preview',
  title: "Markdown Preview",
  category: 'text',
  order: 3,
  icon: 'file-code',
  quickLabel: "Preview Markdown",
  description: "Write Markdown and see the formatted result live, safely sandboxed. Export clean HTML. Nothing leaves your browser.",
  keywords: ["markdown", "md", "preview", "render", "html", "readme", "editor"],
  accepts: ['text/markdown', '.md', '.markdown', 'text/plain', '.txt'],
  destructive: false,
  worker: false,
  related: ["word-counter", "format-json", "case-converter"],
  faqs: [
    { question: "Which Markdown features are supported?", answer: "GitHub-flavoured Markdown: headings, lists, links, tables, task lists, code blocks, block quotes and strikethrough." },
    { question: "Is it safe to paste Markdown from elsewhere?", answer: "Yes. The preview runs in a locked-down frame that cannot run scripts or load anything from the internet." },
    { question: "Why do images not show?", answer: "To keep the preview private, it never loads remote images. Image links are kept in the exported HTML." },
  ],
};

export default meta;
