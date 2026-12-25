---
type: reference
native: "android.location.LocationListener#onLocationChanged"
---

# `LocationManager`: `locationchange` event

The **`locationchange`** event is dispatched when a location provider asked for with [`requestLocationUpdates()`](requestlocationupdates.md) has new positions.

## Syntax

```
application.locationManager.addEventListener('locationchange', (event) => { })
```

## Event object

A [`LocationChangeEvent`](../location-change-event.md). `target` is `application.locationManager`. It can't be canceled. It carries two fields:

- [`provider`](../location-change-event/provider.md): which location provider the positions come from, such as `'gps'`.
- [`locations`](../location-change-event/locations.md): the new positions, a frozen array of [`ALocation`](../a-location.md), oldest first. Usually one item; several when the system collects positions and sends them together.

## When it is dispatched

- Only for providers for which `requestLocationUpdates()` has been called and [`removeUpdates()`](removeupdates.md) hasn't. Adding a listener without calling `requestLocationUpdates()` receives nothing.
- How often it is dispatched follows `requestLocationUpdates()`'s parameters such as `interval` and `minUpdateDistance`, and is up to the system.
- It is dispatched a moment later, not at the instant the system sends the position.
- When several providers are received at the same time, each provider's positions are dispatched separately; tell them apart with `provider`.

## Examples

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  for (const location of e.locations) {
    console.log(e.provider, location.latitude.toFixed(5), location.longitude.toFixed(5));
  }
});
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
```

**Effect**: Once the app has the precise location permission, for each position sent the console prints one line: `gps`, then the latitude and longitude to 5 decimal places.

## Corresponding Android API

`LocationListener.onLocationChanged(Location location)`, and from Android 12 `onLocationChanged(List<Location> locations)`, which sends several positions at once. Both became this event: with only one position, `locations` has one item. In Java each request takes a listener; here the positions of all providers are dispatched on `application.locationManager`, told apart with `provider`.

## See also

- [`LocationChangeEvent`](../location-change-event.md)
- [`requestLocationUpdates()`](requestlocationupdates.md)
- [`removeUpdates()`](removeupdates.md)
