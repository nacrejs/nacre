#!/usr/bin/env bash
# Pre-release dry run: go through it the way a real user would.
#
# Packs the packages a project installs into tarballs, creates a new project outside the repository
# with the packed CLI (nacre create, the way a user starts), **installs only these tarballs**, then
# type check -> generate the project (and the Xcode project) -> build. The acceptance tests always
# run pointing straight at the directories in the repository; only here can we verify "is it still
# intact after packing into npm packages and installing them".
#
#   bash scripts/smoke.sh          pack, install, generate, build for the simulator
#   bash scripts/smoke.sh --run    after building, install on the running simulator, launch it and
#                                  watch the log printed by the JS
#
# The project is what nacre create writes (one main.js, no bundler), with two capability packages
# added: keychain (needs no usage description) and Face ID (needs one). It first generates without
# that description, to confirm the command stops before touching any file; then adds it and goes all
# the way through.
#
# Requires ios/scripts/build-xcframework.sh to have run (the package must contain the prebuilt
# framework).
#
# scripts/release.mjs pack checks and packs every package, @nacrejs/android included, whose maven/ is
# not built where this runs (the macOS job in CI), so this checks with check-ios and packs the
# packages it installs with npm pack directly, the same way scripts/smoke-android.sh does.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUN=0
for arg in "$@"; do
  case "$arg" in
    --run) RUN=1 ;;
    *) echo "Unknown option $arg"; exit 1 ;;
  esac
done

WORK="$(mktemp -d "${TMPDIR:-/tmp}/nacre-smoke.XXXXXX")"
echo "Smoke test directory: $WORK"

step() { echo; echo "== $1"; }

step "Check the iOS/shared packages"
node "$ROOT/scripts/release.mjs" check-ios --ios-only

step "Pack the tarballs"
PACKAGES="ios cli types keychain local-authentication"
mkdir -p "$WORK/npm"
for name in $PACKAGES; do
  (cd "$ROOT/packages/$name" && npm pack --silent --pack-destination "$WORK/npm" >/dev/null)
done
VERSION="$(node -p "require('$ROOT/packages/types/package.json').version")"
tarball() { echo "$WORK/npm/nacrejs-$1-$VERSION.tgz"; }
ls -l "$WORK/npm" | awk 'NR>1 { printf "  %s  %.1f MB\n", $9, $5 / 1048576 }'

step "Create a project outside the repository with the packed CLI"
# The CLI is installed on its own first, the way npx runs it before there is a project
npm install --prefix "$WORK/cli" --no-audit --no-fund "$(tarball cli)" > "$WORK/npm-install-cli.log" 2>&1 \
  || { cat "$WORK/npm-install-cli.log"; exit 1; }
"$WORK/cli/node_modules/.bin/nacre" create "$WORK/app" --platform ios --name Smoke --id com.example.smoke --no-install
APP="$WORK/app"
cd "$APP"
for file in package.json nacre.config.json tsconfig.json main.js icon.png .gitignore; do
  test -f "$file" || { echo "nacre create did not write $file"; exit 1; }
done
cat > main.js <<'EOF'
/// <reference types="@nacrejs/types" />
/// <reference types="@nacrejs/keychain" />
/// <reference types="@nacrejs/local-authentication" />

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  console.log('smoke: started, LAContext is ' + typeof LAContext);
  application.keychain.set('smoke', 'value-1')
    .then(() => application.keychain.get('smoke'))
    .then((value) => console.log('smoke: keychain read back ' + value))
    .then(() => application.keychain.remove('smoke'));
});
EOF

step "Install only the tarballs"
npm install -D --no-audit --no-fund \
  "$(tarball ios)" "$(tarball cli)" "$(tarball types)" \
  "$(tarball keychain)" "$(tarball local-authentication)" \
  typescript@5.9.3 > "$WORK/npm-install.log" 2>&1 \
  || { cat "$WORK/npm-install.log"; exit 1; }
for name in $PACKAGES; do
  if [ -L "node_modules/@nacrejs/$name" ]; then
    echo "node_modules/@nacrejs/$name is a link, not an installed package"; exit 1
  fi
done
INSTALLED="node_modules/@nacrejs/ios/Nacre.xcframework/ios-arm64/Nacre.framework/Nacre"
cmp "$INSTALLED" "$ROOT/packages/ios/Nacre.xcframework/ios-arm64/Nacre.framework/Nacre"
test -x "$INSTALLED" || { echo "The installed binary lost its execute permission"; exit 1; }
test -f node_modules/@nacrejs/ios/LICENSE.md
test -f node_modules/@nacrejs/ios/THIRD-PARTY-NOTICES.md
test ! -e node_modules/@nacrejs/cli/test || { echo "Tests were shipped in the package"; exit 1; }
test -f node_modules/@nacrejs/cli/templates/ios/main.js || { echo "The templates were not shipped"; exit 1; }
echo "Installed packages are intact: real directories, binary byte-for-byte identical to the one in the repository, license and third-party notices present, tests absent"

step "Type check"
npm run check --silent

step "No usage description: generate must stop before touching any file"
if npx nacre generate . > "$WORK/generate-missing.log" 2>&1; then
  echo "Should have failed but succeeded"; cat "$WORK/generate-missing.log"; exit 1
fi
grep -q "NSFaceIDUsageDescription" "$WORK/generate-missing.log" \
  || { echo "The error does not name the missing key:"; cat "$WORK/generate-missing.log"; exit 1; }
test ! -e ios || { echo "Failed but had already written ios/"; exit 1; }
cat "$WORK/generate-missing.log"

step "Add the usage description, generate the project"
node -e '
const fs = require("fs");
const config = JSON.parse(fs.readFileSync("nacre.config.json", "utf8"));
config.infoPlist = { NSFaceIDUsageDescription: "Unlock your saved login with Face ID." };
fs.writeFileSync("nacre.config.json", JSON.stringify(config, null, 2) + "\n");'
npx nacre generate .
test -f ios/JS/main.js || { echo "generate did not copy main.js into ios/"; exit 1; }
test -d ios/Smoke.xcodeproj || { echo "generate did not run XcodeGen"; exit 1; }

step "Build (for the simulator)"
if ! xcodebuild -project ios/Smoke.xcodeproj -scheme App -sdk iphonesimulator \
     -destination 'generic/platform=iOS Simulator' -derivedDataPath ios/build -quiet build \
     > "$WORK/xcodebuild.log" 2>&1; then
  grep -E " error: |BUILD FAILED" "$WORK/xcodebuild.log" | head -20 || true
  echo "Full log: $WORK/xcodebuild.log"
  exit 1
fi
BUILT="ios/build/Build/Products/Debug-iphonesimulator/Smoke.app"
for framework in Nacre NacreKeychain NacreLocalAuthentication; do
  test -d "$BUILT/Frameworks/$framework.framework" \
    || { echo "The app does not embed $framework.framework"; exit 1; }
done
echo "Built; the app embeds: $(ls "$BUILT/Frameworks" | tr '\n' ' ')"

if [ "$RUN" = "1" ]; then
  step "Install and launch on the booted simulator"
  xcrun simctl install booted "$BUILT"
  # After launching, watch 15 seconds of output and stop. macOS has no timeout, so use perl's alarm
  perl -e 'alarm 15; exec @ARGV' xcrun simctl launch --console-pty booted com.example.smoke \
    > "$WORK/launch.log" 2>&1 || true
  xcrun simctl terminate booted com.example.smoke 2>/dev/null || true
  xcrun simctl uninstall booted com.example.smoke
  grep -E "\[nacre\]|\[JS\]" "$WORK/launch.log" || true
  for want in "smoke: started, LAContext is function" "smoke: keychain read back value-1" \
              "1 from NacreKeychain" "1 from NacreLocalAuthentication"; do
    grep -qF "$want" "$WORK/launch.log" \
      || { echo "Not in the log: $want"; echo "Full log: $WORK/launch.log"; exit 1; }
  done
fi

echo
echo "Smoke test passed (version $VERSION$([ "$RUN" = "1" ] && echo ", ran on the simulator" || echo ", build only, not run on the simulator"))"
rm -rf "${WORK:?}"
