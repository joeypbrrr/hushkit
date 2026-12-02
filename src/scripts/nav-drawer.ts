/**
 * Mobile nav drawer (disclosure pattern, not a modal, so there is no focus trap).
 *  - button toggles aria-expanded
 *  - Escape closes and returns focus to the trigger
 *  - clicking outside, following a link, or focus leaving the header closes it
 *  - crossing the 768px breakpoint resets it
 */
export function initNavDrawer(): void {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  const toggle = header?.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const nav = header?.querySelector<HTMLElement>('#primary-nav');
  if (!header || !toggle || !nav) return;

  const desktop = window.matchMedia('(min-width: 48rem)');

  const setOpen = (open: boolean, restoreFocus = false): void => {
    header.dataset['navOpen'] = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open && restoreFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      setOpen(false, true);
    }
  });

  nav.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
  });

  document.addEventListener('pointerdown', (event) => {
    if (event.target instanceof Node && !header.contains(event.target)) setOpen(false);
  });

  header.addEventListener('focusout', (event) => {
    const next = event.relatedTarget;
    if (next instanceof Node && !header.contains(next)) setOpen(false);
  });

  desktop.addEventListener('change', () => setOpen(false));
}
