/**
 * Worker side: wraps a handler so progress, results and errors use the shared protocol, and every
 * error carries the name of the step that was running when it failed.
 */
import type { WorkerMessage } from './worker-protocol';

export interface WorkerContext {
  /** Name the current step; reported if anything throws before the next call. */
  step(name: string): void;
  progress(value: number | undefined, text?: string): void;
}

export interface HandlerResult<R> {
  readonly result: R;
  readonly transfer?: readonly Transferable[];
}

declare const self: DedicatedWorkerGlobalScope;

export function serve<I, R>(handler: (input: I, ctx: WorkerContext) => Promise<HandlerResult<R>>): void {
  self.onmessage = async (event: MessageEvent<I>) => {
    let current = 'Starting';
    const post = (msg: WorkerMessage<R>, transfer: readonly Transferable[] = []) => self.postMessage(msg, [...transfer]);
    const ctx: WorkerContext = {
      step(name) {
        current = name;
      },
      progress(value, text) {
        post({ type: 'progress', ...(value !== undefined && { value }), ...(text !== undefined && { text }) });
      },
    };
    try {
      const { result, transfer } = await handler(event.data, ctx);
      post({ type: 'result', result }, transfer);
    } catch (e) {
      post({ type: 'error', step: current, message: friendlyMessage(e) });
    }
  };
}

function friendlyMessage(e: unknown): string {
  if (e instanceof Error) {
    if (e.name === 'RangeError' && /memory|allocation|Array buffer/i.test(e.message)) {
      return 'The browser ran out of memory. Try fewer or smaller files.';
    }
    return e.message || e.name;
  }
  return String(e);
}
