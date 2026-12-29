---
type: reference
native: android.net.ConnectivityManager
status: partial
---

# `ConnectivityManager`

**`ConnectivityManager`** exposes Android's network connectivity service for querying the active default [`Network`](network.md), reading [`NetworkCapabilities`](network-capabilities.md), checking metered status, and listening to default network callback events. Access the singleton via [`application.connectivityManager`](application.md#instance-properties).

**Inheritance**: [`EventTarget`](event-target.md) → `ConnectivityManager`

## Constructor

Cannot be constructed with `new`. `new ConnectivityManager()` throws `TypeError`; use `application.connectivityManager`.

## Instance properties

| Property | Description |
| --- | --- |
| `activeNetwork` <small>read-only</small> | The active default [`Network`](network.md) instance, or `null` when none is available |

## Instance methods

Also inherits `addEventListener()`, `removeEventListener()`, and `dispatchEvent()` from [`EventTarget`](event-target.md).

| Method | Description |
| --- | --- |
| `isActiveNetworkMetered()` | Returns `true` if the active network is metered (`boolean`) |
| `getNetworkCapabilities(network)` | Returns a [`NetworkCapabilities`](network-capabilities.md) snapshot for `network` (or `null`), or `null` if unavailable |

## Events

While at least one listener is attached, the runtime calls `registerDefaultNetworkCallback`; when the last listener is removed, it calls `unregisterNetworkCallback`.

| Event | Event object | When it is dispatched |
| --- | --- | --- |
| `available` | [`NetworkEvent`](network-event.md) | A default network becomes available (including immediately upon registration when online) |
| `lost` | [`NetworkEvent`](network-event.md) | The default network is lost |
| `capabilitieschange` | [`NetworkCapabilitiesEvent`](network-capabilities-event.md) | Capabilities, transports, or signal strength change on the default network |
| `blockedstatuschange` | [`NetworkBlockedEvent`](network-blocked-event.md) | Whether access to the default network is blocked for this app changes |

## Permissions

The runtime library declares the normal `android.permission.ACCESS_NETWORK_STATE` permission, granted at install time with no runtime prompt.

## Example

```js
const cm = application.connectivityManager;
const net = cm.activeNetwork;
if (net !== null) {
  const caps = cm.getNetworkCapabilities(net);
  console.log('metered:', cm.isActiveNetworkMetered(), 'wifi:', caps?.hasTransport('wifi'));
}

cm.addEventListener('capabilitieschange', (e) => {
  console.log(
    'wifi:', e.capabilities.hasTransport('wifi'),
    'internet:', e.capabilities.hasCapability('internet'),
  );
});
```

## Corresponding Android API

`android.net.ConnectivityManager`: `getActiveNetwork()`, `isActiveNetworkMetered()`, `getNetworkCapabilities(Network)`, and `registerDefaultNetworkCallback(NetworkCallback)`.
