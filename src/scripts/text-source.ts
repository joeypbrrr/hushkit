/** Controller for TextSource: typed text OR a File (passed to a worker, never read here). */
import { formatBytes } from '../lib/format';
import type { DropzoneFilesDetail } from './dropzone';
import { q } from './tool-kit';

export type SourceValue = { readonly text: string } | { readonly file: File };

export class TextSourceView {
  private file: File | null = null;
  readonly textarea: HTMLTextAreaElement;
  private readonly chip: HTMLElement;
  private readonly textWrap: HTMLElement;

  constructor(
    private readonly root: HTMLElement,
    private readonly onChange: () => void = () => undefined,
  ) {
    this.textarea = q<HTMLTextAreaElement>('textarea', root);
    this.chip = q('[data-source-chip]', root);
    this.textWrap = q('[data-source-text]', root);
    q('[data-dropzone]', root).addEventListener('dropzone:files', (e) => {
      const f = (e as CustomEvent<DropzoneFilesDetail>).detail.files[0];
      if (f) this.setFile(f);
    });
    q('[data-action="clear-file"]', root).addEventListener('click', () => {
      this.setFile(null);
      this.textarea.focus();
    });
    this.textarea.addEventListener('input', () => this.onChange());
  }

  get value(): SourceValue | null {
    if (this.file) return { file: this.file };
    return this.textarea.value.trim() === '' ? null : { text: this.textarea.value };
  }

  get name(): string | null {
    return this.file?.name ?? null;
  }

  setFile(file: File | null): void {
    this.file = file;
    this.chip.hidden = file === null;
    this.textWrap.hidden = file !== null;
    if (file) q('[data-source-name]', this.root).textContent = `Using ${file.name} (${formatBytes(file.size)})`;
    this.onChange();
  }

  clear(): void {
    this.textarea.value = '';
    this.setFile(null);
  }
}
