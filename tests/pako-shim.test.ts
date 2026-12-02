import { describe, expect, it } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import pako from '../shims/pako/index.mjs';

describe('pako shim (fflate-backed)', () => {
  it('round-trips zlib data', () => {
    const data = new TextEncoder().encode('hello hello hello hello');
    const packed = pako.deflate(data);
    expect(packed[0]).toBe(0x78); // zlib header
    expect([...pako.inflate(packed)]).toEqual([...data]);
  });
  it('lets pdf-lib write and re-read compressed PDFs', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    doc.addPage([300, 300]).drawText('Hushkit', { font, x: 20, y: 20 });
    const bytes = await doc.save({ useObjectStreams: true });
    const again = await PDFDocument.load(bytes);
    expect(again.getPageCount()).toBe(1);
  });
});
