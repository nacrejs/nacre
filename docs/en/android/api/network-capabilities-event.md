---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback#onCapabilitiesChanged"
---

# `NetworkCapabilitiesEvent`

**`NetworkCapabilitiesEvent`** is the event object for `capabilitieschange` on [`ConnectivityManager`](connectivity-manager.md).

**Inheritance**: [`Event`](event.md) → `NetworkCapabilitiesEvent`

## Constructor

`new NetworkCapabilitiesEvent(type, { networkHandle, networkCapabilities })` (throws `TypeError` when fields are missing or invalid).

## Instance properties

| Property | Description |
| --- | --- |
| `networkHandle` <small>read-only</small> | The system network handle |
| `networkCapabilities` <small>read-only</small> | The [`NetworkCapabilities`](network-capabilities.md) snapshot for this update |
