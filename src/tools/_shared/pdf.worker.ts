/// <reference lib="webworker" />
/** PDF worker (pdf-lib, MIT): inspect page counts, merge, split. Runs off the main thread. */
import { PDFDocument } from 'pdf-lib';
import { zipSync, type Zippable } from 'fflate';
import { serve, type WorkerContext } from '../../lib/worker-host';
import { suffixFilename } from '../../lib/download';
import { parseRanges, rangeIndices, rangeLabel } from '../split-pdf/logic';

export type PdfJobInput =
  | { readonly mode: 'inspect'; readonly file: File }
  | { readonly mode: 'merge'; readonly files: readonly File[] }
  | { readonly mode: 'split'; readonly file: File; readonly how: 'each' | 'extract' | 'ranges'; readonly ranges: string };

export type PdfJobResult =
  | { readonly mode: 'inspect'; readonly pages: number }
  | { readonly mode: 'merge'; readonly blob: Blob; readonly pages: number }
  | { readonly mode: 'split'; readonly blob: Blob; readonly name: string; readonly files: number; readonly pages: number };

async function open(file: File, ctx: WorkerContext): Promise<PDFDocument> {
  ctx.step(`Reading ${file.name}`);
  const bytes = await file.arrayBuffer();
  ctx.step(`Opening ${file.name}`);
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/encrypt/i.test(msg)) throw new Error(`${file.name} is password-protected. Remove the password in your PDF reader, then try again.`);
    throw new Error(`${file.name} does not look like a valid PDF (${msg}).`);
  }
}

async function save(doc: PDFDocument): Promise<Blob> {
  const bytes = await doc.save({ useObjectStreams: true });
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
}

serve<PdfJobInput, PdfJobResult>(async (input, ctx) => {
  if (input.mode === 'inspect') {
    const doc = await open(input.file, ctx);
    return { result: { mode: 'inspect', pages: doc.getPageCount() } };
  }

  if (input.mode === 'merge') {
    const out = await PDFDocument.create();
    out.setProducer('Hushkit (in-browser)');
    out.setCreator('Hushkit');
    const total = input.files.length;
    for (let i = 0; i < total; i += 1) {
      const file = input.files[i];
      if (!file) continue;
      ctx.progress((i / total) * 90, `Adding ${file.name} (${i + 1} of ${total})`);
      const doc = await open(file, ctx);
      ctx.step(`Copying pages from ${file.name}`);
      const pages = await out.copyPages(doc, doc.getPageIndices());
      for (const page of pages) out.addPage(page);
    }
    ctx.step('Saving the merged PDF');
    ctx.progress(92, 'Saving the merged PDF');
    return { result: { mode: 'merge', blob: await save(out), pages: out.getPageCount() } };
  }

  const src = await open(input.file, ctx);
  const count = src.getPageCount();
  ctx.step('Reading the page ranges');
  const groups: { label: string; indices: number[] }[] =
    input.how === 'each'
      ? src.getPageIndices().map((i) => ({ label: `page-${i + 1}`, indices: [i] }))
      : input.how === 'extract'
        ? [{ label: 'extract', indices: rangeIndices(parseRanges(input.ranges, count)) }]
        : parseRanges(input.ranges, count).map((r) => ({ label: rangeLabel(r), indices: rangeIndices([r]) }));

  const parts: { name: string; blob: Blob }[] = [];
  for (let g = 0; g < groups.length; g += 1) {
    const group = groups[g];
    if (!group) continue;
    ctx.step(`Building ${group.label}`);
    ctx.progress((g / groups.length) * 85, `Building part ${g + 1} of ${groups.length}`);
    const out = await PDFDocument.create();
    const pages = await out.copyPages(src, group.indices);
    for (const page of pages) out.addPage(page);
    parts.push({ name: suffixFilename(input.file.name, group.label, 'pdf'), blob: await save(out) });
  }

  if (parts.length === 1 && parts[0]) {
    return { result: { mode: 'split', blob: parts[0].blob, name: parts[0].name, files: 1, pages: count } };
  }
  ctx.step('Packing the parts into a ZIP');
  ctx.progress(90, 'Packing the ZIP');
  const files: Zippable = {};
  for (const part of parts) files[part.name] = [new Uint8Array(await part.blob.arrayBuffer()), { level: 0 }];
  const zip = new Blob([zipSync(files)], { type: 'application/zip' });
  return { result: { mode: 'split', blob: zip, name: suffixFilename(input.file.name, 'split', 'zip'), files: parts.length, pages: count } };
});
