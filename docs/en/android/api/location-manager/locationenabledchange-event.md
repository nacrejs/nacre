---
type: reference
native: "android.location.LocationManager#MODE_CHANGED_ACTION"
---

# `LocationManager`: `locationenabledchange` event

The **`locationenabledchange`** event is dispatched when the system's location setting is turned on or off. Read [`isLocationEnabled`](islocationenabled.md) for the new state.

## Syntax

```
application.locationManager.addEventListener('locationenabledchange', (event) => { })
```

## Event object

A plain [`Event`](../event.md). `target` is `application.locationManager`. It can't be canceled and carries no other data.

## When it is dispatched

- The user turns location on or off in the system settings or in the pull-down quick settings.
- It is dispatched a moment later, not at the instant of the system notification. Reading `isLocationEnabled` in the listener already gives the new value.
- It needs no permission.
- In the listener, act on the value of `isLocationEnabled`, not on the number of events received.
- After `removeEventListener`, it is no longer received.

## Examples

```js
const manager = application.locationManager;
manager.addEventListener('locationenabledchange', () => {
  if (manager.isLocationEnabled) {
    console.log('Location turned on');
  } else {
    console.log('Location turned off; no positions');
  }
});
```

**Effect**: When the user turns location off, the console prints `Location turned off; no positions`; when they turn it on, it prints `Location turned on`.

## Corresponding Android API

Receiving the `LocationManager.MODE_CHANGED_ACTION` broadcast. It is registered with the system only when the first listener for this event is added in JS.

## See also

- [`isLocationEnabled`](islocationenabled.md)
- [`providerschange`](providerschange-event.md): a location provider was turned on or off
