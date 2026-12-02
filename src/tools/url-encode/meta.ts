import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'url-encode',
  title: "URL Encode and Decode",
  category: 'developer',
  order: 4,
  icon: 'link',
  description: "Percent-encode text for URLs or decode it back. Choose component or full-URL mode and see the URL split into parts.",
  keywords: ["url", "encode", "decode", "percent encoding", "uri", "query string", "escape"],
  accepts: [],
  destructive: false,
  worker: false,
  related: ["base64", "hash-generator", "case-converter"],
  faqs: [
    { question: "When should I use component mode?", answer: "Use it for a single query value or path segment. It escapes characters such as / ? & = that have special meaning in URLs." },
    { question: "When should I use full URL mode?", answer: "Use it for a whole address. It keeps the URL structure intact and only escapes characters that are not allowed at all." },
    { question: "Why does decoding fail?", answer: "A % sign must be followed by two hexadecimal digits. Stray % signs or cut-off sequences make the text impossible to decode." },
  ],
};

export default meta;
