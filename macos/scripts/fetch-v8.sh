#!/usr/bin/env bash
# Download the prebuilt macOS V8 (from the GitHub Release of nacrejs/v8-buildscripts), verify
# SHA256 and extract to Vendor/v8/:
#   Vendor/v8/include/                 headers
#   Vendor/v8/lib/macosx/              arm64 static libraries for macOS
set -euo pipefail

RELEASE="v8-14.9.207.39-macos-1"
VERSION="14.9.207.39"
BASE_URL="https://github.com/nacrejs/v8-buildscripts/releases/download/$RELEASE"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/Vendor/v8"
CACHE="$ROOT/Vendor/.v8-cache/$RELEASE"
STAMP="$DEST/.release"

if [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$RELEASE" ] && [ "${1:-}" != "--force" ]; then
  echo "V8 $RELEASE is already installed (pass --force to reinstall)"
  exit 0
fi

ARCHIVE="v8-$VERSION-macos-arm64.tar.gz"
SHA_MACOS="2c9276294990c94cd99adcef6d9bab99ffc22d5d85a53cd23cf5ecf90fad5ad4"

mkdir -p "$CACHE"
# Reuse a pre-populated archive from local run cache if its SHA256 already matches.
LEGACY_ARCHIVE="$ROOT/Vendor/.v8-cache/run-52057755621/$ARCHIVE"
if [ ! -f "$CACHE/$ARCHIVE" ] && [ -f "$LEGACY_ARCHIVE" ]; then
  if ( cd "$ROOT/Vendor/.v8-cache/run-52057755621" && printf '%s  %s\n' "$SHA_MACOS" "$ARCHIVE" | shasum -a 256 -c - >/dev/null 2>&1 ); then
    cp "$LEGACY_ARCHIVE" "$CACHE/$ARCHIVE"
  fi
fi

if [ ! -f "$CACHE/$ARCHIVE" ]; then
  echo "Downloading $ARCHIVE"
  curl -fSL --retry 3 -o "$CACHE/$ARCHIVE.part" "$BASE_URL/$ARCHIVE"
  mv "$CACHE/$ARCHIVE.part" "$CACHE/$ARCHIVE"
fi

echo "Verifying SHA256"
( cd "$CACHE" && printf '%s  %s\n' "$SHA_MACOS" "$ARCHIVE" | shasum -a 256 -c - )

STAGE="$(mktemp -d)"
FINISHED=0
trap 'rm -rf "$STAGE"; [ "$FINISHED" = 1 ] || exit 1' EXIT
tar -xzf "$CACHE/$ARCHIVE" -C "$STAGE"

rm -rf "$DEST"
mkdir -p "$DEST/lib/macosx"
cp -R "$STAGE/macos-arm64/include" "$DEST/include"
cp "$STAGE/macos-arm64/V8_VERSION" "$DEST/V8_VERSION"
cp "$STAGE/macos-arm64/lib/"*.a "$DEST/lib/macosx/"
echo "$RELEASE" > "$STAMP"

echo "V8 $VERSION installed in Vendor/v8"
FINISHED=1
