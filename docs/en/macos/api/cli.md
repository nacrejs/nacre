# CLI Reference

The `nacre` CLI (`@nacrejs/cli`) scaffolds macOS projects, generates `macos/` from `nacre.config.json`, builds and runs `.app` bundles, and checks machine prerequisites.

| Command | Purpose |
| --- | --- |
| [`nacre create <dir>`](#nacre-create) | Create a new project and install dependencies |
| [`nacre run [dir]`](#nacre-run) | Build Debug `.app`, launch it, and stream JS logs |
| [`nacre generate [dir]`](#nacre-generate) | Generate `macos/` from `nacre.config.json` |
| [`nacre doctor [dir]`](#nacre-doctor) | Check required macOS build tools |

Errors start with `nacre:` and exit with code `1`.

## `nacre create`

```
nacre create <dir> [--platform macos] [--name <name>] [--id <bundleId>] [--no-install]
```

| Option | Meaning |
| --- | --- |
| `--platform macos` | Scaffold a macOS app project |
| `--name` | Project and `.app` name (defaults to directory name) |
| `--id` | `bundleId` (defaults to `com.example.<lowercase>`) |
| `--no-install` | Write project files without running `npm install` |

Because packages are published on GitHub Releases rather than npm, pass `--no-install` when creating a project and then install the three `.tgz` packages from the release:

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform macos --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-macos-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

## `nacre run`

```
nacre run [dir]
```

Checks `macos/.nacre-stamp.json`: copies only the JS entry when configuration, dependencies, and icons are unchanged, or regenerates `macos/` first, then builds with `xcodebuild` (`platform=macOS,arch=arm64`) and streams process stdout/stderr into the terminal.

## `nacre generate`

```
nacre generate [dir] [--no-xcodegen] [--runtime=framework|source] [--runtime-path=<dir>]
```

| Option | Meaning |
| --- | --- |
| `--no-xcodegen` | Write `macos/project.yml` and shell files without running XcodeGen |
| `--runtime=framework\|source` | `framework` embeds `@nacrejs/macos`; `source` references the runtime `macos/` repo |
| `--runtime-path=<dir>` | Override the source directory for `--runtime=source` |

## `nacre doctor`

```
nacre doctor [dir]
```

Verifies Node.js (20+), Apple Silicon (arm64), Xcode (26+), XcodeGen, `nacre.config.json`, the JS entry, and the installed `@nacrejs/macos` package. Outside a project directory you can run `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor`.
