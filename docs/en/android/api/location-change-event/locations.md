---
type: reference
native: "android.location.LocationListener#onLocationChanged"
---

# `LocationChangeEvent`: `locations` property

The **`locations`** property is the positions sent this time: an array of [`ALocation`](../a-location.md), oldest first, with the newest last.

## Value

A frozen array of [`ALocation`](../a-location.md).

- Read-only. Assigning to it throws `TypeError`; the array can't be changed, and adding to it throws `TypeError`.
- Usually one item. When [`requestLocationUpdates()`](../location-manager/requestlocationupdates.md)'s `maxUpdateDelay` is larger than `interval`, the system may collect several positions and send them together, and then it has several items.
- Empty when not given on creation with [`new`](constructor.md).

## Examples

### Only the newest

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  const newest = e.locations[e.locations.length - 1];
  if (newest === undefined) return;
  console.log('Newest', newest.latitude, newest.longitude);
});
```

**Effect**: Each time positions arrive, the console prints the latitude and longitude of the newest one.

### Recording the route taken

```js
/** @type {ALocation[]} */
const track = [];
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  track.push(...e.locations);
  console.log('Recorded', track.length, 'points');
});
```

**Effect**: Each time positions arrive, all of this time's positions are appended to `track` in order, and the console prints the number of points recorded.

## Corresponding Android API

The parameter of `LocationListener.onLocationChanged(Location location)` and `onLocationChanged(List<Location> locations)`. It is an array even when there is only one position.

## See also

- [`provider`](provider.md)
- [`ALocation`](../a-location.md)
