# Build Your Own App

Create a macOS app with Nacre from scratch: one command scaffolds the project, and one command builds and launches the native window on your Mac. See the [CLI reference](../api/cli.md) for all options.

## Requirements

| | |
| --- | --- |
| Mac | Apple Silicon (arm64), macOS 14 or later |
| Xcode | 26 or later |
| [XcodeGen](https://github.com/yonaskolb/XcodeGen) | `brew install xcodegen`. Nacre writes a project spec and XcodeGen turns it into an Xcode project |
| Node | 20 or later |

Run `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor` to check what is missing on your machine.

## 1. Create the Project

Because packages are published on GitHub Releases rather than npm, pass `--no-install` to scaffold the project first and then install the three `.tgz` packages from the release:

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform macos --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-macos-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

**Result**: `my-app/` is created with dependencies installed, and `nacre create` prints the next step after writing the files:

```
Next:
  cd my-app && npm start

npm start runs nacre run: it builds the app, runs it in a macOS app window and shows its log here.
Edit main.js and run it again.
```

`my-app/main.js` is the entry script for the app:

```js
/// <reference types="@nacrejs/types/macos" />

application.addEventListener('applicationdidfinishlaunching', () => {
  const window = new NSWindow(
    new CGRect(0, 0, 640, 420),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  window.title = application.info.name || 'Nacre';
  window.backgroundColor = NSColor.windowBackgroundColor;
  // …
  window.center();
  window.makeKeyAndOrderFront(null);
});
```

`applicationdidfinishlaunching` fires when AppKit finishes launching, and is where windows and UI are built. See [`application`](../api/application.md).

## 2. Run It

```bash
npm start
```

**Result**: on the first run, Nacre generates `macos/`, builds the `.app` bundle, launches the window, and streams JS logs into the terminal. Later edits to `main.js` skip regenerating `macos/`.

## 3. Use a Bundler and TypeScript

When a project spans multiple files, TypeScript, or React, set `"entry"` in `nacre.config.json` to the bundled output (such as `"dist/main.js"`) and bundle with esbuild as a single script:

```bash
esbuild src/main.ts --bundle --format=iife --platform=neutral --charset=utf8 --outfile=dist/main.js
npm run check
npx nacre run
```

See `typescript/macos` and `react/macos` in the [examples](https://github.com/nacrejs/nacre/tree/main/examples) directory for full setups.
