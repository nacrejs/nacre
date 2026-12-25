---
type: reference
native: "android.location.Location#getMslAltitudeAccuracyMeters"
---

# `ALocation`: `mslAltitudeAccuracy` property

The read-only **`mslAltitudeAccuracy`** property is the accuracy of [`mslAltitude`](mslaltitude.md), in meters: there is a 68% chance that the true altitude lies within `mslAltitude` plus or minus this number.

> **Note**: This property exists from Android 14. On Android 13 and older, `ALocation` doesn't have it: `'mslAltitudeAccuracy' in location` is `false`, and reading it gives `undefined`.

## Value

A number, in meters; or `null`: the location provider didn't give it.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions created with [`new ALocation()`](constructor.md): `init.mslAltitudeAccuracy`, `null` when not given.

## Examples

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, mslAltitude: 8, mslAltitudeAccuracy: 2 });
console.log(place.mslAltitudeAccuracy ?? 'This system has no altitude above sea level');
```

**Result**: From Android 14, the console prints `2`; on Android 13 and older it prints `This system has no altitude above sea level`.

## Corresponding Android API

`Location.hasMslAltitudeAccuracy()` and `getMslAltitudeAccuracyMeters()`, combined into one property that is `null` when absent. Added in Android 14 (API 34).

## See also

- [`mslAltitude`](mslaltitude.md)
- [Accuracy](../a-location.md#accuracy)
