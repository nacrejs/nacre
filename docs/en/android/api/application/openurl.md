---
type: reference
native: "android.content.Context#startActivity"
---

# `Application`: `openURL()` method

The **`openURL()`** method hands a URL to the system, and an app that can handle it opens it; for example, an `https://` URL is opened by the browser.

## Syntax

```
openURL(url)
```

### Parameters

**`url`**

A string, the URL to open. A value that isn't a string is converted with `String()`, and `null` and `undefined` give an empty string.

### Return value

`Promise<boolean>`:

- The system found an app that can open it: it resolves to `true`.
- No app can open it, or the system doesn't allow opening it: it resolves to `false`. For example, no app has declared the scheme, or the URL is an empty string.
- It doesn't reject because the URL can't be opened.

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to execute 'openURL' on 'Application': 1 argument required, but only 0 present.`

## Description

- The app that is opened is placed in its own task, not stacked on top of this app's activity. When the user switches back to this app, they return to the original activity, which receives `start` and `resume` in turn.
- When the opened app covers this app, this app's activity receives `pause` and `stop` in turn.
- It can be called when there is no activity at all.
- When it is called while the app is in the background, the system may not allow the opening, and what it resolves to is also `true`.

## Examples

```js
const opened = await application.openURL('https://example.com');
console.log(opened);
```

**Result**: The browser opens `https://example.com` and the console prints `true`. On a Pixel 6 (Android 17), this app's activity then receives `pause` and `stop`, and `application` receives `trimmemory` with a `level` of `'uiHidden'`.

```js
const opened = await application.openURL('myapp-not-installed://home');
if (!opened) console.log('No app can open it');
```

**Result**: When no app on the phone declares the scheme `myapp-not-installed`, the console prints `No app can open it`.

## Corresponding Android API

`Context.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)))`, with `Intent.FLAG_ACTIVITY_NEW_TASK`. Java throws `ActivityNotFoundException` when no app can handle it and `SecurityException` when opening isn't allowed; in JS both resolve to `false`.

## See also

- [`openurl`](openurl-event.md): the other way round, another app or a link opens this app
- [`Activity`](../activity.md): the `pause`, `stop`, `start`, and `resume` events
