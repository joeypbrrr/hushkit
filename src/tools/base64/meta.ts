import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'base64',
  title: "Base64 Encode and Decode",
  category: 'developer',
  order: 3,
  icon: 'binary',
  quickLabel: "Base64",
  description: "Encode text or files to Base64 and decode Base64 back to text, with URL-safe mode and full Unicode support.",
  keywords: ["base64", "encode", "decode", "data url", "btoa", "atob", "binary"],
  accepts: [],
  destructive: false,
  worker: true,
  related: ["url-encode", "hash-generator", "format-json"],
  faqs: [
    { question: "Is Base64 encryption?", answer: "No. Base64 only re-writes bytes as text so they survive systems that expect text. Anyone can decode it." },
    { question: "What is URL-safe Base64?", answer: "It swaps + and / for - and _ and drops the = padding, so the result can sit in a URL or filename without escaping." },
    { question: "Does it work with emoji and other languages?", answer: "Yes. Text is encoded as UTF-8 first, so every character round-trips correctly." },
  ],
};

export default meta;
