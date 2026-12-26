---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback#onBlockedStatusChanged"
---

# `NetworkBlockedStatusEvent`

**`NetworkBlockedStatusEvent`** is the event object for `blockedstatuschange` on [`ConnectivityManager`](connectivity-manager.md).

**Inheritance**: [`Event`](event.md) → `NetworkBlockedStatusEvent`

## Constructor

`new NetworkBlockedStatusEvent(type, { networkHandle, blocked })` (throws `TypeError` if `networkHandle` is missing).

## Instance properties

| Property | Description |
| --- | --- |
| `networkHandle` <small>read-only</small> | The system network handle |
| `blocked` <small>read-only</small> | Whether the network is blocked for this app (`boolean`) |
