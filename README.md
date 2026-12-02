# Hushkit (placeholder brand)

Privacy-first utility site: every tool runs entirely in the browser. No uploads, no backend,
no accounts, no third-party requests at runtime. Astro 5 (static) + Tailwind 4 + strict TypeScript.

**Status: Phase 2 (design system) done.** Visit `/styleguide` (noindex) for every component in every state, plus `/styleguide/tool-shell` and `/styleguide/category-shell`. Tools (Phase 3+), registry/search index and legal pages come later.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | install (pnpm 10, Node >= 20) |
| `pnpm dev` / `pnpm build` / `pnpm preview` | Astro dev server / static build to `dist/` / preview |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm check` | `astro check` |
| `pnpm test` | vitest |
| `pnpm contrast` | WCAG contrast gate over every theme token pair; writes `docs/contrast-report.md` |
| `pnpm licenses:check` | licence gate; writes `docs/licenses.md` |
| `pnpm grep-gate` | fails if the banned competitor name appears outside the licenses page |
| `pnpm run ci` | all of the above + build |

## Placeholders to replace (one file)

`src/site.config.ts`: brand, domain, positioning line, copyright holder, contact email.
Everything else (canonical URLs, OG tags, footer, `site` in `astro.config.mjs`) reads from it.
If you change the seed/accent hue, edit the ramps in `src/styles/tokens.css`, set
`themeColor` in the config to the new `--surface` hex, then run `pnpm contrast` (it tells you the hex).

## Theme system

- Tokens: `src/styles/tokens.css`: 11-step OKLCH ramps (neutral/brand/accent), semantic roles using
  `light-dark()`, type/space/radius/shadow/motion scales. Tailwind's default theme is not imported.
- System default via `color-scheme: light dark`; the header toggle cycles System → Light → Dark and
  stores the *preference* only (`localStorage['lk-theme']`, `light`/`dark`, absent = system).
- A tiny inline head script applies the stored preference before first paint (no flash) and adds `.js`.
- Without JS: follows the OS theme, nav is visible inline, JS-only controls are hidden.

## Licensing policy

See `scripts/check-licenses.ts`. `dependencies` = shipped to users (strict whitelist, no exceptions).
`devDependencies` = build tooling (hard bans enforced; off-whitelist permissive items are listed in a
review table that needs the owner's sign-off). Fonts: Inter + JetBrains Mono (OFL-1.1) in `src/assets/fonts/`
with their licence files. Icons: Lucide (ISC), inlined at build time from `lucide-static`.

## Components (Phase 2)

All in `src/components/`, typed props, hand-written CSS in `src/styles/components.css`.
Header, Footer, SearchDialog, CategoryCard, ToolCard, DropZone, FileList, OptionPanel
(+ RangeField, SelectField, SegmentedField), ActionBar, ProgressBar, ResultPanel, Callout, FaqList,
Breadcrumb, EmptyState, ErrorState, Toast (+ ToastView), Toggle (switch), ThemeToggle, Button, Icon, Logo.
Layouts: `Base`, `Tool` (h1, dropzone/options/actions/progress/result slots, keep-your-original warning,
3 FAQs, 4 related, JSON-LD), `Category`.

Runtime helpers live in `src/scripts/` (`ui.ts` is the only script loaded on every page; it wires dropzones,
file lists, the search dialog, range outputs and aria-disabled handling and exports `setActionBarState` and
`setProgress`; `toast.ts` exports `showToast`). Pure logic is in `src/lib/` with vitest coverage.

The state matrix is proven on `/styleguide` using `data-force="hover|active|focus|disabled|dragging"`
(styleguide only; production never sets it).
