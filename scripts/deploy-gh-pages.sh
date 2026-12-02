#!/usr/bin/env bash
# Runs every gate, builds for https://<owner>.github.io/<repo>/, and publishes dist/ to the gh-pages branch.
# Used while the Actions workflow is parked (see ci/github-actions/README.md).
set -euo pipefail
OWNER="${OWNER:-joeypbrrr}"
REPO="${REPO:-hushkit}"
export SITE_URL="https://${OWNER}.github.io" BASE_PATH="/${REPO}" ASTRO_TELEMETRY_DISABLED=1

pnpm contrast
pnpm licenses:check
pnpm grep-gate
pnpm typecheck
pnpm test
pnpm check
pnpm build

# Headless end-to-end + a11y + perf smoke test against the exact build being shipped.
pnpm astro preview --port 4398 >/tmp/hushkit-preview.log 2>&1 &
PREVIEW=$!
trap 'kill $PREVIEW 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do curl -sf "http://localhost:4398${BASE_PATH}/" >/dev/null && break; sleep 1; done
node scripts/e2e.mjs "http://localhost:4398${BASE_PATH}"

touch dist/.nojekyll
SHA="$(git rev-parse --short HEAD)"
TMP="$(mktemp -d)"
cp -R dist/. "$TMP/"
cd "$TMP"
git init -q -b gh-pages
git add -A
git -c user.name="${GIT_AUTHOR_NAME:-$OWNER}" -c user.email="${GIT_AUTHOR_EMAIL:-$OWNER@users.noreply.github.com}" commit -qm "Deploy ${SHA}"
git push -f "https://github.com/${OWNER}/${REPO}.git" gh-pages
echo "Published ${SHA} to gh-pages"
