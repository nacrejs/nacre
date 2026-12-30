# Write your own native module

Some capabilities can only be done in native code: an Android library the company wrote itself, or a third-party service that only provides an Android SDK (risk control, crash collection, payments). Wrap such code into a **native module** and JS can call it. This page uses Kotlin.

A native module is a name with three kinds of things under it:

| | On the Kotlin side | On the JS side |
| --- | --- | --- |
| Synchronous method | `addMethod`: a handler that returns a value | `module.call('method name', ...args)`, which gets the return value on the spot |
| Asynchronous method | `addAsyncMethod`: a handler that calls `resolve` or `reject` when done | `module.callAsync('method name', ...args)`, which is a Promise |
| Event | declared with `addEvent`, sent with `emit` | `module.addEventListener('event name', callback)` |

This page builds a module step by step, named `risk`, wrapping an imaginary third-party SDK (`RiskSdk`). When it is done it is an npm package, and any other Nacre project can install it and use it. For the full description of the JS side, see [`application.nativeModules`](../api/native-modules.md) and [Call native modules from JS](call-native-modules.md).

## What is in a module's package

```
risk/                              → an npm package
├─ package.json
├─ nacre-android.json              manifest: tells Nacre this package carries native code
├─ index.js                        the package's own JS: wraps the module's methods in functions
├─ index.d.ts                      types
├─ maven/                          the compiled library, a local Maven repository
└─ library/                        the library's source: a Gradle project, not published with the package
```

An Android library compiles to an `.aar` file. A **Maven repository** is a directory structure that stores libraries by "coordinates", written as `group:name:version` (for example `com.example:risk:1.0.0`); Gradle, Android's build tool, fetches libraries from the repository by coordinates.

A project that uses this package runs `npm install` and regenerates `android/`, and the module's library is added to the app's dependencies. The project does not need to write any native code or edit the project by hand.

## 1. Create an Android library project

In the package directory create `library/`, holding a Gradle project with a single library. Compiling needs the runtime's classes, which are in the `@nacrejs/android` package, so install it as a development dependency first:

```bash
npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-0.2.0.tgz
```

Copy `gradlew`, `gradlew.bat` and the `gradle/` directory from `node_modules/@nacrejs/android/template/` into `library/`, so the Gradle version is the same as the generated app project. The JDK and Android SDK needed to build the library are the same as for building an app; see [Building an Android app](your-own-app.md#what-you-need).

Then write the following four files:

```
library/
├─ settings.gradle.kts
├─ build.gradle.kts
├─ gradle.properties
└─ risk/
   ├─ build.gradle.kts
   └─ src/main/
      ├─ AndroidManifest.xml       step 3
      └─ kotlin/com/example/risk/RiskModules.kt   step 2
```

`library/settings.gradle.kts`:

```kotlin
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositories {
        // The runtime and the libraries it depends on: in the @nacrejs/android package
        maven { url = uri("../node_modules/@nacrejs/android/maven") }
        google()
        mavenCentral()
    }
}

rootProject.name = "risk"
include(":risk")
```

`library/build.gradle.kts`:

```kotlin
plugins {
    id("com.android.library") version "9.5.2" apply false
}
```

`library/gradle.properties`:

```
android.useAndroidX=true
```

`library/risk/build.gradle.kts`:

```kotlin
plugins {
    id("com.android.library")
    `maven-publish`
}

android {
    namespace = "com.example.risk"
    compileSdk = 37

    defaultConfig {
        minSdk = 30
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    publishing {
        singleVariant("release")
    }
}

dependencies {
    // Use the runtime's classes at compile time; the library does not carry the runtime: the app brings it
    compileOnly("nacre:runtime:0.2.0")
    // The third-party SDK (imaginary)
    implementation("com.example.risksdk:risksdk:2.1.0")
}

// Step 5 uses this to build the library into the package's maven/
publishing {
    publications {
        register<MavenPublication>("release") {
            groupId = "com.example"
            artifactId = "risk"
            version = "1.0.0"
            afterEvaluate { from(components["release"]) }
        }
    }
    repositories {
        maven {
            name = "package"
            url = uri("../../maven")
        }
    }
}
```

A few things to follow exactly:

- **Write the version of the installed `@nacrejs/android` as the version in `compileOnly`.** The manifest in step 5 asks for it again, and the two must be the same.
- **Write `minSdk` as 30**, the same as the runtime. When the library's `minSdk` is higher than the app's, the app fails to build.
- **Use your own domain written backwards for `groupId`, not `nacre`.** `nacre` is the runtime's group, and the generated app project looks for libraries of this group only in the `@nacrejs/android` package.
- Kotlin is compiled by the Android build plugin itself; you do not need to add a Kotlin plugin.

There is an example you can look at directly in the repository: `android/example-module/` (Kotlin) and `packages/example-module/` (the package).

## 2. Write the module

The module's code uses only a few classes in the runtime's `nacre.runtime` package:

| Class | What it does |
| --- | --- |
| `NativeModuleProvider` | Hands the modules to the runtime. This is what step 3 registers in the manifest |
| `NativeModuleContext` | What a module can get: the app itself, the current activity |
| `NativeModule` | One module: a name, plus methods and events |
| `NativeModulePromise` | One call of an asynchronous method; call `resolve` or `reject` when done |
| `NativeModuleException` | An error handed to JS: a name, a message, an error code |

```kotlin
// library/risk/src/main/kotlin/com/example/risk/RiskModules.kt
package com.example.risk

import com.example.risksdk.RiskSdk   // the imaginary third-party SDK
import nacre.runtime.NativeModule
import nacre.runtime.NativeModuleContext
import nacre.runtime.NativeModuleException
import nacre.runtime.NativeModuleProvider

// What step 3 writes in the manifest is the full name of this class: com.example.risk.RiskModules
object RiskModules : NativeModuleProvider {
    override fun nativeModules(context: NativeModuleContext): List<NativeModule> {
        val module = NativeModule("risk")

        // Synchronous method: returns a value on the spot
        module.addMethod("sdkVersion") { RiskSdk.version }

        // Synchronous method: throw NativeModuleException when the arguments are wrong, and call() on the JS side throws it
        module.addMethod("setUserId") { args ->
            val userId = args.firstOrNull() as? String
                ?: throw NativeModuleException("TypeError", "setUserId needs a string")
            RiskSdk.setUserId(userId)
        }

        // Asynchronous method: the SDK calls resolve or reject when it is done
        module.addAsyncMethod("collect") { args, promise ->
            val scene = args.firstOrNull() as? String
                ?: throw NativeModuleException("TypeError", "collect needs a scene name")
            RiskSdk.collect(context.application, scene) { token, error ->
                if (error != null) {
                    promise.reject(error)                    // an exception the SDK gives can be handed over as is
                } else {
                    promise.resolve(mapOf("token" to token))
                }
            }
        }

        // Event: declare the name first. After JS calls watch, each callback from the SDK sends an event
        module.addEvent("levelchange")
        module.addMethod("watch") {
            RiskSdk.setLevelListener { level ->
                module.emit("levelchange", mapOf("level" to level))
            }
        }

        return listOf(module)
    }
}
```

A provider can be written as a Kotlin `object` (as above), or as a class, which must have a public constructor with no arguments. When it is an `object`, the runtime uses its single instance; when it is a class, the runtime creates one.

A few rules:

- **Add the methods and events before `nativeModules()` returns.** Calling `addMethod`, `addAsyncMethod` or `addEvent` after the module is registered throws `IllegalStateException`.
- **A synchronous method reports an error by throwing an exception.** Returning `null`, or returning nothing (the last expression is `Unit`), gives `null` on the JS side.
- **Throwing an exception in the handler of an asynchronous method is the same as `reject`.** If an error happens after the handler has returned, call `promise.reject`.
- **Call only one of `resolve` and `reject` of an asynchronous method, and only once.** Later calls are ignored, with a warning in the log. When neither is called and the `promise` is not held on to, the Promise on the JS side is rejected after garbage collection finds it, and when that happens is not certain. So every path must call one.
- **Declare an event name with `addEvent` first.** Sending an event that was not declared is dropped, with a warning in the log; listening for an undeclared name on the JS side does not raise an error, it is just a custom event that native never dispatches. So when a name is misspelled, only the native side has a warning. When the event name is an empty string or starts with `@`, `addEvent` throws `IllegalArgumentException`.
- **A method name is unique within a module**, synchronous and asynchronous counted together. A duplicate or empty name throws `IllegalArgumentException`.
- **A module name must be unique across the whole app.** When two modules use the same name, the one registered later fails to register, with a warning in the log, and the one registered first is not affected. So put the company's or the product's name in the name.

### What a module can get

The `NativeModuleContext` that `nativeModules()` receives exposes:

| Member | What it is |
| --- | --- |
| `application` | The app itself (`android.app.Application`). Give it where the SDK's initialization needs a `Context` |
| `currentActivity` | The activity (an Activity, the unit of one screen of UI on Android) that last came to the foreground and has not been destroyed. When no activity has come to the foreground yet, it is the one being created, so a module called inside JS's `activitycreate` can get it too; when there is no activity it is `null`. Only activities the runtime hands to JS count; activities that a third-party SDK opens itself do not. Read it on the main thread |
| `addOnRequestPermissionsResultListener` / `removeOnRequestPermissionsResultListener` | Subscribe or unsubscribe to runtime permission results forwarded from `NacreActivity.onRequestPermissionsResult` |

When an SDK needs to open its own UI from an activity, use `currentActivity`:

```kotlin
// written inside nativeModules()
module.addAsyncMethod("verify") { _, promise ->
    val activity = context.currentActivity
        ?: throw NativeModuleException("InvalidStateError", "no activity to show the page in")
    RiskSdk.showVerifyPage(activity) { passed -> promise.resolve(passed) }
}
```

## 3. Register

Add a `<meta-data>` to the library's manifest `library/risk/src/main/AndroidManifest.xml`: `android:name` is the provider's full name, and `android:value` is `nacre.module.provider`.

```xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application>
        <meta-data
            android:name="com.example.risk.RiskModules"
            android:value="nacre.module.provider" />
    </application>
</manifest>
```

When the app is built, the library's manifest is merged into the app's manifest, and the app does not need to write any code.

**The first time JS reads `application.nativeModules`**, the runtime looks for these `<meta-data>` in the app's manifest, in alphabetical order of the provider's full name, takes each provider once, calls `nativeModules()` once, and registers the modules returned. All of this happens on the main thread. Before that, no provider is created and no code inside `nativeModules()` runs. So when third-party code is first called is up to JS, for example after the user agrees to the privacy agreement. When an SDK registers components such as a `ContentProvider` in its own manifest, those components are created by the system when the app starts, without waiting for JS.

The package's JS does the same: do not read `application.nativeModules` at the top level of the module, wait until a function is called, as in [step 5](#js-in-the-package).

When there is a problem with a provider, the runtime skips it and writes a warning in the log; the app does not exit, and other providers are registered as usual:

| Situation | Warning in the log |
| --- | --- |
| The class cannot be found, or the class's initialization threw | `could not load the native module provider class <class name>; skipped` |
| The class does not implement `NativeModuleProvider` | `<class name> is named as a native module provider but does not implement nacre.runtime.NativeModuleProvider; skipped` |
| The constructor threw | `the constructor of the native module provider <class name> threw; skipped` |
| It cannot be created (not an `object`, and no public constructor without arguments) | `could not create the native module provider <class name> (it needs to be a Kotlin object or have a public constructor without arguments); skipped` |
| `nativeModules()` threw | `<class name>.nativeModules threw; its modules were not registered` |

Errors such as a missing class (`NoClassDefFoundError`) and a missing `.so` library (`UnsatisfiedLinkError`) are caught in the same way.

## 4. Values, errors and threads

### How values correspond

Arguments, return values and event data can only be the following kinds, and they can nest inside each other:

| JS | What you get in Kotlin | What Kotlin hands back |
| --- | --- | --- |
| `null`, `undefined` | `null` | `null`, or `Unit` |
| `true` / `false` | `Boolean` | `Boolean` |
| Number | `Double` | `Double`, `Int`, `Long`, `Float` |
| String | `String` | `String` |
| Array | `List<Any?>` | `List` |
| Object | `Map<String, Any?>` | `Map`, with `String` keys |
| `ArrayBuffer`, `Uint8Array` and so on | `ByteArray` | `ByteArray` |

Things to note:

- **The number of arguments is not fixed.** However many JS passes, that many are in `args`. Get them with `args.firstOrNull()` and `args.getOrNull(1)`, not `args[1]` directly.
- **A number passed from JS is always a `Double`.** `args[0] as? Int` is always `null`; use `as? Double` first, and `toInt()` if you want an integer.
- **`undefined` does not reach Kotlin either.** As an argument or an array element it becomes `null`; as a member of an object it is the same as the member not being written.
- **When a view such as a `Uint8Array` is passed, only the bytes it can see are passed.**
- **Do not trust the type of an argument.** The JS side may pass any value that can be passed. Check the type first, and throw `NativeModuleException("TypeError", …)` if it is wrong.
- **Other types cannot be handed over.** Returning a `Date`, a `Uri`, or an object of your own class gives a `TypeError` on the JS side, and is not quietly replaced with something else. Convert to a type in the table first (a date to a millisecond timestamp, a `Uri` to a string). `NaN` and infinity cannot be handed over either. A `Long` handed over becomes a JS number, and an integer beyond 2<sup>53</sup> loses precision; to keep it exactly, convert it to a string.
- **Hand large binary data over directly as the result of an asynchronous method.** A form like `promise.resolve(bytes)` does not go through encoding, and the runtime copies the bytes just once. The `ArrayBuffer` JS gets is an independent copy: changing it in JS does not change the `ByteArray` you hold, and the same `ByteArray` can be handed over again and again. When binary data is inside a `Map` or `List`, is the return value of a synchronous method, or is in an event's data, every piece has to be encoded and then decoded once.

### Errors

Use `NativeModuleException` to build an error handed to JS:

```kotlin
throw NativeModuleException("NotLoggedIn", "log in first")
throw NativeModuleException("Rejected", "too many requests", 429)
```

The JS side gets an `Error` whose `name`, `message` and `code` are what is given here. When no error code is given, the error object has no `code` property. When `name` is written as `TypeError` or `RangeError`, the JS side gets an error of that class.

An asynchronous method can also give a name and message directly: `promise.reject("NotLoggedIn", "log in first")`, where the third argument is the error code.

Other exceptions (the system's, the SDK's) can be thrown as they are or handed to `promise.reject(error)`. The `Error` the JS side gets has a `name` that is the exception's class name without the package name (for example `FileNotFoundException`) and a `message` that is the exception's message, an empty string when there is none. When a handler throws such an exception directly, the runtime also writes a warning in the log, with the exception's call stack. When memory runs out (`OutOfMemoryError`), the JS side gets a `RangeError`.

Anything thrown in a handler is caught by the runtime, and the app does not exit. An exception thrown in a background thread you started yourself and not caught cannot be caught by the runtime, and the app exits.

### Threads

- **Handlers are always called on the main thread.** Both synchronous and asynchronous methods.
- **A synchronous method must be fast.** While it runs, JS and the UI both stop and wait for it. Make only things that can be answered right away synchronous methods.
- **Make time-consuming work an asynchronous method, and switch to a background thread yourself in the handler.** The runtime does not switch threads for you.

  ```kotlin
  // top level of the file (needs import java.io.File and java.util.concurrent.Executors)
  private val worker = Executors.newSingleThreadExecutor()

  // written inside nativeModules()
  module.addAsyncMethod("fileSize") { args, promise ->
      val path = args.firstOrNull() as? String
          ?: throw NativeModuleException("TypeError", "fileSize needs a path")
      worker.execute {
          // this is a background thread
          val file = File(path)
          if (file.exists()) {
              promise.resolve(file.length())
          } else {
              promise.reject("NotFound", "no such file")
          }
      }
  }
  ```

- **`resolve`, `reject` and `emit` can be called on any thread.** The runtime takes care of sending the result back to the main thread where JS runs.
- **An event is received one turn later on the JS side**, as a `CustomEvent` whose `detail` is the second argument of `emit`, or `null` when it is not given.
- **Events sent one after another on the same thread are received by JS in the same order.** For events sent from different threads, the order is not guaranteed.
- **An event nobody is listening to on the JS side is not sent over, and is not kept.**
- **When the event's data cannot be handed over, the event is dropped**, with a warning in the log.

## 5. Make it a package

### Build the library

In `library/` run:

```bash
./gradlew :risk:publishReleasePublicationToPackageRepository
```

**Effect**: the package's `maven/` gains `com/example/risk/1.0.0/`, which holds `risk-1.0.0.aar` and the `.pom` and `.module` files that describe it. The third-party SDK is not in it; the `.pom` records its coordinates, and the generated app project fetches it by those coordinates, see [step 6](#6-bring-in-third-party-sdks).

After you change the Kotlin code, run it again.

### The manifest `nacre-android.json`

```json
{
  "capability": "risk",
  "requires": { "runtimeVersion": "0.2.0" },
  "dependency": "com.example:risk:1.0.0",
  "maven": "maven"
}
```

| Entry | Required | Meaning |
| --- | --- | --- |
| `capability` | Yes | The name of this package. Only with this entry does project generation treat the package as one that carries native code |
| `requires.runtimeVersion` | Yes | Which runtime version this library was compiled against, the version written in `compileOnly` in step 1. When it differs from the version of `@nacrejs/android` the project installed, project generation reports an error |
| `dependency` | Yes | The library's coordinates `group:name:version`, the same as written in `publishing` in step 1. The generated project adds it to the app's dependencies |
| `maven` | No | The local Maven repository inside the package, written as a path relative to the package directory. The generated project fetches the library from here |
| `repositories` | No | Other Maven repositories to use, a list of URLs starting with `https://`, see [step 6](#6-bring-in-third-party-sdks) |

When neither `maven` nor `repositories` is written, the library is fetched from Google's repository and Maven Central.

A package can also carry the iOS manifest `nacre-ios.json`, and each of the two platforms recognizes its own. For how to write an iOS module, see [Writing your own native module](https://nacrejs.github.io/nacre/ios/guides/native-modules) in the iOS documentation.

### JS in the package

It is recommended to wrap the module's methods in functions and export those. That way people who use the package do not need to know the module name and method names, and arguments and return values have types too.

```js
// index.js
const native = () => application.nativeModules.get('risk');

/** @returns {string} */
export function sdkVersion() {
  return /** @type {string} */ (native().call('sdkVersion'));
}

/** @param {string} userId */
export function setUserId(userId) {
  native().call('setUserId', userId);
}

/**
 * @param {string} scene
 * @returns {Promise<{ token: string }>}
 */
export function collect(scene) {
  return /** @type {Promise<{ token: string }>} */ (native().callAsync('collect', scene));
}

/**
 * Starts listening for changes of the risk level. Returns a function that stops listening when called.
 * @param {(level: number) => void} listener
 */
export function onLevelChange(listener) {
  const module = native();
  /** @param {CustomEvent} event */
  const handler = (event) => {
    const detail = /** @type {{ level: number }} */ (event.detail);
    listener(detail.level);
  };
  module.addEventListener('levelchange', handler);
  module.call('watch');
  return () => module.removeEventListener('levelchange', handler);
}
```

This is ordinary npm package code, bundled into the app by the bundler of the project that uses it. All it can use is public APIs such as `application.nativeModules`. `application.nativeModules` is read only inside the functions, so merely importing this package does not make the provider get created.

In `package.json`, use `exports` to point to the entry, and `files` to list the files published with the package:

```json
{
  "name": "@example/risk",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    ".": { "types": "./index.d.ts", "default": "./index.js" }
  },
  "files": ["index.js", "index.d.ts", "nacre-android.json", "maven"],
  "peerDependencies": { "@nacrejs/types": "*" },
  "devDependencies": { "@nacrejs/android": "0.2.0" }
}
```

- Write `exports`, not just `main`: a Nacre project's bundling configuration is `--platform=neutral`, and under this configuration the bundler does not read `main`.
- `files` must include `maven`. `library/` and `node_modules/` do not need to be published.

### Use it in a project

```bash
npm install @example/risk
```

After installing, regenerate `android/` and rebuild (following [Building an Android app](your-own-app.md), run `npm start`: it notices the new package and generates again on its own). Generation prints one more line:

```
Native modules: @example/risk
```

Then in JS:

```js
import { collect, onLevelChange, sdkVersion } from '@example/risk';

console.log('SDK version', sdkVersion());

const stop = onLevelChange((level) => {
  console.log('Risk level became', level);
});

collect('login').then(
  (result) => { console.log('Got token', result.token); },
  (/** @type {NativeModuleError} */ err) => { console.log('Collection failed', err.name, err.message); },
);
```

**Effect**: the console prints the SDK's version number; when collection finishes it prints the token, and when it fails it prints the error's name and message; each time the risk level changes it prints a line. After `stop()` is called, levels are no longer printed (`RiskSdk` is imaginary).

Only packages the project **directly depends on** are brought into the project: those written in `dependencies` or `devDependencies` in the project's `package.json`. If a package is brought in by another package, its library is not added to the app.

## 6. Bring in third-party SDKs

### The SDK is in Google's repository or Maven Central

Writing `implementation("the SDK's coordinates")` in `dependencies` in step 1 is enough. The `.pom` that is built records this dependency, the generated app project fetches it from Google's repository and Maven Central, and nothing more needs to be written in the manifest.

### The SDK is in its own Maven repository

When the SDK's integration documentation says "add the following repository to the project", this repository has to be written in two places:

- In step 1, add a `maven { url = uri("the repository's URL") }` inside `dependencyResolutionManagement` in `library/settings.gradle.kts`, used when compiling the library.
- Write the same URL in `repositories` of the manifest, used when the generated app project fetches libraries:

  ```json
  {
    "capability": "risk",
    "requires": { "runtimeVersion": "0.2.0" },
    "dependency": "com.example:risk:1.0.0",
    "maven": "maven",
    "repositories": ["https://maven.example.com/releases"]
  }
  ```

The generated app project looks for libraries in this order: the `@nacrejs/android` package; the `maven` and `repositories` of each module package, sorted by package name; Google's repository; Maven Central.

### The SDK only gives an `.aar` file

Give it coordinates, put it in the package's `maven/` together with the `.pom` file that describes it, and write those coordinates in `dependencies` in step 1. The generated app project fetches it from the package's `maven/`.

### When building a Release package

When the generated app project builds a Release package, it uses R8 (Android's code shrinking tool) to remove code that is not used, without changing class names and method names. The provider class is already kept by the runtime, so you do not need to write a rule for it. For classes the SDK looks up by name through reflection, when the SDK's library does not carry keep rules, write them in the library's `consumer-rules.pro`, and add the line `consumerProguardFiles("consumer-rules.pro")` in `defaultConfig` in `library/risk/build.gradle.kts`, so the rules go into the app with the library.

### Permissions the SDK needs

Permissions an SDK declares in its own manifest are merged into the app along with the manifest. Permissions the app itself must declare go in `permissions` in `nacre.config.json`, see [Configuring the app](project-config.md#declaring-permissions).

## Errors at generation

When generating `android/`, `nacre generate` looks at each package the project directly depends on. Only a package that has `nacre-android.json` in its root with `capability` in it is treated as a module package; others are skipped. On an error it stops without touching any file, and the error starts with `nacre:`:

| Situation | Error |
| --- | --- |
| A package written in `package.json` but not installed | `dependency <package name> is not installed. Run npm install in the project first` |
| `capability` is not a non-empty string | `<package name>: "capability" in nacre-android.json must be a non-empty string` |
| `requires.runtimeVersion` is not written | `<package name>: nacre-android.json must have requires.runtimeVersion, the version of the runtime its library is compiled against` |
| The version differs from the installed runtime | `<package name> needs runtime <the version it wrote>, but the installed @nacrejs/android is <the installed version>` |
| `dependency` is not coordinates | `<package name>: "dependency" in nacre-android.json must be Maven coordinates group:name:version, such as "com.example:risk:1.0.0"` |
| `maven` is an absolute path, or points outside the package | `<package name>: "maven" in nacre-android.json must be a directory inside the package` |
| The directory `maven` points to does not exist | `<package name>: the Maven repository <directory>/ named in nacre-android.json is missing from <package directory>. The package is incomplete; reinstall it` |
| `repositories` is not a list of `https://` URLs | `<package name>: "repositories" in nacre-android.json must be a list of https:// URLs` |
| Two packages bring the same library (same `group:name`) | `<package name> and <package name> both bring <group:name>` |

When the versions differ, upgrade the module package or `@nacrejs/android` so both sides are the same.

## When a module does not show up

When `application.nativeModules.get('risk')` in JS throws `nativeModules.get: no native module named "risk"; registered modules: …`, the end of the error lists the modules already registered, or `none` when there are none. Check in this order:

1. **Is the package installed.** The package must be in `dependencies` or `devDependencies` in the project's `package.json`, with `nacre-android.json` in its root and `capability` in it. The `Native modules:` line printed when generating `android/` should include this package's name.
2. **Did you regenerate and rebuild.** After installing a package, regenerate `android/`, then rebuild and reinstall the app.
3. **Is the name in the manifest right.** The `android:name` of `<meta-data>` is the provider's full name (with the package name), and `android:value` is `nacre.module.provider`.
4. **Look at the warnings in the log.** All module-related warnings start with `native module warning:`, under the tag `Nacre`:

   ```bash
   adb logcat -v raw -s Nacre
   ```

   When a provider was not created, the warning gives the reason, see the table in [step 3](#3-register). When a name is taken, there is a line `a module named "risk" is already registered; the second one was not registered`.

## See also

- [`application.nativeModules`](../api/native-modules.md): the full description of the JS side
- [`NativeModule`](../api/native-module.md): the methods and events of a module
- [Call native modules from JS](call-native-modules.md): call modules that are already installed, in the app
- [Building an Android app](your-own-app.md): generate the project, build, look at the log
