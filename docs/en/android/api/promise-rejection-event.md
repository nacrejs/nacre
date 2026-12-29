---
type: reference
native: PromiseRejectionEvent
---

# `PromiseRejectionEvent`

**`PromiseRejectionEvent`** represents a notification about a Promise rejection: the rejection wasn't handled, or it was handled after being reported. It is the event object of the [`unhandledrejection`](application.md) and [`rejectionhandled`](application.md) events on [`application`](application.md), carrying the rejection reason and the rejected Promise.

**Inheritance**: [`Event`](event.md) → `PromiseRejectionEvent`

## Constructor

[`PromiseRejectionEvent()`](promise-rejection-event/constructor.md)

Creates a rejection event object. The runtime creates one itself when it fires `unhandledrejection` or `rejectionhandled`; app code can use it to build an event object and fire it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits properties from [`Event`](event.md). The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`reason`](promise-rejection-event/reason.md) <small>read-only</small> | The rejection reason |
| [`promise`](promise-rejection-event/promise.md) <small>read-only</small> | The Promise that was rejected |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`application`](application.md) | [`unhandledrejection`](application.md), [`rejectionhandled`](application.md) |

`unhandledrejection` can be canceled: `cancelable` is `true`, and calling `preventDefault()` stops the runtime from printing its default error log. `rejectionhandled` can't be canceled.

## Examples

```js
application.addEventListener('unhandledrejection', (e) => {
  console.log(e instanceof PromiseRejectionEvent, String(e.reason));
  e.preventDefault();
});
Promise.reject(new Error('Nobody caught this'));
```

**Result**: Prints `true Error: Nobody caught this`.

## See also

- [`unhandledrejection`](application.md)
- [`rejectionhandled`](application.md)
- [Handling errors in one place](../guides/handle-errors.md)
