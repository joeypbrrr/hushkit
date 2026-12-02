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

## Phases 3–6: tools, registry, SEO, CI, deploy

**Tools (17).** Every tool lives in `src/tools/<slug>/` (`meta.ts` = single source of truth, `logic.ts` = pure tested logic)
with its page at `src/pages/<slug>.astro`. Heavy work runs in Web Workers under `src/tools/_shared/`:

| Worker | Used by | Libraries |
| --- | --- | --- |
| `image.worker.ts` | compress, resize, convert, crop/rotate | OffscreenCanvas, createImageBitmap |
| `pdf.worker.ts` | merge, split | pdf-lib (MIT), fflate (MIT) |
| `zip.worker.ts` | "Download all as ZIP" | fflate (MIT) |
| `text.worker.ts` | JSON format, CSV↔JSON, Base64 of files, file hashing | Web Crypto |

`lib/worker-bridge.ts` starts one fresh worker per job; **Cancel calls `worker.terminate()`**. Workers report the step
that failed (`lib/worker-host.ts`), and the page keeps all inputs on error.

**Registry.** `lib/registry.ts` globs every `meta.ts`; pages, category routes (`[category].astro`), the search dialog,
`/search-index.json`, `/sitemap.xml`, `/robots.txt` and `/llms.txt` are generated from it. `tests/registry.test.ts`
enforces title/description lengths, exactly 3 FAQs, ≤4 related tools, a page per tool and no route collisions.

**Base path.** `astro.config.mjs` reads `SITE_URL` and `BASE_PATH`; every internal link goes through `lib/paths.ts`
(`withBase`). GitHub Pages builds use `SITE_URL=https://<owner>.github.io BASE_PATH=/<repo>`.

**Security.** A meta CSP allows same-origin only (the one inline theme script is allowed by sha256 hash). The Markdown
preview is a `sandbox=""` iframe with its own `default-src 'none'` CSP, and remote media is stripped before rendering.

**Licences.** `pako` (MIT AND Zlib, a pdf-lib dependency) is replaced by `shims/pako`, an original fflate-backed shim
(pnpm override). `tslib` (0BSD, pdf-lib dependency) is the only runtime exception, listed in `scripts/check-licenses.ts`.

**Gates.** `pnpm run ci` (contrast, licences, grep gate, tsc, vitest, astro check, build) and `pnpm e2e <url>` (every tool
end to end, abort, errors, search, plus overflow/h1/duplicate-id/label/target-size audits on every page at 360 and 1280,
CSP errors, external requests, LCP/CLS/initial-JS budgets). `ci/github-actions/ci-deploy.yml` runs all of them and
deploys `dist/` to GitHub Pages from `main`; it is parked outside `.github/` until the publishing token has the
`workflow` scope (see `ci/github-actions/README.md`). Meanwhile `scripts/deploy-gh-pages.sh` runs the same gates and
publishes to the `gh-pages` branch.
