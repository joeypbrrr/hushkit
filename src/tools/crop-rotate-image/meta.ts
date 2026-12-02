import type { ToolDefinition } from '../../lib/types';

const meta: ToolDefinition = {
  slug: 'crop-rotate-image',
  title: "Crop and Rotate Image",
  category: 'images',
  order: 4,
  icon: 'crop',
  quickLabel: "Crop or rotate",
  description: "Crop to an exact size or aspect ratio, rotate by 90 degrees and flip images, with a live preview. Runs on your device.",
  keywords: ["crop", "rotate", "flip", "mirror", "trim", "aspect ratio", "square", "turn"],
  accepts: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/avif', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif'],
  destructive: true,
  worker: true,
  related: ["resize-image", "compress-image", "convert-image"],
  faqs: [
    { question: "Can I crop with the keyboard?", answer: "Yes. Every crop value is a number field, and the aspect buttons set a centred crop for you. The preview updates as you type." },
    { question: "Does rotating reduce quality?", answer: "Rotating by 90 degree steps moves pixels without blurring them. Saving as JPEG re-compresses the image, so pick a high quality or PNG if that matters." },
    { question: "Is the camera orientation respected?", answer: "Yes. Photos are drawn upright using their orientation data before your crop and rotation are applied." },
  ],
};

export default meta;
