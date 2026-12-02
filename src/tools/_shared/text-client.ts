import { runWorker, type RunOptions, type WorkerJob } from '../../lib/worker-bridge';
import type { TextJobInput, TextJobResult } from './text.worker';

export function textJob(input: TextJobInput, opts: RunOptions = {}): WorkerJob<TextJobResult> {
  return runWorker<TextJobInput, TextJobResult>(() => new Worker(new URL('./text.worker.ts', import.meta.url), { type: 'module' }), input, opts);
}
