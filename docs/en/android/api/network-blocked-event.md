---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback#onBlockedStatusChanged"
---

# `NetworkBlockedEvent`

**`NetworkBlockedEvent`** is the event object for [`ConnectivityManager`](connectivity-manager.md)'s `blockedstatuschange` event.

**Inheritance**: [`Event`](event.md) → `NetworkBlockedEvent`

## Constructor

```js
new NetworkBlockedEvent(type, init?)
```

- `type`: `string`.
- `init`: optional `{ blocked?: boolean, cancelable?: boolean }`.

## Instance properties

| Property | Description |
| --- | --- |
| `blocked` <small>read-only</small> | Whether the network is blocked for this app (`boolean`) |
