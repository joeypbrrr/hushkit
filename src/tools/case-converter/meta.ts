import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'case-converter',
  title: "Case Converter",
  category: 'text',
  order: 2,
  icon: 'case-sensitive',
  quickLabel: "Change case",
  description: "Change text to UPPER, lower, Title, Sentence, camelCase, snake_case, kebab-case and more. Copy the result in one click.",
  keywords: ["uppercase", "lowercase", "title case", "sentence case", "camelcase", "snake case", "kebab case", "capitalize"],
  accepts: [],
  destructive: false,
  worker: false,
  related: ["word-counter", "url-encode", "base64"],
  faqs: [
    { question: "What is the difference between Title case and Sentence case?", answer: "Title case capitalises every major word, like a headline. Sentence case capitalises only the first word of each sentence." },
    { question: "Which case should I use for code?", answer: "camelCase is common for JavaScript variables, PascalCase for classes, snake_case for Python and databases, and kebab-case for URLs and CSS." },
    { question: "Does it handle accented letters?", answer: "Yes. Conversion uses your browser’s Unicode-aware rules, so letters such as é, ß and ø change case correctly." },
  ],
};

export default meta;
