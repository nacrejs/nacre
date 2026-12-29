# `@nacrejs/cli`

The command-line tool for [Nacre](https://nacrejs.github.io/nacre/), a JavaScript runtime for iOS, Android, and macOS apps. The command is `nacre`: it creates a project, generates its `ios/`, `android/`, or `macos/` folder, builds and runs the app, and checks what this computer is missing.

[Documentation](https://nacrejs.github.io/nacre/) · [中文文档](https://nacrejs.github.io/nacre/zh/)

## Get started

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform ios --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-ios-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
npm start
```

**Effect**: `create --no-install` scaffolds `my-app/`, `npm install -D` installs the packages from [GitHub Releases](https://github.com/nacrejs/nacre/releases/tag/v0.2.0), and `npm start` (`nacre run`) builds the app, runs it in the iOS simulator and shows its log in the terminal. Use `--platform android` with `nacrejs-android-0.2.0.tgz` for an Android app (runs on a connected phone, or starts an emulator), or `--platform macos` with `nacrejs-macos-0.2.0.tgz` for a macOS app. The app is all in `main.js`: edit it and run `npm start` again.

If something is missing (Xcode, XcodeGen, a JDK, the Android SDK, a simulator or emulator), `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor` lists it and says how to install it.

## Commands

| Command | What it does |
| --- | --- |
| `nacre create <dir> [--platform ios\|android\|macos] [--name <name>] [--id <id>] [--no-install]` | Creates a project in a new or empty directory and runs `npm install` in it |
| `nacre run [dir] [--target <id>]` | Builds the Debug app and runs it in the iOS simulator, on an Android phone or emulator, or as a macOS app, with its log in the terminal. Generates `ios/`, `android/`, or `macos/` first when it is missing or out of date |
| `nacre generate [dir] [--no-xcodegen] [--runtime=framework\|source] [--runtime-path=<dir>]` | Generates `ios/`, `android/`, or `macos/` from `nacre.config.json` and copies the JS entry and `assets/` into it |
| `nacre doctor [dir] [--runtime=source]` | Checks Node, the project, and what building and running needs on each platform |

`[dir]` is the project directory, the current directory by default. `nacre <command> --help` lists a command's options. Every option is described in the CLI reference for [iOS](https://nacrejs.github.io/nacre/ios/api/cli) and for [Android](https://nacrejs.github.io/nacre/android/api/cli).

The command takes everything it puts into `ios/` from [`@nacrejs/ios`](https://github.com/nacrejs/nacre/tree/main/packages/ios), everything it puts into `android/` from [`@nacrejs/android`](https://github.com/nacrejs/nacre/tree/main/packages/android), and everything it puts into `macos/` from [`@nacrejs/macos`](https://github.com/nacrejs/nacre/tree/main/packages/macos), installed in the project. A project made by `nacre create` uses the command, its platform's package and [`@nacrejs/types`](https://github.com/nacrejs/nacre/tree/main/packages/types) at the same version.

## The project

The project's settings (platform, name, bundle ID or application ID, languages, permissions, app icon, launch screen) are in `nacre.config.json`. Its `platform`, `"ios"`, `"android"`, or `"macos"`, is required: it tells the command which folder to generate. See Configuring the app for [iOS](https://nacrejs.github.io/nacre/ios/guides/project-config) and for [Android](https://nacrejs.github.io/nacre/android/guides/project-config).

The app's JS is one file, `main.js` by default. To bundle several files, npm packages or TypeScript with a bundler, set `"entry"` in `nacre.config.json` to the bundle (such as `"dist/main.js"`) and bundle before `nacre run`. The bundle must be a plain script (`--format=iife` with esbuild); see the CLI reference for the other requirements.

`ios/` and `android/` are generated: keep them out of version control and don't edit files inside them. Delete and generate them again at any time.

Capability packages (iOS, such as `@nacrejs/core-location`) and native module packages are added to the generated project when they are in the project's own `dependencies` or `devDependencies`. There is nothing else to declare.

## Errors

Errors start with `nacre:`, and the command exits with 1. **When there is an error in the project, the command stops before changing any file.**

| Situation | Error |
| --- | --- |
| The platform's package (`@nacrejs/ios` or `@nacrejs/android`) isn't installed in the project | `@nacrejs/ios is not installed in <project-dir>. … Run: npm install @nacrejs/ios` (`@nacrejs/android` likewise) |
| The platform's package and `@nacrejs/cli` are versions that don't match | `the installed @nacrejs/ios uses manifest version …, but this @nacrejs/cli reads manifest version 1. Update @nacrejs/cli and @nacrejs/ios so that they match` (`@nacrejs/android` likewise) |
| A package is missing its compiled framework | `<package>: <file> is missing from <dir>. The package is incomplete; reinstall it` |
| A dependency is listed in `package.json` but not installed | `dependency <package> is not installed. Run npm install in the project first` |
| The JS entry isn't there | `cannot find JS entry dist/main.js in <project-dir>. Run your bundler first, or fix "entry" in nacre.config.json` |
| A mistake in `nacre.config.json` | See Errors for invalid configuration for [iOS](https://nacrejs.github.io/nacre/ios/guides/project-config#errors-for-invalid-configuration) and for [Android](https://nacrejs.github.io/nacre/android/guides/project-config#errors-for-invalid-configuration) |

## License

MIT, see `LICENSE.md`.
