/** QR rendering on top of uqr's encoder (MIT). SVG is built as one path; PNG is drawn by the page. */
import { encode } from 'uqr';

export type Ecc = 'L' | 'M' | 'Q' | 'H';
export const ECC_LABEL: Record<Ecc, string> = { L: 'Low (7%)', M: 'Medium (15%)', Q: 'Quartile (25%)', H: 'High (30%)' };

export interface QrMatrix {
  readonly size: number;
  readonly modules: readonly (readonly boolean[])[];
}

export function qrMatrix(text: string, ecc: Ecc): QrMatrix {
  const r = encode(text, { ecc, border: 0 });
  return { size: r.size, modules: r.data };
}

/** SVG markup: one <path> of unit squares, white background, quiet zone of `margin` modules. */
export function qrSvg(m: QrMatrix, margin: number, dark = '#000000', light = '#ffffff'): string {
  const total = m.size + margin * 2;
  let d = '';
  m.modules.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x]) {
        let run = 1;
        while (row[x + run]) run += 1;
        d += `M${x + margin} ${y + margin}h${run}v1h-${run}z`;
        x += run;
      } else x += 1;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
}

/** UTF-8 byte capacity guard (version 40 at the chosen level), so we can explain failures. */
export const MAX_BYTES: Record<Ecc, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };
