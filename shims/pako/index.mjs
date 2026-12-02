// pako 1.x surface used by pdf-lib and @pdf-lib/upng: deflate() / inflate() on zlib-wrapped data.
import { unzlibSync, zlibSync } from 'fflate';

const toBytes = (input) =>
  input instanceof Uint8Array ? input : typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);

export function deflate(input, options) {
  const level = options && typeof options.level === 'number' && options.level >= 0 ? Math.min(9, options.level) : 6;
  return zlibSync(toBytes(input), { level });
}

export function inflate(input) {
  return unzlibSync(toBytes(input));
}

export default { deflate, inflate };
