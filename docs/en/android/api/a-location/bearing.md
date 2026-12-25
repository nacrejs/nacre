---
type: reference
native: "android.location.Location#getBearing"
---

# `ALocation`: `bearing` property

The read-only **`bearing`** property is the direction the phone is moving in: the angle measured clockwise from north to the direction of movement, in degrees. North is 0, east is 90, south is 180 and west is 270. It is the direction of movement, not the direction the phone is facing.

## Value

A number, in degrees; or `null`: the location provider didn't give it, for example when not moving.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions from the system: between 0 and 360 (360 excluded).
- For positions created with [`new ALocation()`](constructor.md): `init.bearing`, `null` when not given. The range is not checked on creation.
- The direction worked out by [`bearingTo()`](bearingto.md) is between -180 and 180, a different range from this one.

## Examples

```js
const DIRECTIONS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, bearing: 100 });
if (place.bearing !== null) {
  console.log('Heading ' + DIRECTIONS[Math.round(place.bearing / 45) % 8]);
}
```

**Result**: The console prints `Heading east`.

## Corresponding Android API

`Location.hasBearing()` and `getBearing()`, combined into one property that is `null` when absent.

## See also

- [`bearingAccuracy`](bearingaccuracy.md): the accuracy of this direction
- [`speed`](speed.md): the speed of movement
- [`bearingTo()`](bearingto.md): the direction toward another point
