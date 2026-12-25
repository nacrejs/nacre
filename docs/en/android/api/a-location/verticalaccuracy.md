---
type: reference
native: "android.location.Location#getVerticalAccuracyMeters"
---

# `ALocation`: `verticalAccuracy` property

The read-only **`verticalAccuracy`** property is the accuracy of [`altitude`](altitude.md), in meters: there is a 68% chance that the true height lies within `altitude` plus or minus this number.

## Value

A number, in meters; or `null`: the location provider didn't give it.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions created with [`new ALocation()`](constructor.md): `init.verticalAccuracy`, `null` when not given.

## Examples

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, altitude: 12.5, verticalAccuracy: 3 });
if (place.altitude !== null && place.verticalAccuracy !== null) {
  console.log('Height between ' + (place.altitude - place.verticalAccuracy) + ' and ' + (place.altitude + place.verticalAccuracy) + ' m');
}
```

**Result**: The console prints `Height between 9.5 and 15.5 m`.

## Corresponding Android API

`Location.hasVerticalAccuracy()` and `getVerticalAccuracyMeters()`, combined into one property that is `null` when absent.

## See also

- [`altitude`](altitude.md)
- [Accuracy](../a-location.md#accuracy)
