---
type: reference
native: "android.location.Location#getSpeedAccuracyMetersPerSecond"
---

# `ALocation`: `speedAccuracy` property

The read-only **`speedAccuracy`** property is the accuracy of [`speed`](speed.md), in meters per second: there is a 68% chance that the true speed lies within `speed` plus or minus this number.

## Value

A number, in meters per second; or `null`: the location provider didn't give it.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions created with [`new ALocation()`](constructor.md): `init.speedAccuracy`, `null` when not given.

## Examples

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, speed: 12.5, speedAccuracy: 0.5 });
if (place.speed !== null && place.speedAccuracy !== null) {
  console.log(place.speed + ' ± ' + place.speedAccuracy + ' m/s');
}
```

**Result**: The console prints `12.5 ± 0.5 m/s`.

## Corresponding Android API

`Location.hasSpeedAccuracy()` and `getSpeedAccuracyMetersPerSecond()`, combined into one property that is `null` when absent.

## See also

- [`speed`](speed.md)
- [Accuracy](../a-location.md#accuracy)
