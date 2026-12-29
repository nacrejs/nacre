# Handling errors globally

This guide explains how to catch all uncaught exceptions and unhandled `Promise` rejections in one place using `error` and `unhandledrejection` on [`application`](../api/application.md), backed by [`ErrorEvent`](../api/error-event.md) and [`PromiseRejectionEvent`](../api/promise-rejection-event.md).

Uncaught exceptions do not terminate the app: the throwing call stack aborts, while listeners, timers, and UI continue running normally. See [How the runtime works](../api/how-it-works.md#errors).

## Recommended practices

- **Register both listeners at the very top of `main.js`.** Top-level throws that happen before the listeners are attached cannot be caught by them.
- **No need to wrap every callback.** Exceptions thrown inside event listeners also dispatch `error` on `application`.
- **Keep top-level code minimal and build UI inside `activitycreate`.** `main.js` runs once per process; if an uncaught top-level throw skips registering `activitycreate`, incoming activities will be blank.
- **Call `preventDefault()` only if you replace default logging.** `preventDefault()` suppresses the runtime's default console error line; it does not resume aborted code.

## First error handler

Starting from an empty app:

```js
/** @param {unknown} reason */
function report(reason) {
  console.error('Error:', String(reason));
}

application.addEventListener('error', (e) => {
  report(e.error);
  e.preventDefault();
});
application.addEventListener('unhandledrejection', (e) => {
  report(e.reason);
  e.preventDefault();
});

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const label = new TextView(activity);
  label.text = 'UI ready';
  label.setPadding(0, Math.round(80 * activity.density), 0, 0);
  activity.setContentView(label);
  throw new Error('Failed while building UI');
});
```

**Effect**

- The screen shows `UI ready` because code before `throw` already ran.
- The console prints `Error: Error: Failed while building UI` without the default `Uncaught` log because `preventDefault()` was called.
- The app keeps running.

When a listener throws, remaining listeners on the same event still run and `dispatchEvent()` does not rethrow to its caller.

> **Note**: If an `error` listener itself throws, the runtime logs it directly without dispatching another `error` event.

## Inspecting where the error occurred

```js
application.addEventListener('error', (e) => {
  console.log('location:', e.filename, e.lineno);
  console.log('is Error:', e.error instanceof Error);
  e.preventDefault();
});

setTimeout(() => {
  throw new Error('Uncaught in timer');
}, 0);
```

**Effect**

- Prints `location: main.js` followed by the line number of `throw`.
- Prints `is Error: true`.
- Calling `preventDefault()` suppresses default logging.

[`filename`](../api/error-event.md) and `lineno` refer to the bundled `main.js`. `error` is cancelable (`cancelable === true`, `defaultPrevented === true` after `preventDefault()`).

## Catching unhandled Promise rejections

```js
application.addEventListener('unhandledrejection', (e) => {
  console.log('Unhandled rejection:', String(e.reason));
  e.preventDefault();
});

Promise.reject(new Error('Nobody handled this'));
```

**Effect**

- Prints `Unhandled rejection: Error: Nobody handled this`.
- Calling `preventDefault()` suppresses the default `Uncaught (in promise)` log.

`e.promise` is the rejected `Promise` and `e.reason` is the rejection reason. Exceptions thrown inside `async` functions without an `await` arrive here too.

## When a rejection is handled later

If a `Promise` was already reported via `unhandledrejection` and later gets a handler attached, `application` dispatches `rejectionhandled`:

```js
const reported = new Map();
application.addEventListener('unhandledrejection', (e) => {
  reported.set(e.promise, String(e.reason));
  e.preventDefault();
});
application.addEventListener('rejectionhandled', (e) => {
  console.log('Handled later:', reported.get(e.promise));
  reported.delete(e.promise);
});

const p = Promise.reject(new Error('Handled later'));
setTimeout(() => p.catch(() => {}), 1000);
```

**Effect**

- `unhandledrejection` fires first.
- After 1 second when `.catch()` is attached, `Handled later: Error: Handled later` is logged.

`rejectionhandled` is not cancelable and fires at most once per `Promise`.

## Sending errors to your server

```js
/** @param {string} kind @param {unknown} reason */
function send(kind, reason) {
  const body = JSON.stringify({
    kind,
    message: String(reason),
    stack: reason instanceof Error ? reason.stack : null,
    version: application.versionName,
  });
  fetch('https://example.com/errors', { method: 'POST', body }).catch(() => {});
}

application.addEventListener('error', (e) => send('error', e.error));
application.addEventListener('unhandledrejection', (e) => send('rejection', e.reason));
```

**Effect**: Every uncaught error and unhandled rejection posts JSON to `https://example.com/errors`. Chaining `.catch(() => {})` prevents failed uploads from triggering another `unhandledrejection`.

## See also

- [`Application`](../api/application.md): `error`, `unhandledrejection`, `rejectionhandled`
- [`ErrorEvent`](../api/error-event.md)
- [`PromiseRejectionEvent`](../api/promise-rejection-event.md)
- [How the runtime works](../api/how-it-works.md#errors): which mistakes throw what
- [`DOMException`](../api/dom-exception.md): named runtime errors
- [Timers](../api/timers.md)
