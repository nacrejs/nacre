#!/bin/bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
V8_INC="$REPO_ROOT/ios/Vendor/v8/include"
V8_LIB="$REPO_ROOT/ios/Vendor/v8/lib/iphonesimulator"
OUT_DIR="$REPO_ROOT/build/core-test"
BIN="$OUT_DIR/native_binding_test"

mkdir -p "$OUT_DIR"

SDK="$(xcrun --sdk iphonesimulator --show-sdk-path)"
CXX="$(xcrun --sdk iphonesimulator --find clang++)"

"$CXX" \
  -std=c++20 \
  -fno-rtti \
  -target arm64-apple-ios26.0-simulator \
  -isysroot "$SDK" \
  -I"$REPO_ROOT/core/engine" \
  -I"$V8_INC" \
  "$REPO_ROOT/core/test/native_binding_test.cpp" \
  "$REPO_ROOT/core/engine/Engine.cpp" \
  "$REPO_ROOT/core/engine/TextCodec.cpp" \
  "$REPO_ROOT/core/engine/WebGlobals.cpp" \
  -L"$V8_LIB" \
  -framework CoreFoundation \
  -lz \
  -lzip \
  -lv8_libbase \
  -lv8_libplatform \
  -lv8_base_without_compiler \
  -lv8_compiler \
  -lv8_bigint \
  -lv8_snapshot \
  -lv8_third_party \
  -lcppgc_base \
  -ltorque_generated_initializers \
  -ltorque_generated_definitions \
  -lv8_heap_base \
  -lcrdtp \
  -lcrdtp_platform \
  -linspector \
  -linspector_string_conversions \
  -o "$BIN"

SIM_UDID="${NACRE_SIM:-}"
if [ -z "$SIM_UDID" ]; then
  SIM_UDID="$(xcrun simctl list devices booted | sed -n 's/.*(\([0-9A-F-]\{36\}\)) (Booted).*/\1/p' | head -n 1)"
fi
if [ -z "$SIM_UDID" ]; then
  SIM_UDID="$(xcrun simctl list devices available | sed -n 's/.*(\([0-9A-F-]\{36\}\)) (Shutdown).*/\1/p' | head -n 1)"
  [ -n "$SIM_UDID" ] || { echo "No available iOS simulator found" >&2; exit 1; }
  xcrun simctl boot "$SIM_UDID"
fi

xcrun simctl spawn "$SIM_UDID" "$BIN"
