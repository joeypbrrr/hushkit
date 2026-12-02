# Localkit (working title)

Privacy-first utility site: every tool runs entirely in the browser. No uploads, no backend,
no accounts, no third-party requests at runtime. Astro 5 (static) + Tailwind 4 + strict TypeScript.

**Status: Phase 1 (scaffold) done.** Tools, component library, search, registry build and legal pages come in later phases.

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
