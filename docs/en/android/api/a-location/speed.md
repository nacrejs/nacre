---
type: reference
native: "android.location.Location#getSpeed"
---

# `ALocation`: `speed` property

The read-only **`speed`** property is the speed at which the phone moves over the ground, in meters per second. Multiply by 3.6 for kilometers per hour.

## Value

A number, in meters per second; or `null`: the location provider didn't give it.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions from the system: 0 or more.
- For positions created with [`new ALocation()`](constructor.md): `init.speed`, `null` when not given. The range is not checked on creation.

## Examples

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, speed: 12.5 });
if (place.speed !== null) {
  console.log((place.speed * 3.6).toFixed(1) + ' km/h');
}
```

**Result**: The console prints `45.0 km/h`.

## Corresponding Android API

`Location.hasSpeed()` and `getSpeed()`, combined into one property that is `null` when absent.

## See also

- [`speedAccuracy`](speedaccuracy.md): the accuracy of this speed
- [`bearing`](bearing.md): the direction of movement
