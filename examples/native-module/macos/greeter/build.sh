#!/usr/bin/env bash
# Builds GreeterModule.xcframework from Sources/ against @nacrejs/macos's Nacre.xcframework.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$(cd "$HERE/.." && pwd)"
NACRE="$APP/node_modules/@nacrejs/macos/Nacre.xcframework"
[ -d "$NACRE" ] || { echo "No $NACRE: run npm install in $APP first" >&2; exit 1; }
command -v xcodegen > /dev/null || { echo "XcodeGen is not installed: brew install xcodegen" >&2; exit 1; }

BUILD="$HERE/build"
rm -rf "$BUILD"
mkdir -p "$BUILD"
cp -R "$NACRE" "$BUILD/Nacre.xcframework"

# Restore macOS versioned framework symlinks if @nacrejs/macos came from an npm tarball.
FW="$BUILD/Nacre.xcframework/macos-arm64/Nacre.framework"
if [ -d "$FW/Versions/A" ] && [ ! -e "$FW/Versions/Current" ]; then
  ln -s A "$FW/Versions/Current"
  for entry in "$FW/Versions/A"/*; do
    base="$(basename "$entry")"
    [ -e "$FW/$base" ] || ln -s "Versions/Current/$base" "$FW/$base"
  done
fi

(cd "$HERE" && xcodegen generate --quiet --spec project.yml)

echo "Building GreeterModule for macOS"
xcodebuild archive -quiet -project "$HERE/Greeter.xcodeproj" -scheme GreeterModule -configuration Release \
  -destination "generic/platform=macOS" -derivedDataPath "$BUILD/DerivedData" \
  -archivePath "$BUILD/macOS.xcarchive" \
  ARCHS=arm64 ONLY_ACTIVE_ARCH=NO SKIP_INSTALL=NO BUILD_LIBRARY_FOR_DISTRIBUTION=YES CODE_SIGNING_ALLOWED=NO

rm -rf "$HERE/GreeterModule.xcframework"
xcodebuild -create-xcframework -output "$HERE/GreeterModule.xcframework" \
  -framework "$BUILD/macOS.xcarchive/Products/Library/Frameworks/GreeterModule.framework"
echo "Built $HERE/GreeterModule.xcframework"
