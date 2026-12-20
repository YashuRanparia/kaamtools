#!/usr/bin/env bash
# Usage: ./deploy.sh "commit message" — test, commit, push, wait for GitHub Pages, test the live site.
set -euo pipefail
cd "$(dirname "$0")"
node build.mjs >/dev/null
node --test tests/*.test.mjs >/dev/null
timeout 240 node tests/e2e.mjs
git add -A 2>/dev/null
git commit -q -m "$1

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push -q
sha=$(git rev-parse HEAD)
for i in $(seq 1 45); do
  state=$(gh api repos/YashuRanparia/kaamtools/pages/builds/latest --jq '.status+" "+.commit')
  [ "$state" = "built $sha" ] && break
  sleep 8
done
echo "pages: $state"
sleep 5
timeout 240 node tests/e2e.mjs https://yashuranparia.github.io/kaamtools
