---
type: reference
native: "android.content.ComponentCallbacks2#onTrimMemory"
---

# `Application`: `trimmemory` event

The **`trimmemory`** event is dispatched when the system asks the app to free memory.

## Syntax

```
application.addEventListener('trimmemory', (event) => { })
```

## Event object

[`TrimMemoryEvent`](../trim-memory-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`level`](../trim-memory-event/level.md) | string | How tight memory is; for the values, see [`TrimMemoryEvent`](../trim-memory-event.md) |

`target` is `application`. `cancelable` is `false`.

## When it is dispatched

It is dispatched when the system decides the app should free memory, and the callback runs a little after the thing happened.

- It concerns the whole app: it also comes when there is no activity at all.
- Measured on a Pixel 6 (Android 17): when the app opens the browser and none of its own interface is visible, one `'uiHidden'` comes; after the last activity is closed with back, one `'background'` comes.
- From Android 14, the system generally sends only the two levels `'uiHidden'` and `'background'`.

What is suitable to free in the callback is whatever can be fetched again: decoded images, list data, network request caches. On memory warnings other than `'uiHidden'`, once all listeners finish (or even when no listener is registered), the runtime triggers a collection in the JS engine: objects released by listeners and detached native views with no remaining references are collected then.

On your computer you can use adb to send one to the app and see whether the listener works:

```bash
adb shell am send-trim-memory com.example.shop RUNNING_LOW
```

After the same process has received a certain level, the system refuses to send the same level or a lower one again.

## Examples

```js
/** @type {Map<string, ArrayBuffer>} */
const imageCache = new Map();

application.addEventListener('trimmemory', (e) => {
  console.log('Memory warning', e.level);
  imageCache.clear();
});
```

**Effect**: After running the adb command above, the console prints `Memory warning runningLow` and the cache is cleared.

## Corresponding Android API

`ComponentCallbacks2` (`onTrimMemory(int level)` and `onLowMemory()`) is registered on `Application` (`registerComponentCallbacks`), so it is received even when there is no activity. The integer constant `TRIM_MEMORY_RUNNING_LOW` for `level` is written as `'runningLow'`, and the others likewise.

## See also

- [`TrimMemoryEvent`](../trim-memory-event.md)
- [Handle activities and their lifecycle](../../guides/activities.md): free caches when a memory warning arrives
