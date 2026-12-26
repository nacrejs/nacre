---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`: `connectivityManager` property

The read-only **`connectivityManager`** property returns the app's [`ConnectivityManager`](../connectivity-manager.md) for reading active network capabilities and subscribing to default network changes.

## Value

A singleton `ConnectivityManager`.

- Readable: yes. Every read returns the same instance (`application.connectivityManager === application.connectivityManager`).
- Writable: no.
- Readable at top level in `main.js` without waiting for an activity.

## Corresponding Android API

`Context.getSystemService(ConnectivityManager.class)`.

## See also

- [`ConnectivityManager`](../connectivity-manager.md)
- [`NetworkCapabilities`](../network-capabilities.md)
