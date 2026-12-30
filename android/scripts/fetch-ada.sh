#!/usr/bin/env bash
# Delegates to the shared root script scripts/fetch-ada.sh (kept for existing Android workflows).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
exec bash "$ROOT/../scripts/fetch-ada.sh" "$@"
