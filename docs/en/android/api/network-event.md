---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback"
---

# `NetworkEvent`

**`NetworkEvent`** is the event object for [`ConnectivityManager`](connectivity-manager.md)'s `available` and `lost` events.

**Inheritance**: [`Event`](event.md) → `NetworkEvent`

## Constructor

```js
new NetworkEvent(type, init?)
```

- `type`: `string`.
- `init`: optional `{ network?: Network, cancelable?: boolean }`.

## Instance properties

| Property | Description |
| --- | --- |
| `network` <small>read-only</small> | The associated [`Network`](network.md) instance |
