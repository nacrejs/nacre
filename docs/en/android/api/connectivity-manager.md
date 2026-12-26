---
type: reference
native: android.net.ConnectivityManager
status: partial
---

# `ConnectivityManager`

**`ConnectivityManager`** exposes Android's network connectivity service for reading the active default network's capabilities and listening to default network callback events. Access the singleton via [`application.connectivityManager`](application/connectivitymanager.md).

**Inheritance**: [`EventTarget`](event-target.md) → `ConnectivityManager`

## Constructor

Cannot be constructed with `new`. `new ConnectivityManager()` throws `TypeError`; use [`application.connectivityManager`](application/connectivitymanager.md).

## Instance properties

| Property | Description |
| --- | --- |
| `activeNetworkCapabilities` <small>read-only</small> | A [`NetworkCapabilities`](network-capabilities.md) snapshot of the active default network, or `null` when none |

## Events

While at least one listener is attached, the runtime calls `registerDefaultNetworkCallback`; when the last listener is removed, it calls `unregisterNetworkCallback`.

| Event | Event object | When it is dispatched |
| --- | --- | --- |
| `available` | [`NetworkCallbackEvent`](network-callback-event.md) | A default network becomes available (including immediately upon registration when online) |
| `lost` | [`NetworkCallbackEvent`](network-callback-event.md) | The default network is lost |
| `capabilitieschange` | [`NetworkCapabilitiesEvent`](network-capabilities-event.md) | Capabilities, transports, or signal strength change on the default network |
| `blockedstatuschange` | [`NetworkBlockedStatusEvent`](network-blocked-status-event.md) | Whether access to the default network is blocked for this app changes |

## Permissions

The runtime library declares the normal `android.permission.ACCESS_NETWORK_STATE` permission, granted at install time with no runtime prompt.

## Example

```js
const cm = application.connectivityManager;
const caps = cm.activeNetworkCapabilities;
console.log(caps?.hasTransport('wifi'), caps?.hasCapability('validated'));

cm.addEventListener('capabilitieschange', (e) => {
  console.log(
    'network',
    e.networkHandle,
    'wifi:', e.networkCapabilities.hasTransport('wifi'),
    'internet:', e.networkCapabilities.hasCapability('internet'),
  );
});
```

## Corresponding Android API

`android.net.ConnectivityManager`: `getActiveNetwork()`, `getNetworkCapabilities(Network)`, and `registerDefaultNetworkCallback(NetworkCallback)`.
