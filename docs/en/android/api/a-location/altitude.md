---
type: reference
native: "android.location.Location#getAltitude"
---

# `ALocation`: `altitude` property

The read-only **`altitude`** property is the position's height above the WGS84 ellipsoid, in meters. The WGS84 ellipsoid is a mathematical surface GPS uses to approximate the shape of the Earth; it doesn't coincide with mean sea level, so this height is not the altitude above sea level. For that, read [`mslAltitude`](mslaltitude.md).

## Value

A number, in meters; or `null`: the location provider didn't give it.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions created with [`new ALocation()`](constructor.md): `init.altitude`, `null` when not given.

## Examples

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, altitude: 12.5 });
console.log(place.altitude === null ? 'No height' : place.altitude + ' m above the ellipsoid');
```

**Result**: The console prints `12.5 m above the ellipsoid`.

## Corresponding Android API

`Location.hasAltitude()` and `getAltitude()`, combined into one property that is `null` when absent.

## See also

- [`verticalAccuracy`](verticalaccuracy.md): the accuracy of this height
- [`mslAltitude`](mslaltitude.md): the altitude above sea level
