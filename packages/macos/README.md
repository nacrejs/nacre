# `@nacrejs/macos`

> Node.js for servers, browsers for the web, Nacre for apps.

Nacre is a JavaScript runtime for macOS apps. Native AppKit APIs are exposed to JS, the UI is made of native views and windows, and JS decides everything the app does.

This package is what goes into your project's `macos/` folder: the compiled runtime (`Nacre.xcframework`), the launch shell, and a manifest. It has no commands. The `nacre` command from [`@nacrejs/cli`](https://github.com/nacrejs/nacre/tree/main/packages/cli) reads it from `node_modules/@nacrejs/macos` and generates `macos/`.

[Documentation](https://nacrejs.github.io/nacre/) · [中文文档](https://nacrejs.github.io/nacre/zh/)

## Install

```bash
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-macos-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz \
  esbuild typescript
```

| Package | What it provides |
| --- | --- |
| `@nacrejs/macos` | The compiled runtime and the launch shell |
| `@nacrejs/cli` | The `nacre` command: generates the macOS project from your project |
| `@nacrejs/types` | Types for the editor and the type checker |
| `esbuild` | Bundles your JS into one file |
| `typescript` | Type checking |

## Requirements

| | |
| --- | --- |
| Mac | Apple Silicon Mac (arm64), macOS 14 or later |
| Xcode | 26 or later |
| [XcodeGen](https://github.com/yonaskolb/XcodeGen) | `brew install xcodegen`. Nacre generates a project description, and XcodeGen turns it into an Xcode project |
| Node | 20 or later |

## A Nacre project

```
my-app/
├─ package.json
├─ nacre.config.json      the app's name, bundle ID and other settings
├─ icon.png / icon.icon   the app icon (optional)
├─ src/main.js            the JS entry point
├─ assets/                images and other resources
└─ macos/                 generated; keep it out of version control, delete and regenerate it at any time
```

`nacre.config.json` has two required entries:

```json
{ "platform": "macos", "name": "MyApp", "bundleId": "com.example.myapp" }
```

## License

MIT, see `LICENSE.md`. The runtime includes V8 and the libraries it depends on; their licenses are in `THIRD-PARTY-NOTICES.md`.
