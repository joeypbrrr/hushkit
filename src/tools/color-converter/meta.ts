import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'color-converter',
  title: "Color Converter",
  category: 'developer',
  order: 8,
  icon: 'palette',
  description: "Convert colors between HEX, RGB, HSL and OKLCH, pick from a color wheel, and check text contrast against white and black.",
  keywords: ["color", "colour", "hex", "rgb", "hsl", "oklch", "converter", "contrast", "picker"],
  accepts: [],
  destructive: false,
  worker: false,
  related: ["qr-code-generator", "case-converter", "format-json"],
  faqs: [
    { question: "Which input formats are accepted?", answer: "HEX (#rgb, #rrggbb, with or without alpha), rgb(), hsl() and oklch() in modern or comma syntax." },
    { question: "What is OKLCH?", answer: "A colour space where lightness matches how bright colours look to people, which makes it easier to build even palettes." },
    { question: "What do the contrast numbers mean?", answer: "They are WCAG contrast ratios. Body text needs at least 4.5:1 and large text at least 3:1 to meet level AA." },
  ],
};

export default meta;
