import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'resize-image',
  title: "Resize Images",
  category: 'images',
  order: 2,
  icon: 'scaling',
  quickLabel: "Resize images",
  description: "Resize photos by pixels or percentage, keep the aspect ratio and batch process many images at once, all on your device.",
  keywords: ["resize", "scale", "dimensions", "width", "height", "shrink", "enlarge", "pixels"],
  accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/avif', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif'],
  destructive: true,
  worker: true,
  related: ["compress-image", "crop-rotate-image", "convert-image"],
  faqs: [
    { question: "Will resizing make my image blurry?", answer: "Making an image smaller keeps it sharp. Making it larger cannot add detail that was never captured, so enlarged images look softer." },
    { question: "Does “fit inside” stretch my image?", answer: "No. Fit inside scales the image down until it fits the box you set, keeping its proportions. It never enlarges small images." },
    { question: "Can I resize many images at once?", answer: "Yes. Add as many images as you like; each one is resized with the same settings and you can download them one by one or as a single ZIP." },
  ],
};

export default meta;
