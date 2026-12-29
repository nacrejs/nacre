# Nacre

> Node.js for servers, browsers for the web, Nacre for apps.

A JavaScript runtime for apps: native APIs are exposed to JS in full, rendering uses native views, and all orchestration happens in JS. It runs on iOS and Android.

## Status

An early release that can already build a real app.

**What JS can do on iOS today**: create windows and pages, navigation stacks, tab bars and modals, Auto Layout and `UIStackView`, scrolling and lists (`UICollectionView`), text, images, colors and attributed text, rounded corners, shadows and Core Animation, controls and gestures, text fields and the keyboard, light and dark mode, alerts and sharing, `fetch` / `WebSocket` / `URL`, WebView (including running scripts in the page, exchanging messages with it, and reading and writing cookies), local storage and file access, timers, `crypto`, `performance`, and locale-aware number and date formatting. Every native class JS can reach is listed in the [iOS API reference](docs/en/ios/api/README.md).

**Capabilities outside the core each ship as a package, and exist only when installed**: Keychain, Face ID, tracking authorization, picking and saving photos, taking pictures, location, contact picking, local notifications, remote notifications, and camera capture with live barcode scanning. See [Core and capability packages](docs/en/ios/api/capabilities.md). Your own native SDKs and third-party ones plug in through [native modules](docs/en/ios/guides/native-modules.md).

**Not there yet**: having the system call methods that a JS subclass overrides (such as `drawRect:`; JS can subclass native classes, but the overrides run only when JS calls them), hot reload that shows a JS change immediately, and iOS classes not listed in the API reference.

**Android**: the same approach with Android's own classes (`View`, `TextView`, `EditText`, `RecyclerView`, `WebView` …), in the package `@nacrejs/android`. Every class JS can reach is listed in the [Android API reference](docs/en/android/api/README.md).

## Getting started

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform ios --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-ios-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
npm start
```

`create --no-install` writes a new project whose app is one `main.js`, `npm install -D` installs the packages from [GitHub Releases](https://github.com/nacrejs/nacre/releases/tag/v0.2.0), and `npm start` (`nacre run`) builds the app and opens it in the iOS simulator. Use `--platform android` with `nacrejs-android-0.2.0.tgz` to run on a connected Android phone or an emulator, or `--platform macos` with `nacrejs-macos-0.2.0.tgz` for a macOS app. If something is missing on your computer, `npx nacre doctor` says what and how to get it.

| Package | What it provides |
| --- | --- |
| `@nacrejs/ios` | The compiled runtime and the host shell |
| `@nacrejs/android` | The same for Android |
| `@nacrejs/cli` | The `nacre` command: creates a project, generates its iOS or Android project, runs the app, checks the tools |
| `@nacrejs/types` | Types for writing code |

What a project contains and how to grow it is in [Building your own app](docs/en/ios/guides/your-own-app.md) for iOS and [Building an Android app](docs/en/android/guides/your-own-app.md) for Android; every command and option is in the [CLI reference](docs/en/ios/api/cli.md). To work on the runtime itself, see [ios/README.md](ios/README.md).

## The hard rule

The native layer orchestrates nothing. It only exposes capabilities to JS through V8. Only three kinds of native code are allowed:

- **Host shell**: starts the runtime and forwards system events to JS
- **Runtime**: V8 setup, the event loop, memory management
- **Capability bindings**: bridge code that exposes the platform's APIs to JS

Anything that decides what the app does (creating UI, navigating between pages, network requests, data processing) must live in JS.

## Repository layout

| Directory | Contents | Shipped? |
| --- | --- | --- |
| `docs/` | Guides and API reference for [iOS](docs/en/ios/guides/README.md) and [Android](docs/en/android/guides/README.md) | Guides and API reference are shipped |
| `core/` | Runtime source shared by both platforms: the engine and the Web-standard built-in scripts | **Yes**, built into each platform's runtime |
| `ios/` | iOS runtime source, the source of `Nacre.xcframework` | **Yes** |
| `packages/types/` | TypeScript type definitions (`@nacrejs/types`) | **Yes** |
| `packages/ios/` | [`@nacrejs/ios`](packages/ios/README.md): template + manifest + xcframework | **Yes** |
| `packages/cli/` | [`@nacrejs/cli`](packages/cli/README.md): the `nacre` command | **Yes** |
| `packages/android/` | [`@nacrejs/android`](packages/android/README.md): template + manifest + prebuilt runtime | **Yes** |
| `packages/<capability>/` | Capability packages, one directory each, for example `packages/keychain/` | **Yes** |
| `acceptance/` | The acceptance suite and the app that runs it | No |
| `scripts/` | Scripts for publishing the npm packages | No |
| `examples/` | Example apps, each one a Nacre project | **Yes** |
| `android/` | Android runtime source, the source of the prebuilt runtime in `@nacrejs/android` | **Yes** |
| `acceptance-android/` | The Android acceptance suite | No |

## Constraints of the first phase

- iOS 18+, iPhone and arm64 only (real devices and Apple Silicon simulators), Xcode 26+
- Rendering targets UIKit, with native iOS layout. **DOM, CSS and flexbox are not required**: the runtime doesn't provide them; build them in JS if you want them
- The JS engine is V8 (lite mode, i.e. jitless). **JS runs on the main thread**, the same thread as UIKit, so reading layout synchronously and synchronous callbacks just work
- JS is bundled into the app at build time, not loaded over HTTP
- Modules and bundling are left to community tools; the runtime only executes JS files
- Plugins, a development mode and hot reload are out of scope for now. The command-line tool is [`@nacrejs/cli`](packages/cli/README.md): it creates a project, generates its native project, runs it in the simulator or on an Android device, and checks the tools

## License

Nacre is open source under the [MIT License](LICENSE.md).

The runtime includes V8 and the libraries it depends on, each under its own license; see the [third-party notices](packages/ios/THIRD-PARTY-NOTICES.md). Apps built with Nacre distribute that code too, so they must include those notices.
