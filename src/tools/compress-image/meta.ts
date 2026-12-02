import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'compress-image',
  title: "Compress Images",
  category: 'images',
  order: 1,
  icon: 'image-down',
  quickLabel: "Compress images",
  description: "Shrink JPEG, PNG and WebP images in your browser. Batch compress, compare sizes and download a ZIP. No uploads.",
  keywords: ["compress", "reduce size", "optimise", "optimize", "jpeg", "png", "webp", "photo", "smaller"],
  accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/avif', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif'],
  destructive: true,
  worker: true,
  related: ["resize-image", "convert-image", "crop-rotate-image", "merge-pdf"],
  faqs: [
    { question: "Are my images uploaded anywhere?", answer: "No. Each image is decoded and re-encoded by your own browser in a background worker. Nothing is sent over the network, and closing the tab discards everything." },
    { question: "Why did a PNG not get smaller?", answer: "PNG is lossless, so re-saving it rarely helps. If the new file would be bigger, Hushkit keeps your original bytes. Converting to WebP or JPEG usually saves far more." },
    { question: "What quality should I pick?", answer: "Around 75 to 85 keeps photos looking the same to most people while cutting the size a lot. Go lower for thumbnails, higher for images you will edit again." },
  ],
};

export default meta;
