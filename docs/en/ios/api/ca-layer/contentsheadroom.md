---
type: reference
native: CALayer.contentsHeadroom
---

# `CALayer`: `contentsHeadroom` property

The **`contentsHeadroom`** property specifies the dynamic range headroom available for the layer's contents (such as HDR images).

## Value

`number | undefined` (available starting in iOS 26.0; `undefined` on older iOS versions).

- Readable and writable.
- On iOS 26.0 and later, reads as a number (verified in the acceptance tests to be available and not `undefined`; the specific default value and visual HDR effect are **not verified in the simulator**).
- On iOS versions earlier than 26.0, reads as `undefined`.

### Invalid values

On iOS 26.0 and later, written values are converted with `Number()`; values that don't convert to a finite number throw `TypeError`.

## Examples

```js
const layer = new CALayer();
if (layer.contentsHeadroom !== undefined) {
  layer.contentsHeadroom = 2;
  console.log(layer.contentsHeadroom);
}
```

**Result**: On iOS 26.0 and later, prints `2` (**not verified in the simulator**).

## Corresponding iOS API

`CALayer.contentsHeadroom` (iOS 26.0+).

## See also

- [`contents`](contents.md)
- [`UIColor`](../ui-color.md): `linearExposure`, `standardDynamicRangeColor`
