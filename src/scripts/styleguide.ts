/** Styleguide-only demo wiring. Proves DropZone → FileList, ActionBar → ProgressBar and Toast end to end. */
import { getFileList, type FileListItem } from './file-list';
import type { DropzoneFilesDetail } from './dropzone';
import { setActionBarState, setProgress } from './ui';
import { showToast } from './toast';
import type { CalloutKind } from '../lib/types';

const list = getFileList(document.getElementById('demo-files'));
let counter = 0;
const nextId = () => `demo-${++counter}`;

// Live DropZone -> FileList (images get a blob: thumbnail that the list revokes on removal).
document.getElementById('dz-live')?.closest('[data-dropzone]')?.addEventListener('dropzone:files', (e) => {
  const { files } = (e as CustomEvent<DropzoneFilesDetail>).detail;
  list?.add(
    files.map((file): FileListItem => ({
      id: nextId(),
      name: file.name,
      size: file.size,
      ...(file.type.startsWith('image/') ? { thumbUrl: URL.createObjectURL(file) } : {}),
    })),
  );
});

document.getElementById('demo-add-files')?.addEventListener('click', () => {
  list?.add([
    { id: nextId(), name: 'quarterly-report-final-v3-really-final.pdf', size: 2_481_000, extra: '12 pages' },
    { id: nextId(), name: 'scan-0042.pdf', size: 812_000, extra: '3 pages', status: 'loading' },
    { id: nextId(), name: 'encrypted.pdf', size: 150_400, status: 'error', error: 'This PDF is password-protected.' },
  ]);
});
document.getElementById('demo-clear-files')?.addEventListener('click', () => list?.clear());

// ActionBar + ProgressBar simulated run (abort really stops it).
const bar = document.getElementById('demo-actions');
const progress = document.getElementById('demo-progress');
let timer: number | undefined;
if (bar && progress) {
  const stop = (text: string, state: 'active' | 'done' | 'error' = 'active') => {
    window.clearInterval(timer);
    setActionBarState(bar, 'idle');
    setProgress(progress, { state, text });
  };
  bar.addEventListener('click', (e) => {
    const action = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-action]')?.dataset['action'] : undefined;
    if (action === 'primary') {
      let value = 0;
      setActionBarState(bar, 'running');
      setProgress(progress, { value: 0, state: 'active', text: 'Starting…' });
      timer = window.setInterval(() => {
        value += 5;
        setProgress(progress, { value, ...(value % 25 === 0 ? { text: `${value}% done.` } : {}) });
        if (value >= 100) {
          stop('Finished.', 'done');
          showToast({ kind: 'success', message: 'Demo run finished.' });
        }
      }, 120);
    } else if (action === 'abort') {
      stop('Cancelled. Nothing was changed.', 'error');
    } else if (action === 'reset') {
      stop('Ready.');
      setProgress(progress, { value: 0 });
    }
  });
}

// Toast buttons.
const MESSAGES: Record<CalloutKind, string> = {
  info: 'Your settings were saved on this device.',
  success: 'Copied to clipboard.',
  warn: 'Large file: this may take a moment.',
  danger: "Couldn't read page 3 of report.pdf.",
};
for (const button of document.querySelectorAll<HTMLElement>('[data-toast-demo]')) {
  button.addEventListener('click', () => {
    const kind = button.dataset['toastDemo'] as CalloutKind; // values are fixed in styleguide.astro
    showToast({ kind, message: MESSAGES[kind] });
  });
}
