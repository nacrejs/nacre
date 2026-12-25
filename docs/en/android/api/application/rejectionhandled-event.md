---
type: reference
native: window rejectionhandled event
---

# `Application`: `rejectionhandled` event

The **`rejectionhandled`** event fires when a Promise that has already had [`unhandledrejection`](unhandledrejection-event.md) dispatched for it gets a handler attached later. The runtime dispatches it itself, to correct the earlier report.

## Syntax

```
application.addEventListener('rejectionhandled', (event) => { })
```

## Event object

[`PromiseRejectionEvent`](../promise-rejection-event.md):

| Field | Type | Meaning |
| --- | --- | --- |
| [`reason`](../promise-rejection-event/reason.md) | `unknown` | The rejection reason |
| [`promise`](../promise-rejection-event/promise.md) | `Promise` | The Promise that was handled later |

`target` is `application`. `cancelable` is `false`: calling `preventDefault()` has no effect and doesn't throw.

## When it fires

- It fires when a Promise that has already had `unhandledrejection` dispatched later gets a rejection handler attached with `then()` or `catch()`, or is `await`ed.
- It doesn't fire at the moment the handler is attached. The runtime queues it at the end of the task queue: the listener runs after the code that attached the handler and the microtasks after it have finished.
- It fires only once per Promise. Attaching more handlers later doesn't fire it again.
- It fires whether or not an `unhandledrejection` listener called `preventDefault()`.
- If a handler is attached before `unhandledrejection` is dispatched, neither event fires. If the handler is attached inside an `unhandledrejection` listener, `rejectionhandled` doesn't fire either.
- The runtime doesn't hold on to a Promise that is never handled: once the code no longer references it, it is garbage collected, and it doesn't keep using memory just because it was reported.

## Examples

```js
const reported = new Map();
application.addEventListener('unhandledrejection', (e) => {
  reported.set(e.promise, String(e.reason));
  e.preventDefault();
});
application.addEventListener('rejectionhandled', (e) => {
  console.log('handled later', reported.get(e.promise));
  reported.delete(e.promise);
});

const p = Promise.reject(new Error('handled later on'));
setTimeout(() => p.catch(() => {}), 1000);
```

**Result**

- `unhandledrejection` is dispatched first, and `reported` records the Promise.
- One second later the handler is attached; then the console prints `handled later Error: handled later on`, and the Promise is removed from `reported`.

## Corresponding Android API

There is no corresponding system API. It corresponds to the `rejectionhandled` event on `window` in browsers.

## See also

- [`unhandledrejection`](unhandledrejection-event.md): rejections that aren't handled
- [`PromiseRejectionEvent`](../promise-rejection-event.md)
- [Handle errors in one place](../../guides/handle-errors.md)
