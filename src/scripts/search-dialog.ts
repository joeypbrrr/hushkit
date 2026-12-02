/**
 * SearchDialog behaviour on a native <dialog>:
 *  - showModal() gives focus containment, Escape-to-close and focus restore to the trigger for free
 *  - Ctrl/Cmd+K opens the site dialog (modifier shortcut, so no WCAG 2.1.4 single-key issue)
 *  - Arrow keys move through results; Enter in the field opens the first result
 *  - results are built with textContent only (no HTML injection)
 */
import { filterItems } from '../lib/search';
import { pluralize } from '../lib/format';
import type { SearchItem } from '../lib/types';

const SITE_DIALOG = 'site-search';

function init(dialog: HTMLDialogElement): void {
  const input = dialog.querySelector<HTMLInputElement>('[data-search-input]');
  const results = dialog.querySelector<HTMLUListElement>('[data-search-results]');
  const status = dialog.querySelector<HTMLElement>('[data-search-status]');
  const empty = dialog.querySelector<HTMLElement>('[data-search-empty]');
  const errorBox = dialog.querySelector<HTMLElement>('[data-search-error]');
  const raw = dialog.querySelector<HTMLScriptElement>('script[data-search-items]');
  if (!input || !results || !status || !empty || !errorBox) return;

  let items: SearchItem[] = [];
  try {
    const parsed: unknown = JSON.parse(raw?.textContent ?? '[]');
    if (!Array.isArray(parsed)) throw new Error('not an array');
    items = parsed as SearchItem[]; // trusted build-time JSON emitted by SearchDialog.astro
  } catch {
    dialog.dataset['state'] = 'error';
    errorBox.hidden = false;
    errorBox.querySelector('[data-action="retry"]')?.addEventListener('click', () => location.reload());
  }

  const render = (): void => {
    if (dialog.dataset['state'] === 'error') {
      status.textContent = 'The tool list could not be loaded.';
      return;
    }
    const matches = filterItems(items, input.value);
    results.replaceChildren(
      ...matches.map((item) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.className = 'search-dialog__result';
        a.href = item.href;
        const title = document.createElement('span');
        title.className = 'font-semibold';
        title.textContent = item.title;
        const meta = document.createElement('span');
        meta.className = 'text-sm text-fg-muted';
        meta.textContent = `${item.category}. ${item.description}`;
        a.append(title, meta);
        li.append(a);
        return li;
      }),
    );
    empty.hidden = matches.length > 0;
    status.textContent =
      items.length === 0
        ? 'No tools are published yet.'
        : matches.length === 0
          ? `No tools match “${input.value.trim()}”.`
          : `${pluralize(matches.length, 'tool')} found.`;
  };

  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      results.querySelector<HTMLElement>('a')?.focus();
    } else if (e.key === 'Enter') {
      results.querySelector<HTMLElement>('a')?.click();
    }
  });
  results.addEventListener('keydown', (e) => {
    const links = [...results.querySelectorAll<HTMLElement>('a')];
    const i = links.indexOf(document.activeElement as HTMLElement); // activeElement is within results here
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      links[Math.min(links.length - 1, i + 1)]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (i <= 0) input.focus();
      else links[i - 1]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      links[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      links.at(-1)?.focus();
    }
  });

  // type="search" inputs swallow Escape to clear their text; the spec says Escape closes dialogs.
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      dialog.close();
    }
  });

  dialog.querySelector('[data-search-close]')?.addEventListener('click', () => dialog.close());
  // Backdrop click (the <dialog> element itself is the target only outside its content box).
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  results.addEventListener('click', (e) => {
    if (e.target instanceof Element && e.target.closest('a')) dialog.close();
  });

  dialog.addEventListener('close', () => {
    input.value = '';
  });
  render();
}

export function openSearch(id: string = SITE_DIALOG): void {
  const dialog = document.getElementById(id);
  if (!(dialog instanceof HTMLDialogElement) || dialog.open) return;
  dialog.showModal();
  dialog.querySelector<HTMLInputElement>('[data-search-input]')?.focus();
}

export function initSearchDialogs(): void {
  for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[data-search-dialog]')) init(dialog);

  document.addEventListener('click', (e) => {
    const trigger = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-search-trigger]') : null;
    if (!trigger) return;
    openSearch(trigger.dataset['searchTrigger'] || SITE_DIALOG);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch(SITE_DIALOG);
    }
  });
}
