/**
 * Toasts. Info/success auto-dismiss (default 8s, paused while hovered or focused);
 * warnings and errors stay until dismissed (WCAG 2.2.1: no surprise timeouts for important messages).
 */
import type { CalloutKind } from '../lib/types';

export interface ToastOptions {
  readonly message: string;
  readonly kind?: CalloutKind;
  /** ms; 0 = stay until dismissed. */
  readonly duration?: number;
}

const MAX_VISIBLE = 4;

function region(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-toast-region]');
}

/** Shows a toast and returns a function that dismisses it. No-op if the region is missing. */
export function showToast({ message, kind = 'info', duration }: ToastOptions): () => void {
  const host = region();
  const template = document.querySelector<HTMLTemplateElement>(`template[data-toast-template-${kind}]`);
  const node = template?.content.firstElementChild?.cloneNode(true);
  if (!host || !(node instanceof HTMLElement)) return () => undefined;

  const text = node.querySelector<HTMLElement>('[data-toast-message]');
  if (text) text.textContent = message;
  node.setAttribute('data-enter', '');

  while (host.children.length >= MAX_VISIBLE) host.firstElementChild?.remove();
  host.append(node);

  const sticky = kind === 'warn' || kind === 'danger';
  const ms = duration ?? (sticky ? 0 : 8000);
  let timer: number | undefined;
  let remaining = ms;
  let startedAt = 0;

  const dismiss = (): void => {
    window.clearTimeout(timer);
    const hadFocus = node.contains(document.activeElement);
    node.remove();
    if (hadFocus) document.querySelector<HTMLElement>('#main')?.focus();
  };
  const start = (): void => {
    if (remaining <= 0) return;
    startedAt = Date.now();
    timer = window.setTimeout(dismiss, remaining);
  };
  const pause = (): void => {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    timer = undefined;
    remaining -= Date.now() - startedAt;
  };

  node.querySelector('[data-action="dismiss"]')?.addEventListener('click', dismiss);
  node.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') dismiss();
  });
  for (const ev of ['pointerenter', 'focusin'] as const) node.addEventListener(ev, pause);
  for (const ev of ['pointerleave', 'focusout'] as const) node.addEventListener(ev, start);
  if (ms > 0) start();
  return dismiss;
}
