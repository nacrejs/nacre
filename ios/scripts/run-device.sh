#!/usr/bin/env bash
# One step: download V8 -> bundle JS -> generate ios/ -> build -> sign -> install and launch on a
# real device, console output in the terminal
#
#   bash ios/scripts/run-device.sh                     run the acceptance suite (Debug)
#   bash ios/scripts/run-device.sh --release           run acceptance with the Release configuration
#
# Same steps as run-sim.sh except the last three: build for a real device (unsigned), sign with this
# machine's development certificate and provisioning profile, install and launch with devicectl. The
# phone must be connected by cable and stay unlocked.
#
# The bundle id defaults to com.test.test: the acceptance app on a real device carries no
# identifying marks. To change it set NACRE_DEVICE_BUNDLE_ID. Only the app's bundle id changes; the
# frameworks inside are untouched.
#
#   NACRE_DEVICE=<UDID or device name>     which device (default: the first connected iPhone)
#   NACRE_PROFILE=<.mobileprovision>       which provisioning profile (default: picked automatically, see device.mjs)
#   NACRE_SIGN_IDENTITY=<SHA-1 or name>    which signing identity
set -euo pipefail
cd "$(dirname "$0")/../.."

PROJECT="acceptance"
RUNTIME="source"
CONFIG="Debug"
for arg in "$@"; do
  case "$arg" in
    --runtime=*) RUNTIME="${arg#*=}" ;;
    --configuration=*) CONFIG="${arg#*=}" ;;
    --release) CONFIG="Release" ;;
    --*) echo "Unknown option $arg"; exit 1 ;;
    *) PROJECT="$arg" ;;
  esac
done
case "$CONFIG" in
  Debug|Release) ;;
  *) echo "--configuration must be Debug or Release, got $CONFIG"; exit 1 ;;
esac
[ -f "$PROJECT/nacre.config.json" ] || { echo "$PROJECT is not a Nacre project (no nacre.config.json)"; exit 1; }
PROJECT=$(cd "$PROJECT" && pwd)

APP_NAME=$(node -p "require('$PROJECT/nacre.config.json').name")
BUNDLE_ID="${NACRE_DEVICE_BUNDLE_ID:-com.test.test}"

command -v xcodegen >/dev/null || { echo "Install XcodeGen first: brew install xcodegen"; exit 1; }

# Pick the device first: no point building for minutes if no phone is connected
DEVICE=$(node ios/scripts/device.mjs pick)

bash ios/scripts/fetch-v8.sh
bash scripts/fetch-ada.sh
if [ "$RUNTIME" = "source" ]; then
  (cd ios && xcodegen generate --quiet)
elif [ ! -d packages/ios/Nacre.xcframework ]; then
  bash ios/scripts/build-xcframework.sh
fi

# Bundle first: nacre generate copies the bundled entry into ios/, and runs XcodeGen itself
bash ios/scripts/build-js.sh "$PROJECT"
node packages/cli/bin/nacre.js generate "$PROJECT" --runtime="$RUNTIME"

# Build unsigned and sign afterwards: the project needs no team or provisioning profile, and it
# works the same on another Mac
BUILD="$PROJECT/ios/build"
mkdir -p "$BUILD"
xcodebuild -project "$PROJECT/ios/$APP_NAME.xcodeproj" -scheme App -configuration "$CONFIG" \
  -sdk iphoneos -destination generic/platform=iOS CODE_SIGNING_ALLOWED=NO \
  -derivedDataPath "$BUILD" -quiet build 2>&1 | tee "$BUILD/xcodebuild-device.log"

AVAILABILITY=$(grep -E '\[-Wunguarded-availability(-new)?\]' "$BUILD/xcodebuild-device.log" \
                 | sed 's#^.*/ios/##' | sort -u || true)
if [ -n "$AVAILABILITY" ]; then
  echo
  echo "⚠️  The APIs below do not exist on iOS 18; guard them with @available before use (otherwise they crash on 18):"
  echo "$AVAILABILITY"
  echo
fi

# Signing changes files in the bundle, so sign a copy; the build product stays unsigned and the next
# incremental build is unaffected
SIGNED="$BUILD/device/$APP_NAME.app"
rm -rf "$SIGNED"
mkdir -p "$BUILD/device"
cp -R "$BUILD/Build/Products/$CONFIG-iphoneos/$APP_NAME.app" "$SIGNED"
node ios/scripts/device.mjs sign "$SIGNED" "$DEVICE" "$BUNDLE_ID"

xcrun devicectl device install app --quiet --device "$DEVICE" "$SIGNED"
# --console: the app's stdout is shown in this terminal (Ctrl+C to quit). Launch fails if the phone
# is locked
xcrun devicectl device process launch --console --terminate-existing --device "$DEVICE" "$BUNDLE_ID"
