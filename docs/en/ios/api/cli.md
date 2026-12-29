---
type: concept
---

# CLI reference

`nacre` is the command that `@nacrejs/cli` provides. It creates new projects, generates the iOS project from `nacre.config.json`, builds and runs the app in the iOS simulator, and checks what this computer is missing. It is installed in the project's `devDependencies` and is called in the project with `npx nacre`, or from npm scripts (in a project made by `nacre create`, `npm start` is `nacre run`).

Day-to-day usage is two steps: create the project once with `nacre create`, then run `npm start` (`nacre run`). When `ios/` is missing or `nacre.config.json`, icons, assets, or capability packages changed, `nacre run` invokes `nacre generate` automatically; otherwise it copies only the JS entry before building and launching. Call `npx nacre generate` directly only when you want the generated Xcode project without running in the simulator (for example, before running on a real device in Xcode).

| Command | What it does |
| --- | --- |
| [`nacre create <dir>`](#nacre-create) | Creates a new project and installs its dependencies |
| [`nacre run [dir]`](#nacre-run) | Builds the app, runs it in the iOS simulator, and shows its output in the terminal |
| [`nacre generate [dir]`](#nacre-generate) | Generates `ios/` from `nacre.config.json` |
| [`nacre doctor [dir]`](#nacre-doctor) | Checks whether everything building and running needs is there, and how to get what is missing |

`[dir]` is the project's directory; without it, the current directory is used. `nacre --help` lists the commands, `nacre <command> --help` lists the options of one command, and `nacre --version` prints the version.

On an error the command prints one line starting with `nacre:` and exits with code 1.

## nacre create

```
nacre create <dir> [--platform ios|android] [--name <name>] [--id <id>] [--no-install]
```

Creates a new project in `<dir>`, then runs `npm install` in it. `<dir>` must not exist yet, or must be empty (a directory with only `.git` counts as empty); `.` is the current directory.

| Option | Meaning |
| --- | --- |
| `--platform` | The app's platform, `ios` or `android`. In a terminal the command asks when it is left out; outside a terminal (in a script, for example) it is required |
| `--name` | The `name` written to `nacre.config.json`. Defaults to one made from the directory name: `my-shop` gives `MyShop` |
| `--id` | The bundle ID (`bundleId`). Defaults to `com.example.` followed by the name in lowercase: `com.example.myshop` |
| `--no-install` | Only writes the files, without running `npm install` |

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  nacre create my-app --platform ios --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-ios-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

Because `@nacrejs/*` packages are distributed on GitHub Releases rather than npm, pass `--no-install` and install the `.tgz` packages from the release (`npm install -D ...` also resolves `typescript` from npm via `package.json`).

**Effect**: `my-app/` is created with its dependencies installed; when `nacre create` finishes, the terminal shows:

```
Created my-app: iOS app "MyApp", com.example.myapp

Next:
  cd my-app && npm install && npm start

npm start runs nacre run: it builds the app, runs it in the iOS simulator and shows its log here.
Edit main.js and run it again.
```

The new project contains:

| File | Contents |
| --- | --- |
| `main.js` | All of the app's code: a window, a title and a button that counts taps |
| `nacre.config.json` | `platform`, `name`, `bundleId` and the launch screen's background color; see [Configuring the app](../guides/project-config.md) |
| `package.json` | The dependencies and two scripts: `npm start` (`nacre run`) and `npm run check` (type checking) |
| `tsconfig.json` | The type-checking settings, which check `main.js` |
| `icon.png` | The app icon, a 1024×1024-pixel PNG. Replace it with your own image under the same file name |
| `.gitignore` | Keeps `node_modules/` and the generated `ios/` out of version control |

In `package.json`, `@nacrejs/cli`, `@nacrejs/ios` and `@nacrejs/types` are set to exactly the version of this `@nacrejs/cli`. These packages are always released together at one version, and the command, the runtime and the types of one version are tested together. Upgrade all three together by running `npm install -D` with the matching release `.tgz` URLs.

### Invalid values

Nothing is written, and the command reports:

| Case | Error |
| --- | --- |
| The directory is not empty | `nacre: /Users/me/my-app is not empty; nacre create needs a new or empty directory` |
| Not in a terminal, and no `--platform` | `nacre: --platform must be "ios" or "android"` |
| `--id` is not a valid bundle ID | `nacre: --id "shop" is not a valid bundle ID: it needs two or more parts separated by dots, each made of letters, digits and -, e.g. "com.example.shop"` |

When `npm install` fails (with no network connection, for example), the project files are already written, and the error gives the commands to continue with:

```
nacre: npm install failed in my-app. The project files are there; run cd my-app && npm install && npm start to try again
```

## nacre run

```
nacre run [dir] [--target <simulator>]
```

Builds the Debug version of the app, installs it in the iOS simulator and runs it, with the app's output in this terminal. Press Ctrl+C to stop.

It does these things in order:

1. Checks the project: `nacre.config.json`, the [JS entry](#js-entry), and whether `@nacrejs/ios` is installed.
2. Picks a simulator; see [Which simulator](#which-simulator).
3. Generates `ios/` again when it is missing or out of date; otherwise only copies the JS entry into it. See [When ios/ is generated again](#when-ios-is-generated-again).
4. Builds.
5. Boots the simulator if it is not running, and opens the simulator's window.
6. Installs the app, stops the copy that is running, and launches it.

```bash
npm start
```

**Effect**: the first run generates `ios/` and builds, which takes a minute or two; later runs only build what changed. The terminal shows:

```
Generating ios/ (not generated yet)
…
Building for iPhone 17 (iOS 26.0)...
Booting iPhone 17 (iOS 26.0)...
Running com.example.myapp on iPhone 17 (iOS 26.0) (Ctrl+C to stop)
[nacre] Nacre 0.2.0, V8 14.9.207.39 initialized in …
[nacre] builtin script ready in … (61 parts)
[nacre] main.js finished in …
Hello from Nacre
```

The simulator shows "Hello, Nacre" and a button; tapping the button adds a line `tapped 1` in the terminal.

When the simulator isn't running, `nacre run` boots it first. The first boot of a newly created simulator is slow: more than ten minutes in one measurement. Later boots are quick.

After changing `main.js`, press Ctrl+C and run `npm start` again. The JS is built into the app bundle, so every change means building and installing again.

`nacre run` only runs the Debug version, in the simulator. To install on a real device or build for release, open `ios/<name>.xcodeproj` in Xcode; see [Building your own app](../guides/your-own-app.md#installing-on-a-real-device).

### Which simulator

The app runs only in iPhone simulators whose iOS version is not lower than the app's minimum (`deploymentTarget` in `nacre.config.json`, 18 by default). Among the simulators that fit, one that is already running comes first; when none is running, the first one Xcode lists is used.

`--target` picks one, by simulator name or UDID:

```bash
npx nacre run --target "iPhone 17 Pro"
```

When no simulator fits, the command says where to get one:

```
nacre: no iPhone simulator with iOS 18 or later. Add an iPhone simulator in Xcode: install the iOS 18 simulator in Xcode > Settings > Components if it is not there, then add an iPhone in Window > Devices and Simulators
```

### When ios/ is generated again

`nacre run` keeps a record in `ios/` of what the project looked like when it was last generated. When any of these changes, it generates `ios/` again and says in the terminal why:

- `nacre.config.json`
- The versions of the installed `@nacrejs/ios` and capability packages, or a capability package installed or removed
- `icon.png`, `icon.icon`, `launch.png`, `launch.storyboard`
- The files in `assets/`
- The version of `@nacrejs/cli`

When only the JS changed, nothing is generated: the JS entry is copied into `ios/` and the terminal shows `ios/ is up to date`.

## nacre generate

```
nacre generate [dir] [--no-xcodegen]
```

Generates `ios/` from `nacre.config.json` and the installed packages: the host shell, the project description, resources, the app icon, the launch screen and the [JS entry](#js-entry). It then turns the project description into the Xcode project `ios/<name>.xcodeproj` with [XcodeGen](https://github.com/yonaskolb/XcodeGen). `nacre run` calls it when needed; call it directly to fit generating into your own workflow, or when you only want the Xcode project.

```bash
npx nacre generate
```

**Effect**: `ios/` appears in the project, and the last lines in the terminal are:

```
Generated ios (runtime: framework)
Capability packages: none (core only)
JS entry: main.js -> ios/JS/main.js
Next: nacre run, or open ios/MyApp.xcodeproj in Xcode
```

Before generating, it checks all of the configuration, the icons and the installed packages. If anything is wrong it stops with an error and leaves every file as it was. The errors are listed in [Configuring the app](../guides/project-config.md).

The whole `ios/` directory is generated: anything edited by hand is overwritten the next time, and it can be deleted and generated again at any time. It does not go into version control.

`--no-xcodegen` only writes the project description `ios/project.yml`, without calling XcodeGen. When XcodeGen is not installed, `nacre generate` stops and suggests `brew install xcodegen`.

## nacre doctor

```
nacre doctor [dir]
```

Checks what building and running the project needs: Node, the project's configuration and JS entry, the installed `@nacrejs/ios`, the Mac's chip, Xcode, XcodeGen and a usable iPhone simulator. When the directory has no `nacre.config.json`, it checks what both platforms need.

Each check is one line: `✓` means it is there; `✗` means it is missing and building or running would fail, with how to get it in the indented lines below; `!` is worth knowing but does not stop the app from running. The exit code is 1 when there is a `✗`.

```bash
npx nacre doctor
```

Outside a project (when `@nacrejs/cli` is not installed yet), run `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor`.

**Effect** (on a Mac with no simulator created yet):

```
Checking /Users/me/my-app

General
  ✓ Node.js 22.12.0
  ✓ nacre.config.json: iOS app "MyApp"
  ✓ JS entry main.js
  ✓ @nacrejs/ios 0.2.0

iOS
  ✓ Apple Silicon Mac
  ✓ Xcode 27.2 (/Applications/Xcode.app/Contents/Developer)
  ✓ XcodeGen 2.46.0
  ✗ No iPhone simulator with iOS 18 or later
      Install the iOS 18 simulator in Xcode > Settings > Components if it is not there,
      then add an iPhone in Window > Devices and Simulators

1 problem found: see the ✗ lines above.
```

Building an iOS app takes a Mac with an Apple Silicon chip, Xcode 26 or later, XcodeGen, and Node 20 or later.

## JS entry

The app's JS is one file, which `nacre generate` and `nacre run` copy into the app as it is. By default it is `main.js` in the project's root directory; with a bundler, set `entry` in `nacre.config.json` to the file the bundler writes:

```json
{
  "platform": "ios",
  "name": "MyApp",
  "bundleId": "com.example.myapp",
  "entry": "dist/main.js"
}
```

**Effect**: generating copies `dist/main.js`, and the terminal shows `JS entry: dist/main.js -> ios/JS/main.js`.

`entry` is a path relative to the project directory. It must be inside the project directory and cannot point into `ios/`. When the file does not exist, `nacre run` and `nacre generate` stop:

```
nacre: cannot find JS entry dist/main.js in /Users/me/my-app. Run your bundler first, or fix "entry" in nacre.config.json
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

- [Building your own app](../guides/your-own-app.md): from `nacre create` to installing on a real device
- [Configuring the app](../guides/project-config.md): every key in `nacre.config.json`, icons, the launch screen
- [Core and capability packages](capabilities.md): a capability package is in the generated project only when it is installed
