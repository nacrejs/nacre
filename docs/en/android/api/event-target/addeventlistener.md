---
type: reference
native: EventTarget.addEventListener
---

# `EventTarget`: `addEventListener()` method

The **`addEventListener()`** method registers a listener that's called when an event with a given name is dispatched on this object.

## Syntax

```
addEventListener(type, callback)
addEventListener(type, callback, { once })
```

### Parameters

**`type`**

The event name, a string. For the names of events the system fires, see the "Events" section of each class; it can also be a name you define yourself. Listening for an unrecognized name doesn't throw: it's treated as a custom event and fires only when you dispatch it yourself with `dispatchEvent()`.

**`callback`**

A function that receives the event object. Passing `null` does nothing.

**`options.once`**

A boolean, optional. `true` means the listener is removed automatically after firing once.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- Too few arguments: `Failed to execute 'addEventListener': 2 arguments required.`
- `callback` isn't a function: `Failed to execute 'addEventListener': parameter 2 is not of type 'Function'.`

## Description

- For the same event name, registering the same function more than once counts only once.
- Callbacks for most native events don't run at the moment something happens; they run later. A few events are dispatched on the spot, as each one's page says. See [How the runtime works](../how-it-works.md#events).
- An exception thrown by a listener doesn't affect the other listeners for the same event; the runtime fires [`error`](../application.md) on `application`.
- Listeners the runtime registers itself (for example, `fetch()` listening to the `signal` passed to it) don't go through this method. If a subclass overrides `addEventListener()`, or one object has its `addEventListener` replaced, only `addEventListener()` calls written in JS go through the override. This matches the browser.

## Examples

```js
application.addEventListener('trimmemory', () => {
  console.log('The system asks the app to free memory');
}, { once: true });
```

**Effect**: prints `The system asks the app to free memory` the first time the system asks the app to free memory, and never again.

## Corresponding Android API

Setting a listener in Java (methods such as `setOnClickListener()`), registering callbacks (`registerActivityLifecycleCallbacks()`), and overriding callback methods (`onTrimMemory()`) all become `addEventListener()` in JS. The comparison table on each class page gives the specific correspondence.

## See also

- [`removeEventListener()`](removeeventlistener.md)
