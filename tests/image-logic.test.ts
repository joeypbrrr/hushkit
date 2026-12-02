import { describe, expect, it } from 'vitest';
import { aspectCrop, clampCrop, keepAspect, resolveFormat, rotatedSize, targetSize, uniqueNames } from '../src/tools/_shared/image-logic';

describe('image logic', () => {
  it('resolves output formats', () => {
    expect(resolveFormat('keep', 'image/png')).toBe('image/png');
    expect(resolveFormat('keep', 'image/gif')).toBe('image/png');
    expect(resolveFormat('webp', 'image/jpeg')).toBe('image/webp');
  });
  it('computes target sizes', () => {
    const src = { width: 4000, height: 3000 };
    expect(targetSize(src, { mode: 'none' })).toEqual(src);
    expect(targetSize(src, { mode: 'fit', maxWidth: 1000, maxHeight: 1000 })).toEqual({ width: 1000, height: 750 });
    expect(targetSize({ width: 200, height: 100 }, { mode: 'fit', maxWidth: 1000, maxHeight: 1000 })).toEqual({ width: 200, height: 100 });
    expect(targetSize(src, { mode: 'scale', percent: 25 })).toEqual({ width: 1000, height: 750 });
    expect(targetSize(src, { mode: 'exact', width: 0, height: 10 })).toEqual({ width: 1, height: 10 });
    expect(keepAspect(4000, 3000, 800)).toBe(600);
  });
  it('clamps and centres crops', () => {
    expect(clampCrop({ x: -5, y: 10, width: 9999, height: 50 }, { width: 100, height: 100 })).toEqual({ x: 0, y: 10, width: 100, height: 50 });
    expect(aspectCrop({ width: 1600, height: 1000 }, 1, 1)).toEqual({ x: 300, y: 0, width: 1000, height: 1000 });
    expect(aspectCrop({ width: 1000, height: 1000 }, 16, 9)).toEqual({ x: 0, y: 218, width: 1000, height: 563 });
  });
  it('swaps sizes for quarter turns', () => {
    expect(rotatedSize({ width: 3, height: 2 }, 90)).toEqual({ width: 2, height: 3 });
    expect(rotatedSize({ width: 3, height: 2 }, 180)).toEqual({ width: 3, height: 2 });
    expect(rotatedSize({ width: 3, height: 2 }, -90)).toEqual({ width: 2, height: 3 });
  });
  it('makes names unique', () => {
    expect(uniqueNames(['a.png', 'b.png', 'A.png', 'a.png'])).toEqual(['a.png', 'b.png', 'A (2).png', 'a (3).png']);
  });
});
