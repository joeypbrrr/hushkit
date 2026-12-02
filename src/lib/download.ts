/** Blob download helpers + filename hygiene. Never overwrites; always sanitises. */

const RESERVED = /[<>:"|?*\u0000-\u001f]/g;
const MAX_LENGTH = 120;

/** Strips directories and unsafe characters; always returns a non-empty, path-free name. */
export function sanitizeFilename(input: string, fallback = 'file'): string {
  const base = (input.split(/[\\/]/).pop() ?? '').replace(RESERVED, '').replace(/\s+/g, ' ').trim();
  const cleaned = base.replace(/^\.+/, '').replace(/[. ]+$/, '');
  if (cleaned === '') return fallback;
  if (cleaned.length <= MAX_LENGTH) return cleaned;
  const dot = cleaned.lastIndexOf('.');
  const ext = dot > 0 && cleaned.length - dot <= 10 ? cleaned.slice(dot) : '';
  return cleaned.slice(0, MAX_LENGTH - ext.length) + ext;
}

/** ("holiday.photo.JPG", "compressed") -> "holiday.photo-compressed.JPG". Optionally swap extension. */
export function suffixFilename(name: string, suffix: string, newExtension?: string): string {
  const safe = sanitizeFilename(name);
  const dot = safe.lastIndexOf('.');
  const stem = dot > 0 ? safe.slice(0, dot) : safe;
  const ext = newExtension ? `.${newExtension.replace(/^\./, '')}` : dot > 0 ? safe.slice(dot) : '';
  return sanitizeFilename(`${stem}-${suffix}${ext}`);
}

/** Triggers a download for `blob`, then revokes the object URL. Browser-only. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = sanitizeFilename(filename);
  anchor.rel = 'noopener';
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Revoke on the next task so the browser has started the download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
