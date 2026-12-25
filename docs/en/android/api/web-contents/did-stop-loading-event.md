---
type: reference
native: "android.webkit.WebViewClient#onPageFinished"
---

# `WebContents`: `did-stop-loading` event

The **`did-stop-loading`** event is dispatched when the web page is no longer loading: it is dispatched when the load finishes, fails, or is stopped.

## Syntax

```
contents.addEventListener('did-stop-loading', (event) => {})
```

## Event object

[`Event`](../event.md), with no fields besides `type` and `target`. It can't be canceled.

## When it is dispatched

Paired with [`did-start-loading`](did-start-loading-event.md), it is dispatched once when each load ends:

| This load | What was dispatched before |
| --- | --- |
| Finished | [`did-finish-load`](did-finish-load-event.md) |
| Failed | [`did-fail-load`](did-fail-load-event.md) |
| Stopped by [`stop()`](stop.md) | Neither |

After it is dispatched, [`isLoading()`](isloading.md) is `false`. To show and hide a loading indicator, use this event and `did-start-loading`; to tell success from failure, use `did-finish-load` and `did-fail-load`.

## Examples

```js
/** @param {WebContents} contents */
function logStops(contents) {
  contents.addEventListener('did-stop-loading', () => {
    console.log('No longer loading', contents.getURL());
  });
}
```

**Effect**: Each time a load ends, the console prints the current address once. When a load fails, the address is that of the previous page.

## Corresponding Android API

`WebViewClient.onPageFinished()`, or `onReceivedError()` for the main document. The event name follows Electron's `did-stop-loading`.

## See also

- [`did-start-loading`](did-start-loading-event.md)
- [`did-finish-load`](did-finish-load-event.md)
