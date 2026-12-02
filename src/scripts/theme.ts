/**
 * Theme preference controller. Preference only ('light' | 'dark'); no content is ever stored.
 * Absent key = follow the OS via prefers-color-scheme (CSS handles that with light-dark()).
 * The matching inline script in Base.astro applies the stored value before first paint.
 */

export type ThemePref = 'system' | 'light' | 'dark';

const ORDER: readonly ThemePref[] = ['system', 'light', 'dark'];
const LABEL: Record<ThemePref, string> = { system: 'System', light: 'Light', dark: 'Dark' };

export function nextPref(current: ThemePref): ThemePref {
  const i = ORDER.indexOf(current);
  return ORDER[(i + 1) % ORDER.length] ?? 'system';
}

function readPref(key: string): ThemePref {
  try {
    const v = localStorage.getItem(key);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system'; // storage blocked (private mode, policy): still works, just not persisted
  }
}

function writePref(key: string, pref: ThemePref): void {
  try {
    if (pref === 'system') localStorage.removeItem(key);
    else localStorage.setItem(key, pref);
  } catch {
    /* non-fatal: the preference applies for this page view only */
  }
}

function apply(pref: ThemePref): void {
  const root = document.documentElement;
  if (pref === 'system') delete root.dataset['theme'];
  else root.dataset['theme'] = pref;
  root.dataset['themePref'] = pref;
}

function describe(pref: ThemePref): string {
  const next = nextPref(pref);
  return `Theme: ${LABEL[pref]}. Activate to switch to ${LABEL[next].toLowerCase()}.`;
}

export function initThemeToggle(): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
    const key = button.dataset['storageKey'] ?? 'lk-theme';
    const label = button.querySelector<HTMLElement>('[data-theme-label]');
    let pref = readPref(key);
    apply(pref);
    if (label) label.textContent = describe(pref);

    button.addEventListener('click', () => {
      pref = nextPref(pref);
      writePref(key, pref);
      apply(pref);
      if (label) label.textContent = describe(pref);
    });
  }

  // Keep other open tabs in sync.
  window.addEventListener('storage', (event) => {
    if (event.key === null) return;
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
      if (event.key !== (button.dataset['storageKey'] ?? 'lk-theme')) continue;
      const pref = readPref(event.key);
      apply(pref);
      const label = button.querySelector<HTMLElement>('[data-theme-label]');
      if (label) label.textContent = describe(pref);
    }
  });
}
