---
type: reference
native: android.net.Network
---

# `Network`

**`Network`** represents an Android network handle returned by [`ConnectivityManager.activeNetwork`](connectivity-manager.md#instance-properties) or [`NetworkEvent`](network-event.md), and passed to [`ConnectivityManager.getNetworkCapabilities()`](connectivity-manager.md#instance-methods) to query capabilities.

**Inheritance**: `Network` does not inherit from any class.

## Constructor

Cannot be constructed with `new`. `new Network()` throws `TypeError`.

## Example

```js
const cm = application.connectivityManager;
const net = cm.activeNetwork;
if (net instanceof Network) {
  const caps = cm.getNetworkCapabilities(net);
  console.log(caps?.hasCapability('internet'));
}
```

## Corresponding Android API

`android.net.Network`.

## See also

- [`ConnectivityManager`](connectivity-manager.md)
- [`NetworkCapabilities`](network-capabilities.md)
- [`NetworkEvent`](network-event.md)
