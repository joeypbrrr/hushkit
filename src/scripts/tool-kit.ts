/**
 * Small client helpers shared by every tool page: element lookup, the error region,
 * and JobControl, which ties an ActionBar + ProgressBar to a worker job (abort = terminate).
 */
import { setActionBarState, setProgress } from './ui';
import { showToast } from './toast';
import { AbortedError, StepError } from '../lib/worker-protocol';
import type { WorkerJob } from '../lib/worker-bridge';

export function q<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

export function qa<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] {
  return [...root.querySelectorAll<T>(selector)];
}

export class ErrorView {
  constructor(private readonly root: HTMLElement) {}

  /** `focus: false` for live (as-you-type) tools, so the caret stays in the text box. */
  show(step: string, message: string, focus = true): void {
    q('[data-error-step]', this.root).textContent = step;
    q('[data-error-message]', this.root).textContent = message;
    this.root.hidden = false;
    if (focus) this.root.focus({ preventScroll: false });
  }

  showError(err: unknown, fallbackStep: string, focus = true): void {
    if (err instanceof StepError) this.show(err.step, err.message, focus);
    else this.show(fallbackStep, err instanceof Error ? err.message : String(err), focus);
  }

  hide(): void {
    this.root.hidden = true;
  }
}

export interface JobControlParts {
  readonly bar: HTMLElement;
  /** Wrapper around a ProgressBar; shown while running. */
  readonly progressWrap?: Element | null;
  readonly error: ErrorView;
}

/** Runs one job at a time. The ActionBar's Cancel button terminates the worker. */
export class JobControl {
  private current: WorkerJob<unknown> | null = null;
  private readonly progress: HTMLElement | null;
  private readonly wrap: HTMLElement | null;

  constructor(private readonly parts: JobControlParts) {
    this.wrap = parts.progressWrap instanceof HTMLElement ? parts.progressWrap : null;
    this.progress = this.wrap?.querySelector<HTMLElement>('[data-progress]') ?? null;
    parts.bar.querySelector('[data-action="abort"]')?.addEventListener('click', () => this.abort());
  }

  get busy(): boolean {
    return this.current !== null;
  }

  abort(): void {
    this.current?.abort();
  }

  /** Resolves with the result, or undefined if cancelled or failed (the error region is filled in). */
  async run<R>(start: (onProgress: (value?: number, text?: string) => void) => WorkerJob<R>, label: string, fallbackStep: string): Promise<R | undefined> {
    if (this.current) return undefined;
    this.parts.error.hide();
    setActionBarState(this.parts.bar, 'running');
    if (this.wrap && this.progress) {
      this.wrap.hidden = false;
      setProgress(this.progress, { value: 0, state: 'active', text: label });
    }
    const onProgress = (value?: number, text?: string) => {
      if (this.progress) setProgress(this.progress, { ...(value !== undefined && { value }), ...(text !== undefined && { text }) });
    };
    const job = start(onProgress);
    this.current = job as WorkerJob<unknown>;
    try {
      const result = await job.promise;
      if (this.progress) setProgress(this.progress, { value: 100, state: 'done', text: 'Done.' });
      return result;
    } catch (err) {
      if (err instanceof AbortedError) {
        if (this.progress) setProgress(this.progress, { state: 'error', text: 'Cancelled.' });
        showToast({ kind: 'info', message: 'Cancelled. Your files are unchanged.' });
      } else {
        if (this.progress) setProgress(this.progress, { state: 'error', text: 'Stopped because of an error.' });
        this.parts.error.showError(err, fallbackStep);
      }
      return undefined;
    } finally {
      this.current = null;
      setActionBarState(this.parts.bar, 'idle');
      if (this.wrap) {
        const wrap = this.wrap;
        setTimeout(() => {
          if (!this.current) wrap.hidden = true;
        }, 1200);
      }
    }
  }
}

let idCounter = 0;
export function uid(prefix = 'f'): string {
  idCounter += 1;
  return `${prefix}${Date.now().toString(36)}${idCounter}`;
}

/** Text inputs on the main thread are capped; bigger files go to a worker or are refused. */
export const MAIN_THREAD_READ_LIMIT = 2 * 1024 * 1024;
