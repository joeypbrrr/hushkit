/** Controller for TextOutput: set text (or a truncated preview + full Blob), copy, download. */
import { downloadBlob } from '../lib/download';
import { showToast } from './toast';
import { q } from './tool-kit';

export class TextOutputView {
  private blob: Blob | null = null;
  private filename = 'result.txt';
  private truncated = false;
  readonly textarea: HTMLTextAreaElement;
  private readonly status: HTMLElement;
  private readonly note: HTMLElement;

  constructor(private readonly root: HTMLElement) {
    this.textarea = q<HTMLTextAreaElement>('textarea', root);
    this.status = q('[data-output-status]', root);
    this.note = q('[data-output-truncated]', root);
    root.querySelector('[data-action="copy-output"]')?.addEventListener('click', () => void this.copy());
    root.querySelector('[data-action="download-output"]')?.addEventListener('click', () => this.download());
  }

  show(opts: { text: string; status: string; filename: string; type?: string; blob?: Blob; truncated?: boolean }): void {
    this.textarea.value = opts.text;
    this.filename = opts.filename;
    this.truncated = Boolean(opts.truncated);
    this.blob = opts.blob ?? new Blob([opts.text], { type: opts.type ?? 'text/plain' });
    this.status.textContent = opts.status;
    this.note.hidden = !this.truncated;
    this.root.hidden = false;
  }

  setStatus(text: string): void {
    this.status.textContent = text;
  }

  hide(): void {
    this.root.hidden = true;
    this.textarea.value = '';
    this.blob = null;
  }

  private async copy(): Promise<void> {
    try {
      const text = this.truncated && this.blob ? await this.blob.text() : this.textarea.value;
      await navigator.clipboard.writeText(text);
      showToast({ kind: 'success', message: 'Copied to clipboard.' });
    } catch {
      this.textarea.select();
      showToast({ kind: 'danger', message: 'Copy was blocked by the browser. The text is selected, so press Ctrl+C (or ⌘C).' });
    }
  }

  private download(): void {
    if (this.blob) downloadBlob(this.blob, this.filename);
  }
}
