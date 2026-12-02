/**
 * Page side of a tool worker job. One fresh Worker per job; `abort()` calls worker.terminate(),
 * so cancelled work really stops (no zombie loops burning CPU in the background).
 */
import { AbortedError, StepError, type WorkerMessage } from './worker-protocol';

export interface JobProgress {
  readonly value?: number;
  readonly text?: string;
}

export interface WorkerJob<R> {
  readonly promise: Promise<R>;
  /** Terminates the worker immediately and rejects the promise with AbortedError. */
  abort(): void;
}

export interface RunOptions {
  readonly onProgress?: (p: JobProgress) => void;
  readonly transfer?: readonly Transferable[];
  /** Name used if the worker dies without reporting a step (e.g. it failed to load). */
  readonly step?: string;
}

export function runWorker<I, R>(create: () => Worker, input: I, opts: RunOptions = {}): WorkerJob<R> {
  let worker: Worker | null = null;
  let settle: ((fn: () => void) => void) | null = null;
  let rejectFn: (e: unknown) => void = () => undefined;

  const promise = new Promise<R>((resolve, reject) => {
    rejectFn = reject;
    let done = false;
    settle = (fn) => {
      if (done) return;
      done = true;
      worker?.terminate();
      worker = null;
      fn();
    };
    try {
      worker = create();
    } catch (e) {
      settle(() => reject(new StepError(opts.step ?? 'Starting the worker', e instanceof Error ? e.message : String(e))));
      return;
    }
    worker.onmessage = (event: MessageEvent<WorkerMessage<R>>) => {
      const msg = event.data;
      if (msg.type === 'progress') opts.onProgress?.({ ...(msg.value !== undefined && { value: msg.value }), ...(msg.text !== undefined && { text: msg.text }) });
      else if (msg.type === 'result') settle?.(() => resolve(msg.result));
      else settle?.(() => reject(new StepError(msg.step, msg.message)));
    };
    worker.onerror = (event: ErrorEvent) => {
      event.preventDefault();
      settle?.(() => reject(new StepError(opts.step ?? 'Running the worker', event.message || 'The worker crashed.')));
    };
    worker.onmessageerror = () => {
      settle?.(() => reject(new StepError(opts.step ?? 'Receiving the result', 'The result could not be read.')));
    };
    worker.postMessage(input, [...(opts.transfer ?? [])]);
  });

  return {
    promise,
    abort() {
      settle?.(() => rejectFn(new AbortedError()));
    },
  };
}
