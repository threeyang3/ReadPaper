#!/bin/sh
# Run locally with an authenticated Wrangler CLI. Only the public reader is uploaded.
set -eu
repo=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/site"
sed 's/name="readpaper-archive" content="local"/name="readpaper-archive" content="github-main"/' \
  "$repo/index.html" > "$stage/site/index.html"
grep -q 'name="readpaper-archive" content="github-main"' "$stage/site/index.html"
cp -R "$repo/web" "$stage/site/"
cd "$stage"
"${WRANGLER:-wrangler}" deploy --name readpaper-reader --compatibility-date 2025-04-01 --assets ./site "$@"
