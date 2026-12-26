---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback"
---

# `NetworkCallbackEvent`

**`NetworkCallbackEvent`** is the event object for `available` and `lost` on [`ConnectivityManager`](connectivity-manager.md).

**Inheritance**: [`Event`](event.md) → `NetworkCallbackEvent`

## Constructor

`new NetworkCallbackEvent(type, { networkHandle })` (throws `TypeError` if `networkHandle` is missing).

## Instance properties

| Property | Description |
| --- | --- |
| `networkHandle` <small>read-only</small> | The system network handle (`Network.getNetworkHandle()`) |
