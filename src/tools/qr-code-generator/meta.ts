import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'qr-code-generator',
  title: "QR Code Generator",
  category: 'developer',
  order: 7,
  icon: 'qr-code',
  quickLabel: "Make a QR code",
  description: "Turn links or text into a QR code and download it as SVG or PNG. Choose error correction and size. Made in your browser.",
  keywords: ["qr", "qr code", "barcode", "link", "svg", "png", "wifi", "generate"],
  accepts: [],
  destructive: false,
  worker: false,
  related: ["uuid-generator", "url-encode", "color-converter"],
  faqs: [
    { question: "Do these QR codes expire?", answer: "No. The code contains your text directly, with no redirect service in between, so it works for as long as the link does." },
    { question: "Which error correction level should I choose?", answer: "Medium suits most uses. Choose High if the code may get scuffed or partly covered, at the cost of a denser pattern." },
    { question: "SVG or PNG?", answer: "SVG stays sharp at any size and is best for print. PNG is easiest for chat apps and documents." },
  ],
};

export default meta;
