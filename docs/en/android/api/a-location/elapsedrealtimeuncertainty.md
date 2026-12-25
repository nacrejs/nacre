---
type: reference
native: "android.location.Location#getElapsedRealtimeUncertaintyNanos"
---

# `ALocation`: `elapsedRealtimeUncertainty` property

The read-only **`elapsedRealtimeUncertainty`** property is the uncertainty of [`elapsedRealtime`](elapsedrealtime.md), in milliseconds: how far the true moment of the fix may be from `elapsedRealtime`.

## Value

A number, in milliseconds; or `null`: the location provider didn't give it.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions from the system: given by the location provider, at 68% confidence, see [Accuracy](../a-location.md#accuracy).
- For positions created with [`new ALocation()`](constructor.md): `init.elapsedRealtimeUncertainty`, `null` when not given.

## Examples

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737, elapsedRealtime: 1000, elapsedRealtimeUncertainty: 0.5 });
console.log(place.elapsedRealtimeUncertainty, new ALocation().elapsedRealtimeUncertainty);
```

**Result**: The console prints `0.5 null`.

## Corresponding Android API

`Location.hasElapsedRealtimeUncertaintyNanos()` and `getElapsedRealtimeUncertaintyNanos()`, combined into one property that is `null` when absent. Java gives nanoseconds; here it is milliseconds.

## See also

- [`elapsedRealtime`](elapsedrealtime.md)
