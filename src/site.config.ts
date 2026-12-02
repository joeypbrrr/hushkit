/**
 * Single source of truth for site identity and legal details.
 *
 * ┌──────────────────────────────────────────────────────────────────────────────────────┐
 * │ TODO(placeholder): every value marked PLACEHOLDER below was NOT supplied yet.        │
 * │ They are neutral working defaults so the site builds. Replace them in this one file. │
 * │ (The domain here also feeds `site` in astro.config.mjs, canonical URLs and OG tags.) │
 * └──────────────────────────────────────────────────────────────────────────────────────┘
 */

export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface SiteConfig {
  readonly brand: string;
  readonly domain: string;
  readonly positioning: string;
  readonly headline: string;
  readonly copyrightHolder: string;
  readonly contactEmail: string;
  readonly locale: string;
  readonly themeStorageKey: string;
  /** Hex of --surface in each theme; must match tokens.css (verified by `pnpm contrast`). */
  readonly themeColor: { readonly light: string; readonly dark: string };
  readonly nav: readonly NavItem[];
  readonly footerNav: readonly NavItem[];
}

export const site: SiteConfig = {
  // TODO(placeholder): brand name. Must not contain the banned word checked by `pnpm grep-gate`.
  brand: 'Localkit',
  // TODO(placeholder): production domain, no scheme, no trailing slash.
  domain: 'example.com',
  // TODO(placeholder): one-line positioning sentence (<= 155 chars; used as meta description).
  positioning: 'Fast file and text tools that run entirely in your browser.',
  // Home-page h1. Copy is original; edit freely.
  headline: 'Your files stay on your device.',
  // TODO(placeholder): legal copyright holder for © line and the legal pages.
  copyrightHolder: 'Localkit',
  // TODO(placeholder): contact address for the legal pages and footer.
  contactEmail: 'hello@example.com',

  locale: 'en',
  // Stores a theme PREFERENCE only ('light' | 'dark'); absent = follow the system.
  themeStorageKey: 'lk-theme',
  themeColor: { light: '#f7f7fe', dark: '#100f1a' },

  // Routes other than "/" arrive in Phase 5 (static pages) and Phase 3+ (tools).
  nav: [
    { label: 'Tools', href: '/#tools' },
    { label: 'Privacy', href: '/privacy' },
    { label: 'About', href: '/about' },
  ],
  footerNav: [
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
    { label: 'About', href: '/about' },
    { label: 'Licenses', href: '/licenses' },
  ],
};

export const siteUrl = `https://${site.domain}`;
