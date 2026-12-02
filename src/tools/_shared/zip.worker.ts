/// <reference lib="webworker" />
/** Bundles result files into one ZIP (fflate, MIT). Stored without recompression for already-compressed media. */
import { zipSync, type Zippable } from 'fflate';
import { serve } from '../../lib/worker-host';
import { uniqueNames } from './image-logic';

export interface ZipJobInput {
  readonly entries: readonly { readonly name: string; readonly blob: Blob }[];
  /** 0 = store (images, PDFs), 6 = deflate (text). */
  readonly level: 0 | 6;
}

serve<ZipJobInput, Blob>(async (input, ctx) => {
  const names = uniqueNames(input.entries.map((e) => e.name));
  const files: Zippable = {};
  for (let i = 0; i < input.entries.length; i += 1) {
    const entry = input.entries[i];
    const name = names[i];
    if (!entry || !name) continue;
    ctx.step(`Adding ${name} to the ZIP`);
    files[name] = [new Uint8Array(await entry.blob.arrayBuffer()), { level: input.level }];
    ctx.progress(((i + 1) / input.entries.length) * 90);
  }
  ctx.step('Writing the ZIP file');
  const bytes = zipSync(files);
  return { result: new Blob([bytes], { type: 'application/zip' }) };
});
