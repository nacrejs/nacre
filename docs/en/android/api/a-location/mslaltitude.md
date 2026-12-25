---
type: reference
native: "android.location.Location#getMslAltitudeMeters"
---

# `ALocation`: `mslAltitude` property

The read-only **`mslAltitude`** property is the position's altitude: the height above mean sea level, in meters.

> **Note**: This property exists from Android 14. On Android 13 and older, `ALocation` doesn't have it: `'mslAltitude' in location` is `false`, and reading it gives `undefined`.

## Value

A number, in meters; or `null`: the location provider didn't give it.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions created with [`new ALocation()`](constructor.md): `init.mslAltitude`, `null` when not given.
- [`altitude`](altitude.md) is the height above the ellipsoid, not the altitude above sea level; the two numbers are usually different.

## Examples

```js
application.locationManager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) return;
  if (location.mslAltitude == null) {
    console.log('No altitude');
    return;
  }
  console.log('Altitude', Math.round(location.mslAltitude), 'm');
});
```

**Effect**: Once the app has the precise location permission, from Android 14, when the position carries an altitude, the console prints the rounded altitude: `Altitude` followed by the number of meters; when there is none (including on Android 13 and older) it prints `No altitude`.

## Corresponding Android API

`Location.hasMslAltitude()` and `getMslAltitudeMeters()`, combined into one property that is `null` when absent. Added in Android 14 (API 34).

## See also

- [`mslAltitudeAccuracy`](mslaltitudeaccuracy.md): the accuracy of the altitude
- [`altitude`](altitude.md): the height above the ellipsoid
