# Examples

Each example is a small Nacre project for one platform: one topic, one screen you can poke at. Every
directory under a topic is a complete project of its own (`package.json`, `nacre.config.json`,
`main.js`), so you can copy one out of the repository and run it as it is.

| Topic | Platforms | What it shows | Build step |
| --- | --- | --- | --- |
| [hello](hello/macos/) | [macOS](hello/macos/) | Minimal window, centered stack, and button click counter | None |
| [text](text/) | [iOS](text/ios/), [Android](text/android/) | Sizes and weights, font families, truncation with an ellipsis, text shadows, line spacing; on iOS also attributed strings with an inline icon; on Android also a font file of your own from `assets/` (Righteous, under the SIL Open Font License) | None |
| [image](image/) | [iOS](image/ios/), [Android](image/android/), [macOS](image/macos/) | Images from `assets/` and from the network, scale modes, rounded corners, borders, gradients, shadows, animated images | None |
| [layout](layout/) | [iOS](layout/ios/), [Android](layout/android/), [macOS](layout/macos/) | Centering, fixed sizes, equal widths, views sized by their content, a scrolling page, staying clear of the status bar, notch and home indicator or navigation bar | None |
| [list](list/) | [iOS](list/ios/), [Android](list/android/), [macOS](list/macos/) | Long lists that reuse their cells, two kinds of cell, tap feedback; on Android also a grid, drag to reorder and swipe to delete; on macOS `NSTableView` + `NSOutlineView` | None |
| [input](input/) | [iOS](input/ios/), [Android](input/android/), [macOS](input/macos/) | Single and multi-line text fields, filtering what is typed, the keyboard's return key, moving out of the keyboard's way as it slides in; on macOS `NSTextView`, menus, and file panels | None |
| [touch-animation](touch-animation/) | [iOS](touch-animation/ios/), [Android](touch-animation/android/), [macOS](touch-animation/macos/) | Taps and ripples, dragging and pinching, property and spring animations, animating every frame; on macOS also `NSView` drag-and-drop | None |
| [web](web/) | [iOS](web/ios/), [Android](web/android/), [macOS](web/macos/) | Pure native WebView APIs: `WKWebView`, `WKUserScript`, and `WKHTTPCookieStore` on iOS and macOS; `WebView`, `WebSettings`, `CookieManager`, and `WebMessagePort` on Android | None |
| [native-module](native-module/) | [iOS](native-module/ios/), [Android](native-module/android/), [macOS](native-module/macos/) | A native module of your own in Swift or Kotlin: synchronous and asynchronous calls, errors, events | `npm run build:module` |
| [ios-capabilities](ios-capabilities/) | [iOS](ios-capabilities/ios/) | Capability packages: picking photos, Face ID, the keychain, usage descriptions; drawing with vector paths | None |
| [icon-launch](icon-launch/) | [iOS](icon-launch/ios/), [Android](icon-launch/android/) | Custom app icons (`icon.png`, adaptive layers, monochrome) and light/dark launch screens (`launch.png`, `launchScreen`) | None |
| [typescript](typescript/) | [iOS](typescript/ios/), [Android](typescript/android/), [macOS](typescript/macos/) | Strictly typed task list in TypeScript with `@nacrejs/types` across multiple files | Bundled by `npm start` |
| [react](react/) | [iOS](react/ios/), [Android](react/android/), [macOS](react/macos/) | React driving native views through a small renderer built on `react-reconciler` | Bundled by `npm start` |

All except `typescript` and `react` are a single `main.js` that runs as it is, with no bundler. Both `typescript` and `react` live in several files under `src/` and are bundled with esbuild into `dist/main.js`.

## Running an example

```bash
cd examples/layout/ios
npm install
npm start
```

`npm start` runs `nacre run`: it generates the native project into `ios/`, `android/`, or `macos/` next to
`main.js`, builds it and starts the app, with the JS log in the terminal. iOS needs a Mac with Apple
Silicon, Xcode and an iPhone simulator on iOS 18 or later; Android needs the Android SDK and an
arm64 phone or emulator on Android 11 or later; macOS needs an Apple Silicon Mac (macOS 14 or later), Xcode, and XcodeGen.

The native-module example builds its module first; its [README](native-module/README.md) says how.

`npm run check` type-checks an example against `@nacrejs/types`.

## Versions

Each example depends on the `@nacrejs` packages at one exact version, the version of the packages
in this repository. The versions move together with every release.
