---
type: reference
native: CADisplayLink.preferredFramesPerSecond
---

# `CADisplayLink`: `preferredFramesPerSecond` property

The **`preferredFramesPerSecond`** property is how many callbacks per second you'd like (in frames per second). This is an older property; [`preferredFrameRateRange`](preferredframeraterange.md) is preferred.

## Value

An integer, in frames per second.

- Readable and writable.
- Defaults to `0`, meaning the system uses the display's maximum refresh rate.
- Writes truncate toward zero to an integer (for example, `30.9` becomes `30`); values that cannot convert to a finite number throw `TypeError`.
- The default value, read/write behavior, and how many callbacks per second actually occur after setting it are **not verified in the simulator**.

## Examples

```js
const link = new CADisplayLink();
link.preferredFramesPerSecond = 30;
console.log(link.preferredFramesPerSecond);
```

**Result**: logs `30` to the console. **Not verified in the simulator.**

## Corresponding iOS API

`CADisplayLink.preferredFramesPerSecond`.

## See also

- [`preferredFrameRateRange`](preferredframeraterange.md): the preferred property for specifying a desired frame rate range
