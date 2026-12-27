# Nacre runtime (macOS)

This directory holds **the macOS runtime itself** built on AppKit, following the same runtime-only boundary as [`ios/`](../ios/): no application or acceptance project lives here.

## Planned Layout

```
macos/
├─ project.yml        XcodeGen project for Nacre.framework (macOS)
├─ Runtime/           Core runtime entry, Bridge/, and Builtin/parts/
├─ Vendor/v8/         Prebuilt V8 artifacts (not committed)
└─ scripts/           V8 fetch, JS bundle, framework build, and verification scripts
```
