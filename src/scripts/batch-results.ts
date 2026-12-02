/** Renders BatchResults rows and wires per-file download + ZIP (built in a worker). */
import { downloadBlob } from '../lib/download';
import { formatBytes, formatSavings, pluralize } from '../lib/format';
import { runWorker } from '../lib/worker-bridge';
import type { ZipJobInput } from '../tools/_shared/zip.worker';
import { JobControl, q } from './tool-kit';

export interface BatchItem {
  readonly name: string;
  readonly blob: Blob;
  readonly before?: number;
  readonly detail?: string;
  readonly note?: string;
  /** Show the output as a thumbnail (images). */
  readonly thumb?: boolean;
}

export class BatchResultsView {
  private items: BatchItem[] = [];
  private urls: string[] = [];
  private readonly list: HTMLUListElement;
  private readonly status: HTMLElement;
  private readonly template: HTMLTemplateElement;
  private readonly zipButton: HTMLElement;

  constructor(
    private readonly root: HTMLElement,
    private readonly jobs: JobControl,
    private readonly zipName: string,
    onStartOver: () => void,
  ) {
    this.list = q<HTMLUListElement>('[data-results-list]', root);
    this.status = q('[data-results-status]', root);
    this.template = q<HTMLTemplateElement>('template[data-result-template]', root);
    this.zipButton = q('[data-action="zip"]', root);
    this.zipButton.addEventListener('click', () => void this.downloadZip());
    q('[data-action="start-over"]', root).addEventListener('click', onStartOver);
    this.list.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-action="download-one"]') : null;
      const i = Number(btn?.closest<HTMLElement>('li')?.dataset['index']);
      const item = this.items[i];
      if (btn && item) downloadBlob(item.blob, item.name);
    });
  }

  show(items: readonly BatchItem[], summary: string): void {
    this.clear();
    this.items = [...items];
    this.list.replaceChildren(
      ...items.map((item, index) => {
        const li = (this.template.content.firstElementChild as HTMLElement).cloneNode(true) as HTMLElement;
        li.dataset['index'] = String(index);
        q('[data-name]', li).textContent = item.name;
        const parts = [
          item.before !== undefined ? `${formatBytes(item.before)} → ${formatBytes(item.blob.size)} (${formatSavings(item.before, item.blob.size)})` : formatBytes(item.blob.size),
          item.detail,
        ].filter(Boolean);
        q('[data-meta]', li).textContent = parts.join(' · ');
        if (item.note) {
          const note = q('[data-note]', li);
          note.textContent = item.note;
          note.hidden = false;
        }
        if (item.thumb) {
          const url = URL.createObjectURL(item.blob);
          this.urls.push(url);
          const img = q<HTMLImageElement>('[data-thumb]', li);
          img.src = url;
          img.hidden = false;
          q('[data-thumb-icon]', li).hidden = true;
        }
        q('[data-download-label]', li).textContent = 'Download';
        q('[data-action="download-one"]', li).setAttribute('aria-label', `Download ${item.name}`);
        return li;
      }),
    );
    this.zipButton.hidden = items.length < 2;
    this.status.textContent = summary;
    this.root.hidden = false;
  }

  clear(): void {
    for (const url of this.urls) URL.revokeObjectURL(url);
    this.urls = [];
    this.items = [];
    this.list.replaceChildren();
    this.status.textContent = '';
    this.root.hidden = true;
  }

  get count(): number {
    return this.items.length;
  }

  private async downloadZip(): Promise<void> {
    if (this.items.length === 0) return;
    const input: ZipJobInput = { entries: this.items.map(({ name, blob }) => ({ name, blob })), level: 0 };
    const blob = await this.jobs.run(
      (onProgress) =>
        runWorker<ZipJobInput, Blob>(() => new Worker(new URL('../tools/_shared/zip.worker.ts', import.meta.url), { type: 'module' }), input, {
          onProgress: (p) => onProgress(p.value, p.text),
          step: 'Building the ZIP',
        }),
      `Packing ${pluralize(this.items.length, 'file')} into a ZIP`,
      'Building the ZIP',
    );
    if (blob) downloadBlob(blob, this.zipName);
  }
}
