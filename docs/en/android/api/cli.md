---
type: concept
---

# CLI reference

`nacre` is the command that `@nacrejs/cli` provides. It creates new projects, generates the Android project from `nacre.config.json`, builds the app and runs it on a phone or an emulator, and checks what this computer is missing. It is installed in the project's `devDependencies` and is called in the project with `npx nacre`, or from npm scripts (in a project made by `nacre create`, `npm start` is `nacre run`).

Day-to-day usage is two steps: create the project once with `nacre create`, then run `npm start` (`nacre run`). When `android/` is missing or `nacre.config.json`, icons, assets, or native modules changed, `nacre run` invokes `nacre generate` automatically; otherwise it copies only the JS entry before building and installing. Call `npx nacre generate` directly only when you want the generated `android/` directory without running Debug (for example, before opening Android Studio or building a Release APK with Gradle).

| Command | What it does |
| --- | --- |
| [`nacre create <dir>`](#nacre-create) | Creates a new project and installs its dependencies |
| [`nacre run [dir]`](#nacre-run) | Builds the app, installs and runs it on a phone or an emulator, and shows its output in the terminal |
| [`nacre generate [dir]`](#nacre-generate) | Generates `android/` from `nacre.config.json` |
| [`nacre doctor [dir]`](#nacre-doctor) | Checks whether everything building and running needs is there, and how to get what is missing |

`[dir]` is the project's directory; without it, the current directory is used. `nacre --help` lists the commands, `nacre <command> --help` lists the options of one command, and `nacre --version` prints the version.

On an error the command prints one line starting with `nacre:` and exits with code 1.

## nacre create

```
nacre create <dir> [--platform ios|android] [--name <name>] [--id <id>] [--no-install]
```

Creates a new project in `<dir>`, then runs `npm install` in it (unless `--no-install` is passed). `<dir>` must not exist yet, or must be empty (a directory with only `.git` counts as empty); `.` is the current directory.

| Option | Meaning |
| --- | --- |
| `--platform` | The app's platform, `ios` or `android`. In a terminal the command asks when it is left out; outside a terminal (in a script, for example) it is required |
| `--name` | The `name` written to `nacre.config.json`. Defaults to one made from the directory name: `my-shop` gives `MyShop` |
| `--id` | The package name (`applicationId`). Defaults to `com.example.` followed by the name in lowercase: `com.example.myshop` |
| `--no-install` | Only writes the files, without running `npm install` |

Because packages are published on GitHub Releases rather than npm, pass `--no-install` to scaffold the project first and then install the three `.tgz` packages from the release:

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create shop --platform android --no-install
cd shop
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

**Effect**: `shop/` is created with its dependencies installed, and the terminal shows:

```
Created shop: Android app "Shop", com.example.shop
Running npm install...
…
Next:
  cd shop && npm start

npm start runs nacre run: it builds the app, runs it in an Android emulator or phone and shows its log here.
Edit main.js and run it again.
```

The new project contains:

| File | Contents |
| --- | --- |
| `main.js` | All of the app's code: a title and a button that counts taps |
| `nacre.config.json` | `platform`, `name`, `applicationId`, the icon's background color and the launch screen's background color; see [Configuring the app](../guides/project-config.md) |
| `package.json` | The dependencies and two scripts: `npm start` (`nacre run`) and `npm run check` (type checking) |
| `tsconfig.json` | The type-checking settings, which check `main.js` |
| `icon-foreground.png` | The foreground of the app icon, a 432×432-pixel PNG. Replace it with your own image under the same file name |
| `.gitignore` | Keeps `node_modules/` and the generated `android/` out of version control |

In `package.json`, `@nacrejs/cli`, `@nacrejs/android` and `@nacrejs/types` are set to the exact version of this `@nacrejs/cli`. These packages are always released together at one version, and the command, the runtime and the types of one version are tested together. When upgrading, replace all three with the matching Release `.tgz` packages together.

### Invalid values

Nothing is written, and the command reports:

| Case | Error |
| --- | --- |
| The directory is not empty | `nacre: /Users/me/shop is not empty; nacre create needs a new or empty directory` |
| Not in a terminal, and no `--platform` | `nacre: --platform must be "ios" or "android"` |
| `--id` is not a valid package name | `nacre: --id: applicationId "shop" is not a valid package name: it needs at least two segments separated by dots, each starting with a letter and using only letters, digits and _, e.g. "com.example.shop"` |

When `npm install` fails (with no network connection, for example), the project files are already written, and the error gives the commands to continue with:

```
nacre: npm install failed in shop. The project files are there; run cd shop && npm install && npm start to try again
```

## nacre run

```
nacre run [dir] [--target <device>]
```

Builds the Debug version of the app, installs it on a connected phone or an emulator and runs it, with the app's output in this terminal. Press Ctrl+C to stop.

It does these things in order:

1. Checks the project: `nacre.config.json`, the [JS entry](#js-entry), whether `@nacrejs/android` is installed, and where the Android SDK is.
2. Picks a device; see [Which device](#which-device).
3. Generates `android/` again when it is missing or out of date; otherwise only copies the JS entry into it. See [When android/ is generated again](#when-android-is-generated-again).
4. If the device picked is an emulator that is not running, starts it and waits until it has booted.
5. Builds with Gradle.
6. Installs the app, stops the copy that is running, and launches it.

```bash
npm start
```

**Effect**: the first run generates `android/` and builds, which takes a few minutes (Gradle and the build tools are downloaded); later runs only build what changed. The terminal shows:

```
Generating android/ (not generated yet)
Generated android (runtime: framework)
JS entry: main.js -> android/app/src/main/assets/main.js
Building the Debug APK...
…
BUILD SUCCESSFUL in …
Installing on 19151FDF600DRW (Pixel 6, arm64-v8a, armeabi-v7a, armeabi, API 37)...
Performing Streamed Install
Success
Running com.example.shop on 19151FDF600DRW (Pixel 6, arm64-v8a, armeabi-v7a, armeabi, API 37) (Ctrl+C to stop)
--------- beginning of main
Hello from Nacre
```

The phone shows "Hello, Nacre" and a blue button in the middle of the screen; tapping the button changes the title to "Tapped once" and adds a line `tapped 1` in the terminal. The terminal shows what the app logs under the tag `Nacre`: the output of `console.log()`, `console.warn()` and `console.error()`.

When the phone is locked, the app is still installed and launched, but the lock screen covers it until the phone is unlocked.

After changing `main.js`, press Ctrl+C and run `npm start` again. The JS is built into the APK, so every change means building and installing again.

`nacre run` only builds the Debug version. To build a Release package for publishing, see [Building an Android app](../guides/your-own-app.md#building-a-release-package).

### Which device

The device must be able to run the runtime: its CPU architecture is arm64-v8a, and its Android version is not lower than the app's minimum (`minSdk` in `nacre.config.json`, 30 by default, which is Android 11). Devices are the phones and running emulators that `adb devices` lists, and the emulators set up on the computer (AVDs, Android Virtual Devices: an emulator's configuration, recording which phone it emulates and which system image it uses).

| Case | Which one is used |
| --- | --- |
| Only one of the connected devices fits | That one |
| Several fit | In a terminal, they are listed for you to choose from; outside a terminal, the command stops, lists them and asks for one with `--target` |
| None is connected | The first AVD that fits is started |
| No AVD fits either | The command stops, lists the devices and AVDs it saw with why each cannot be used, and says how to set one up |

`--target` picks one, by the serial number `adb devices` lists or by AVD name:

```bash
npx nacre run --target Pixel_9_API_37
```

A phone that is connected but has not yet allowed this computer to debug it does not fit. When `nacre run` and `nacre doctor` list devices, that phone's line says what to do:

```
19151FDF600DRW: unauthorized: unlock the phone and allow USB debugging in the prompt on its screen
```

A computer without an arm64 chip (a Mac with an Intel chip, most Linux computers) cannot run arm64-v8a emulators, so only phones can be used.

An emulator that was started keeps running after the command ends, and the next `nacre run` uses it directly.

### When android/ is generated again

`nacre run` keeps a record in `android/` of what the project looked like when it was last generated. When any of these changes, it generates `android/` again and says in the terminal why:

- `nacre.config.json`
- The versions of the installed `@nacrejs/android` and native module packages, or a native module package installed or removed
- `icon-foreground.png`, `icon-background.png`, `icon-monochrome.png`, `launch.png`
- The files in `assets/`
- The version of `@nacrejs/cli`

When only the JS changed, nothing is generated: the JS entry is copied into `android/` and the terminal shows `android/ is up to date`.

## nacre generate

```
nacre generate [dir]
```

Generates `android/` from `nacre.config.json` and the installed packages: the host shell, the Gradle project, resources, the app icon, the launch screen and the [JS entry](#js-entry). `nacre run` calls it when needed; call it directly to fit generating into your own workflow, or to open the project in Android Studio.

```bash
npx nacre generate
```

**Effect**: `android/` appears in the project, and the terminal shows:

```
Generated android (runtime: framework)
JS entry: main.js -> android/app/src/main/assets/main.js
Next: nacre run, or ./gradlew assembleDebug in android
```

Before generating, it checks all of the configuration, the icons and the installed packages. If anything is wrong it stops with an error and leaves every file as it was. The errors are listed in [Errors for invalid configuration](../guides/project-config.md#errors-for-invalid-configuration) in Configuring the app.

The whole `android/` directory is generated: anything edited by hand is overwritten the next time, and it can be deleted and generated again at any time. It does not go into version control.

## nacre doctor

```
nacre doctor [dir] [--runtime=source]
```

Checks what building and running the project needs: Node, the project's configuration and JS entry, the installed `@nacrejs/android`, the JDK, the Android SDK and its SDK Platform, `adb`, and the devices and AVDs that can run the app. When the directory has no `nacre.config.json`, it checks what both platforms need; outside a project directory you can run `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor`.

Each check is one line: `✓` means it is there; `✗` means it is missing and building or running would fail, with how to get it in the indented lines below; `!` is worth knowing but does not stop the app from running, such as a connected device that cannot run the app. The exit code is 1 when there is a `✗`.

```bash
npx nacre doctor
```

**Effect** (with one phone connected and no emulator installed):

```
Checking /Users/me/shop

General
  ✓ Node.js 22.12.0
  ✓ nacre.config.json: Android app "Shop"
  ✓ JS entry main.js
  ✓ @nacrejs/android 0.2.0

Android
  ✓ JDK 21.0.13.1 (JAVA_HOME)
  ✓ Android SDK /opt/homebrew/share/android-commandlinetools (ANDROID_HOME)
  ✓ Android SDK Platform android-37
  ✓ adb
  ✓ 19151FDF600DRW (Pixel 6, arm64-v8a, armeabi-v7a, armeabi, API 37)
  ! Android Emulator: not installed, so only connected phones can be used
      sdkmanager "emulator"

No problems found.
```

Building an Android app takes JDK 17 or later, an Android SDK with SDK Platform 37 and the platform tools (the environment variable `ANDROID_HOME` points to it; when it is not set, `~/Library/Android/sdk`, where Android Studio installs it, is used on macOS), and Node 20 or later. Gradle uses the JDK in `JAVA_HOME`, or the `java` on `PATH` when it is not set.

`--runtime=source` also checks for NDK 29.0.14206865. It is only used when building from the runtime source in the Nacre repository, which apps don't need.

## JS entry

The app's JS is one file, which `nacre generate` and `nacre run` copy into the app as it is. By default it is `main.js` in the project's root directory; with a bundler, set `entry` in `nacre.config.json` to the file the bundler writes:

```json
{
  "platform": "android",
  "name": "Shop",
  "applicationId": "com.example.shop",
  "entry": "dist/main.js"
}
```

**Effect**: generating copies `dist/main.js`, and the terminal shows `JS entry: dist/main.js -> android/app/src/main/assets/main.js`.

`entry` is a path relative to the project directory. It must be inside the project directory and cannot point into `android/`. When the file does not exist, `nacre run` and `nacre generate` stop:

```
nacre: cannot find JS entry dist/main.js in /Users/me/shop. Run your bundler first, or fix "entry" in nacre.config.json
```

### Using a bundler

When one file is not enough, or you use packages from npm or write TypeScript, combine everything into one file with a bundler and point `entry` at its output. The command does not bundle for you: bundle first, then `nacre run`. With esbuild, the scripts in `package.json` look like this:

```json
{
  "scripts": {
    "build": "esbuild src/main.js --bundle --format=iife --platform=neutral --charset=utf8 --outfile=dist/main.js",
    "start": "npm run build && nacre run"
  }
}
```

**Effect**: `npm start` first bundles the code under `src/` into `dist/main.js`, then builds and runs the app.

The bundler's options have four requirements:

| Option | Why |
| --- | --- |
| `--format=iife` | The runtime runs the JS entry as a classic script, where ES module `import` and `export` are syntax errors |
| `--platform=neutral` | Keeps the bundler from injecting Node polyfills such as `process` and `Buffer`, which the runtime does not have |
| No `--minify` | Line numbers in errors are line numbers in the bundle, which you match by reading it; minified, they can't be matched |
| `--charset=utf8` | Keeps non-ASCII text as it is in the bundle; escape sequences can't be read |

Other bundlers work too, as long as they meet these four requirements.

## See also

- [Building an Android app](../guides/your-own-app.md): from `nacre create` to building a Release package
- [Configuring the app](../guides/project-config.md): every key in `nacre.config.json`, icons, the launch screen
- [Write your own native module](../guides/native-modules.md): a native module package is in the generated project only when it is installed
