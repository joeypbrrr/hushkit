import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'uuid-generator',
  title: "UUID Generator",
  category: 'developer',
  order: 6,
  icon: 'hash',
  quickLabel: "Generate UUIDs",
  description: "Generate random v4 or time-ordered v7 UUIDs in bulk with your browser’s secure random source. Copy or download.",
  keywords: ["uuid", "guid", "v4", "v7", "unique id", "random", "identifier"],
  accepts: [],
  destructive: false,
  worker: false,
  related: ["hash-generator", "base64", "qr-code-generator"],
  faqs: [
    { question: "What is the difference between v4 and v7?", answer: "v4 is fully random. v7 starts with a timestamp, so IDs sort by creation time, which suits database keys." },
    { question: "Are these UUIDs safe to use?", answer: "They use crypto.getRandomValues, the same secure random source browsers use for encryption." },
    { question: "Can two UUIDs ever collide?", answer: "In practice no. A v4 UUID has 122 random bits; you would need billions per second for many years to expect a duplicate." },
  ],
};

export default meta;
