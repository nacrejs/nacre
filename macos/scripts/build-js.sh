#!/usr/bin/env bash
# Bundle a Nacre macOS project's JS into the entry file of nacre.config.json.
set -euo pipefail
cd "$(dirname "$0")/../.."
PROJECT="${1:-acceptance-macos}"
ABS=$(cd "$PROJECT" && pwd)

command -v npm >/dev/null || { echo "npm is required"; exit 1; }
ENTRY=$(node -p "require('$ABS/nacre.config.json').entry || 'main.js'")
HAS_BUILD=$(node -p "Boolean(((require('$ABS/package.json').scripts) || {}).build)")
if [ "$HAS_BUILD" != "true" ]; then
  echo "No build script in ${PROJECT}/package.json: using ${PROJECT}/${ENTRY} as it is"
  exit 0
fi
# shellcheck disable=SC2086
(cd "$ABS" && npm run --silent build -- ${NACRE_ESBUILD_ARGS:-})
echo "Bundled: ${PROJECT}/${ENTRY} ($(wc -c < "$ABS/$ENTRY" | tr -d ' ') bytes)"
