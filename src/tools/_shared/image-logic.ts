/** Pure image maths and naming shared by the image tools (unit-tested). */

export type OutFormat = 'image/jpeg' | 'image/png' | 'image/webp';
export type FormatChoice = 'keep' | 'jpeg' | 'png' | 'webp';

export const IMAGE_ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/avif', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif'] as const;

export const EXTENSION: Record<OutFormat, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const FORMAT_LABEL: Record<OutFormat, string> = { 'image/jpeg': 'JPEG', 'image/png': 'PNG', 'image/webp': 'WebP' };

/** Picks the encoder for a file. "keep" keeps JPEG/PNG/WebP and turns anything else (GIF, BMP, AVIF) into PNG. */
export function resolveFormat(choice: FormatChoice, inputType: string): OutFormat {
  if (choice === 'jpeg') return 'image/jpeg';
  if (choice === 'png') return 'image/png';
  if (choice === 'webp') return 'image/webp';
  if (inputType === 'image/jpeg' || inputType === 'image/png' || inputType === 'image/webp') return inputType;
  return 'image/png';
}

export type ResizeSpec =
  | { readonly mode: 'none' }
  | { readonly mode: 'fit'; readonly maxWidth: number; readonly maxHeight: number }
  | { readonly mode: 'scale'; readonly percent: number }
  | { readonly mode: 'exact'; readonly width: number; readonly height: number };

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Target size for a resize spec. Never upscales in "fit" mode; always at least 1×1. */
export function targetSize(src: Size, spec: ResizeSpec): Size {
  const clamp = (n: number) => Math.max(1, Math.round(n));
  switch (spec.mode) {
    case 'none':
      return { width: src.width, height: src.height };
    case 'scale': {
      const f = Math.max(0.01, spec.percent / 100);
      return { width: clamp(src.width * f), height: clamp(src.height * f) };
    }
    case 'exact':
      return { width: clamp(spec.width), height: clamp(spec.height) };
    case 'fit': {
      const mw = spec.maxWidth > 0 ? spec.maxWidth : Infinity;
      const mh = spec.maxHeight > 0 ? spec.maxHeight : Infinity;
      const f = Math.min(1, mw / src.width, mh / src.height);
      return { width: clamp(src.width * f), height: clamp(src.height * f) };
    }
  }
}

/** Height that keeps the aspect ratio for a given width (and vice versa via swapped args). */
export function keepAspect(srcA: number, srcB: number, newA: number): number {
  if (srcA <= 0) return 0;
  return Math.max(1, Math.round((newA * srcB) / srcA));
}

export interface CropRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Clamp a crop rectangle into the image bounds (integers, at least 1×1). */
export function clampCrop(rect: CropRect, bounds: Size): CropRect {
  const x = Math.min(Math.max(0, Math.round(rect.x)), bounds.width - 1);
  const y = Math.min(Math.max(0, Math.round(rect.y)), bounds.height - 1);
  const width = Math.min(Math.max(1, Math.round(rect.width)), bounds.width - x);
  const height = Math.min(Math.max(1, Math.round(rect.height)), bounds.height - y);
  return { x, y, width, height };
}

/** Largest centred crop with the given aspect ratio (w:h). */
export function aspectCrop(bounds: Size, ratioW: number, ratioH: number): CropRect {
  const target = ratioW / ratioH;
  let width = bounds.width;
  let height = Math.round(width / target);
  if (height > bounds.height) {
    height = bounds.height;
    width = Math.round(height * target);
  }
  return { x: Math.floor((bounds.width - width) / 2), y: Math.floor((bounds.height - height) / 2), width, height };
}

/** Size after a rotation by a multiple of 90°. */
export function rotatedSize(size: Size, degrees: number): Size {
  const quarter = (((degrees / 90) % 4) + 4) % 4;
  return quarter % 2 === 1 ? { width: size.height, height: size.width } : size;
}

/** Make every name in a batch unique: a.png, a.png -> a.png, a (2).png. */
export function uniqueNames(names: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const key = name.toLowerCase();
    const n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    if (n === 0) return name;
    const dot = name.lastIndexOf('.');
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';
    let candidate = `${stem} (${n + 1})${ext}`;
    while (seen.has(candidate.toLowerCase())) candidate = `${stem} (${n + 2})${ext}`;
    seen.set(candidate.toLowerCase(), 1);
    return candidate;
  });
}
