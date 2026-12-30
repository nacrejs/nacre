#!/usr/bin/env bash
# Build packages/macos/Nacre.xcframework (Release, arm64 macOS slice).
set -euo pipefail
cd "$(dirname "$0")/../.."

mkdir -p macos/build
BUILD="$(mktemp -d macos/build/xcframework.XXXXXX)"
FINISHED=0
trap 'rm -rf "$BUILD"; [ "$FINISHED" = 1 ] || exit 1' EXIT

[ -d "macos/Vendor/v8/lib/macosx" ] || { echo "Missing macos/Vendor/v8/lib/macosx"; exit 1; }
command -v xcodegen >/dev/null || { echo "Install XcodeGen first: brew install xcodegen"; exit 1; }

bash scripts/fetch-ada.sh
(cd macos && xcodegen generate --quiet)

scheme="Nacre"
OUT="packages/macos/Nacre.xcframework"
ARCHIVE="$BUILD/$scheme-macos.xcarchive"

echo "Building macos slice of $scheme..."
if ! xcodebuild archive \
  -project macos/Nacre.xcodeproj \
  -scheme "$scheme" \
  -configuration Release \
  -destination "generic/platform=macOS" \
  -derivedDataPath "$BUILD/DerivedData" \
  -archivePath "$ARCHIVE" \
  ARCHS=arm64 \
  ONLY_ACTIVE_ARCH=NO \
  SKIP_INSTALL=NO \
  BUILD_LIBRARY_FOR_DISTRIBUTION=YES \
  CODE_SIGNING_ALLOWED=NO \
  -quiet > "$BUILD/$scheme-macos.log" 2>&1; then
  cat "$BUILD/$scheme-macos.log" >&2
  exit 1
fi

xcodebuild -create-xcframework \
  -framework "$ARCHIVE/Products/Library/Frameworks/$scheme.framework" \
  -output "$BUILD/$scheme.xcframework" >/dev/null

test -f "$BUILD/$scheme.xcframework/macos-arm64/$scheme.framework/$scheme" \
  || { echo "$scheme.xcframework has no binary for the macos-arm64 slice"; exit 1; }

rm -rf "$OUT"
mv "$BUILD/$scheme.xcframework" "$OUT"
echo "Built: ${OUT} ($(du -sh "$OUT" | cut -f1))"
FINISHED=1
