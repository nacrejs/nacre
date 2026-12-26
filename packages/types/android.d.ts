// @nacrejs/types/android: the type definitions for Android.
//
// Bring it in with /// <reference types="@nacrejs/types/android" /> in the entry file, or with
// "types": ["@nacrejs/types/android"] in tsconfig.json. It holds the upper layer both platforms share
// (nacre.d.ts) plus Android's own: application and the Android classes, exposed bare on the global
// object under their simple Java class names (TextView, LinearLayout…).
//
// Do not bring in the default entry (@nacrejs/types, which is iOS) as well: both declare the same
// globals (Application, FileSystem…) with each platform's own shape.
//
// The one-to-one correspondence is with the built-in scripts (core/builtin/parts/ and
// android/runtime/src/main/builtin/parts/) and the enum tables in android/runtime/; run
// android/scripts/check-types.mjs to check it after changes.

// Split into several files by capability domain; this file is only the entry point.

/// <reference path="./nacre.d.ts" />
/// <reference path="./android/view.d.ts" />
/// <reference path="./android/application.d.ts" />
/// <reference path="./android/appearance.d.ts" />
/// <reference path="./android/layout.d.ts" />
/// <reference path="./android/text.d.ts" />
/// <reference path="./android/image.d.ts" />
/// <reference path="./android/touch.d.ts" />
/// <reference path="./android/scroll.d.ts" />
/// <reference path="./android/animation.d.ts" />
/// <reference path="./android/input.d.ts" />
/// <reference path="./android/insets-animation.d.ts" />
/// <reference path="./android/list.d.ts" />
/// <reference path="./android/list-decor.d.ts" />
/// <reference path="./android/storage.d.ts" />
/// <reference path="./android/filesystem.d.ts" />
/// <reference path="./android/web.d.ts" />
/// <reference path="./android/accessibility.d.ts" />
/// <reference path="./android/clipboard.d.ts" />
/// <reference path="./android/build.d.ts" />
/// <reference path="./android/window.d.ts" />
/// <reference path="./android/insets-control.d.ts" />
/// <reference path="./android/text-layout.d.ts" />
/// <reference path="./android/view-extras.d.ts" />
/// <reference path="./android/accessibility-settings.d.ts" />
/// <reference path="./android/accessibility-delegate.d.ts" />
/// <reference path="./android/permissions.d.ts" />
/// <reference path="./android/autofill.d.ts" />
/// <reference path="./android/screenshot.d.ts" />
/// <reference path="./android/receive-content.d.ts" />
/// <reference path="./android/biometric.d.ts" />
/// <reference path="./android/media.d.ts" />
/// <reference path="./android/location.d.ts" />
/// <reference path="./android/notifications.d.ts" />
/// <reference path="./android/toast.d.ts" />
/// <reference path="./android/share.d.ts" />
/// <reference path="./android/keystore.d.ts" />
/// <reference path="./android/drawing.d.ts" />
/// <reference path="./android/spannable.d.ts" />
/// <reference path="./android/connectivity.d.ts" />
