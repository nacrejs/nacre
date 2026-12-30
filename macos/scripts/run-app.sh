#!/usr/bin/env bash
# Build and run the macOS acceptance app (Debug by default, or --release) and stream its stdout.
set -euo pipefail
cd "$(dirname "$0")/../.."

CONFIG="Debug"
PROJECT="acceptance-macos"
TIMEOUT_SECONDS=30

while [ $# -gt 0 ]; do
  case "$1" in
    --release) CONFIG="Release"; shift ;;
    --project) PROJECT="$2"; shift 2 ;;
    --timeout) TIMEOUT_SECONDS="$2"; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

[ -d "macos/Vendor/v8/lib/macosx" ] || { echo "Missing macos/Vendor/v8/lib/macosx"; exit 1; }
command -v xcodegen >/dev/null || { echo "xcodegen is required"; exit 1; }

bash scripts/fetch-ada.sh
(cd macos && xcodegen generate --quiet)
bash macos/scripts/build-js.sh "$PROJECT"

ENTRY=$(node -p "require('./$PROJECT/nacre.config.json').entry || 'dist/main.js'")
mkdir -p "$PROJECT/macos/JS"
cp "$PROJECT/$ENTRY" "$PROJECT/macos/JS/main.js"
(cd "$PROJECT/macos" && xcodegen generate --quiet)

DERIVED="$PROJECT/build/DerivedData-$CONFIG"
LOG="$PROJECT/build/run-$CONFIG.log"
BUILD_LOG="$PROJECT/build/xcodebuild-$CONFIG.log"
mkdir -p "$PROJECT/build"

if ! xcodebuild \
  -project "$PROJECT/macos/NacreAcceptance.xcodeproj" \
  -scheme App \
  -configuration "$CONFIG" \
  -derivedDataPath "$DERIVED" \
  -destination "platform=macOS,arch=arm64" \
  build > "$BUILD_LOG" 2>&1; then
  tail -n 40 "$BUILD_LOG" >&2
  exit 65
fi

APP_BIN="$DERIVED/Build/Products/$CONFIG/App.app/Contents/MacOS/App"
if [ ! -x "$APP_BIN" ]; then
  APP_BIN=$(find "$DERIVED/Build/Products/$CONFIG" -maxdepth 4 -type f -path "*.app/Contents/MacOS/*" | head -n 1)
fi
[ -x "$APP_BIN" ] || { echo "Built executable not found under $DERIVED/Build/Products/$CONFIG"; exit 1; }

echo "Running $APP_BIN ($CONFIG)"
rm -f "$LOG"
python3 - "$APP_BIN" "$LOG" "$TIMEOUT_SECONDS" <<'PY'
import os, re, signal, subprocess, sys, threading

app_bin, log_path, timeout_s = sys.argv[1], sys.argv[2], int(sys.argv[3])
proc = subprocess.Popen(
    [app_bin],
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True,
    bufsize=1,
)
timed_out = threading.Event()
def on_timeout():
    timed_out.set()
    if proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=2)
        except subprocess.TimeoutExpired:
            proc.kill()

timer = threading.Timer(timeout_s, on_timeout)
timer.daemon = True
timer.start()
done_line = None

with open(log_path, 'w', encoding='utf-8') as log:
    for line in proc.stdout:
        sys.stdout.write(line)
        sys.stdout.flush()
        log.write(line)
        log.flush()
        if 'Acceptance passed (' in line or 'Acceptance failed (' in line:
            done_line = line.strip()
            break

timer.cancel()
if proc.poll() is None:
    proc.terminate()
    try:
        proc.wait(timeout=3)
    except subprocess.TimeoutExpired:
        proc.kill()

if timed_out.is_set():
    print(f"Timed out after {timeout_s}s", file=sys.stderr)
    sys.exit(124)

if done_line is None:
    rc = proc.returncode
    print(f"Acceptance did not print completion marker (exit={rc})", file=sys.stderr)
    sys.exit(rc if rc else 1)

m = re.search(r'(\d+) passed, (\d+) failed', done_line)
if not m or int(m.group(2)) > 0 or 'Acceptance failed' in done_line:
    sys.exit(1)
sys.exit(0)
PY
