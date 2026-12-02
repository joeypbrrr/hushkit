/**
 * DropZone behaviour. A real <input type="file"> sits over the zone, so click, Enter/Space and
 * the native picker all work with the keyboard. This script adds drag-and-drop, accept
 * validation and a `dropzone:files` event. It never reads file contents.
 */
import { describeAccept, splitAccepted } from '../lib/file-accept';

export interface DropzoneFilesDetail {
  readonly files: File[];
  readonly rejected: File[];
}

function zoneParts(zone: HTMLElement) {
  const input = zone.querySelector<HTMLInputElement>('input[type="file"]');
  const root = zone.closest<HTMLElement>('[data-dropzone-root]');
  const error = root?.querySelector<HTMLElement>('[data-dropzone-error]') ?? null;
  return { input, error };
}

export function setDropzoneError(zone: HTMLElement, message: string | null): void {
  const { input, error } = zoneParts(zone);
  if (!error) return;
  error.textContent = message ?? '';
  error.hidden = message === null;
  if (message === null) {
    zone.removeAttribute('aria-invalid');
    input?.removeAttribute('aria-describedby');
  } else {
    zone.setAttribute('aria-invalid', 'true');
    if (input && error.id) input.setAttribute('aria-describedby', error.id);
  }
}

export function setDropzoneBusy(zone: HTMLElement, busy: boolean): void {
  if (busy) zone.setAttribute('aria-busy', 'true');
  else zone.removeAttribute('aria-busy');
}

function handleFiles(zone: HTMLElement, incoming: File[]): void {
  const accept = (zone.dataset['accept'] ?? '').split(',').filter(Boolean);
  const multiple = zone.dataset['multiple'] === 'true';
  const { accepted, rejected } = splitAccepted(incoming, accept);
  const files = multiple ? accepted : accepted.slice(0, 1);
  const dropped = multiple ? [] : accepted.slice(1);

  const problems: string[] = [];
  if (rejected.length > 0) {
    const names = rejected.slice(0, 3).map((f) => f.name).join(', ');
    const more = rejected.length > 3 ? ` and ${rejected.length - 3} more` : '';
    problems.push(`Skipped ${names}${more}: not a supported type${accept.length ? ` (${describeAccept(accept)})` : ''}.`);
  }
  if (dropped.length > 0) problems.push('Only one file can be used at a time, so the first one was kept.');

  setDropzoneError(zone, problems.length ? problems.join(' ') : null);
  if (files.length > 0) {
    zone.dispatchEvent(
      new CustomEvent<DropzoneFilesDetail>('dropzone:files', { detail: { files, rejected }, bubbles: true }),
    );
  }
}

export function initDropzones(): void {
  for (const zone of document.querySelectorAll<HTMLElement>('[data-dropzone]')) {
    const { input } = zoneParts(zone);
    if (!input) continue;
    let depth = 0;
    const isFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files') === true;
    const active = () => !input.disabled && zone.getAttribute('aria-busy') !== 'true';

    zone.addEventListener('dragenter', (e) => {
      if (!isFiles(e) || !active()) return;
      e.preventDefault();
      depth += 1;
      zone.dataset['dragging'] = 'true';
    });
    zone.addEventListener('dragover', (e) => {
      if (!isFiles(e) || !active()) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    });
    zone.addEventListener('dragleave', () => {
      depth = Math.max(0, depth - 1);
      if (depth === 0) delete zone.dataset['dragging'];
    });
    zone.addEventListener('drop', (e) => {
      if (!isFiles(e) || !active()) return;
      e.preventDefault();
      depth = 0;
      delete zone.dataset['dragging'];
      handleFiles(zone, [...(e.dataTransfer?.files ?? [])]);
    });
    input.addEventListener('change', () => {
      const files = [...(input.files ?? [])];
      input.value = ''; // allow choosing the same file again
      if (files.length > 0) handleFiles(zone, files);
    });
  }
}
