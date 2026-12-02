import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'word-counter',
  title: "Word and Character Counter",
  category: 'text',
  order: 1,
  icon: 'whole-word',
  quickLabel: "Count words",
  description: "Count words, characters, sentences and paragraphs as you type, with reading and speaking time. Private and instant.",
  keywords: ["word count", "character count", "letters", "sentences", "reading time", "essay", "count"],
  accepts: [],
  destructive: false,
  worker: false,
  related: ["case-converter", "markdown-preview", "format-json"],
  faqs: [
    { question: "How are words counted?", answer: "Words are found with your browser’s built-in language rules, so hyphenated words, numbers and many non-English scripts are counted sensibly." },
    { question: "How is reading time worked out?", answer: "Reading time assumes 238 words per minute and speaking time 150 words per minute, typical averages for adult readers and speakers." },
    { question: "Is my text saved?", answer: "No. The text only lives in this page. Nothing is stored or sent anywhere, and it is gone when you close the tab." },
  ],
};

export default meta;
