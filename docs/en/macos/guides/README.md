# Nacre macOS Guides

The Nacre macOS runtime initializes V8 inside the host app startup and exposes AppKit native classes for windows, views, Auto Layout, controls, and menus directly to JavaScript. See the [API reference](../api/README.md) for the list of exposed classes, members, and events.

## Guides

- [Build Your Own App](your-own-app.md) · Scaffolding, building, and launching a macOS project
- [Configuring the App: Icon, Languages, and Entitlements](project-config.md) · `nacre.config.json`, icons, localization, and entitlements
- [Lifecycle, Windows, and Status Bar](app-lifecycle-and-windows.md) · Launch hooks, `NSWindow` / `NSPanel`, `NSStatusBar`, and close guards
- [Views, Layout, and Lists](views-layout-and-lists.md) · `NSView`, Auto Layout, `NSSplitView`, `NSTableView`, and `NSOutlineView`
- [Controls, Input, File Panels, and Drag & Drop](input-dragging-and-menus.md) · Controls, `NSTextView`, menus, file panels, pasteboard, and dragging
- [Web Pages and Two-Way Messaging](web-pages.md) · Pure-native `WKWebView`, user scripts, cookies, and navigation guards
- [Animation, Layers, and Display Link](animation-and-graphics.md) · `NSAnimationContext`, `CALayer`, `CAAnimation`, and `CADisplayLink`
- [Writing a macOS Native Module](native-modules.md) · Building and calling a Swift `NacreModule`

## Launch Lifecycle and Window Creation

1. The Swift host binds `NSApplication.shared.delegate` and starts `NSApplication.shared.run()`.
2. `applicationWillFinishLaunching(_:)` synchronously invokes `runtime.start(withScriptsDirectory:)` to boot V8 and run `main.js`.
3. Register UI setup inside `application`'s `applicationdidfinishlaunching` listener, create an `NSWindow`, and present it with `makeKeyAndOrderFront(null)`:

```js
application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 560, 360),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  win.title = 'Nacre macOS';
  win.center();
  win.makeKeyAndOrderFront(null);
});
```

## Termination and Window Closing

- `application.terminatesAfterLastWindowClosed` defaults to `false`; set it to `true` if closing the last window should terminate the app.
- Calling `event.preventDefault()` inside `application`'s `applicationshouldterminate` or an `NSWindow`'s `windowshouldclose` listener synchronously cancels termination or closing.

## CLI Quickstart

Because packages are published on GitHub Releases rather than npm, pass `--no-install` when creating a project and then install the three `.tgz` packages from the release:

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform macos --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-macos-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
npm start
```

## Local Verification

```bash
cd acceptance-macos && npm run check
bash macos/scripts/check-api.sh
bash macos/scripts/build-xcframework.sh
bash macos/scripts/run-app.sh
bash macos/scripts/run-app.sh --release
bash scripts/smoke-macos.sh --run
```
