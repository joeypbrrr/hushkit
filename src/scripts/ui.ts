/**
 * Shared UI wiring loaded on every page (kept tiny):
 *  - swallow activation of aria-disabled buttons/links (they stay focusable, but do nothing)
 *  - range sliders: live <output> + filled track
 *  - copy buttons: [data-copy-from="#selector"] copies an element's value/text, with a toast
 */
import { initDropzones } from './dropzone';
import { initFileLists } from './file-list';
import { initSearchDialogs } from './search-dialog';
import { showToast } from './toast';
import { actionAttrs } from '../lib/action-state';
import type { ActionBarState } from '../lib/types';

// ---- aria-disabled ------------------------------------------------------------------------
document.addEventListener(
  'click',
  (e) => {
    const el = e.target instanceof Element ? e.target.closest('[aria-disabled="true"]') : null;
    if (el && (el.matches('button, a, [role="button"]') || el.closest('.btn'))) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);

// ---- range sliders --------------------------------------------------------------------------
function syncRange(input: HTMLInputElement): void {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const pct = max === min ? 0 : ((Number(input.value) - min) / (max - min)) * 100;
  input.style.setProperty('--fill', `${pct}%`);
  const out = document.getElementById(`${input.id}-output`);
  if (out) out.textContent = `${input.value}${input.dataset['unit'] ?? ''}`;
}
document.addEventListener('input', (e) => {
  if (e.target instanceof HTMLInputElement && e.target.hasAttribute('data-range')) syncRange(e.target);
});
for (const input of document.querySelectorAll<HTMLInputElement>('input[data-range]')) syncRange(input);

// ---- copy buttons ---------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  const button = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-copy-from]') : null;
  if (!button) return;
  const source = document.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLElement>(button.dataset['copyFrom'] ?? '');
  const text = source instanceof HTMLInputElement || source instanceof HTMLTextAreaElement ? source.value : (source?.textContent ?? '');
  navigator.clipboard.writeText(text).then(
    () => showToast({ kind: 'success', message: 'Copied to clipboard.' }),
    () => showToast({ kind: 'danger', message: 'Copy failed. Select the text and copy it manually.' }),
  );
});

// ---- helpers tools call ---------------------------------------------------------------------
/** Apply an ActionBarState to a rendered ActionBar (same table the server used). */
export function setActionBarState(bar: HTMLElement, state: ActionBarState): void {
  const attrs = actionAttrs(state);
  bar.dataset['state'] = state;
  for (const [name, a] of Object.entries(attrs)) {
    const el = bar.querySelector<HTMLElement>(`[data-action="${name}"]`);
    if (!el) continue;
    el.hidden = a.hidden;
    if (a.disabled || a.busy) el.setAttribute('aria-disabled', 'true');
    else el.removeAttribute('aria-disabled');
    if (a.busy) el.setAttribute('aria-busy', 'true');
    else el.removeAttribute('aria-busy');
    if (name === 'primary') {
      const label = el.querySelector<HTMLElement>('[data-label-idle]');
      if (label) label.textContent = (state === 'running' ? label.dataset['labelRunning'] : label.dataset['labelIdle']) ?? '';
    }
  }
}

/** Update a rendered ProgressBar. `value` omitted => indeterminate. */
export function setProgress(
  root: HTMLElement,
  update: { value?: number; state?: 'active' | 'done' | 'error'; text?: string },
): void {
  const track = root.querySelector<HTMLElement>('[role="progressbar"]');
  const fill = root.querySelector<HTMLElement>('.progress__fill');
  const pct = root.querySelector<HTMLElement>('[data-progress-pct]');
  const status = root.querySelector<HTMLElement>('[data-progress-status]');
  if (update.state) root.dataset['state'] = update.state;
  if (update.value === undefined) {
    root.dataset['indeterminate'] = 'true';
    track?.removeAttribute('aria-valuenow');
    track?.setAttribute('aria-valuetext', 'Working');
    if (pct) pct.hidden = true;
  } else {
    const v = Math.min(100, Math.max(0, Math.round(update.value)));
    root.dataset['indeterminate'] = 'false';
    track?.setAttribute('aria-valuenow', String(v));
    track?.removeAttribute('aria-valuetext');
    fill?.style.setProperty('--value', String(v));
    if (pct) {
      pct.hidden = false;
      pct.textContent = `${v}%`;
    }
  }
  if (update.text !== undefined && status) status.textContent = update.text;
}

initDropzones();
initFileLists();
initSearchDialogs();
