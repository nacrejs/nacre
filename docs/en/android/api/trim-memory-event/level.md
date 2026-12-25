---
type: reference
native: "android.content.ComponentCallbacks2#onTrimMemory"
---

# `TrimMemoryEvent`: `level` property

The read-only **`level`** property says how tight the system's memory is and what situation the app is in right now.

## Value

A string, one of these seven:

| Value | Java constant | When |
| --- | --- | --- |
| `'runningModerate'` | `TRIM_MEMORY_RUNNING_MODERATE` | The app is running, and the system's memory is starting to get tight |
| `'runningLow'` | `TRIM_MEMORY_RUNNING_LOW` | The app is running, and the system's memory is very tight |
| `'runningCritical'` | `TRIM_MEMORY_RUNNING_CRITICAL` | The app is running, and the system's memory is extremely tight |
| `'uiHidden'` | `TRIM_MEMORY_UI_HIDDEN` | None of the app's UI is visible anymore |
| `'background'` | `TRIM_MEMORY_BACKGROUND` | The app has gone to the background |
| `'moderate'` | `TRIM_MEMORY_MODERATE` | The app is in the background, and the system's memory is tight |
| `'complete'` | `TRIM_MEMORY_COMPLETE` | The app is in the background and will be the first to be killed by the system |

- Read-only. Assigning to it throws `TypeError`.
- The name is the Java constant without the `TRIM_MEMORY_` prefix, in camel case.
- For a level the system adds later, it is reported as the lower of the two constants it falls between.
- Measured on a Pixel 6 (Android 17): when the app opens the browser and none of its own UI is visible, it is `'uiHidden'`; after back closes the last activity, it is `'background'`.
- From Android 14, the system generally sends only `'uiHidden'` and `'background'`; the other levels can be sent only with `adb shell am send-trim-memory` on the computer.

## Examples

```js
/** @type {Map<string, ArrayBuffer>} */
const thumbnails = new Map();

application.addEventListener('trimmemory', (e) => {
  if (e.level === 'uiHidden' || e.level === 'background') {
    thumbnails.clear();
  }
});
```

**Effect**: When the user leaves the app and none of the UI is visible, the thumbnail cache is cleared.

## Corresponding Android API

The `level` parameter of `ComponentCallbacks2.onTrimMemory(int level)`. In Java it is an integer that you compare by size against the constants; here it is a string that you compare for equality.

## See also

- [`TrimMemoryEvent`](../trim-memory-event.md)
- [`trimmemory`](../application/trimmemory-event.md)
