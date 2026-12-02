/// <reference lib="webworker" />
/**
 * Image pipeline worker shared by compress / resize / convert / crop-rotate.
 * decode (createImageBitmap) -> crop -> rotate/flip -> resize -> encode (OffscreenCanvas.convertToBlob).
 */
import { serve } from '../../lib/worker-host';
import { suffixFilename } from '../../lib/download';
import { EXTENSION, FORMAT_LABEL, clampCrop, resolveFormat, rotatedSize, targetSize, type CropRect, type FormatChoice, type ResizeSpec } from './image-logic';

export interface ImageJobInput {
  readonly files: readonly File[];
  readonly format: FormatChoice;
  /** 1-100; ignored by PNG. */
  readonly quality: number;
  readonly resize: ResizeSpec;
  readonly rotate?: number;
  readonly flipH?: boolean;
  readonly flipV?: boolean;
  readonly crop?: CropRect;
  /** Filename suffix: "compressed", "resized", ... */
  readonly suffix: string;
  /** Return the original bytes when re-encoding made the file bigger and nothing else changed. */
  readonly keepIfLarger?: boolean;
}

export interface ImageJobResult {
  readonly name: string;
  readonly sourceName: string;
  readonly blob: Blob;
  readonly before: number;
  readonly after: number;
  readonly width: number;
  readonly height: number;
  readonly kept: boolean;
}

serve<ImageJobInput, ImageJobResult[]>(async (input, ctx) => {
  const results: ImageJobResult[] = [];
  const total = input.files.length;
  for (let i = 0; i < total; i += 1) {
    const file = input.files[i];
    if (!file) continue;
    const base = (i / total) * 100;
    const share = 100 / total;
    ctx.progress(base, `Processing ${file.name} (${i + 1} of ${total})`);

    ctx.step(`Decoding ${file.name}`);
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      throw new Error('This file could not be read as an image. It may be damaged or in a format this browser cannot open.');
    }
    ctx.progress(base + share * 0.3);

    ctx.step(`Editing ${file.name}`);
    const crop = input.crop ? clampCrop(input.crop, bitmap) : { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
    const rotate = (((input.rotate ?? 0) % 360) + 360) % 360;
    const rotated = rotatedSize(crop, rotate);
    const out = targetSize(rotated, input.resize);
    const type = resolveFormat(input.format, file.type);

    const canvas = new OffscreenCanvas(out.width, out.height);
    const g = canvas.getContext('2d');
    if (!g) throw new Error('This browser cannot draw images off the main thread.');
    if (type === 'image/jpeg') {
      g.fillStyle = '#ffffff'; // JPEG has no transparency: flatten onto white, not black.
      g.fillRect(0, 0, out.width, out.height);
    }
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.translate(out.width / 2, out.height / 2);
    g.rotate((rotate * Math.PI) / 180);
    g.scale(input.flipH ? -1 : 1, input.flipV ? -1 : 1);
    // Draw size in the rotated frame: swap axes for 90/270.
    const quarter = rotate % 180 !== 0;
    const dw = quarter ? out.height : out.width;
    const dh = quarter ? out.width : out.height;
    g.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, -dw / 2, -dh / 2, dw, dh);
    bitmap.close();
    ctx.progress(base + share * 0.6);

    ctx.step(`Encoding ${file.name} as ${FORMAT_LABEL[type]}`);
    const quality = Math.min(1, Math.max(0.01, input.quality / 100));
    const blob = await canvas.convertToBlob(type === 'image/png' ? { type } : { type, quality });
    if (blob.type !== type) {
      throw new Error(`This browser cannot save ${FORMAT_LABEL[type]} images. Choose another output format.`);
    }

    const unchangedShape =
      input.resize.mode === 'none' && !input.crop && rotate === 0 && !input.flipH && !input.flipV && type === file.type;
    const keep = Boolean(input.keepIfLarger) && unchangedShape && blob.size >= file.size;
    results.push({
      name: suffixFilename(file.name, input.suffix, EXTENSION[type]),
      sourceName: file.name,
      blob: keep ? file.slice(0, file.size, file.type) : blob,
      before: file.size,
      after: keep ? file.size : blob.size,
      width: out.width,
      height: out.height,
      kept: keep,
    });
    ctx.progress(base + share);
  }
  return { result: results };
});
