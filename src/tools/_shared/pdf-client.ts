/** Page-side helpers for the PDF worker. */
import { runWorker, type RunOptions, type WorkerJob } from '../../lib/worker-bridge';
import type { PdfJobInput, PdfJobResult } from './pdf.worker';

export function pdfJob(input: PdfJobInput, opts: RunOptions = {}): WorkerJob<PdfJobResult> {
  return runWorker<PdfJobInput, PdfJobResult>(() => new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' }), input, opts);
}

/** Page count for the file list ("12 pages"); never throws. */
export async function inspectPdf(file: File): Promise<{ pages: number } | { error: string }> {
  try {
    const r = await pdfJob({ mode: 'inspect', file }).promise;
    return r.mode === 'inspect' ? { pages: r.pages } : { error: 'Unexpected result' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
