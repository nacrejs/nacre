---
type: reference
native: "android.location.Location#getBearingAccuracyDegrees"
---

# `ALocation`: `bearingAccuracy` property

The read-only **`bearingAccuracy`** property is the accuracy of [`bearing`](bearing.md), in degrees: there is a 68% chance that the true direction of movement lies within `bearing` plus or minus this number.

## Value

A number, in degrees; or `null`: the location provider didn't give it.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions created with [`new ALocation()`](constructor.md): `init.bearingAccuracy`, `null` when not given.

## Examples

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, bearing: 100, bearingAccuracy: 40 });
const reliable = place.bearing !== null && place.bearingAccuracy !== null && place.bearingAccuracy < 30;
console.log(reliable ? 'Direction is reliable' : 'Direction is not reliable');
```

**Result**: The console prints `Direction is not reliable`.

## Corresponding Android API

`Location.hasBearingAccuracy()` and `getBearingAccuracyDegrees()`, combined into one property that is `null` when absent.

## See also

- [`bearing`](bearing.md)
- [Accuracy](../a-location.md#accuracy)
