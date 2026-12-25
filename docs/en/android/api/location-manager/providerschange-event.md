---
type: reference
native: "android.location.LocationManager#PROVIDERS_CHANGED_ACTION"
---

# `LocationManager`: `providerschange` event

The **`providerschange`** event is dispatched when location providers are turned on or off. Read which providers are on now with [`isProviderEnabled()`](isproviderenabled.md) or [`getProviders({ enabledOnly: true })`](getproviders.md).

## Syntax

```
application.locationManager.addEventListener('providerschange', (event) => { })
```

## Event object

A plain [`Event`](../event.md). `target` is `application.locationManager`. It can't be canceled and carries no other data: it doesn't say which provider changed.

## When it is dispatched

- A location provider was turned on or off. It is also dispatched when the user turns off the system's location setting.
- It is dispatched a moment later, not at the instant of the system notification.
- It needs no permission.
- In the listener, read the providers' state again rather than counting the events received.
- After `removeEventListener`, it is no longer received.

## Examples

```js
const manager = application.locationManager;
manager.addEventListener('providerschange', () => {
  console.log('Providers that are on:', manager.getProviders({ enabledOnly: true }).join(', ') || 'none');
});
```

**Effect**: When location providers are turned on or off, the console prints the providers that are on now; when none is on, it prints `Providers that are on: none`.

## Corresponding Android API

Receiving the `LocationManager.PROVIDERS_CHANGED_ACTION` broadcast. It is registered with the system only when the first listener for this event is added in JS.

## See also

- [`isProviderEnabled()`](isproviderenabled.md)
- [`locationenabledchange`](locationenabledchange-event.md): the system's main location setting
