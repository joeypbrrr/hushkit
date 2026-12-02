import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'csv-json',
  title: "CSV to JSON Converter",
  category: 'developer',
  order: 2,
  icon: 'sheet',
  quickLabel: "CSV to JSON",
  description: "Convert CSV to JSON and JSON to CSV. Handles quoted fields, custom delimiters and header rows. Runs in your browser.",
  keywords: ["csv", "json", "convert", "spreadsheet", "excel", "tsv", "table", "export"],
  accepts: ['text/csv', '.csv', '.tsv', 'application/json', '.json', 'text/plain', '.txt'],
  destructive: false,
  worker: true,
  related: ["format-json", "base64", "word-counter"],
  faqs: [
    { question: "Does it handle commas inside values?", answer: "Yes. Values in double quotes may contain commas, quotes (written as two quotes) and line breaks, as in standard CSV." },
    { question: "What JSON shape is accepted for CSV export?", answer: "An array of objects (keys become columns) or an array of arrays. Nested objects are written as JSON text in their cell." },
    { question: "Can I use semicolons or tabs?", answer: "Yes. Pick the delimiter, or leave it on automatic and the most likely one is detected from the first line." },
  ],
};

export default meta;
