#!/usr/bin/env bash
# End-to-end macOS smoke test outside the repository:
#   pack @nacrejs/{macos,cli,types} -> nacre create --platform macos -> install tarballs
#   -> tsc --noEmit -> nacre generate -> xcodebuild -> optional launch (--run).
set -euo pipefail

RUN=0
for arg in "$@"; do
  case "$arg" in
    --run) RUN=1 ;;
    *) echo "Usage: $0 [--run]" >&2; exit 2 ;;
  esac
done

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/nacre-smoke-macos.XXXXXX")"
trap 'rm -rf "${WORK:?}"' EXIT

step() { printf '\n==> %s\n' "$1"; }

VERSION=$(node -p "require('$ROOT/packages/macos/package.json').version")
PACKAGES="macos cli types"

step "Check Nacre.xcframework for macOS is built"
if [ ! -f "$ROOT/packages/macos/Nacre.xcframework/macos-arm64/Nacre.framework/Nacre" ]; then
  echo "packages/macos/Nacre.xcframework is missing; run macos/scripts/build-xcframework.sh first" >&2
  exit 1
fi

step "Pack tarballs"
mkdir -p "$WORK/npm"
for name in $PACKAGES; do
  npm pack --pack-destination "$WORK/npm" "$ROOT/packages/$name" >/dev/null
done
tarball() {
  ls "$WORK/npm/nacrejs-$1-"*.tgz
}

step "Create project outside the repository"
cd "$WORK"
node "$ROOT/packages/cli/bin/nacre.js" create smoke --platform macos --id com.example.smokemacs --no-install
cd "$WORK/smoke"

cat > main.js <<'EOF'
/// <reference types="@nacrejs/types/macos" />

application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 320, 200),
    { styleMask: ['titled', 'closable'], backing: 'buffered', defer: false }
  );
  win.title = 'SmokeMac';
  const view = new NSView(new CGRect(0, 0, 120, 60));
  view.registerForDraggedTypes(['public.utf8-plain-text']);
  win.contentView = view;
  win.makeKeyAndOrderFront(null);
  console.log('smoke: launched macOS runtime (' + view.registeredDraggedTypes.join(',') + ')');
});
EOF

step "Install packed tarballs"
npm install -D --no-audit --no-fund \
  "$(tarball macos)" "$(tarball cli)" "$(tarball types)" \
  typescript@5.9.3 > "$WORK/npm-install.log" 2>&1 \
  || { cat "$WORK/npm-install.log"; exit 1; }
for name in $PACKAGES; do
  if [ -L "node_modules/@nacrejs/$name" ]; then
    echo "node_modules/@nacrejs/$name is a link, not an installed package"; exit 1
  fi
done
INSTALLED="node_modules/@nacrejs/macos/Nacre.xcframework/macos-arm64/Nacre.framework/Versions/A/Nacre"
cmp "$INSTALLED" "$ROOT/packages/macos/Nacre.xcframework/macos-arm64/Nacre.framework/Versions/A/Nacre"
test -x "$INSTALLED" || { echo "The installed binary lost its execute permission"; exit 1; }
test -f node_modules/@nacrejs/macos/LICENSE.md
test -f node_modules/@nacrejs/macos/THIRD-PARTY-NOTICES.md
test ! -e node_modules/@nacrejs/cli/test || { echo "Tests were shipped in the package"; exit 1; }
test -f node_modules/@nacrejs/cli/templates/macos/main.js || { echo "macOS templates were not shipped"; exit 1; }

step "Type check"
npm run check --silent

step "Generate macos/ project"
npx nacre generate .
test -f macos/JS/main.js || { echo "generate did not copy main.js into macos/"; exit 1; }
test -d macos/smoke.xcodeproj || test -d macos/Smoke.xcodeproj || {
  echo "generate did not run XcodeGen"; exit 1
}

step "Build macOS app"
PROJ=$(find macos -maxdepth 1 -name '*.xcodeproj' | head -n 1)
if ! xcodebuild -project "$PROJ" -scheme App -configuration Debug \
     -destination "platform=macOS,arch=arm64" -derivedDataPath macos/build -quiet build \
     > "$WORK/xcodebuild.log" 2>&1; then
  grep -E " error: |BUILD FAILED" "$WORK/xcodebuild.log" | head -20 || true
  echo "Full log: $WORK/xcodebuild.log"
  exit 1
fi

BUILT="macos/build/Build/Products/Debug/smoke.app"
test -d "$BUILT" || BUILT=$(find macos/build/Build/Products/Debug -maxdepth 1 -name '*.app' | head -n 1)
test -d "$BUILT/Contents/Frameworks/Nacre.framework" \
  || { echo "The app does not embed Nacre.framework"; exit 1; }
echo "Built; the app embeds: $(ls "$BUILT/Contents/Frameworks" | tr '\n' ' ')"

if [ "$RUN" = "1" ]; then
  step "Launch built macOS app"
  BIN=$(find "$BUILT/Contents/MacOS" -maxdepth 1 -type f -perm -111 | head -n 1)
  python3 - "$BIN" "$WORK/launch.log" <<'PY'
import os, signal, subprocess, sys, time
bin_path, log_path = sys.argv[1], sys.argv[2]
proc = subprocess.Popen([bin_path], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
lines = []
deadline = time.time() + 12
try:
    while time.time() < deadline:
        line = proc.stdout.readline()
        if not line:
            break
        lines.append(line)
        print(line, end="")
        if "smoke: launched macOS runtime" in line:
            break
finally:
    try:
        proc.terminate()
        proc.wait(timeout=3)
    except Exception:
        proc.kill()
with open(log_path, "w") as f:
    f.writelines(lines)
PY
  grep -qF "smoke: launched macOS runtime (public.utf8-plain-text)" "$WORK/launch.log" \
    || { echo "Expected startup output missing"; cat "$WORK/launch.log"; exit 1; }
fi

echo
echo "macOS smoke test passed (version $VERSION$([ "$RUN" = "1" ] && echo ", ran built app" || echo ", build only"))"
