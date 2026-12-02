import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'convert-image',
  title: "Convert Images",
  category: 'images',
  order: 3,
  icon: 'refresh-cw',
  quickLabel: "Convert to WebP",
  description: "Convert images between JPEG, PNG and WebP in your browser. GIF, BMP and AVIF inputs work too. Nothing is uploaded.",
  keywords: ["convert", "format", "jpg to png", "png to jpg", "webp", "heic", "avif", "gif", "bmp"],
  accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/avif', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif'],
  destructive: true,
  worker: true,
  related: ["compress-image", "resize-image", "crop-rotate-image"],
  faqs: [
    { question: "What happens to transparency when I convert to JPEG?", answer: "JPEG cannot store transparency, so transparent areas are filled with white. Choose PNG or WebP to keep them." },
    { question: "Which format should I use?", answer: "WebP is usually smallest for the web. JPEG works everywhere for photos. PNG is best for screenshots, logos and anything that needs exact pixels." },
    { question: "Are animated GIFs supported?", answer: "Only the first frame is converted. Animation is not kept, because browsers can only draw one frame of an image onto a canvas." },
  ],
};

export default meta;
