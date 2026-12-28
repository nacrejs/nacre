---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback#onCapabilitiesChanged"
---

# `NetworkCapabilitiesEvent`

**`NetworkCapabilitiesEvent`** is the event object for [`ConnectivityManager`](connectivity-manager.md)'s `capabilitieschange` event.

**Inheritance**: [`Event`](event.md) → `NetworkCapabilitiesEvent`

## Constructor

```js
new NetworkCapabilitiesEvent(type, init?)
```

- `type`: `string`.
- `init`: optional `{ capabilities?: NetworkCapabilities, cancelable?: boolean }`.

## Instance properties

| Property | Description |
| --- | --- |
| `capabilities` <small>read-only</small> | The [`NetworkCapabilities`](network-capabilities.md) snapshot at that moment |
