# `Application` / `application`

`application` is the singleton `Application` instance exposing bundle metadata, menu bar ownership, windows, activation policies, and system services. `new Application()` throws `TypeError`.

## Properties and Methods

| Member | Type | Description |
| --- | --- | --- |
| `info` / `bundleIdentifier` / `version` / `build` | Readonly | Bundle metadata read from `Info.plist` |
| `isActive` | `boolean` | Whether the app is currently active |
| `activationPolicy` | `'regular' \| 'accessory' \| 'prohibited'` | Controls Dock icon and menu bar presence |
| `terminatesAfterLastWindowClosed` | `boolean` | Whether closing the last window quits the app (defaults to `false`) |
| `mainMenu` | `NSMenu \| null` | Application main menu bar |
| `appearance` / `effectiveAppearance` | `NSAppearance` | Explicit appearance override and resolved effective appearance |
| `windows` / `keyWindow` / `mainWindow` | Readonly | Active window list and current key/main windows |
| `fileSystem` / `storage` / `nativeModules` | Readonly | Directory file APIs, `NSUserDefaults`, and loaded native modules |
| `activate()` / `hide()` / `unhide()` / `terminate()` | Methods | Control activation, visibility, and quitting (`terminate()` dispatches `applicationshouldterminate`) |
| `openURL(url)` | `Promise<boolean>` | Open an external URL through the system |

## Events

| Event | Event Class | Cancelable | Description |
| --- | --- | --- | --- |
| `applicationdidfinishlaunching` | `Event` | No | Fired when AppKit finishes launching; create windows here |
| `applicationshouldterminate` | `Event` | Yes | Call `preventDefault()` to cancel app termination |
| `applicationshouldhandlereopen` | `ApplicationReopenEvent` | Yes | Fired on Dock icon click (`hasVisibleWindows`); `preventDefault()` cancels default handling |
| `openurl` | `OpenURLEvent` | No | Fired when opened via URLs (`url`, `urls`) |
| `effectiveappearancechange` | `Event` | No | System or app effective appearance changed |
| `active` / `inactive` / `beforeterminate` | `Event` | No | Foreground state changes and pre-termination hook |
| `localechange` / `error` / `unhandledrejection` / `rejectionhandled` | System events | No | Locale change and uncaught JS errors/rejections |
