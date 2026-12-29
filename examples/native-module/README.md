# Native module

A native module of your own, next to the app that uses it. The module is named `greeter`; its
native half is Swift on iOS and Kotlin on Android, and the app's `main.js` calls it:

- a synchronous method, `greet(name)`, which returns a string, or throws a `TypeError` when the
  name is empty;
- an asynchronous method, `countPrimes(limit)`, which counts on a background thread and resolves
  with `{ count, milliseconds }`, or rejects with a `TypeError`, or with an error named `TooLarge`
  with code `413`;
- an event, `tick`, which native code sends every second between `startTicking()` and
  `stopTicking()`.

The module lives in `greeter/` and the app installs it as a local package (`"example-greeter":
"file:./greeter"` in `package.json`). That is the same shape as a native module published on npm:
a package with a manifest (`nacre-ios.json` / `nacre-android.json`) and the built native code.
Nothing in the app's generated `ios/` or `android/` is edited by hand.

## Run it

The native code has to be built once before the app, and again after you change it. The built
products are not in the repository.

**iOS** (Xcode 26 or later and XcodeGen: `brew install xcodegen`):

```bash
cd ios
npm install
npm run build:module   # builds greeter/GreeterModule.xcframework
npm start              # nacre run
```

**macOS** (Apple Silicon Mac, Xcode 26 or later, XcodeGen):

```bash
cd macos
npm install
npm run build:module   # builds greeter/GreeterModule.xcframework
npm start              # nacre run
```

**Android** (a JDK, 17 or later, and `ANDROID_HOME` pointing at the Android SDK):

```bash
cd android
npm install
npm run build:module   # builds greeter/maven/, a local Maven repository
npm start              # nacre run
```

If you start the app without building the module, it says so on screen instead of calling it.

## What is in `greeter/`

iOS and macOS:

```
greeter/
├─ package.json
├─ nacre-ios.json / nacre-macos.json   the manifest: the framework the app embeds
├─ Sources/GreeterModule.swift
├─ project.yml             the framework's Xcode project, for XcodeGen
└─ build.sh                builds GreeterModule.xcframework against Nacre.xcframework from @nacrejs/ios or @nacrejs/macos
```

Android:

```
greeter/
├─ package.json
├─ nacre-android.json      the manifest: the library's coordinates, and maven/ where it is
├─ src/main/kotlin/com/example/greeter/GreeterModule.kt
├─ src/main/AndroidManifest.xml   registers the provider class with the runtime
├─ settings.gradle.kts, build.gradle.kts, gradle.properties
└─ build.sh                builds the library into maven/ with the Gradle that comes with
                           @nacrejs/android, against the runtime in its maven/
```

On Android, `requires.runtimeVersion` in `nacre-android.json` must equal the version of the
installed `@nacrejs/android`; update it when you update Nacre.

## Learn more

- [Writing your own native module (iOS)](../../docs/en/ios/guides/native-modules.md)
- [Writing your own native module (Android)](../../docs/en/android/guides/native-modules.md)
- [Calling native modules from JS](../../docs/en/ios/guides/call-native-modules.md)
