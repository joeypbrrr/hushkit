# GitHub Actions workflow (parked)

`ci-deploy.yml` runs every gate (contrast, licences, grep gate, tsc, vitest, astro check, build, headless e2e) and deploys
`dist/` to GitHub Pages from `main`.

It is parked here because the GitHub token used to publish this repo does not have the `workflow` scope, and GitHub
refuses pushes that add files under `.github/workflows/` without it. To switch it on:

```sh
gh auth refresh -h github.com -s workflow          # one-time, interactive (browser/device code)
git mv ci/github-actions/ci-deploy.yml .github/workflows/ci-deploy.yml
git commit -m "Enable CI + Pages workflow" && git push
gh api -X PUT repos/joeypbrrr/hushkit/pages -f build_type=workflow   # Pages source: GitHub Actions
```

Until then the site is published from the `gh-pages` branch by `scripts/deploy-gh-pages.sh`, which runs the same gates
locally before pushing the build.
