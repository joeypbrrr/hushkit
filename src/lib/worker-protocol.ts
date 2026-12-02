/** Messages a tool worker posts back to the page. Shared by worker-bridge (page) and worker-host (worker). */
export type WorkerMessage<R> =
  | { readonly type: 'progress'; readonly value?: number; readonly text?: string }
  | { readonly type: 'result'; readonly result: R }
  | { readonly type: 'error'; readonly step: string; readonly message: string };

/** An error that names the step that failed ("Reading photo.png", "Encoding WebP"). */
export class StepError extends Error {
  constructor(
    readonly step: string,
    message: string,
  ) {
    super(message);
    this.name = 'StepError';
  }
}

export class AbortedError extends Error {
  constructor() {
    super('Cancelled');
    this.name = 'AbortedError';
  }
}

/** "Encoding photo.webp failed: out of memory." */
export function describeError(err: unknown): string {
  if (err instanceof StepError) return `${err.step} failed: ${err.message}`;
  if (err instanceof Error) return err.message;
  return String(err);
}
