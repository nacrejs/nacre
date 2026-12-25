# Handling errors in one place

This guide covers how to catch every uncaught exception and every unhandled `Promise` rejection in the app in one place. It uses two events on [`application`](../api/application.md): [`error`](../api/application/error-event.md) and [`unhandledrejection`](../api/application/unhandledrejection-event.md); the event objects are [`ErrorEvent`](../api/error-event.md) and [`PromiseRejectionEvent`](../api/promise-rejection-event.md).

An uncaught exception doesn't make the app exit: the piece of code that threw stops running, and the rest keeps running as usual, with listeners still in place, timers still firing and the interface still operable. See [How the runtime works](../api/how-it-works.md#what-happens-when-you-write-something-wrong).

## Recommended approach

- **Write the listeners of the two events at the very top of `main.js`, and hand them to the same function.** They don't receive exceptions thrown by top-level code placed before them.
- **You don't need to wrap callbacks.** Exceptions thrown inside event listeners also dispatch `error`, so errors in the `activitycreate` callback or in a tap callback go into this function as well.
- **Keep top-level code to a minimum, and build the interface in `activitycreate`.** `main.js` runs only once, when the process starts. When the top level throws, the top-level code after that line no longer runs; if the `activitycreate` listener comes later and isn't registered, every activity that arrives afterwards is blank, until the system ends the process.
- **Whether to call `preventDefault()` depends on whether your own handling replaces the default log.** `preventDefault()` cancels only the default log the runtime prints. The exception has already happened, and the interrupted code doesn't resume.

## A first error handler

Starting from an empty app:

```js
/** @param {unknown} reason */
function report(reason) {
  console.error('Something went wrong', String(reason));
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
  const label = new TextView();
  label.text = 'Interface built';
  label.paddingTop = 80;
  e.activity.contentView = label;
  throw new Error('Error while building the interface');
});
```

**Effect**

- The activity shows "Interface built". The code before the `throw` has finished running, and the content is shown as usual.
- The console prints `Something went wrong Error: Error while building the interface`. `preventDefault()` was called, so there is no default log starting with `Uncaught`.
- The app keeps running.

When a listener throws, `error` is dispatched on the spot on `application`, the other listeners of the same event run as usual, and the place that called `dispatchEvent()` doesn't receive the exception.

> **Note**: When a listener of `error` itself throws, the runtime doesn't dispatch another `error` for it, and only prints the default log to the console.

## Seeing where the error happened

```js
application.addEventListener('error', (e) => {
  console.log('error location', e.filename, e.lineno);
  console.log('is it an Error object', e.error instanceof Error);
  e.preventDefault();
});

setTimeout(() => {
  throw new Error('An exception nobody catches in a timer');
}, 0);
```

**Effect**

- The console prints `error location main.js` plus the line number of the `throw`.
- The console prints `is it an Error object true`.
- Because `preventDefault()` was called, the runtime no longer prints the default error log. Without it, the runtime prints an error-level log whose first line is `Uncaught Error: An exception nobody catches in a timer`, followed by the location of the error and the call stack.

[`filename`](../api/error-event/filename.md) and [`lineno`](../api/error-event/lineno.md) point to the bundled `main.js`, not the source file before bundling. To find the code that failed, open the bundle and look at that line. [`message`](../api/error-event/message.md) is a one-line summary that includes the description of the exception.

The event object of `error` can be canceled: `cancelable` is `true`, and after `preventDefault()` is called `defaultPrevented` is `true`.

## Catching unhandled Promise rejections

```js
application.addEventListener('unhandledrejection', (e) => {
  console.log('unhandled rejection', String(e.reason));
  e.preventDefault();
});

Promise.reject(new Error('A rejection nobody catches'));
```

**Effect**

- The console prints `unhandled rejection Error: A rejection nobody catches`.
- Because `preventDefault()` was called, the runtime no longer prints the default log. Without it, the runtime prints an error-level log that begins with `Uncaught (in promise)`, followed by the reason for the rejection.

[`promise`](../api/promise-rejection-event/promise.md) on the event object is the rejected `Promise`, and [`reason`](../api/promise-rejection-event/reason.md) is the reason for the rejection.

Exceptions thrown inside an `async` function that nobody `await`s also come here. A rejection whose handler is attached within the same turn isn't reported. The runtime schedules the report at the end of the task queue, so attaching a handler afterwards with `setTimeout(fn, 0)` after the rejection is still in time.

## Handled after being reported

When a Promise has been reported as an unhandled rejection and a handler is attached to it later, the runtime dispatches [`rejectionhandled`](../api/application/rejectionhandled-event.md) on `application` as well. Use it to take back an error you already sent to your own server.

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

**Effect**

- `unhandledrejection` is dispatched first.
- One second later the handler is attached, and then the console prints `handled later Error: handled later on`.

`rejectionhandled` can't be canceled, and it is dispatched only once per Promise.

## Sending errors to your own server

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

**Effect**: Every uncaught exception and unhandled rejection is sent as a POST request to `https://example.com/errors`, with the app's version name. `preventDefault()` wasn't called, so the console still has the default log.

`fetch()` is followed by `.catch()`: when sending fails, it doesn't produce another unhandled rejection, so it doesn't go into `unhandledrejection` again and form a loop.

## See also

- [`error`](../api/application/error-event.md), [`ErrorEvent`](../api/error-event.md)
- [`unhandledrejection`](../api/application/unhandledrejection-event.md), [`rejectionhandled`](../api/application/rejectionhandled-event.md), [`PromiseRejectionEvent`](../api/promise-rejection-event.md)
- [How the runtime works](../api/how-it-works.md#what-happens-when-you-write-something-wrong): which mistakes throw, and what they throw
- [`DOMException`](../api/dom-exception.md): the named errors the runtime throws
- [Timers](../api/timers.md): the timing of the `unhandledrejection` report is related to it
