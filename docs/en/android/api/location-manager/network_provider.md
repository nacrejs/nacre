---
type: reference
native: "android.location.LocationManager#NETWORK_PROVIDER"
---

# `LocationManager.NETWORK_PROVIDER` static property

The **`LocationManager.NETWORK_PROVIDER`** static property is the name of the location provider that fixes positions from nearby cell towers and Wi-Fi: `'network'`.

## Value

The string `'network'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change, and there is no change notification.
- Less accurate than `'gps'`, and works indoors too.
- Whether the phone has this provider depends on the model; check with [`getProviders()`](getproviders.md).

## Examples

```js
const manager = application.locationManager;
const hasNetwork = manager.getProviders().includes(LocationManager.NETWORK_PROVIDER);
console.log(hasNetwork ? 'Can fix positions from cell towers and Wi-Fi' : 'This phone has no network provider');
```

**Result**: The console prints one of the two sentences, depending on whether this phone has the provider.

## Corresponding Android API

`LocationManager.NETWORK_PROVIDER`.

## See also

- [`LocationManager`](../location-manager.md#providers): the location providers
- [`getProviders()`](getproviders.md)
