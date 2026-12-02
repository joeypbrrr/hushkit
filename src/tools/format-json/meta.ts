import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'format-json',
  title: "JSON Formatter and Validator",
  category: 'developer',
  order: 1,
  icon: 'braces',
  quickLabel: "Format JSON",
  description: "Pretty-print, minify and validate JSON with clear error positions. Handles big files in a background worker.",
  keywords: ["json", "format", "pretty print", "beautify", "minify", "validate", "lint", "parser"],
  accepts: ['application/json', '.json', 'text/plain', '.txt'],
  destructive: false,
  worker: true,
  related: ["csv-json", "base64", "url-encode", "hash-generator"],
  faqs: [
    { question: "Is my JSON sent to a server?", answer: "No. Parsing and formatting run in a background worker inside your browser, so even secrets and tokens stay on your device." },
    { question: "How big can the file be?", answer: "Files of tens of megabytes work fine. Very large results are shown as a preview, and the full output is always available as a download." },
    { question: "What does “sort keys” do?", answer: "It orders the keys of every object alphabetically, which makes two JSON documents easier to compare. Array order is never changed." },
  ],
};

export default meta;
