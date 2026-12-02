/**
 * Client controller for the multi-file image tools (compress, resize, convert).
 * Files are only referenced (never read) on the main thread; the worker decodes them.
 */
import { getFileList, type FileListController } from '../../scripts/file-list';
import { BatchResultsView } from '../../scripts/batch-results';
import { ErrorView, JobControl, q, uid } from '../../scripts/tool-kit';
import { setActionBarState } from '../../scripts/ui';
import { formatBytes, pluralize } from '../../lib/format';
import { runWorker } from '../../lib/worker-bridge';
import type { DropzoneFilesDetail } from '../../scripts/dropzone';
import type { ImageJobInput, ImageJobResult } from './image.worker';

export interface ImageBatchConfig {
  readonly prefix: string;
  readonly verb: string; // "Compressing"
  readonly zipName: string;
  readonly options: () => Omit<ImageJobInput, 'files'>;
  readonly describe?: (r: ImageJobResult) => string | undefined;
}

export function initImageBatch(cfg: ImageBatchConfig): void {
  const p = cfg.prefix;
  const drop = q(`#${p}-drop`).closest<HTMLElement>('[data-dropzone]') ?? q<HTMLElement>('[data-dropzone]');
  const listRoot = q(`#${p}-files`);
  const bar = q(`#${p}-actions`);
  const error = new ErrorView(q(`#${p}-error`));
  const jobs = new JobControl({ bar, progressWrap: q(`#${p}-progress-wrap`), error });
  const files = new Map<string, File>();
  let list: FileListController | undefined;

  const refresh = () => setActionBarState(bar, files.size === 0 ? 'disabled' : 'idle');
  const reset = () => {
    jobs.abort();
    list?.clear();
    files.clear();
    results.clear();
    error.hide();
    refresh();
  };
  const results = new BatchResultsView(q(`#${p}-results`), jobs, cfg.zipName, () => {
    reset();
    q<HTMLInputElement>(`#${p}-drop`).focus();
  });

  queueMicrotask(() => {
    list = getFileList(listRoot);
    listRoot.addEventListener('filelist:change', () => {
      const ids = new Set(list?.items.map((i) => i.id));
      for (const id of files.keys()) if (!ids.has(id)) files.delete(id);
      refresh();
    });
  });

  drop.addEventListener('dropzone:files', (e) => {
    const { files: incoming } = (e as CustomEvent<DropzoneFilesDetail>).detail;
    list ??= getFileList(listRoot);
    const items = incoming.map((file) => {
      const id = uid();
      files.set(id, file);
      return { id, name: file.name, size: file.size, thumbUrl: URL.createObjectURL(file) };
    });
    list?.add(items);
    results.clear();
    error.hide();
    refresh();
  });

  q('[data-action="reset"]', bar).addEventListener('click', reset);

  q('[data-action="primary"]', bar).addEventListener('click', async () => {
    const ordered = (list?.items ?? []).map((i) => files.get(i.id)).filter((f): f is File => f !== undefined);
    if (ordered.length === 0) return;
    results.clear();
    const input: ImageJobInput = { ...cfg.options(), files: ordered };
    const out = await jobs.run(
      (onProgress) =>
        runWorker<ImageJobInput, ImageJobResult[]>(() => new Worker(new URL('./image.worker.ts', import.meta.url), { type: 'module' }), input, {
          onProgress: (pr) => onProgress(pr.value, pr.text),
          step: 'Processing images',
        }),
      `${cfg.verb} ${pluralize(ordered.length, 'image')}`,
      'Processing images',
    );
    if (!out) return;
    const before = out.reduce((s, r) => s + r.before, 0);
    const after = out.reduce((s, r) => s + r.after, 0);
    results.show(
      out.map((r) => ({
        name: r.name,
        blob: r.blob,
        before: r.before,
        detail: cfg.describe?.(r) ?? `${r.width}×${r.height}`,
        ...(r.kept && { note: 'Re-encoding made this file bigger, so your original bytes were kept.' }),
        thumb: true,
      })),
      `${pluralize(out.length, 'image')} ready. Total ${formatBytes(before)} → ${formatBytes(after)}.`,
    );
    q(`#${p}-results`).scrollIntoView({ block: 'nearest' });
  });

  refresh();
}
