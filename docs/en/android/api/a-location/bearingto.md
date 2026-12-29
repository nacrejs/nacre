---
type: reference
native: "android.location.Location#bearingTo"
---

# `ALocation`: `bearingTo()` method

The **`bearingTo()`** method returns the direction at the moment of setting out from this position toward another point: the angle clockwise from north, in degrees.

## Syntax

```
bearingTo(dest)
```

### Parameters

**`dest`**

The other point: any object with `latitude` and `longitude` (degrees), such as another `ALocation` or `{ latitude: 39.9042, longitude: 116.4074 }`. Both members are converted with `Number()`.

### Return value

A number, in degrees, between -180 and 180. 0 is north, 90 is east, -90 is west, and both 180 and -180 are south.

- The direction is the one at this position, setting out along the shortest route on the WGS84 ellipsoid. It changes along the way; for the direction on arrival, see `finalBearing` of [`ALocation.distanceBetween()`](distancebetween.md).
- Its range differs from the [`bearing`](bearing.md) property (0 to 360). To convert to 0 to 360, write `(b + 360) % 360`.
- Like Android, the result has single-precision floating-point precision.
- It is computed in JS only; it needs no permission and no activity.
- Verified on a Pixel 6 (Android 17): the direction from Shanghai (31.2304, 121.4737) to Beijing (39.9042, 116.4074) is between -20 and -40 degrees: west of north.

### Exceptions

**`TypeError`**

- No argument at all: `Failed to execute 'bearingTo' on 'ALocation': 1 argument required, but only 0 present.`
- `dest` is not an object: `Failed to execute 'bearingTo' on 'ALocation': expected an object with latitude and longitude, got null` (what follows `got` is the value passed in)
- `latitude` or `longitude` doesn't convert to a finite number: for example `Failed to execute 'bearingTo' on 'ALocation': latitude must be a finite number, got undefined`

## Examples

### An arrow pointing at the destination

```js
const here = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
const target = { latitude: 39.9042, longitude: 116.4074 };
const arrow = new TextView(activity);
arrow.text = '↑';
arrow.rotation = here.bearingTo(target);
console.log(arrow.rotation.toFixed(1));
```

**Effect**: `arrow` is rotated by -24.1 degrees; once it is put in an activity, the arrow points 24.1 degrees west of north, and the console prints `-24.1`. The arrow treats the top of the screen as north and doesn't take into account which way the phone is facing.

## Corresponding Android API

`Location.bearingTo(Location dest)`. In Java `dest` must be a `Location`; here any object with `latitude` and `longitude` works. The algorithm is the same as Java's, and so are the results.

## See also

- [`distanceTo()`](distanceto.md): the distance to that point
- [`ALocation.distanceBetween()`](distancebetween.md): the direction on arrival
- [`bearing`](bearing.md): the direction of movement
