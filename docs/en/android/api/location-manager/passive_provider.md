---
type: reference
native: "android.location.LocationManager#PASSIVE_PROVIDER"
---

# `LocationManager.PASSIVE_PROVIDER` static property

The **`LocationManager.PASSIVE_PROVIDER`** static property is the name of a special location provider: `'passive'`. It doesn't fix positions itself; when other apps have the system fix positions, this app receives those positions too.

## Value

The string `'passive'`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change, and there is no change notification.
- [`getProviders()`](getproviders.md) includes it even without a location permission.
- Receiving positions from it continuously costs no extra power, but nothing arrives when no other app is fixing positions. The [`provider`](../a-location/provider.md) of the positions received is the provider that actually fixed them.

## Examples

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  if (e.provider !== LocationManager.PASSIVE_PROVIDER) return;
  for (const location of e.locations) {
    console.log('Received along the way', location.provider, location.latitude, location.longitude);
  }
});
manager.requestLocationUpdates(LocationManager.PASSIVE_PROVIDER, { interval: 60000 });
```

**Effect**: Once the app has a location permission, whenever another app fixes positions, the console prints their provider, latitude and longitude.

## Corresponding Android API

`LocationManager.PASSIVE_PROVIDER`.

## See also

- [`LocationManager`](../location-manager.md#providers): the location providers
- [`requestLocationUpdates()`](requestlocationupdates.md)
