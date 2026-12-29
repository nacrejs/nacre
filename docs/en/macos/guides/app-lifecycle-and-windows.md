# Lifecycle, Windows, and Status Bar

Nacre macOS executes `main.js` when the app process starts, while windows and status bar items are created and managed dynamically from JavaScript.

## Launch Timing and Termination Policy

- **Create UI on launch**: Register a listener on `application.addEventListener('applicationdidfinishlaunching', ...)` and build your `NSWindow` instances inside it.
- **Close-last-window behavior**: `application.terminatesAfterLastWindowClosed` defaults to `false`; set it to `true` when closing the last window should quit the app.
- **Termination, reopen, and URL events**:
  - `applicationshouldterminate`: call `event.preventDefault()` to cancel app termination.
  - `applicationshouldhandlereopen` (`ApplicationReopenEvent`): fired on Dock icon click, exposing `event.hasVisibleWindows`.
  - `openurl` (`OpenURLEvent`): fired when launched with URLs or custom schemes (`event.url`, `event.urls`).

## Windows and Panels

`NSWindow` and `NSPanel` support custom titlebar styles, `NSVisualEffectView` vibrancy, modal sheets, and synchronous close prevention:

```js
const win = new NSWindow(
  new CGRect(0, 0, 560, 380),
  { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
);
win.title = 'Editor';
win.titlebarAppearsTransparent = true;

let hasUnsavedWork = true;
win.addEventListener('windowshouldclose', (e) => {
  if (hasUnsavedWork) e.preventDefault();
});

win.center();
win.makeKeyAndOrderFront(null);
```

To present a sheet attached to a window, call `await win.beginSheet(sheetWindow)` and dismiss it with `win.endSheet(sheetWindow, { returnCode: 'OK' })`.

## Menu Bar Status Items (`NSStatusBar`)

Create a menu bar item with `NSStatusBar.systemStatusBar().statusItemWithLength(-1)`:

```js
const item = NSStatusBar.systemStatusBar().statusItemWithLength(-1);
if (item.button) {
  item.button.image = NSImage.imageWithSystemSymbolName('bolt.fill', { accessibilityDescription: 'Status' });
}
const menu = new NSMenu('Status');
const quit = new NSMenuItem('Quit', 'q');
quit.addEventListener('action', () => application.terminate());
menu.addItem(quit);
item.menu = menu;
```

## Workspace and Power Notifications (`NSWorkspace`)

`NSWorkspace.sharedWorkspace()` exposes `openURL` and broadcasts `willsleep`, `didwake`, `screensdidsleep`, `screensdidwake`, `sessiondidbecomeactive`, `sessiondidresignactive`, and `accessibilitydisplayoptionsdidchange`.
